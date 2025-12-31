import React from 'react'
import { usePermissionGuard } from '@/hooks/usePermissions'

interface PermissionGuardProps {
  /** 需要的权限，可以是单个权限或权限数组 */
  permission: string | string[]
  /** 有权限时渲染的内容 */
  children: React.ReactNode
  /** 无权限时渲染的内容 */
  fallback?: React.ReactNode
  /** 是否显示无权限提示 */
  showFallback?: boolean
}

/**
 * 权限守卫组件
 * 根据用户权限控制内容的显示
 */
const PermissionGuard: React.FC<PermissionGuardProps> = ({
  permission,
  children,
  fallback,
  showFallback = true
}) => {
  const hasAccess = usePermissionGuard(permission)

  if (hasAccess) {
    return <>{children}</>
  }

  if (showFallback && fallback) {
    return <>{fallback}</>
  }

  return null
}

export default PermissionGuard

