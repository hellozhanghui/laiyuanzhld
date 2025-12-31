import http from './http'
import { ApiResponse, PageResponse, Device, QueryParams } from './types'

// 获取设备列表
export const getDevices = (params: QueryParams): Promise<ApiResponse<PageResponse<Device>>> => {
  return http.get('/devices', { params })
}

// 获取设备详情
export const getDeviceDetail = (deviceId: string): Promise<ApiResponse<Device>> => {
  return http.get(`/devices/${deviceId}`)
}

// 创建设备
export const createDevice = (data: Partial<Device>): Promise<ApiResponse<Device>> => {
  return http.post('/devices', data)
}

// 更新设备
export const updateDevice = (deviceId: string, data: Partial<Device>): Promise<ApiResponse<void>> => {
  return http.put(`/devices/${deviceId}`, data)
}

// 删除设备
export const deleteDevice = (deviceId: string): Promise<ApiResponse<void>> => {
  return http.delete(`/devices/${deviceId}`)
}

// 控制设备
export const controlDevice = (deviceId: string, command: any): Promise<ApiResponse<void>> => {
  return http.post(`/devices/${deviceId}/control`, command)
}

// 获取设备状态统计
export const getDeviceStats = (): Promise<ApiResponse<any>> => {
  return http.get('/devices/stats')
}















