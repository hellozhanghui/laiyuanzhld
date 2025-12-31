import http from './http'
import type { ApiResponse, PageResponse } from './types'

// 权限接口
export interface Permission {
  id: string
  name: string
  code: string
  description: string
  module: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export interface Role {
  id: string
  name: string
  description: string
  status: 'active' | 'inactive'
}

export interface PermissionWithAssignment extends Permission {
  assigned: boolean
}

// 获取用户权限列表
export const getUserPermissions = () => {
  return http.get<ApiResponse<Permission[]>>('/permissions/user/permissions') as unknown as Promise<ApiResponse<Permission[]>>
}

// 获取用户角色列表
export const getUserRoles = (userId?: string) => {
  const url = userId ? `/permissions/user/${userId}/roles` : '/permissions/user/roles'
  return http.get<ApiResponse<Role[]>>(url) as unknown as Promise<ApiResponse<Role[]>>
}

// 获取所有角色列表 (管理员)
export const getRoles = (params?: {
  page?: number
  limit?: number
  search?: string
  status?: 'active' | 'inactive'
}) => {
  return http.get<ApiResponse<PageResponse<Role>>>('/permissions/roles', {
    params
  }) as unknown as Promise<ApiResponse<PageResponse<Role>>>
}

// 获取所有权限列表 (管理员)
export const getPermissions = (params?: {
  page?: number
  limit?: number
  module?: string
  search?: string
}) => {
  return http.get<ApiResponse<PageResponse<Permission>>>('/permissions/permissions', {
    params
  }) as unknown as Promise<ApiResponse<PageResponse<Permission>>>
}

// 创建权限 (管理员)
export const createPermission = (data: {
  name: string
  code: string
  description: string
  module: string
  status?: 'active' | 'inactive'
}) => {
  return http.post<ApiResponse<{ id: string }>>('/permissions/permissions', data) as unknown as Promise<ApiResponse<{ id: string }>>
}

// 更新权限 (管理员)
export const updatePermission = (id: string, data: Partial<{
  name: string
  code: string
  description: string
  module: string
  status: 'active' | 'inactive'
}>) => {
  return http.put<ApiResponse<null>>(`/permissions/permissions/${id}`, data) as unknown as Promise<ApiResponse<null>>
}

// 删除权限 (管理员)
export const deletePermission = (id: string) => {
  return http.delete<ApiResponse<null>>(`/permissions/permissions/${id}`) as unknown as Promise<ApiResponse<null>>
}

// 获取角色权限 (管理员)
export const getRolePermissions = (roleId: string) => {
  return http.get<ApiResponse<PermissionWithAssignment[]>>(`/permissions/roles/${roleId}/permissions`) as unknown as Promise<ApiResponse<PermissionWithAssignment[]>>
}

// 更新角色权限 (管理员)
export const updateRolePermissions = (roleId: string, permissionIds: string[]) => {
  return http.put<ApiResponse<null>>(`/permissions/roles/${roleId}/permissions`, {
    permissionIds
  }) as unknown as Promise<ApiResponse<null>>
}

// 获取权限模块列表
export const getPermissionModules = () => {
  return http.get<ApiResponse<string[]>>('/permissions/modules') as unknown as Promise<ApiResponse<string[]>>
}

// 创建角色 (管理员)
export const createRole = (data: {
  name: string
  description: string
  status?: 'active' | 'inactive'
}) => {
  return http.post<ApiResponse<{ id: string }>>('/permissions/roles', data) as unknown as Promise<ApiResponse<{ id: string }>>
}

// 更新角色 (管理员)
export const updateRole = (id: string, data: Partial<{
  name: string
  description: string
  status: 'active' | 'inactive'
}>) => {
  return http.put<ApiResponse<null>>(`/permissions/roles/${id}`, data) as unknown as Promise<ApiResponse<null>>
}

// 删除角色 (管理员)
export const deleteRole = (id: string) => {
  return http.delete<ApiResponse<null>>(`/permissions/roles/${id}`) as unknown as Promise<ApiResponse<null>>
}

// 批量检查权限
export const checkPermissions = (permissions: string[]) => {
  return http.post<ApiResponse<Record<string, boolean>>>('/permissions/check', {
    permissions
  }) as unknown as Promise<ApiResponse<Record<string, boolean>>>
}
