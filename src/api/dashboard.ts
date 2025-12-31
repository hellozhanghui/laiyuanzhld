import http from './http'
import { ApiResponse, DashboardStats, PageResponse, Alarm } from './types'

// 获取仪表板统计数据
export const getDashboardStats = (): Promise<ApiResponse<DashboardStats>> => {
  return http.get('/dashboard/stats')
}

// 获取最新告警
export const getLatestAlarms = (): Promise<ApiResponse<PageResponse<Alarm>>> => {
  return http.get('/dashboard/latest-alarms', {
    params: {
      page: 1,
      size: 10,
      sort: 'createdAt,desc'
    }
  })
}

// 批量获取仪表板数据 - 新增优化接口
export const getDashboardData = (): Promise<ApiResponse<{
  stats: DashboardStats
  alarms: PageResponse<Alarm>
  unreadCount: number
}>> => {
  return http.get('/dashboard/data')
}

// 获取设备状态统计
export const getDeviceStatusStats = (): Promise<ApiResponse<any>> => {
  return http.get('/dashboard/device-status-stats')
}

// 获取告警趋势数据
export const getAlarmTrend = (params: {
  startTime: string
  endTime: string
  interval: 'hour' | 'day' | 'week' | 'month'
}): Promise<ApiResponse<any>> => {
  return http.get('/dashboard/alarm-trend', { params })
}

// 获取能耗统计
export const getEnergyStats = (params: {
  startTime: string
  endTime: string
  type: 'hour' | 'day' | 'week' | 'month'
}): Promise<ApiResponse<any>> => {
  return http.get('/dashboard/energy-stats', { params })
}
