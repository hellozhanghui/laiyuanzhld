import express from 'express'
import { db } from '../database/init.js'

const router = express.Router()

// 获取设备列表
router.get('/', (req, res) => {
  try {
    const { page = 1, size = 10, keyword, type, status, orgId } = req.query
    const offset = (page - 1) * size

    // 特殊：type=lantern 时，透传 lantern_controllers 状态，兼容模拟设备
    if (type === 'lantern') {
      const where = []
      const params = []
      if (keyword) { where.push('c.id LIKE ? OR c.name LIKE ?'); params.push(`%${keyword}%`, `%${keyword}%`) }
      if (status) { where.push('c.cloud_status = ?'); params.push(status) }
      const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
      const limit = parseInt(size)
      const offsetNum = (parseInt(page) - 1) * limit
      const sql = `SELECT c.id, c.name, c.cloud_status as status, (c.cloud_status='online') as online,
                          NULL as code, 'lantern' as type, NULL as latitude, NULL as longitude,
                          NULL as address, NULL as orgId, NULL as orgName,
                          c.updatedAt, c.last_online_at
                   FROM lantern_controllers c
                   ${whereSql}
                   ORDER BY c.updatedAt DESC
                   LIMIT ? OFFSET ?`
      db.all(sql, [...params, limit, offsetNum], (err, rows) => {
        if (err) return res.status(500).json({ success:false, message: '服务器内部错误' })
        db.get(`SELECT COUNT(*) as total FROM lantern_controllers c ${whereSql}`, params, (e2, count) => {
          if (e2) return res.status(500).json({ success:false, message: '服务器内部错误' })
          return res.json({ success:true, data: { list: rows || [], total: count?.total||0, page: parseInt(page), size: limit } })
        })
      })
      return
    }

    let whereClause = 'WHERE 1=1'
    const params = []

    if (keyword) {
      whereClause += ' AND (name LIKE ? OR code LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    if (type) {
      whereClause += ' AND type = ?'
      params.push(type)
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
      `SELECT * FROM devices
       ${whereClause}
       ORDER BY createdAt DESC
       LIMIT ? OFFSET ?`,
      [...params, size, offset],
      (err, devices) => {
        if (err) {
          console.error('设备列表查询错误:', err)
          return res.status(500).json({ success: false, message: '服务器内部错误' })
        }

        db.get(`SELECT COUNT(*) as total FROM devices ${whereClause}`, params, (err, countResult) => {
          if (err) return res.status(500).json({ success: false, message: '服务器内部错误' })
          res.json({ success: true, data: { list: devices || [], total: countResult.total || 0, page: parseInt(page), size: parseInt(size) } })
        })
      }
    )
  } catch (error) {
    console.error('获取设备列表错误:', error)
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 获取设备详情
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params

    db.get('SELECT * FROM devices WHERE id = ?', [id], (err, device) => {
      if (err) return res.status(500).json({ success: false, message: '服务器内部错误' })
      if (!device) return res.status(404).json({ success: false, message: '设备不存在' })
      res.json({ success: true, data: device })
    })
  } catch (error) {
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 创建设备
router.post('/', (req, res) => {
  try {
    const deviceData = req.body
    const id = Date.now().toString()

    db.run(
      `INSERT INTO devices (
        id, name, code, type, status, online, latitude, longitude,
        address, orgId, orgName, properties, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        id,
        deviceData.name,
        deviceData.code,
        deviceData.type,
        deviceData.status || 'offline',
        deviceData.online || 0,
        deviceData.latitude,
        deviceData.longitude,
        deviceData.address,
        deviceData.orgId,
        deviceData.orgName,
        JSON.stringify(deviceData.properties || {})
      ],
      function(err) {
        if (err) {
          console.error('创建设备错误:', err)
          return res.status(500).json({
            success: false,
            message: '创建设备失败'
          })
        }

        res.json({
          success: true,
          message: '设备创建成功',
          data: { id }
        })
      }
    )
  } catch (error) {
    console.error('创建设备错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 更新设备
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params
    const deviceData = req.body

    db.run(
      `UPDATE devices SET
        name = ?, code = ?, type = ?, status = ?, online = ?,
        latitude = ?, longitude = ?, address = ?, orgId = ?,
        orgName = ?, properties = ?, updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        deviceData.name,
        deviceData.code,
        deviceData.type,
        deviceData.status,
        deviceData.online,
        deviceData.latitude,
        deviceData.longitude,
        deviceData.address,
        deviceData.orgId,
        deviceData.orgName,
        JSON.stringify(deviceData.properties || {}),
        id
      ],
      function(err) {
        if (err) {
          console.error('更新设备错误:', err)
          return res.status(500).json({
            success: false,
            message: '更新设备失败'
          })
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: '设备不存在'
          })
        }

        res.json({
          success: true,
          message: '设备更新成功'
        })
      }
    )
  } catch (error) {
    console.error('更新设备错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 删除设备
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params

    db.run(
      'DELETE FROM devices WHERE id = ?',
      [id],
      function(err) {
        if (err) {
          console.error('删除设备错误:', err)
          return res.status(500).json({
            success: false,
            message: '删除设备失败'
          })
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: '设备不存在'
          })
        }

        res.json({
          success: true,
          message: '设备删除成功'
        })
      }
    )
  } catch (error) {
    console.error('删除设备错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 控制设备（新增）
router.post('/:id/control', (req, res) => {
  try {
    const { id } = req.params
    const command = req.body || {}

    // 简化：记录一条告警或日志到 controller_logs 以便前端有反馈
    const logId = `${id}-${Date.now()}`
    db.run(
      `INSERT INTO controller_logs(id, controller_id, at, action, operator, response_ms, result)
       VALUES(?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?)`,
      [logId, id, command.action || 'command', 'admin', Math.floor(Math.random()*200)+50, 'ok'],
      function(err) {
        if (err) {
          console.error('写入控制日志失败:', err)
          return res.status(500).json({ success: false, message: '控制失败' })
        }
        res.json({ success: true })
      }
    )
  } catch (error) {
    console.error('控制设备错误:', error)
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

export default router
