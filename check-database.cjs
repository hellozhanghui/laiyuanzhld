const sqlite3 = require('sqlite3').verbose();
const path = require('path');

console.log('🔍 数据库检查工具');
console.log('================');

const dbPath = path.join(__dirname, 'server', 'data', 'laiyuanzhld.db');
console.log('数据库路径:', dbPath);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ 数据库连接失败:', err.message);
    return;
  }
  console.log('✅ 数据库连接成功');
});

// 检查表结构
db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
  if (err) {
    console.error('❌ 查询表失败:', err.message);
    return;
  }

  console.log('\n📋 数据库表列表:');
  tables.forEach(table => {
    console.log(`  - ${table.name}`);
  });

  // 检查 lantern_controllers 表
  db.all("SELECT * FROM lantern_controllers WHERE id = '861556073396078'", (err, rows) => {
    if (err) {
      console.error('❌ 查询设备记录失败:', err.message);
    } else {
      console.log('\n📱 设备记录:');
      if (rows.length > 0) {
        console.log('✅ 设备已存在:', rows[0]);
      } else {
        console.log('❌ 设备不存在，需要创建');

        // 创建设备记录
        db.run(
          `INSERT INTO lantern_controllers(id, name, cloud_status, local_status, device_type, updatedAt)
           VALUES(?, ?, 'online', 'online', 'real_device', CURRENT_TIMESTAMP)`,
          ['861556073396078', '真实设备_861556073396078'],
          function(err) {
            if (err) {
              console.error('❌ 创建设备记录失败:', err.message);
            } else {
              console.log('✅ 设备记录创建成功');
            }

            // 检查 controller_logs 表结构
            db.all("PRAGMA table_info(controller_logs)", (err, columns) => {
              if (err) {
                console.error('❌ 查询表结构失败:', err.message);
              } else {
                console.log('\n📊 controller_logs 表结构:');
                columns.forEach(col => {
                  console.log(`  ${col.name}: ${col.type} ${col.notnull ? 'NOT NULL' : ''} ${col.pk ? 'PRIMARY KEY' : ''}`);
                });
              }

              // 检查外键约束
              db.all("PRAGMA foreign_key_list(controller_logs)", (err, fks) => {
                if (err) {
                  console.error('❌ 查询外键失败:', err.message);
                } else {
                  console.log('\n🔗 外键约束:');
                  if (fks.length > 0) {
                    fks.forEach(fk => {
                      console.log(`  ${fk.from} -> ${fk.table}.${fk.to}`);
                    });
                  } else {
                    console.log('  无外键约束');
                  }
                }

                // 测试插入日志
                const logId = `861556073396078-${Date.now()}`;
                db.run(
                  `INSERT INTO controller_logs(id, controller_id, at, action, operator, response_ms, result)
                   VALUES(?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?)`,
                  [logId, '861556073396078', 'on', 'admin', 100, '{"test": true}'],
                  function(err) {
                    if (err) {
                      console.error('❌ 插入日志失败:', err.message);
                    } else {
                      console.log('✅ 日志插入成功');
                    }

                    db.close((err) => {
                      if (err) {
                        console.error('❌ 关闭数据库失败:', err.message);
                      } else {
                        console.log('\n🔌 数据库连接已关闭');
                      }
                    });
                  }
                );
              });
            });
          }
        );
      }
    }
  });
});
