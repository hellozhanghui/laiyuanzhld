import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import cron from 'node-cron'
import { db } from '../database/init.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

class DatabaseService {
  constructor() {
    this.dbPath = path.join(__dirname, '..', 'data', 'laiyuanzhld.db')
    this.backupDir = path.join(__dirname, '..', 'data', 'backups')
    this.maxBackups = 10 // 保留最近10个备份
    this.isRunning = false
  }

  // 初始化服务
  async init() {
    try {
      // 确保备份目录存在
      if (!fs.existsSync(this.backupDir)) {
        fs.mkdirSync(this.backupDir, { recursive: true })
      }

      // 启动定时备份任务
      this.startScheduledBackup()

      // 启动数据库健康检查
      this.startHealthCheck()

      console.log('数据库服务初始化完成')
    } catch (error) {
      console.error('数据库服务初始化失败:', error)
      throw error
    }
  }

  // 创建数据库备份
  async createBackup(description = '') {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const backupFileName = `laiyuanzhld_${timestamp}.db`
      const backupPath = path.join(this.backupDir, backupFileName)

      // 复制数据库文件
      fs.copyFileSync(this.dbPath, backupPath)

      // 记录备份信息
      const backupInfo = {
        fileName: backupFileName,
        path: backupPath,
        size: fs.statSync(backupPath).size,
        timestamp: new Date().toISOString(),
        description
      }

      // 保存备份元数据
      const metadataPath = path.join(this.backupDir, 'backup_metadata.json')
      let metadata = []

      if (fs.existsSync(metadataPath)) {
        metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
      }

      metadata.unshift(backupInfo)

      // 限制备份数量
      if (metadata.length > this.maxBackups) {
        const oldBackups = metadata.slice(this.maxBackups)
        for (const oldBackup of oldBackups) {
          const oldBackupPath = path.join(this.backupDir, oldBackup.fileName)
          if (fs.existsSync(oldBackupPath)) {
            fs.unlinkSync(oldBackupPath)
          }
        }
        metadata = metadata.slice(0, this.maxBackups)
      }

      fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2))

      console.log(`数据库备份创建成功: ${backupFileName}`)
      return backupInfo
    } catch (error) {
      console.error('创建数据库备份失败:', error)
      throw error
    }
  }

  // 恢复数据库
  async restoreDatabase(backupFileName) {
    try {
      const backupPath = path.join(this.backupDir, backupFileName)

      if (!fs.existsSync(backupPath)) {
        throw new Error('备份文件不存在')
      }

      // 创建当前数据库的紧急备份
      const emergencyBackup = await this.createBackup('恢复前的紧急备份')

      // 恢复数据库
      fs.copyFileSync(backupPath, this.dbPath)

      console.log(`数据库恢复成功: ${backupFileName}`)
      return {
        restored: backupFileName,
        emergencyBackup: emergencyBackup.fileName
      }
    } catch (error) {
      console.error('恢复数据库失败:', error)
      throw error
    }
  }

  // 获取备份列表
  getBackupList() {
    try {
      const metadataPath = path.join(this.backupDir, 'backup_metadata.json')

      if (!fs.existsSync(metadataPath)) {
        return []
      }

      const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'))

      // 验证备份文件是否仍然存在
      return metadata.filter(backup => {
        const backupPath = path.join(this.backupDir, backup.fileName)
        return fs.existsSync(backupPath)
      })
    } catch (error) {
      console.error('获取备份列表失败:', error)
      return []
    }
  }

  // 删除备份
  deleteBackup(backupFileName) {
    try {
      const backupPath = path.join(this.backupDir, backupFileName)

      if (fs.existsSync(backupPath)) {
        fs.unlinkSync(backupPath)
      }

      // 更新元数据
      const metadataPath = path.join(this.backupDir, 'backup_metadata.json')
      if (fs.existsSync(metadataPath)) {
        let metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'))
        metadata = metadata.filter(backup => backup.fileName !== backupFileName)
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2))
      }

      console.log(`备份删除成功: ${backupFileName}`)
    } catch (error) {
      console.error('删除备份失败:', error)
      throw error
    }
  }

  // 启动定时备份
  startScheduledBackup() {
    // 每天凌晨2点自动备份
    cron.schedule('0 2 * * *', async () => {
      try {
        console.log('开始定时数据库备份...')
        await this.createBackup('定时自动备份')
        console.log('定时数据库备份完成')
      } catch (error) {
        console.error('定时数据库备份失败:', error)
      }
    })

    // 每周日凌晨3点创建周备份
    cron.schedule('0 3 * * 0', async () => {
      try {
        console.log('开始周数据库备份...')
        await this.createBackup('周备份')
        console.log('周数据库备份完成')
      } catch (error) {
        console.error('周数据库备份失败:', error)
      }
    })

    console.log('定时备份任务已启动')
  }

  // 启动数据库健康检查
  startHealthCheck() {
    // 每5分钟检查一次数据库状态
    cron.schedule('*/5 * * * *', async () => {
      try {
        await this.checkDatabaseHealth()
      } catch (error) {
        console.error('数据库健康检查失败:', error)
      }
    })

    console.log('数据库健康检查已启动')
  }

  // 检查数据库健康状态
  async checkDatabaseHealth() {
    try {
      // 检查数据库文件是否存在
      if (!fs.existsSync(this.dbPath)) {
        throw new Error('数据库文件不存在')
      }

      // 检查数据库连接
      await new Promise((resolve, reject) => {
        db.get('SELECT 1', (err) => {
          if (err) reject(err)
          else resolve()
        })
      })

      // 检查数据库完整性
      const integrityCheck = await new Promise((resolve, reject) => {
        db.get('PRAGMA integrity_check', (err, row) => {
          if (err) reject(err)
          else resolve(row)
        })
      })

      if (integrityCheck.result !== 'ok') {
        console.warn('数据库完整性检查发现问题:', integrityCheck.result)
      }

      // 检查数据库大小
      const stats = fs.statSync(this.dbPath)
      const sizeMB = stats.size / 1024 / 1024

      if (sizeMB > 1000) { // 超过1GB警告
        console.warn(`数据库文件过大: ${sizeMB.toFixed(2)}MB`)
      }

      // 检查可用空间
      const freeSpace = await this.getFreeDiskSpace()
      if (freeSpace < 100) { // 少于100MB警告
        console.warn(`磁盘可用空间不足: ${freeSpace}MB`)
      }

    } catch (error) {
      console.error('数据库健康检查失败:', error)
      // 可以在这里添加告警逻辑
    }
  }

  // 获取磁盘可用空间
  async getFreeDiskSpace() {
    try {
      const stats = fs.statSync(this.dbPath)
      // 这里简化处理，实际应该使用系统命令获取真实可用空间
      return 1000 // 假设有1GB可用空间
    } catch (error) {
      return 0
    }
  }

  // 优化数据库
  async optimizeDatabase() {
    try {
      console.log('开始优化数据库...')

      // 执行VACUUM命令
      await new Promise((resolve, reject) => {
        db.run('VACUUM', (err) => {
          if (err) reject(err)
          else resolve()
        })
      })

      // 分析数据库
      await new Promise((resolve, reject) => {
        db.run('ANALYZE', (err) => {
          if (err) reject(err)
          else resolve()
        })
      })

      console.log('数据库优化完成')
    } catch (error) {
      console.error('数据库优化失败:', error)
      throw error
    }
  }

  // 获取数据库统计信息
  async getDatabaseStats() {
    try {
      const stats = fs.statSync(this.dbPath)

      // 获取表数量
      const tables = await new Promise((resolve, reject) => {
        db.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'", (err, rows) => {
          if (err) reject(err)
          else resolve(rows)
        })
      })

      // 获取总记录数
      let totalRecords = 0
      for (const table of tables) {
        const count = await new Promise((resolve, reject) => {
          db.get(`SELECT COUNT(*) as count FROM ${table.name}`, (err, row) => {
            if (err) reject(err)
            else resolve(row.count)
          })
        })
        totalRecords += count
      }

      return {
        fileSize: stats.size,
        fileSizeMB: (stats.size / 1024 / 1024).toFixed(2),
        tableCount: tables.length,
        totalRecords,
        lastModified: stats.mtime,
        createdAt: stats.birthtime
      }
    } catch (error) {
      console.error('获取数据库统计信息失败:', error)
      throw error
    }
  }

  // 停止服务
  stop() {
    this.isRunning = false
    console.log('数据库服务已停止')
  }
}

export default new DatabaseService()


