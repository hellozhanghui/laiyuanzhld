import express from 'express'
import { db } from '../database/init.js'
import { v4 as uuidv4 } from 'uuid'

const router = express.Router()

// 获取操作日志列表
router.get('/', (req, res) => {
  try {
    const {
      page = 1,
      size = 10,
      keyword,
      userId,
      action,
      module,
      level,
      startTime,
      endTime
    } = req.query
    const offset = (page - 1) * size

    let whereClause = 'WHERE 1=1'
    const params = []

    if (keyword) {
      whereClause += ' AND (description LIKE ? OR details LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    if (userId) {
      whereClause += ' AND userId = ?'
      params.push(userId)
    }

    if (action) {
      whereClause += ' AND action = ?'
      params.push(action)
    }

    if (module) {
      whereClause += ' AND module = ?'
      params.push(module)
    }

    if (level) {
      whereClause += ' AND level = ?'
      params.push(level)
    }

    if (startTime) {
      whereClause += ' AND createdAt >= ?'
      params.push(startTime)
    }

    if (endTime) {
      whereClause += ' AND createdAt <= ?'
      params.push(endTime)
    }

    db.all(
      `SELECT l.id, l.userId, l.username, l.action, l.module, l.level, l.description,
              l.details, l.ip, l.userAgent, l.createdAt,
              u.realName as userRealName
       FROM logs l
       LEFT JOIN users u ON l.userId = u.id
       ${whereClause}
       ORDER BY l.createdAt DESC
       LIMIT ? OFFSET ?`,
      [...params, size, offset],
      (err, logs) => {
        if (err) {
          console.error('操作日志查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          `SELECT COUNT(*) as total FROM logs ${whereClause}`,
          params,
          (err, countResult) => {
            if (err) {
              console.error('操作日志总数查询错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            res.json({
              success: true,
              data: {
                list: logs || [],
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
    console.error('获取操作日志列表错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取日志详情
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params

    db.get(
      `SELECT l.*, u.realName as userRealName, u.email as userEmail
       FROM logs l
       LEFT JOIN users u ON l.userId = u.id
       WHERE l.id = ?`,
      [id],
      (err, log) => {
        if (err) {
          console.error('操作日志查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        if (!log) {
          return res.status(404).json({
            success: false,
            message: '操作日志不存在'
          })
        }

        res.json({
          success: true,
          data: log
        })
      }
    )
  } catch (error) {
    console.error('获取操作日志详情错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 创建操作日志
router.post('/', (req, res) => {
  try {
    const {
      userId,
      username,
      action,
      module,
      level = 'info',
      description,
      details,
      ip,
      userAgent
    } = req.body

    if (!userId || !username || !action || !module || !description) {
      return res.status(400).json({
        success: false,
        message: '用户ID、用户名、操作、模块和描述不能为空'
      })
    }

    const id = uuidv4()
    const now = new Date().toISOString()

    db.run(
      `INSERT INTO logs (id, userId, username, action, module, level, description, details, ip, userAgent, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, username, action, module, level, description, details || '', ip || '', userAgent || '', now],
      function(err) {
        if (err) {
          console.error('创建操作日志错误:', err)
          return res.status(500).json({
            success: false,
            message: '创建操作日志失败'
          })
        }

        res.json({
          success: true,
          message: '操作日志创建成功',
          data: { id }
        })
      }
    )
  } catch (error) {
    console.error('创建操作日志错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 批量删除操作日志
router.delete('/batch', (req, res) => {
  try {
    const { ids } = req.body

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '日志ID列表不能为空'
      })
    }

    const placeholders = ids.map(() => '?').join(',')
    db.run(
      `DELETE FROM logs WHERE id IN (${placeholders})`,
      ids,
      function(err) {
        if (err) {
          console.error('批量删除操作日志错误:', err)
          return res.status(500).json({
            success: false,
            message: '批量删除操作日志失败'
          })
        }

        res.json({
          success: true,
          message: `成功删除 ${this.changes} 条操作日志`
        })
      }
    )
  } catch (error) {
    console.error('批量删除操作日志错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 清空操作日志
router.delete('/clear', (req, res) => {
  try {
    const { confirm } = req.body

    if (confirm !== 'yes') {
      return res.status(400).json({
        success: false,
        message: '请确认清空操作'
      })
    }

    db.run('DELETE FROM logs', function(err) {
      if (err) {
        console.error('清空操作日志错误:', err)
        return res.status(500).json({
          success: false,
          message: '清空操作日志失败'
        })
      }

      res.json({
        success: true,
        message: `成功清空 ${this.changes} 条操作日志`
      })
    })
  } catch (error) {
    console.error('清空操作日志错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取日志统计
router.get('/stats/summary', (req, res) => {
  try {
    const { days = 7 } = req.query
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - parseInt(days))

    // 获取总日志数
    db.get('SELECT COUNT(*) as total FROM logs', (err, totalResult) => {
      if (err) {
        console.error('获取日志总数错误:', err)
        return res.status(500).json({
          success: false,
          message: '服务器内部错误'
        })
      }

      // 获取今日日志数
      const today = new Date().toISOString().split('T')[0]
      db.get('SELECT COUNT(*) as today FROM logs WHERE DATE(createdAt) = ?', [today], (err, todayResult) => {
        if (err) {
          console.error('获取今日日志数错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取各模块日志统计
        db.all(
          'SELECT module, COUNT(*) as count FROM logs GROUP BY module ORDER BY count DESC LIMIT 10',
          (err, moduleStats) => {
            if (err) {
              console.error('获取模块统计错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            // 获取各操作日志统计
            db.all(
              'SELECT action, COUNT(*) as count FROM logs GROUP BY action ORDER BY count DESC LIMIT 10',
              (err, actionStats) => {
                if (err) {
                  console.error('获取操作统计错误:', err)
                  return res.status(500).json({
                    success: false,
                    message: '服务器内部错误'
                  })
                }

                res.json({
                  success: true,
                  data: {
                    total: totalResult.total || 0,
                    today: todayResult.today || 0,
                    moduleStats: moduleStats || [],
                    actionStats: actionStats || []
                  }
                })
              }
            )
          }
        )
      })
    })
  } catch (error) {
    console.error('获取日志统计错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router
