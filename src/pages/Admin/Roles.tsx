import React, { useState, useEffect, useRef } from 'react'
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Space,
  Modal,
  message,
  Tag,
  Popconfirm,
  Tooltip,
  Typography
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  KeyOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  type Role
} from '@/api/permissions'
import RoleForm from './components/RoleForm'
import PermissionAssignment from './components/PermissionAssignment'

const { Title } = Typography

const RoleManagement: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [roles, setRoles] = useState<Role[]>([])
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [searchForm, setSearchForm] = useState({
    search: '',
    status: '' as 'active' | 'inactive' | ''
  })

  // 模态框状态
  const [roleModalVisible, setRoleModalVisible] = useState(false)
  const [permissionModalVisible, setPermissionModalVisible] = useState(false)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)

  // 表单引用
  const roleFormRef = useRef<any>()
  const permissionFormRef = useRef<any>()

  // 获取角色列表
  const fetchRoles = async () => {
    setLoading(true)
    try {
      const response = await getRoles({
        page: pagination.current,
        limit: pagination.pageSize,
        search: searchForm.search,
        status: searchForm.status === '' ? undefined : searchForm.status
      })

      console.log('API Response:', response)
      console.log('Response Data:', response.data)

      if (response.success) {
        const rolesData = response.data.list || []
        const totalData = response.data.total || 0

        console.log('Roles Data:', rolesData)
        console.log('Total Data:', totalData)

        setRoles(rolesData)
        setPagination(prev => ({
          ...prev,
          total: totalData
        }))

        console.log('State updated - Roles:', rolesData)
        console.log('State updated - Pagination:', { ...pagination, total: totalData })
      }
    } catch (error) {
      console.error('获取角色列表失败:', error)
      message.error('获取角色列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRoles()
  }, [])

  useEffect(() => {
    fetchRoles()
  }, [pagination.current, pagination.pageSize, searchForm])

  // 搜索
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }))
    fetchRoles()
  }

  // 重置搜索
  const handleReset = () => {
    setSearchForm({
      search: '',
      status: ''
    })
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  // 添加角色
  const handleAddRole = () => {
    setEditingRole(null)
    setRoleModalVisible(true)
  }

  // 编辑角色
  const handleEditRole = (role: Role) => {
    setEditingRole(role)
    setRoleModalVisible(true)
  }

  // 删除角色
  const handleDeleteRole = async (role: Role) => {
    try {
      const response = await deleteRole(role.id)
      if (response.success) {
        message.success('删除角色成功')
        fetchRoles()
      }
    } catch (error) {
      message.error('删除角色失败')
    }
  }

  // 分配权限
  const handleAssignPermissions = (role: Role) => {
    setSelectedRole(role)
    setPermissionModalVisible(true)
  }

  // 提交角色表单
  const handleRoleSubmit = async (values: any) => {
    try {
      let response
      if (editingRole) {
        response = await updateRole(editingRole.id, values)
      } else {
        response = await createRole(values)
      }

      if (response.success) {
        message.success(editingRole ? '更新角色成功' : '创建角色成功')
        setRoleModalVisible(false)
        fetchRoles()
      }
    } catch (error) {
      message.error(editingRole ? '更新角色失败' : '创建角色失败')
    }
  }

  // 表格列配置
  const columns: ColumnsType<Role> = [
    {
      title: '角色名称',
      dataIndex: 'name',
      width: 200,
      ellipsis: true
    },
    {
      title: '描述',
      dataIndex: 'description',
      width: 300,
      ellipsis: true
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (status) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {status === 'active' ? '正常' : '禁用'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      width: 160,
      render: (date) => date ? new Date(date).toLocaleString() : '-',
      ellipsis: true
    },
    {
      title: '更新时间',
      dataIndex: 'updated_at',
      width: 160,
      render: (date) => date ? new Date(date).toLocaleString() : '-',
      ellipsis: true
    },
    {
      title: '操作',
      width: 200,
      render: (_, record) => (
        <Space>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEditRole(record)}
            />
          </Tooltip>
          <Tooltip title="分配权限">
            <Button
              type="text"
              size="small"
              icon={<KeyOutlined />}
              onClick={() => handleAssignPermissions(record)}
            />
          </Tooltip>
          <Tooltip title="删除">
            <Popconfirm
              title="确定要删除这个角色吗？"
              description="删除后不可恢复，相关用户的角色权限也会被移除。"
              onConfirm={() => handleDeleteRole(record)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      )
    }
  ]

  return (
    <div>
      <Card>
        <Title level={3}>角色权限管理</Title>

        {/* 搜索表单 */}
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder="搜索角色名称或描述"
              prefix={<SearchOutlined />}
              value={searchForm.search}
              onChange={(e) => setSearchForm(prev => ({ ...prev, search: e.target.value }))}
              style={{ width: 200 }}
            />
            <Select
              placeholder="选择状态"
              value={searchForm.status}
              onChange={(value) => setSearchForm(prev => ({ ...prev, status: value }))}
              style={{ width: 120 }}
              allowClear
            >
              <Select.Option value="active">正常</Select.Option>
              <Select.Option value="inactive">禁用</Select.Option>
            </Select>
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
              搜索
            </Button>
            <Button icon={<ReloadOutlined />} onClick={handleReset}>
              重置
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddRole}>
              添加角色
            </Button>
          </Space>
        </div>

        {/* 角色列表 */}
        <Table
          columns={columns}
          dataSource={roles}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
            onChange: (page, pageSize) => {
              setPagination(prev => ({ ...prev, current: page, pageSize }))
            }
          }}
          scroll={{ x: 800 }}
        />
      </Card>

      {/* 角色表单模态框 */}
      <Modal
        title={editingRole ? '编辑角色' : '添加角色'}
        open={roleModalVisible}
        onCancel={() => setRoleModalVisible(false)}
        footer={null}
        width={600}
        destroyOnClose
      >
        <RoleForm
          ref={roleFormRef}
          role={editingRole}
          onSubmit={handleRoleSubmit}
          onCancel={() => setRoleModalVisible(false)}
        />
      </Modal>

      {/* 权限分配模态框 */}
      <Modal
        title={`分配权限 - ${selectedRole?.name}`}
        open={permissionModalVisible}
        onCancel={() => setPermissionModalVisible(false)}
        footer={null}
        width={800}
        destroyOnClose
      >
        <PermissionAssignment
          ref={permissionFormRef}
          role={selectedRole}
          onCancel={() => setPermissionModalVisible(false)}
          onSuccess={() => {
            setPermissionModalVisible(false)
            fetchRoles()
          }}
        />
      </Modal>
    </div>
  )
}

export default RoleManagement
