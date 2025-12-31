import http from './http'
import { ApiResponse, User, Permission } from './types'

// 登录接口
export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  token: string
  user: User
  permissions: Permission[]
}

export const login = (data: LoginRequest): Promise<ApiResponse<LoginResponse>> => {
  return http.post('/auth/login', data, {
    // @ts-ignore
    suppressErrorMessage: true
  })
}

// 登出接口
export const logout = (): Promise<ApiResponse<void>> => {
  return http.post('/auth/logout')
}

// 获取当前用户信息
export const getCurrentUser = (): Promise<ApiResponse<User>> => {
  return http.get('/auth/me')
}

// 刷新token
export const refreshToken = (): Promise<ApiResponse<{ token: string }>> => {
  return http.post('/auth/refresh')
}

// 修改密码
export interface ChangePasswordRequest {
  oldPassword: string
  newPassword: string
}

export const changePassword = (data: ChangePasswordRequest): Promise<ApiResponse<void>> => {
  return http.post('/auth/change-password', data)
}
