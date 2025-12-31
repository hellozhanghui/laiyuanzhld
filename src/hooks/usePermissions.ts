import { useAuthStore } from '@/stores/auth'
import { useMemo } from 'react'

/**
 * 权限检查Hook
 */
export const usePermissions = () => {
  const { permissions, hasPermission, hasAnyPermission } = useAuthStore()

  // 权限检查方法
  const checkPermission = (permissionCode: string): boolean => {
    return hasPermission(permissionCode)
  }

  // 检查是否有任意一个权限
  const checkAnyPermission = (permissionCodes: string[]): boolean => {
    return hasAnyPermission(permissionCodes)
  }

  // 检查是否有所有权限
  const checkAllPermissions = (permissionCodes: string[]): boolean => {
    return permissionCodes.every(code => hasPermission(code))
  }

  // 按模块获取权限
  const getPermissionsByModule = (module: string) => {
    return permissions.filter(p => p.startsWith(`${module}:`))
  }

  // 获取所有权限模块
  const getPermissionModules = () => {
    const modules = new Set(permissions.map(p => p.split(':')[0]))
    return Array.from(modules)
  }

  // 检查是否为管理员
  const isAdmin = () => {
    return hasPermission('super_admin') || hasPermission('users:view')
  }

  // 检查是否为超级管理员
  const isSuperAdmin = useMemo(() => {
    return hasPermission('admin:all')
  }, [hasPermission])

  return {
    permissions,
    checkPermission,
    checkAnyPermission,
    checkAllPermissions,
    getPermissionsByModule,
    getPermissionModules,
    isAdmin,
    isSuperAdmin
  }
}

/**
 * 权限守卫Hook
 */
export const usePermissionGuard = (requiredPermissions: string | string[]) => {
  const { checkPermission, checkAnyPermission } = usePermissions()

  const hasAccess = useMemo(() => {
    if (Array.isArray(requiredPermissions)) {
      return checkAnyPermission(requiredPermissions)
    }
    return checkPermission(requiredPermissions)
  }, [requiredPermissions, checkPermission, checkAnyPermission])

  return hasAccess
}

/**
 * 权限装饰器Hook - 用于组件级别的权限控制
 */
export const usePermissionDecorator = () => {
  const { checkPermission, checkAnyPermission } = usePermissions()

  return {
    // 渲染有权限的内容
    renderWithPermission: (permission: string | string[], children: React.ReactNode) => {
      const hasAccess = Array.isArray(permission)
        ? checkAnyPermission(permission)
        : checkPermission(permission)

      return hasAccess ? children : null
    },

    // 渲染无权限时的替代内容
    renderWithFallback: (
      permission: string | string[],
      children: React.ReactNode,
      fallback?: React.ReactNode
    ) => {
      const hasAccess = Array.isArray(permission)
        ? checkAnyPermission(permission)
        : checkPermission(permission)

      return hasAccess ? children : (fallback || null)
    }
  }
}
