import React, { forwardRef, useState, useEffect } from 'react'
import { Transfer, Button, Space, message } from 'antd'
import { getUserRoles, getRoles } from '@/api/permissions'
import { setUserRoles } from '@/api/users'
import type { UserWithOrg } from '@/api/users'

interface Role {
  id: string
  name: string
  description: string
  status: 'active' | 'inactive'
}

interface RoleAssignmentProps {
  user?: UserWithOrg | null
  onCancel: () => void
  onSuccess: () => void
}

const RoleAssignment = forwardRef<any, RoleAssignmentProps>(({
  user,
  onCancel,
  onSuccess
}, ref) => {
  const [loading, setLoading] = useState(false)
  const [roles, setRoles] = useState<Role[]>([])
  const [targetKeys, setTargetKeys] = useState<string[]>([])

  // 获取所有角色
  const fetchRoles = async () => {
    try {
      const response = await getRoles()
      if (response.success) {
        setRoles(response.data.list || [])
      }
    } catch (error) {
      message.error('获取角色列表失败')
    }
  }

  // 获取用户角色
  const fetchUserRoles = async () => {
    if (!user) return

    try {
      const response = await getUserRoles(user.id)
      if (response.success) {
        const roleIds = response.data.map((role: Role) => role.id)
        setTargetKeys(roleIds)
      }
    } catch (error) {
      message.error('获取用户角色失败')
    }
  }

  useEffect(() => {
    fetchRoles()
  }, [])

  useEffect(() => {
    if (user) {
      fetchUserRoles()
    }
  }, [user])

  const handleSubmit = async () => {
    if (!user) return

    setLoading(true)
    try {
      const response = await setUserRoles({
        userId: user.id,
        roleIds: targetKeys
      })

      if (response.success) {
        message.success('角色分配成功')
        onSuccess()
      }
    } catch (error) {
      message.error('角色分配失败')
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

  // Transfer组件的数据源
  const dataSource = roles.map(role => ({
    key: role.id,
    title: role.name,
    description: role.description,
    disabled: role.status === 'inactive'
  }))

  return (
    <div>
      <Transfer
        dataSource={dataSource}
        titles={['可选角色', '已选角色']}
        targetKeys={targetKeys}
        onChange={handleChange}
        render={(item) => (
          <div>
            <div style={{ fontWeight: 'bold' }}>{item.title}</div>
            <div style={{ fontSize: '12px', color: '#999' }}>{item.description}</div>
          </div>
        )}
        listStyle={{
          width: 250,
          height: 300,
        }}
        locale={{
          itemUnit: '项',
          itemsUnit: '项',
          searchPlaceholder: '搜索角色'
        }}
        showSearch
      />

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

RoleAssignment.displayName = 'RoleAssignment'

export default RoleAssignment
