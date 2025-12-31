import express from 'express'
import { db } from '../database/init.js'

const router = express.Router()

// 获取告警列表
router.get('/', (req, res) => {
  try {
    const { page = 1, size = 10, level, category, acknowledged, deviceId } = req.query
    const offset = (page - 1) * size

    let whereClause = 'WHERE 1=1'
    const params = []

    if (level) {
      whereClause += ' AND level = ?'
      params.push(level)
    }

    if (category) {
      whereClause += ' AND category = ?'
      params.push(category)
    }

    if (acknowledged !== undefined) {
      whereClause += ' AND acknowledged = ?'
      params.push(acknowledged)
    }

    if (deviceId) {
      whereClause += ' AND deviceId = ?'
      params.push(deviceId)
    }

    db.all(
      `SELECT * FROM alarms 
       ${whereClause}
       ORDER BY createdAt DESC 
       LIMIT ? OFFSET ?`,
      [...params, size, offset],
      (err, alarms) => {
        if (err) {
          console.error('告警列表查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          `SELECT COUNT(*) as total FROM alarms ${whereClause}`,
          params,
          (err, countResult) => {
            if (err) {
              console.error('告警总数查询错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            res.json({
              success: true,
              data: {
                list: alarms || [],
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
    console.error('获取告警列表错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 确认告警
router.post('/:id/acknowledge', (req, res) => {
  try {
    const { id } = req.params
    const { acknowledgedBy } = req.body

    db.run(
      `UPDATE alarms SET 
        acknowledged = 1, 
        acknowledgedBy = ?, 
        acknowledgedAt = CURRENT_TIMESTAMP,
        updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [acknowledgedBy, id],
      function(err) {
        if (err) {
          console.error('确认告警错误:', err)
          return res.status(500).json({
            success: false,
            message: '确认告警失败'
          })
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: '告警不存在'
          })
        }

        res.json({
          success: true,
          message: '告警确认成功'
        })
      }
    )
  } catch (error) {
    console.error('确认告警错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 创建告警
router.post('/', (req, res) => {
  try {
    const alarmData = req.body
    const id = Date.now().toString()

    db.run(
      `INSERT INTO alarms (
        id, title, message, level, category, deviceId, deviceName,
        latitude, longitude, address, acknowledged, properties,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        id,
        alarmData.title,
        alarmData.message,
        alarmData.level,
        alarmData.category,
        alarmData.deviceId,
        alarmData.deviceName,
        alarmData.latitude,
        alarmData.longitude,
        alarmData.address,
        alarmData.acknowledged || 0,
        JSON.stringify(alarmData.properties || {})
      ],
      function(err) {
        if (err) {
          console.error('创建告警错误:', err)
          return res.status(500).json({
            success: false,
            message: '创建告警失败'
          })
        }

        res.json({
          success: true,
          message: '告警创建成功',
          data: { id }
        })
      }
    )
  } catch (error) {
    console.error('创建告警错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router















