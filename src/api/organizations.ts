import http from './http'
import type { ApiResponse, PageResponse } from './types'

// 组织接口
export interface Organization {
  id: string
  name: string
  code: string
  parentId?: string
  level: number
  path: string
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
  children?: Organization[]
}

export interface CreateOrganizationRequest {
  name: string
  code: string
  parentId?: string
  status?: 'active' | 'inactive'
}

export interface UpdateOrganizationRequest {
  name?: string
  code?: string
  parentId?: string
  status?: 'active' | 'inactive'
}

// 获取组织列表（树形结构）
export const getOrganizations = () => {
  return http.get<ApiResponse<Organization[]>>('/organizations') as unknown as Promise<ApiResponse<Organization[]>>
}

// 获取组织详情
export const getOrganization = (id: string) => {
  return http.get<ApiResponse<Organization>>(`/organizations/${id}`) as unknown as Promise<ApiResponse<Organization>>
}

// 创建组织
export const createOrganization = (data: CreateOrganizationRequest) => {
  return http.post<ApiResponse<{ id: string }>>('/organizations', data) as unknown as Promise<ApiResponse<{ id: string }>>
}

// 更新组织
export const updateOrganization = (id: string, data: UpdateOrganizationRequest) => {
  return http.put<ApiResponse<null>>(`/organizations/${id}`, data) as unknown as Promise<ApiResponse<null>>
}

// 删除组织
export const deleteOrganization = (id: string) => {
  return http.delete<ApiResponse<null>>(`/organizations/${id}`) as unknown as Promise<ApiResponse<null>>
}

// 获取组织下的用户列表
export const getOrganizationUsers = (id: string, params?: {
  page?: number
  size?: number
}) => {
  return http.get<ApiResponse<PageResponse<any>>>(`/organizations/${id}/users`, {
    params
  }) as unknown as Promise<ApiResponse<PageResponse<any>>>
}
