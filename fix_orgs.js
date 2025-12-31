
import sqlite3 from 'sqlite3';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// 数据库路径
const __filename = new URL(import.meta.url).pathname;
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, 'server', 'data', 'laiyuanzhld.db');

// 创建数据库连接
const db = new sqlite3.Database(dbPath);

async function fixOrgs() {
  try {
    const orgId = uuidv4();
    const orgName = '涞源路灯管理部';

    console.log('正在修复组织数据...');

    // 1. 创建默认组织
    await new Promise((resolve, reject) => {
      // Schema: id, name, code, parentId, level, path, status, createdAt, updatedAt
      db.run(`INSERT OR IGNORE INTO organizations (id, name, code, parentId, level, path, status, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orgId, orgName, 'root', null, 0, '/root', 'active', new Date().toISOString(), new Date().toISOString()],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
    console.log('✅ 默认组织创建/检查完成');

    // 2. 获取（新创建或已存在的）组织ID
    const targetOrgId = await new Promise((resolve, reject) => {
      db.get("SELECT id FROM organizations WHERE name = ?", [orgName], (err, row) => {
        if (err) reject(err);
        else resolve(row ? row.id : null);
      });
    });

    if (!targetOrgId) {
      throw new Error('无法获取组织ID');
    }

    // 3. 更新管理员用户的orgId
    await new Promise((resolve, reject) => {
      db.run("UPDATE users SET orgId = ? WHERE username = 'admin'", [targetOrgId], function(err) {
        if (err) reject(err);
        else resolve();
      });
    });
    console.log(`✅ 管理员用户已关联到组织: ${targetOrgId}`);

  } catch (error) {
    console.error('修复失败:', error);
  } finally {
    db.close();
  }
}

fixOrgs();
