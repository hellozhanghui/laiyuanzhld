const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'server', 'data', 'laiyuanzhld.db');
const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this.changes || 0);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows || []);
    });
  });
}

(async () => {
  try {
    console.log('开始清理模拟设备数据 (device_type=\'lantern\')...');
    await run('BEGIN');

    const controllers = await all(
      `SELECT id FROM lantern_controllers WHERE device_type = 'lantern'`
    );
    const ids = controllers.map(r => r.id);
    console.log('待删除模拟设备数量:', ids.length);

    if (ids.length === 0) {
      await run('COMMIT');
      console.log('无模拟设备可删除。');
      db.close();
      return;
    }

    const placeholders = ids.map(() => '?').join(',');

    // 删除控制器日志
    const delLogs = await run(
      `DELETE FROM controller_logs WHERE controller_id IN (${placeholders})`,
      ids
    );
    console.log('删除日志条数:', delLogs);

    // 解除灯杆绑定
    const unbindPoles = await run(
      `UPDATE poles SET controller_id = NULL WHERE controller_id IN (${placeholders})`,
      ids
    );
    console.log('解除灯杆绑定条数:', unbindPoles);

    // 删除控制器与灯杆绑定关系（如果有单独绑定表）
    const delBindings = await run(
      `DELETE FROM controller_pole_bindings WHERE controller_id IN (${placeholders})`,
      ids
    ).catch(() => 0);
    console.log('删除绑定关系条数:', delBindings);

    // 删除模拟控制器
    const delControllers = await run(
      `DELETE FROM lantern_controllers WHERE device_type = 'lantern'`
    );
    console.log('删除模拟控制器条数:', delControllers);

    await run('COMMIT');
    console.log('清理完成。');
  } catch (err) {
    console.error('清理失败:', err.message);
    try { await run('ROLLBACK'); } catch {}
  } finally {
    db.close();
  }
})();


