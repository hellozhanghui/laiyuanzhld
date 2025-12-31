import { create } from 'zustand'

// 应用状态接口
interface AppState {
  // 侧边栏状态
  sidebarCollapsed: boolean
  // 主题设置
  theme: 'light' | 'dark'
  // 语言设置
  language: 'zh-CN' | 'en-US'
  // 全局加载状态
  loading: boolean
  // 全局消息
  globalMessage: string | null
  
  // 方法
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setTheme: (theme: 'light' | 'dark') => void
  setLanguage: (language: 'zh-CN' | 'en-US') => void
  setLoading: (loading: boolean) => void
  setGlobalMessage: (message: string | null) => void
}

// 创建应用store
export const useAppStore = create<AppState>((set) => ({
  // 初始状态
  sidebarCollapsed: false,
  theme: 'light',
  language: 'zh-CN',
  loading: false,
  globalMessage: null,
  
  // 切换侧边栏
  toggleSidebar: () => {
    set((state) => ({
      sidebarCollapsed: !state.sidebarCollapsed,
    }))
  },
  
  // 设置侧边栏状态
  setSidebarCollapsed: (collapsed: boolean) => {
    set({ sidebarCollapsed: collapsed })
  },
  
  // 设置主题
  setTheme: (theme: 'light' | 'dark') => {
    set({ theme })
    // 可以在这里添加主题切换的逻辑
    document.documentElement.setAttribute('data-theme', theme)
  },
  
  // 设置语言
  setLanguage: (language: 'zh-CN' | 'en-US') => {
    set({ language })
    // 可以在这里添加语言切换的逻辑
  },
  
  // 设置加载状态
  setLoading: (loading: boolean) => {
    set({ loading })
  },
  
  // 设置全局消息
  setGlobalMessage: (message: string | null) => {
    set({ globalMessage: message })
  },
}))















