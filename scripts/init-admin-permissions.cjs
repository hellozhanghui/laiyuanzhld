const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'server', 'data', 'laiyuanzhld.db');
const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

(async () => {
  try {
    await run('BEGIN');

    // 确保 admin 角色存在
    let role = await get("SELECT id FROM roles WHERE name='admin'");
    if (!role) {
      await run("INSERT INTO roles(id, name, code, description, status, createdAt, updatedAt) VALUES(?, 'admin', 'admin', '系统管理员', 'active', datetime('now'), datetime('now'))", ['role_admin']);
      role = { id: 'role_admin' };
      console.log('创建角色: admin');
    }

    // 确保 admin:* 权限存在
    let perm = await get("SELECT id FROM permissions WHERE code='admin:*'");
    if (!perm) {
      await run("INSERT INTO permissions(id, name, code, description, module, status, createdAt, updatedAt) VALUES(?,?,?,?,?,?,datetime('now'),datetime('now'))",
        ['perm_admin_all', '管理员全部权限', 'admin:*', '管理员全量权限', 'admin', 'active']);
      perm = { id: 'perm_admin_all' };
      console.log('创建权限: admin:*');
    }

    // 绑定角色-权限
    await run("INSERT OR IGNORE INTO role_permissions(roleId, permissionId) VALUES(?, ?)", [role.id, perm.id]);
    console.log('绑定 admin 角色与 admin:* 权限');

    // 确保 admin 用户存在并绑定角色
    const adminUser = await get("SELECT id FROM users WHERE username='admin'");
    if (adminUser) {
      await run("INSERT OR IGNORE INTO user_roles(userId, roleId, createdAt) VALUES(?, ?, datetime('now'))", [adminUser.id, role.id]);
      console.log('已为 admin 账号绑定 admin 角色');
    } else {
      console.log('未找到 admin 用户，请先创建后再运行本脚本绑定角色');
    }

    await run('COMMIT');
    console.log('初始化完成');
  } catch (e) {
    console.error('初始化失败:', e.message);
    try { await run('ROLLBACK'); } catch {}
  } finally {
    db.close();
  }
})();
