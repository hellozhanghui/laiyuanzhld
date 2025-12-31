import express from 'express'
import { db } from '../database/init.js'
import { getChinaTimeISO, getChinaTime } from '../utils/timezone.js'

const router = express.Router()

// 确保表存在（只创建，不插入模拟业务数据）
function ensureTables() {
  db.serialize(() => {
    // 添加缺失的列（如果不存在）
    db.run(`ALTER TABLE lantern_schedules ADD COLUMN target_groups TEXT`, () => {})
    db.run(`ALTER TABLE lantern_schedule_rules ADD COLUMN target_groups TEXT`, () => {})
    db.run(`CREATE TABLE IF NOT EXISTS roads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      area_id TEXT,
      direction TEXT CHECK(direction IN ('N','S','E','W')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )`)

    db.run(`CREATE TABLE IF NOT EXISTS lantern_controllers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      road_id TEXT,
      road_name TEXT,
      device_type TEXT DEFAULT 'lantern',
      controller_no TEXT,
      operator_user_id TEXT,
      operator_phone TEXT,
      lat REAL,
      lng REAL,
      cloud_status TEXT DEFAULT 'offline' CHECK(cloud_status IN ('online','offline','fault')),
      local_status TEXT DEFAULT 'offline' CHECK(local_status IN ('online','offline','fault')),
      power_status TEXT CHECK(power_status IN ('on','off')),
      last_online_at TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (road_id) REFERENCES roads(id) ON DELETE SET NULL
    )`)
    // 添加缺失的列（如果不存在）
    db.run(`ALTER TABLE lantern_controllers ADD COLUMN location TEXT`, () => {})
    db.run(`ALTER TABLE lantern_controllers ADD COLUMN device_type TEXT DEFAULT 'lantern'`, () => {})
    db.run(`ALTER TABLE lantern_controllers ADD COLUMN controller_no TEXT`, () => {})
    db.run(`ALTER TABLE lantern_controllers ADD COLUMN operator_user_id TEXT`, () => {})
    db.run(`ALTER TABLE lantern_controllers ADD COLUMN operator_phone TEXT`, () => {})
    db.run(`ALTER TABLE lantern_controllers ADD COLUMN power_status TEXT`, () => {})

    db.run(`CREATE TABLE IF NOT EXISTS poles (
      id TEXT PRIMARY KEY,
      road_id TEXT NOT NULL,
      controller_id TEXT,
      pole_no INTEGER NOT NULL,
      side TEXT NOT NULL CHECK(side IN ('N','S','E','W')),
      lat REAL,
      lng REAL,
      status TEXT DEFAULT 'normal' CHECK(status IN ('normal','offline','fault')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (road_id) REFERENCES roads(id) ON DELETE CASCADE,
      FOREIGN KEY (controller_id) REFERENCES lantern_controllers(id) ON DELETE SET NULL
    )`)

    db.run(`CREATE TABLE IF NOT EXISTS controller_pole_bindings (
      id TEXT PRIMARY KEY,
      controller_id TEXT NOT NULL,
      pole_id TEXT NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(controller_id, pole_id),
      FOREIGN KEY (controller_id) REFERENCES lantern_controllers(id) ON DELETE CASCADE,
      FOREIGN KEY (pole_id) REFERENCES poles(id) ON DELETE CASCADE
    )`)

    db.run(`CREATE TABLE IF NOT EXISTS controller_logs (
      id TEXT PRIMARY KEY,
      controller_id TEXT NOT NULL,
      at TEXT DEFAULT CURRENT_TIMESTAMP,
      action TEXT NOT NULL CHECK(action IN ('on','off')),
      operator TEXT,
      response_ms INTEGER,
      result TEXT,
      FOREIGN KEY (controller_id) REFERENCES lantern_controllers(id) ON DELETE CASCADE
    )`)

    db.run(`CREATE TABLE IF NOT EXISTS lantern_groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT CHECK(type IN ('area','road','landscape','custom')),
      description TEXT,
      status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )`)

    db.run(`CREATE TABLE IF NOT EXISTS lantern_group_poles (
      id TEXT PRIMARY KEY,
      group_id TEXT NOT NULL,
      pole_id TEXT NOT NULL,
      UNIQUE(group_id, pole_id),
      FOREIGN KEY (group_id) REFERENCES lantern_groups(id) ON DELETE CASCADE,
      FOREIGN KEY (pole_id) REFERENCES poles(id) ON DELETE CASCADE
    )`)

    db.run(`CREATE TABLE IF NOT EXISTS lantern_schedules (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive')),
      target_groups TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )`)

    db.run(`CREATE TABLE IF NOT EXISTS lantern_schedule_rules (
      id TEXT PRIMARY KEY,
      schedule_id TEXT NOT NULL,
      type TEXT CHECK(type IN ('daily','weekly','holiday','custom')),
      start_time TEXT,
      end_time TEXT,
      brightness INTEGER CHECK(brightness >= 0 AND brightness <= 100),
      color TEXT,
      enabled INTEGER DEFAULT 1 CHECK(enabled IN (0,1)),
      days_of_week TEXT,
      start_date TEXT,
      end_date TEXT,
      description TEXT,
      target_groups TEXT,
      FOREIGN KEY (schedule_id) REFERENCES lantern_schedules(id) ON DELETE CASCADE
    )`)

    db.run(`CREATE TABLE IF NOT EXISTS lantern_scenes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      on_strategy TEXT,
      off_strategy TEXT,
      status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )`)
  })
}

ensureTables()

// 确保道路存在（若不存在则创建一条，名称优先使用传入的 road_name，否则使用 road_id）
function ensureRoadExists(roadId, roadName, callback) {
  if (!roadId) return callback && callback()
  const nameToUse = roadName && String(roadName).trim() ? String(roadName).trim() : String(roadId)
  db.run(
    `INSERT OR IGNORE INTO roads(id, name, updatedAt) VALUES(?, ?, CURRENT_TIMESTAMP)`,
    [roadId, nameToUse],
    () => {
      // 忽略错误（如表结构不匹配或已存在），继续后续逻辑
      callback && callback()
    }
  )
}

// 工具：方向与单双号校验（南/东=单号，北/西=双号）
function isPoleNoValidBySide(side, poleNo) {
  if (!['N','S','E','W'].includes(side)) return true
  const isOdd = poleNo % 2 !== 0
  if (side === 'S' || side === 'E') return isOdd
  if (side === 'N' || side === 'W') return !isOdd
  return true
}

// 列表查询：控制器（支持区域/道路/关键字分页）
router.get('/controllers', (req, res) => {
  const { page = 1, size = 10, roadId, areaId, keyword, id, deviceType } = req.query
  const limit = parseInt(size)
  const offset = (parseInt(page) - 1) * (limit || 1)
  const where = []
  const params = []
  if (id) { where.push('c.id = ?'); params.push(id) }
  if (roadId) { where.push('c.road_id = ?'); params.push(roadId) }
  if (areaId) { where.push('r.area_id = ?'); params.push(areaId) }
  if (keyword) { where.push('(c.name LIKE ? OR r.name LIKE ?)'); params.push(`%${keyword}%`, `%${keyword}%`) }
  if (deviceType) { where.push('c.device_type = ?'); params.push(deviceType) }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

  const baseSql = `SELECT c.*, r.name as road_name FROM lantern_controllers c
               LEFT JOIN roads r ON c.road_id = r.id
               ${whereSql}
               ORDER BY c.updatedAt DESC`
  const sql = limit === 0 ? baseSql : `${baseSql} LIMIT ? OFFSET ?`
  const queryParams = limit === 0 ? params : [...params, limit, offset]
  db.all(sql, queryParams, (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: err.message })
    db.get(`SELECT COUNT(*) as total FROM lantern_controllers c LEFT JOIN roads r ON c.road_id = r.id ${whereSql}`, params, (e2, count) => {
      if (e2) return res.status(500).json({ success: false, message: e2.message })
      const total = count?.total || 0
      res.json({ success: true, data: { list: rows || [], total, page: parseInt(page), size: limit === 0 ? total : limit } })
    })
  })
})

// 道路列表（含区域ID）
router.get('/roads', (req, res) => {
  const { areaId, keyword } = req.query
  const where = []
  const params = []
  if (areaId) { where.push('area_id = ?'); params.push(areaId) }
  if (keyword) { where.push('name LIKE ?'); params.push(`%${keyword}%`) }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
  db.all(`SELECT id, name, area_id FROM roads ${whereSql} ORDER BY updatedAt DESC`, params, (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, data: rows || [] })
  })
})

// 区域列表（简单从 roads 聚合）
router.get('/areas', (req, res) => {
  db.all(`SELECT DISTINCT area_id as id FROM roads WHERE area_id IS NOT NULL ORDER BY area_id`, [], (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, data: (rows || []).map(r => ({ id: r.id, name: r.id })) })
  })
})

// 新增/编辑/删除 控制器
router.post('/controllers', (req, res) => {
  const { id, name, road_id, road_name, lat, lng, cloud_status, local_status, updatedAt} = req.body
  if (!id || !name) return res.status(400).json({ success: false, message: 'id 与 name 必填' })
  try { console.log('保存控制器入参:', { id, name, road_id, road_name, lat, lng, cloud_status, local_status }) } catch(_) {}

  const doInsert = () => {
    // 数值归一化，避免 0 被当作 falsy
    const latVal = (lat === undefined || lat === null || Number.isNaN(Number(lat))) ? null : Number(lat)
    const lngVal = (lng === undefined || lng === null || Number.isNaN(Number(lng))) ? null : Number(lng)
    const updatedVal = (updatedAt && !Number.isNaN(Date.parse(updatedAt))) ? updatedAt : new Date().toISOString()

    const sql = `INSERT OR REPLACE INTO lantern_controllers(id, name, road_id, road_name, lat, lng, cloud_status, local_status, updatedAt) VALUES(?,?,?,?,?,?,?,?,?)`
    db.run(sql, [id, name, road_id || null,  road_name || null, latVal, lngVal, cloud_status || 'offline', local_status || 'offline', updatedVal], function(err){
      if (err) return res.status(500).json({ success:false, message: err.message })
      // 回查存储结果
      db.get(`SELECT id,name,road_id,road_name,lat,lng FROM lantern_controllers WHERE id = ?`, [id], (e2, row) => {
        if (e2) return res.json({ success:true })
        res.json({ success:true, data: row })
      })
    })
  }

   // 若携带 road_id，先确保对应道路存在，避免外键错误
   if (road_id) {
    ensureRoadExists(road_id, road_name, doInsert)
  } else {
    doInsert()
  }
})

router.delete('/controllers/:id', (req, res) => {
  db.run(`DELETE FROM lantern_controllers WHERE id = ?`, [req.params.id], function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, deleted: this.changes })
  })
})

// 按ID查询控制器详情（便于前端调试模拟设备状态）
router.get('/controllers/:id', (req, res) => {
  db.get(`SELECT c.*, r.name as road_name FROM lantern_controllers c LEFT JOIN roads r ON c.road_id = r.id WHERE c.id = ?`, [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    if (!row) return res.status(404).json({ success:false, message: '控制器不存在' })
    res.json({ success:true, data: row })
  })
})

// 控制器日志
router.get('/controllers/:id/logs', (req, res) => {
  const { page = 1, size = 10 } = req.query
  const limit = parseInt(size)
  const offset = (parseInt(page) - 1) * limit
  db.all(`SELECT * FROM controller_logs WHERE controller_id = ? ORDER BY at DESC LIMIT ? OFFSET ?`, [req.params.id, limit, offset], (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    db.get(`SELECT COUNT(*) as total FROM controller_logs WHERE controller_id = ?`, [req.params.id], (e2, count) => {
      if (e2) return res.status(500).json({ success:false, message: e2.message })
      res.json({ success:true, data: { list: rows || [], total: count?.total || 0, page: parseInt(page), size: limit } })
    })
  })
})

// 道路与灯杆查询（组合过滤）
router.get('/poles', (req, res) => {
  const { page = 1, size = 10, roadId, areaId, keyword } = req.query
  const limit = parseInt(size)
  const offset = (parseInt(page) - 1) * limit
  const where = []
  const params = []
  if (roadId) { where.push('p.road_id = ?'); params.push(roadId) }
  if (areaId) { where.push('r.area_id = ?'); params.push(areaId) }
  if (keyword) { where.push('(p.pole_no LIKE ? OR r.name LIKE ?)'); params.push(`%${keyword}%`, `%${keyword}%`) }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const sql = `SELECT p.*, r.name as road_name, c.name as controller_name FROM poles p
               LEFT JOIN roads r ON p.road_id = r.id
               LEFT JOIN lantern_controllers c ON p.controller_id = c.id
               ${whereSql} ORDER BY p.updatedAt DESC LIMIT ? OFFSET ?`
  db.all(sql, [...params, limit, offset], (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    db.get(`SELECT COUNT(*) as total FROM poles p LEFT JOIN roads r ON p.road_id = r.id ${whereSql}`, params, (e2, count) => {
      if (e2) return res.status(500).json({ success:false, message: e2.message })
      res.json({ success:true, data: { list: rows || [], total: count?.total || 0, page: parseInt(page), size: limit } })
    })
  })
})

// 新增/编辑灯杆（含单双号规则校验）
router.post('/poles', (req, res) => {
  const { id, road_id, controller_id, pole_no, side, lat, lng, status, road_name } = req.body
  if (!id || !road_id || !pole_no || !side) return res.status(400).json({ success:false, message: 'id/road_id/pole_no/side 必填' })
  if (!isPoleNoValidBySide(side, parseInt(pole_no))) return res.status(400).json({ success:false, message: '灯杆编号与道路方位不匹配（南/东单号，北/西双号）' })

  const doInsert = () => {
    const sql = `INSERT OR REPLACE INTO poles(id, road_id, controller_id, pole_no, side, lat, lng, status, updatedAt) VALUES(?,?,?,?,?,?,?, ?, CURRENT_TIMESTAMP)`
    db.run(sql, [id, road_id, controller_id || null, pole_no, side, lat || null, lng || null, status || 'normal'], function(err){
      if (err) return res.status(500).json({ success:false, message: err.message })
      res.json({ success:true })
    })
  }

  // 确保 road_id 对应道路存在，避免外键错误
  ensureRoadExists(road_id, road_name, doInsert)
})

// 绑定/解绑（控制器-灯杆）
router.post('/bindings', (req, res) => {
  const { id, controller_id, pole_id } = req.body
  if (!id || !controller_id || !pole_id) return res.status(400).json({ success:false, message: 'id/controller_id/pole_id 必填' })
  db.run(`INSERT OR IGNORE INTO controller_pole_bindings(id, controller_id, pole_id) VALUES(?,?,?)`, [id, controller_id, pole_id], function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true })
  })
})

router.delete('/bindings', (req, res) => {
  const { controller_id, pole_id } = req.query
  if (!controller_id || !pole_id) return res.status(400).json({ success:false, message: 'controller_id 与 pole_id 必填' })
  db.run(`DELETE FROM controller_pole_bindings WHERE controller_id = ? AND pole_id = ?`, [controller_id, pole_id], function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, deleted: this.changes })
  })
})

// 分组/策略/场景的完整CRUD
router.get('/groups', (req, res) => {
  db.all(`SELECT * FROM lantern_groups ORDER BY updatedAt DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, data: rows || [] })
  })
})

// 新增分组
router.post('/groups', (req, res) => {
  const { name, type, description, status = 'active' } = req.body
  if (!name || !type) return res.status(400).json({ success:false, message: 'name 和 type 必填' })

  const id = `group_${Date.now()}`
  const sql = `INSERT INTO lantern_groups(id, name, type, description, status, updatedAt) VALUES(?,?,?,?,?,CURRENT_TIMESTAMP)`
  db.run(sql, [id, name, type, description || '', status], function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, data: { id } })
  })
})

// 更新分组
router.put('/groups/:id', (req, res) => {
  const { name, type, description, status } = req.body
  const updates = []
  const params = []
  if (name !== undefined) { updates.push('name = ?'); params.push(name) }
  if (type !== undefined) { updates.push('type = ?'); params.push(type) }
  if (description !== undefined) { updates.push('description = ?'); params.push(description) }
  if (status !== undefined) { updates.push('status = ?'); params.push(status) }
  if (updates.length === 0) return res.status(400).json({ success:false, message: '没有要更新的字段' })
  updates.push('updatedAt = CURRENT_TIMESTAMP')
  params.push(req.params.id)

  const sql = `UPDATE lantern_groups SET ${updates.join(', ')} WHERE id = ?`
  db.run(sql, params, function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, updated: this.changes })
  })
})

// 删除分组
router.delete('/groups/:id', (req, res) => {
  db.run(`DELETE FROM lantern_groups WHERE id = ?`, [req.params.id], function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, deleted: this.changes })
  })
})

// 按街道名称获取控制器（用于街道分组控制）
router.get('/groups/street-controllers', (req, res) => {
  const { roadName } = req.query

  let sql = `
    SELECT c.*, r.name as road_name
    FROM lantern_controllers c
    LEFT JOIN roads r ON c.road_id = r.id
  `
  const params = []

  if (roadName) {
    sql += ` WHERE r.name LIKE ? OR c.location LIKE ?`
    params.push(`%${roadName}%`, `%${roadName}%`)
  }

  sql += ` ORDER BY r.name, c.name`

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })

    // 按街道分组统计
    const streetGroups = {}
    rows.forEach(row => {
      const streetName = row.road_name || row.location || '未知街道'
      if (!streetGroups[streetName]) {
        streetGroups[streetName] = {
          streetName,
          controllers: [],
          total: 0,
          online: 0
        }
      }
      streetGroups[streetName].controllers.push({
        id: row.id,
        name: row.name,
        status: row.cloud_status,
        location: row.location
      })
      streetGroups[streetName].total++
      if (row.cloud_status === 'online') {
        streetGroups[streetName].online++
      }
    })

    res.json({
      success:true,
      data: {
        streets: Object.values(streetGroups),
        totalStreets: Object.keys(streetGroups).length,
        totalControllers: rows.length
      }
    })
  })
})

// 按街道控制灯笼控制器
router.post('/groups/control-by-street', async (req, res) => {
  const { streetName, action = 'on', brightness, color, operator = 'admin' } = req.body
  if (!streetName) return res.status(400).json({ success:false, message: 'streetName 不能为空' })

  try {
    // 查找该街道的所有控制器
    const sql = `
      SELECT c.id, c.name, c.device_type
      FROM lantern_controllers c
      LEFT JOIN roads r ON c.road_id = r.id
      WHERE r.name LIKE ? OR c.location LIKE ?
    `
    const controllers = await new Promise((resolve, reject) => {
      db.all(sql, [`%${streetName}%`, `%${streetName}%`], (err, rows) => {
        if (err) reject(err)
        else resolve(rows || [])
      })
    })

    if (controllers.length === 0) {
      return res.json({ success:true, message: `街道 "${streetName}" 没有找到控制器` })
    }

    const deviceIds = controllers.map(c => c.id)
    const controlData = {
      action,
      brightness,
      color,
      operator
    }

    // 发送控制命令
    const results = []
    for (const controller of controllers) {
      const deviceType = controller.device_type || 'simulator'

      if (deviceType === 'real_device') {
        const realDeviceMqttService = (await import('../services/realDeviceMqttService.js')).default
        const result = await realDeviceMqttService.sendControlCommand(controller.id, controlData)
        results.push(result)
      } else {
        const mqttService = (await import('../services/mqttService.js')).default
        const result = await mqttService.sendControlCommand(controller.id, controlData)
        results.push(result)
      }
    }

    const successCount = results.filter(r => r && r.success).length
    console.log(`📤 街道 "${streetName}" 控制命令发送结果: ${successCount}/${deviceIds.length}`)

    // 更新数据库状态
    try {
      const power = action === 'on' ? 'on' : 'off'
      const placeholders = deviceIds.map(() => '?').join(',')
      db.run(
        `UPDATE lantern_controllers SET power_status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`,
        [power, ...deviceIds],
        (e) => { if (e) console.error('更新power_status失败:', e?.message) }
      )
    } catch (e) {
      console.error('批量更新power_status异常:', e?.message)
    }

    res.json({
      success:true,
      message: `街道 "${streetName}" 控制指令已发送到 ${deviceIds.length} 个设备（成功: ${successCount}）`,
      data: {
        streetName,
        totalDevices: deviceIds.length,
        successCount
      }
    })
  } catch (error) {
    console.error(`❌ 街道控制失败:`, error.message)
    res.json({ success:false, message: `街道控制失败: ${error.message}` })
  }
})

router.get('/schedules', (req, res) => {
  db.all(`SELECT * FROM lantern_schedules ORDER BY updatedAt DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, data: rows || [] })
  })
})

router.get('/schedules/:id/rules', (req, res) => {
  db.all(`SELECT * FROM lantern_schedule_rules WHERE schedule_id = ? ORDER BY id`, [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, data: rows || [] })
  })
})

router.get('/scenes', (req, res) => {
  db.all(`SELECT * FROM lantern_scenes ORDER BY updatedAt DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, data: rows || [] })
  })
})

// 控制接口（支持亮度、颜色等参数，兼容真实设备协议）
router.post('/control', async (req, res) => {
  const { ids = [], action = 'on', brightness, color, operator = 'admin' } = req.body
  if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ success:false, message: 'ids 不能为空' })

  const now = getChinaTime().valueOf()
  const stmt = db.prepare(`INSERT INTO controller_logs(id, controller_id, at, action, operator, response_ms, result) VALUES(?,?,?,?,?,?,?)`)

  // 记录日志
  ids.forEach((id) => {
    const logId = `${id}-${now}`
    const resp = Math.floor(Math.random()*200)+50
    const result = JSON.stringify({ action, brightness, color, timestamp: getChinaTimeISO() })
    stmt.run([logId, id, getChinaTimeISO(), action, operator, resp, result])
  })

  stmt.finalize(async (err) => {
    if (err) return res.status(500).json({ success:false, message: err.message })

    // 通过MQTT发送控制命令
    const controlData = {
      action,
      brightness,
      color,
      operator
    }

    try {
      // 检查设备类型并选择合适的MQTT服务
      const deviceTypes = await getDeviceTypes(ids)
      const results = []

      for (const id of ids) {
        const deviceType = deviceTypes[id] || 'simulator'

        if (deviceType === 'real_device') {
          // 使用真实设备MQTT服务
          const realDeviceMqttService = (await import('../services/realDeviceMqttService.js')).default
          const result = await realDeviceMqttService.sendControlCommand(id, controlData)
          results.push(result)
        } else {
          // 使用模拟设备MQTT服务
          const mqttService = (await import('../services/mqttService.js')).default
          const result = await mqttService.sendControlCommand(id, controlData)
          results.push(result)
        }
      }

      const successCount = results.filter(r => r && r.success).length
      console.log(`📤 混合设备控制命令发送结果: ${successCount}/${ids.length}`)
      // 同步更新数据库中的开关状态
      try {
        const power = action === 'on' ? 'on' : 'off'
        const placeholders = ids.map(() => '?').join(',')
        db.run(
          `UPDATE lantern_controllers SET power_status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`,
          [power, ...ids],
          (e) => { if (e) console.error('更新power_status失败:', e?.message) }
        )
      } catch (e) {
        console.error('批量更新power_status异常:', e?.message)
      }
      res.json({ success:true, message: `控制指令已发送到 ${ids.length} 个设备（成功: ${successCount}）` })
    } catch (error) {
      console.error(`❌ 发送控制命令失败:`, error.message)
      res.json({ success:true, message: `控制指令已发送到 ${ids.length} 个设备（MQTT发送失败）` })
    }
  })
})

// 获取设备类型的辅助函数
async function getDeviceTypes(deviceIds) {
  return new Promise((resolve) => {
    const deviceTypes = {}
    let completed = 0

    if (deviceIds.length === 0) {
      resolve(deviceTypes)
      return
    }

    deviceIds.forEach(id => {
      db.get(`SELECT device_type FROM lantern_controllers WHERE id = ?`, [id], (err, row) => {
        deviceTypes[id] = row?.device_type || 'simulator'
        completed++

        if (completed === deviceIds.length) {
          resolve(deviceTypes)
        }
      })
    })
  })
}

// 计划任务管理
router.post('/schedules', (req, res) => {
  const { name, description, status = 'active', targetGroups = [] } = req.body
  if (!name) return res.status(400).json({ success:false, message: 'name 必填' })
  const id = `schedule_${Date.now()}`
  const targetGroupsJson = Array.isArray(targetGroups) && targetGroups.length > 0 ? JSON.stringify(targetGroups) : null
  const sql = `INSERT INTO lantern_schedules(id, name, description, status, target_groups, updatedAt) VALUES(?,?,?,?,?,CURRENT_TIMESTAMP)`
  db.run(sql, [id, name, description || '', status, targetGroupsJson], function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, data: { id } })
  })
})

router.put('/schedules/:id', (req, res) => {
  const { name, description, status, targetGroups } = req.body
  const updates = []
  const params = []
  if (name !== undefined) { updates.push('name = ?'); params.push(name) }
  if (description !== undefined) { updates.push('description = ?'); params.push(description) }
  if (status !== undefined) { updates.push('status = ?'); params.push(status) }
  if (targetGroups !== undefined) {
    updates.push('target_groups = ?')
    params.push(Array.isArray(targetGroups) && targetGroups.length > 0 ? JSON.stringify(targetGroups) : null)
  }
  if (updates.length === 0) return res.status(400).json({ success:false, message: '没有要更新的字段' })
  updates.push('updatedAt = CURRENT_TIMESTAMP')
  params.push(req.params.id)
  const sql = `UPDATE lantern_schedules SET ${updates.join(', ')} WHERE id = ?`
  db.run(sql, params, function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, updated: this.changes })
  })
})

router.delete('/schedules/:id', (req, res) => {
  db.run(`DELETE FROM lantern_schedules WHERE id = ?`, [req.params.id], function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, deleted: this.changes })
  })
})

// 执行定时策略
router.post('/schedules/:id/execute', async (req, res) => {
  const { targetGroups = [], operator = 'admin' } = req.body
  if (!Array.isArray(targetGroups) || targetGroups.length === 0) {
    return res.status(400).json({ success: false, message: 'targetGroups 必须是非空数组' })
  }

  try {
    // 获取策略规则
    const rules = await new Promise((resolve, reject) => {
      db.all(`SELECT * FROM lantern_schedule_rules WHERE schedule_id = ? AND enabled = 1`, [req.params.id], (err, rows) => {
        if (err) reject(err)
        else resolve(rows || [])
      })
    })

    if (rules.length === 0) {
      return res.json({ success: false, message: '策略没有启用的规则' })
    }

    // 获取分组下的所有控制器
    const controllers = await new Promise((resolve, reject) => {
      const placeholders = targetGroups.map(() => '?').join(',')
      const sql = `
        SELECT DISTINCT c.id, c.name, c.device_type, c.power_status
        FROM lantern_controllers c
        LEFT JOIN poles p ON c.id = p.controller_id
        LEFT JOIN lantern_group_poles gp ON p.id = gp.pole_id
        WHERE gp.group_id IN (${placeholders})
      `
      db.all(sql, targetGroups, (err, rows) => {
        if (err) reject(err)
        else resolve(rows || [])
      })
    })

    if (controllers.length === 0) {
      return res.json({ success: false, message: '选定分组下没有找到控制器' })
    }

    const chinaNow = getChinaTime()
    const currentHour = chinaNow.hour()
    const currentMinute = chinaNow.minute()
    const currentTime = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`

    console.log(`🕐 中国时区当前时间: ${chinaNow.format('YYYY-MM-DD HH:mm:ss')} (${currentTime})`)

    // 查找匹配的规则
    const matchedRule = rules.find(rule => {
      if (!rule.start_time || !rule.end_time) return false

      const [startHour, startMinute] = rule.start_time.split(':').map(Number)
      const [endHour, endMinute] = rule.end_time.split(':').map(Number)

      const currentMinutes = currentHour * 60 + currentMinute
      const startMinutes = startHour * 60 + startMinute
      const endMinutes = endHour * 60 + endMinute

      // 检查是否在时间范围内（支持跨天）
      if (startMinutes <= endMinutes) {
        return currentMinutes >= startMinutes && currentMinutes <= endMinutes
      } else {
        // 跨天情况，比如 18:00 - 06:00
        return currentMinutes >= startMinutes || currentMinutes <= endMinutes
      }
    })

    if (!matchedRule) {
      return res.json({ success: false, message: `当前时间 ${currentTime} 没有匹配的策略规则` })
    }

    // 确定动作：如果在开启时间段内且当前是关闭状态，则开启；如果不在时间段内且当前是开启状态，则关闭
    const action = 'on' // 默认开启，因为已经在时间范围内
    const controlData = {
      action,
      brightness: matchedRule.brightness || 80,
      color: matchedRule.color || '#FFD700',
      operator
    }

    // 发送控制命令
    const deviceIds = controllers.map(c => c.id)
    const results = []

    for (const controller of controllers) {
      const deviceType = controller.device_type || 'simulator'

      if (deviceType === 'real_device') {
        const realDeviceMqttService = (await import('../services/realDeviceMqttService.js')).default
        const result = await realDeviceMqttService.sendControlCommand(controller.id, controlData)
        results.push(result)
      } else {
        const mqttService = (await import('../services/mqttService.js')).default
        const result = await mqttService.sendControlCommand(controller.id, controlData)
        results.push(result)
      }
    }

    const successCount = results.filter(r => r && r.success).length
    console.log(`📤 策略执行控制命令发送结果: ${successCount}/${deviceIds.length}`)

    // 记录执行日志
    try {
      const now = getChinaTime().valueOf()
      const stmt = db.prepare(`INSERT INTO controller_logs(id, controller_id, at, action, operator, response_ms, result) VALUES(?,?,?,?,?,?,?)`)

      controllers.forEach((controller) => {
        const logId = `${controller.id}-schedule-${now}`
        const resp = Math.floor(Math.random() * 200) + 50
        const result = JSON.stringify({
          action,
          brightness: controlData.brightness,
          color: controlData.color,
          scheduleId: req.params.id,
          ruleId: matchedRule.id,
          timestamp: getChinaTimeISO()
        })
        stmt.run([logId, controller.id, getChinaTimeISO(), action, operator, resp, result])
      })

      stmt.finalize()
    } catch (logError) {
      console.error('记录策略执行日志失败:', logError?.message)
    }

    // 更新数据库状态
    try {
      const power = action === 'on' ? 'on' : 'off'
      const placeholders = deviceIds.map(() => '?').join(',')
      db.run(
        `UPDATE lantern_controllers SET power_status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`,
        [power, ...deviceIds],
        (e) => { if (e) console.error('更新power_status失败:', e?.message) }
      )
    } catch (e) {
      console.error('批量更新power_status异常:', e?.message)
    }

    res.json({
      success: true,
      message: `策略执行成功，控制指令已发送到 ${deviceIds.length} 个设备（成功: ${successCount}）`,
      data: {
        scheduleId: req.params.id,
        matchedRule: {
          id: matchedRule.id,
          timeRange: `${matchedRule.start_time} - ${matchedRule.end_time}`,
          brightness: matchedRule.brightness,
          color: matchedRule.color
        },
        targetGroups,
        totalDevices: deviceIds.length,
        successCount,
        currentTime,
        chinaTime: chinaNow.format('YYYY-MM-DD HH:mm:ss')  // 添加中国时区时间戳
      }
    })

  } catch (error) {
    console.error(`❌ 策略执行失败:`, error.message)
    res.json({ success: false, message: `策略执行失败: ${error.message}` })
  }
})

// 真实设备专用接口
router.post('/real-device/control', async (req, res) => {
  const { deviceName, action = 'on', operator = 'admin' } = req.body
  if (!deviceName) return res.status(400).json({ success:false, message: 'deviceName 不能为空' })

  try {
    // 导入真实设备MQTT服务
    const realDeviceMqttService = (await import('../services/realDeviceMqttService.js')).default

    const controlData = {
      action,
      operator
    }

    const result = await realDeviceMqttService.sendControlCommand(deviceName, controlData)
    console.log(`📤 真实设备控制命令发送结果:`, result)

    // 记录日志 - 先确保设备存在
    const now = getChinaTime().valueOf()
    const logId = `${deviceName}-${now}`
    const resp = Math.floor(Math.random()*200)+50
    const resultData = JSON.stringify({ action, timestamp: getChinaTimeISO() })

    // 确保设备记录存在
    db.run(
      `INSERT OR IGNORE INTO lantern_controllers(id, name, cloud_status, local_status, device_type, updatedAt)
       VALUES(?, ?, 'online', 'online', 'real_device', CURRENT_TIMESTAMP)`,
      [deviceName, `真实设备_${deviceName}`],
      (err) => {
        if (err) {
          console.error('插入真实设备记录失败:', err?.message)
        }

        // 插入日志记录
        db.run(`INSERT INTO controller_logs(id, controller_id, at, action, operator, response_ms, result) VALUES(?,?,?,?,?,?,?)`,
          [logId, deviceName, getChinaTimeISO(), action, operator, resp, resultData],
          (logErr) => {
            if (logErr) {
              console.error('插入控制日志失败:', logErr?.message)
            }
          })
      }
    )

    res.json({ success:true, message: `真实设备控制指令已发送到 ${deviceName}` })
  } catch (error) {
    console.error(`❌ 发送真实设备控制命令失败:`, error.message)
    res.json({ success:false, message: `控制指令发送失败: ${error.message}` })
  }
})

// 真实设备绑定接口：街道(location)、编号(controller_no)、运维人员(operator_user_id)、联系电话(operator_phone)
router.post('/real-device/bind', async (req, res) => {
  const { deviceName, location, controller_no, operator_user_id, operator_phone } = req.body || {}
  if (!deviceName) return res.status(400).json({ success:false, message: 'deviceName 不能为空' })

  const updates = []
  const params = []
  if (location !== undefined) { updates.push('location = ?'); params.push(location) }
  if (controller_no !== undefined) { updates.push('controller_no = ?'); params.push(controller_no) }
  if (operator_user_id !== undefined) { updates.push('operator_user_id = ?'); params.push(operator_user_id) }
  if (operator_phone !== undefined) { updates.push('operator_phone = ?'); params.push(operator_phone) }
  updates.push("updatedAt = CURRENT_TIMESTAMP")
  params.push(deviceName)

  const sql = `UPDATE lantern_controllers SET ${updates.join(', ')} WHERE id = ?`
  db.run(sql, params, function(err){
    if (err) return res.status(500).json({ success:false, message: err.message })
    res.json({ success:true, updated: this.changes })
  })
})

// OTA升级接口
router.post('/real-device/ota', async (req, res) => {
  const { deviceName, version = 'update', operator = 'admin' } = req.body
  if (!deviceName) return res.status(400).json({ success:false, message: 'deviceName 不能为空' })

  try {
    // 导入真实设备MQTT服务
    const realDeviceMqttService = (await import('../services/realDeviceMqttService.js')).default

    const result = await realDeviceMqttService.sendOTACommand(deviceName, version)
    console.log(`📤 真实设备OTA命令发送结果:`, result)

    res.json({ success:true, message: `OTA升级指令已发送到 ${deviceName}` })
  } catch (error) {
    console.error(`❌ 发送真实设备OTA命令失败:`, error.message)
    res.json({ success:false, message: `OTA升级指令发送失败: ${error.message}` })
  }
})

// 查询真实设备状态
router.post('/real-device/query', async (req, res) => {
  const { deviceName, operator = 'admin' } = req.body
  if (!deviceName) return res.status(400).json({ success:false, message: 'deviceName 不能为空' })

  try {
    // 导入真实设备MQTT服务
    const realDeviceMqttService = (await import('../services/realDeviceMqttService.js')).default

    const result = await realDeviceMqttService.queryDeviceStatus(deviceName)
    console.log(`📤 真实设备状态查询结果:`, result)

    res.json({ success:true, message: `状态查询指令已发送到 ${deviceName}` })
  } catch (error) {
    console.error(`❌ 查询真实设备状态失败:`, error.message)
    res.json({ success:false, message: `状态查询失败: ${error.message}` })
  }
})

// 获取设备类型统计
router.get('/device-types', (req, res) => {
  db.all(`SELECT device_type, COUNT(*) as count FROM lantern_controllers GROUP BY device_type`, [], (err, rows) => {
    if (err) return res.status(500).json({ success:false, message: err.message })

    const stats = {
      total: 0,
      byType: {}
    }

    rows.forEach(row => {
      stats.byType[row.device_type] = row.count
      stats.total += row.count
    })

    res.json({ success:true, data: stats })
  })
})

// 道路分组定时策略相关接口

// 获取道路分组定时策略
router.get('/road-schedules', (req, res) => {
  db.all(`
    SELECT
      rs.*,
      COUNT(rst.road_id) as target_road_count,
      GROUP_CONCAT(r.name) as target_road_names
    FROM road_schedules rs
    LEFT JOIN road_schedule_targets rst ON rs.id = rst.schedule_id
    LEFT JOIN roads r ON rst.road_id = r.id
    WHERE rs.status != 'disabled'
    GROUP BY rs.id
    ORDER BY rs.created_at DESC
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ success: false, message: err.message })
    res.json({ success: true, data: rows || [] })
  })
})

// 创建道路分组定时策略
router.post('/road-schedules', async (req, res) => {
  const {
    name,
    description,
    scheduleType = 'daily',
    startTime,
    endTime,
    brightness = 80,
    color = '#FFD700',
    status = 'active',
    startDate,
    endDate,
    daysOfWeek,
    targetRoads = []
  } = req.body

  if (!name || !startTime || !endTime) {
    return res.status(400).json({ success: false, message: 'name, startTime, endTime 必填' })
  }

  try {
    const id = `road_schedule_${Date.now()}`
    const daysOfWeekJson = daysOfWeek && daysOfWeek.length > 0 ? JSON.stringify(daysOfWeek) : null

    // 插入策略
    await new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO road_schedules(
          id, name, description, schedule_type, start_time, end_time,
          brightness, color, status, start_date, end_date, days_of_week,
          created_by, created_at, updated_at
        ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `
      const params = [
        id, name, description || '', scheduleType, startTime, endTime,
        brightness, color, status, startDate || null, endDate || null, daysOfWeekJson,
        'admin', getChinaTimeISO(), getChinaTimeISO()
      ]

      db.run(sql, params, function(err) {
        if (err) reject(err)
        else resolve(this)
      })
    })

    // 插入目标道路关联
    if (targetRoads.length > 0) {
      for (const roadId of targetRoads) {
        await new Promise((resolve, reject) => {
          const sql = `
            INSERT INTO road_schedule_targets(id, schedule_id, road_id, created_at)
            VALUES(?,?,?,?)
          `
          const params = [`target_${Date.now()}_${roadId}`, id, roadId, getChinaTimeISO()]
          db.run(sql, params, function(err) {
            if (err) reject(err)
            else resolve(this)
          })
        })
      }
    }

    res.json({ success: true, data: { id } })

    // 重新加载定时任务
    try {
      const roadScheduleService = (await import('../services/roadScheduleService.js')).default
      await roadScheduleService.reloadSchedule(id)
    } catch (e) {
      console.error('重新加载定时任务失败:', e?.message)
    }

  } catch (error) {
    console.error('创建道路定时策略失败:', error)
    res.status(500).json({ success: false, message: '创建失败' })
  }
})

// 更新道路分组定时策略
router.put('/road-schedules/:id', async (req, res) => {
  const {
    name,
    description,
    scheduleType,
    startTime,
    endTime,
    brightness,
    color,
    status,
    startDate,
    endDate,
    daysOfWeek,
    targetRoads
  } = req.body

  const updates = []
  const params = []

  if (name !== undefined) { updates.push('name = ?'); params.push(name) }
  if (description !== undefined) { updates.push('description = ?'); params.push(description) }
  if (scheduleType !== undefined) { updates.push('schedule_type = ?'); params.push(scheduleType) }
  if (startTime !== undefined) { updates.push('start_time = ?'); params.push(startTime) }
  if (endTime !== undefined) { updates.push('end_time = ?'); params.push(endTime) }
  if (brightness !== undefined) { updates.push('brightness = ?'); params.push(brightness) }
  if (color !== undefined) { updates.push('color = ?'); params.push(color) }
  if (status !== undefined) { updates.push('status = ?'); params.push(status) }
  if (startDate !== undefined) { updates.push('start_date = ?'); params.push(startDate) }
  if (endDate !== undefined) { updates.push('end_date = ?'); params.push(endDate) }
  if (daysOfWeek !== undefined) {
    updates.push('days_of_week = ?')
    params.push(daysOfWeek && daysOfWeek.length > 0 ? JSON.stringify(daysOfWeek) : null)
  }

  if (updates.length === 0) {
    return res.status(400).json({ success: false, message: '没有要更新的字段' })
  }

  updates.push('updated_at = ?')
  params.push(getChinaTimeISO())
  params.push(req.params.id)

  try {
    // 更新策略基本信息
    await new Promise((resolve, reject) => {
      const sql = `UPDATE road_schedules SET ${updates.join(', ')} WHERE id = ?`
      db.run(sql, params, function(err) {
        if (err) reject(err)
        else resolve(this)
      })
    })

    // 更新目标道路关联
    if (targetRoads !== undefined) {
      // 先删除旧的关联
      await new Promise((resolve, reject) => {
        db.run('DELETE FROM road_schedule_targets WHERE schedule_id = ?', [req.params.id], function(err) {
          if (err) reject(err)
          else resolve(this)
        })
      })

      // 添加新的关联
      if (targetRoads.length > 0) {
        for (const roadId of targetRoads) {
          await new Promise((resolve, reject) => {
            const sql = `
              INSERT INTO road_schedule_targets(id, schedule_id, road_id, created_at)
              VALUES(?,?,?,?)
            `
            const params = [`target_${Date.now()}_${roadId}`, req.params.id, roadId, getChinaTimeISO()]
            db.run(sql, params, function(err) {
              if (err) reject(err)
              else resolve(this)
            })
          })
        }
      }
    }

    res.json({ success: true, message: '更新成功' })

    // 重新加载定时任务
    try {
      const roadScheduleService = (await import('../services/roadScheduleService.js')).default
      await roadScheduleService.reloadSchedule(req.params.id)
    } catch (e) {
      console.error('重新加载定时任务失败:', e?.message)
    }

  } catch (error) {
    console.error('更新道路定时策略失败:', error)
    res.status(500).json({ success: false, message: '更新失败' })
  }
})

// 删除道路分组定时策略
router.delete('/road-schedules/:id', async (req, res) => {
  try {
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM road_schedules WHERE id = ?', [req.params.id], function(err) {
        if (err) reject(err)
        else resolve(this)
      })
    })

    res.json({ success: true, message: '删除成功' })
  } catch (error) {
    console.error('删除道路定时策略失败:', error)
    res.status(500).json({ success: false, message: '删除失败' })
  }
})

// 执行道路分组定时策略
router.post('/road-schedules/:id/execute', async (req, res) => {
  const { targetRoads = [], operator = 'admin' } = req.body
  if (!Array.isArray(targetRoads) || targetRoads.length === 0) {
    return res.status(400).json({ success: false, message: 'targetRoads 必须是非空数组' })
  }

  try {
    // 获取策略信息
    const schedule = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM road_schedules WHERE id = ? AND status = ?', [req.params.id, 'active'], (err, row) => {
        if (err) reject(err)
        else resolve(row)
      })
    })

    if (!schedule) {
      return res.status(404).json({ success: false, message: '策略不存在或未启用' })
    }

    // 获取目标道路的所有控制器
    const placeholders = targetRoads.map(() => '?').join(',')
    const controllers = await new Promise((resolve, reject) => {
      const sql = `
        SELECT DISTINCT c.id, c.name, c.device_type, c.road_id, r.name as road_name
        FROM lantern_controllers c
        LEFT JOIN roads r ON c.road_id = r.id
        WHERE c.road_id IN (${placeholders})
      `
      db.all(sql, targetRoads, (err, rows) => {
        if (err) reject(err)
        else resolve(rows || [])
      })
    })

    if (controllers.length === 0) {
      return res.json({ success: false, message: '选定道路下没有找到控制器' })
    }

    // 判断当前时间是否在策略执行时间范围内
    const chinaNow = getChinaTime()
    const currentHour = chinaNow.hour()
    const currentMinute = chinaNow.minute()
    const currentTime = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`

    const [startHour, startMinute] = schedule.start_time.split(':').map(Number)
    const [endHour, endMinute] = schedule.end_time.split(':').map(Number)

    const currentMinutes = currentHour * 60 + currentMinute
    const startMinutes = startHour * 60 + startMinute
    const endMinutes = endHour * 60 + endMinute

    // 检查是否在时间范围内（支持跨天）
    let shouldTurnOn = false
    if (startMinutes <= endMinutes) {
      shouldTurnOn = currentMinutes >= startMinutes && currentMinutes <= endMinutes
    } else {
      // 跨天情况，比如 18:00 - 06:00
      shouldTurnOn = currentMinutes >= startMinutes || currentMinutes <= endMinutes
    }

    const action = shouldTurnOn ? 'on' : 'off'
    const controlData = {
      action,
      brightness: shouldTurnOn ? (schedule.brightness || 80) : 0,
      color: shouldTurnOn ? (schedule.color || '#FFD700') : '#000000',
      operator
    }

    // 发送控制命令
    const deviceIds = controllers.map(c => c.id)
    const results = []

    for (const controller of controllers) {
      const deviceType = controller.device_type || 'simulator'

      try {
        if (deviceType === 'real_device') {
          const realDeviceMqttService = (await import('../services/realDeviceMqttService.js')).default
          const result = await realDeviceMqttService.sendControlCommand(controller.id, controlData)
          results.push(result)
        } else {
          const mqttService = (await import('../services/mqttService.js')).default
          const result = await mqttService.sendControlCommand(controller.id, controlData)
          results.push(result)
        }
      } catch (error) {
        console.error(`控制器 ${controller.id} 控制失败:`, error.message)
        results.push({ success: false, error: error.message })
      }
    }

    const successCount = results.filter(r => r && r.success).length
    console.log(`📤 道路定时策略执行结果: ${successCount}/${deviceIds.length}`)

    // 记录执行日志
    try {
      const logId = `road_schedule_${req.params.id}_${Date.now()}`
      const executionDetails = JSON.stringify({
        schedule: {
          id: schedule.id,
          name: schedule.name,
          timeRange: `${schedule.start_time} - ${schedule.end_time}`
        },
        targetRoads,
        controllers: controllers.map(c => ({ id: c.id, name: c.name, road: c.road_name })),
        controlData,
        results: { successCount, totalCount: deviceIds.length }
      })

      await new Promise((resolve, reject) => {
        const sql = `
          INSERT INTO road_schedule_execution_logs(
            id, schedule_id, execution_type, executed_at, total_roads,
            total_controllers, success_count, failed_count, execution_details, operator
          ) VALUES(?,?,?,?,?,?,?,?,?,?)
        `
        const params = [
          logId, req.params.id, 'manual', getChinaTimeISO(), targetRoads.length,
          deviceIds.length, successCount, deviceIds.length - successCount, executionDetails, operator
        ]

        db.run(sql, params, function(err) {
          if (err) reject(err)
          else resolve(this)
        })
      })
    } catch (logError) {
      console.error('记录道路策略执行日志失败:', logError?.message)
    }

    // 更新数据库状态
    try {
      const power = action === 'on' ? 'on' : 'off'
      const placeholders = deviceIds.map(() => '?').join(',')
      await new Promise((resolve, reject) => {
        const sql = `UPDATE lantern_controllers SET power_status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`
        db.run(sql, [power, ...deviceIds], function(err) {
          if (err) reject(err)
          else resolve(this)
        })
      })
    } catch (e) {
      console.error('批量更新power_status异常:', e?.message)
    }

    res.json({
      success: true,
      message: `策略执行成功，${action === 'on' ? '开启' : '关闭'}了 ${successCount}/${deviceIds.length} 个控制器`,
      data: {
        scheduleId: req.params.id,
        action,
        targetRoads,
        totalDevices: deviceIds.length,
        successCount,
        currentTime,
        chinaTime: chinaNow.format('YYYY-MM-DD HH:mm:ss')
      }
    })

  } catch (error) {
    console.error(`❌ 道路定时策略执行失败:`, error.message)
    res.json({ success: false, message: `策略执行失败: ${error.message}` })
  }
})

// 获取全局定时设置
router.get('/global-timer-settings', (req, res) => {
  db.get('SELECT * FROM global_timer_settings WHERE id = ?', ['global_timer_config'], (err, row) => {
    if (err) return res.status(500).json({ success: false, message: err.message })
    res.json({ success: true, data: row })
  })
})

// 更新全局定时设置
router.put('/global-timer-settings', async (req, res) => {
  const {
    globalOnTime,
    globalOffTime,
    globalTimerEnabled,
    globalBrightness = 80,
    globalColor = '#FFD700',
    skipRoads = []
  } = req.body

  const updates = []
  const params = []

  if (globalOnTime !== undefined) { updates.push('global_on_time = ?'); params.push(globalOnTime) }
  if (globalOffTime !== undefined) { updates.push('global_off_time = ?'); params.push(globalOffTime) }
  if (globalTimerEnabled !== undefined) { updates.push('global_timer_enabled = ?'); params.push(globalTimerEnabled ? 1 : 0) }
  if (globalBrightness !== undefined) { updates.push('global_brightness = ?'); params.push(globalBrightness) }
  if (globalColor !== undefined) { updates.push('global_color = ?'); params.push(globalColor) }
  if (skipRoads !== undefined) {
    updates.push('skip_roads = ?')
    params.push(skipRoads.length > 0 ? JSON.stringify(skipRoads) : null)
  }

  if (updates.length === 0) {
    return res.status(400).json({ success: false, message: '没有要更新的字段' })
  }

  updates.push('updated_at = ?')
  updates.push('updated_by = ?')
  params.push(getChinaTimeISO(), 'admin')

  try {
    const sql = `UPDATE global_timer_settings SET ${updates.join(', ')} WHERE id = ?`
    params.push('global_timer_config')

    await new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) reject(err)
        else resolve(this)
      })
    })

    res.json({ success: true, message: '全局定时设置更新成功' })
  } catch (error) {
    console.error('更新全局定时设置失败:', error)
    res.status(500).json({ success: false, message: '更新失败' })
  }
})

// 全局控制接口
router.post('/global-control', async (req, res) => {
  const {
    action = 'on',
    brightness = 80,
    color = '#FFD700',
    skipRoads = [],
    operator = 'admin'
  } = req.body

  try {
    // 获取所有控制器，排除跳过的道路
    let sql = `
      SELECT c.id, c.name, c.device_type, c.road_id, r.name as road_name
      FROM lantern_controllers c
      LEFT JOIN roads r ON c.road_id = r.id
    `
    const params = []

    if (skipRoads.length > 0) {
      const placeholders = skipRoads.map(() => '?').join(',')
      sql += ` WHERE c.road_id NOT IN (${placeholders})`
      params.push(...skipRoads)
    }

    const controllers = await new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err)
        else resolve(rows || [])
      })
    })

    if (controllers.length === 0) {
      return res.json({ success: true, message: '没有找到需要控制的控制器' })
    }

    const controlData = {
      action,
      brightness: action === 'on' ? brightness : 0,
      color: action === 'on' ? color : '#000000',
      operator
    }

    // 发送控制命令
    const deviceIds = controllers.map(c => c.id)
    const results = []

    for (const controller of controllers) {
      const deviceType = controller.device_type || 'simulator'

      try {
        if (deviceType === 'real_device') {
          const realDeviceMqttService = (await import('../services/realDeviceMqttService.js')).default
          const result = await realDeviceMqttService.sendControlCommand(controller.id, controlData)
          results.push(result)
        } else {
          const mqttService = (await import('../services/mqttService.js')).default
          const result = await mqttService.sendControlCommand(controller.id, controlData)
          results.push(result)
        }
      } catch (error) {
        console.error(`控制器 ${controller.id} 控制失败:`, error.message)
        results.push({ success: false, error: error.message })
      }
    }

    const successCount = results.filter(r => r && r.success).length
    console.log(`📤 全局控制命令发送结果: ${successCount}/${deviceIds.length}`)

    // 更新数据库状态
    try {
      const power = action === 'on' ? 'on' : 'off'
      const placeholders = deviceIds.map(() => '?').join(',')
      await new Promise((resolve, reject) => {
        const sql = `UPDATE lantern_controllers SET power_status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`
        db.run(sql, [power, ...deviceIds], function(err) {
          if (err) reject(err)
          else resolve(this)
        })
      })
    } catch (e) {
      console.error('批量更新power_status异常:', e?.message)
    }

    res.json({
      success: true,
      message: `全局${action === 'on' ? '开启' : '关闭'}成功，控制了 ${successCount}/${deviceIds.length} 个控制器`,
      data: {
        action,
        totalDevices: deviceIds.length,
        successCount,
        skippedRoads: skipRoads
      }
    })

  } catch (error) {
    console.error(`❌ 全局控制失败:`, error.message)
    res.json({ success: false, message: `全局控制失败: ${error.message}` })
  }
})

export default router