import dayjs from 'dayjs'
import { formatChinaTime, getChinaTime, toChinaTime, getChinaRelativeTime } from './timezone'

/**
 * 格式化日期时间（中国时区）
 * @param date 日期
 * @param format 格式
 * @returns 格式化后的日期字符串
 */
export const formatDateTime = (date: string | Date, format = 'YYYY-MM-DD HH:mm:ss'): string => {
  return formatChinaTime(date, format)
}

/**
 * 格式化日期（中国时区）
 * @param date 日期
 * @returns 格式化后的日期字符串
 */
export const formatDate = (date: string | Date): string => {
  return formatChinaTime(date, 'YYYY-MM-DD')
}

/**
 * 格式化时间（中国时区）
 * @param date 日期
 * @returns 格式化后的时间字符串
 */
export const formatTime = (date: string | Date): string => {
  return formatChinaTime(date, 'HH:mm:ss')
}

/**
 * 获取相对时间（中国时区）
 * @param date 日期
 * @returns 相对时间字符串
 */
export const getRelativeTime = (date: string | Date): string => {
  return getChinaRelativeTime(date)
}

/**
 * 获取当前时间（中国时区）
 * @returns 当前中国时区时间
 */
export const getCurrentTime = (): dayjs.Dayjs => {
  return getChinaTime()
}

/**
 * 获取当前时间字符串（中国时区）
 * @param format 格式
 * @returns 当前时间字符串
 */
export const getCurrentTimeString = (format = 'YYYY-MM-DD HH:mm:ss'): string => {
  return getChinaTime().format(format)
}

/**
 * 转换为中国时区时间
 * @param date 日期
 * @returns 中国时区时间
 */
export const toChinaTime = (date: string | Date): dayjs.Dayjs => {
  return toChinaTime(date)
}

/**
 * 防抖函数
 * @param func 要防抖的函数
 * @param wait 等待时间
 * @returns 防抖后的函数
 */
export const debounce = <T extends (...args: any[]) => any>(func: T, wait: number): T => {
  let timeout: NodeJS.Timeout
  return ((...args: any[]) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func.apply(null, args), wait)
  }) as T
}

/**
 * 节流函数
 * @param func 要节流的函数
 * @param wait 等待时间
 * @returns 节流后的函数
 */
export const throttle = <T extends (...args: any[]) => any>(func: T, wait: number): T => {
  let inThrottle: boolean
  return ((...args: any[]) => {
    if (!inThrottle) {
      func.apply(null, args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), wait)
    }
  }) as T
}

/**
 * 深拷贝对象
 * @param obj 要拷贝的对象
 * @returns 拷贝后的对象
 */
export const deepClone = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime()) as unknown as T
  }

  if (obj instanceof Array) {
    return obj.map(item => deepClone(item)) as unknown as T
  }

  if (typeof obj === 'object') {
    const clonedObj = {} as T
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key])
      }
    }
    return clonedObj
  }

  return obj
}

/**
 * 生成唯一ID
 * @returns 唯一ID字符串
 */
export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9)
}

/**
 * 格式化文件大小
 * @param bytes 字节数
 * @returns 格式化后的文件大小
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * 检查是否为移动设备
 * @returns 是否为移动设备
 */
export const isMobile = (): boolean => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
}

/**
 * 检查是否为iOS设备
 * @returns 是否为iOS设备
 */
export const isIOS = (): boolean => {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
}

/**
 * 检查是否为Android设备
 * @returns 是否为Android设备
 */
export const isAndroid = (): boolean => {
  return /Android/.test(navigator.userAgent)
}
