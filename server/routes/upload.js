import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import jwt from 'jsonwebtoken'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const router = express.Router()

// 简单鉴权中间件（可替换为更完善的 RBAC 中间件）
function requireAuth(req, res, next) {
  try {
    const auth = req.headers.authorization || ''
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
    if (!token) return res.status(401).json({ success: false, message: '未提供认证令牌' })
    jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch (err) {
    return res.status(401).json({ success: false, message: '认证失败' })
  }
}

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

// 配置multer存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // 根据文件类型创建不同的目录
    let uploadPath = uploadDir

    if (file.mimetype.startsWith('image/')) {
      uploadPath = path.join(uploadDir, 'images')
    } else if (file.mimetype.startsWith('video/')) {
      uploadPath = path.join(uploadDir, 'videos')
    } else if (file.mimetype.includes('document') || file.originalname.endsWith('.pdf')) {
      uploadPath = path.join(uploadDir, 'documents')
    } else if (file.originalname.endsWith('.json') || file.originalname.endsWith('.csv') ||
               file.originalname.endsWith('.kml') || file.originalname.endsWith('.geojson')) {
      uploadPath = path.join(uploadDir, 'data')
    } else {
      uploadPath = path.join(uploadDir, 'others')
    }

    // 创建目录
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true })
    }

    cb(null, uploadPath)
  },
  filename: (req, file, cb) => {
    // 生成唯一文件名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname)
    const name = path.basename(file.originalname, ext)
    cb(null, `${name}-${uniqueSuffix}${ext}`)
  }
})

// 文件过滤器
const fileFilter = (req, file, cb) => {
  // 允许的文件类型
  const allowedTypes = [
    // 图片
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    // 文档
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    // 数据文件
    'application/json', 'text/csv', 'application/vnd.google-earth.kml+xml',
    // 其他
    'text/plain', 'application/zip', 'application/x-zip-compressed'
  ]

  if (allowedTypes.includes(file.mimetype) ||
      file.originalname.endsWith('.geojson') ||
      file.originalname.endsWith('.kml')) {
    cb(null, true)
  } else {
    cb(new Error('不支持的文件类型'), false)
  }
}

// 配置multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 10 // 最多10个文件
  }
})

// 单文件上传（需要鉴权）
router.post('/single', requireAuth, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: '没有上传文件'
      })
    }

    const fileInfo = {
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path.replace(uploadDir, '').replace(/\\/g, '/'),
      url: `/uploads${req.file.path.replace(uploadDir, '').replace(/\\/g, '/')}`,
      uploadedAt: new Date().toISOString()
    }

    res.json({
      success: true,
      message: '文件上传成功',
      data: fileInfo
    })
  } catch (error) {
    console.error('文件上传错误:', error)
    res.status(500).json({
      success: false,
      message: '文件上传失败',
      error: error.message
    })
  }
})

// 多文件上传（需要鉴权）
router.post('/multiple', requireAuth, upload.array('files', 10), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: '没有上传文件'
      })
    }

    const filesInfo = req.files.map(file => ({
      originalName: file.originalname,
      filename: file.filename,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path.replace(uploadDir, '').replace(/\\/g, '/'),
      url: `/uploads${file.path.replace(uploadDir, '').replace(/\\/g, '/')}`,
      uploadedAt: new Date().toISOString()
    }))

    res.json({
      success: true,
      message: `成功上传 ${filesInfo.length} 个文件`,
      data: filesInfo
    })
  } catch (error) {
    console.error('文件上传错误:', error)
    res.status(500).json({
      success: false,
      message: '文件上传失败',
      error: error.message
    })
  }
})

// 获取文件列表（需要鉴权）
router.get('/files', requireAuth, (req, res) => {
  try {
    const { type, page = 1, limit = 20 } = req.query
    const files = []

    // 递归获取所有文件
    function scanDirectory(dir, relativePath = '') {
      const items = fs.readdirSync(dir)

      items.forEach(item => {
        const fullPath = path.join(dir, item)
        const stat = fs.statSync(fullPath)

        if (stat.isDirectory()) {
          scanDirectory(fullPath, path.join(relativePath, item))
        } else {
          const fileInfo = {
            name: item,
            path: path.join(relativePath, item).replace(/\\/g, '/'),
            url: `/uploads/${path.join(relativePath, item).replace(/\\/g, '/')}`,
            size: stat.size,
            modifiedAt: stat.mtime.toISOString(),
            type: path.extname(item).toLowerCase()
          }

          // 根据类型过滤
          if (!type || fileInfo.type === type) {
            files.push(fileInfo)
          }
        }
      })
    }

    scanDirectory(uploadDir)

    // 分页
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + parseInt(limit)
    const paginatedFiles = files.slice(startIndex, endIndex)

    res.json({
      success: true,
      data: {
        files: paginatedFiles,
        total: files.length,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(files.length / limit)
      }
    })
  } catch (error) {
    console.error('获取文件列表错误:', error)
    res.status(500).json({
      success: false,
      message: '获取文件列表失败',
      error: error.message
    })
  }
})

// 规范化并校验路径，禁止目录穿越
function resolveSafePath(baseDir, relativePath) {
  const normalized = path.normalize(relativePath).replace(/^\/+/, '')
  const full = path.join(baseDir, normalized)
  if (!full.startsWith(baseDir)) {
    return null
  }
  return full
}

// 删除文件（需要鉴权）
router.delete('/files/:filename', requireAuth, (req, res) => {
  try {
    const { filename } = req.params
    const filePath = resolveSafePath(uploadDir, filename)
    if (!filePath) {
      return res.status(400).json({ success: false, message: '非法文件路径' })
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: '文件不存在'
      })
    }

    fs.unlinkSync(filePath)

    res.json({
      success: true,
      message: '文件删除成功'
    })
  } catch (error) {
    console.error('删除文件错误:', error)
    res.status(500).json({
      success: false,
      message: '删除文件失败',
      error: error.message
    })
  }
})

// 获取文件信息（需要鉴权）
router.get('/files/:filename/info', requireAuth, (req, res) => {
  try {
    const { filename } = req.params
    const filePath = resolveSafePath(uploadDir, filename)
    if (!filePath) {
      return res.status(400).json({ success: false, message: '非法文件路径' })
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: '文件不存在'
      })
    }

    const stat = fs.statSync(filePath)
    const fileInfo = {
      name: filename,
      path: filePath.replace(uploadDir, '').replace(/\\/g, '/'),
      url: `/uploads${filePath.replace(uploadDir, '').replace(/\\/g, '/')}`,
      size: stat.size,
      created: stat.birthtime.toISOString(),
      modified: stat.mtime.toISOString(),
      type: path.extname(filename).toLowerCase(),
      mimetype: getMimeType(filename)
    }

    res.json({
      success: true,
      data: fileInfo
    })
  } catch (error) {
    console.error('获取文件信息错误:', error)
    res.status(500).json({
      success: false,
      message: '获取文件信息失败',
      error: error.message
    })
  }
})

// 获取MIME类型
function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase()
  const mimeTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.json': 'application/json',
    '.csv': 'text/csv',
    '.kml': 'application/vnd.google-earth.kml+xml',
    '.geojson': 'application/geo+json',
    '.txt': 'text/plain',
    '.zip': 'application/zip'
  }

  return mimeTypes[ext] || 'application/octet-stream'
}

// 错误处理中间件
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: '文件大小超过限制'
      })
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: '文件数量超过限制'
      })
    }
  }

  console.error('上传错误:', error)
  res.status(500).json({
    success: false,
    message: '上传失败',
    error: error.message
  })
})

export default router












