import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import { message } from 'antd'
import { useAuthStore } from '@/stores/auth'

// 创建axios实例
const http: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
http.interceptors.request.use(
  (config: any) => {
    // 从store获取token
    const token = useAuthStore.getState().token
    if (token) {
      config.headers = {
        ...config.headers,
        Authorization: `Bearer ${token}`,
      }
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
http.interceptors.response.use(
  (response: AxiosResponse) => {
    const { data } = response

    // 如果响应成功但业务状态失败
    if (data && data.success === false) {
      // 允许单个请求通过 config 关闭错误弹窗
      const suppress = (response.config as any)?.suppressErrorMessage
      if (!suppress) {
        message.error(data.message || '请求失败')
      }

      // 处理特定错误码（后端可能返回code字段）
      if (data.code === 401) {
        // 未授权，清除用户信息并跳转到登录页
        useAuthStore.getState().logout()
        window.location.href = '/login'
      }

      return Promise.reject(new Error(data.message || '请求失败'))
    }

    return data
  },
  (error) => {
    // 网络错误处理
    if (error.response) {
      const { status, data } = error.response
      const suppress = (error.config as any)?.suppressErrorMessage

      switch (status) {
        case 401:
          if (!suppress) message.error('登录已过期，请重新登录')
          useAuthStore.getState().logout()
          window.location.href = '/login'
          break
        case 403:
          if (!suppress) message.error('没有权限访问该资源')
          break
        case 404:
          if (!suppress) message.error('请求的资源不存在')
          break
        case 500:
          if (!suppress) message.error('服务器内部错误')
          break
        default:
          if (!suppress) message.error(data?.message || `请求失败 (${status})`)
      }
    } else if (error.request) {
      const suppress = (error.config as any)?.suppressErrorMessage
      if (!suppress) message.error('网络连接失败，请检查网络设置')
    } else {
      const suppress = (error.config as any)?.suppressErrorMessage
      if (!suppress) message.error('请求配置错误')
    }

    return Promise.reject(error)
  }
)

// 导出默认实例
export default http

// 导出类型
export type { AxiosInstance, AxiosRequestConfig, AxiosResponse }
