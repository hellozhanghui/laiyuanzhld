import React, { useState, useEffect } from 'react'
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
  Typography,
  Tabs,
  Tree,
  Form,
  Row,
  Col
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  KeyOutlined,
  ReloadOutlined,
  SettingOutlined,
  UserOutlined,
  TeamOutlined
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import {
  getPermissions,
  createPermission,
  updatePermission,
  deletePermission,
  getPermissionModules,
  type Permission
} from '@/api/permissions'

const { Title } = Typography
const { Option } = Select

const PermissionManagement: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [modules, setModules] = useState<string[]>([])
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [searchForm, setSearchForm] = useState({
    search: '',
    module: '',
    status: '' as 'active' | 'inactive' | ''
  })

  // 模态框状态
  const [modalVisible, setModalVisible] = useState(false)
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null)
  const [form] = Form.useForm()

  // 获取权限列表
  const fetchPermissions = async () => {
    setLoading(true)
    try {
      const response = await getPermissions({
        page: pagination.current,
        limit: pagination.pageSize,
        search: searchForm.search,
        module: searchForm.module
      })

      if (response.success) {
        setPermissions(response.data.list)
        setPagination(prev => ({
          ...prev,
          total: response.data.total
        }))
      }
    } catch (error) {
      message.error('获取权限列表失败')
    } finally {
      setLoading(false)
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
    fetchPermissions()
    fetchModules()
  }, [pagination.current, pagination.pageSize, searchForm])

  // 处理搜索
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }))
    fetchPermissions()
  }

  // 重置搜索
  const handleReset = () => {
    setSearchForm({ search: '', module: '', status: '' })
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  // 打开新增/编辑模态框
  const handleOpenModal = (permission?: Permission) => {
    setEditingPermission(permission || null)
    setModalVisible(true)
    if (permission) {
      form.setFieldsValue(permission)
    } else {
      form.resetFields()
    }
  }

  // 关闭模态框
  const handleCloseModal = () => {
    setModalVisible(false)
    setEditingPermission(null)
    form.resetFields()
  }

  // 提交表单
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()

      if (editingPermission) {
        // 更新权限
        await updatePermission(editingPermission.id, values)
        message.success('权限更新成功')
      } else {
        // 创建权限
        await createPermission(values)
        message.success('权限创建成功')
      }

      handleCloseModal()
      fetchPermissions()
    } catch (error) {
      message.error(editingPermission ? '权限更新失败' : '权限创建失败')
    }
  }

  // 删除权限
  const handleDelete = async (id: string) => {
    try {
      await deletePermission(id)
      message.success('权限删除成功')
      fetchPermissions()
    } catch (error) {
      message.error('权限删除失败')
    }
  }

  // 表格列定义
  const columns: ColumnsType<Permission> = [
    {
      title: '权限名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          <KeyOutlined />
          <span>{text}</span>
        </Space>
      )
    },
    {
      title: '权限代码',
      dataIndex: 'code',
      key: 'code',
      render: (text) => <Tag color="blue">{text}</Tag>
    },
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      render: (text) => <Tag color="green">{text}</Tag>
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {status === 'active' ? '启用' : '禁用'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => new Date(text).toLocaleString()
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space>
          <Tooltip title="编辑">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => handleOpenModal(record)}
            />
          </Tooltip>
          <Popconfirm
            title="确定要删除这个权限吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Tooltip title="删除">
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      )
    }
  ]

  // 权限模块配置
  const permissionModules = [
    { key: 'dashboard', name: '仪表板', icon: <SettingOutlined /> },
    { key: 'lantern', name: '迎宾灯笼', icon: <KeyOutlined /> },
    { key: 'assets', name: '资产管理', icon: <TeamOutlined /> },
    { key: 'alarms', name: '告警管理', icon: <UserOutlined /> },
    { key: 'gis', name: 'GIS地图', icon: <SettingOutlined /> },
    { key: 'workorders', name: '工单管理', icon: <TeamOutlined /> },
    { key: 'admin', name: '系统管理', icon: <UserOutlined /> },
    { key: 'mqtt', name: 'MQTT分析', icon: <SettingOutlined /> },
    { key: 'distributed', name: '分布式系统', icon: <TeamOutlined /> },
    { key: 'visualization', name: '数据可视化', icon: <UserOutlined /> }
  ]

  return (
    <div>
      <Card>
        <div style={{ marginBottom: 16 }}>
          <Title level={3}>权限管理</Title>
        </div>

        {/* 搜索表单 */}
        <Card size="small" style={{ marginBottom: 16 }}>
          <Row gutter={16}>
            <Col span={6}>
              <Input
                placeholder="搜索权限名称或代码"
                value={searchForm.search}
                onChange={(e) => setSearchForm(prev => ({ ...prev, search: e.target.value }))}
                prefix={<SearchOutlined />}
                allowClear
              />
            </Col>
            <Col span={4}>
              <Select
                placeholder="选择模块"
                value={searchForm.module}
                onChange={(value) => setSearchForm(prev => ({ ...prev, module: value }))}
                allowClear
                style={{ width: '100%' }}
              >
                {permissionModules.map(module => (
                  <Option key={module.key} value={module.key}>
                    {module.icon} {module.name}
                  </Option>
                ))}
              </Select>
            </Col>
            <Col span={4}>
              <Select
                placeholder="选择状态"
                value={searchForm.status}
                onChange={(value) => setSearchForm(prev => ({ ...prev, status: value }))}
                allowClear
                style={{ width: '100%' }}
              >
                <Option value="active">启用</Option>
                <Option value="inactive">禁用</Option>
              </Select>
            </Col>
            <Col span={6}>
              <Space>
                <Button type="primary" onClick={handleSearch}>
                  搜索
                </Button>
                <Button onClick={handleReset}>
                  重置
                </Button>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => handleOpenModal()}
                >
                  新增权限
                </Button>
              </Space>
            </Col>
          </Row>
        </Card>

        {/* 权限列表 */}
        <Table
          columns={columns}
          dataSource={permissions}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
            onChange: (page, pageSize) => {
              setPagination(prev => ({
                ...prev,
                current: page,
                pageSize: pageSize || 10
              }))
            }
          }}
        />
      </Card>

      {/* 新增/编辑权限模态框 */}
      <Modal
        title={editingPermission ? '编辑权限' : '新增权限'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={handleCloseModal}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            status: 'active',
            module: 'general'
          }}
        >
          <Form.Item
            name="name"
            label="权限名称"
            rules={[{ required: true, message: '请输入权限名称' }]}
          >
            <Input placeholder="请输入权限名称" />
          </Form.Item>

          <Form.Item
            name="code"
            label="权限代码"
            rules={[
              { required: true, message: '请输入权限代码' },
              { pattern: /^[a-z_]+:[a-z_]+$/, message: '权限代码格式：模块:操作，如 dashboard:view' }
            ]}
          >
            <Input placeholder="如：dashboard:view" />
          </Form.Item>

          <Form.Item
            name="module"
            label="所属模块"
            rules={[{ required: true, message: '请选择所属模块' }]}
          >
            <Select placeholder="请选择所属模块">
              {permissionModules.map(module => (
                <Option key={module.key} value={module.key}>
                  {module.icon} {module.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="description"
            label="权限描述"
            rules={[{ required: true, message: '请输入权限描述' }]}
          >
            <Input.TextArea
              placeholder="请输入权限描述"
              rows={3}
            />
          </Form.Item>

          <Form.Item
            name="status"
            label="状态"
            rules={[{ required: true, message: '请选择状态' }]}
          >
            <Select>
              <Option value="active">启用</Option>
              <Option value="inactive">禁用</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default PermissionManagement
