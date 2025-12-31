import http from './http'
import type { ApiResponse, PageResponse, DictType, DictItem } from './types'

// 重新导出类型
export type { DictType, DictItem }

// 获取字典类型列表
export const getDictTypes = (params?: {
  page?: number
  size?: number
  keyword?: string
}) => {
  return http.get<ApiResponse<PageResponse<DictType>>>('/dict/types', {
    params
  }) as unknown as Promise<ApiResponse<PageResponse<DictType>>>
}

// 获取字典类型详情（包含字典项）
export const getDictType = (id: string) => {
  return http.get<ApiResponse<DictType>>(`/dict/types/${id}`) as unknown as Promise<ApiResponse<DictType>>
}

// 创建字典类型
export const createDictType = (data: {
  code: string
  name: string
  description: string
}) => {
  return http.post<ApiResponse<{ id: string }>>('/dict/types', data) as unknown as Promise<ApiResponse<{ id: string }>>
}

// 更新字典类型
export const updateDictType = (id: string, data: Partial<{
  code: string
  name: string
  description: string
}>) => {
  return http.put<ApiResponse<null>>(`/dict/types/${id}`, data) as unknown as Promise<ApiResponse<null>>
}

// 删除字典类型
export const deleteDictType = (id: string) => {
  return http.delete<ApiResponse<null>>(`/dict/types/${id}`) as unknown as Promise<ApiResponse<null>>
}

// 获取字典项列表
export const getDictItems = (params?: {
  typeId?: string
  page?: number
  size?: number
}) => {
  return http.get<ApiResponse<PageResponse<DictItem & {
    typeCode: string
    typeName: string
  }>>>('/dict/items', {
    params
  }) as unknown as Promise<ApiResponse<PageResponse<DictItem & {
    typeCode: string
    typeName: string
  }>>>
}

// 创建字典项
export const createDictItem = (data: {
  typeId: string
  code: string
  name: string
  value: string
  sort?: number
  status?: 'active' | 'inactive'
}) => {
  return http.post<ApiResponse<{ id: string }>>('/dict/items', data) as unknown as Promise<ApiResponse<{ id: string }>>
}

// 更新字典项
export const updateDictItem = (id: string, data: Partial<{
  code: string
  name: string
  value: string
  sort: number
  status: 'active' | 'inactive'
}>) => {
  return http.put<ApiResponse<null>>(`/dict/items/${id}`, data) as unknown as Promise<ApiResponse<null>>
}

// 删除字典项
export const deleteDictItem = (id: string) => {
  return http.delete<ApiResponse<null>>(`/dict/items/${id}`) as unknown as Promise<ApiResponse<null>>
}

// 批量删除字典项
export const batchDeleteDictItems = (ids: string[]) => {
  return http.delete<ApiResponse<null>>('/dict/items/batch', {
    data: { ids }
  }) as unknown as Promise<ApiResponse<null>>
}

// 根据字典类型编码获取字典项
export const getDictItemsByTypeCode = (typeCode: string) => {
  return http.get<ApiResponse<DictItem[]>>(`/dict/items/by-type/${typeCode}`) as unknown as Promise<ApiResponse<DictItem[]>>
}
