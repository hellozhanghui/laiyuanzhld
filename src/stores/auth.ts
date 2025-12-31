import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User } from '@/api/types'

// 认证状态接口
interface AuthState {
  // 用户信息
  user: User | null
  token: string | null
  permissions: string[] // 权限代码数组

  // 方法
  login: (token: string, user: User, permissions: string[]) => void
  logout: () => void
  updateUser: (user: Partial<User>) => void
  hasPermission: (permissionCode: string) => boolean
  hasAnyPermission: (permissionCodes: string[]) => boolean
}

// 创建认证store
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // 初始状态
      user: null,
      token: null,
      permissions: [],

      // 登录
      login: (token: string, user: User, permissions: string[]) => {
        set({
          token,
          user,
          permissions,
        })
      },

      // 登出
      logout: () => {
        set({
          user: null,
          token: null,
          permissions: [],
        })
      },

      // 更新用户信息
      updateUser: (userData: Partial<User>) => {
        const { user } = get()
        if (user) {
          set({
            user: { ...user, ...userData },
          })
        }
      },

      // 检查权限
      hasPermission: (permissionCode: string) => {
        const { permissions } = get()
        if (permissions.includes('*:*') || permissions.includes('super_admin')) return true
        return permissions.includes(permissionCode)
      },

      // 检查是否有任意一个权限
      hasAnyPermission: (permissionCodes: string[]) => {
        const { permissions } = get()
        if (permissions.includes('*:*') || permissions.includes('super_admin')) return true
        return permissions.some(p => permissionCodes.includes(p))
      },
    }),
    {
      name: 'auth-storage', // 本地存储的key
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        permissions: state.permissions,
      }),
    }
  )
)
