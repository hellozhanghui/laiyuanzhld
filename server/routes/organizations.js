import express from 'express'
import { db } from '../database/init.js'
import { v4 as uuidv4 } from 'uuid'

import { authenticateToken, checkPermission } from '../middleware/auth.js'

const router = express.Router()

// 所有路由都需要认证
router.use(authenticateToken)

// 获取组织列表（树形结构）
router.get('/', checkPermission('orgs:view'), (req, res) => {
  try {
    db.all(
      `SELECT id, name, code, parentId, level, path, status, createdAt, updatedAt
       FROM organizations
       ORDER BY level, createdAt`,
      (err, organizations) => {
        if (err) {
          console.error('组织列表查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 构建树形结构
        const buildTree = (items, parentId = null) => {
          return items
            .filter(item => item.parentId === parentId)
            .map(item => ({
              ...item,
              children: buildTree(items, item.id)
            }))
        }

        const treeData = buildTree(organizations || [])

        res.json({
          success: true,
          data: treeData
        })
      }
    )
  } catch (error) {
    console.error('获取组织列表错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取组织详情
router.get('/:id', checkPermission('orgs:view'), (req, res) => {
  try {
    const { id } = req.params

    db.get(
      `SELECT id, name, code, parentId, level, path, status, createdAt, updatedAt
       FROM organizations
       WHERE id = ?`,
      [id],
      (err, organization) => {
        if (err) {
          console.error('组织详情查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        if (!organization) {
          return res.status(404).json({
            success: false,
            message: '组织不存在'
          })
        }

        res.json({
          success: true,
          data: organization
        })
      }
    )
  } catch (error) {
    console.error('获取组织详情错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 创建组织
router.post('/', checkPermission('orgs:create'), (req, res) => {
  try {
    const { name, code, parentId, status = 'active' } = req.body

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: '组织名称和编码不能为空'
      })
    }

    const id = uuidv4()
    const now = new Date().toISOString()

    // 计算层级和路径
    let level = 0
    let path = id

    if (parentId) {
      db.get(
        'SELECT level, path FROM organizations WHERE id = ?',
        [parentId],
        (err, parent) => {
          if (err) {
            console.error('查询父组织错误:', err)
            return res.status(500).json({
              success: false,
              message: '服务器内部错误'
            })
          }

          if (!parent) {
            return res.status(400).json({
              success: false,
              message: '父组织不存在'
            })
          }

          level = parent.level + 1
          path = `${parent.path}/${id}`

          insertOrganization()
        }
      )
    } else {
      insertOrganization()
    }

    function insertOrganization() {
      db.run(
        `INSERT INTO organizations (id, name, code, parentId, level, path, status, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, name, code, parentId || null, level, path, status, now, now],
        function(err) {
          if (err) {
            console.error('创建组织错误:', err)
            if (err.message.includes('UNIQUE constraint failed')) {
              return res.status(400).json({
                success: false,
                message: '组织编码已存在'
              })
            }
            return res.status(500).json({
              success: false,
              message: '服务器内部错误'
            })
          }

          res.json({
            success: true,
            message: '组织创建成功',
            data: { id }
          })
        }
      )
    }
  } catch (error) {
    console.error('创建组织错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 更新组织
router.put('/:id', checkPermission('orgs:edit'), (req, res) => {
  try {
    const { id } = req.params
    const { name, code, parentId, status } = req.body

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: '组织名称和编码不能为空'
      })
    }

    const now = new Date().toISOString()

    // 检查是否存在
    db.get(
      'SELECT * FROM organizations WHERE id = ?',
      [id],
      (err, organization) => {
        if (err) {
          console.error('查询组织错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        if (!organization) {
          return res.status(404).json({
            success: false,
            message: '组织不存在'
          })
        }

        // 检查编码是否重复（排除自己）
        db.get(
          'SELECT id FROM organizations WHERE code = ? AND id != ?',
          [code, id],
          (err, existing) => {
            if (err) {
              console.error('检查编码重复错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            if (existing) {
              return res.status(400).json({
                success: false,
                message: '组织编码已存在'
              })
            }

            // 更新组织
            db.run(
              `UPDATE organizations
               SET name = ?, code = ?, parentId = ?, status = ?, updatedAt = ?
               WHERE id = ?`,
              [name, code, parentId || null, status, now, id],
              function(err) {
                if (err) {
                  console.error('更新组织错误:', err)
                  return res.status(500).json({
                    success: false,
                    message: '服务器内部错误'
                  })
                }

                res.json({
                  success: true,
                  message: '组织更新成功'
                })
              }
            )
          }
        )
      }
    )
  } catch (error) {
    console.error('更新组织错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 删除组织
router.delete('/:id', checkPermission('orgs:delete'), (req, res) => {
  try {
    const { id } = req.params

    // 检查是否有子组织
    db.get(
      'SELECT COUNT(*) as count FROM organizations WHERE parentId = ?',
      [id],
      (err, result) => {
        if (err) {
          console.error('检查子组织错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        if (result.count > 0) {
          return res.status(400).json({
            success: false,
            message: '请先删除子组织'
          })
        }

        // 检查是否有用户属于该组织
        db.get(
          'SELECT COUNT(*) as count FROM users WHERE orgId = ?',
          [id],
          (err, result) => {
            if (err) {
              console.error('检查用户错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            if (result.count > 0) {
              return res.status(400).json({
                success: false,
                message: '该组织下还有用户，无法删除'
              })
            }

            // 删除组织
            db.run(
              'DELETE FROM organizations WHERE id = ?',
              [id],
              function(err) {
                if (err) {
                  console.error('删除组织错误:', err)
                  return res.status(500).json({
                    success: false,
                    message: '服务器内部错误'
                  })
                }

                res.json({
                  success: true,
                  message: '组织删除成功'
                })
              }
            )
          }
        )
      }
    )
  } catch (error) {
    console.error('删除组织错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取组织下的用户列表
router.get('/:id/users', checkPermission('users:view'), (req, res) => {
  try {
    const { id } = req.params
    const { page = 1, size = 10 } = req.query
    const offset = (page - 1) * size

    db.all(
      `SELECT id, username, realName, email, phone, avatar, status, createdAt, updatedAt
       FROM users
       WHERE orgId = ?
       ORDER BY createdAt DESC
       LIMIT ? OFFSET ?`,
      [id, size, offset],
      (err, users) => {
        if (err) {
          console.error('查询组织用户错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          'SELECT COUNT(*) as total FROM users WHERE orgId = ?',
          [id],
          (err, countResult) => {
            if (err) {
              console.error('查询用户总数错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            res.json({
              success: true,
              data: {
                list: users || [],
                total: countResult.total || 0,
                page: parseInt(page),
                size: parseInt(size)
              }
            })
          }
        )
      }
    )
  } catch (error) {
    console.error('获取组织用户错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router
