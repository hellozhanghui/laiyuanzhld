import express from 'express'
import { db } from '../database/init.js'
import { v4 as uuidv4 } from 'uuid'

import { authenticateToken, checkPermission } from '../middleware/auth.js'

const router = express.Router()

// 所有路由都需要认证
router.use(authenticateToken)

// 获取字典类型列表
router.get('/types', checkPermission('dict:view'), (req, res) => {
  try {
    const { page = 1, size = 10, keyword } = req.query
    const offset = (page - 1) * size

    let whereClause = 'WHERE 1=1'
    const params = []

    if (keyword) {
      whereClause += ' AND (name LIKE ? OR code LIKE ? OR description LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
    }

    db.all(
      `SELECT id, code, name, description, createdAt, updatedAt
       FROM dict_types
       ${whereClause}
       ORDER BY createdAt DESC
       LIMIT ? OFFSET ?`,
      [...params, size, offset],
      (err, types) => {
        if (err) {
          console.error('字典类型查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          `SELECT COUNT(*) as total FROM dict_types ${whereClause}`,
          params,
          (err, countResult) => {
            if (err) {
              console.error('字典类型总数查询错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            res.json({
              success: true,
              data: {
                list: types || [],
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
    console.error('获取字典类型列表错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取字典类型详情（包含字典项）
router.get('/types/:id', checkPermission('dict:view'), (req, res) => {
  try {
    const { id } = req.params

    db.get(
      `SELECT id, code, name, description, createdAt, updatedAt
       FROM dict_types
       WHERE id = ?`,
      [id],
      (err, type) => {
        if (err) {
          console.error('字典类型查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        if (!type) {
          return res.status(404).json({
            success: false,
            message: '字典类型不存在'
          })
        }

        // 获取字典项
        db.all(
          `SELECT id, code, name, value, sort, status, createdAt, updatedAt
           FROM dict_items
           WHERE typeId = ?
           ORDER BY sort, createdAt`,
          [id],
          (err, items) => {
            if (err) {
              console.error('字典项查询错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            res.json({
              success: true,
              data: {
                ...type,
                items: items || []
              }
            })
          }
        )
      }
    )
  } catch (error) {
    console.error('获取字典类型详情错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 创建字典类型
router.post('/types', checkPermission('dict:create'), (req, res) => {
  try {
    const { code, name, description } = req.body

    if (!code || !name) {
      return res.status(400).json({
        success: false,
        message: '字典编码和名称不能为空'
      })
    }

    const id = uuidv4()
    const now = new Date().toISOString()

    // 检查编码是否重复
    db.get('SELECT id FROM dict_types WHERE code = ?', [code], (err, existing) => {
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
          message: '字典编码已存在'
        })
      }

      db.run(
        `INSERT INTO dict_types (id, code, name, description, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, code, name, description || '', now, now],
        function(err) {
          if (err) {
            console.error('创建字典类型错误:', err)
            return res.status(500).json({
              success: false,
              message: '创建字典类型失败'
            })
          }

          res.json({
            success: true,
            message: '字典类型创建成功',
            data: { id }
          })
        }
      )
    })
  } catch (error) {
    console.error('创建字典类型错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 更新字典类型
router.put('/types/:id', checkPermission('dict:edit'), (req, res) => {
  try {
    const { id } = req.params
    const { code, name, description } = req.body

    if (!code || !name) {
      return res.status(400).json({
        success: false,
        message: '字典编码和名称不能为空'
      })
    }

    const now = new Date().toISOString()

    // 检查字典类型是否存在
    db.get('SELECT * FROM dict_types WHERE id = ?', [id], (err, dictType) => {
      if (err) {
        console.error('查询字典类型错误:', err)
        return res.status(500).json({
          success: false,
          message: '服务器内部错误'
        })
      }

      if (!dictType) {
        return res.status(404).json({
          success: false,
          message: '字典类型不存在'
        })
      }

      // 检查编码是否重复（排除自己）
      db.get('SELECT id FROM dict_types WHERE code = ? AND id != ?', [code, id], (err, existing) => {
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
            message: '字典编码已存在'
          })
        }

        db.run(
          `UPDATE dict_types
           SET code = ?, name = ?, description = ?, updatedAt = ?
           WHERE id = ?`,
          [code, name, description || '', now, id],
          function(err) {
            if (err) {
              console.error('更新字典类型错误:', err)
              return res.status(500).json({
                success: false,
                message: '更新字典类型失败'
              })
            }

            res.json({
              success: true,
              message: '字典类型更新成功'
            })
          }
        )
      })
    })
  } catch (error) {
    console.error('更新字典类型错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 删除字典类型
router.delete('/types/:id', checkPermission('dict:delete'), (req, res) => {
  try {
    const { id } = req.params

    // 检查是否有字典项
    db.get('SELECT COUNT(*) as count FROM dict_items WHERE typeId = ?', [id], (err, result) => {
      if (err) {
        console.error('检查字典项错误:', err)
        return res.status(500).json({
          success: false,
          message: '服务器内部错误'
        })
      }

      if (result.count > 0) {
        return res.status(400).json({
          success: false,
          message: '请先删除该字典类型下的所有字典项'
        })
      }

      db.run('DELETE FROM dict_types WHERE id = ?', [id], function(err) {
        if (err) {
          console.error('删除字典类型错误:', err)
          return res.status(500).json({
            success: false,
            message: '删除字典类型失败'
          })
        }

        res.json({
          success: true,
          message: '字典类型删除成功'
        })
      })
    })
  } catch (error) {
    console.error('删除字典类型错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取字典项列表
router.get('/items', checkPermission('dict:view'), (req, res) => {
  try {
    const { typeId, page = 1, size = 10 } = req.query
    const offset = (page - 1) * size

    let whereClause = 'WHERE 1=1'
    const params = []

    if (typeId) {
      whereClause += ' AND typeId = ?'
      params.push(typeId)
    }

    db.all(
      `SELECT di.id, di.code, di.name, di.value, di.sort, di.status, di.createdAt, di.updatedAt,
              dt.code as typeCode, dt.name as typeName
       FROM dict_items di
       JOIN dict_types dt ON di.typeId = dt.id
       ${whereClause}
       ORDER BY di.sort, di.createdAt
       LIMIT ? OFFSET ?`,
      [...params, size, offset],
      (err, items) => {
        if (err) {
          console.error('字典项查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          `SELECT COUNT(*) as total FROM dict_items ${whereClause}`,
          params,
          (err, countResult) => {
            if (err) {
              console.error('字典项总数查询错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            res.json({
              success: true,
              data: {
                list: items || [],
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
    console.error('获取字典项列表错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 创建字典项
router.post('/items', checkPermission('dict:create'), (req, res) => {
  try {
    const { typeId, code, name, value, sort = 0, status = 'active' } = req.body

    if (!typeId || !code || !name) {
      return res.status(400).json({
        success: false,
        message: '字典类型、编码和名称不能为空'
      })
    }

    const id = uuidv4()
    const now = new Date().toISOString()

    // 检查编码是否重复
    db.get('SELECT id FROM dict_items WHERE typeId = ? AND code = ?', [typeId, code], (err, existing) => {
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
          message: '该字典类型下编码已存在'
        })
      }

      db.run(
        `INSERT INTO dict_items (id, typeId, code, name, value, sort, status, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, typeId, code, name, value || '', sort, status, now, now],
        function(err) {
          if (err) {
            console.error('创建字典项错误:', err)
            return res.status(500).json({
              success: false,
              message: '创建字典项失败'
            })
          }

          res.json({
            success: true,
            message: '字典项创建成功',
            data: { id }
          })
        }
      )
    })
  } catch (error) {
    console.error('创建字典项错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 更新字典项
router.put('/items/:id', checkPermission('dict:edit'), (req, res) => {
  try {
    const { id } = req.params
    const { code, name, value, sort, status } = req.body

    if (!code || !name) {
      return res.status(400).json({
        success: false,
        message: '字典编码和名称不能为空'
      })
    }

    const now = new Date().toISOString()

    // 获取字典项信息
    db.get('SELECT * FROM dict_items WHERE id = ?', [id], (err, item) => {
      if (err) {
        console.error('查询字典项错误:', err)
        return res.status(500).json({
          success: false,
          message: '服务器内部错误'
        })
      }

      if (!item) {
        return res.status(404).json({
          success: false,
          message: '字典项不存在'
        })
      }

      // 检查编码是否重复（排除自己）
      db.get('SELECT id FROM dict_items WHERE typeId = ? AND code = ? AND id != ?', [item.typeId, code, id], (err, existing) => {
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
            message: '该字典类型下编码已存在'
          })
        }

        db.run(
          `UPDATE dict_items
           SET code = ?, name = ?, value = ?, sort = ?, status = ?, updatedAt = ?
           WHERE id = ?`,
          [code, name, value || '', sort || 0, status || item.status, now, id],
          function(err) {
            if (err) {
              console.error('更新字典项错误:', err)
              return res.status(500).json({
                success: false,
                message: '更新字典项失败'
              })
            }

            res.json({
              success: true,
              message: '字典项更新成功'
            })
          }
        )
      })
    })
  } catch (error) {
    console.error('更新字典项错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 删除字典项
router.delete('/items/:id', checkPermission('dict:delete'), (req, res) => {
  try {
    const { id } = req.params

    db.run('DELETE FROM dict_items WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('删除字典项错误:', err)
        return res.status(500).json({
          success: false,
          message: '删除字典项失败'
        })
      }

      res.json({
        success: true,
        message: '字典项删除成功'
      })
    })
  } catch (error) {
    console.error('删除字典项错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 批量删除字典项
router.delete('/items/batch', checkPermission('dict:delete'), (req, res) => {
  try {
    const { ids } = req.body

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '字典项ID列表不能为空'
      })
    }

    const placeholders = ids.map(() => '?').join(',')
    db.run(
      `DELETE FROM dict_items WHERE id IN (${placeholders})`,
      ids,
      function(err) {
        if (err) {
          console.error('批量删除字典项错误:', err)
          return res.status(500).json({
            success: false,
            message: '批量删除字典项失败'
          })
        }

        res.json({
          success: true,
          message: `成功删除 ${this.changes} 个字典项`
        })
      }
    )
  } catch (error) {
    console.error('批量删除字典项错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router
