#!/usr/bin/env node
/*
  用法:
    node scripts/update-admin-password.cjs <newPassword>
  说明:
    将 SQLite 数据库中 username='admin' 的密码更新为传入的新密码（bcrypt 哈希）。
*/
const path = require('path')
const sqlite3 = require('sqlite3').verbose()
const bcrypt = require('bcryptjs')

async function main() {
  const newPassword = process.argv[2]
  if (!newPassword) {
    console.error('缺少新密码参数。例如: node scripts/update-admin-password.cjs bdlt@2025')
    process.exit(1)
  }

  const dbPath = path.join(__dirname, '..', 'server', 'data', 'laiyuanzhld.db')
  const db = new sqlite3.Database(dbPath)

  try {
    const hashed = await bcrypt.hash(newPassword, 10)

    await run(db, 'BEGIN')

    const admin = await get(db, "SELECT id, username FROM users WHERE username='admin'")
    if (!admin) {
      console.error('未找到 admin 用户，请先创建管理员账号。可运行 create_admin.js')
      await run(db, 'ROLLBACK')
      process.exit(2)
    }

    const result = await run(
      db,
      'UPDATE users SET password = ?, updatedAt = ? WHERE id = ?',
      [hashed, new Date().toISOString(), admin.id]
    )

    await run(db, 'COMMIT')
    console.log(`✅ 已更新 admin 密码，影响行数: ${result.changes || 0}`)
  } catch (e) {
    console.error('更新失败:', e?.message || e)
    try { await run(db, 'ROLLBACK') } catch {}
    process.exit(3)
  } finally {
    db.close()
  }
}

function run(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err)
      resolve(this)
    })
  })
}

function get(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err)
      resolve(row)
    })
  })
}

main()
