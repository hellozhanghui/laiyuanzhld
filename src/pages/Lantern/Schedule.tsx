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
  List,
  Avatar,
  Divider
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import LanternAPI from '@/api/lantern'

const { Option } = Select
const { TextArea } = Input

interface ScheduleRule {
  id: string
  name: string
  type: 'daily' | 'weekly' | 'holiday' | 'custom'
  timeRange: [string, string]
  brightness: number
  color: string
  enabled: boolean
  daysOfWeek?: number[]
  startDate?: string
  endDate?: string
  description: string
  targetGroups?: string[] // 目标分组ID列表
}

interface Schedule {
  id: string
  name: string
  description: string
  rules: ScheduleRule[]
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
  targetGroups?: string[] // 策略适用的分组
}

const LanternSchedule: React.FC = () => {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [groups, setGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null)
  const [executeModalVisible, setExecuteModalVisible] = useState(false)
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null)
  const [executeLoading, setExecuteLoading] = useState(false)
  const [form] = Form.useForm()
  const [executeForm] = Form.useForm()

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // 并行加载策略和分组数据
        const [schedulesRes, groupsRes] = await Promise.all([
          LanternAPI.getSchedules(),
          LanternAPI.getGroups()
        ])

        const list: any[] = schedulesRes?.data || []
        const groupsList: any[] = groupsRes?.data || []
        setGroups(groupsList)

        // 加载每个策略的规则
        const withRules: Schedule[] = await Promise.all(list.map(async (s: any) => {
          const r = await LanternAPI.getScheduleRules(s.id)
          const rules = (r?.data || []).map((rule: any) => ({
            id: rule.id,
            name: rule.name || '',
            type: rule.type,
            timeRange: [rule.start_time, rule.end_time],
            brightness: rule.brightness ?? 0,
            color: rule.color || '#FFD700',
            enabled: rule.enabled === 1,
            daysOfWeek: rule.days_of_week ? JSON.parse(rule.days_of_week) : undefined,
            startDate: rule.start_date || undefined,
            endDate: rule.end_date || undefined,
            description: rule.description || '',
            targetGroups: rule.target_groups ? JSON.parse(rule.target_groups) : []
          }))
          return {
            id: s.id,
            name: s.name,
            description: s.description,
            status: s.status,
            createdAt: s.createdAt,
            updatedAt: s.updatedAt,
            rules,
            targetGroups: s.target_groups ? JSON.parse(s.target_groups) : []
          } as Schedule
        }))
        setSchedules(withRules)
      } catch (e) {
        message.error('加载策略失败')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleAdd = () => {
    setEditingSchedule(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (record: Schedule) => {
    setEditingSchedule(record)
    form.setFieldsValue({
      ...record,
      rules: record.rules.map(rule => ({
        ...rule,
        timeRange: [dayjs(rule.timeRange[0], 'HH:mm'), dayjs(rule.timeRange[1], 'HH:mm')]
      }))
    })
    setModalVisible(true)
  }

  const handleDelete = (id: string) => {
    setSchedules(schedules.filter(s => s.id !== id))
    message.success('策略已删除（示例，后端删除接口可后续补充）')
  }

  const handleToggleStatus = (id: string) => {
    setSchedules(schedules.map(s => s.id === id ? { ...s, status: s.status === 'active' ? 'inactive' : 'active' } : s))
  }

  const handleSubmit = async () => {
    try {
      await form.validateFields()
      message.success('保存成功（示例，后端保存接口可后续补充）')
      setModalVisible(false)
    } catch (error) {}
  }

  const handleExecuteSchedule = (schedule: Schedule) => {
    setSelectedSchedule(schedule)
    setExecuteModalVisible(true)
    executeForm.resetFields()
  }

  const handleExecuteSubmit = async () => {
    if (!selectedSchedule) return

    try {
      const values = await executeForm.validateFields()
      setExecuteLoading(true)

      const res: any = await LanternAPI.executeSchedule(selectedSchedule.id, {
        targetGroups: values.targetGroups,
        operator: 'admin'
      })

      if (res.success) {
        message.success('策略执行成功')
        setExecuteModalVisible(false)
      } else {
        message.error(res.message || '策略执行失败')
      }
    } catch (error) {
      message.error('策略执行失败')
      console.error('策略执行失败:', error)
    } finally {
      setExecuteLoading(false)
    }
  }

  const columns = [
    {
      title: '策略名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <strong>{text}</strong>
    },
    {
      title: '规则数量',
      dataIndex: 'rules',
      key: 'rules',
      render: (rules: ScheduleRule[]) => (
        <Tag color="blue">{rules.length} 条规则</Tag>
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
      render: (_: any, record: Schedule) => (
        <Space size="middle">
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Button
            type="link"
            icon={<PlayCircleOutlined />}
            onClick={() => handleExecuteSchedule(record)}
            disabled={record.status !== 'active' || record.rules.length === 0}
          >
            执行
          </Button>
          <Button type="link" icon={record.status === 'active' ? <PauseCircleOutlined /> : <PlayCircleOutlined />} onClick={() => handleToggleStatus(record.id)}>
            {record.status === 'active' ? '禁用' : '启用'}
          </Button>
          <Popconfirm title="确定删除该策略？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const activeSchedules = schedules.filter(s => s.status === 'active').length
  const totalRules = schedules.reduce((sum, s) => sum + s.rules.length, 0)

  return (
    <div style={{ padding: '24px' }}>
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}><Card><Statistic title="总策略数" value={schedules.length} prefix={<SettingOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="启用策略" value={activeSchedules} valueStyle={{ color: '#3f8600' }} /></Card></Col>
        <Col span={6}><Card><Statistic title="总规则数" value={totalRules} prefix={<ClockCircleOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="平均规则数" value={schedules.length>0?Math.round(totalRules/schedules.length):0} prefix={<CalendarOutlined />} /></Card></Col>
      </Row>

      <Card title="迎宾灯笼定时策略" extra={<Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增策略</Button>}>
        <Table
          columns={columns}
          dataSource={schedules}
          rowKey="id"
          loading={loading}
          expandable={{
            expandedRowRender: (record) => (
              <div style={{ padding: '16px' }}>
                <h4>策略规则</h4>
                <List
                  dataSource={record.rules}
                  renderItem={(rule) => (
                    <List.Item>
                      <List.Item.Meta
                        avatar={<Avatar icon={<ClockCircleOutlined />} />}
                        title={rule.name || '规则'}
                        description={
                          <Space direction="vertical" size="small">
                            <div>时间: {rule.timeRange[0]} - {rule.timeRange[1]}</div>
                            <div>亮度: {rule.brightness}% | 颜色: {rule.color}</div>
                            <div>类型: {rule.type}</div>
                            <Tag color={rule.enabled ? 'green' : 'red'}>{rule.enabled ? '启用' : '禁用'}</Tag>
                          </Space>
                        }
                      />
                    </List.Item>
                  )}
                />
              </div>
            )
          }}
          pagination={{ showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条记录` }}
        />
      </Card>

      <Modal title={editingSchedule ? '编辑策略' : '新增策略'} open={modalVisible} onOk={handleSubmit} onCancel={() => setModalVisible(false)} width={800}>
        <Form form={form} layout="vertical" initialValues={{ status: 'active', rules: [{ name: '默认规则', type: 'daily', timeRange: [dayjs('18:00','HH:mm'), dayjs('06:00','HH:mm')], brightness: 80, color: '#FFD700', enabled: true, description: '' }] }}>
          <Form.Item name="name" label="策略名称" rules={[{ required: true, message: '请输入策略名称' }]}>
            <Input placeholder="请输入策略名称" />
          </Form.Item>
          <Form.Item name="description" label="策略描述" rules={[{ required: true, message: '请输入策略描述' }]}>
            <TextArea rows={3} placeholder="请输入策略描述" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select>
              <Option value="active">启用</Option>
              <Option value="inactive">禁用</Option>
            </Select>
          </Form.Item>
          <Form.Item name="targetGroups" label="适用分组">
            <Select mode="multiple" placeholder="请选择适用的分组">
              {groups.map(group => (
                <Option key={group.id} value={group.id}>
                  {group.name} ({group.type})
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Divider>策略规则</Divider>
          {/* 规则表单（保留前端结构，后端保存接口后续补充） */}
        </Form>
      </Modal>

      {/* 策略执行弹窗 */}
      <Modal
        title={`执行策略: ${selectedSchedule?.name}`}
        open={executeModalVisible}
        onOk={handleExecuteSubmit}
        onCancel={() => setExecuteModalVisible(false)}
        confirmLoading={executeLoading}
        width={600}
      >
        <Form form={executeForm} layout="vertical">
          <Form.Item
            name="targetGroups"
            label="选择要执行的分组"
            rules={[{ required: true, message: '请选择要执行的分组' }]}
          >
            <Select mode="multiple" placeholder="请选择要应用策略的分组">
              {groups.map(group => (
                <Option key={group.id} value={group.id}>
                  {group.name} ({group.type})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <div style={{
            padding: '12px',
            backgroundColor: '#f6ffed',
            borderRadius: '6px',
            border: '1px solid #b7eb8f',
            color: '#389e0d'
          }}>
            <strong>执行说明：</strong>
            <ul style={{ margin: '8px 0 0 0', paddingLeft: '20px' }}>
              <li>将根据策略规则对选定分组内的所有控制器进行开关控制</li>
              <li>规则包括时间范围、亮度、颜色等设置</li>
              <li>执行过程中可能需要较长时间，请耐心等待</li>
            </ul>
          </div>
        </Form>
      </Modal>
    </div>
  )
}

export default LanternSchedule
