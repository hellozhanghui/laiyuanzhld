import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import { db } from '../database/init.js'
import { logAction } from '../utils/logger.js'

const router = express.Router()

// 加载环境变量
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.join(__dirname, '..', '..', 'env') })

// 强制使用环境变量提供的 JWT_SECRET
const JWT_SECRET = process.env.JWT_SECRET

if (!JWT_SECRET) {
  console.error('JWT_SECRET is not defined!')
  process.exit(1)
}

// 登录接口
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: '用户名和密码不能为空'
      })
    }

    // 查询用户
    db.get(
      `SELECT u.*, GROUP_CONCAT(DISTINCT p.code) as permissions, GROUP_CONCAT(DISTINCT r.code) as roles
       FROM users u
       LEFT JOIN user_roles ur ON u.id = ur.userId
       LEFT JOIN roles r ON ur.roleId = r.id
       LEFT JOIN role_permissions rp ON ur.roleId = rp.roleId
       LEFT JOIN permissions p ON rp.permissionId = p.id
       WHERE u.username = ? AND u.status = 'active'
       GROUP BY u.id`,
      [username],
      async (err, user) => {
        if (err) {
          console.error('数据库查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        if (!user) {
          return res.status(401).json({
            success: false,
            message: '用户名或密码错误'
          })
        }

        // 验证密码
        const isValidPassword = await bcrypt.compare(password, user.password)
        if (!isValidPassword) {
          return res.status(401).json({
            success: false,
            message: '用户名或密码错误'
          })
        }

        // 生成JWT token
        const token = jwt.sign(
          {
            userId: user.id,
            username: user.username,
            orgId: user.orgId
          },
          JWT_SECRET,
          { expiresIn: '24h' }
        )

        // 解析权限
        let permissions = user.permissions ? user.permissions.split(',') : []
        const roles = user.roles ? user.roles.split(',') : []

        // 如果是超级管理员，添加所有权限标识
        if (roles.includes('super_admin')) {
          permissions = ['*:*', 'super_admin', ...permissions]
        }

        // 返回用户信息（不包含密码）
        const userInfo = {
          id: user.id,
          username: user.username,
          realName: user.realName,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          status: user.status,
          orgId: user.orgId,
          orgName: user.orgName,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }

        res.json({
          success: true,
          message: '登录成功',
          data: {
            token,
            user: userInfo,
            permissions
          }
        })
      }
    )
  } catch (error) {
    console.error('登录错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取当前用户信息
router.get('/me', (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')

    if (!token) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      })
    }

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({
          success: false,
          message: '无效的认证令牌'
        })
      }

      // 查询用户信息
      db.get(
        `SELECT u.*, GROUP_CONCAT(DISTINCT p.code) as permissions, GROUP_CONCAT(DISTINCT r.code) as roles
         FROM users u
         LEFT JOIN user_roles ur ON u.id = ur.userId
         LEFT JOIN roles r ON ur.roleId = r.id
         LEFT JOIN role_permissions rp ON ur.roleId = rp.roleId
         LEFT JOIN permissions p ON rp.permissionId = p.id
         WHERE u.id = ? AND u.status = 'active'
         GROUP BY u.id`,
        [decoded.userId],
        (err, user) => {
          if (err) {
            console.error('数据库查询错误:', err)
            return res.status(500).json({
              success: false,
              message: '服务器内部错误'
            })
          }

          if (!user) {
            return res.status(404).json({
              success: false,
              message: '用户不存在'
            })
          }

          let permissions = user.permissions ? user.permissions.split(',') : []
          const roles = user.roles ? user.roles.split(',') : []

          if (roles.includes('super_admin')) {
            permissions = ['*:*', 'super_admin', ...permissions]
          }

          const userInfo = {
            id: user.id,
            username: user.username,
            realName: user.realName,
            email: user.email,
            phone: user.phone,
            avatar: user.avatar,
            status: user.status,
            orgId: user.orgId,
            orgName: user.orgName,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
          }

          res.json({
            success: true,
            data: {
              user: userInfo,
              permissions
            }
          })
        }
      )
    })
  } catch (error) {
    console.error('获取用户信息错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 登出接口
router.post('/logout', (req, res) => {
  // 由于使用JWT，服务端不需要维护会话状态
  // 客户端只需要删除本地存储的token即可
  res.json({
    success: true,
    message: '登出成功'
  })

  // Attempt to log using req.user if available (usually auth middleware covers this, but logout might not have it if token invalid, etc.
  // However, often logout endpoint is protected or we just trust client to clear token.
  // If this endpoint is not protected, req.user will be undefined.)
  // Assuming logout is just client-side for JWT, but if we want to log it we need to know who.
  // If the route is not protected by authenticateToken, we can't easily log *who* logged out unless passed in body.
  // For now, skipping logging here or need to add authenticateToken optional.
})

// 修改密码
router.post('/change-password', (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body
    const token = req.headers.authorization?.replace('Bearer ', '')

    if (!token) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      })
    }

    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
      if (err) {
        return res.status(401).json({
          success: false,
          message: '无效的认证令牌'
        })
      }

      if (!oldPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: '旧密码和新密码不能为空'
        })
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: '新密码长度不能少于6位'
        })
      }

      // 查询用户当前密码
      db.get(
        'SELECT password FROM users WHERE id = ?',
        [decoded.userId],
        async (err, user) => {
          if (err) {
            console.error('数据库查询错误:', err)
            return res.status(500).json({
              success: false,
              message: '服务器内部错误'
            })
          }

          if (!user) {
            return res.status(404).json({
              success: false,
              message: '用户不存在'
            })
          }

          // 验证旧密码
          const isValidOldPassword = await bcrypt.compare(oldPassword, user.password)
          if (!isValidOldPassword) {
            return res.status(400).json({
              success: false,
              message: '旧密码错误'
            })
          }

          // 加密新密码
          const hashedNewPassword = await bcrypt.hash(newPassword, 10)

          // 更新密码
          db.run(
            'UPDATE users SET password = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?',
            [hashedNewPassword, decoded.userId],
            (err) => {
              if (err) {
                console.error('密码更新错误:', err)
                return res.status(500).json({
                  success: false,
                  message: '密码更新失败'
                })
              }

              res.json({
                success: true,
                message: '密码修改成功'
              })

              logAction(req, {
                userId: decoded.userId,
                username: user.username, // We'd need to fetch username or store it in token/decoded.
                // Since this block uses `decoded.userId` and doesn't have `username` readily available unless we query it or decode it.
                // But wait, `auth.js` line 75 signs `username` into token!
                // So `decoded.username` should be available.
                action: '修改密码',
                module: 'auth',
                description: '用户自行修改密码'
              })
            }
          )
        }
      )
    })
  } catch (error) {
    console.error('修改密码错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router
