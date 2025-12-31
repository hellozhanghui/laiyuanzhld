import axios from 'axios'
import { db } from '../database/init.js'
import { v4 as uuidv4 } from 'uuid'

class ThirdPartyService {
  constructor() {
    this.config = null
    this.isInitialized = false
  }

  // 获取API配置
  async getConfig() {
    try {
      const config = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM third_party_config LIMIT 1', (err, row) => {
          if (err) reject(err)
          else resolve(row)
        })
      })

      this.config = config
      return {
        success: true,
        data: config || {
          name: '',
          base_url: '',
          api_key: '',
          secret_key: '',
          auth_type: 'api_key',
          enabled: false,
          sync_interval: 3600000,
          last_sync_time: null
        }
      }
    } catch (error) {
      console.error('获取第三方API配置错误:', error)
      return {
        success: false,
        message: '获取配置失败',
        error: error.message
      }
    }
  }

  // 更新API配置
  async updateConfig(configData) {
    try {
      const config = await this.getConfig()

      if (config.success && config.data.id) {
        // 更新现有配置
        await new Promise((resolve, reject) => {
          db.run(
            `UPDATE third_party_config SET
              name = ?, base_url = ?, api_key = ?, secret_key = ?,
              auth_type = ?, enabled = ?, sync_interval = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [
              configData.name,
              configData.base_url,
              configData.api_key,
              configData.secret_key,
              configData.auth_type || 'api_key',
              configData.enabled ? 1 : 0,
              configData.sync_interval || 3600000,
              config.data.id
            ],
            function(err) {
              if (err) reject(err)
              else resolve(this)
            }
          )
        })
      } else {
        // 创建新配置
        const id = uuidv4()
        await new Promise((resolve, reject) => {
          db.run(
            `INSERT INTO third_party_config (
              id, name, base_url, api_key, secret_key, auth_type,
              enabled, sync_interval, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [
              id,
              configData.name,
              configData.base_url,
              configData.api_key,
              configData.secret_key,
              configData.auth_type || 'api_key',
              configData.enabled ? 1 : 0,
              configData.sync_interval || 3600000
            ],
            function(err) {
              if (err) reject(err)
              else resolve(this)
            }
          )
        })
      }

      // 重新加载配置
      await this.getConfig()

      return {
        success: true,
        message: '配置保存成功'
      }
    } catch (error) {
      console.error('更新第三方API配置错误:', error)
      return {
        success: false,
        message: '保存配置失败',
        error: error.message
      }
    }
  }

  // 测试连接
  async testConnection() {
    try {
      if (!this.config || !this.config.base_url) {
        return {
          success: false,
          message: '请先配置第三方API地址'
        }
      }

      const response = await axios.get(`${this.config.base_url}/api/health`, {
        headers: this.getAuthHeaders(),
        timeout: 10000
      })

      return {
        success: true,
        message: '连接测试成功',
        data: response.data
      }
    } catch (error) {
      console.error('测试连接错误:', error)
      return {
        success: false,
        message: '连接测试失败',
        error: error.message
      }
    }
  }

  // 获取认证头
  getAuthHeaders() {
    if (!this.config) return {}

    const headers = {
      'Content-Type': 'application/json'
    }

    if (this.config.auth_type === 'bearer_token' && this.config.api_key) {
      headers['Authorization'] = `Bearer ${this.config.api_key}`
    } else if (this.config.auth_type === 'api_key' && this.config.api_key) {
      headers['X-API-Key'] = this.config.api_key
    }

    return headers
  }

  // 调用第三方API
  async callApi(endpoint, method = 'GET', data = null) {
    try {
      if (!this.config || !this.config.enabled) {
        throw new Error('第三方API未启用或未配置')
      }

      const url = `${this.config.base_url}${endpoint}`
      const headers = this.getAuthHeaders()

      const response = await axios({
        method,
        url,
        headers,
        data,
        timeout: 30000
      })

      return {
        success: true,
        data: response.data
      }
    } catch (error) {
      console.error(`调用第三方API错误 [${method} ${endpoint}]:`, error)
      return {
        success: false,
        message: error.message,
        error: error.response?.data || error.message
      }
    }
  }

  // 创建同步日志
  async createSyncLog(syncType, action) {
    try {
      const id = uuidv4()
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO sync_logs (
            id, sync_type, action, status, created_at
          ) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
          [id, syncType, action, 'running'],
          function(err) {
            if (err) reject(err)
            else resolve(this.lastID)
          }
        )
      })
      return id
    } catch (error) {
      console.error('创建同步日志错误:', error)
      throw error
    }
  }

  // 更新同步日志
  async updateSyncLog(logId, status, data) {
    try {
      const updateData = {
        status,
        total_count: data.totalCount || 0,
        success_count: data.successCount || 0,
        failed_count: data.failedCount || 0,
        duration: data.duration || 0,
        error_details: data.errorDetails ? JSON.stringify(data.errorDetails) : null
      }

      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE sync_logs SET
            status = ?, total_count = ?, success_count = ?, failed_count = ?,
            duration = ?, error_details = ?, created_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [
            updateData.status,
            updateData.total_count,
            updateData.success_count,
            updateData.failed_count,
            updateData.duration,
            updateData.error_details,
            logId
          ],
          function(err) {
            if (err) reject(err)
            else resolve(this)
          }
        )
      })
    } catch (error) {
      console.error('更新同步日志错误:', error)
      throw error
    }
  }

  // 导入设备数据
  async importDevices(options = {}) {
    const logId = await this.createSyncLog('devices', 'import')
    const startTime = Date.now()

    try {
      const { page = 1, size = 100 } = options
      const result = await this.callApi(`/api/devices?page=${page}&size=${size}`)

      if (!result.success) {
        throw new Error(result.message)
      }

      const devices = result.data.data?.list || []
      let successCount = 0
      let failedCount = 0
      const errors = []

      for (const device of devices) {
        try {
          // 检查设备是否已存在
          const existing = await new Promise((resolve, reject) => {
            db.get('SELECT id FROM devices WHERE code = ?', [device.code], (err, row) => {
              if (err) reject(err)
              else resolve(row)
            })
          })

          if (existing) {
            // 更新现有设备
            await new Promise((resolve, reject) => {
              db.run(
                `UPDATE devices SET
                  name = ?, type = ?, status = ?, latitude = ?, longitude = ?,
                  address = ?, orgId = ?, orgName = ?, updatedAt = CURRENT_TIMESTAMP
                 WHERE code = ?`,
                [
                  device.name,
                  device.type || 'street_light',
                  device.status || 'offline',
                  device.latitude,
                  device.longitude,
                  device.address,
                  device.orgId,
                  device.orgName,
                  device.code
                ],
                function(err) {
                  if (err) reject(err)
                  else resolve(this)
                }
              )
            })
          } else {
            // 创建新设备
            const id = uuidv4()
            await new Promise((resolve, reject) => {
              db.run(
                `INSERT INTO devices (
                  id, name, code, type, status, latitude, longitude,
                  address, orgId, orgName, createdAt, updatedAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
                [
                  id,
                  device.name,
                  device.code,
                  device.type || 'street_light',
                  device.status || 'offline',
                  device.latitude,
                  device.longitude,
                  device.address,
                  device.orgId,
                  device.orgName
                ],
                function(err) {
                  if (err) reject(err)
                  else resolve(this)
                }
              )
            })
          }

          successCount++
        } catch (error) {
          console.error(`导入设备 ${device.code} 失败:`, error)
          failedCount++
          errors.push({
            device: device.code,
            error: error.message
          })
        }
      }

      const duration = Date.now() - startTime
      await this.updateSyncLog(logId, 'completed', {
        totalCount: devices.length,
        successCount,
        failedCount,
        duration,
        errorDetails: errors.length > 0 ? errors : null
      })

      return {
        success: true,
        message: `设备数据导入完成，共处理 ${devices.length} 条数据，成功 ${successCount} 条，失败 ${failedCount} 条`,
        data: {
          totalCount: devices.length,
          successCount,
          failedCount
        }
      }
    } catch (error) {
      const duration = Date.now() - startTime
      await this.updateSyncLog(logId, 'failed', {
        totalCount: 0,
        successCount: 0,
        failedCount: 0,
        duration,
        errorDetails: error.message
      })

      return {
        success: false,
        message: `设备数据导入失败: ${error.message}`,
        error: error.message
      }
    }
  }

  // 导入告警数据
  async importAlarms(options = {}) {
    const logId = await this.createSyncLog('alarms', 'import')
    const startTime = Date.now()

    try {
      const { startTime: start, endTime: end } = options
      let endpoint = '/api/alarms?page=1&size=100'
      if (start && end) {
        endpoint += `&startTime=${start}&endTime=${end}`
      }

      const result = await this.callApi(endpoint)

      if (!result.success) {
        throw new Error(result.message)
      }

      const alarms = result.data.data?.list || []
      let successCount = 0
      let failedCount = 0
      const errors = []

      for (const alarm of alarms) {
        try {
          // 检查告警是否已存在
          const existing = await new Promise((resolve, reject) => {
            db.get('SELECT id FROM alarms WHERE id = ?', [alarm.id], (err, row) => {
              if (err) reject(err)
              else resolve(row)
            })
          })

          if (!existing) {
            await new Promise((resolve, reject) => {
              db.run(
                `INSERT INTO alarms (
                  id, title, message, level, category, deviceId,
                  createdAt, updatedAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
                [
                  alarm.id,
                  alarm.title,
                  alarm.message,
                  alarm.level || 'warning',
                  alarm.category || 'unknown',
                  alarm.deviceId,
                  alarm.createdAt
                ],
                function(err) {
                  if (err) reject(err)
                  else resolve(this)
                }
              )
            })
          }

          successCount++
        } catch (error) {
          console.error(`导入告警 ${alarm.id} 失败:`, error)
          failedCount++
          errors.push({
            alarm: alarm.id,
            error: error.message
          })
        }
      }

      const duration = Date.now() - startTime
      await this.updateSyncLog(logId, 'completed', {
        totalCount: alarms.length,
        successCount,
        failedCount,
        duration,
        errorDetails: errors.length > 0 ? errors : null
      })

      return {
        success: true,
        message: `告警数据导入完成，共处理 ${alarms.length} 条数据，成功 ${successCount} 条，失败 ${failedCount} 条`,
        data: {
          totalCount: alarms.length,
          successCount,
          failedCount
        }
      }
    } catch (error) {
      const duration = Date.now() - startTime
      await this.updateSyncLog(logId, 'failed', {
        totalCount: 0,
        successCount: 0,
        failedCount: 0,
        duration,
        errorDetails: error.message
      })

      return {
        success: false,
        message: `告警数据导入失败: ${error.message}`,
        error: error.message
      }
    }
  }

  // 获取同步状态
  async getSyncStatus() {
    try {
      const config = await this.getConfig()

      const lastSync = await new Promise((resolve, reject) => {
        db.get(
          'SELECT * FROM sync_logs ORDER BY created_at DESC LIMIT 1',
          (err, row) => {
            if (err) reject(err)
            else resolve(row)
          }
        )
      })

      return {
        success: true,
        data: {
          config: config.success ? config.data : null,
          lastSync: lastSync || null,
          isConnected: this.config && this.config.enabled
        }
      }
    } catch (error) {
      console.error('获取同步状态错误:', error)
      return {
        success: false,
        message: '获取同步状态失败',
        error: error.message
      }
    }
  }

  // 获取同步日志
  async getSyncLogs(options = {}) {
    try {
      const { page = 1, size = 20, syncType, status } = options
      const offset = (page - 1) * size

      let whereClause = 'WHERE 1=1'
      const params = []

      if (syncType) {
        whereClause += ' AND sync_type = ?'
        params.push(syncType)
      }

      if (status) {
        whereClause += ' AND status = ?'
        params.push(status)
      }

      const logs = await new Promise((resolve, reject) => {
        db.all(
          `SELECT * FROM sync_logs
           ${whereClause}
           ORDER BY created_at DESC
           LIMIT ? OFFSET ?`,
          [...params, size, offset],
          (err, rows) => {
            if (err) reject(err)
            else resolve(rows || [])
          }
        )
      })

      const total = await new Promise((resolve, reject) => {
        db.get(
          `SELECT COUNT(*) as total FROM sync_logs ${whereClause}`,
          params,
          (err, row) => {
            if (err) reject(err)
            else resolve(row.total || 0)
          }
        )
      })

      return {
        success: true,
        data: {
          list: logs,
          total,
          page: parseInt(page),
          size: parseInt(size)
        }
      }
    } catch (error) {
      console.error('获取同步日志错误:', error)
      return {
        success: false,
        message: '获取同步日志失败',
        error: error.message
      }
    }
  }
}

export default new ThirdPartyService()
