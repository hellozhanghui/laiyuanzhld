import http from './http'
import { ApiResponse, PageResponse, WorkOrder, QueryParams } from './types'

// 获取工单列表
export const getWorkOrders = (params: QueryParams): Promise<ApiResponse<PageResponse<WorkOrder>>> => {
  return http.get('/workorders', { params })
}

// 获取工单详情
export const getWorkOrderDetail = (workOrderId: string): Promise<ApiResponse<WorkOrder>> => {
  return http.get(`/workorders/${workOrderId}`)
}

// 创建工单
export const createWorkOrder = (data: Partial<WorkOrder>): Promise<ApiResponse<WorkOrder>> => {
  return http.post('/workorders', data)
}

// 更新工单
export const updateWorkOrder = (workOrderId: string, data: Partial<WorkOrder>): Promise<ApiResponse<void>> => {
  return http.put(`/workorders/${workOrderId}`, data)
}

// 删除工单
export const deleteWorkOrder = (workOrderId: string): Promise<ApiResponse<void>> => {
  return http.delete(`/workorders/${workOrderId}`)
}

// 分派工单
export const assignWorkOrder = (workOrderId: string, assigneeId: string): Promise<ApiResponse<void>> => {
  return http.post(`/workorders/${workOrderId}/assign`, { assigneeId })
}

// 更新工单状态
export const updateWorkOrderStatus = (workOrderId: string, status: string): Promise<ApiResponse<void>> => {
  return http.post(`/workorders/${workOrderId}/status`, { status })
}

// 添加工单处理记录
export const addWorkOrderLog = (workOrderId: string, content: string): Promise<ApiResponse<void>> => {
  return http.post(`/workorders/${workOrderId}/logs`, { content })
}

// 获取工单处理记录
export const getWorkOrderLogs = (workOrderId: string): Promise<ApiResponse<any[]>> => {
  return http.get(`/workorders/${workOrderId}/logs`)
}

// 获取工单统计
export const getWorkOrderStats = (params?: {
  startDate?: string
  endDate?: string
  timeUnit?: 'day' | 'week' | 'month'
}): Promise<ApiResponse<any>> => {
  // 对齐后端已实现的统计接口，使用工单趋势数据避免 404
  return http.get('/statistics/workorders/trend', { params, suppressErrorMessage: true } as any)
}
