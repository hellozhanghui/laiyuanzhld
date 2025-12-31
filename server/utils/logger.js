import { db } from '../database/init.js'
import { v4 as uuidv4 } from 'uuid'

/**
 * 记录操作日志
 * @param {Object} req - Express request object
 * @param {Object} logData - 日志数据
 * @param {string} logData.userId - 用户ID (可选, 默认从 req.user 获取)
 * @param {string} logData.username - 用户名 (可选, 默认从 req.user 获取)
 * @param {string} logData.action - 操作动作 (如: '创建用户', '删除角色')
 * @param {string} logData.module - 所属模块 (如: 'users', 'roles', 'auth')
 * @param {string} logData.description - 操作描述
 * @param {string} [logData.level='info'] - 日志级别 ('info', 'warn', 'error')
 * @param {string} [logData.details] - 详细信息 (JSON string 或 text)
 */
export const logAction = (req, { userId, username, action, module, description, level = 'info', details = '' }) => {
  try {
    const id = uuidv4()
    const now = new Date().toISOString()

    // 尝试从 req.user 获取用户信息 (如果是认证后的请求)
    const finalUserId = userId || (req.user ? req.user.userId : null)
    const finalUsername = username || (req.user ? req.user.username : 'Unknown')

    // 获取 IP 和 User Agent
    const ip = req.ip || req.connection.remoteAddress || ''
    const userAgent = req.headers['user-agent'] || ''

    if (!finalUserId) {
      console.warn('日志记录警告: 缺少 userId', { action, module })
    }

    // 确保 details 是字符串
    const finalDetails = typeof details === 'object' ? JSON.stringify(details) : details

    db.run(
      `INSERT INTO logs
       (id, userId, username, action, module, level, description, details, ip, userAgent, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, finalUserId, finalUsername, action, module, level, description, finalDetails, ip, userAgent, now],
      (err) => {
        if (err) {
          console.error('日志写入失败:', err)
        }
      }
    )
  } catch (error) {
    console.error('日志记录过程出错:', error)
  }
}
