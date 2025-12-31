import http from './http'
import type { ApiResponse } from './types'

// 性能指标接口
export interface PerformanceMetrics {
  cpu: {
    usage: number
    cores: number
    temperature: number
    loadAverage: number[]
  }
  memory: {
    total: number
    used: number
    available: number
    usage: number
    swapTotal: number
    swapUsed: number
  }
  disk: {
    total: number
    used: number
    available: number
    usage: number
    iops: number
    readSpeed: number
    writeSpeed: number
  }
  network: {
    upload: number
    download: number
    connections: number
    packetsIn: number
    packetsOut: number
  }
  database: {
    connections: number
    queries: number
    slowQueries: number
    cacheHitRate: number
    activeConnections: number
    maxConnections: number
  }
  application: {
    responseTime: number
    throughput: number
    errorRate: number
    activeUsers: number
    requestsPerSecond: number
    uptime: number
  }
}

export interface PerformanceIssue {
  id: string
  type: 'critical' | 'warning' | 'info'
  category: 'cpu' | 'memory' | 'disk' | 'network' | 'database' | 'application'
  title: string
  description: string
  impact: string
  recommendation: string
  status: 'active' | 'resolved'
  createdAt: string
  resolvedAt?: string
  severity: number
  affectedServices: string[]
}

export interface OptimizationAction {
  id: string
  title: string
  description: string
  impact: 'high' | 'medium' | 'low'
  effort: 'high' | 'medium' | 'low'
  category: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  estimatedTime: string
  actualTime?: string
  priority: number
  dependencies: string[]
  autoExecutable: boolean
}

export interface PerformanceTrend {
  timestamp: string
  cpu: number
  memory: number
  disk: number
  network: number
  responseTime: number
}

export interface OptimizationSettings {
  thresholds: {
    cpu: {
      warning: number
      critical: number
    }
    memory: {
      warning: number
      critical: number
    }
    disk: {
      warning: number
      critical: number
    }
    responseTime: {
      warning: number
      critical: number
    }
  }
  autoOptimization: {
    enabled: boolean
    strategies: string[]
    schedule: string
  }
  monitoring: {
    interval: number
    retention: number
    alerts: boolean
  }
}

// 获取实时性能指标
export const getPerformanceMetrics = () => {
  return http.get<ApiResponse<PerformanceMetrics>>('/performance/metrics')
}

// 获取性能趋势数据
export const getPerformanceTrends = (params?: {
  startTime?: string
  endTime?: string
  interval?: string
  metrics?: string[]
}) => {
  return http.get<ApiResponse<PerformanceTrend[]>>('/performance/trends', { params })
}

// 获取性能问题列表
export const getPerformanceIssues = (params?: {
  status?: string
  type?: string
  category?: string
  page?: number
  limit?: number
}) => {
  return http.get<ApiResponse<{
    issues: PerformanceIssue[]
    total: number
    page: number
    limit: number
  }>>('/performance/issues', { params })
}

// 获取优化建议
export const getOptimizationActions = (params?: {
  status?: string
  impact?: string
  category?: string
  page?: number
  limit?: number
}) => {
  return http.get<ApiResponse<{
    actions: OptimizationAction[]
    total: number
    page: number
    limit: number
  }>>('/performance/optimizations', { params })
}

// 执行优化动作
export const executeOptimization = (actionId: string) => {
  return http.post<ApiResponse<{
    executionId: string
    status: string
    estimatedDuration: number
  }>>(`/performance/optimizations/${actionId}/execute`)
}

// 获取优化执行状态
export const getOptimizationStatus = (executionId: string) => {
  return http.get<ApiResponse<{
    status: string
    progress: number
    message: string
    startTime: string
    estimatedEndTime: string
    actualEndTime?: string
  }>>(`/performance/optimizations/execution/${executionId}`)
}

// 取消优化执行
export const cancelOptimization = (executionId: string) => {
  return http.post<ApiResponse<null>>(`/performance/optimizations/execution/${executionId}/cancel`)
}

// 标记问题为已解决
export const resolveIssue = (issueId: string, resolution?: string) => {
  return http.post<ApiResponse<null>>(`/performance/issues/${issueId}/resolve`, {
    resolution
  })
}

// 获取性能设置
export const getPerformanceSettings = () => {
  return http.get<ApiResponse<OptimizationSettings>>('/performance/settings')
}

// 更新性能设置
export const updatePerformanceSettings = (settings: Partial<OptimizationSettings>) => {
  return http.put<ApiResponse<null>>('/performance/settings', settings)
}

// 获取系统资源使用情况
export const getSystemResources = () => {
  return http.get<ApiResponse<{
    processes: Array<{
      pid: number
      name: string
      cpu: number
      memory: number
      status: string
    }>
    services: Array<{
      name: string
      status: string
      uptime: number
      memory: number
      cpu: number
    }>
  }>>('/performance/system-resources')
}

// 获取数据库性能统计
export const getDatabasePerformance = (params?: {
  startTime?: string
  endTime?: string
}) => {
  return http.get<ApiResponse<{
    slowQueries: Array<{
      sql: string
      executionTime: number
      count: number
      timestamp: string
    }>
    queryStats: {
      total: number
      avgTime: number
      maxTime: number
      minTime: number
    }
    connectionStats: {
      current: number
      max: number
      active: number
      idle: number
    }
  }>>('/performance/database', { params })
}

// 清理系统缓存
export const clearSystemCache = (cacheType?: string) => {
  return http.post<ApiResponse<{
    cleared: boolean
    freedMemory: number
    message: string
  }>>('/performance/cache/clear', { cacheType })
}

// 重启服务
export const restartService = (serviceName: string) => {
  return http.post<ApiResponse<{
    success: boolean
    message: string
    restartTime: string
  }>>('/performance/services/restart', { serviceName })
}

// 获取性能报告
export const generatePerformanceReport = (params?: {
  startTime?: string
  endTime?: string
  format?: 'pdf' | 'excel' | 'json'
  includeCharts?: boolean
}) => {
  return http.post<ApiResponse<{
    reportId: string
    downloadUrl: string
    generatedAt: string
  }>>('/performance/reports/generate', params)
}

// 获取性能报告状态
export const getReportStatus = (reportId: string) => {
  return http.get<ApiResponse<{
    status: string
    progress: number
    downloadUrl?: string
    expiresAt?: string
  }>>(`/performance/reports/${reportId}/status`)
}

// 设置性能告警
export const setPerformanceAlert = (alert: {
  metric: string
  threshold: number
  condition: 'gt' | 'lt' | 'eq'
  duration: number
  notification: {
    email?: string[]
    webhook?: string
    sms?: string[]
  }
}) => {
  return http.post<ApiResponse<{
    alertId: string
    status: string
  }>>('/performance/alerts', alert)
}

// 获取性能告警列表
export const getPerformanceAlerts = () => {
  return http.get<ApiResponse<Array<{
    id: string
    metric: string
    threshold: number
    condition: string
    status: string
    lastTriggered?: string
    notification: any
  }>>>('/performance/alerts')
}

// 删除性能告警
export const deletePerformanceAlert = (alertId: string) => {
  return http.delete<ApiResponse<null>>(`/performance/alerts/${alertId}`)
}
