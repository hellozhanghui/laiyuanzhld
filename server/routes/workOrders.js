import express from 'express'
import { db } from '../database/init.js'
import { v4 as uuidv4 } from 'uuid'
import { authenticateToken, checkPermission } from '../middleware/auth.js'
import { logAction } from '../utils/logger.js'

const router = express.Router()

// 所有路由都需要认证
router.use(authenticateToken)

// 获取工单列表
router.get('/', checkPermission('work_orders:view'), (req, res) => {
  try {
    const { page = 1, size = 10, status, priority, category, assigneeId, keyword } = req.query
    const offset = (page - 1) * size

    let whereClause = 'WHERE 1=1'
    const params = []

    if (status) {
      whereClause += ' AND w.status = ?'
      params.push(status)
    }
    if (priority) {
      whereClause += ' AND w.priority = ?'
      params.push(priority)
    }
    if (category) {
      whereClause += ' AND w.type = ?'
      params.push(category)
    }
    if (assigneeId) {
      whereClause += ' AND w.assigneeId = ?'
      params.push(assigneeId)
    }
    if (keyword) {
      whereClause += ' AND (w.title LIKE ? OR w.description LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    // 联表查询获取负责人姓名和创建人姓名
    const query = `
      SELECT w.*,
             u1.realName as assigneeName,
             u2.realName as creatorName
      FROM work_orders w
      LEFT JOIN users u1 ON w.assigneeId = u1.id
      LEFT JOIN users u2 ON w.creatorId = u2.id
      ${whereClause}
      ORDER BY w.createdAt DESC
      LIMIT ? OFFSET ?
    `

    db.all(query, [...params, size, offset], (err, rows) => {
      if (err) {
        console.error('获取工单列表错误:', err)
        return res.status(500).json({ success: false, message: '服务器内部错误' })
      }

      db.get(`SELECT COUNT(*) as total FROM work_orders w ${whereClause}`, params, (err, countResult) => {
        if (err) {
          console.error('获取工单总数错误:', err)
          return res.status(500).json({ success: false, message: '服务器内部错误' })
        }

        res.json({
          success: true,
          data: {
            list: rows || [],
            total: countResult?.total || 0,
            page: parseInt(page),
            size: parseInt(size)
          }
        })
      })
    })
  } catch (error) {
    console.error('获取工单列表错误:', error)
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 获取工单详情
router.get('/:id', checkPermission('work_orders:view'), (req, res) => {
  try {
    const { id } = req.params
    db.get(
      `SELECT w.*,
              u1.realName as assigneeName,
              u2.realName as creatorName
       FROM work_orders w
       LEFT JOIN users u1 ON w.assigneeId = u1.id
       LEFT JOIN users u2 ON w.creatorId = u2.id
       WHERE w.id = ?`,
      [id],
      (err, row) => {
        if (err) {
          console.error('获取工单详情错误:', err)
          return res.status(500).json({ success: false, message: '服务器内部错误' })
        }
        if (!row) return res.status(404).json({ success: false, message: '工单不存在' })
        res.json({ success: true, data: row })
    })
  } catch (error) {
    console.error('获取工单详情错误:', error)
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 创建工单
router.post('/', checkPermission('work_orders:create'), (req, res) => {
  try {
    const { title, description, type, priority, assigneeId, deviceId, dueAt } = req.body
    const creatorId = req.user.userId || null
    const id = uuidv4()
    const now = new Date().toISOString()
    const status = 'pending'

    if (!title) {
      return res.status(400).json({ success: false, message: '工单标题不能为空' })
    }

    // 验证 assigneeId 是否存在
    const checkAssignee = (callback) => {
      if (!assigneeId) return callback(null)
      db.get('SELECT id, realName FROM users WHERE id = ?', [assigneeId], (err, user) => {
        if (err) return callback(err)
        if (!user) return callback(new Error('指派的用户不存在'))
        callback(null, user)
      })
    }

    checkAssignee((err, assigneeUser) => {
      if (err) {
        return res.status(400).json({ success: false, message: err.message || '用户验证失败' })
      }

      db.run(
        `INSERT INTO work_orders (id, title, description, type, priority, status, assigneeId, creatorId, deviceId, dueAt, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, title, description || '', type || 'maintenance', priority || 'medium', status, assigneeId, creatorId, deviceId, dueAt, now, now],
        function(err) {
          if (err) {
            console.error('创建工单错误:', err)
            return res.status(500).json({ success: false, message: '创建工单失败' })
          }

          res.json({ success: true, message: '工单创建成功', data: { id } })

          logAction(req, {
            action: '创建工单',
            module: 'work_orders',
            description: `创建工单: ${title}`
          })

          // 发送通知给负责人
          if (assigneeId && assigneeUser) {
            createNotification({
              userId: assigneeId,
              userName: assigneeUser.realName,
              title: '新工单指派',
              content: `您有一个新的工单待处理: ${title}`,
              type: 'info',
              category: 'work_order',
              actionUrl: `/workorders/detail/${id}`
            })
          }
        }
      )
    })
  } catch (error) {
    console.error('创建工单错误:', error)
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 更新工单
router.put('/:id', checkPermission('work_orders:process'), (req, res) => {
  try {
    const { id } = req.params
    const { title, description, type, priority, status, assigneeId, dueAt } = req.body
    const now = new Date().toISOString()

    // 检查工单是否存在
    db.get('SELECT * FROM work_orders WHERE id = ?', [id], (err, currentOrder) => {
      if (err || !currentOrder) return res.status(404).json({ success: false, message: '工单不存在' })

      // 如果状态变为 completed，记录 completedAt
      let completedAt = currentOrder.completedAt
      if (status === 'completed' && currentOrder.status !== 'completed') {
        completedAt = now
      }

      // 验证 assigneeId
      const checkAssignee = (callback) => {
        if (!assigneeId || assigneeId === currentOrder.assigneeId) return callback(null)
        db.get('SELECT id, realName FROM users WHERE id = ?', [assigneeId], (err, user) => {
          if (err) return callback(err)
          if (!user) return callback(new Error('指派的用户不存在'))
          callback(null, user)
        })
      }

      checkAssignee((err, assigneeUser) => {
        if (err) return res.status(400).json({ success: false, message: err.message })

        db.run(
          `UPDATE work_orders
           SET title = ?, description = ?, type = ?, priority = ?, status = ?, assigneeId = ?, dueAt = ?, completedAt = ?, updatedAt = ?
           WHERE id = ?`,
          [
            title || currentOrder.title,
            description || currentOrder.description,
            type || currentOrder.type,
            priority || currentOrder.priority,
            status || currentOrder.status,
            assigneeId || currentOrder.assigneeId,
            dueAt || currentOrder.dueAt,
            completedAt,
            now,
            id
          ],
          function(err) {
            if (err) {
              console.error('更新工单错误:', err)
              return res.status(500).json({ success: false, message: '更新工单失败' })
            }

            res.json({ success: true, message: '工单更新成功' })

            logAction(req, {
              action: '更新工单',
              module: 'work_orders',
              description: `更新工单: ${title || currentOrder.code || id}`
            })

            // 如果负责人变更，发送通知
            if (assigneeId && assigneeId !== currentOrder.assigneeId && assigneeUser) {
              createNotification({
                userId: assigneeId,
                userName: assigneeUser.realName,
                title: '工单转派',
                content: `您被指派了新的工单: ${title || currentOrder.title}`,
                category: 'work_order',
                actionUrl: `/workorders/detail/${id}`
              })
            }
          }
        )
      })
    })

  } catch (error) {
    console.error('更新工单错误:', error)
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 更新状态 (快捷接口)
router.post('/:id/status', checkPermission('work_orders:process'), (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body
    if (!status) return res.status(400).json({ success: false, message: '状态不能为空' })

    const now = new Date().toISOString()

    db.get('SELECT * FROM work_orders WHERE id = ?', [id], (err, order) => {
       if (!order) return res.status(404).json({ success: false, message: '工单不存在' })

       let completedAt = order.completedAt
       if (status === 'completed' && order.status !== 'completed') {
         completedAt = now
       }

       db.run(
         'UPDATE work_orders SET status = ?, completedAt = ?, updatedAt = ? WHERE id = ?',
         [status, completedAt, now, id],
         (err) => {
            if (err) return res.status(500).json({ success: false, message: '状态更新失败' })
            res.json({ success: true, message: '状态更新成功' })

            logAction(req, {
              action: '更新状态',
              module: 'work_orders',
              description: `更新工单状态: ID ${id} -> ${status}`
            })
         }
       )
    })
  } catch (error) {
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 删除工单
router.delete('/:id', checkPermission('work_orders:create'), (req, res) => { // 通常只要有创建权限或特定删除权限
  try {
    const { id } = req.params
    db.run('DELETE FROM work_orders WHERE id = ?', [id], function(err) {
      if (err) return res.status(500).json({ success: false, message: '删除失败' })
      res.json({ success: true, message: '工单删除成功' })

      logAction(req, {
        action: '删除工单',
        module: 'work_orders',
        description: `删除工单: ID ${id}`
      })
    })
  } catch (error) {
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 获取工单日志
router.get('/:id/logs', checkPermission('work_orders:view'), (req, res) => {
  const { id } = req.params
  db.all('SELECT * FROM work_order_logs WHERE workOrderId = ? ORDER BY createdAt DESC', [id], (err, rows) => {
    if (err) return res.status(500).json({ success: false })
    res.json({ success: true, data: rows || [] })
  })
})

// 添加工单日志
router.post('/:id/logs', checkPermission('work_orders:process'), (req, res) => {
  const { id } = req.params
  const { content } = req.body
  const userId = req.user.userId
  const username = req.user.username

  if (!content) return res.status(400).json({ success: false, message: '日志内容必填' })

  const logId = uuidv4()
  db.run(
    'INSERT INTO work_order_logs (id, workOrderId, content, userId, userName, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
    [logId, id, content, userId, username, new Date().toISOString()],
    (err) => {
      if (err) return res.status(500).json({ success: false, message: '日志添加失败' })
      res.json({ success: true, message: '日志添加成功' })
    }
  )
})


// 简易通知帮助函数
function createNotification({ userId, userName, title, content, type = 'info', category, actionUrl }) {
  const id = uuidv4()
  const now = new Date().toISOString()
  db.run(
    `INSERT INTO notifications (id, userId, userName, title, content, type, category, actionUrl, isRead, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    [id, userId, userName, title, content, type, category, actionUrl, now],
    (err) => {
      if (err) console.error('通知创建失败:', err)
    }
  )
}

// 确保简易日志表存在
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS work_order_logs (
    id TEXT PRIMARY KEY,
    workOrderId TEXT NOT NULL,
    content TEXT NOT NULL,
    userId TEXT,
    userName TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  // 检查并添加字段，避免因字段已存在导致崩溃
  db.all("PRAGMA table_info(work_order_logs)", (err, columns) => {
    if (err) return
    const columnNames = columns.map(c => c.name)
    if (!columnNames.includes('userId')) {
      db.run(`ALTER TABLE work_order_logs ADD COLUMN userId TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.error(err)
      })
    }
    if (!columnNames.includes('userName')) {
      db.run(`ALTER TABLE work_order_logs ADD COLUMN userName TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) console.error(err)
      })
    }
  })
})

export default router
