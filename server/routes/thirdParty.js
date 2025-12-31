import express from 'express'
import jwt from 'jsonwebtoken'
import thirdPartyService from '../services/thirdPartyService.js'
import schedulerService from '../services/schedulerService.js'

const router = express.Router()

// 强制使用环境变量提供的 JWT_SECRET
const JWT_SECRET = process.env.JWT_SECRET

// JWT认证中间件
function verifyJWT(req, res, next) {
  try {
    const auth = req.headers.authorization || ''
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
    if (!token) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      })
    }

    jwt.verify(token, JWT_SECRET)
    next()
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: '认证失败'
    })
  }
}

// 获取第三方API配置
router.get('/config', verifyJWT, async (req, res) => {
  try {
    const result = await thirdPartyService.getConfig()
    res.json(result)
  } catch (error) {
    console.error('获取第三方API配置错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 更新第三方API配置
router.put('/config', verifyJWT, async (req, res) => {
  try {
    const configData = req.body

    // 参数验证
    if (!configData.name || !configData.base_url) {
      return res.status(400).json({
        success: false,
        message: '配置名称和API地址不能为空'
      })
    }

    const result = await thirdPartyService.updateConfig(configData)

    if (result.success) {
      // 如果配置更新成功，重启定时任务
      if (configData.enabled) {
        await schedulerService.restartScheduledSync()
      } else {
        schedulerService.stopScheduledSync()
      }
    }

    res.json(result)
  } catch (error) {
    console.error('更新第三方API配置错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 测试连接
router.post('/test-connection', verifyJWT, async (req, res) => {
  try {
    const result = await thirdPartyService.testConnection()
    res.json(result)
  } catch (error) {
    console.error('测试连接错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 手动导入设备数据
router.post('/import/devices', verifyJWT, async (req, res) => {
  try {
    const options = req.body || {}
    const result = await thirdPartyService.importDevices(options)

    res.json(result)
  } catch (error) {
    console.error('导入设备数据错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 手动导入告警数据
router.post('/import/alarms', verifyJWT, async (req, res) => {
  try {
    const options = req.body || {}
    const result = await thirdPartyService.importAlarms(options)

    res.json(result)
  } catch (error) {
    console.error('导入告警数据错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取同步状态
router.get('/sync/status', verifyJWT, async (req, res) => {
  try {
    const result = await thirdPartyService.getSyncStatus()
    const schedulerStatus = schedulerService.getStatus()

    res.json({
      success: true,
      data: {
        ...result.data,
        scheduler: schedulerStatus
      }
    })
  } catch (error) {
    console.error('获取同步状态错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取同步日志
router.get('/sync/logs', verifyJWT, async (req, res) => {
  try {
    const { page = 1, size = 20, syncType, status } = req.query
    const result = await thirdPartyService.getSyncLogs({
      page: parseInt(page),
      size: parseInt(size),
      syncType,
      status
    })

    res.json(result)
  } catch (error) {
    console.error('获取同步日志错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 手动触发同步
router.post('/sync/trigger', verifyJWT, async (req, res) => {
  try {
    const result = await schedulerService.executeSyncNow()
    res.json(result)
  } catch (error) {
    console.error('手动触发同步错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 启动定时任务
router.post('/scheduler/start', verifyJWT, async (req, res) => {
  try {
    const result = await schedulerService.startScheduledSync()
    res.json(result)
  } catch (error) {
    console.error('启动定时任务错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 停止定时任务
router.post('/scheduler/stop', verifyJWT, async (req, res) => {
  try {
    const result = schedulerService.stopScheduledSync()
    res.json(result)
  } catch (error) {
    console.error('停止定时任务错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 重启定时任务
router.post('/scheduler/restart', verifyJWT, async (req, res) => {
  try {
    const result = await schedulerService.restartScheduledSync()
    res.json(result)
  } catch (error) {
    console.error('重启定时任务错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

// 获取定时任务状态
router.get('/scheduler/status', verifyJWT, async (req, res) => {
  try {
    const status = schedulerService.getStatus()
    res.json({
      success: true,
      data: status
    })
  } catch (error) {
    console.error('获取定时任务状态错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router
