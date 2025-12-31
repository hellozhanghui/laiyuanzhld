// 性能监控工具

interface PerformanceMetrics {
  pageLoadTime: number
  apiResponseTime: number
  renderTime: number
  memoryUsage?: number
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = []
  private startTime: number = 0

  // 开始监控页面加载
  startPageLoad() {
    this.startTime = performance.now()
  }

  // 结束页面加载监控
  endPageLoad(): number {
    const loadTime = performance.now() - this.startTime
    this.recordMetric('pageLoadTime', loadTime)
    return loadTime
  }

  // 监控API请求时间
  async monitorApiCall<T>(apiCall: () => Promise<T>): Promise<T> {
    const startTime = performance.now()
    try {
      const result = await apiCall()
      const responseTime = performance.now() - startTime
      this.recordMetric('apiResponseTime', responseTime)
      return result
    } catch (error) {
      const responseTime = performance.now() - startTime
      this.recordMetric('apiResponseTime', responseTime)
      throw error
    }
  }

  // 监控组件渲染时间
  measureRenderTime(componentName: string, renderFn: () => void) {
    const startTime = performance.now()
    renderFn()
    const renderTime = performance.now() - startTime
    this.recordMetric('renderTime', renderTime)

    if (renderTime > 100) { // 渲染时间超过100ms时警告
      console.warn(`组件 ${componentName} 渲染时间过长: ${renderTime.toFixed(2)}ms`)
    }
  }

  // 记录性能指标
  private recordMetric(type: keyof PerformanceMetrics, value: number) {
    this.metrics.push({
      [type]: value,
    } as PerformanceMetrics)
  }

  // 获取性能报告
  getPerformanceReport(): {
    averagePageLoadTime: number
    averageApiResponseTime: number
    averageRenderTime: number
    totalMetrics: number
  } {
    const pageLoadTimes = this.metrics.map(m => m.pageLoadTime).filter(Boolean)
    const apiResponseTimes = this.metrics.map(m => m.apiResponseTime).filter(Boolean)
    const renderTimes = this.metrics.map(m => m.renderTime).filter(Boolean)

    return {
      averagePageLoadTime: pageLoadTimes.length ?
        pageLoadTimes.reduce((a, b) => a + b, 0) / pageLoadTimes.length : 0,
      averageApiResponseTime: apiResponseTimes.length ?
        apiResponseTimes.reduce((a, b) => a + b, 0) / apiResponseTimes.length : 0,
      averageRenderTime: renderTimes.length ?
        renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length : 0,
      totalMetrics: this.metrics.length,
    }
  }

  // 清理旧数据
  clearOldMetrics() {
    if (this.metrics.length > 100) {
      this.metrics = this.metrics.slice(-50) // 保留最近50条记录
    }
  }
}

// 创建全局性能监控实例
export const performanceMonitor = new PerformanceMonitor()

// React Hook for performance monitoring
export const usePerformanceMonitor = (componentName: string) => {
  const measureRender = (renderFn: () => void) => {
    performanceMonitor.measureRenderTime(componentName, renderFn)
  }

  return { measureRender }
}

// 页面加载性能监控
export const monitorPageLoad = () => {
  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      const loadTime = performanceMonitor.endPageLoad()
      console.log(`页面加载完成，耗时: ${loadTime.toFixed(2)}ms`)
    })
  }
}
