import React, { useState, useEffect } from 'react'
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  TimePicker,
  Slider,
  ColorPicker,
  Switch,
  Space,
  Tag,
  Popconfirm,
  message,
  Row,
  Col,
  Statistic,
  List,
  Avatar,
  Divider,
  DatePicker,
  Transfer,
  Descriptions,
  Alert,
  Progress
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  BulbOutlined,
  EnvironmentOutlined,
  ThunderboltOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  SyncOutlined,
  PoweroffOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import LanternAPI from '@/api/lantern'

dayjs.extend(customParseFormat)

const { Option } = Select
const { RangePicker } = DatePicker
const { TextArea } = Input

interface RoadSchedule {
  id: string
  name: string
  description: string
  scheduleType: 'daily' | 'weekly' | 'custom'
  startTime: string
  endTime: string
  brightness: number
  color: string
  status: 'active' | 'inactive' | 'disabled'
  startDate?: string
  endDate?: string
  daysOfWeek?: number[]
  targetRoads: string[]
  createdAt: string
  updatedAt: string
  targetRoadCount?: number
  targetRoadNames?: string
}

interface GlobalTimerSettings {
  globalOnTime?: string
  globalOffTime?: string
  globalTimerEnabled: boolean
  globalBrightness: number
  globalColor: string
  skipRoads?: string[]
}

const RoadSchedule: React.FC = () => {
  const [schedules, setSchedules] = useState<RoadSchedule[]>([])
  const [roads, setRoads] = useState<any[]>([])
  const [globalSettings, setGlobalSettings] = useState<GlobalTimerSettings>({
    globalTimerEnabled: false,
    globalBrightness: 80,
    globalColor: '#FFD700'
  })
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [globalModalVisible, setGlobalModalVisible] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<RoadSchedule | null>(null)
  const [executeModalVisible, setExecuteModalVisible] = useState(false)
  const [selectedSchedule, setSelectedSchedule] = useState<RoadSchedule | null>(null)
  const [executeLoading, setExecuteLoading] = useState(false)
  const [globalControlLoading, setGlobalControlLoading] = useState(false)
  const [form] = Form.useForm()
  const [globalForm] = Form.useForm()
  const [executeForm] = Form.useForm()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)

      // 并行获取数据
      const [schedulesRes, roadsRes] = await Promise.all([
        LanternAPI.getRoadSchedules(),
        LanternAPI.getRoads()
      ])

      const scheduleList: any[] = schedulesRes?.data || []
      const roadList: any[] = roadsRes?.data || []

      setRoads(roadList)
      setSchedules(scheduleList.map((s: any) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        scheduleType: s.schedule_type,
        startTime: s.start_time,
        endTime: s.end_time,
        brightness: s.brightness,
        color: s.color,
        status: s.status,
        startDate: s.start_date,
        endDate: s.end_date,
        daysOfWeek: s.days_of_week ? JSON.parse(s.days_of_week) : undefined,
        targetRoads: s.target_road_ids ? s.target_road_ids.split(',') : [],
        targetRoadCount: s.target_road_count || 0,
        targetRoadNames: s.target_road_names || '',
        createdAt: s.created_at,
        updatedAt: s.updated_at
      })))

      // 获取全局定时设置
      try {
        const globalRes = await LanternAPI.getGlobalTimerSettings()
        if (globalRes?.data) {
          setGlobalSettings({
            globalTimerEnabled: globalRes.data.global_timer_enabled === 1,
            globalOnTime: globalRes.data.global_on_time,
            globalOffTime: globalRes.data.global_off_time,
            globalBrightness: globalRes.data.global_brightness || 80,
            globalColor: globalRes.data.global_color || '#FFD700',
            skipRoads: globalRes.data.skip_roads ? JSON.parse(globalRes.data.skip_roads) : []
          })
        }
      } catch (e) {
        console.warn('获取全局定时设置失败:', e)
      }

    } catch (error) {
      message.error('加载数据失败')
      console.error('加载数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    setEditingSchedule(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (record: RoadSchedule) => {
    setEditingSchedule(record)
    form.setFieldsValue({
      ...record,
      timeRange: [dayjs(record.startTime, 'HH:mm'), dayjs(record.endTime, 'HH:mm')],
      dateRange: record.startDate && record.endDate ?
        [dayjs(record.startDate), dayjs(record.endDate)] : undefined,
      daysOfWeek: record.daysOfWeek || [],
      targetRoads: record.targetRoads || []
    })
    setModalVisible(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await LanternAPI.deleteRoadSchedule(id)
      setSchedules(schedules.filter(s => s.id !== id))
      message.success('策略删除成功')
    } catch (error) {
      message.error('策略删除失败')
      console.error('策略删除失败:', error)
    }
  }

  const handleToggleStatus = async (id: string) => {
    const schedule = schedules.find(s => s.id === id)
    if (!schedule) return

    try {
      const newStatus = schedule.status === 'active' ? 'inactive' : 'active'
      await LanternAPI.updateRoadSchedule(id, { status: newStatus })
      setSchedules(schedules.map(s => s.id === id ? { ...s, status: newStatus } : s))
      message.success(`策略已${newStatus === 'active' ? '启用' : '禁用'}`)
    } catch (error) {
      message.error('状态更新失败')
      console.error('状态更新失败:', error)
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      const submitData = {
        ...values,
        startTime: values.timeRange[0].format('HH:mm'),
        endTime: values.timeRange[1].format('HH:mm'),
        startDate: values.dateRange ? values.dateRange[0].format('YYYY-MM-DD') : undefined,
        endDate: values.dateRange ? values.dateRange[1].format('YYYY-MM-DD') : undefined,
        daysOfWeek: values.daysOfWeek?.length > 0 ? JSON.stringify(values.daysOfWeek) : undefined
      }

      if (editingSchedule) {
        await LanternAPI.updateRoadSchedule(editingSchedule.id, submitData)
        message.success('策略更新成功')
      } else {
        await LanternAPI.createRoadSchedule(submitData)
        message.success('策略创建成功')
      }

      setModalVisible(false)
      fetchData()
    } catch (error) {
      message.error('保存失败')
      console.error('保存失败:', error)
    }
  }

  const handleExecuteSchedule = (schedule: RoadSchedule) => {
    setSelectedSchedule(schedule)
    setExecuteModalVisible(true)
    // 预选策略已保存的目标道路
    executeForm.setFieldsValue({
      targetRoads: schedule.targetRoads || []
    })
  }

  const handleExecuteSubmit = async () => {
    if (!selectedSchedule) return

    try {
      const values = await executeForm.validateFields()
      setExecuteLoading(true)

      const res: any = await LanternAPI.executeRoadSchedule(selectedSchedule.id, {
        targetRoads: values.targetRoads,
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

  const handleGlobalSettings = () => {
    globalForm.setFieldsValue(globalSettings)
    setGlobalModalVisible(true)
  }

  const handleGlobalSubmit = async () => {
    try {
      const values = await globalForm.validateFields()
      setGlobalControlLoading(true)

      const submitData = {
        ...values,
        globalTimerEnabled: values.globalTimerEnabled ? 1 : 0
      }

      const res: any = await LanternAPI.updateGlobalTimerSettings(submitData)

      if (res.success) {
        setGlobalSettings({
          ...globalSettings,
          ...values,
          globalTimerEnabled: values.globalTimerEnabled
        })
        message.success('全局定时设置更新成功')
        setGlobalModalVisible(false)
      } else {
        message.error(res.message || '更新失败')
      }
    } catch (error) {
      message.error('更新失败')
      console.error('更新失败:', error)
    } finally {
      setGlobalControlLoading(false)
    }
  }

  const handleGlobalExecute = async (action: 'on' | 'off') => {
    Modal.confirm({
      title: `确认${action === 'on' ? '全局开启' : '全局关闭'}`,
      content: `此操作将${action === 'on' ? '开启' : '关闭'}所有控制器的迎宾灯笼，是否继续？`,
      onOk: async () => {
        try {
          setGlobalControlLoading(true)
          const res: any = await LanternAPI.globalControl({
            action,
            brightness: globalSettings.globalBrightness,
            color: globalSettings.globalColor,
            skipRoads: globalSettings.skipRoads,
            operator: 'admin'
          })

          if (res.success) {
            message.success(res.message)
          } else {
            message.error(res.message || '操作失败')
          }
        } catch (error) {
          message.error('操作失败')
          console.error('操作失败:', error)
        } finally {
          setGlobalControlLoading(false)
        }
      }
    })
  }

  const columns = [
    {
      title: '策略名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <strong>{text}</strong>
    },
    {
      title: '策略类型',
      dataIndex: 'scheduleType',
      key: 'scheduleType',
      render: (type: string) => {
        const typeMap = {
          daily: { text: '每日', color: 'blue' },
          weekly: { text: '每周', color: 'green' },
          custom: { text: '自定义', color: 'purple' }
        }
        const config = typeMap[type as keyof typeof typeMap]
        return <Tag color={config.color}>{config.text}</Tag>
      }
    },
    {
      title: '执行时间',
      key: 'timeRange',
      render: (_: any, record: RoadSchedule) => (
        <Space>
          <ClockCircleOutlined />
          <span>{record.startTime} - {record.endTime}</span>
        </Space>
      )
    },
    {
      title: '亮度/颜色',
      key: 'settings',
      render: (_: any, record: RoadSchedule) => (
        <Space>
          <BulbOutlined />
          <span>{record.brightness}%</span>
          <div style={{
            width: 16,
            height: 16,
            backgroundColor: record.color,
            borderRadius: '50%',
            border: '1px solid #d9d9d9'
          }} />
        </Space>
      )
    },
    {
      title: '目标道路',
      dataIndex: 'targetRoadCount',
      key: 'targetRoadCount',
      render: (count: number, record: RoadSchedule) => (
        <Space direction="vertical" size="small">
          <Tag color="cyan">{count || 0} 条道路</Tag>
          {record.targetRoadNames && (
            <small style={{ color: '#666' }}>
              {record.targetRoadNames.split(',').slice(0, 2).join(', ')}
              {record.targetRoadNames.split(',').length > 2 && '...'}
            </small>
          )}
        </Space>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap = {
          active: { text: '启用', color: 'green' },
          inactive: { text: '禁用', color: 'orange' },
          disabled: { text: '已禁用', color: 'red' }
        }
        const config = statusMap[status as keyof typeof statusMap]
        return <Tag color={config.color}>{config.text}</Tag>
      }
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: RoadSchedule) => (
        <Space size="middle">
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Button
            type="link"
            icon={<PlayCircleOutlined />}
            onClick={() => handleExecuteSchedule(record)}
            disabled={record.status !== 'active'}
          >
            执行
          </Button>
          <Button
            type="link"
            icon={record.status === 'active' ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => handleToggleStatus(record.id)}
          >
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

  return (
    <div style={{ padding: '24px' }}>
      {/* 统计信息 */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic title="总策略数" value={schedules.length} prefix={<SettingOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="启用策略"
              value={activeSchedules}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总道路数"
              value={roads.length}
              prefix={<EnvironmentOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <div style={{ textAlign: 'center' }}>
              <div style={{ marginBottom: '8px', color: '#666' }}>全局定时状态</div>
              <Switch
                checked={globalSettings.globalTimerEnabled}
                onChange={handleGlobalSettings}
                checkedChildren="启用"
                unCheckedChildren="禁用"
                size="small"
              />
              {globalSettings.globalTimerEnabled && (
                <div style={{ marginTop: '8px', fontSize: '12px', color: '#999' }}>
                  {globalSettings.globalOnTime} - {globalSettings.globalOffTime}
                </div>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {/* 全局控制按钮 */}
      <Row style={{ marginBottom: '16px' }}>
        <Col span={24}>
          <Card size="small">
            <Space>
              <Button
                type="primary"
                icon={<PoweroffOutlined />}
                onClick={() => handleGlobalExecute('on')}
                loading={globalControlLoading}
                disabled={roads.length === 0}
              >
                全部开启
              </Button>
              <Button
                danger
                icon={<PoweroffOutlined />}
                onClick={() => handleGlobalExecute('off')}
                loading={globalControlLoading}
                disabled={roads.length === 0}
              >
                全部关闭
              </Button>
              <Button
                icon={<SettingOutlined />}
                onClick={handleGlobalSettings}
              >
                全局定时设置
              </Button>
              <span style={{ color: '#666' }}>
                一键控制所有道路的迎宾灯笼控制器
              </span>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* 主内容区 */}
      <Card title="道路分组定时策略" extra={<Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增策略</Button>}>
        <Table
          columns={columns}
          dataSource={schedules}
          rowKey="id"
          loading={loading}
          expandable={{
            expandedRowRender: (record: RoadSchedule) => (
              <div style={{ padding: '16px' }}>
                <Descriptions title="策略详情" size="small" column={2}>
                  <Descriptions.Item label="策略描述">{record.description}</Descriptions.Item>
                  <Descriptions.Item label="执行时间">{record.startTime} - {record.endTime}</Descriptions.Item>
                  <Descriptions.Item label="亮度设置">{record.brightness}%</Descriptions.Item>
                  <Descriptions.Item label="颜色设置">
                    <Space>
                      <div style={{
                        width: 16,
                        height: 16,
                        backgroundColor: record.color,
                        borderRadius: '50%',
                        border: '1px solid #d9d9d9'
                      }} />
                      {record.color}
                    </Space>
                  </Descriptions.Item>
                  {record.startDate && (
                    <Descriptions.Item label="生效日期">
                      {record.startDate} - {record.endDate}
                    </Descriptions.Item>
                  )}
                  {record.daysOfWeek && record.daysOfWeek.length > 0 && (
                    <Descriptions.Item label="执行星期">
                      <Space>
                        {record.daysOfWeek.map(day => (
                          <Tag key={day}>{['周一', '周二', '周三', '周四', '周五', '周六', '周日'][day - 1]}</Tag>
                        ))}
                      </Space>
                    </Descriptions.Item>
                  )}
                  <Descriptions.Item label="创建时间">{record.createdAt}</Descriptions.Item>
                  <Descriptions.Item label="更新时间">{record.updatedAt}</Descriptions.Item>
                </Descriptions>
              </div>
            )
          }}
          pagination={{ showSizeChanger: true, showQuickJumper: true, showTotal: (t) => `共 ${t} 条记录` }}
        />
      </Card>

      {/* 新增/编辑策略弹窗 */}
      <Modal title={editingSchedule ? '编辑策略' : '新增策略'} open={modalVisible} onOk={handleSubmit} onCancel={() => setModalVisible(false)} width={800}>
        <Form form={form} layout="vertical" initialValues={{
          scheduleType: 'daily',
          brightness: 80,
          color: '#FFD700',
          status: 'active',
          timeRange: [dayjs('18:00', 'HH:mm'), dayjs('06:00', 'HH:mm')]
        }}>
          <Form.Item name="name" label="策略名称" rules={[{ required: true, message: '请输入策略名称' }]}>
            <Input placeholder="请输入策略名称" />
          </Form.Item>

          <Form.Item name="description" label="策略描述" rules={[{ required: true, message: '请输入策略描述' }]}>
            <TextArea rows={3} placeholder="请输入策略描述" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="scheduleType" label="策略类型" rules={[{ required: true }]}>
                <Select>
                  <Option value="daily">每日执行</Option>
                  <Option value="weekly">每周执行</Option>
                  <Option value="custom">自定义</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="策略状态">
                <Select>
                  <Option value="active">启用</Option>
                  <Option value="inactive">禁用</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="timeRange" label="执行时间" rules={[{ required: true, message: '请选择执行时间' }]}>
            <TimePicker.RangePicker format="HH:mm" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="brightness" label="亮度设置">
                <Slider min={0} max={100} marks={{ 0: '0%', 50: '50%', 100: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="color" label="颜色设置">
                <ColorPicker showText />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item noStyle dependencies={['scheduleType']}>
            {({ getFieldValue }) => {
              const scheduleType = getFieldValue('scheduleType')
              if (scheduleType === 'weekly') {
                return (
                  <Form.Item name="daysOfWeek" label="执行星期">
                    <Select mode="multiple" placeholder="请选择执行星期">
                      <Option value={1}>周一</Option>
                      <Option value={2}>周二</Option>
                      <Option value={3}>周三</Option>
                      <Option value={4}>周四</Option>
                      <Option value={5}>周五</Option>
                      <Option value={6}>周六</Option>
                      <Option value={7}>周日</Option>
                    </Select>
                  </Form.Item>
                )
              }
              if (scheduleType === 'custom') {
                return (
                  <Form.Item name="dateRange" label="生效日期">
                    <RangePicker />
                  </Form.Item>
                )
              }
              return null
            }}
          </Form.Item>

          <Form.Item name="targetRoads" label="目标道路">
            <Select mode="multiple" placeholder="请选择要应用策略的道路">
              {roads.map(road => (
                <Option key={road.id} value={road.id}>
                  {road.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* 全局定时设置弹窗 */}
      <Modal title="全局定时设置" open={globalModalVisible} onOk={handleGlobalSubmit} onCancel={() => setGlobalModalVisible(false)} confirmLoading={globalControlLoading}>
        <Form form={globalForm} layout="vertical">
          <Form.Item name="globalTimerEnabled" label="启用全局定时" valuePropName="checked">
            <Switch checkedChildren="启用" unCheckedChildren="禁用" />
          </Form.Item>

          <Form.Item noStyle dependencies={['globalTimerEnabled']}>
            {({ getFieldValue }) => {
              const enabled = getFieldValue('globalTimerEnabled')
              if (!enabled) {
                return (
                  <Alert
                    message="全局定时已禁用"
                    description="启用全局定时后，系统将根据设置的时间自动控制所有道路的迎宾灯笼。"
                    type="info"
                    showIcon
                    style={{ marginBottom: '16px' }}
                  />
                )
              }
              return null
            }}
          </Form.Item>

          <Form.Item name="timeRange" label="全局执行时间" rules={[{ required: true, message: '请选择执行时间' }]}>
            <TimePicker.RangePicker format="HH:mm" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="globalBrightness" label="全局亮度">
                <Slider min={0} max={100} marks={{ 0: '0%', 50: '50%', 100: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="globalColor" label="全局颜色">
                <ColorPicker showText />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="skipRoads" label="跳过的道路">
            <Select mode="multiple" placeholder="选择不参与全局定时的道路">
              {roads.map(road => (
                <Option key={road.id} value={road.id}>
                  {road.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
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
            name="targetRoads"
            label="选择要执行的道路"
            rules={[{ required: true, message: '请选择要应用策略的道路' }]}
          >
            <Select mode="multiple" placeholder="请选择要应用策略的道路">
              {roads.map(road => (
                <Option key={road.id} value={road.id}>
                  {road.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Alert
            message="执行说明"
            description="将根据策略规则对选定道路内的所有控制器进行开关控制，包括时间范围、亮度、颜色等设置。执行过程中可能需要较长时间，请耐心等待。"
            type="info"
            showIcon
          />
        </Form>
      </Modal>
    </div>
  )
}

export default RoadSchedule