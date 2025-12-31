import React, { useState, useEffect } from 'react'
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Space,
  Tag,
  Popconfirm,
  message,
  Row,
  Col,
  Statistic,
  Tabs,
  Switch
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  BulbOutlined,
  EnvironmentOutlined,
  TeamOutlined,
  DeploymentUnitOutlined
} from '@ant-design/icons'
import LanternAPI from '@/api/lantern'
import StreetGroupControl from '@/components/Lantern/StreetGroupControl'

const { Option } = Select
const { TextArea } = Input

interface LanternGroup {
  id: string
  name: string
  type: 'area' | 'road' | 'landscape' | 'custom'
  description: string
  deviceCount: number
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

const LanternGroups: React.FC = () => {
  const [groups, setGroups] = useState<LanternGroup[]>([])
  const [loading, setLoading] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingGroup, setEditingGroup] = useState<LanternGroup | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        setLoading(true)
        const res: any = await LanternAPI.getGroups()
        const rows: any[] = res?.data || []
        // deviceCount 可由后端聚合提供，这里先缺省为0
        setGroups(rows.map(g => ({
          id: g.id,
          name: g.name,
          type: g.type,
          description: g.description,
          deviceCount: 0,
          status: g.status,
          createdAt: g.createdAt,
          updatedAt: g.updatedAt
        })))
      } catch (e) {
        message.error('加载分组失败')
      } finally {
        setLoading(false)
      }
    }
    fetchGroups()
  }, [])

  const handleAdd = () => {
    setEditingGroup(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (record: LanternGroup) => {
    setEditingGroup(record)
    form.setFieldsValue(record)
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await LanternAPI.deleteGroup(id)
      setGroups(groups.filter(group => group.id !== id))
      message.success('分组删除成功')
    } catch (error) {
      message.error('分组删除失败')
      console.error('删除分组失败:', error)
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      setSubmitLoading(true)

      if (editingGroup) {
        // 编辑分组
        await LanternAPI.updateGroup(editingGroup.id, values)
        setGroups(groups.map(group =>
          group.id === editingGroup.id
            ? { ...group, ...values, updatedAt: new Date().toISOString().split('T')[0] }
            : group
        ))
        message.success('分组更新成功')
      } else {
        // 新增分组
        const result = await LanternAPI.createGroup(values)
        const newGroup: LanternGroup = {
          id: result.data.id,
          ...values,
          deviceCount: 0,
          status: 'active',
          createdAt: new Date().toISOString().split('T')[0],
          updatedAt: new Date().toISOString().split('T')[0]
        }
        setGroups([...groups, newGroup])
        message.success('分组创建成功')
      }

      setModalVisible(false)
    } catch (error) {
      message.error('操作失败')
      console.error('操作失败:', error)
    } finally {
      setSubmitLoading(false)
    }
  }

  const columns = [
    {
      title: '分组名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <strong>{text}</strong>
    },
    {
      title: '分组类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => {
        const typeMap = {
          area: { text: '区域分组', color: 'blue' },
          road: { text: '道路分组', color: 'green' },
          landscape: { text: '景观分组', color: 'orange' },
          custom: { text: '自定义分组', color: 'purple' }
        }
        const config = typeMap[type as keyof typeof typeMap]
        return <Tag color={config.color}>{config.text}</Tag>
      }
    },
    {
      title: '设备数量',
      dataIndex: 'deviceCount',
      key: 'deviceCount',
      render: (count: number) => (
        <Space>
          <BulbOutlined />
          <span>{count}台</span>
        </Space>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {status === 'active' ? '启用' : '禁用'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt'
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: LanternGroup) => (
        <Space size="middle">
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个分组吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const typeOptions = [
    { value: 'area', label: '区域分组' },
    { value: 'road', label: '道路分组' },
    { value: 'landscape', label: '景观分组' },
    { value: 'custom', label: '自定义分组' }
  ]

  const totalDevices = groups.reduce((sum, group) => sum + group.deviceCount, 0)
  const activeGroups = groups.filter(group => group.status === 'active').length

  const tabItems = [
    {
      key: 'groups',
      label: (
        <span>
          <TeamOutlined />
          自定义分组
        </span>
      ),
      children: (
        <div>
          {/* 分组管理表格 */}
          <Card
            title="迎宾灯笼分组管理"
            extra={
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAdd}
              >
                新增分组
              </Button>
            }
          >
            <Table
              columns={columns}
              dataSource={groups}
              rowKey="id"
              loading={loading}
              pagination={{
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total) => `共 ${total} 条记录`
              }}
            />
          </Card>

          {/* 新增/编辑分组弹窗 */}
          <Modal
            title={editingGroup ? '编辑分组' : '新增分组'}
            open={modalVisible}
            onOk={handleSubmit}
            onCancel={() => setModalVisible(false)}
            confirmLoading={submitLoading}
            width={600}
          >
            <Form
              form={form}
              layout="vertical"
              initialValues={{ status: 'active' }}
            >
              <Form.Item
                name="name"
                label="分组名称"
                rules={[{ required: true, message: '请输入分组名称' }]}
              >
                <Input placeholder="请输入分组名称" />
              </Form.Item>

              <Form.Item
                name="type"
                label="分组类型"
                rules={[{ required: true, message: '请选择分组类型' }]}
              >
                <Select placeholder="请选择分组类型">
                  {typeOptions.map(option => (
                    <Option key={option.value} value={option.value}>
                      {option.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                name="description"
                label="分组描述"
                rules={[{ required: true, message: '请输入分组描述' }]}
              >
                <TextArea
                  rows={4}
                  placeholder="请输入分组描述"
                />
              </Form.Item>

              <Form.Item
                name="status"
                label="状态"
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
    },
    {
      key: 'streets',
      label: (
        <span>
          <DeploymentUnitOutlined />
          街道分组控制
        </span>
      ),
      children: <StreetGroupControl />
    }
  ]

  return (
    <div style={{ padding: '24px' }}>
      {/* 统计信息 */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总分组数"
              value={groups.length}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="启用分组"
              value={activeGroups}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总设备数"
              value={totalDevices}
              prefix={<BulbOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均设备数"
              value={groups.length > 0 ? Math.round(totalDevices / groups.length) : 0}
              prefix={<EnvironmentOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* 标签页 */}
      <Card>
        <Tabs defaultActiveKey="groups" items={tabItems} />
      </Card>
    </div>
  )
}

export default LanternGroups
