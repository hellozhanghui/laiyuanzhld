import express from 'express'
import { db } from '../database/init.js'

const router = express.Router()

console.log('通知路由模块已加载')

// 获取未读通知数量 (必须放在:id路由之前)
router.get('/unread-count', (req, res) => {
  console.log('未读通知数量API被调用, req.path:', req.path)
  try {
    db.get(
      'SELECT COUNT(*) as count FROM notifications WHERE isRead = 0',
      [],
      (err, result) => {
        console.log('数据库查询结果:', { err, result })
        if (err) {
          console.error('未读数量查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // result 可能为 null 或 undefined，需要安全处理
        const count = result ? result.count : 0
        console.log('计算得到的未读数量:', count)

        res.json({
          success: true,
          data: count || 0
        })
      }
    )
  } catch (error) {
    console.error('获取未读数量错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 临时添加一个测试路由
router.get('/test', (req, res) => {
  console.log('测试路由被调用')
  res.json({ success: true, message: '测试路由工作正常' })
})

// 获取通知统计
router.get('/stats', (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    // 并行执行多个统计查询
    const queries = [
      {
        sql: 'SELECT COUNT(*) as total FROM notifications',
        params: []
      },
      {
        sql: 'SELECT COUNT(*) as unread FROM notifications WHERE isRead = 0',
        params: []
      },
      {
        sql: 'SELECT COUNT(*) as today FROM notifications WHERE DATE(createTime) = ?',
        params: [today]
      },
      {
        sql: 'SELECT COUNT(*) as thisWeek FROM notifications WHERE DATE(createTime) >= ?',
        params: [weekAgo]
      }
    ]

    let completed = 0
    const results = {}

    queries.forEach((query, index) => {
      db.get(query.sql, query.params, (err, result) => {
        if (err) {
          console.error('统计查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 根据查询类型存储结果
        const keys = ['total', 'unread', 'today', 'thisWeek']
        results[keys[index]] = Object.values(result)[0] || 0

        completed++
        if (completed === queries.length) {
          res.json({
            success: true,
            data: results
          })
        }
      })
    })
  } catch (error) {
    console.error('获取通知统计错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取通知列表
router.get('/', (req, res) => {
  console.log('通知列表API被调用')
  try {
    const { page = 1, size = 10, type, isRead, priority, category } = req.query
    const offset = (page - 1) * size

    let whereClause = 'WHERE 1=1'
    const params = []

    if (type) {
      whereClause += ' AND type = ?'
      params.push(type)
    }

    if (isRead !== undefined) {
      whereClause += ' AND isRead = ?'
      params.push(isRead)
    }

    if (priority) {
      whereClause += ' AND priority = ?'
      params.push(priority)
    }

    if (category) {
      whereClause += ' AND category = ?'
      params.push(category)
    }

    db.all(
      `SELECT * FROM notifications
       ${whereClause}
       ORDER BY createTime DESC
       LIMIT ? OFFSET ?`,
      [...params, size, offset],
      (err, notifications) => {
        if (err) {
          console.error('通知列表查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          `SELECT COUNT(*) as total FROM notifications ${whereClause}`,
          params,
          (err, countResult) => {
            if (err) {
              console.error('通知总数查询错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            res.json({
              success: true,
              data: {
                list: notifications || [],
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
    console.error('获取通知列表错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取通知详情
router.get('/:id', (req, res) => {
  console.log('通知详情API被调用, id:', req.params.id)
  try {
    const { id } = req.params



    db.get(
      'SELECT * FROM notifications WHERE id = ?',
      [id],
      (err, notification) => {
        if (err) {
          console.error('通知详情查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        if (!notification) {
          return res.status(404).json({
            success: false,
            message: '通知不存在'
          })
        }

        res.json({
          success: true,
          data: notification
        })
      }
    )
  } catch (error) {
    console.error('获取通知详情错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 标记通知为已读
router.post('/:id/read', (req, res) => {
  try {
    const { id } = req.params

    db.run(
      `UPDATE notifications SET
        isRead = 1,
        updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [id],
      function(err) {
        if (err) {
          console.error('标记已读错误:', err)
          return res.status(500).json({
            success: false,
            message: '标记已读失败'
          })
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: '通知不存在'
          })
        }

        res.json({
          success: true,
          message: '标记已读成功'
        })
      }
    )
  } catch (error) {
    console.error('标记已读错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 标记所有通知为已读
router.post('/mark-all-read', (req, res) => {
  try {
    db.run(
      `UPDATE notifications SET
        isRead = 1,
        updatedAt = CURRENT_TIMESTAMP
       WHERE isRead = 0`,
      [],
      function(err) {
        if (err) {
          console.error('批量标记已读错误:', err)
          return res.status(500).json({
            success: false,
            message: '批量标记失败'
          })
        }

        res.json({
          success: true,
          message: '全部标记已读成功'
        })
      }
    )
  } catch (error) {
    console.error('批量标记已读错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 删除通知
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params

    db.run(
      'DELETE FROM notifications WHERE id = ?',
      [id],
      function(err) {
        if (err) {
          console.error('删除通知错误:', err)
          return res.status(500).json({
            success: false,
            message: '删除通知失败'
          })
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: '通知不存在'
          })
        }

        res.json({
          success: true,
          message: '删除成功'
        })
      }
    )
  } catch (error) {
    console.error('删除通知错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取通知统计
router.get('/stats', (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    // 并行执行多个统计查询
    const queries = [
      {
        sql: 'SELECT COUNT(*) as total FROM notifications',
        params: []
      },
      {
        sql: 'SELECT COUNT(*) as unread FROM notifications WHERE isRead = 0',
        params: []
      },
      {
        sql: 'SELECT COUNT(*) as today FROM notifications WHERE DATE(createTime) = ?',
        params: [today]
      },
      {
        sql: 'SELECT COUNT(*) as thisWeek FROM notifications WHERE DATE(createTime) >= ?',
        params: [weekAgo]
      }
    ]

    let completed = 0
    const results = {}

    queries.forEach((query, index) => {
      db.get(query.sql, query.params, (err, result) => {
        if (err) {
          console.error('统计查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 根据查询类型存储结果
        const keys = ['total', 'unread', 'today', 'thisWeek']
        results[keys[index]] = Object.values(result)[0] || 0

        completed++
        if (completed === queries.length) {
          res.json({
            success: true,
            data: results
          })
        }
      })
    })
  } catch (error) {
    console.error('获取通知统计错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 创建通知（管理员功能）
router.post('/', (req, res) => {
  try {
    const notificationData = req.body
    const id = Date.now().toString()

    db.run(
      `INSERT INTO notifications (
        id, title, content, type, isRead, createTime, deviceId, deviceName,
        userId, userName, category, priority, actionUrl, metadata,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        id,
        notificationData.title,
        notificationData.content,
        notificationData.type || 'info',
        notificationData.isRead || 0,
        notificationData.createTime || new Date().toISOString(),
        notificationData.deviceId || null,
        notificationData.deviceName || null,
        notificationData.userId || req.user?.id || 'system',
        notificationData.userName || req.user?.realName || '系统',
        notificationData.category || null,
        notificationData.priority || 'medium',
        notificationData.actionUrl || null,
        JSON.stringify(notificationData.metadata || {})
      ],
      function(err) {
        if (err) {
          console.error('创建通知错误:', err)
          return res.status(500).json({
            success: false,
            message: '创建通知失败'
          })
        }

        res.json({
          success: true,
          message: '通知创建成功',
          data: { id }
        })
      }
    )
  } catch (error) {
    console.error('创建通知错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router
