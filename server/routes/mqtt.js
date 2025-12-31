import express from 'express'
import mqttService from '../services/mqttService.js'
import { getChinaTimeISO, getChinaTime } from '../utils/timezone.js'

const router = express.Router()

// MQTT数据存储
let mqttMessages = []
let deviceStats = new Map()
let connectionStats = {
  totalMessages: 0,
  onlineDevices: 0,
  lastUpdate: getChinaTimeISO()
}

// 限制消息数量，避免内存溢出
const MAX_MESSAGES = 1000

// 添加消息到存储
function addMessage(topic, message, type = 'received', clientId = null) {
  const messageData = {
    id: Date.now() + Math.random(),
    timestamp: getChinaTimeISO(),
    topic,
    message: typeof message === 'string' ? message : JSON.stringify(message),
    type,
    size: JSON.stringify(message).length,
    clientId: clientId || extractDeviceId(topic) || 'unknown'
  }

  mqttMessages.unshift(messageData)

  // 限制消息数量
  if (mqttMessages.length > MAX_MESSAGES) {
    mqttMessages = mqttMessages.slice(0, MAX_MESSAGES)
  }

  // 更新统计
  connectionStats.totalMessages++
  connectionStats.lastUpdate = getChinaTimeISO()

  // 更新设备统计
  const deviceId = extractDeviceId(topic)
  console.log(`📨 处理消息: ${topic}, 设备ID: ${deviceId}`)

  if (deviceId) {
    if (!deviceStats.has(deviceId)) {
      console.log(`➕ 添加新设备: ${deviceId}`)
      deviceStats.set(deviceId, {
        deviceId,
        messageCount: 0,
        lastSeen: getChinaTimeISO(),
        topics: new Set()
      })
    }

    const stats = deviceStats.get(deviceId)
    stats.messageCount++
    stats.lastSeen = getChinaTimeISO()
    stats.topics.add(topic)

    console.log(`📊 设备 ${deviceId} 统计更新: 消息数=${stats.messageCount}, 最后活跃=${stats.lastSeen}`)

    // 更新在线设备统计
    updateOnlineDeviceCount()
  }
}

// 更新在线设备数量
function updateOnlineDeviceCount() {
  const now = getChinaTime()
  let onlineCount = 0

  console.log(`📊 开始更新在线设备统计，总设备数: ${deviceStats.size}`)

  for (const [deviceId, stats] of deviceStats.entries()) {
    const lastSeen = getChinaTime().tz('Asia/Shanghai').toDate(stats.lastSeen)
    const timeDiff = now.valueOf() - lastSeen.valueOf()

    console.log(`📱 设备 ${deviceId}: 最后活跃 ${stats.lastSeen}, 时间差 ${timeDiff}ms`)

    // 1分钟内活跃认为在线
    if (timeDiff < 60000) {
      onlineCount++
      console.log(`✅ 设备 ${deviceId} 在线`)
    } else {
      console.log(`❌ 设备 ${deviceId} 离线`)
    }
  }

  connectionStats.onlineDevices = onlineCount
  connectionStats.lastUpdate = getChinaTimeISO()

  console.log(`📊 更新在线设备统计完成: ${onlineCount}/${deviceStats.size} 设备在线`)
}

// 从主题中提取设备ID
function extractDeviceId(topic) {
  const parts = topic.split('/')
  if (parts[0] === 'lantern') {
    if (parts[1] === 'discovery') {
      return parts[2]
    } else {
      return parts[1]
    }
  }
  return null
}

// 获取MQTT服务状态
router.get('/status', (req, res) => {
  try {
    // 更新在线设备统计
    updateOnlineDeviceCount()

    // 从设备统计中获取正确的在线设备数量
    const now = getChinaTime()
    let actualOnlineCount = 0

    for (const [deviceId, stats] of deviceStats.entries()) {
      const lastSeen = getChinaTime().tz('Asia/Shanghai').toDate(stats.lastSeen)
      const timeDiff = now.valueOf() - lastSeen.valueOf()
      if (timeDiff < 60000) { // 1分钟内活跃认为在线
        actualOnlineCount++
      }
    }

    // 更新连接统计中的在线设备数量
    connectionStats.onlineDevices = actualOnlineCount

    const serviceStatus = mqttService.getConnectionStatus()
    res.json({
      success: true,
      data: {
        service: serviceStatus,
        stats: connectionStats,
        deviceCount: deviceStats.size
      }
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取MQTT消息历史
router.get('/messages', (req, res) => {
  try {
    const { page = 1, size = 50, deviceId, type } = req.query
    const start = (page - 1) * size
    const end = start + parseInt(size)

    let filteredMessages = mqttMessages

    // 按设备ID过滤
    if (deviceId) {
      filteredMessages = filteredMessages.filter(msg =>
        msg.topic.includes(deviceId)
      )
    }

    // 按类型过滤
    if (type) {
      filteredMessages = filteredMessages.filter(msg =>
        msg.type === type
      )
    }

    const paginatedMessages = filteredMessages.slice(start, end)

    res.json({
      success: true,
      data: {
        messages: paginatedMessages,
        total: filteredMessages.length,
        page: parseInt(page),
        size: parseInt(size)
      }
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取设备统计
router.get('/devices', (req, res) => {
  try {
    // 更新在线设备统计
    updateOnlineDeviceCount()

    const devices = Array.from(deviceStats.values()).map(device => {
      const now = getChinaTime()
      const lastSeen = getChinaTime().tz('Asia/Shanghai').toDate(device.lastSeen)
      const timeDiff = now.valueOf() - lastSeen.valueOf()
      const isOnline = timeDiff < 60000 // 1分钟内活跃认为在线

      return {
        ...device,
        topics: Array.from(device.topics),
        isOnline,
        lastSeen: device.lastSeen
      }
    })

    res.json({
      success: true,
      data: devices
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 清空消息历史
router.delete('/messages', (req, res) => {
  try {
    mqttMessages = []
    deviceStats.clear()
    connectionStats = {
      totalMessages: 0,
      onlineDevices: 0,
      lastUpdate: new Date().toISOString()
    }

    res.json({
      success: true,
      message: '消息历史已清空'
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 发送测试消息
router.post('/test', (req, res) => {
  try {
    const { topic, message } = req.body

    if (!topic || !message) {
      return res.status(400).json({
        success: false,
        message: 'topic和message参数必填'
      })
    }

    // 通过MQTT服务发送测试消息
    mqttService.publish(topic, JSON.stringify(message))

    // 记录发送的消息
    addMessage(topic, message, 'sent')

    res.json({
      success: true,
      message: '测试消息已发送'
    })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 导出消息数据
router.get('/export', (req, res) => {
  try {
    const { format = 'json' } = req.query

    if (format === 'csv') {
      // CSV格式导出
      const csvHeader = '时间,主题,类型,消息大小,消息内容\n'
      const csvData = mqttMessages.map(msg =>
        `${msg.timestamp},${msg.topic},${msg.type},${msg.size},"${msg.message.replace(/"/g, '""')}"`
      ).join('\n')

      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', 'attachment; filename=mqtt-messages.csv')
      res.send(csvHeader + csvData)
    } else {
      // JSON格式导出
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Content-Disposition', 'attachment; filename=mqtt-messages.json')
      res.json({
        exportTime: new Date().toISOString(),
        totalMessages: mqttMessages.length,
        messages: mqttMessages,
        deviceStats: Array.from(deviceStats.values())
      })
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 将消息记录函数暴露给MQTT服务
export { addMessage, updateOnlineDeviceCount }

// 设置全局函数供MQTT服务使用
global.addMessage = addMessage
global.updateOnlineDeviceCount = updateOnlineDeviceCount

// 添加publish方法到MQTT服务
export function addPublishMethod(mqttService) {
  mqttService.publish = (topic, message) => {
    if (!mqttService.client || !mqttService.isConnected) {
      throw new Error('MQTT服务未连接')
    }

    return new Promise((resolve, reject) => {
      mqttService.client.publish(topic, message, { qos: mqttService.qos, retain: mqttService.retain }, (error) => {
        if (error) {
          reject(error)
        } else {
          // 记录发送的消息
          addMessage(topic, message, 'sent')
          resolve()
        }
      })
    })
  }
}

export default router
