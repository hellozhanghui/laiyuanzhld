import cron from 'node-cron'
import { db } from '../database/init.js'
import { getChinaTimeISO, getChinaTime } from '../utils/timezone.js'

class RoadScheduleService {
  constructor() {
    this.scheduledTasks = new Map() // 存储已调度的任务
    this.isInitialized = false
  }

  /**
   * 初始化定时任务服务
   */
  async initialize() {
    if (this.isInitialized) {
      console.log('道路定时策略服务已初始化')
      return
    }

    try {
      console.log('🚀 初始化道路定时策略服务...')

      // 确保数据库表已创建
      await this.ensureTables()

      // 加载所有活跃的策略
      await this.loadActiveSchedules()

      // 启动全局定时器（每分钟检查一次）
      this.startGlobalTimer()

      this.isInitialized = true
      console.log('✅ 道路定时策略服务初始化完成')
    } catch (error) {
      console.error('❌ 道路定时策略服务初始化失败:', error)
    }
  }

  /**
   * 确保数据库表存在
   */
  async ensureTables() {
    const schemaPath = new URL('../database/road-schedule-schema.sql', import.meta.url)
    const schemaSQL = await import('fs').then(fs => fs.readFileSync(schemaPath, 'utf8'))

    const statements = schemaSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'))

    for (const statement of statements) {
      await new Promise((resolve, reject) => {
        db.run(statement, (err) => {
          if (err && !err.message.includes('already exists') && !err.message.includes('duplicate column name')) {
            reject(err)
          } else {
            resolve()
          }
        })
      })
    }
  }

  /**
   * 加载所有活跃的策略
   */
  async loadActiveSchedules() {
    try {
      const schedules = await new Promise((resolve, reject) => {
        db.all(`
          SELECT rs.*, GROUP_CONCAT(rst.road_id) as target_road_ids
          FROM road_schedules rs
          LEFT JOIN road_schedule_targets rst ON rs.id = rst.schedule_id
          WHERE rs.status = 'active'
          GROUP BY rs.id
        `, [], (err, rows) => {
          if (err) reject(err)
          else resolve(rows || [])
        })
      })

      console.log(`📋 加载了 ${schedules.length} 个活跃的道路定时策略`)

      for (const schedule of schedules) {
        this.scheduleTask(schedule)
      }
    } catch (error) {
      console.error('加载活跃策略失败:', error)
    }
  }

  /**
   * 为单个策略调度任务
   */
  scheduleTask(schedule) {
    try {
      // 如果该策略已有调度任务，先取消
      if (this.scheduledTasks.has(schedule.id)) {
        this.scheduledTasks.get(schedule.id).stop()
      }

      const { start_time, end_time, days_of_week, start_date, end_date } = schedule

      // 解析星期设置
      const daysOfWeek = days_of_week ? JSON.parse(days_of_week) : null

      // 生成 cron 表达式
      const cronExpressions = this.generateCronExpressions(start_time, end_time, daysOfWeek)

      console.log(`⏰ 调度策略 ${schedule.name} (${schedule.id}):`)
      console.log(`   执行时间: ${start_time} - ${end_time}`)
      if (daysOfWeek) {
        console.log(`   执行星期: ${daysOfWeek.map(d => ['周一','周二','周三','周四','周五','周六','周日'][d-1]).join(', ')}`)
      }
      if (start_date && end_date) {
        console.log(`   生效日期: ${start_date} - ${end_date}`)
      }

      // 创建定时任务
      const tasks = []

      // 开启任务
      const startCron = cron.schedule(cronExpressions.start, async () => {
        await this.executeSchedule(schedule, 'on')
      }, {
        scheduled: false,
        timezone: 'Asia/Shanghai'
      })

      // 关闭任务
      const endCron = cron.schedule(cronExpressions.end, async () => {
        await this.executeSchedule(schedule, 'off')
      }, {
        scheduled: false,
        timezone: 'Asia/Shanghai'
      })

      tasks.push(startCron, endCron)

      // 检查日期范围是否有效
      const isDateValid = this.checkDateRange(start_date, end_date)

      if (isDateValid) {
        startCron.start()
        endCron.start()
        console.log(`   ✅ 任务已启动`)
      } else {
        console.log(`   ⚠️ 策略暂未到生效日期，任务已暂停`)
      }

      this.scheduledTasks.set(schedule.id, {
        start: startCron,
        end: endCron,
        schedule,
        isActive: isDateValid
      })

    } catch (error) {
      console.error(`调度策略 ${schedule.id} 失败:`, error)
    }
  }

  /**
   * 生成 cron 表达式
   */
  generateCronExpressions(startTime, endTime, daysOfWeek) {
    const [startHour, startMinute] = startTime.split(':').map(Number)
    const [endHour, endMinute] = endTime.split(':').map(Number)

    let dayOfWeek = '*'

    if (daysOfWeek && daysOfWeek.length > 0) {
      // 转换为 cron 格式 (0=周日, 1=周一, ..., 6=周六)
      const cronDays = daysOfWeek.map(day => {
        if (day === 7) return 0 // 周日
        return day
      }).join(',')
      dayOfWeek = cronDays
    }

    return {
      start: `${startMinute} ${startHour} * * ${dayOfWeek}`,
      end: `${endMinute} ${endHour} * * ${dayOfWeek}`
    }
  }

  /**
   * 检查日期范围是否有效
   */
  checkDateRange(startDate, endDate) {
    if (!startDate && !endDate) return true

    const today = getChinaTime().format('YYYY-MM-DD')

    if (startDate && today < startDate) return false
    if (endDate && today > endDate) return false

    return true
  }

  /**
   * 执行策略
   */
  async executeSchedule(schedule, action) {
    try {
      console.log(`🎯 执行道路定时策略: ${schedule.name} - ${action === 'on' ? '开启' : '关闭'}`)

      // 获取目标道路
      const targetRoadIds = await this.getTargetRoads(schedule.id)
      if (targetRoadIds.length === 0) {
        console.log(`   ⚠️ 策略 ${schedule.name} 没有目标道路`)
        return
      }

      // 获取控制器
      const controllers = await this.getControllersByRoads(targetRoadIds)
      if (controllers.length === 0) {
        console.log(`   ⚠️ 目标道路下没有找到控制器`)
        return
      }

      const controlData = {
        action,
        brightness: action === 'on' ? (schedule.brightness || 80) : 0,
        color: action === 'on' ? (schedule.color || '#FFD700') : '#000000',
        operator: 'road_schedule_service'
      }

      // 发送控制命令
      const results = await this.sendControlCommands(controllers, controlData)
      const successCount = results.filter(r => r.success).length

      console.log(`   📤 控制命令发送结果: ${successCount}/${controllers.length} 成功`)

      // 记录执行日志
      await this.logExecution(schedule, action, targetRoadIds, controllers, successCount)

      // 更新控制器状态
      await this.updateControllerStatus(controllers, action)

    } catch (error) {
      console.error(`❌ 执行策略 ${schedule.name} 失败:`, error)
      await this.logExecution(schedule, action, [], [], 0, error.message)
    }
  }

  /**
   * 获取策略的目标道路
   */
  async getTargetRoads(scheduleId) {
    return new Promise((resolve, reject) => {
      db.all('SELECT road_id FROM road_schedule_targets WHERE schedule_id = ?', [scheduleId], (err, rows) => {
        if (err) reject(err)
        else resolve(rows ? rows.map(r => r.road_id) : [])
      })
    })
  }

  /**
   * 根据道路获取控制器
   */
  async getControllersByRoads(roadIds) {
    if (roadIds.length === 0) return []

    const placeholders = roadIds.map(() => '?').join(',')
    return new Promise((resolve, reject) => {
      db.all(`
        SELECT DISTINCT c.id, c.name, c.device_type, c.road_id, r.name as road_name
        FROM lantern_controllers c
        LEFT JOIN roads r ON c.road_id = r.id
        WHERE c.road_id IN (${placeholders})
      `, roadIds, (err, rows) => {
        if (err) reject(err)
        else resolve(rows || [])
      })
    })
  }

  /**
   * 发送控制命令
   */
  async sendControlCommands(controllers, controlData) {
    const results = []

    for (const controller of controllers) {
      try {
        const deviceType = controller.device_type || 'simulator'

        if (deviceType === 'real_device') {
          const { default: realDeviceMqttService } = await import('./realDeviceMqttService.js')
          const result = await realDeviceMqttService.sendControlCommand(controller.id, controlData)
          results.push({ controllerId: controller.id, success: true, result })
        } else {
          const { default: mqttService } = await import('./mqttService.js')
          const result = await mqttService.sendControlCommand(controller.id, controlData)
          results.push({ controllerId: controller.id, success: true, result })
        }
      } catch (error) {
        console.error(`控制器 ${controller.id} 控制失败:`, error.message)
        results.push({ controllerId: controller.id, success: false, error: error.message })
      }
    }

    return results
  }

  /**
   * 记录执行日志
   */
  async logExecution(schedule, action, targetRoads, controllers, successCount, errorMessage = null) {
    try {
      const logId = `road_schedule_${schedule.id}_${Date.now()}`
      const executionDetails = JSON.stringify({
        schedule: {
          id: schedule.id,
          name: schedule.name,
          timeRange: `${schedule.start_time} - ${schedule.end_time}`
        },
        action,
        targetRoads,
        controllers: controllers.map(c => ({ id: c.id, name: c.name, road: c.road_name })),
        results: { successCount, totalCount: controllers.length },
        error: errorMessage
      })

      await new Promise((resolve, reject) => {
        const sql = `
          INSERT INTO road_schedule_execution_logs(
            id, schedule_id, execution_type, executed_at, total_roads,
            total_controllers, success_count, failed_count, execution_details, operator, error_message
          ) VALUES(?,?,?,?,?,?,?,?,?,?,?)
        `
        const params = [
          logId, schedule.id, 'auto', getChinaTimeISO(), targetRoads.length,
          controllers.length, successCount, controllers.length - successCount, executionDetails, 'road_schedule_service', errorMessage
        ]

        db.run(sql, params, function(err) {
          if (err) reject(err)
          else resolve(this)
        })
      })
    } catch (error) {
      console.error('记录执行日志失败:', error)
    }
  }

  /**
   * 更新控制器状态
   */
  async updateControllerStatus(controllers, action) {
    try {
      const power = action === 'on' ? 'on' : 'off'
      const controllerIds = controllers.map(c => c.id)

      if (controllerIds.length === 0) return

      const placeholders = controllerIds.map(() => '?').join(',')
      await new Promise((resolve, reject) => {
        const sql = `UPDATE lantern_controllers SET power_status = ?, updatedAt = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`
        db.run(sql, [power, ...controllerIds], function(err) {
          if (err) reject(err)
          else resolve(this)
        })
      })
    } catch (error) {
      console.error('更新控制器状态失败:', error)
    }
  }

  /**
   * 启动全局定时器（每分钟检查日期范围和任务状态）
   */
  startGlobalTimer() {
    // 每分钟的第30秒检查一次
    cron.schedule('30 * * * * *', async () => {
      await this.checkAndUpdateTasks()
    }, {
      timezone: 'Asia/Shanghai'
    })

    console.log('⏰ 全局定时器已启动，每分钟检查任务状态')
  }

  /**
   * 检查并更新任务状态
   */
  async checkAndUpdateTasks() {
    try {
      const currentDate = getChinaTime().format('YYYY-MM-DD')

      for (const [scheduleId, taskInfo] of this.scheduledTasks) {
        const { schedule, start, end, isActive } = taskInfo
        const shouldBeActive = this.checkDateRange(schedule.start_date, schedule.end_date)

        if (isActive !== shouldBeActive) {
          if (shouldBeActive) {
            start.start()
            end.start()
            console.log(`✅ 策略 ${schedule.name} 已激活`)
          } else {
            start.stop()
            end.stop()
            console.log(`⏸️ 策略 ${schedule.name} 已暂停`)
          }

          taskInfo.isActive = shouldBeActive
        }
      }

      // 检查全局定时设置
      await this.checkGlobalTimer(currentDate)

    } catch (error) {
      console.error('检查任务状态失败:', error)
    }
  }

  /**
   * 检查全局定时设置
   */
  async checkGlobalTimer(currentDate) {
    try {
      const globalSettings = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM global_timer_settings WHERE id = ?', ['global_timer_config'], (err, row) => {
          if (err) reject(err)
          else resolve(row)
        })
      })

      if (!globalSettings || globalSettings.global_timer_enabled !== 1) {
        return
      }

      const currentTime = getChinaTime().format('HH:mm')
      const { global_on_time, global_off_time, global_brightness, global_color, skip_roads } = globalSettings

      if (currentTime === global_on_time) {
        await this.executeGlobalControl('on', global_brightness, global_color, skip_roads)
      } else if (currentTime === global_off_time) {
        await this.executeGlobalControl('off', 0, '#000000', skip_roads)
      }

    } catch (error) {
      console.error('检查全局定时设置失败:', error)
    }
  }

  /**
   * 执行全局控制
   */
  async executeGlobalControl(action, brightness, color, skipRoadsJson) {
    try {
      console.log(`🌍 执行全局${action === 'on' ? '开启' : '关闭'}控制`)

      const skipRoads = skipRoadsJson ? JSON.parse(skipRoadsJson) : []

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
        console.log('   ⚠️ 没有找到需要控制的控制器')
        return
      }

      const controlData = {
        action,
        brightness: action === 'on' ? brightness : 0,
        color: action === 'on' ? color : '#000000',
        operator: 'global_timer_service'
      }

      const results = await this.sendControlCommands(controllers, controlData)
      const successCount = results.filter(r => r.success).length

      console.log(`   📤 全局控制结果: ${successCount}/${controllers.length} 成功`)

      // 更新控制器状态
      await this.updateControllerStatus(controllers, action)

    } catch (error) {
      console.error(`❌ 执行全局控制失败:`, error)
    }
  }

  /**
   * 重新加载策略（当策略有更新时调用）
   */
  async reloadSchedule(scheduleId) {
    try {
      // 停止旧的任务
      if (this.scheduledTasks.has(scheduleId)) {
        const tasks = this.scheduledTasks.get(scheduleId)
        tasks.start.stop()
        tasks.end.stop()
        this.scheduledTasks.delete(scheduleId)
      }

      // 重新加载策略
      const schedule = await new Promise((resolve, reject) => {
        db.get(`
          SELECT rs.*, GROUP_CONCAT(rst.road_id) as target_road_ids
          FROM road_schedules rs
          LEFT JOIN road_schedule_targets rst ON rs.id = rst.schedule_id
          WHERE rs.id = ?
          GROUP BY rs.id
        `, [scheduleId], (err, row) => {
          if (err) reject(err)
          else resolve(row)
        })
      })

      if (schedule && schedule.status === 'active') {
        this.scheduleTask(schedule)
        console.log(`🔄 策略 ${schedule.name} 已重新加载`)
      }

    } catch (error) {
      console.error(`重新加载策略 ${scheduleId} 失败:`, error)
    }
  }

  /**
   * 停止所有定时任务
   */
  shutdown() {
    console.log('🛑 停止道路定时策略服务...')

    for (const [scheduleId, tasks] of this.scheduledTasks) {
      tasks.start.stop()
      tasks.end.stop()
    }

    this.scheduledTasks.clear()
    this.isInitialized = false

    console.log('✅ 道路定时策略服务已停止')
  }

  /**
   * 获取服务状态
   */
  getStatus() {
    const activeTasks = Array.from(this.scheduledTasks.values()).filter(t => t.isActive).length

    return {
      isInitialized: this.isInitialized,
      totalSchedules: this.scheduledTasks.size,
      activeTasks,
      scheduledTasks: Array.from(this.scheduledTasks.entries()).map(([id, info]) => ({
        id,
        name: info.schedule.name,
        isActive: info.isActive,
        timeRange: `${info.schedule.start_time} - ${info.schedule.end_time}`
      }))
    }
  }
}

export default new RoadScheduleService()
