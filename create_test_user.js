import bcrypt from 'bcryptjs'
import sqlite3 from 'sqlite3'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'

// 数据库路径
const __filename = new URL(import.meta.url).pathname
const __dirname = path.dirname(__filename)
const dbPath = path.join(__dirname, 'server', 'data', 'laiyuanzhld.db')

// 创建数据库连接
const db = new sqlite3.Database(dbPath)

async function createTestUser() {
  try {
    // 生成密码哈希
    const password = '123456'
    const hashedPassword = await bcrypt.hash(password, 10)

    // 生成UUID
    const userId = uuidv4()

    console.log('创建测试用户...')
    console.log('用户名: testuser')
    console.log('密码: 123456')
    console.log('角色: 普通用户')

    // 插入用户数据
    db.run(
      `INSERT INTO users (id, username, realName, email, phone, password, avatar, status, orgId, orgName, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        'testuser',
        '测试用户',
        'test@example.com',
        '13900139000',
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
          console.error('创建用户失败:', err)
          return
        }
        console.log('✅ 测试用户创建成功！')
        console.log('用户ID:', userId)

        // 为测试用户分配普通用户角色
        db.get('SELECT id FROM roles WHERE code = ?', ['user'], (err, role) => {
          if (err) {
            console.error('获取角色失败:', err)
            return
          }

          if (role) {
            db.run(
              `INSERT INTO user_roles (id, userId, roleId, createdAt)
               VALUES (?, ?, ?, ?)`,
              [
                uuidv4(),
                userId,
                role.id,
                new Date().toISOString()
              ],
              function(err) {
                if (err) {
                  console.error('分配角色失败:', err)
                } else {
                  console.log('✅ 测试用户角色分配成功！')
                }

                // 关闭数据库连接
                db.close((err) => {
                  if (err) {
                    console.error('关闭数据库连接失败:', err)
                  } else {
                    console.log('数据库连接已关闭')
                  }
                })
              }
            )
          } else {
            console.error('未找到普通用户角色')
            db.close()
          }
        })
      }
    )

  } catch (error) {
    console.error('创建测试用户时出错:', error)
    db.close()
  }
}

createTestUser()

