import jwt from 'jsonwebtoken'
import sqlite3 from 'sqlite3'
import { open } from 'sqlite'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 获取数据库连接
const getDb = async () => {
  return open({
    filename: path.join(__dirname, '../../server/data/laiyuanzhld.db'),
    driver: sqlite3.Database
  })
}

// 验证JWT token中间件
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({
      success: false,
      message: '访问令牌缺失'
    })
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: '访问令牌无效'
      })
    }
    req.user = user
    next()
  })
}

// 检查权限中间件
export const checkPermission = (requiredPermission) => {
  return async (req, res, next) => {
    try {
      const db = await getDb()
      const userId = req.user.userId

      // 超级管理员直接放行 (userId = '1' 或 roleCode = 'super_admin')
      // 也可以通过检查是否有 super_admin 角色
      const roles = await db.all(`
        SELECT r.code
        FROM roles r
        JOIN user_roles ur ON r.id = ur.roleId
        WHERE ur.userId = ?
      `, [userId])

      const roleCodes = roles.map(r => r.code)
      if (roleCodes.includes('super_admin')) {
        return next()
      }

      // 获取用户权限
      const permissions = await db.all(`
        SELECT DISTINCT p.code
        FROM permissions p
        JOIN role_permissions rp ON p.id = rp.permissionId
        JOIN user_roles ur ON rp.roleId = ur.roleId
        WHERE ur.userId = ?
      `, [userId])

      const userPermissions = permissions.map(p => p.code)

      if (userPermissions.includes(requiredPermission)) {
        next()
      } else {
        res.status(403).json({
          success: false,
          message: '权限不足'
        })
      }
    } catch (error) {
      console.error('权限检查失败:', error)
      res.status(500).json({
        success: false,
        message: '权限检查失败'
      })
    }
  }
}
