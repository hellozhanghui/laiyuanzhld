import type { AxiosRequestConfig } from 'axios'
import http from './http'
import type { ApiResponse } from './types'

// 统计数据接口
export interface DashboardStats {
  devices: {
    total: number
    online: number
    offline: number
    fault: number
  }
  alarms: {
    total: number
    high: number
    medium: number
    low: number
    unacknowledged: number
  }
  workOrders: {
    total: number
    pending: number
    in_progress: number
    completed: number
    cancelled: number
  }
  assets: {
    total: number
    normal: number
    maintenance: number
    retired: number
  }
}

export interface TrendData {
  date: string
  total: number
  [key: string]: any
}

export interface DistributionData {
  name: string
  count: number
  percentage: number
}

export interface PerformanceData {
  deviceOnlineRate: number
  alarmHandlingRate: number
  workOrderCompletionRate: number
  avgResponseTime: number
}

export interface GeographicData {
  area: string
  device_count: number
  online_count: number
  fault_count: number
}

export interface RealtimeData {
  recentAlarms: Array<{
    id: string
    title: string
    level: string
    category: string
    created_at: string
  }>
  deviceStatusChanges: Array<{
    id: string
    name: string
    status: string
    updated_at: string
  }>
  workOrderUpdates: Array<{
    id: string
    title: string
    status: string
    updated_at: string
  }>
  timestamp: string
}

// 获取仪表板统计数据
export const getDashboardStats = () => {
  return http.get<ApiResponse<DashboardStats>>('/statistics/dashboard')
}

// 获取设备趋势数据
export const getDeviceTrend = (days: number = 30) => {
  return http.get<ApiResponse<TrendData[]>>('/statistics/devices/trend', {
    params: { days }
  })
}

// 获取告警趋势数据
export const getAlarmTrend = (days: number = 30) => {
  return http.get<ApiResponse<TrendData[]>>('/statistics/alarms/trend', {
    params: { days }
  })
}

// 获取工单趋势数据
export const getWorkOrderTrend = (days: number = 30) => {
  return http.get<ApiResponse<TrendData[]>>('/statistics/workorders/trend', {
    params: { days }
  })
}

// 获取设备类型分布
export const getDeviceDistribution = () => {
  return http.get<ApiResponse<DistributionData[]>>('/statistics/devices/distribution')
}

// 获取告警类型分布
export const getAlarmDistribution = (days: number = 30) => {
  return http.get<ApiResponse<DistributionData[]>>('/statistics/alarms/distribution', {
    params: { days }
  })
}

// 获取工单类型分布
export const getWorkOrderDistribution = (days: number = 30) => {
  return http.get<ApiResponse<DistributionData[]>>('/statistics/workorders/distribution', {
    params: { days }
  })
}

// 获取性能指标
export const getPerformanceData = () => {
  return http.get<ApiResponse<PerformanceData>>('/statistics/performance')
}

// 获取地理分布数据
export const getGeographicData = () => {
  return http.get<ApiResponse<GeographicData[]>>('/statistics/geographic')
}

// 获取实时监控数据
export const getRealtimeData = () => {
  return http.get<ApiResponse<RealtimeData>>('/statistics/realtime')
}

// 获取可视化深度分析数据
export const getVisualizationData = (config?: AxiosRequestConfig) => {
  return http.get<ApiResponse<any[]>>('/statistics/visualization', config)
}

export default {
  getDashboardStats,
  getDeviceTrend,
  getAlarmTrend,
  getWorkOrderTrend,
  getDeviceDistribution,
  getAlarmDistribution,
  getWorkOrderDistribution,
  getPerformanceData,
  getGeographicData,
  getRealtimeData,
  getVisualizationData
}
