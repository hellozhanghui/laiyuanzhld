import http from './http'
import { ApiResponse, PageResponse } from './types'

// 第三方API配置相关类型
export interface ThirdPartyConfig {
  id?: string
  name: string
  base_url: string
  api_key?: string
  secret_key?: string
  auth_type: 'api_key' | 'bearer_token'
  enabled: boolean
  sync_interval: number
  last_sync_time?: string
}

// 同步日志类型
export interface SyncLog {
  id: string
  sync_type: string
  action: string
  status: 'running' | 'completed' | 'failed'
  message?: string
  total_count: number
  success_count: number
  failed_count: number
  duration: number
  error_details?: string
  created_at: string
}

// 同步状态类型
export interface SyncStatus {
  config: ThirdPartyConfig | null
  lastSync: SyncLog | null
  isConnected: boolean
  scheduler: {
    isRunning: boolean
    jobCount: number
    jobs: string[]
  }
}

// 导入选项类型
export interface ImportOptions {
  page?: number
  size?: number
  startTime?: string
  endTime?: string
}

// API配置管理
export const getThirdPartyConfig = (): Promise<ApiResponse<ThirdPartyConfig>> => {
  return http.get('/third-party/config')
}

export const updateThirdPartyConfig = (data: ThirdPartyConfig): Promise<ApiResponse<void>> => {
  return http.put('/third-party/config', data)
}

// 连接测试
export const testConnection = (): Promise<ApiResponse<any>> => {
  return http.post('/third-party/test-connection')
}

// 数据导入
export const importDevices = (options?: ImportOptions): Promise<ApiResponse<{
  totalCount: number
  successCount: number
  failedCount: number
}>> => {
  return http.post('/third-party/import/devices', options || {})
}

export const importAlarms = (options?: ImportOptions): Promise<ApiResponse<{
  totalCount: number
  successCount: number
  failedCount: number
}>> => {
  return http.post('/third-party/import/alarms', options || {})
}

// 同步状态
export const getSyncStatus = (): Promise<ApiResponse<SyncStatus>> => {
  return http.get('/third-party/sync/status')
}

export const getSyncLogs = (params: {
  page?: number
  size?: number
  syncType?: string
  status?: string
}): Promise<ApiResponse<PageResponse<SyncLog>>> => {
  return http.get('/third-party/sync/logs', { params })
}

// 手动触发同步
export const triggerSync = (): Promise<ApiResponse<void>> => {
  return http.post('/third-party/sync/trigger')
}

// 定时任务管理
export const startScheduler = (): Promise<ApiResponse<void>> => {
  return http.post('/third-party/scheduler/start')
}

export const stopScheduler = (): Promise<ApiResponse<void>> => {
  return http.post('/third-party/scheduler/stop')
}

export const restartScheduler = (): Promise<ApiResponse<void>> => {
  return http.post('/third-party/scheduler/restart')
}

export const getSchedulerStatus = (): Promise<ApiResponse<{
  isRunning: boolean
  jobCount: number
  jobs: string[]
}>> => {
  return http.get('/third-party/scheduler/status')
}
