import React, { forwardRef, useState, useEffect } from 'react'
import { Transfer, Button, Space, message, Tree, Card } from 'antd'
import {
  getRolePermissions,
  updateRolePermissions,
  getPermissionModules,
  type PermissionWithAssignment,
  type Role
} from '@/api/permissions'

interface PermissionAssignmentProps {
  role?: Role | null
  onCancel: () => void
  onSuccess: () => void
}

const PermissionAssignment = forwardRef<any, PermissionAssignmentProps>(({
  role,
  onCancel,
  onSuccess
}, ref) => {
  const [loading, setLoading] = useState(false)
  const [permissions, setPermissions] = useState<PermissionWithAssignment[]>([])
  const [modules, setModules] = useState<string[]>([])
  const [selectedModule, setSelectedModule] = useState<string>('')
  const [targetKeys, setTargetKeys] = useState<string[]>([])

  // 获取权限列表
  const fetchPermissions = async () => {
    if (!role) return

    try {
      const response = await getRolePermissions(role.id)
      if (response.success) {
        setPermissions(response.data)
        const assignedIds = response.data
          .filter((p: PermissionWithAssignment) => p.assigned)
          .map((p: PermissionWithAssignment) => p.id)
        setTargetKeys(assignedIds)
      }
    } catch (error) {
      message.error('获取权限列表失败')
    }
  }

  // 获取权限模块列表
  const fetchModules = async () => {
    try {
      const response = await getPermissionModules()
      if (response.success) {
        setModules(response.data)
      }
    } catch (error) {
      message.error('获取权限模块失败')
    }
  }

  useEffect(() => {
    if (role) {
      fetchPermissions()
      fetchModules()
    }
  }, [role])

  const handleSubmit = async () => {
    if (!role) return

    setLoading(true)
    try {
      const response = await updateRolePermissions(role.id, targetKeys)
      if (response.success) {
        message.success('权限分配成功')
        onSuccess()
      }
    } catch (error) {
      message.error('权限分配失败')
    } finally {
      setLoading(false)
    }
  }

  // 暴露方法给父组件
  React.useImperativeHandle(ref, () => ({
    submit: handleSubmit
  }))

  const handleChange = (targetKeys: React.Key[]) => {
    setTargetKeys(targetKeys as string[])
  }

  // 按模块过滤权限
  const filteredPermissions = selectedModule
    ? permissions.filter(p => p.module === selectedModule)
    : permissions

  // Transfer组件的数据源
  const dataSource = filteredPermissions.map(permission => ({
    key: permission.id,
    title: permission.name,
    description: permission.description,
    module: permission.module,
    disabled: permission.status === 'inactive'
  }))

  // 构建模块树
  const moduleTree = modules.map(module => ({
    title: module,
    key: module,
    children: permissions
      .filter(p => p.module === module)
      .map(p => ({
        title: p.name,
        key: `${module}-${p.id}`,
        isLeaf: true
      }))
  }))

  return (
    <div>
      <div style={{ display: 'flex', gap: 16 }}>
        {/* 模块选择 */}
        <Card title="权限模块" size="small" style={{ width: 200 }}>
          <Tree
            treeData={moduleTree}
            selectedKeys={selectedModule ? [selectedModule] : []}
            onSelect={(keys) => {
              if (keys.length > 0) {
                const key = keys[0] as string
                if (modules.includes(key)) {
                  setSelectedModule(key === selectedModule ? '' : key)
                }
              } else {
                setSelectedModule('')
              }
            }}
          />
        </Card>

        {/* 权限分配 */}
        <div style={{ flex: 1 }}>
          <Transfer
            dataSource={dataSource}
            titles={['可选权限', '已选权限']}
            targetKeys={targetKeys}
            onChange={handleChange}
            render={(item) => (
              <div>
                <div style={{ fontWeight: 'bold' }}>{item.title}</div>
                <div style={{ fontSize: '12px', color: '#999' }}>
                  {item.module} • {item.description}
                </div>
              </div>
            )}
            listStyle={{
              width: 300,
              height: 400,
            }}
            locale={{
              itemUnit: '项',
              itemsUnit: '项',
              searchPlaceholder: '搜索权限'
            }}
            showSearch
          />
        </div>
      </div>

      <div style={{ marginTop: 16, textAlign: 'right' }}>
        <Space>
          <Button onClick={onCancel}>
            取消
          </Button>
          <Button type="primary" loading={loading} onClick={handleSubmit}>
            保存
          </Button>
        </Space>
      </div>
    </div>
  )
})

PermissionAssignment.displayName = 'PermissionAssignment'

export default PermissionAssignment
