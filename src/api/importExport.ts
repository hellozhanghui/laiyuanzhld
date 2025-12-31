import http from './http'
import type { ApiResponse } from './types'

// 导入导出接口
export interface ImportConfig {
  dataType: 'devices' | 'alarms' | 'workorders' | 'assets'
  format: 'excel' | 'csv' | 'json'
  fields: string[]
  options?: {
    skipHeader?: boolean
    dateFormat?: string
    encoding?: string
  }
}

export interface ExportConfig {
  dataType: 'devices' | 'alarms' | 'workorders' | 'assets'
  format: 'excel' | 'csv' | 'json'
  fields: string[]
  filters?: {
    dateRange?: [string, string]
    status?: string[]
    type?: string[]
    area?: string[]
    [key: string]: any
  }
  options?: {
    includeHeader?: boolean
    dateFormat?: string
    encoding?: string
    maxRows?: number
  }
}

export interface ImportResult {
  success: number
  failed: number
  total: number
  errors: Array<{
    row: number
    field: string
    message: string
    value?: any
  }>
  warnings: Array<{
    row: number
    field: string
    message: string
  }>
}

export interface ExportResult {
  downloadUrl: string
  filename: string
  size: number
  expiresAt: string
}

export interface ImportProgress {
  status: 'preparing' | 'processing' | 'completed' | 'failed'
  progress: number
  currentRow: number
  totalRows: number
  message: string
}

export interface ExportProgress {
  status: 'preparing' | 'processing' | 'completed' | 'failed'
  progress: number
  currentRecord: number
  totalRecords: number
  message: string
}

// 上传文件
export const uploadFile = (file: File, onProgress?: (progress: number) => void) => {
  const formData = new FormData()
  formData.append('file', file)

  return http.post<ApiResponse<{ fileId: string; filename: string }>>('/upload/single', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
        onProgress(progress)
      }
    }
  })
}

// 开始数据导入
export const startImport = (fileId: string, config: ImportConfig) => {
  return http.post<ApiResponse<{ importId: string }>>('/import/start', {
    fileId,
    config
  })
}

// 获取导入进度
export const getImportProgress = (importId: string) => {
  return http.get<ApiResponse<ImportProgress>>(`/import/progress/${importId}`)
}

// 获取导入结果
export const getImportResult = (importId: string) => {
  return http.get<ApiResponse<ImportResult>>(`/import/result/${importId}`)
}

// 取消导入
export const cancelImport = (importId: string) => {
  return http.post<ApiResponse<null>>(`/import/cancel/${importId}`)
}

// 开始数据导出
export const startExport = (config: ExportConfig) => {
  return http.post<ApiResponse<{ exportId: string }>>('/export/start', config)
}

// 获取导出进度
export const getExportProgress = (exportId: string) => {
  return http.get<ApiResponse<ExportProgress>>(`/export/progress/${exportId}`)
}

// 获取导出结果
export const getExportResult = (exportId: string) => {
  return http.get<ApiResponse<ExportResult>>(`/export/result/${exportId}`)
}

// 取消导出
export const cancelExport = (exportId: string) => {
  return http.post<ApiResponse<null>>(`/export/cancel/${exportId}`)
}

// 下载文件
export const downloadFile = (downloadUrl: string, filename: string) => {
  return http.get(downloadUrl, {
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  })
}

// 获取导入历史
export const getImportHistory = (params?: {
  page?: number
  limit?: number
  dataType?: string
  status?: string
  startDate?: string
  endDate?: string
}) => {
  return http.get<ApiResponse<{
    imports: Array<{
      id: string
      filename: string
      dataType: string
      status: string
      progress: number
      success: number
      failed: number
      total: number
      createdAt: string
      completedAt?: string
    }>
    total: number
    page: number
    limit: number
  }>>('/import/history', { params })
}

// 获取导出历史
export const getExportHistory = (params?: {
  page?: number
  limit?: number
  dataType?: string
  format?: string
  startDate?: string
  endDate?: string
}) => {
  return http.get<ApiResponse<{
    exports: Array<{
      id: string
      filename: string
      dataType: string
      format: string
      status: string
      progress: number
      totalRecords: number
      fileSize: number
      createdAt: string
      completedAt?: string
      downloadUrl?: string
      expiresAt?: string
    }>
    total: number
    page: number
    limit: number
  }>>('/export/history', { params })
}

// 删除导入记录
export const deleteImportRecord = (importId: string) => {
  return http.delete<ApiResponse<null>>(`/import/history/${importId}`)
}

// 删除导出记录
export const deleteExportRecord = (exportId: string) => {
  return http.delete<ApiResponse<null>>(`/export/history/${exportId}`)
}

// 获取支持的格式
export const getSupportedFormats = () => {
  return http.get<ApiResponse<{
    import: Array<{
      format: string
      extensions: string[]
      maxSize: number
      description: string
    }>
    export: Array<{
      format: string
      extension: string
      description: string
    }>
  }>>('/import-export/formats')
}

// 获取字段映射模板
export const getFieldMappingTemplate = (dataType: string) => {
  return http.get<ApiResponse<{
    fields: Array<{
      key: string
      label: string
      required: boolean
      type: string
      description: string
      example: string
    }>
    sampleData: any[]
  }>>(`/import-export/template/${dataType}`)
}

// 验证导入配置
export const validateImportConfig = (config: ImportConfig) => {
  return http.post<ApiResponse<{
    valid: boolean
    errors: string[]
    warnings: string[]
  }>>('/import/validate', config)
}

// 预览导入数据
export const previewImportData = (fileId: string, config: ImportConfig, rows: number = 10) => {
  return http.post<ApiResponse<{
    data: any[]
    totalRows: number
    sampleRows: number
  }>>('/import/preview', {
    fileId,
    config,
    rows
  })
}
