import express from 'express'
import { db } from '../database/init.js'

const router = express.Router()

// 获取仪表板统计数据
router.get('/stats', (req, res) => {
  try {
    // 获取设备统计
    db.get(
      `SELECT
        COUNT(*) as totalDevices,
        SUM(CASE WHEN status = 'online' THEN 1 ELSE 0 END) as onlineDevices,
        SUM(CASE WHEN status != 'online' THEN 1 ELSE 0 END) as offlineDevices
       FROM devices`,
      (err, deviceStats) => {
        if (err) {
          console.error('设备统计查询错误:', err)
          // 设备统计失败时容错回退
          deviceStats = { totalDevices: 0, onlineDevices: 0, offlineDevices: 0 }
        }

        // 获取告警统计
        db.get(
          `SELECT
            COUNT(*) as totalAlarms,
            SUM(CASE WHEN acknowledged = 0 THEN 1 ELSE 0 END) as unhandledAlarms
           FROM alarms`,
          (err, alarmStats) => {
            if (err) {
              console.error('告警统计查询错误:', err)
              // 告警统计失败时容错回退
              alarmStats = { totalAlarms: 0, unhandledAlarms: 0 }
            }

            // 获取工单统计
            db.get(
              `SELECT
                COUNT(*) as totalWorkOrders,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingWorkOrders
               FROM work_orders`,
              (err, workOrderStats) => {
                if (err) {
                  console.error('工单统计查询错误:', err)
                  // 工单统计失败时容错回退
                  workOrderStats = { totalWorkOrders: 0, pendingWorkOrders: 0 }
                }

                // 模拟能耗数据
                const energyConsumption = Math.floor(Math.random() * 1000) + 500

                const stats = {
                  totalDevices: deviceStats.totalDevices || 0,
                  onlineDevices: deviceStats.onlineDevices || 0,
                  offlineDevices: deviceStats.offlineDevices || 0,
                  totalAlarms: alarmStats.totalAlarms || 0,
                  unhandledAlarms: alarmStats.unhandledAlarms || 0,
                  totalWorkOrders: workOrderStats.totalWorkOrders || 0,
                  pendingWorkOrders: workOrderStats.pendingWorkOrders || 0,
                  energyConsumption
                }

                res.json({ success: true, data: stats })
              }
            )
          }
        )
      }
    )
  } catch (error) {
    console.error('获取仪表板统计错误:', error)
    // 兜底容错
    res.json({
      success: true,
      data: {
        totalDevices: 0,
        onlineDevices: 0,
        offlineDevices: 0,
        totalAlarms: 0,
        unhandledAlarms: 0,
        totalWorkOrders: 0,
        pendingWorkOrders: 0,
        energyConsumption: 0
      }
    })
  }
})

// 获取最新告警
router.get('/latest-alarms', (req, res) => {
  try {
    const { page = 1, size = 10 } = req.query
    const offset = (page - 1) * size

    db.all(
      `SELECT * FROM alarms
       ORDER BY createdAt DESC
       LIMIT ? OFFSET ?`,
      [size, offset],
      (err, alarms) => {
        if (err) {
          console.error('最新告警查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          'SELECT COUNT(*) as total FROM alarms',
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
    console.error('获取最新告警错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取设备状态统计
router.get('/device-status-stats', (req, res) => {
  try {
    db.all(
      `SELECT
        status,
        COUNT(*) as count
       FROM devices
       GROUP BY status`,
      (err, stats) => {
        if (err) {
          console.error('设备状态统计查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        res.json({
          success: true,
          data: stats || []
        })
      }
    )
  } catch (error) {
    console.error('获取设备状态统计错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取告警趋势数据
router.get('/alarm-trend', (req, res) => {
  try {
    const { startTime, endTime, interval = 'hour' } = req.query

    // 这里简化处理，返回模拟数据
    const trendData = [
      { time: '00:00', critical: 3, warning: 8, info: 15 },
      { time: '04:00', critical: 2, warning: 6, info: 12 },
      { time: '08:00', critical: 1, warning: 5, info: 10 },
      { time: '12:00', critical: 4, warning: 9, info: 16 },
      { time: '16:00', critical: 2, warning: 7, info: 14 },
      { time: '20:00', critical: 3, warning: 8, info: 15 },
      { time: '24:00', critical: 1, warning: 6, info: 12 }
    ]

    res.json({
      success: true,
      data: trendData
    })
  } catch (error) {
    console.error('获取告警趋势错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取能耗统计
router.get('/energy-stats', (req, res) => {
  try {
    const { startTime, endTime, type = 'day' } = req.query

    // 这里简化处理，返回模拟数据
    const energyData = [
      { date: '2024-01-01', consumption: 850 },
      { date: '2024-01-02', consumption: 920 },
      { date: '2024-01-03', consumption: 780 },
      { date: '2024-01-04', consumption: 950 },
      { date: '2024-01-05', consumption: 880 },
      { date: '2024-01-06', consumption: 760 },
      { date: '2024-01-07', consumption: 890 }
    ]

    res.json({
      success: true,
      data: energyData
    })
  } catch (error) {
    console.error('获取能耗统计错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router
