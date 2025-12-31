import http from './http'
import {
  ApiResponse,
  PageResponse,
  NotificationItem,
  NotificationQuery,
  NotificationStats
} from './types'

// 获取通知列表
export const getNotifications = (params: NotificationQuery): Promise<ApiResponse<PageResponse<NotificationItem>>> => {
  return http.get('/notifications', { params })
}

// 获取通知详情
export const getNotificationDetail = (id: string): Promise<ApiResponse<NotificationItem>> => {
  return http.get(`/notifications/${id}`)
}

// 标记通知为已读
export const markNotificationAsRead = (id: string): Promise<ApiResponse<void>> => {
  return http.post(`/notifications/${id}/read`)
}

// 批量标记通知为已读
export const markNotificationsAsRead = (ids: string[]): Promise<ApiResponse<void>> => {
  return http.post('/notifications/batch-read', { ids })
}

// 标记所有通知为已读
export const markAllNotificationsAsRead = (): Promise<ApiResponse<void>> => {
  return http.post('/notifications/mark-all-read')
}

// 删除通知
export const deleteNotification = (id: string): Promise<ApiResponse<void>> => {
  return http.delete(`/notifications/${id}`)
}

// 批量删除通知
export const deleteNotifications = (ids: string[]): Promise<ApiResponse<void>> => {
  return http.post('/notifications/batch-delete', { ids })
}

// 获取通知统计
export const getNotificationStats = (): Promise<ApiResponse<NotificationStats>> => {
  return http.get('/notifications/stats')
}

// 创建通知（管理员功能）
export const createNotification = (data: Partial<NotificationItem>): Promise<ApiResponse<NotificationItem>> => {
  return http.post('/notifications', data)
}

// 获取未读通知数量
export const getUnreadCount = (): Promise<ApiResponse<number>> => {
  return http.get('/notifications/unread-count')
}
