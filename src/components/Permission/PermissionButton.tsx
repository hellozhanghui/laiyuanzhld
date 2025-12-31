import React from 'react'
import { Button, ButtonProps } from 'antd'
import { usePermissionGuard } from '@/hooks/usePermissions'

interface PermissionButtonProps extends ButtonProps {
  /** 需要的权限，可以是单个权限或权限数组 */
  permission: string | string[]
  /** 无权限时的提示文本 */
  noPermissionText?: string
  /** 无权限时是否禁用按钮 */
  disableOnNoPermission?: boolean
}

/**
 * 带权限控制的按钮组件
 */
const PermissionButton: React.FC<PermissionButtonProps> = ({
  permission,
  noPermissionText = '无权限',
  disableOnNoPermission = true,
  children,
  ...buttonProps
}) => {
  const hasAccess = usePermissionGuard(permission)

  if (!hasAccess && !disableOnNoPermission) {
    return null
  }

  return (
    <Button
      {...buttonProps}
      disabled={!hasAccess && disableOnNoPermission}
      title={!hasAccess ? noPermissionText : buttonProps.title}
    >
      {children}
    </Button>
  )
}

export default PermissionButton

