import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'

// 扩展dayjs插件
dayjs.extend(utc)
dayjs.extend(timezone)

// 中国时区常量
export const CHINA_TIMEZONE = 'Asia/Shanghai'

/**
 * 获取当前中国时区时间
 * @returns 中国时区的当前时间
 */
export const getChinaTime = (): dayjs.Dayjs => {
  return dayjs().tz(CHINA_TIMEZONE)
}

/**
 * 获取中国时区的ISO字符串
 * @returns 中国时区的ISO时间字符串
 */
export const getChinaTimeISO = (): string => {
  return getChinaTime().toISOString()
}

/**
 * 将时间转换为中国时区
 * @param date 要转换的时间
 * @returns 中国时区的时间
 */
export const toChinaTime = (date: string | Date | dayjs.Dayjs): dayjs.Dayjs => {
  return dayjs(date).tz(CHINA_TIMEZONE)
}

/**
 * 格式化中国时区时间
 * @param date 要格式化的时间
 * @param format 格式字符串，默认为 'YYYY-MM-DD HH:mm:ss'
 * @returns 格式化后的时间字符串
 */
export const formatChinaTime = (date: string | Date | dayjs.Dayjs, format = 'YYYY-MM-DD HH:mm:ss'): string => {
  return toChinaTime(date).format(format)
}

/**
 * 获取中国时区的相对时间
 * @param date 要计算的时间
 * @returns 相对时间字符串
 */
export const getChinaRelativeTime = (date: string | Date | dayjs.Dayjs): string => {
  return toChinaTime(date).fromNow()
}

/**
 * 检查时间是否在中国时区的今天
 * @param date 要检查的时间
 * @returns 是否在今天
 */
export const isChinaToday = (date: string | Date | dayjs.Dayjs): boolean => {
  const chinaTime = toChinaTime(date)
  const chinaNow = getChinaTime()
  return chinaTime.format('YYYY-MM-DD') === chinaNow.format('YYYY-MM-DD')
}

/**
 * 获取中国时区的开始时间（00:00:00）
 * @param date 日期，默认为今天
 * @returns 中国时区的开始时间
 */
export const getChinaStartOfDay = (date?: string | Date | dayjs.Dayjs): dayjs.Dayjs => {
  const targetDate = date ? toChinaTime(date) : getChinaTime()
  return targetDate.startOf('day')
}

/**
 * 获取中国时区的结束时间（23:59:59）
 * @param date 日期，默认为今天
 * @returns 中国时区的结束时间
 */
export const getChinaEndOfDay = (date?: string | Date | dayjs.Dayjs): dayjs.Dayjs => {
  const targetDate = date ? toChinaTime(date) : getChinaTime()
  return targetDate.endOf('day')
}

/**
 * 获取中国时区的日期范围
 * @param startDate 开始日期
 * @param endDate 结束日期
 * @returns 中国时区的日期范围
 */
export const getChinaDateRange = (startDate: string | Date | dayjs.Dayjs, endDate: string | Date | dayjs.Dayjs) => {
  return {
    start: getChinaStartOfDay(startDate),
    end: getChinaEndOfDay(endDate)
  }
}

/**
 * 获取中国时区的当前时间戳（毫秒）
 * @returns 中国时区的时间戳
 */
export const getChinaTimestamp = (): number => {
  return getChinaTime().valueOf()
}

/**
 * 将时间戳转换为中国时区时间
 * @param timestamp 时间戳（毫秒）
 * @returns 中国时区的时间
 */
export const timestampToChinaTime = (timestamp: number): dayjs.Dayjs => {
  return dayjs(timestamp).tz(CHINA_TIMEZONE)
}

/**
 * 获取中国时区的周几
 * @param date 日期，默认为今天
 * @returns 周几（0-6，0为周日）
 */
export const getChinaWeekday = (date?: string | Date | dayjs.Dayjs): number => {
  const targetDate = date ? toChinaTime(date) : getChinaTime()
  return targetDate.day()
}

/**
 * 获取中国时区的月份
 * @param date 日期，默认为今天
 * @returns 月份（1-12）
 */
export const getChinaMonth = (date?: string | Date | dayjs.Dayjs): number => {
  const targetDate = date ? toChinaTime(date) : getChinaTime()
  return targetDate.month() + 1
}

/**
 * 获取中国时区的年份
 * @param date 日期，默认为今天
 * @returns 年份
 */
export const getChinaYear = (date?: string | Date | dayjs.Dayjs): number => {
  const targetDate = date ? toChinaTime(date) : getChinaTime()
  return targetDate.year()
}

/**
 * 时间工具类，提供统一的中国时区时间处理
 */
export class ChinaTimeUtils {
  /**
   * 获取当前中国时区时间
   */
  static now(): dayjs.Dayjs {
    return getChinaTime()
  }

  /**
   * 获取当前中国时区时间的ISO字符串
   */
  static nowISO(): string {
    return getChinaTimeISO()
  }

  /**
   * 获取当前中国时区时间戳
   */
  static nowTimestamp(): number {
    return getChinaTimestamp()
  }

  /**
   * 格式化时间
   */
  static format(date: string | Date | dayjs.Dayjs, format = 'YYYY-MM-DD HH:mm:ss'): string {
    return formatChinaTime(date, format)
  }

  /**
   * 转换为中国时区
   */
  static toChina(date: string | Date | dayjs.Dayjs): dayjs.Dayjs {
    return toChinaTime(date)
  }

  /**
   * 获取相对时间
   */
  static fromNow(date: string | Date | dayjs.Dayjs): string {
    return getChinaRelativeTime(date)
  }

  /**
   * 检查是否今天
   */
  static isToday(date: string | Date | dayjs.Dayjs): boolean {
    return isChinaToday(date)
  }

  /**
   * 获取日期范围
   */
  static getDateRange(startDate: string | Date | dayjs.Dayjs, endDate: string | Date | dayjs.Dayjs) {
    return getChinaDateRange(startDate, endDate)
  }
}

export default ChinaTimeUtils
