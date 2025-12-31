
import bcrypt from 'bcryptjs';
import sqlite3 from 'sqlite3';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// 数据库路径
const __filename = new URL(import.meta.url).pathname;
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, 'server', 'data', 'laiyuanzhld.db');

// 创建数据库连接
const db = new sqlite3.Database(dbPath);

async function createAdminUser() {
  try {
    // 生成密码哈希
    const password = 'password';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('配置管理员用户...');
    console.log('用户名: admin');
    console.log('密码: password');

    // 检查是否存在
    db.get("SELECT id FROM users WHERE username = 'admin'", [], (err, row) => {
        if (err) {
            console.error(err);
            return;
        }

        if (row) {
            console.log(`用户 admin 已存在 (ID: ${row.id})，正在更新密码...`);
            db.run("UPDATE users SET password = ? WHERE id = ?", [hashedPassword, row.id], (err) => {
                if(err) console.error("更新失败", err);
                else {
                    console.log("✅ 管理员密码已重置为 'password'");
                    db.close();
                }
            });
        } else {
             // 插入用户数据
             const userId = uuidv4();
             console.log(`创建新用户 admin (ID: ${userId})...`);
            db.run(
              `INSERT INTO users (id, username, realName, email, phone, password, avatar, status, orgId, orgName, createdAt, updatedAt)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                userId,
                'admin',
                '系统管理员',
                'admin@example.com',
                '13800138000',
                hashedPassword,
                '',
                'active',
                '',
                '涞源路灯管理部',
                new Date().toISOString(),
                new Date().toISOString()
              ],
              function(err) {
                if (err) {
                  console.error('创建用户失败:', err);
                  return;
                }
                console.log('✅ 管理员用户创建成功！');
                db.close();
              }
            );
        }
    });

  } catch (error) {
    console.error('出错:', error);
    db.close();
  }
}

createAdminUser();
