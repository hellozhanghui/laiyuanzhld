import express from 'express'
import { db } from '../database/init.js'
import databaseService from '../services/databaseService.js'
import { v4 as uuidv4 } from 'uuid'

const router = express.Router()

// 获取所有表名
router.get('/tables', async (req, res) => {
  try {
    const tables = await new Promise((resolve, reject) => {
      db.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'", (err, rows) => {
        if (err) reject(err)
        else resolve(rows)
      })
    })

    res.json({
      success: true,
      data: tables.map(table => table.name)
    })
  } catch (error) {
    console.error('获取表列表失败:', error)
    res.status(500).json({
      success: false,
      message: '获取表列表失败',
      error: error.message
    })
  }
})

// 获取表结构信息
router.get('/tables/:tableName/structure', async (req, res) => {
  try {
    const { tableName } = req.params

    // 获取表结构
    const structure = await new Promise((resolve, reject) => {
      db.all(`PRAGMA table_info(${tableName})`, (err, rows) => {
        if (err) reject(err)
        else resolve(rows)
      })
    })

    // 获取索引信息
    const indexes = await new Promise((resolve, reject) => {
      db.all(`PRAGMA index_list(${tableName})`, (err, rows) => {
        if (err) reject(err)
        else resolve(rows)
      })
    })

    // 获取外键信息
    const foreignKeys = await new Promise((resolve, reject) => {
      db.all(`PRAGMA foreign_key_list(${tableName})`, (err, rows) => {
        if (err) reject(err)
        else resolve(rows)
      })
    })

    res.json({
      success: true,
      data: {
        structure,
        indexes,
        foreignKeys
      }
    })
  } catch (error) {
    console.error('获取表结构失败:', error)
    res.status(500).json({
      success: false,
      message: '获取表结构失败',
      error: error.message
    })
  }
})

// 获取表数据
router.get('/tables/:tableName/data', async (req, res) => {
  try {
    const { tableName } = req.params
    const { page = 1, size = 50, search = '', sortBy = '', sortOrder = 'ASC' } = req.query

    const offset = (page - 1) * size
    let sql = `SELECT * FROM ${tableName}`
    let countSql = `SELECT COUNT(*) as total FROM ${tableName}`
    const params = []

    // 添加搜索条件
    if (search) {
      // 获取表的所有列名
      const columns = await new Promise((resolve, reject) => {
        db.all(`PRAGMA table_info(${tableName})`, (err, rows) => {
          if (err) reject(err)
          else resolve(rows.map(row => row.name))
        })
      })

      const searchConditions = columns.map(col => `${col} LIKE ?`).join(' OR ')
      sql += ` WHERE ${searchConditions}`
      countSql += ` WHERE ${searchConditions}`

      // 为每个列添加搜索参数
      for (let i = 0; i < columns.length; i++) {
        params.push(`%${search}%`)
      }
    }

    // 添加排序
    if (sortBy) {
      sql += ` ORDER BY ${sortBy} ${sortOrder}`
    }

    // 添加分页
    sql += ` LIMIT ${size} OFFSET ${offset}`

    // 执行查询
    const [data, countResult] = await Promise.all([
      new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
          if (err) reject(err)
          else resolve(rows)
        })
      }),
      new Promise((resolve, reject) => {
        db.get(countSql, params, (err, row) => {
          if (err) reject(err)
          else resolve(row.total)
        })
      })
    ])

    res.json({
      success: true,
      data: {
        records: data,
        total: countResult,
        page: parseInt(page),
        size: parseInt(size),
        totalPages: Math.ceil(countResult / size)
      }
    })
  } catch (error) {
    console.error('获取表数据失败:', error)
    res.status(500).json({
      success: false,
      message: '获取表数据失败',
      error: error.message
    })
  }
})

// 执行SQL查询
router.post('/query', async (req, res) => {
  try {
    const { sql, params = [] } = req.body

    if (!sql || typeof sql !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'SQL语句不能为空'
      })
    }

    // 安全检查：只允许SELECT、INSERT、UPDATE、DELETE语句
    const trimmedSql = sql.trim().toUpperCase()
    const allowedStatements = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'PRAGMA']
    const isAllowed = allowedStatements.some(stmt => trimmedSql.startsWith(stmt))

    if (!isAllowed) {
      return res.status(400).json({
        success: false,
        message: '只允许执行SELECT、INSERT、UPDATE、DELETE、PRAGMA语句'
      })
    }

    // 执行SQL
    const result = await new Promise((resolve, reject) => {
      if (trimmedSql.startsWith('SELECT') || trimmedSql.startsWith('PRAGMA')) {
        db.all(sql, params, (err, rows) => {
          if (err) reject(err)
          else resolve({ type: 'query', data: rows })
        })
      } else {
        db.run(sql, params, function(err) {
          if (err) reject(err)
          else resolve({
            type: 'execute',
            changes: this.changes,
            lastID: this.lastID
          })
        })
      }
    })

    res.json({
      success: true,
      data: result
    })
  } catch (error) {
    console.error('执行SQL失败:', error)
    res.status(500).json({
      success: false,
      message: '执行SQL失败',
      error: error.message
    })
  }
})

// 获取数据库统计信息
router.get('/stats', async (req, res) => {
  try {
    // 获取所有表名
    const tables = await new Promise((resolve, reject) => {
      db.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'", (err, rows) => {
        if (err) reject(err)
        else resolve(rows)
      })
    })

    // 获取每个表的记录数
    const tableStats = await Promise.all(
      tables.map(async (table) => {
        const count = await new Promise((resolve, reject) => {
          db.get(`SELECT COUNT(*) as count FROM ${table.name}`, (err, row) => {
            if (err) reject(err)
            else resolve(row.count)
          })
        })

        return {
          name: table.name,
          count
        }
      })
    )

    // 获取数据库文件大小
    const dbSize = await new Promise((resolve, reject) => {
      db.get("SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()", (err, row) => {
        if (err) reject(err)
        else resolve(row.size)
      })
    })

    res.json({
      success: true,
      data: {
        tables: tableStats,
        totalTables: tables.length,
        totalRecords: tableStats.reduce((sum, table) => sum + table.count, 0),
        databaseSize: dbSize
      }
    })
  } catch (error) {
    console.error('获取数据库统计失败:', error)
    res.status(500).json({
      success: false,
      message: '获取数据库统计失败',
      error: error.message
    })
  }
})

// 备份数据库
router.post('/backup', async (req, res) => {
  try {
    const { description = '' } = req.body
    const backupInfo = await databaseService.createBackup(description)

    res.json({
      success: true,
      message: '数据库备份成功',
      data: backupInfo
    })
  } catch (error) {
    console.error('数据库备份失败:', error)
    res.status(500).json({
      success: false,
      message: '数据库备份失败',
      error: error.message
    })
  }
})

// 获取备份列表
router.get('/backups', async (req, res) => {
  try {
    const backups = databaseService.getBackupList()

    res.json({
      success: true,
      data: backups
    })
  } catch (error) {
    console.error('获取备份列表失败:', error)
    res.status(500).json({
      success: false,
      message: '获取备份列表失败',
      error: error.message
    })
  }
})

// 恢复数据库
router.post('/restore', async (req, res) => {
  try {
    const { backupName } = req.body

    if (!backupName) {
      return res.status(400).json({
        success: false,
        message: '请指定要恢复的备份文件'
      })
    }

    const result = await databaseService.restoreDatabase(backupName)

    res.json({
      success: true,
      message: '数据库恢复成功',
      data: result
    })
  } catch (error) {
    console.error('数据库恢复失败:', error)
    res.status(500).json({
      success: false,
      message: '数据库恢复失败',
      error: error.message
    })
  }
})

// 删除备份
router.delete('/backups/:backupName', async (req, res) => {
  try {
    const { backupName } = req.params

    if (!backupName) {
      return res.status(400).json({
        success: false,
        message: '请指定要删除的备份文件'
      })
    }

    databaseService.deleteBackup(backupName)

    res.json({
      success: true,
      message: '备份删除成功'
    })
  } catch (error) {
    console.error('删除备份失败:', error)
    res.status(500).json({
      success: false,
      message: '删除备份失败',
      error: error.message
    })
  }
})

// 优化数据库
router.post('/optimize', async (req, res) => {
  try {
    await databaseService.optimizeDatabase()

    res.json({
      success: true,
      message: '数据库优化成功'
    })
  } catch (error) {
    console.error('数据库优化失败:', error)
    res.status(500).json({
      success: false,
      message: '数据库优化失败',
      error: error.message
    })
  }
})

// 获取数据库健康状态
router.get('/health', async (req, res) => {
  try {
    const stats = await databaseService.getDatabaseStats()

    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('获取数据库健康状态失败:', error)
    res.status(500).json({
      success: false,
      message: '获取数据库健康状态失败',
      error: error.message
    })
  }
})

export default router
