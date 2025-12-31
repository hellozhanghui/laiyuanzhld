import mqtt from 'mqtt'
import { v4 as uuidv4 } from 'uuid'
import { db } from '../database/init.js'
import { getChinaTimeISO, getChinaTime } from '../utils/timezone.js'

class RealDeviceMQTTService {
  constructor() {
    this.client = null
    this.isConnected = false
    this.brokerUrl = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
    this.username = process.env.MQTT_USERNAME || 'admin'
    this.password = process.env.MQTT_PASSWORD || '123456'
    this.clientId = `real_device_service_${uuidv4()}`
    this.subscriptions = new Map()
    this.ws = null // 注入的WebSocketServer实例
    this.baseTopic = 'things/10002'
    this.qos = Number(process.env.MQTT_QOS || 0)
    this.retain = String(process.env.MQTT_RETAIN || '0') === '1'
    this.deviceHeartbeats = new Map() // 设备心跳记录
    this.heartbeatInterval = null // 心跳检查定时器
    this.offlineThresholdMs = 13 * 60 * 60 * 1000 // 13小时离线阈值
  }

  setWebSocket(wsServer) {
    this.ws = wsServer
  }

  // 初始化MQTT服务
  async init() {
    try {
      this.client = mqtt.connect(this.brokerUrl, {
        clientId: this.clientId,
        username: this.username,
        password: this.password,
        clean: true,
        connectTimeout: 4000,
        reconnectPeriod: 1000,
      })

      this.setupEventHandlers()
      this.startHeartbeatMonitoring()
      console.log(`真实设备MQTT服务已启动，客户端ID: ${this.clientId}`)
    } catch (error) {
      console.error('真实设备MQTT服务初始化失败:', error)
    }
  }

  // 设置事件处理器
  setupEventHandlers() {
    this.client.on('connect', () => {
      console.log('真实设备MQTT服务已连接到代理服务器')
      this.isConnected = true

      // 订阅设备状态上报主题
      this.client.subscribe(`${this.baseTopic}/+/property/up`, (e) => {
        if (e) {
          console.error('订阅设备状态失败', e)
        } else {
          console.log('✅ 已订阅设备状态主题:', `${this.baseTopic}/+/property/up`)
          this.subscriptions.set('status', true)
        }
      })
    })

    this.client.on('error', (error) => {
      console.error('真实设备MQTT连接错误:', error)
      this.isConnected = false
    })

    this.client.on('close', () => {
      console.log('真实设备MQTT连接已关闭')
      this.isConnected = false
    })

    this.client.on('message', (topic, message) => {
      this.handleMessage(topic, message.toString())
    })
  }

  // 处理接收到的消息
  handleMessage(topic, message) {
    try {
      console.log('📨 收到真实设备MQTT消息:', topic, message.toString())
      const data = JSON.parse(message)
      console.log('📨 JSON解析成功')

      // 记录消息到分析系统
      this.recordMessage(topic, data, 'received')

      // 解析主题：things/10002/{deviceName}/property/up
      const parts = topic.split('/')
      console.log(`📊 主题解析: parts=${JSON.stringify(parts)}, length=${parts.length}`)

      if (parts.length >= 5 && parts[3] === 'property' && parts[4] === 'up') {
        const deviceName = parts[2] // 设备名
        console.log(`📊 解析到设备名: ${deviceName}`)
        this.handleDeviceStatus(deviceName, data)
      } else {
        console.log(`📊 主题格式不匹配: ${topic}`)
      }
    } catch (error) {
      console.error('❌ handleMessage错误:', error.message)
    }
  }

  // 记录消息到分析系统
  recordMessage(topic, message, type) {
    try {
      console.log(`📨 真实设备MQTT服务记录消息: ${topic}`)

      // 从消息中提取设备名
      let deviceName = null
      if (message && typeof message === 'object') {
        deviceName = message.mn || message.deviceName
      }

      // 直接调用全局的消息记录函数
      if (global.addMessage) {
        global.addMessage(topic, message, type, deviceName)
        console.log(`✅ 消息记录成功，设备名: ${deviceName}`)
      }
    } catch (error) {
      console.error(`❌ recordMessage错误:`, error.message)
    }
  }

  // 处理设备状态
  handleDeviceStatus(deviceName, payload) {
    try {
      if (!deviceName) return
      console.log(`📊 处理真实设备状态更新: ${deviceName}`, payload)

    const nowIso = getChinaTimeISO()
    const name = `真实设备_${deviceName}`

    // 根据reportStatus判断设备状态
    // 真实设备只要发送消息就表示在线，reportStatus表示的是开关状态
    const isOnline = true // 收到消息就表示设备在线
    const isPowerOn = payload.reportStatus === 'true' // 开关状态
    const cloudStatus = 'online'
    const localStatus = 'online'
    const lastOnline = nowIso

    // 记录设备心跳
    if (isOnline) {
      this.deviceHeartbeats.set(deviceName, getChinaTime().valueOf())
    }

    // 确保控制器存在
    console.log(`📊 准备插入/更新设备记录: ${deviceName}, 状态: ${cloudStatus}/${localStatus}`)
    db.run(
      `INSERT OR IGNORE INTO lantern_controllers(id, name, cloud_status, local_status, last_online_at, device_type, updatedAt)
       VALUES(?, ?, ?, ?, ?, 'real_device', CURRENT_TIMESTAMP)`,
      [deviceName, name, cloudStatus, localStatus, lastOnline],
      (err) => {
        if (err) {
          console.error('插入真实设备控制器失败:', err?.message)
        } else {
          console.log(`✅ 插入真实设备控制器成功: ${deviceName}`)
          console.log(`📊 插入回调函数执行完成`)
        }
      }
    )

    console.log(`📊 插入操作完成，准备执行更新操作`)

    // 更新状态字段（含power_status）
    console.log(`📊 准备更新数据库: ${deviceName}, 状态: ${cloudStatus}/${localStatus}`)
    db.run(
      `UPDATE lantern_controllers
         SET cloud_status = ?, local_status = ?, last_online_at = ?, device_type = 'real_device', power_status = COALESCE(?, power_status), updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [cloudStatus, localStatus, lastOnline, (payload?.reportStatus === 'true') ? 'on' : (payload?.reportStatus === 'false') ? 'off' : null, deviceName],
      function(err) {
        if (err) {
          console.error('更新真实设备控制器失败:', err?.message)
        } else {
          console.log(`✅ 更新真实设备控制器成功: ${deviceName}, 影响行数: ${this.changes}`)

          // 验证更新结果
          db.get('SELECT * FROM lantern_controllers WHERE id = ?', [deviceName], (err, row) => {
            if (err) {
              console.error('验证更新结果失败:', err?.message)
            } else {
              console.log(`📊 验证更新结果: cloud_status=${row.cloud_status}, local_status=${row.local_status}`)
            }
          })
        }
      }
    )

    // 推送到前端WebSocket
    try {
      const deviceForPush = {
        id: deviceName,
        name,
        status: 'online', // 收到消息就表示在线
        power: isPowerOn, // 开关状态
        brightness: 100, // 真实设备可能不提供亮度信息
        color: '#ffffff', // 真实设备可能不提供颜色信息
        mode: 'manual',
        lastSeen: nowIso,
        version: payload.version || 'unknown',
        deviceType: 'real_device'
      }
      this.ws?.pushDeviceStatus?.(deviceForPush)
    } catch (e) {
      console.error('推送真实设备状态失败:', e)
    }
    } catch (error) {
      console.error('❌ handleDeviceStatus错误:', error.message)
      console.error('❌ 错误堆栈:', error.stack)
    }
  }

  // 启动心跳监控
  startHeartbeatMonitoring() {
    // 每30秒检查一次设备心跳
    this.heartbeatInterval = setInterval(() => {
      this.checkDeviceHeartbeats()
    }, 30000)
    console.log('🔍 真实设备心跳监控已启动')
  }

  // 检查设备心跳，标记离线设备
  checkDeviceHeartbeats() {
    const now = getChinaTime().valueOf()
    const offlineThreshold = this.offlineThresholdMs

    // 获取所有在线设备
    db.all(
      `SELECT id, name FROM lantern_controllers WHERE cloud_status = 'online' OR local_status = 'online'`,
      [],
      (err, devices) => {
        if (err) {
          console.error('查询在线真实设备失败:', err.message)
          return
        }

        devices.forEach(device => {
          const lastHeartbeat = this.deviceHeartbeats.get(device.id)

          if (!lastHeartbeat || (now - lastHeartbeat) > offlineThreshold) {
            // 设备超时，标记为离线
            this.markDeviceOffline(device.id, device.name)
          }
        })
      }
    )
  }

  // 标记设备为离线
  markDeviceOffline(deviceId, deviceName) {
    const nowIso = getChinaTimeISO()

    db.run(
      `UPDATE lantern_controllers
       SET cloud_status = 'offline', local_status = 'offline', updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [deviceId],
      (err) => {
        if (err) {
          console.error(`标记真实设备离线失败 ${deviceId}:`, err.message)
        } else {
          console.log(`📴 真实设备已离线: ${deviceName} (${deviceId})`)

          // 推送设备离线状态到前端
          const deviceForPush = {
            id: deviceId,
            name: deviceName,
            status: 'offline',
            cloud_status: 'offline',
            local_status: 'offline',
            lastSeen: nowIso
          }
          this.ws?.pushDeviceStatus?.(deviceForPush)

          // 清除心跳记录
          this.deviceHeartbeats.delete(deviceId)
        }
      }
    )
  }

  // 发送控制指令到真实设备
  async sendControlCommand(deviceName, command) {
    if (!this.isConnected) {
      throw new Error('真实设备MQTT服务未连接')
    }

    const topic = `${this.baseTopic}/${deviceName}/property/down`
    const message = JSON.stringify({
      mn: deviceName,
      reportStatus: command.action === 'on' ? 'true' : 'false',
      timestamp: new Date().toISOString(),
      requestId: uuidv4()
    })

    return new Promise((resolve, reject) => {
      this.client.publish(topic, message, { qos: this.qos, retain: this.retain }, (error) => {
        if (error) {
          reject(error)
        } else {
          console.log(`真实设备控制指令已发送 - 设备: ${deviceName}`, command)
          resolve({ success: true, deviceName, command })
        }
      })
    })
  }

  // 批量发送控制指令到真实设备
  async sendBatchControlCommand(deviceNames, command) {
    if (!this.isConnected) {
      throw new Error('真实设备MQTT服务未连接')
    }
    const results = await Promise.all(
      deviceNames.map((name) => this.sendControlCommand(name, command).catch((e) => ({ success: false, deviceName: name, error: e?.message })))
    )
    const successCount = results.filter(r => r && r.success).length
    console.log(`真实设备批量控制逐台下发完成: ${successCount}/${deviceNames.length}`)
    return { success: successCount > 0, deviceCount: deviceNames.length, successCount, results }
  }

  // 发送OTA升级指令
  async sendOTACommand(deviceName, version = 'update') {
    if (!this.isConnected) {
      throw new Error('真实设备MQTT服务未连接')
    }

    const topic = `${this.baseTopic}/${deviceName}/property/update`
    const message = JSON.stringify({
      mn: deviceName,
      reportStatus: version,
      timestamp: new Date().toISOString(),
      requestId: uuidv4()
    })

    return new Promise((resolve, reject) => {
      this.client.publish(topic, message, { qos: this.qos, retain: this.retain }, (error) => {
        if (error) {
          reject(error)
        } else {
          console.log(`真实设备OTA指令已发送 - 设备: ${deviceName}`, { version })
          resolve({ success: true, deviceName, version })
        }
      })
    })
  }

  // 查询设备状态
  async queryDeviceStatus(deviceName) {
    if (!this.isConnected) {
      throw new Error('真实设备MQTT服务未连接')
    }

    const topic = `${this.baseTopic}/${deviceName}/property/down`
    const message = JSON.stringify({
      mn: deviceName,
      reportStatus: 'query',
      timestamp: new Date().toISOString(),
      requestId: uuidv4()
    })

    return new Promise((resolve, reject) => {
      this.client.publish(topic, message, { qos: this.qos, retain: this.retain }, (error) => {
        if (error) {
          reject(error)
        } else {
          console.log(`真实设备状态查询已发送 - 设备: ${deviceName}`)
          resolve({ success: true, deviceName })
        }
      })
    })
  }

  getConnectionStatus() {
    return {
      connected: this.isConnected,
      clientId: this.clientId,
      brokerUrl: this.brokerUrl,
      username: this.username,
      subscriptions: this.subscriptions.size
    }
  }

  close() {
    if (this.client) {
      this.client.end()
      console.log('真实设备MQTT服务已关闭')
    }
  }
}

const realDeviceMqttService = new RealDeviceMQTTService()

export default realDeviceMqttService
