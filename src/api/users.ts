import http from './http'
import type { ApiResponse, PageResponse } from './types'

// 用户接口
export interface UserWithOrg {
  id: string
  username: string
  realName: string
  email: string
  phone: string
  avatar?: string
  status: 'active' | 'inactive'
  orgId: string
  orgName: string
  createdAt: string
  updatedAt: string
}

export interface CreateUserRequest {
  username: string
  realName: string
  email: string
  phone: string
  password: string
  orgId: string
  status?: 'active' | 'inactive'
}

export interface UpdateUserRequest {
  realName?: string
  email?: string
  phone?: string
  orgId?: string
  status?: 'active' | 'inactive'
  avatar?: string
}

export interface UserRoleRequest {
  userId: string
  roleIds: string[]
}

// 获取用户列表
export const getUsers = (params?: {
  page?: number
  size?: number
  keyword?: string
  status?: 'active' | 'inactive'
  orgId?: string
}) => {
  return http.get<ApiResponse<PageResponse<UserWithOrg>>>('/users', {
    params
  }) as unknown as Promise<ApiResponse<PageResponse<UserWithOrg>>>
}

// 获取用户信息
export const getUser = (id: string) => {
  return http.get<ApiResponse<UserWithOrg>>(`/users/${id}`) as unknown as Promise<ApiResponse<UserWithOrg>>
}

// 创建用户
export const createUser = (data: CreateUserRequest) => {
  return http.post<ApiResponse<{ id: string }>>('/users', data) as unknown as Promise<ApiResponse<{ id: string }>>
}

// 更新用户
export const updateUser = (id: string, data: UpdateUserRequest) => {
  return http.put<ApiResponse<null>>(`/users/${id}`, data) as unknown as Promise<ApiResponse<null>>
}

// 删除用户
export const deleteUser = (id: string) => {
  return http.delete<ApiResponse<null>>(`/users/${id}`) as unknown as Promise<ApiResponse<null>>
}

// 重置用户密码
export const resetUserPassword = (id: string, newPassword: string) => {
  return http.put<ApiResponse<null>>(`/users/${id}/password`, { newPassword }) as unknown as Promise<ApiResponse<null>>
}

// 批量删除用户
export const batchDeleteUsers = (ids: string[]) => {
  return http.delete<ApiResponse<null>>('/users/batch', {
    data: { ids }
  }) as unknown as Promise<ApiResponse<null>>
}

// 获取用户角色
export const getUserRoles = (id: string) => {
  return http.get<ApiResponse<any[]>>(`/users/${id}/roles`) as unknown as Promise<ApiResponse<any[]>>
}

// 设置用户角色
export const setUserRoles = (data: UserRoleRequest) => {
  return http.put<ApiResponse<null>>('/users/roles', data) as unknown as Promise<ApiResponse<null>>
}

// 更新用户状态
export const updateUserStatus = (id: string, status: 'active' | 'inactive') => {
  return http.put<ApiResponse<null>>(`/users/${id}/status`, { status }) as unknown as Promise<ApiResponse<null>>
}
