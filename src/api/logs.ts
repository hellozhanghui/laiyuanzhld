import http from './http'
import type { ApiResponse, PageResponse } from './types'

// 操作日志接口
export interface LogEntry {
  id: string
  userId: string
  username: string
  userRealName?: string
  action: string
  module: string
  level: 'debug' | 'info' | 'warn' | 'error'
  description: string
  details?: string
  ip?: string
  userAgent?: string
  createdAt: string
}

export interface LogStats {
  total: number
  today: number
  moduleStats: Array<{
    module: string
    count: number
  }>
  actionStats: Array<{
    action: string
    count: number
  }>
}

// 获取操作日志列表
export const getLogs = (params?: {
  page?: number
  size?: number
  keyword?: string
  userId?: string
  action?: string
  module?: string
  level?: 'debug' | 'info' | 'warn' | 'error'
  startTime?: string
  endTime?: string
}) => {
  return http.get<ApiResponse<PageResponse<LogEntry>>>('/logs', {
    params
  }) as unknown as Promise<ApiResponse<PageResponse<LogEntry>>>
}

// 获取日志详情
export const getLog = (id: string) => {
  return http.get<ApiResponse<LogEntry>>(`/logs/${id}`) as unknown as Promise<ApiResponse<LogEntry>>
}

// 创建操作日志
export const createLog = (data: {
  userId: string
  username: string
  action: string
  module: string
  level?: 'debug' | 'info' | 'warn' | 'error'
  description: string
  details?: string
  ip?: string
  userAgent?: string
}) => {
  return http.post<ApiResponse<{ id: string }>>('/logs', data) as unknown as Promise<ApiResponse<{ id: string }>>
}

// 批量删除操作日志
export const batchDeleteLogs = (ids: string[]) => {
  return http.delete<ApiResponse<null>>('/logs/batch', {
    data: { ids }
  }) as unknown as Promise<ApiResponse<null>>
}

// 清空操作日志
export const clearLogs = (confirm: 'yes') => {
  return http.delete<ApiResponse<null>>('/logs/clear', {
    data: { confirm }
  }) as unknown as Promise<ApiResponse<null>>
}

// 获取日志统计
export const getLogStats = (params?: {
  days?: number
}) => {
  return http.get<ApiResponse<LogStats>>('/logs/stats/summary', {
    params
  }) as unknown as Promise<ApiResponse<LogStats>>
}
