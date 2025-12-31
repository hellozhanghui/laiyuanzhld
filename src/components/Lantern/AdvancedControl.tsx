import React, { useState, useEffect } from 'react'
import {
  Card,
  Row,
  Col,
  Button,
  Select,
  DatePicker,
  TimePicker,
  Switch,
  Slider,
  ColorPicker,
  Space,
  message,
  Modal,
  Form,
  Input,
  Tag,
  Statistic,
  Divider
} from 'antd'
import {
  ThunderboltOutlined,
  ClockCircleOutlined,
  EnvironmentOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  CalendarOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import LanternAPI from '@/api/lanternbak11111'

const { Option } = Select
const { RangePicker } = DatePicker

interface ControlMode {
  type: 'batch' | 'schedule' | 'street'
  name: string
  description: string
}

interface StreetControl {
  streetId: string
  streetName: string
  deviceCount: number
  onlineCount: number
}

const AdvancedControl: React.FC = () => {
  const [activeMode, setActiveMode] = useState<ControlMode['type']>('batch')
  const [streets, setStreets] = useState<StreetControl[]>([])
  const [selectedStreets, setSelectedStreets] = useState<string[]>([])
  const [controlParams, setControlParams] = useState({
    brightness: 80,
    color: '#FFD700',
    action: 'on' as 'on' | 'off'
  })
  const [scheduleConfig, setScheduleConfig] = useState({
    startTime: dayjs(),
    endTime: dayjs().add(1, 'hour'),
    repeatType: 'once' as 'once' | 'daily' | 'weekly',
    enabled: true
  })
  const [modalVisible, setModalVisible] = useState(false)
  const [form] = Form.useForm()

  const controlModes: ControlMode[] = [
    {
      type: 'batch',
      name: '批量控制',
      description: '对所有选中的设备进行统一控制'
    },
    {
      type: 'schedule',
      name: '计划控制',
      description: '按时间计划自动执行控制指令'
    },
    {
      type: 'street',
      name: '按街道控制',
      description: '按街道区域进行批量控制'
    }
  ]

  // 获取街道数据
  useEffect(() => {
    const fetchStreets = async () => {
      try {
        // 模拟街道数据
        const mockStreets: StreetControl[] = [
          { streetId: 'street_001', streetName: '迎宾大道', deviceCount: 25, onlineCount: 23 },
          { streetId: 'street_002', streetName: '光明路', deviceCount: 18, onlineCount: 17 },
          { streetId: 'street_003', streetName: '希望街', deviceCount: 32, onlineCount: 30 },
          { streetId: 'street_004', streetName: '和谐路', deviceCount: 15, onlineCount: 14 }
        ]
        setStreets(mockStreets)
      } catch (error) {
        message.error('获取街道数据失败')
      }
    }
    fetchStreets()
  }, [])

  // 批量控制
  const handleBatchControl = async () => {
    try {
      const deviceIds = ['lantern_001', 'lantern_002', 'lantern_003']
      await LanternAPI.control({
        ids: deviceIds,
        action: controlParams.action,
        brightness: controlParams.brightness,
        color: controlParams.color,
        operator: 'admin'
      })

      message.success(`批量${controlParams.action === 'on' ? '开启' : '关闭'}指令已发送`)
    } catch (error) {
      message.error('批量控制失败')
    }
  }

  // 计划控制（写入并MQTT下发）
  const handleScheduleControl = async () => {
    try {
      const scheduleData = {
        name: `计划控制_${dayjs().format('YYYY-MM-DD HH:mm')}`,
        description: `自动${controlParams.action === 'on' ? '开启' : '关闭'}计划`,
        startTime: scheduleConfig.startTime.format('HH:mm'),
        endTime: scheduleConfig.endTime.format('HH:mm'),
        repeatType: scheduleConfig.repeatType,
        action: controlParams.action,
        brightness: controlParams.brightness,
        color: controlParams.color,
        enabled: scheduleConfig.enabled
      }

      // 创建计划任务
      await LanternAPI.createSchedule({
        name: scheduleData.name,
        description: scheduleData.description,
        repeat_type: scheduleData.repeatType,
        start_time: scheduleData.startTime,
        end_time: scheduleData.endTime,
        action: scheduleData.action,
        brightness: scheduleData.brightness,
        color: scheduleData.color,
        enabled: scheduleData.enabled
      })
      message.success('计划控制已设置并下发')
    } catch (error) {
      message.error('设置计划控制失败')
    }
  }

  // 按街道控制
  const handleStreetControl = async () => {
    if (selectedStreets.length === 0) {
      message.warning('请选择要控制的街道')
      return
    }

    try {
      // 获取选中街道的所有设备
      const deviceIds: string[] = []
      selectedStreets.forEach(streetId => {
        const street = streets.find(s => s.streetId === streetId)
        if (street) {
          // 模拟生成设备ID
          for (let i = 1; i <= street.deviceCount; i++) {
            deviceIds.push(`${streetId}_device_${i}`)
          }
        }
      })

      await LanternAPI.control({
        ids: deviceIds,
        action: controlParams.action,
        operator: 'admin'
      })

      message.success(`街道控制指令已发送，影响 ${deviceIds.length} 个设备`)
    } catch (error) {
      message.error('街道控制失败')
    }
  }

  // 执行控制
  const executeControl = () => {
    switch (activeMode) {
      case 'batch':
        handleBatchControl()
        break
      case 'schedule':
        handleScheduleControl()
        break
      case 'street':
        handleStreetControl()
        break
    }
  }

  // 渲染控制参数
  const renderControlParams = () => (
    <Card title="控制参数" size="small">
      <Space direction="vertical" style={{ width: '100%' }}>
        <div>
          <label>开关状态：</label>
          <Switch
            checked={controlParams.action === 'on'}
            onChange={(checked) => setControlParams(prev => ({
              ...prev,
              action: checked ? 'on' : 'off'
            }))}
            checkedChildren="开启"
            unCheckedChildren="关闭"
          />
        </div>

        <div>
          <label>亮度：{controlParams.brightness}%</label>
          <Slider
            value={controlParams.brightness}
            onChange={(value) => setControlParams(prev => ({ ...prev, brightness: value }))}
            min={0}
            max={100}
            marks={{ 0: '0%', 50: '50%', 100: '100%' }}
          />
        </div>

        <div>
          <label>颜色：</label>
          <ColorPicker
            value={controlParams.color}
            onChange={(color) => setControlParams(prev => ({ ...prev, color: color.toHexString() }))}
            showText
          />
        </div>
      </Space>
    </Card>
  )

  // 渲染计划控制配置
  const renderScheduleConfig = () => (
    <Card title="计划配置" size="small">
      <Space direction="vertical" style={{ width: '100%' }}>
        <div>
          <label>开始时间：</label>
          <TimePicker
            value={scheduleConfig.startTime}
            onChange={(time) => setScheduleConfig(prev => ({ ...prev, startTime: time || dayjs() }))}
            format="HH:mm"
          />
        </div>

        <div>
          <label>结束时间：</label>
          <TimePicker
            value={scheduleConfig.endTime}
            onChange={(time) => setScheduleConfig(prev => ({ ...prev, endTime: time || dayjs() }))}
            format="HH:mm"
          />
        </div>

        <div>
          <label>重复类型：</label>
          <Select
            value={scheduleConfig.repeatType}
            onChange={(value) => setScheduleConfig(prev => ({ ...prev, repeatType: value }))}
            style={{ width: '100%' }}
          >
            <Option value="once">单次执行</Option>
            <Option value="daily">每日重复</Option>
            <Option value="weekly">每周重复</Option>
          </Select>
        </div>

        <div>
          <label>启用计划：</label>
          <Switch
            checked={scheduleConfig.enabled}
            onChange={(checked) => setScheduleConfig(prev => ({ ...prev, enabled: checked }))}
          />
        </div>
      </Space>
    </Card>
  )

  // 渲染街道选择
  const renderStreetSelection = () => (
    <Card title="街道选择" size="small">
      <Space direction="vertical" style={{ width: '100%' }}>
        <div>
          <label>选择街道：</label>
          <Select
            mode="multiple"
            value={selectedStreets}
            onChange={setSelectedStreets}
            style={{ width: '100%' }}
            placeholder="请选择要控制的街道"
          >
            {streets.map(street => (
              <Option key={street.streetId} value={street.streetId}>
                {street.streetName} ({street.onlineCount}/{street.deviceCount})
              </Option>
            ))}
          </Select>
        </div>

        {selectedStreets.length > 0 && (
          <div>
            <label>选中街道统计：</label>
            <Row gutter={8}>
              {selectedStreets.map(streetId => {
                const street = streets.find(s => s.streetId === streetId)
                return street ? (
                  <Col key={streetId}>
                    <Tag color="blue">
                      {street.streetName}: {street.onlineCount}台
                    </Tag>
                  </Col>
                ) : null
              })}
            </Row>
          </div>
        )}
      </Space>
    </Card>
  )

  const totalDevices = streets.reduce((sum, street) => sum + street.deviceCount, 0)
  const totalOnline = streets.reduce((sum, street) => sum + street.onlineCount, 0)
  const selectedDeviceCount = selectedStreets.reduce((sum, streetId) => {
    const street = streets.find(s => s.streetId === streetId)
    return sum + (street?.deviceCount || 0)
  }, 0)

  return (
    <div>
      {/* 模式选择 */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          {controlModes.map(mode => (
            <Col key={mode.type} span={8}>
              <Card
                hoverable
                size="small"
                style={{
                  border: activeMode === mode.type ? '2px solid #1890ff' : '1px solid #d9d9d9',
                  cursor: 'pointer'
                }}
                onClick={() => setActiveMode(mode.type)}
              >
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>
                    {mode.name}
                  </div>
                  <div style={{ color: '#666', fontSize: 12 }}>
                    {mode.description}
                  </div>
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      </Card>

      <Row gutter={16}>
        {/* 控制配置 */}
        <Col span={12}>
          {renderControlParams()}

          {activeMode === 'schedule' && renderScheduleConfig()}
          {activeMode === 'street' && renderStreetSelection()}
        </Col>

        {/* 统计信息 */}
        <Col span={12}>
          <Card title="统计信息" size="small">
            <Row gutter={16}>
              <Col span={12}>
                <Statistic
                  title="总设备数"
                  value={totalDevices}
                  prefix={<ThunderboltOutlined />}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="在线设备"
                  value={totalOnline}
                  valueStyle={{ color: '#3f8600' }}
                  prefix={<EnvironmentOutlined />}
                />
              </Col>
            </Row>

            {activeMode === 'street' && (
              <>
                <Divider />
                <Statistic
                  title="选中设备数"
                  value={selectedDeviceCount}
                  valueStyle={{ color: '#1890ff' }}
                  prefix={<SettingOutlined />}
                />
              </>
            )}
          </Card>

          {/* 执行按钮 */}
          <Card size="small" style={{ marginTop: 16 }}>
            <Button
              type="primary"
              size="large"
              icon={controlParams.action === 'on' ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
              onClick={executeControl}
              block
            >
              {activeMode === 'batch' && `批量${controlParams.action === 'on' ? '开启' : '关闭'}`}
              {activeMode === 'schedule' && '设置计划控制'}
              {activeMode === 'street' && '执行街道控制'}
            </Button>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default AdvancedControl
