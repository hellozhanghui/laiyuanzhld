import express from 'express'
import sqlite3 from 'sqlite3'
import { open } from 'sqlite'
import path from 'path'
import { fileURLToPath } from 'url'
import jwt from 'jsonwebtoken'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

import { authenticateToken, checkPermission } from '../middleware/auth.js'
import { logAction } from '../utils/logger.js'

const router = express.Router()
console.log('权限路由模块加载中...')

// 获取数据库连接
const getDb = async () => {
  return open({
    // 统一使用主库 server/data/laiyuanzhld.db
    filename: path.join(__dirname, '../../server/data/laiyuanzhld.db'),
    driver: sqlite3.Database
  })
}

// 测试路由
router.get('/test-ping', (req, res) => {
  res.json({ success: true, message: 'permissions router is alive' })
})

// 获取指定用户的角色列表 (管理员)
router.get('/user/:userId/roles', authenticateToken, checkPermission('users:view'), async (req, res) => {
  console.log('获取指定用户角色API被调用, userId:', req.params.userId)
  try {
    const db = await getDb()
    const { userId } = req.params

    const roles = await db.all(`
      SELECT
        r.id,
        r.name,
        r.description,
        r.status
      FROM roles r
      JOIN user_roles ur ON r.id = ur.roleId
      WHERE ur.userId = ?
      ORDER BY r.name
    `, [userId])

    console.log(`用户 ${userId} 的角色查询结果:`, roles ? roles.length : 0, '条记录')

    res.json({
      success: true,
      data: roles || []
    })
  } catch (error) {
    console.error('获取指定用户角色失败:', error)
    res.status(500).json({
      success: false,
      message: '获取角色失败',
      error: error.message
    })
  }
})

// 获取用户权限列表
router.get('/user/permissions', authenticateToken, async (req, res) => {
  try {
    const db = await getDb()
    const userId = req.user.userId

    const permissions = await db.all(`
      SELECT DISTINCT
        p.id,
        p.name,
        p.code,
        p.description,
        p.module
      FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permissionId
      JOIN user_roles ur ON rp.roleId = ur.roleId
      WHERE ur.userId = ?
      ORDER BY p.module, p.name
    `, [userId])

    res.json({
      success: true,
      data: permissions
    })
  } catch (error) {
    console.error('获取用户权限失败:', error)
    res.status(500).json({
      success: false,
      message: '获取权限失败',
      error: error.message
    })
  }
})

// 获取用户角色列表
router.get('/user/roles', authenticateToken, async (req, res) => {
  try {
    const db = await getDb()
    const userId = req.user.userId

    const roles = await db.all(`
      SELECT
        r.id,
        r.name,
        r.description,
        r.status
      FROM roles r
      JOIN user_roles ur ON r.id = ur.roleId
      WHERE ur.userId = ?
      ORDER BY r.name
    `, [userId])

    res.json({
      success: true,
      data: roles || []
    })
  } catch (error) {
    console.error('获取用户角色失败:', error)
    res.status(500).json({
      success: false,
      message: '获取角色失败',
      error: error.message
    })
  }
})


// 获取所有角色列表 (管理员)
router.get('/roles', authenticateToken, checkPermission('roles:view'), async (req, res) => {
  try {
    const db = await getDb()
    const { page = 1, limit = 20, search, status } = req.query

    let whereClause = 'WHERE 1=1'
    const params = []

    if (search) {
      whereClause += ' AND (name LIKE ? OR description LIKE ?)'
      const searchTerm = `%${search}%`
      params.push(searchTerm, searchTerm)
    }

    if (status) {
      whereClause += ' AND status = ?'
      params.push(status)
    }

    // 获取总数
    const countResult = await db.get(`
      SELECT COUNT(*) as total
      FROM roles
      ${whereClause}
    `, params)

    // 获取分页数据
    const offset = (page - 1) * limit
    const roles = await db.all(`
      SELECT
        id,
        name,
        description,
        status,
        createdAt as created_at,
        updatedAt as updated_at
      FROM roles
      ${whereClause}
      ORDER BY name
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset])

    res.json({
      success: true,
      data: {
        list: roles, // 前端期望list字段
        total: countResult.total, // 前端期望total字段
        page: parseInt(page),
        limit: parseInt(limit)
      }
    })
  } catch (error) {
    console.error('获取角色列表失败:', error)
    res.status(500).json({
      success: false,
      message: '获取角色列表失败',
      error: error.message
    })
  }
})

// 创建角色 (管理员)
router.post('/roles', authenticateToken, checkPermission('roles:create'), async (req, res) => {
  try {
    const { name, description, status = 'active' } = req.body
    const db = await getDb()

    // 检查角色名称是否已存在
    const existing = await db.get('SELECT id FROM roles WHERE name = ?', [name])
    if (existing) {
      return res.status(400).json({
        success: false,
        message: '角色名称已存在'
      })
    }

    const result = await db.run(`
      INSERT INTO roles (name, description, status, createdAt, updatedAt)
      VALUES (?, ?, ?, datetime('now'), datetime('now'))
    `, [name, description, status])

    res.json({
      success: true,
      message: '角色创建成功',
      data: { id: result.lastID }
    })

    logAction(req, {
      action: '创建角色',
      module: 'roles',
      description: `创建角色: ${name}`
    })
  } catch (error) {
    console.error('创建角色失败:', error)
    res.status(500).json({
      success: false,
      message: '创建角色失败',
      error: error.message
    })
  }
})

// 更新角色 (管理员)
router.put('/roles/:id', authenticateToken, checkPermission('roles:edit'), async (req, res) => {
  try {
    const { id } = req.params
    const { name, description, status } = req.body
    const db = await getDb()

    // 检查角色是否存在
    const existing = await db.get('SELECT id FROM roles WHERE id = ?', [id])
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: '角色不存在'
      })
    }

    // 检查角色名称是否重复
    if (name) {
      const duplicate = await db.get('SELECT id FROM roles WHERE name = ? AND id != ?', [name, id])
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: '角色名称已存在'
        })
      }
    }

    await db.run(`
      UPDATE roles
      SET name = COALESCE(?, name),
          description = COALESCE(?, description),
          status = COALESCE(?, status),
          updatedAt = datetime('now')
      WHERE id = ?
    `, [name, description, status, id])

    res.json({
      success: true,
      message: '角色更新成功'
    })

    logAction(req, {
      action: '更新角色',
      module: 'roles',
      description: `更新角色: ID ${id}`
    })
  } catch (error) {
    console.error('更新角色失败:', error)
    res.status(500).json({
      success: false,
      message: '更新角色失败',
      error: error.message
    })
  }
})

// 删除角色 (管理员)
router.delete('/roles/:id', authenticateToken, checkPermission('roles:delete'), async (req, res) => {
  try {
    const { id } = req.params
    const db = await getDb()

    // 检查角色是否存在
    const existing = await db.get('SELECT id FROM roles WHERE id = ?', [id])
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: '角色不存在'
      })
    }

    // 检查是否有用户在使用此角色
    const userUsage = await db.get('SELECT COUNT(*) as count FROM user_roles WHERE roleId = ?', [id])
    if (userUsage.count > 0) {
      return res.status(400).json({
        success: false,
        message: '该角色正在被用户使用，无法删除'
      })
    }

    await db.run('DELETE FROM roles WHERE id = ?', [id])

    res.json({
      success: true,
      message: '角色删除成功'
    })

    logAction(req, {
      action: '删除角色',
      module: 'roles',
      description: `删除角色: ID ${id}`
    })
  } catch (error) {
    console.error('删除角色失败:', error)
    res.status(500).json({
      success: false,
      message: '删除角色失败',
      error: error.message
    })
  }
})

// 获取所有权限列表 (管理员)
router.get('/permissions', authenticateToken, checkPermission('permissions:view'), async (req, res) => {
  try {
    const db = await getDb()
    const { page = 1, limit = 20, module, search } = req.query

    let whereClause = 'WHERE 1=1'
    const params = []

    if (module) {
      whereClause += ' AND module = ?'
      params.push(module)
    }

    if (search) {
      whereClause += ' AND (name LIKE ? OR code LIKE ? OR description LIKE ?)'
      const searchTerm = `%${search}%`
      params.push(searchTerm, searchTerm, searchTerm)
    }

    // 获取总数
    const countResult = await db.get(`
      SELECT COUNT(*) as total
      FROM permissions
      ${whereClause}
    `, params)

    // 获取分页数据
    const offset = (page - 1) * limit
    const permissions = await db.all(`
      SELECT
        id,
        name,
        code,
        description,
        module,
        status,
        createdAt as created_at,
        updatedAt as updated_at
      FROM permissions
      ${whereClause}
      ORDER BY module, name
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset])

    res.json({
      success: true,
      data: {
        list: permissions,
        total: countResult.total,
        page: parseInt(page),
        size: parseInt(limit)
      }
    })
  } catch (error) {
    console.error('获取权限列表失败:', error)
    res.status(500).json({
      success: false,
      message: '获取权限列表失败',
      error: error.message
    })
  }
})

// 创建权限 (管理员)
router.post('/permissions', authenticateToken, checkPermission('permissions:create'), async (req, res) => {
  try {
    const { name, code, description, module, status = 'active' } = req.body
    const db = await getDb()

    // 检查权限代码是否已存在
    const existing = await db.get('SELECT id FROM permissions WHERE code = ?', [code])
    if (existing) {
      return res.status(400).json({
        success: false,
        message: '权限代码已存在'
      })
    }

    const result = await db.run(`
      INSERT INTO permissions (name, code, description, module, status, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `, [name, code, description, module, status])

    res.json({
      success: true,
      message: '权限创建成功',
      data: { id: result.lastID }
    })

    logAction(req, {
      action: '创建权限',
      module: 'permissions',
      description: `创建权限: ${name} (${code})`
    })
  } catch (error) {
    console.error('创建权限失败:', error)
    res.status(500).json({
      success: false,
      message: '创建权限失败',
      error: error.message
    })
  }
})

// 更新权限 (管理员)
router.put('/permissions/:id', authenticateToken, checkPermission('permissions:edit'), async (req, res) => {
  try {
    const { id } = req.params
    const { name, code, description, module, status } = req.body
    const db = await getDb()

    // 检查权限是否存在
    const existing = await db.get('SELECT id FROM permissions WHERE id = ?', [id])
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: '权限不存在'
      })
    }

    // 检查权限代码是否重复
    if (code) {
      const duplicate = await db.get('SELECT id FROM permissions WHERE code = ? AND id != ?', [code, id])
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: '权限代码已存在'
        })
      }
    }

    await db.run(`
      UPDATE permissions
      SET name = COALESCE(?, name),
          code = COALESCE(?, code),
          description = COALESCE(?, description),
          module = COALESCE(?, module),
          status = COALESCE(?, status),
          updatedAt = datetime('now')
      WHERE id = ?
    `, [name, code, description, module, status, id])

    res.json({
      success: true,
      message: '权限更新成功'
    })

    logAction(req, {
      action: '更新权限',
      module: 'permissions',
      description: `更新权限: ID ${id}`
    })
  } catch (error) {
    console.error('更新权限失败:', error)
    res.status(500).json({
      success: false,
      message: '更新权限失败',
      error: error.message
    })
  }
})

// 删除权限 (管理员)
router.delete('/permissions/:id', authenticateToken, checkPermission('permissions:delete'), async (req, res) => {
  try {
    const { id } = req.params
    const db = await getDb()

    // 检查权限是否存在
    const existing = await db.get('SELECT id FROM permissions WHERE id = ?', [id])
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: '权限不存在'
      })
    }

    // 检查是否有角色在使用此权限
    const roleUsage = await db.get('SELECT COUNT(*) as count FROM role_permissions WHERE permissionId = ?', [id])
    if (roleUsage.count > 0) {
      return res.status(400).json({
        success: false,
        message: '该权限正在被角色使用，无法删除'
      })
    }

    await db.run('DELETE FROM permissions WHERE id = ?', [id])

    res.json({
      success: true,
      message: '权限删除成功'
    })

    logAction(req, {
      action: '删除权限',
      module: 'permissions',
      description: `删除权限: ID ${id}`
    })
  } catch (error) {
    console.error('删除权限失败:', error)
    res.status(500).json({
      success: false,
      message: '删除权限失败',
      error: error.message
    })
  }
})

// 获取角色权限 (管理员)
router.get('/roles/:roleId/permissions', authenticateToken, checkPermission('roles:view'), async (req, res) => {
  try {
    const { roleId } = req.params
    const db = await getDb()

    const permissions = await db.all(`
      SELECT
        p.id,
        p.name,
        p.code,
        p.description,
        p.module,
        CASE WHEN rp.permissionId IS NOT NULL THEN 1 ELSE 0 END as assigned
      FROM permissions p
      LEFT JOIN role_permissions rp ON p.id = rp.permissionId AND rp.roleId = ?
      WHERE p.status = 'active'
      ORDER BY p.module, p.name
    `, [roleId])

    res.json({
      success: true,
      data: permissions
    })
  } catch (error) {
    console.error('获取角色权限失败:', error)
    res.status(500).json({
      success: false,
      message: '获取角色权限失败',
      error: error.message
    })
  }
})

// 更新角色权限 (管理员)
router.put('/roles/:roleId/permissions', authenticateToken, checkPermission('roles:assign_permission'), async (req, res) => {
  try {
    const { roleId } = req.params
    const { permissionIds } = req.body
    const db = await getDb()

    // 开始事务
    await db.run('BEGIN TRANSACTION')

    try {
      // 删除现有权限
      await db.run('DELETE FROM role_permissions WHERE roleId = ?', [roleId])

      // 添加新权限
      if (permissionIds && permissionIds.length > 0) {
        const placeholders = permissionIds.map(() => '(?, ?)').join(',')
        const values = permissionIds.flatMap(permissionId => [roleId, permissionId])

        await db.run(`
          INSERT INTO role_permissions (roleId, permissionId)
          VALUES ${placeholders}
        `, values)
      }

      await db.run('COMMIT')

      res.json({
        success: true,
        message: '角色权限更新成功'
      })

      logAction(req, {
        action: '分配权限',
        module: 'roles',
        description: `更新角色权限: ID ${roleId}`,
        details: JSON.stringify(permissionIds)
      })
    } catch (error) {
      await db.run('ROLLBACK')
      throw error
    }
  } catch (error) {
    console.error('更新角色权限失败:', error)
    res.status(500).json({
      success: false,
      message: '更新角色权限失败',
      error: error.message
    })
  }
})

// 获取权限模块列表
router.get('/modules', authenticateToken, async (req, res) => {
  try {
    const db = await getDb()

    const modules = await db.all(`
      SELECT DISTINCT module
      FROM permissions
      WHERE status = 'active'
      ORDER BY module
    `)

    res.json({
      success: true,
      data: modules.map(m => m.module)
    })
  } catch (error) {
    console.error('获取权限模块失败:', error)
    res.status(500).json({
      success: false,
      message: '获取权限模块失败',
      error: error.message
    })
  }
})

// 批量检查权限
router.post('/check', authenticateToken, async (req, res) => {
  try {
    const { permissions } = req.body
    const db = await getDb()
    const userId = req.user.userId

    if (!Array.isArray(permissions)) {
      return res.status(400).json({
        success: false,
        message: '权限列表格式错误'
      })
    }

    // 获取用户所有权限
    const userPermissions = await db.all(`
      SELECT DISTINCT p.code
      FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permissionId
      JOIN user_roles ur ON rp.roleId = ur.roleId
      WHERE ur.userId = ?
    `, [userId])

    const userPermissionCodes = userPermissions.map(p => p.code)
    const hasAdminPermission = userPermissionCodes.includes('admin:*')

    // 检查每个权限
    const results = {}
    permissions.forEach(permission => {
      results[permission] = hasAdminPermission || userPermissionCodes.includes(permission)
    })

    res.json({
      success: true,
      data: results
    })
  } catch (error) {
    console.error('批量检查权限失败:', error)
    res.status(500).json({
      success: false,
      message: '批量检查权限失败',
      error: error.message
    })
  }
})

export default router
