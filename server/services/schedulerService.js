import cron from 'node-cron'
import thirdPartyService from './thirdPartyService.js'
import { db } from '../database/init.js'

class SchedulerService {
  constructor() {
    this.jobs = new Map()
    this.isRunning = false
  }

  // 启动定时任务
  async startScheduledSync() {
    try {
      if (this.isRunning) {
        console.log('定时任务已在运行中')
        return { success: true, message: '定时任务已在运行中' }
      }

      // 获取配置
      const configResult = await thirdPartyService.getConfig()
      if (!configResult.success || !configResult.data) {
        console.log('第三方API未配置，跳过定时任务启动')
        return { success: false, message: '第三方API未配置' }
      }

      const config = configResult.data

      if (!config.enabled) {
        console.log('第三方API已禁用，跳过定时任务启动')
        return { success: false, message: '第三方API已禁用' }
      }

      // 计算cron表达式 (毫秒转换为分钟)
      const intervalMinutes = Math.max(1, Math.floor(config.sync_interval / 60000))
      const cronExpression = `*/${intervalMinutes} * * * *`

      console.log(`启动定时同步任务，间隔: ${intervalMinutes} 分钟`)

      // 创建定时任务
      const job = cron.schedule(cronExpression, async () => {
        await this.executeSync()
      }, {
        scheduled: false // 手动控制启动
      })

      this.jobs.set('sync', job)
      job.start()
      this.isRunning = true

      console.log('定时同步任务启动成功')

      return {
        success: true,
        message: `定时同步任务启动成功，间隔 ${intervalMinutes} 分钟`
      }
    } catch (error) {
      console.error('启动定时任务失败:', error)
      return {
        success: false,
        message: '启动定时任务失败',
        error: error.message
      }
    }
  }

  // 停止定时任务
  stopScheduledSync() {
    try {
      const job = this.jobs.get('sync')
      if (job) {
        job.stop()
        job.destroy()
        this.jobs.delete('sync')
      }

      this.isRunning = false
      console.log('定时同步任务已停止')

      return {
        success: true,
        message: '定时同步任务已停止'
      }
    } catch (error) {
      console.error('停止定时任务失败:', error)
      return {
        success: false,
        message: '停止定时任务失败',
        error: error.message
      }
    }
  }

  // 重启定时任务
  async restartScheduledSync() {
    try {
      await this.stopScheduledSync()
      await new Promise(resolve => setTimeout(resolve, 1000)) // 等待1秒
      return await this.startScheduledSync()
    } catch (error) {
      console.error('重启定时任务失败:', error)
      return {
        success: false,
        message: '重启定时任务失败',
        error: error.message
      }
    }
  }

  // 执行同步任务
  async executeSync() {
    try {
      console.log(`[${new Date().toISOString()}] 开始执行定时同步任务`)

      // 检查配置是否仍然有效
      const configResult = await thirdPartyService.getConfig()
      if (!configResult.success || !configResult.data || !configResult.data.enabled) {
        console.log('第三方API配置无效或已禁用，跳过本次同步')
        return
      }

      // 执行设备数据同步
      console.log('开始同步设备数据...')
      const deviceResult = await thirdPartyService.importDevices()
      if (deviceResult.success) {
        console.log(`设备数据同步完成: ${deviceResult.message}`)
      } else {
        console.error(`设备数据同步失败: ${deviceResult.message}`)
      }

      // 执行告警数据同步
      console.log('开始同步告警数据...')
      const alarmResult = await thirdPartyService.importAlarms()
      if (alarmResult.success) {
        console.log(`告警数据同步完成: ${alarmResult.message}`)
      } else {
        console.error(`告警数据同步失败: ${alarmResult.message}`)
      }

      // 更新最后同步时间
      await this.updateLastSyncTime()

      console.log(`[${new Date().toISOString()}] 定时同步任务执行完成`)

    } catch (error) {
      console.error('执行定时同步任务失败:', error)
      // 记录错误到同步日志
      try {
        const logId = await thirdPartyService.createSyncLog('scheduler', 'sync')
        await thirdPartyService.updateSyncLog(logId, 'failed', {
          totalCount: 0,
          successCount: 0,
          failedCount: 0,
          duration: 0,
          errorDetails: error.message
        })
      } catch (logError) {
        console.error('记录同步错误日志失败:', logError)
      }
    }
  }

  // 更新最后同步时间
  async updateLastSyncTime() {
    try {
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE third_party_config SET
            last_sync_time = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
           WHERE enabled = 1`,
          function(err) {
            if (err) reject(err)
            else resolve(this)
          }
        )
      })
    } catch (error) {
      console.error('更新最后同步时间失败:', error)
    }
  }

  // 获取定时任务状态
  getStatus() {
    return {
      isRunning: this.isRunning,
      jobCount: this.jobs.size,
      jobs: Array.from(this.jobs.keys())
    }
  }

  // 立即执行一次同步
  async executeSyncNow() {
    try {
      console.log('手动触发同步任务')
      await this.executeSync()
      return {
        success: true,
        message: '手动同步任务执行完成'
      }
    } catch (error) {
      console.error('手动执行同步失败:', error)
      return {
        success: false,
        message: '手动执行同步失败',
        error: error.message
      }
    }
  }

  // 清理资源
  cleanup() {
    try {
      for (const [name, job] of this.jobs) {
        job.stop()
        job.destroy()
      }
      this.jobs.clear()
      this.isRunning = false
      console.log('定时任务服务已清理')
    } catch (error) {
      console.error('清理定时任务服务失败:', error)
    }
  }
}

export default new SchedulerService()
