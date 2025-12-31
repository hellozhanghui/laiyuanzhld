import http from './http'
import { ApiResponse, PageResponse, Alarm, QueryParams } from './types'

// 获取告警列表
export const getAlarms = (params: QueryParams): Promise<ApiResponse<PageResponse<Alarm>>> => {
  return http.get('/alarms', { params })
}

// 确认告警
export const acknowledgeAlarm = (alarmId: string, acknowledgedBy: string): Promise<ApiResponse<void>> => {
  return http.post(`/alarms/${alarmId}/acknowledge`, { acknowledgedBy })
}

// 创建告警
export const createAlarm = (data: Partial<Alarm>): Promise<ApiResponse<Alarm>> => {
  return http.post('/alarms', data)
}

// 获取告警详情
export const getAlarmDetail = (alarmId: string): Promise<ApiResponse<Alarm>> => {
  return http.get(`/alarms/${alarmId}`)
}

// 获取告警统计
export const getAlarmStats = (): Promise<ApiResponse<any>> => {
  return http.get('/alarms/stats')
}















