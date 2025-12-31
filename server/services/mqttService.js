import mqtt from 'mqtt'
import { v4 as uuidv4 } from 'uuid'
import { db } from '../database/init.js'
import { getChinaTimeISO, getChinaTime } from '../utils/timezone.js'

class MQTTService {
  constructor() {
    this.client = null
    this.isConnected = false
    this.brokerUrl = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
    this.clientId = `lantern_service_${uuidv4()}`
    this.subscriptions = new Map()
    this.ws = null // 注入的WebSocketServer实例
    this.baseTopic = (process.env.MQTT_BASE_TOPIC || 'lantern').replace(/\/$/, '')
    this.qos = Number(process.env.MQTT_QOS || 0)
    this.retain = String(process.env.MQTT_RETAIN || '0') === '1'
    this.deviceHeartbeats = new Map() // 设备心跳记录
    this.heartbeatInterval = null // 心跳检查定时器
  }

  setWebSocket(wsServer) {
    this.ws = wsServer
  }

  // 初始化MQTT服务
  async init() {
    try {
      this.client = mqtt.connect(this.brokerUrl, {
        clientId: this.clientId,
        clean: true,
        connectTimeout: 4000,
        username: process.env.MQTT_USERNAME || undefined,
        password: process.env.MQTT_PASSWORD || undefined,
        reconnectPeriod: 1000,
      })

      this.setupEventHandlers()
      this.startHeartbeatMonitoring()
      console.log(`MQTT服务已启动，客户端ID: ${this.clientId}`)
    } catch (error) {
      console.error('MQTT服务初始化失败:', error)
    }
  }

  // 设置事件处理器
  setupEventHandlers() {
    this.client.on('connect', () => {
      console.log('MQTT服务已连接到代理服务器')
      this.isConnected = true
      // 订阅设备状态、响应和发现
      this.client.subscribe(`${this.baseTopic}/+/status`, (e)=> {
        if (e) {
          console.error('订阅状态失败', e)
        } else {
          console.log('✅ 已订阅设备状态主题:', `${this.baseTopic}/+/status`)
          this.subscriptions.set('status', true)
        }
      })
      this.client.subscribe(`${this.baseTopic}/+/response`, (e)=> {
        if (e) {
          console.error('订阅响应失败', e)
        } else {
          console.log('✅ 已订阅设备响应主题:', `${this.baseTopic}/+/response`)
          this.subscriptions.set('response', true)
        }
      })
      this.client.subscribe(`${this.baseTopic}/discovery/+`, (e)=> {
        if (e) {
          console.error('订阅设备发现失败', e)
        } else {
          console.log('✅ 已订阅设备发现主题:', `${this.baseTopic}/discovery/+`)
          this.subscriptions.set('discovery', true)
        }
      })
    })

    this.client.on('error', (error) => {
      console.error('MQTT连接错误:', error)
      this.isConnected = false
    })

    this.client.on('close', () => {
      console.log('MQTT连接已关闭')
      this.isConnected = false
    })

    this.client.on('message', (topic, message) => {
      this.handleMessage(topic, message.toString())
    })
  }

  // 处理接收到的消息
  handleMessage(topic, message) {
    try {
      console.log('📨 收到MQTT消息:', topic, message.toString())
      const data = JSON.parse(message)
      console.log('📨 JSON解析成功')

      // 记录消息到分析系统
      console.log('📨 准备调用recordMessage')
      this.recordMessage(topic, data, 'received')
      console.log('📨 recordMessage调用完成')
      // 主题形如 <baseTopic>/<deviceId>/status 或 <baseTopic>/discovery/<deviceId>
      const parts = topic.split('/')
      console.log('📋 主题解析:', parts)
      // 支持 baseTopic 可变
      let type, deviceId

      if (parts[1] === 'discovery') {
        // lantern/discovery/deviceId
        type = 'discovery'
        deviceId = parts[2]
      } else {
        // lantern/deviceId/status 或 lantern/deviceId/response
        type = parts[2]
        deviceId = parts[1]
      }

      if (type === 'status') {
        // 入库并推送
        this.handleDeviceStatus(deviceId, data)
      } else if (type === 'response') {
        // 响应可视需要记录
        // console.log('设备响应', deviceId, data)
      } else if (type === 'discovery') {
        // 处理设备发现
        console.log('🔍 处理设备发现:', deviceId, data)
        this.handleDeviceDiscovery(deviceId, data)
      }
    } catch (error) {
      console.error('❌ handleMessage错误:', error.message)
      console.error('❌ 错误堆栈:', error.stack)
    }
  }

  // 记录消息到分析系统
  recordMessage(topic, message, type) {
    try {
      console.log(`📨 MQTT服务记录消息: ${topic}`)

      // 从消息中提取客户端ID
      let clientId = null
      if (message && typeof message === 'object') {
        clientId = message.deviceId || message.clientId || message.id
      }

      // 直接调用全局的消息记录函数
      if (global.addMessage) {
        global.addMessage(topic, message, type, clientId)
        console.log(`✅ 消息记录成功，客户端ID: ${clientId}`)
      } else {
        console.log(`❌ 全局addMessage函数未找到，尝试直接调用`)
        // 直接调用mqtt路由中的函数
        this.directRecordMessage(topic, message, type)
      }
    } catch (error) {
      console.error(`❌ recordMessage错误:`, error.message)
    }
  }

  // 直接记录消息（备用方法）
  directRecordMessage(topic, message, type) {
    try {
      console.log(`📨 直接记录消息: ${topic}`)
      // 这里可以添加直接的消息记录逻辑
      // 暂时跳过，专注于修复在线设备统计
    } catch (error) {
      console.error(`❌ directRecordMessage错误:`, error.message)
    }
  }

  // 入库设备状态 & 推送到前端
  handleDeviceStatus(deviceId, payload) {
    if (!deviceId) return
    console.log(`📊 处理设备状态更新: ${deviceId}`, payload)

    const nowIso = getChinaTimeISO()
    const name = payload?.name || deviceId
    // 设备发送状态就认为是在线的
    const cloudStatus = 'online'
    const localStatus = 'online'
    const lastOnline = nowIso

    // 记录设备心跳
    this.deviceHeartbeats.set(deviceId, getChinaTime().valueOf())

    // 确保控制器存在（用deviceId作为id，方便演示环境快速打通）
    db.run(
      `INSERT OR IGNORE INTO lantern_controllers(id, name, cloud_status, local_status, last_online_at, updatedAt)
       VALUES(?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [deviceId, name, cloudStatus, localStatus, lastOnline],
      (err) => { if (err) console.error('插入控制器失败:', err?.message) }
    )

    // 更新状态字段（含power_status）
    db.run(
      `UPDATE lantern_controllers
         SET cloud_status = ?, local_status = ?, last_online_at = ?, power_status = COALESCE(?, power_status), updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [cloudStatus, localStatus, lastOnline, (payload?.power === true || payload?.action === 'on') ? 'on' : (payload?.power === false || payload?.action === 'off') ? 'off' : null, deviceId],
      (err) => { if (err) console.error('更新控制器失败:', err?.message) }
    )

    // 推送到前端WebSocket（设备状态房间）
    try {
      const deviceForPush = {
        id: deviceId,
        name,
        status: payload?.status || 'online',
        power: !!payload?.power,
        brightness: payload?.brightness ?? null,
        color: payload?.color ?? null,
        mode: payload?.mode ?? null,
        lastSeen: payload?.lastSeen || nowIso,
        ip: payload?.ip,
      }
      this.ws?.pushDeviceStatus?.(deviceForPush)
    } catch (e) {    }
  }

  // 启动心跳监控
  startHeartbeatMonitoring() {
    // 每30秒检查一次设备心跳
    this.heartbeatInterval = setInterval(() => {
      this.checkDeviceHeartbeats()
    }, 30000)
    console.log('🔍 设备心跳监控已启动')
  }

  // 检查设备心跳，标记离线设备
  checkDeviceHeartbeats() {
    const now = getChinaTime().valueOf()
    const offlineThreshold = 60000 // 60秒没有心跳则认为离线

    // 获取所有在线设备
    db.all(
      `SELECT id, name FROM lantern_controllers
         WHERE (cloud_status = 'online' OR local_status = 'online')
           AND (device_type IS NULL OR device_type != 'real_device')`,
      [],
      (err, devices) => {
        if (err) {
          console.error('查询在线设备失败:', err.message)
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
          console.error(`标记设备离线失败 ${deviceId}:`, err.message)
        } else {
          console.log(`📴 设备已离线: ${deviceName} (${deviceId})`)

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

  // 处理设备发现
  handleDeviceDiscovery(deviceId, payload) {
    if (!deviceId) return

    console.log(`🔍 发现新设备: ${deviceId}`, payload)

    // 记录设备心跳
    this.deviceHeartbeats.set(deviceId, getChinaTime().valueOf())

    const nowIso = getChinaTimeISO()
    const name = payload?.deviceName || payload?.name || deviceId
    const location = payload?.location || '未设置位置'
    const deviceType = payload?.deviceType || 'lantern'

    // 检查设备是否已存在
    db.get(
      `SELECT id FROM lantern_controllers WHERE id = ?`,
      [deviceId],
      (err, row) => {
        if (err) {
          console.error('查询设备失败:', err?.message)
          return
        }

        if (!row) {
          // 设备不存在，插入新设备
          db.run(
            `INSERT INTO lantern_controllers(id, name, location, device_type, cloud_status, local_status, last_online_at, createdAt, updatedAt)
             VALUES(?, ?, ?, ?, 'online', 'online', ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [deviceId, name, location, deviceType, nowIso],
            function(err) {
              if (err) {
                console.error('插入新设备失败:', err?.message)
              } else {
                console.log(`✅ 新设备已添加到数据库: ${name} (${deviceId})`)

                // 推送到前端WebSocket（设备发现房间）
                try {
                  const deviceForPush = {
                    id: deviceId,
                    name,
                    location,
                    deviceType,
                    status: 'online',
                    power: false,
                    brightness: 100,
                    color: { r: 255, g: 255, b: 255 },
                    mode: 'manual',
                    lastSeen: nowIso,
                    isNew: true
                  }
                  mqttService.ws?.pushDeviceDiscovery?.(deviceForPush)
                } catch (e) {
                  console.error('推送设备发现失败:', e)
                }
              }
            }
          )
        } else {
          // 设备已存在，更新信息
          db.run(
            `UPDATE lantern_controllers
             SET name = ?, location = ?, device_type = ?, cloud_status = 'online', local_status = 'online', last_online_at = ?, updatedAt = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [name, location, deviceType, nowIso, deviceId],
            (err) => {
              if (err) {
                console.error('更新设备信息失败:', err?.message)
              } else {
                console.log(`🔄 设备信息已更新: ${name} (${deviceId})`)
              }
            }
          )
        }
      }
    )
  }

  // 发送控制指令
  async sendControlCommand(deviceId, command) {
    if (!this.isConnected) {
      throw new Error('MQTT服务未连接')
    }

    const topic = `${this.baseTopic}/${deviceId}/control`
    const message = JSON.stringify({
      ...command,
      timestamp: new Date().toISOString(),
      requestId: uuidv4()
    })

    return new Promise((resolve, reject) => {
      this.client.publish(topic, message, { qos: this.qos, retain: this.retain }, (error) => {
        if (error) {
          reject(error)
        } else {
          console.log(`控制指令已发送 - 设备: ${deviceId}`, command)
          resolve({ success: true, deviceId, command })
        }
      })
    })
  }

  // 批量发送控制指令
  async sendBatchControlCommand(deviceIds, command) {
    if (!this.isConnected) {
      throw new Error('MQTT服务未连接')
    }
    const results = await Promise.all(
      deviceIds.map((id) => this.sendControlCommand(id, command).catch((e) => ({ success: false, deviceId: id, error: e?.message })))
    )
    const successCount = results.filter(r => r && r.success).length
    console.log(`批量控制逐台下发完成: ${successCount}/${deviceIds.length}`)
    return { success: successCount > 0, deviceCount: deviceIds.length, successCount, results }
  }

  // 发送计划控制指令
  async sendScheduleCommand(deviceId, schedule) {
    if (!this.isConnected) {
      throw new Error('MQTT服务未连接')
    }

    const topic = `${this.baseTopic}/${deviceId}/schedule`
    const message = JSON.stringify({
      ...schedule,
      timestamp: new Date().toISOString(),
      requestId: uuidv4()
    })

    return new Promise((resolve, reject) => {
      this.client.publish(topic, message, { qos: this.qos, retain: this.retain }, (error) => {
        if (error) {
          reject(error)
        } else {
          console.log(`计划控制指令已发送 - 设备: ${deviceId}`, schedule)
          resolve({ success: true, deviceId, schedule })
        }
      })
    })
  }

  // 批量下发计划
  async sendBatchScheduleCommand(deviceIds, schedule) {
    if (!this.isConnected) {
      throw new Error('MQTT服务未连接')
    }
    const results = await Promise.all(
      deviceIds.map((id) => this.sendScheduleCommand(id, schedule).catch((e) => ({ success: false, deviceId: id, error: e?.message })))
    )
    const successCount = results.filter(r => r && r.success).length
    console.log(`批量计划逐台下发完成: ${successCount}/${deviceIds.length}`)
    return { success: successCount > 0, deviceCount: deviceIds.length, successCount, results }
  }

  // 设备注册引导：平台向设备下发注册请求（虚拟实现）
  async sendRegistrationInvite(deviceId, payload = {}) {
    if (!this.isConnected) {
      throw new Error('MQTT服务未连接')
    }
    const topic = `${this.baseTopic}/${deviceId}/register`
    const message = JSON.stringify({
      action: 'register',
      ...payload,
      timestamp: new Date().toISOString(),
      requestId: uuidv4()
    })
    return new Promise((resolve, reject) => {
      this.client.publish(topic, message, { qos: this.qos, retain: this.retain }, (error) => {
        if (error) reject(error)
        else resolve({ success: true })
      })
    })
  }

  // 查询设备状态
  async queryDeviceStatus(deviceId) {
    if (!this.isConnected) {
      throw new Error('MQTT服务未连接')
    }

    const topic = `${this.baseTopic}/${deviceId}/status`
    const message = JSON.stringify({
      action: 'query',
      timestamp: new Date().toISOString(),
      requestId: uuidv4()
    })

    return new Promise((resolve, reject) => {
      this.client.publish(topic, message, { qos: this.qos, retain: this.retain }, (error) => {
        if (error) {
          reject(error)
        } else {
          console.log(`状态查询已发送 - 设备: ${deviceId}`)
          resolve({ success: true, deviceId })
        }
      })
    })
  }

  // 订阅设备状态（保留原接口）
  subscribeDeviceStatus(deviceId, callback) {
    if (!this.isConnected) {
      throw new Error('MQTT服务未连接')
    }

    const topic = `${this.baseTopic}/${deviceId}/status`
    this.client.subscribe(topic, (error) => {
      if (error) {
        console.error(`订阅设备状态失败 ${deviceId}:`, error)
      } else {
        console.log(`已订阅设备状态: ${deviceId}`)
        this.subscriptions.set(deviceId, callback)
      }
    })
  }

  unsubscribeDeviceStatus(deviceId) {
    if (!this.isConnected) return
    const topic = `${this.baseTopic}/${deviceId}/status`
    this.client.unsubscribe(topic, (error) => {
      if (error) {
        console.error(`取消订阅设备状态失败 ${deviceId}:`, error)
      } else {
        this.subscriptions.delete(deviceId)
      }
    })
  }

  getConnectionStatus() {
    return {
      connected: this.isConnected,
      clientId: this.clientId,
      brokerUrl: this.brokerUrl,
      subscriptions: this.subscriptions.size
    }
  }

  close() {
    if (this.client) {
      this.client.end()
      console.log('MQTT服务已关闭')
    }
  }
}

const mqttService = new MQTTService()

export default mqttService
