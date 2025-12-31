import { WebSocketServer as WS } from 'ws'
import jwt from 'jsonwebtoken'

class WebSocketServer {
  constructor(server) {
    // Limit to a fixed upgrade path to avoid conflicts
    this.wss = new WS({ server, path: '/ws' })
    this.clients = new Map() // 存储连接的客户端
    this.rooms = new Map() // 存储房间信息
    this.heartbeatInterval = 30000 // 心跳间隔30秒

    this.init()
  }

  init() {
    this.wss.on('connection', (ws, req) => {
      console.log('新的WebSocket连接')

      // 设置客户端信息
      ws.isAlive = true
      ws.userId = null
      ws.rooms = new Set()

      // 处理认证（未通过则立即关闭）
      const isAuthed = this.handleAuthentication(ws, req)
      if (!isAuthed) {
        try { ws.close(4401, 'Unauthorized') } catch (e) {}
        return
      }

      // 处理消息
      ws.on('message', (message) => {
        try {
          this.handleMessage(ws, message)
        } catch (e) {
          console.error('处理消息异常:', e)
        }
      })

      // 处理连接关闭
      ws.on('close', (code, reason) => {
        const text = typeof reason === 'string' ? reason : (reason && reason.toString('utf8'))
        console.log('WebSocket连接已关闭:', code, text || '')
        this.handleDisconnect(ws)
      })

      // 处理错误
      ws.on('error', (error) => {
        console.error('WebSocket错误(服务器):', error?.message || error)
        this.handleDisconnect(ws)
      })

      // 发送欢迎消息
      this.sendToClient(ws, {
        type: 'welcome',
        message: '连接成功',
        timestamp: new Date().toISOString()
      })
    })

    // 启动心跳检测
    this.startHeartbeat()
  }

  // 处理认证
  handleAuthentication(ws, req) {
    try {
      // 从URL参数或headers中获取token
      const url = new URL(req.url, 'http://localhost')
      const token = url.searchParams.get('token') || req.headers.authorization?.replace('Bearer ', '')

      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key')
        ws.userId = decoded.userId
        ws.userInfo = decoded

        // 将客户端添加到用户映射
        this.clients.set(ws.userId, ws)

        console.log(`用户 ${decoded.username} 已认证`)

        this.sendToClient(ws, { type: 'auth_success', user: decoded, timestamp: new Date().toISOString() })
        return true
      } else {
        console.log('匿名连接，拒绝')
        this.sendToClient(ws, { type: 'auth_error', message: '认证失败', timestamp: new Date().toISOString() })
        return false
      }
    } catch (error) {
      console.error('认证失败:', error)
      this.sendToClient(ws, { type: 'auth_error', message: '认证失败', timestamp: new Date().toISOString() })
      return false
    }
  }

  // 处理消息
  handleMessage(ws, message) {
    try {
      // 任意消息到达，认为连接存活
      ws.isAlive = true
      const data = JSON.parse(message)
      if (data.type !== 'ping' && data.type !== 'pong') {
        console.log('收到消息:', data)
      }

      // 必须保持鉴权
      if (!ws.userId) {
        return this.sendToClient(ws, { type: 'auth_error', message: '未认证', timestamp: new Date().toISOString() })
      }

      switch (data.type) {
        case 'join_room':
          this.joinRoom(ws, data.room)
          break

        case 'leave_room':
          this.leaveRoom(ws, data.room)
          break

        case 'subscribe':
          this.handleSubscription(ws, data)
          break

        case 'unsubscribe':
          this.handleUnsubscription(ws, data)
          break

        case 'ping':
          this.sendToClient(ws, { type: 'pong', timestamp: new Date().toISOString() })
          break

        case 'pong':
          // 客户端心跳响应
          ws.isAlive = true
          break

        default:
          console.log('未知消息类型:', data.type)
      }
    } catch (error) {
      console.error('消息处理错误:', error)
      this.sendToClient(ws, {
        type: 'error',
        message: '消息格式错误',
        timestamp: new Date().toISOString()
      })
    }
  }

  // 加入房间
  joinRoom(ws, roomName) {
    if (!ws.userId) return
    if (!ws.rooms.has(roomName)) {
      ws.rooms.add(roomName)

      if (!this.rooms.has(roomName)) {
        this.rooms.set(roomName, new Set())
      }
      this.rooms.get(roomName).add(ws)

      console.log(`用户 ${ws.userId} 加入房间 ${roomName}`)

      this.sendToClient(ws, {
        type: 'room_joined',
        room: roomName,
        timestamp: new Date().toISOString()
      })
    }
  }

  // 离开房间
  leaveRoom(ws, roomName) {
    if (!ws.userId) return
    if (ws.rooms.has(roomName)) {
      ws.rooms.delete(roomName)

      if (this.rooms.has(roomName)) {
        this.rooms.get(roomName).delete(ws)

        // 如果房间为空，删除房间
        if (this.rooms.get(roomName).size === 0) {
          this.rooms.delete(roomName)
        }
      }

      console.log(`用户 ${ws.userId} 离开房间 ${roomName}`)

      this.sendToClient(ws, {
        type: 'room_left',
        room: roomName,
        timestamp: new Date().toISOString()
      })
    }
  }

  // 处理订阅
  handleSubscription(ws, data) {
    const { channel, filters } = data

    // 根据频道类型处理订阅
    switch (channel) {
      case 'alarms':
        this.joinRoom(ws, 'alarms')
        break

      case 'devices':
        this.joinRoom(ws, 'devices')
        break

      case 'workorders':
        this.joinRoom(ws, 'workorders')
        break

      case 'dashboard':
        this.joinRoom(ws, 'dashboard')
        break

      default:
        console.log('未知频道:', channel)
    }

    this.sendToClient(ws, {
      type: 'subscription_success',
      channel,
      filters,
      timestamp: new Date().toISOString()
    })
  }

  // 处理取消订阅
  handleUnsubscription(ws, data) {
    const { channel } = data

    switch (channel) {
      case 'alarms':
        this.leaveRoom(ws, 'alarms')
        break

      case 'devices':
        this.leaveRoom(ws, 'devices')
        break

      case 'workorders':
        this.leaveRoom(ws, 'workorders')
        break

      case 'dashboard':
        this.leaveRoom(ws, 'dashboard')
        break
    }

    this.sendToClient(ws, {
      type: 'unsubscription_success',
      channel,
      timestamp: new Date().toISOString()
    })
  }

  // 处理连接断开
  handleDisconnect(ws) {
    console.log('WebSocket连接断开')

    // 从所有房间中移除
    ws.rooms.forEach(roomName => {
      this.leaveRoom(ws, roomName)
    })

    // 从客户端映射中移除
    if (ws.userId) {
      this.clients.delete(ws.userId)
    }
  }

  // 发送消息给客户端
  sendToClient(ws, data) {
    if (ws.readyState === 1) { // WebSocket.OPEN
      ws.send(JSON.stringify(data))
    }
  }

  // 广播消息给房间
  broadcastToRoom(roomName, data) {
    if (this.rooms.has(roomName)) {
      this.rooms.get(roomName).forEach(client => {
        this.sendToClient(client, data)
      })
    }
  }

  // 广播消息给所有客户端
  broadcast(data) {
    this.wss.clients.forEach(client => {
      this.sendToClient(client, data)
    })
  }

  // 发送消息给特定用户
  sendToUser(userId, data) {
    const client = this.clients.get(userId)
    if (client) {
      this.sendToClient(client, data)
    }
  }

  // 推送告警数据
  pushAlarm(alarm) {
    this.broadcastToRoom('alarms', {
      type: 'alarm',
      data: alarm,
      timestamp: new Date().toISOString()
    })
  }

  // 推送设备状态更新
  pushDeviceStatus(device) {
    this.broadcastToRoom('devices', {
      type: 'device_status',
      data: device,
      timestamp: new Date().toISOString()
    })
  }

  // 推送设备发现
  pushDeviceDiscovery(device) {
    this.broadcastToRoom('devices', {
      type: 'device_discovery',
      data: device,
      timestamp: new Date().toISOString()
    })
  }

  // 推送工单更新
  pushWorkOrder(workOrder) {
    this.broadcastToRoom('workorders', {
      type: 'workorder_update',
      data: workOrder,
      timestamp: new Date().toISOString()
    })
  }

  // 推送仪表板数据
  pushDashboardData(data) {
    this.broadcastToRoom('dashboard', {
      type: 'dashboard_update',
      data,
      timestamp: new Date().toISOString()
    })
  }

  // 启动心跳检测
  startHeartbeat() {
    setInterval(() => {
      this.wss.clients.forEach(ws => {
        if (ws.isAlive === false) {
          console.log('客户端心跳超时，断开连接')
          return ws.terminate()
        }

        ws.isAlive = false
        this.sendToClient(ws, {
          type: 'ping',
          timestamp: new Date().toISOString()
        })
      })
    }, this.heartbeatInterval)
  }

  // 获取连接统计
  getStats() {
    return {
      totalConnections: this.wss.clients.size,
      authenticatedUsers: this.clients.size,
      rooms: this.rooms.size,
      roomDetails: Array.from(this.rooms.entries()).map(([room, clients]) => ({
        room,
        clientCount: clients.size
      }))
    }
  }
}

export default WebSocketServer
