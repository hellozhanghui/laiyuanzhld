import express from 'express'
import { db } from '../database/init.js'

const router = express.Router()

// 获取资产列表
router.get('/', (req, res) => {
  try {
    const { page = 1, size = 10, keyword, category, status, orgId } = req.query
    const offset = (page - 1) * size

    let whereClause = 'WHERE 1=1'
    const params = []

    if (keyword) {
      whereClause += ' AND (name LIKE ? OR code LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    if (category) {
      whereClause += ' AND category = ?'
      params.push(category)
    }

    if (status) {
      whereClause += ' AND status = ?'
      params.push(status)
    }

    if (orgId) {
      whereClause += ' AND orgId = ?'
      params.push(orgId)
    }

    db.all(
      `SELECT * FROM assets 
       ${whereClause}
       ORDER BY createdAt DESC 
       LIMIT ? OFFSET ?`,
      [...params, size, offset],
      (err, assets) => {
        if (err) {
          console.error('资产列表查询错误:', err)
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          })
        }

        // 获取总数
        db.get(
          `SELECT COUNT(*) as total FROM assets ${whereClause}`,
          params,
          (err, countResult) => {
            if (err) {
              console.error('资产总数查询错误:', err)
              return res.status(500).json({
                success: false,
                message: '服务器内部错误'
              })
            }

            res.json({
              success: true,
              data: {
                list: assets || [],
                total: countResult.total || 0,
                page: parseInt(page),
                size: parseInt(size)
              }
            })
          }
        )
      }
    )
  } catch (error) {
    console.error('获取资产列表错误:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router















