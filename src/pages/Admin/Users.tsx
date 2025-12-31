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
  Dropdown,
  Avatar,
  Tooltip,
  Typography
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  UserOutlined,
  KeyOutlined,
  TeamOutlined,
  MoreOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { getUsers, createUser, updateUser, deleteUser, resetUserPassword, updateUserStatus, type UserWithOrg } from '@/api/users'
import { getOrganizations, type Organization } from '@/api/organizations'
import UserForm from './components/UserForm'
import RoleAssignment from './components/RoleAssignment'

const { Title } = Typography

const UserManagement: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [users, setUsers] = useState<UserWithOrg[]>([])
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [searchForm, setSearchForm] = useState({
    keyword: '',
    status: '' as 'active' | 'inactive' | '',
    orgId: ''
  })

  // 模态框状态
  const [userModalVisible, setUserModalVisible] = useState(false)
  const [roleModalVisible, setRoleModalVisible] = useState(false)
  const [editingUser, setEditingUser] = useState<UserWithOrg | null>(null)
  const [selectedUser, setSelectedUser] = useState<UserWithOrg | null>(null)

  // 表单引用
  const userFormRef = useRef<any>()
  const roleFormRef = useRef<any>()

  // 获取用户列表
  const fetchUsers = async (params = {}) => {
    setLoading(true)
    try {
      const response = await getUsers({
        page: pagination.current,
        size: pagination.pageSize,
        keyword: searchForm.keyword || undefined,
        status: searchForm.status === '' ? undefined : searchForm.status,
        orgId: searchForm.orgId || undefined,
        ...params
      })

      if (response.success) {
        setUsers(response.data.list)
        setPagination(prev => ({
          ...prev,
          total: response.data.total
        }))
      }
    } catch (error) {
      message.error('获取用户列表失败')
    } finally {
      setLoading(false)
    }
  }

  // 获取组织列表
  const fetchOrganizations = async () => {
    try {
      const response = await getOrganizations()
      if (response.success) {
        setOrganizations(response.data)
      }
    } catch (error) {
      message.error('获取组织列表失败')
    }
  }

  useEffect(() => {
    fetchUsers()
    fetchOrganizations()
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [pagination.current, pagination.pageSize, searchForm])

  // 搜索
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }))
    fetchUsers()
  }

  // 重置搜索
  const handleReset = () => {
    setSearchForm({
      keyword: '',
      status: '',
      orgId: ''
    })
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  // 添加用户
  const handleAddUser = () => {
    setEditingUser(null)
    setUserModalVisible(true)
  }

  // 编辑用户
  const handleEditUser = (user: UserWithOrg) => {
    setEditingUser(user)
    setUserModalVisible(true)
  }

  // 删除用户
  const handleDeleteUser = async (user: UserWithOrg) => {
    try {
      const response = await deleteUser(user.id)
      if (response.success) {
        message.success('删除用户成功')
        fetchUsers()
      }
    } catch (error) {
      message.error('删除用户失败')
    }
  }



  // 重置密码
  const handleResetPassword = async (user: UserWithOrg) => {
    try {
      const response = await resetUserPassword(user.id, '123456') // 默认密码
      if (response.success) {
        message.success('密码重置成功')
      }
    } catch (error) {
      message.error('密码重置失败')
    }
  }

  // 分配角色
  const handleAssignRoles = (user: UserWithOrg) => {
    setSelectedUser(user)
    setRoleModalVisible(true)
  }

  // 更新用户状态
  const handleUpdateStatus = async (user: UserWithOrg, status: 'active' | 'inactive') => {
    try {
      const response = await updateUserStatus(user.id, status)
      if (response.success) {
        message.success('状态更新成功')
        fetchUsers()
      }
    } catch (error) {
      message.error('状态更新失败')
    }
  }

  // 提交用户表单
  const handleUserSubmit = async (values: any) => {
    try {
      let response
      if (editingUser) {
        response = await updateUser(editingUser.id, values)
      } else {
        response = await createUser(values)
      }

      if (response.success) {
        message.success(editingUser ? '更新用户成功' : '创建用户成功')
        setUserModalVisible(false)
        fetchUsers()
      }
    } catch (error) {
      message.error(editingUser ? '更新用户失败' : '创建用户失败')
    }
  }

  // 表格列配置
  const columns: ColumnsType<UserWithOrg> = [
    {
      title: '头像',
      dataIndex: 'avatar',
      width: 80,
      render: (avatar, record) => (
        <Avatar src={avatar} icon={<UserOutlined />}>
          {record.realName.charAt(0)}
        </Avatar>
      )
    },
    {
      title: '用户名',
      dataIndex: 'username',
      width: 120,
      ellipsis: true
    },
    {
      title: '姓名',
      dataIndex: 'realName',
      width: 120,
      ellipsis: true
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      width: 200,
      ellipsis: true
    },
    {
      title: '手机',
      dataIndex: 'phone',
      width: 130,
      ellipsis: true
    },
    {
      title: '组织',
      dataIndex: 'orgName',
      width: 150,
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
      dataIndex: 'createdAt',
      width: 160,
      render: (date) => new Date(date).toLocaleString(),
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
              onClick={() => handleEditUser(record)}
            />
          </Tooltip>
          <Tooltip title="分配角色">
            <Button
              type="text"
              size="small"
              icon={<TeamOutlined />}
              onClick={() => handleAssignRoles(record)}
            />
          </Tooltip>
          <Dropdown
            menu={{
              items: [
                {
                  key: 'reset-password',
                  icon: <KeyOutlined />,
                  label: '重置密码',
                  onClick: () => handleResetPassword(record)
                },
                {
                  key: 'toggle-status',
                  label: record.status === 'active' ? '禁用用户' : '启用用户',
                  onClick: () => handleUpdateStatus(record, record.status === 'active' ? 'inactive' : 'active')
                },
                {
                  type: 'divider'
                },
                {
                  key: 'delete',
                  icon: <DeleteOutlined />,
                  label: '删除用户',
                  danger: true,
                  onClick: () => handleDeleteUser(record)
                }
              ]
            }}
            trigger={['click']}
          >
            <Button type="text" size="small" icon={<MoreOutlined />} />
          </Dropdown>
        </Space>
      )
    }
  ]

  return (
    <div>
      <Card>
        <Title level={3}>用户管理</Title>

        {/* 搜索表单 */}
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder="搜索用户名、姓名、邮箱"
              prefix={<SearchOutlined />}
              value={searchForm.keyword}
              onChange={(e) => setSearchForm(prev => ({ ...prev, keyword: e.target.value }))}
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
            <Select
              placeholder="选择组织"
              value={searchForm.orgId}
              onChange={(value) => setSearchForm(prev => ({ ...prev, orgId: value }))}
              style={{ width: 150 }}
              allowClear
              showSearch
              optionFilterProp="children"
            >
              {organizations.map(org => (
                <Select.Option key={org.id} value={org.id}>
                  {org.name}
                </Select.Option>
              ))}
            </Select>
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
              搜索
            </Button>
            <Button icon={<ReloadOutlined />} onClick={handleReset}>
              重置
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddUser}>
              添加用户
            </Button>
          </Space>
        </div>

        {/* 用户列表 */}
        <Table
          columns={columns}
          dataSource={users}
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

      {/* 用户表单模态框 */}
      <Modal
        title={editingUser ? '编辑用户' : '添加用户'}
        open={userModalVisible}
        onCancel={() => setUserModalVisible(false)}
        footer={null}
        width={600}
        destroyOnClose
      >
        <UserForm
          ref={userFormRef}
          user={editingUser}
          organizations={organizations}
          onSubmit={handleUserSubmit}
          onCancel={() => setUserModalVisible(false)}
        />
      </Modal>

      {/* 角色分配模态框 */}
      <Modal
        title={`分配角色 - ${selectedUser?.realName}`}
        open={roleModalVisible}
        onCancel={() => setRoleModalVisible(false)}
        footer={null}
        width={600}
        destroyOnClose
      >
        <RoleAssignment
          ref={roleFormRef}
          user={selectedUser}
          onCancel={() => setRoleModalVisible(false)}
          onSuccess={() => {
            setRoleModalVisible(false)
            fetchUsers()
          }}
        />
      </Modal>
    </div>
  )
}

export default UserManagement
