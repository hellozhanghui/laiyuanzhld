import express from 'express'
import { db } from '../database/init.js'
import bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'

import { authenticateToken, checkPermission } from '../middleware/auth.js'
import { logAction } from '../utils/logger.js'

const router = express.Router()

// 所有路由都需要认证
router.use(authenticateToken)

// 获取用户列表
router.get('/', checkPermission('users:view'), (req, res) => {
  try {
    const { page = 1, size = 10, keyword, status, orgId } = req.query
    const offset = (page - 1) * size

    let whereClause = 'WHERE 1=1'
    const params = []

    if (keyword) {
      whereClause += ' AND (username LIKE ? OR realName LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    if (status) {
      whereClause += ' AND status = ?'
      params.push(status)
    }

    if (orgId) {
      whereClause += ' AND orgId = ?'
      params.push(orgId)
    }

    db.all(
      `SELECT id, username, realName, email, phone, avatar, status, orgId, orgName, createdAt, updatedAt
       FROM users
       ${whereClause}
       ORDER BY createdAt DESC
       LIMIT ? OFFSET ?`,
      [...params, size, offset],
      (err, users) => {
        if (err) {
          console.error('用户列表查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          `SELECT COUNT(*) as total FROM users ${whereClause}`,
          params,
          (err, countResult) => {
            if (err) {
              console.error('用户总数查询错误:', err)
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
    console.error('获取用户列表错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取用户角色
router.get('/:id/roles', checkPermission('users:view'), (req, res) => {
  try {
    const { id } = req.params

    db.all(
      `SELECT r.id, r.name, r.description, r.status
       FROM roles r
       JOIN user_roles ur ON r.id = ur.roleId
       WHERE ur.userId = ?
       ORDER BY r.name`,
      [id],
      (err, roles) => {
        if (err) {
          console.error('获取用户角色错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        res.json({
          success: true,
          data: roles || []
        })
      }
    )
  } catch (error) {
    console.error('获取用户角色错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 批量删除用户 (必须在 /:id 之前)
router.delete('/batch', checkPermission('users:delete'), (req, res) => {
  try {
    const { ids } = req.body

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '用户ID列表不能为空'
      })
    }

    const placeholders = ids.map(() => '?').join(',')
    db.run(
      `DELETE FROM users WHERE id IN (${placeholders})`,
      ids,
      function(err) {
        if (err) {
          console.error('批量删除用户错误:', err)
          return res.status(500).json({
            success: false,
            message: '批量删除用户失败'
          })
        }

        res.json({
          success: true,
          message: `成功删除 ${this.changes} 个用户`
        })

        logAction(req, {
          action: '批量删除用户',
          module: 'users',
          description: `批量删除用户: ${ids.length} 个`,
          details: JSON.stringify(ids)
        })
      }
    )
  } catch (error) {
    console.error('批量删除用户错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 设置用户角色 (必须在 /:id 之前)
router.put('/roles', checkPermission('users:assign_role'), (req, res) => {
  try {
    const { userId, roleIds } = req.body

    if (!userId || !Array.isArray(roleIds)) {
      return res.status(400).json({
        success: false,
        message: '用户ID和角色ID列表不能为空'
      })
    }

    // 开始事务
    db.run('BEGIN TRANSACTION', (err) => {
      if (err) {
        console.error('开始事务错误:', err)
        return res.status(500).json({
          success: false,
          message: '服务器内部错误'
        })
      }

      // 删除现有角色
      db.run('DELETE FROM user_roles WHERE userId = ?', [userId], (err) => {
        if (err) {
          console.error('删除用户角色错误:', err)
          db.run('ROLLBACK')
          return res.status(500).json({
            success: false,
            message: '删除用户角色失败'
          })
        }

        // 添加新角色
        if (roleIds.length > 0) {
          const placeholders = roleIds.map(() => '(?, ?)').join(',')
          const values = roleIds.flatMap(roleId => [userId, roleId])

          db.run(
            `INSERT INTO user_roles (userId, roleId) VALUES ${placeholders}`,
            values,
            (err) => {
              if (err) {
                console.error('添加用户角色错误:', err)
                db.run('ROLLBACK')
                return res.status(500).json({
                  success: false,
                  message: '添加用户角色失败'
                })
              }

              db.run('COMMIT', (err) => {
                if (err) {
                  console.error('提交事务错误:', err)
                  return res.status(500).json({
                    success: false,
                    message: '提交事务失败'
                  })
                }

                res.json({
                  success: true,
                  message: '用户角色设置成功'
                })
              })
            }
          )
        } else {
          db.run('COMMIT', (err) => {
            if (err) {
              console.error('提交事务错误:', err)
              return res.status(500).json({
                success: false,
                message: '提交事务失败'
              })
            }

            res.json({
              success: true,
              message: '用户角色设置成功'
            })
          })
        }
      })
    })
  } catch (error) {
    console.error('设置用户角色错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取用户信息
router.get('/:id', checkPermission('users:view'), (req, res) => {
  try {
    const { id } = req.params

    db.get(
      `SELECT id, username, realName, email, phone, avatar, status, orgId, orgName, createdAt, updatedAt
       FROM users
       WHERE id = ?`,
      [id],
      (err, user) => {
        if (err) {
          console.error('用户查询错误:', err)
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

        res.json({
          success: true,
          data: user
        })
      }
    )
  } catch (error) {
    console.error('获取用户信息错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 创建用户
router.post('/', checkPermission('users:create'), (req, res) => {
  try {
    const { username, realName, email, phone, password, orgId, status = 'active' } = req.body

    if (!username || !realName || !password) {
      return res.status(400).json({
        success: false,
        message: '用户名、姓名和密码不能为空'
      })
    }

    const id = uuidv4()
    const now = new Date().toISOString()

    // 检查用户名是否重复
    db.get('SELECT id FROM users WHERE username = ?', [username], async (err, existing) => {
      if (err) {
        console.error('检查用户名重复错误:', err)
        return res.status(500).json({
          success: false,
          message: '服务器内部错误'
        })
      }

      if (existing) {
        return res.status(400).json({
          success: false,
          message: '用户名已存在'
        })
      }

      try {
        // 加密密码
        const hashedPassword = await bcrypt.hash(password, 10)

        // 获取组织名称
        db.get('SELECT name FROM organizations WHERE id = ?', [orgId], (err, org) => {
          if (err) {
            console.error('获取组织信息错误:', err)
            return res.status(500).json({
              success: false,
              message: '服务器内部错误'
            })
          }

          const orgName = org ? org.name : ''

          db.run(
            `INSERT INTO users (id, username, realName, email, phone, password, avatar, status, orgId, orgName, createdAt, updatedAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, username, realName, email || '', phone || '', hashedPassword, '', status, orgId || '', orgName, now, now],
            function(err) {
              if (err) {
                console.error('创建用户错误:', err)
                return res.status(500).json({
                  success: false,
                  message: '创建用户失败'
                })
              }

              res.json({
                success: true,
                message: '用户创建成功',
                data: { id }
              })

              logAction(req, {
                action: '创建用户',
                module: 'users',
                description: `创建用户: ${username} (${realName})`
              })
            }
          )
        })
      } catch (hashError) {
        console.error('密码加密错误:', hashError)
        return res.status(500).json({
          success: false,
          message: '密码加密失败'
        })
      }
    })
  } catch (error) {
    console.error('创建用户错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 更新用户
router.put('/:id', checkPermission('users:edit'), (req, res) => {
  try {
    const { id } = req.params
    const { realName, email, phone, orgId, status, avatar } = req.body

    if (!realName) {
      return res.status(400).json({
        success: false,
        message: '姓名不能为空'
      })
    }

    const now = new Date().toISOString()

    // 检查用户是否存在
    db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
      if (err) {
        console.error('查询用户错误:', err)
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

      // 获取新组织名称
      const updateUser = () => {
        let orgName = user.orgName
        if (orgId && orgId !== user.orgId) {
          db.get('SELECT name FROM organizations WHERE id = ?', [orgId], (err, org) => {
            if (err) {
              console.error('获取组织信息错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }
            orgName = org ? org.name : ''
            performUpdate(orgName)
          })
        } else {
          performUpdate(orgName)
        }
      }

      const performUpdate = (orgName) => {
        db.run(
          `UPDATE users
           SET realName = ?, email = ?, phone = ?, orgId = ?, orgName = ?, status = ?, avatar = ?, updatedAt = ?
           WHERE id = ?`,
          [realName, email || '', phone || '', orgId || user.orgId, orgName, status || user.status, avatar || '', now, id],
          function(err) {
            if (err) {
              console.error('更新用户错误:', err)
              return res.status(500).json({
                success: false,
                message: '更新用户失败'
              })
            }

            res.json({
              success: true,
              message: '用户更新成功'
            })

            logAction(req, {
              action: '更新用户',
              module: 'users',
              description: `更新用户信息: ID ${id}`
            })
          }
        )
      }

      updateUser()
    })
  } catch (error) {
    console.error('更新用户错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 删除用户
router.delete('/:id', checkPermission('users:delete'), (req, res) => {
  try {
    const { id } = req.params

    // 检查用户是否存在
    db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
      if (err) {
        console.error('查询用户错误:', err)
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

      db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
        if (err) {
          console.error('删除用户错误:', err)
          return res.status(500).json({
            success: false,
            message: '删除用户失败'
          })
        }

        res.json({
          success: true,
          message: '用户删除成功'
        })

        logAction(req, {
          action: '删除用户',
          module: 'users',
          description: `删除用户: ID ${id}`
        })
      })
    })
  } catch (error) {
    console.error('删除用户错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 重置用户密码
router.put('/:id/password', checkPermission('users:reset_password'), (req, res) => {
  try {
    const { id } = req.params
    const { newPassword } = req.body

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: '密码不能为空且长度不能少于6位'
      })
    }

    // 检查用户是否存在
    db.get('SELECT * FROM users WHERE id = ?', [id], async (err, user) => {
      if (err) {
        console.error('查询用户错误:', err)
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

      try {
        // 加密新密码
        const hashedPassword = await bcrypt.hash(newPassword, 10)

        db.run(
          'UPDATE users SET password = ?, updatedAt = ? WHERE id = ?',
          [hashedPassword, new Date().toISOString(), id],
          function(err) {
            if (err) {
              console.error('重置密码错误:', err)
              return res.status(500).json({
                success: false,
                message: '重置密码失败'
              })
            }

            res.json({
              success: true,
              message: '密码重置成功'
            })

            logAction(req, {
              action: '重置密码',
              module: 'users',
              description: `重置用户密码: ID ${id}`
            })
          }
        )
      } catch (hashError) {
        console.error('密码加密错误:', hashError)
        return res.status(500).json({
          success: false,
          message: '密码加密失败'
        })
      }
    })
  } catch (error) {
    console.error('重置密码错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 更新用户状态
router.put('/:id/status', checkPermission('users:status'), (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: '状态值无效'
      })
    }

    db.run(
      'UPDATE users SET status = ?, updatedAt = ? WHERE id = ?',
      [status, new Date().toISOString(), id],
      function(err) {
        if (err) {
          console.error('更新用户状态错误:', err)
          return res.status(500).json({
            success: false,
            message: '更新用户状态失败'
          })
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: '用户不存在'
          })
        }

        res.json({
          success: true,
          message: '用户状态更新成功'
        })

        logAction(req, {
          action: '更新状态',
          module: 'users',
          description: `更新用户状态: ID ${id} -> ${status}`
        })
      }
    )
  } catch (error) {
    console.error('更新用户状态错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router
