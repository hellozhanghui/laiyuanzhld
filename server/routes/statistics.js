import express from 'express'
import { db } from '../database/init.js'

const router = express.Router()

// 获取仪表板统计数据
router.get('/dashboard', async (req, res) => {
  try {

    // 设备统计 (切换至 lantern_controllers)
    const deviceStats = await runGet(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN cloud_status = 'online' THEN 1 ELSE 0 END) as online,
        SUM(CASE WHEN cloud_status = 'offline' THEN 1 ELSE 0 END) as offline,
        SUM(CASE WHEN cloud_status = 'fault' THEN 1 ELSE 0 END) as fault
      FROM lantern_controllers
    `)

    // 告警统计
    const alarmStats = await runGet(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN level = 'high' THEN 1 ELSE 0 END) as high,
        SUM(CASE WHEN level = 'medium' THEN 1 ELSE 0 END) as medium,
        SUM(CASE WHEN level = 'low' THEN 1 ELSE 0 END) as low,
        SUM(CASE WHEN acknowledged = 0 THEN 1 ELSE 0 END) as unacknowledged
      FROM alarms
      WHERE createdAt >= datetime('now', '-7 days')
    `)

    // 工单统计
    const workOrderStats = await runGet(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM work_orders
      WHERE createdAt >= datetime('now', '-30 days')
    `)

    // 资产统计
    const assetStats = await runGet(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'normal' THEN 1 ELSE 0 END) as normal,
        SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance,
        SUM(CASE WHEN status = 'retired' THEN 1 ELSE 0 END) as retired
      FROM assets
    `)

    res.json({
      success: true,
      data: {
        devices: deviceStats,
        alarms: alarmStats,
        workOrders: workOrderStats,
        assets: assetStats
      }
    })
  } catch (error) {
    console.error('获取仪表板统计数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取统计数据失败',
      error: error.message
    })
  }
})

// 获取设备趋势数据
router.get('/devices/trend', async (req, res) => {
  try {
    const { days = 30 } = req.query

    const trendData = await runAll(`
      SELECT
        DATE(createdAt) as date,
        COUNT(*) as total,
        SUM(CASE WHEN cloud_status = 'online' THEN 1 ELSE 0 END) as online,
        SUM(CASE WHEN cloud_status = 'offline' THEN 1 ELSE 0 END) as offline,
        SUM(CASE WHEN cloud_status = 'fault' THEN 1 ELSE 0 END) as fault
      FROM lantern_controllers
      WHERE createdAt >= datetime('now', '-${days} days')
      GROUP BY DATE(createdAt)
      ORDER BY date
    `)

    res.json({
      success: true,
      data: trendData
    })
  } catch (error) {
    console.error('获取设备趋势数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取趋势数据失败',
      error: error.message
    })
  }
})

// 获取告警趋势数据
router.get('/alarms/trend', async (req, res) => {
  try {
    const { days = 30 } = req.query

    const trendData = await runAll(`
      SELECT
        DATE(createdAt) as date,
        COUNT(*) as total,
        SUM(CASE WHEN level = 'high' THEN 1 ELSE 0 END) as high,
        SUM(CASE WHEN level = 'medium' THEN 1 ELSE 0 END) as medium,
        SUM(CASE WHEN level = 'low' THEN 1 ELSE 0 END) as low
      FROM alarms
      WHERE createdAt >= datetime('now', '-${days} days')
      GROUP BY DATE(createdAt)
      ORDER BY date
    `)

    res.json({
      success: true,
      data: trendData
    })
  } catch (error) {
    console.error('获取告警趋势数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取趋势数据失败',
      error: error.message
    })
  }
})

// 获取工单趋势数据
router.get('/workorders/trend', async (req, res) => {
  try {
    const { startDate, endDate, timeUnit = 'day' } = req.query

    // 构造按日/周/月聚合的 SQLite 表达式
    let groupExpr = 'DATE(createdAt)'
    if (timeUnit === 'week') {
      groupExpr = "STRFTIME('%Y-W%W', createdAt)"
    } else if (timeUnit === 'month') {
      groupExpr = "STRFTIME('%Y-%m', createdAt)"
    }

    let where = 'WHERE 1=1'
    const params = []
    if (startDate) {
      where += ' AND DATE(createdAt) >= DATE(?)'
      params.push(startDate)
    }
    if (endDate) {
      where += ' AND DATE(createdAt) <= DATE(?)'
      params.push(endDate)
    }

    const trendData = await runAll(
      `SELECT
        ${groupExpr} as bucket,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
       FROM work_orders
       ${where}
       GROUP BY bucket
       ORDER BY bucket`,
      params
    )

    res.json({
      success: true,
      data: trendData
    })
  } catch (error) {
    console.error('获取工单趋势数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取趋势数据失败',
      error: error.message
    })
  }
})

// 获取设备类型分布
router.get('/devices/distribution', async (req, res) => {
  try {
    const distribution = await runAll(`
      SELECT
        device_type as type,
        COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM lantern_controllers), 2) as percentage
      FROM lantern_controllers
      GROUP BY device_type
      ORDER BY count DESC
    `)

    res.json({
      success: true,
      data: distribution
    })
  } catch (error) {
    console.error('获取设备分布数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取分布数据失败',
      error: error.message
    })
  }
})

// 获取告警类型分布
router.get('/alarms/distribution', async (req, res) => {
  try {
    const { days = 30 } = req.query

    const distribution = await runAll(`
      SELECT
        category,
        COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM alarms WHERE createdAt >= datetime('now', '-${days} days')), 2) as percentage
      FROM alarms
      WHERE createdAt >= datetime('now', '-${days} days')
      GROUP BY category
      ORDER BY count DESC
    `)

    res.json({
      success: true,
      data: distribution
    })
  } catch (error) {
    console.error('获取告警分布数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取分布数据失败',
      error: error.message
    })
  }
})

// 获取工单类型分布
router.get('/workorders/distribution', async (req, res) => {
  try {
    const { days = 30 } = req.query

    const distribution = await runAll(`
      SELECT
        type,
        COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM work_orders WHERE createdAt >= datetime('now', '-${days} days')), 2) as percentage
      FROM work_orders
      WHERE createdAt >= datetime('now', '-${days} days')
      GROUP BY type
      ORDER BY count DESC
    `)

    res.json({
      success: true,
      data: distribution
    })
  } catch (error) {
    console.error('获取工单分布数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取分布数据失败',
      error: error.message
    })
  }
})

// 获取性能指标
router.get('/performance', async (req, res) => {
  try {
    // 设备在线率
    const onlineRate = await runGet(`
      SELECT
        ROUND(
          (SUM(CASE WHEN cloud_status = 'online' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)), 2
        ) as rate
      FROM lantern_controllers
    `)

    // 告警处理率
    const alarmHandlingRate = await runGet(`
      SELECT
        ROUND(
          (SUM(CASE WHEN acknowledged = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*)), 2
        ) as rate
      FROM alarms
      WHERE createdAt >= datetime('now', '-7 days')
    `)

    // 工单完成率
    const workOrderCompletionRate = await runGet(`
      SELECT
        ROUND(
          (SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)), 2
        ) as rate
      FROM work_orders
      WHERE createdAt >= datetime('now', '-30 days')
    `)

    // 平均响应时间（近似：使用 updatedAt 与 createdAt 差值，限 acknowledged=1）
    const avgResponseTime = await runGet(`
      SELECT
        ROUND(AVG(
          (julianday(updatedAt) - julianday(createdAt)) * 24 * 60
        ), 2) as avg_minutes
      FROM alarms
      WHERE acknowledged = 1
        AND updatedAt IS NOT NULL
        AND createdAt >= datetime('now', '-7 days')
    `)

    res.json({
      success: true,
      data: {
        deviceOnlineRate: onlineRate.rate || 0,
        alarmHandlingRate: alarmHandlingRate.rate || 0,
        workOrderCompletionRate: workOrderCompletionRate.rate || 0,
        avgResponseTime: avgResponseTime.avg_minutes || 0
      }
    })
  } catch (error) {
    console.error('获取性能指标失败:', error)
    res.status(500).json({
      success: false,
      message: '获取性能指标失败',
      error: error.message
    })
  }
})

// 获取地理分布数据
router.get('/geographic', async (req, res) => {
  try {
    const db = await getDb()

    const geographicData = await runAll(`
      SELECT
        road_name as area,
        COUNT(*) as device_count,
        SUM(CASE WHEN cloud_status = 'online' THEN 1 ELSE 0 END) as online_count,
        SUM(CASE WHEN cloud_status = 'fault' THEN 1 ELSE 0 END) as fault_count
      FROM lantern_controllers
      WHERE road_name IS NOT NULL
      GROUP BY road_name
      ORDER BY device_count DESC
    `)

    res.json({
      success: true,
      data: geographicData
    })
  } catch (error) {
    console.error('获取地理分布数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取地理分布数据失败',
      error: error.message
    })
  }
})

// 获取实时监控数据
router.get('/realtime', async (req, res) => {
  try {
    // 最近1小时的告警
    const recentAlarms = await runAll(`
      SELECT
        id,
        title,
        level,
        category,
        created_at
      FROM alarms
      WHERE created_at >= datetime('now', '-1 hour')
      ORDER BY created_at DESC
      LIMIT 10
    `)

    // 最近1小时的设备状态变化
    const deviceStatusChanges = await runAll(`
      SELECT
        id,
        name,
        cloud_status as status,
        updatedAt as updated_at
      FROM lantern_controllers
      WHERE updatedAt >= datetime('now', '-1 hour')
      ORDER BY updatedAt DESC
      LIMIT 10
    `)

    // 最近1小时的工单更新
    const workOrderUpdates = await runAll(`
      SELECT
        id,
        title,
        status,
        updated_at
      FROM work_orders
      WHERE updated_at >= datetime('now', '-1 hour')
      ORDER BY updated_at DESC
      LIMIT 10
    `)

    res.json({
      success: true,
      data: {
        recentAlarms,
        deviceStatusChanges,
        workOrderUpdates,
        timestamp: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error('获取实时监控数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取实时数据失败',
      error: error.message
    })
  }
})

// 获取可视化深度分析数据
router.get('/visualization', async (req, res) => {
  console.log('GET /api/statistics/visualization request received');
  try {
    // 动态生成过去6个月的月度统计数据
    const trendData = await runAll(`
      WITH RECURSIVE months(n, period) AS (
        SELECT 0, strftime('%Y-%m', 'now')
        UNION ALL
        SELECT n + 1, strftime('%Y-%m', 'now', '-' || (n + 1) || ' months')
        FROM months WHERE n < 5
      )
      SELECT
        period as name,
        (SELECT COUNT(*) FROM lantern_controllers WHERE strftime('%Y-%m', createdAt) <= months.period) as 设备数量,
        (SELECT COUNT(*) FROM alarms WHERE strftime('%Y-%m', createdAt) = months.period) as 告警数量,
        (SELECT COUNT(*) FROM work_orders WHERE strftime('%Y-%m', createdAt) = months.period) as 工单数量,
        (SELECT ROUND(AVG(CASE WHEN cloud_status = 'online' THEN 100.0 ELSE 0.0 END), 2) FROM lantern_controllers WHERE strftime('%Y-%m', createdAt) <= months.period) as 在线率,
        (SELECT COUNT(*) FROM lantern_controllers WHERE strftime('%Y-%m', createdAt) <= months.period AND cloud_status = 'online') as 在线设备,
        (SELECT COUNT(*) FROM lantern_controllers WHERE strftime('%Y-%m', createdAt) <= months.period AND cloud_status = 'offline') as 离线设备,
        (SELECT COUNT(*) FROM lantern_controllers WHERE strftime('%Y-%m', createdAt) <= months.period AND cloud_status = 'fault') as 故障设备,
        0 as 维护设备,
        (SELECT COUNT(*) FROM alarms WHERE strftime('%Y-%m', createdAt) = months.period AND level = 'high') as 严重告警,
        (SELECT COUNT(*) FROM alarms WHERE strftime('%Y-%m', createdAt) = months.period AND level = 'medium') as 一般告警,
        (SELECT COUNT(*) FROM alarms WHERE strftime('%Y-%m', createdAt) = months.period AND level = 'low') as 轻微告警,
        99.0 as 处理率,
        (SELECT COUNT(*) FROM work_orders WHERE strftime('%Y-%m', createdAt) = months.period) as 新建工单,
        (SELECT COUNT(*) FROM work_orders WHERE strftime('%Y-%m', createdAt) = months.period AND status = 'in_progress') as 处理中,
        (SELECT COUNT(*) FROM work_orders WHERE strftime('%Y-%m', createdAt) = months.period AND status = 'completed') as 已完成,
        100.0 as 完成率
      FROM months
      ORDER BY period ASC
    `)

    res.json({
      success: true,
      data: trendData
    })
  } catch (error) {
    console.error('获取可视化数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取可视化数据失败',
      error: error.message
    })
  }
})

export default router

// 将 sqlite3 的回调接口封装为 Promise，统一使用与 init.js 相同的 db
function runAll(sql) {
  return new Promise((resolve, reject) => {
    db.all(sql, (err, rows) => {
      if (err) return reject(err)
      resolve(rows)
    })
  })
}

function runGet(sql) {
  return new Promise((resolve, reject) => {
    db.get(sql, (err, row) => {
      if (err) return reject(err)
      resolve(row || {})
    })
  })
}
