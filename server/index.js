import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import path from 'path'
import { fileURLToPath } from 'url'
import http from 'http'
import dotenv from 'dotenv'
import { initDatabase, db } from './database/init.js'
import authRoutes from './routes/auth.js'
import dashboardRoutes from './routes/dashboard.js'
import deviceRoutes from './routes/devices.js'
import alarmRoutes from './routes/alarms.js'
import assetRoutes from './routes/assets.js'
import workOrderRoutes from './routes/workOrders.js'
import userRoutes from './routes/users.js'
import organizationRoutes from './routes/organizations.js'
import uploadRoutes from './routes/upload.js'
import statisticsRoutes from './routes/statistics.js'
import permissionsRoutes from './routes/permissions.js'
import lanternRoutes from './routes/lantern.js'
import thirdPartyRoutes from './routes/thirdParty.js'
import dictRoutes from './routes/dict.js'
import logRoutes from './routes/logs.js'
import notificationRoutes from './routes/notifications.js'
import mqttRoutes, { addPublishMethod } from './routes/mqtt.js'
import databaseRoutes from './routes/database.js'
import WebSocketServer from './websocket/websocket.js'
import mqttService from './services/mqttService.js'
import realDeviceMqttService from './services/realDeviceMqttService.js'
import databaseService from './services/databaseService.js'
import roadScheduleService from './services/roadScheduleService.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 加载环境变量
dotenv.config({ path: path.join(__dirname, '..', 'env') })

const app = express()
const server = http.createServer(app)
const PORT = process.env.PORT || 8080

// 配置校验：强制 JWT_SECRET 存在
if (!process.env.JWT_SECRET) {
  console.error('缺少必要的配置：JWT_SECRET 未设置')
  process.exit(1)
}

// 中间件
// 安全头
app.use(helmet())

// 严格 CORS（可按需调整白名单）
const allowedOrigins = (process.env.CORS_ALLOW_ORIGINS || '').split(',').map(o => o.trim()).filter(Boolean)
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true) // 允许非浏览器环境/本地工具
    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    callback(new Error('不被允许的跨域来源'))
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// 添加请求日志中间件
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`)
  next()
})

// 简单 JWT 鉴权中间件（用于保护静态资源）
async function verifyJWT(req, res, next) {
  try {
    const auth = req.headers.authorization || ''
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
    if (!token) return res.status(401).json({ success: false, message: '未提供认证令牌' })
    // 延迟加载避免循环依赖
    const jwt = (await import('jsonwebtoken')).default
    jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch (err) {
    return res.status(401).json({ success: false, message: '认证失败' })
  }
}

// 受保护的静态文件服务（如需公开的子路径，可单独放行）
app.use('/uploads', verifyJWT, express.static(path.join(__dirname, 'uploads')))

// 公开的静态文件服务（用于测试工具和离线地图瓦片）
app.use('/static', express.static(path.join(__dirname, '..')))
app.use('/api/map/tiles', express.static(path.join(__dirname, 'data', 'map_tiles')))

app.use('/api/auth', authRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/devices', deviceRoutes)
app.use('/api/alarms', alarmRoutes)
app.use('/api/assets', assetRoutes)
app.use('/api/workorders', workOrderRoutes)
app.use('/api/users', userRoutes)
app.use('/api/organizations', organizationRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/statistics', statisticsRoutes)
app.use('/api/permissions', permissionsRoutes)
app.use('/api/lantern', lanternRoutes)
app.use('/api/third-party', thirdPartyRoutes)
app.use('/api/dict', dictRoutes)
app.use('/api/logs', logRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/mqtt', mqttRoutes)
app.use('/api/database', databaseRoutes)

console.log('通知路由已注册')

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  })
})

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在'
  })
})

// 启动服务器
async function startServer() {
  try {
    // 初始化数据库
    await initDatabase()
    console.log('数据库初始化完成')

    // 初始化数据库服务
    await databaseService.init()
    console.log('数据库服务初始化完成')

    // 启动WebSocket服务器
    const wsServer = new WebSocketServer(server)
    console.log('WebSocket服务器已启动')

    // 将ws注入到mqttService
    try { mqttService.setWebSocket(wsServer) } catch(e) {}

    // 启动定时任务服务
    try {
      // 延迟导入避免循环依赖
      const schedulerService = (await import('./services/schedulerService.js')).default
      await schedulerService.startScheduledSync()
      console.log('定时任务服务已启动')
    } catch (error) {
      console.error('定时任务服务启动失败:', error)
    }

    // 初始化道路定时策略服务
    try {
      await roadScheduleService.initialize()
      console.log('道路定时策略服务已启动')
    } catch (error) {
      console.error('道路定时策略服务启动失败:', error)
    }

    // 回填修复：将缺失的 location 用 roads.name 回填（仅 location 为空且存在 road_id）
    try {
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE lantern_controllers
           SET location = (
             SELECT name FROM roads WHERE roads.id = lantern_controllers.road_id
           ), updatedAt = CURRENT_TIMESTAMP
           WHERE (location IS NULL OR TRIM(location) = '') AND road_id IS NOT NULL`,
          (err) => {
            if (err) reject(err); else resolve()
          }
        )
      })
      console.log('回填完成：已用 roads.name 填充缺失的 location')
    } catch (e) {
      console.error('回填 location 失败：', e?.message)
    }

    server.listen(PORT, async () => {
      console.log(`服务器运行在 http://localhost:${PORT}`)
      console.log(`WebSocket服务: ws://localhost:${PORT}`)
      console.log(`API文档: http://localhost:${PORT}/api/health`)

      // 初始化MQTT服务
      try {
        await mqttService.init()
        // 注入publish方法到MQTT服务
        addPublishMethod(mqttService)
        console.log('MQTT服务已启动')
      } catch (error) {
        console.error('MQTT服务启动失败:', error)
      }

      // 初始化真实设备MQTT服务
      try {
        await realDeviceMqttService.init()
        console.log('真实设备MQTT服务已启动')
      } catch (error) {
        console.error('真实设备MQTT服务启动失败:', error)
      }

    })
  } catch (error) {
    console.error('服务器启动失败:', error)
    process.exit(1)
  }
}

startServer()
