import React, { useState } from 'react'
import {
  Card,
  Table,
  Button,
  Space,
  Select,
  Input,
  Tag,
  Empty,
  message,
  Modal,
  Form,
  InputNumber,
  Switch,
  Divider,
  Row,
  Col,
  Statistic
} from 'antd'
import {
  SearchOutlined,
  SettingOutlined,
  BulbOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDevices } from '@/api/devices'
import { Device } from '@/api/types'


const { Option } = Select

const DistributedLight: React.FC = () => {
  const [searchKeyword, setSearchKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null)
  const [configModalVisible, setConfigModalVisible] = useState(false)
  const [form] = Form.useForm()
  const queryClient = useQueryClient()

  // 获取设备列表
  const { data: devicesData, isLoading } = useQuery({
    queryKey: ['distributed-light-devices', searchKeyword, typeFilter],
    queryFn: () => getDevices({
      keyword: searchKeyword,
      type: typeFilter,
      page: 1,
      size: 20
    })
  })

  // 更新设备照度配置
  const updateLightConfigMutation = useMutation({
    mutationFn: async (data: any) => {
      // 这里应该调用实际的API，现在先用模拟
      return new Promise(resolve => setTimeout(() => resolve(data), 1000))
    },
    onSuccess: () => {
      message.success('照度配置更新成功')
      setConfigModalVisible(false)
      form.resetFields()
      queryClient.invalidateQueries({ queryKey: ['distributed-light-devices'] })
    },
    onError: () => {
      message.error('照度配置更新失败')
    }
  })

  const columns = [
    {
      title: '设备编号',
      dataIndex: 'code',
      key: 'code',
      width: 120,
      render: (code: string) => <Tag color="blue">{code}</Tag>
    },
    {
      title: '设备名称',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
    },
    {
      title: '设备类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const typeMap = {
          lantern: '迎宾灯笼',
          streetlight: '路灯',
          controller: '控制器',
          sensor: '传感器'
        }
        return typeMap[type as keyof typeof typeMap] || type
      }
    },
    {
      title: '当前照度',
      dataIndex: 'illuminance',
      key: 'illuminance',
      width: 120,
      render: (illuminance: number) => (
        <span>
          <ThunderboltOutlined style={{ marginRight: 4 }} />
          {illuminance || '--'} lux
        </span>
      )
    },
    {
      title: '亮度控制',
      dataIndex: 'brightness',
      key: 'brightness',
      width: 120,
      render: (brightness: number) => (
        <span>
          <BulbOutlined style={{ marginRight: 4 }} />
          {brightness || 0}%
        </span>
      )
    },
    {
      title: '状态',
      dataIndex: 'online',
      key: 'status',
      width: 80,
      render: (online: boolean) => (
        <Tag color={online ? 'green' : 'red'}>
          {online ? '在线' : '离线'}
        </Tag>
      )
    },
    {
      title: '位置',
      dataIndex: 'address',
      key: 'address',
      ellipsis: true,
      width: 200,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: any, record: Device) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<SettingOutlined />}
            onClick={() => showConfigModal(record)}
          >
            配置
          </Button>
        </Space>
      )
    }
  ]

  const showConfigModal = (device: Device) => {
    setSelectedDevice(device)
    setConfigModalVisible(true)
    // 设置表单初始值
    form.setFieldsValue({
      enabled: true,
      autoMode: true,
      illuminanceThreshold: 50,
      minBrightness: 10,
      maxBrightness: 100,
      weatherAdjustment: true,
      seasonalAdjustment: true
    })
  }

  const handleConfigSubmit = (values: any) => {
    updateLightConfigMutation.mutate({
      deviceId: selectedDevice?.id,
      ...values
    })
  }

  // 计算照度统计数据
  const illuminanceStats = React.useMemo(() => {
    if (!devicesData?.data?.list) {
      return {
        total: 0,
        onlineCount: 0,
        avgIlluminance: 0,
        lowLightCount: 0
      }
    }

    const devices = devicesData.data.list
    const total = devices.length
    const onlineCount = devices.filter(d => d.online).length
    const devicesWithIlluminance = devices.filter(d => d.properties?.illuminance)
    const avgIlluminance = devicesWithIlluminance.length > 0
      ? devicesWithIlluminance.reduce((sum, d) => sum + (d.properties?.illuminance || 0), 0) / devicesWithIlluminance.length
      : 0
    const lowLightCount = devices.filter(d => (d.properties?.illuminance || 0) < 50).length

    return {
      total,
      onlineCount,
      avgIlluminance: Math.round(avgIlluminance),
      lowLightCount
    }
  }, [devicesData])

  return (
    <div>
      {/* 照度统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总设备数"
              value={illuminanceStats.total}
              prefix={<BulbOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="在线设备"
              value={illuminanceStats.onlineCount}
              suffix={`/ ${illuminanceStats.total}`}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均照度"
              value={illuminanceStats.avgIlluminance}
              suffix="lux"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="低照度设备"
              value={illuminanceStats.lowLightCount}
              suffix={`/ ${illuminanceStats.total}`}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder="搜索设备名称或编号"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              style={{ width: 200 }}
              prefix={<SearchOutlined />}
            />

            <Select
              placeholder="设备类型"
              value={typeFilter}
              onChange={setTypeFilter}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="lantern">迎宾灯笼</Option>
              <Option value="streetlight">路灯</Option>
              <Option value="controller">控制器</Option>
              <Option value="sensor">传感器</Option>
            </Select>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={devicesData?.data?.list || []}
          loading={isLoading}
          rowKey="id"
          locale={{
            emptyText: (
              <Empty
                description="暂无设备数据"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )
          }}
          pagination={{
            total: devicesData?.data?.total || 0,
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `第 ${range[0]}-${range[1]} 条，共 ${total} 条设备`
          }}
          scroll={{ x: 800 }}
        />
      </Card>

      {/* 照度配置模态框 */}
      <Modal
        title={<><BulbOutlined /> 照度配置 - {selectedDevice?.name}</>}
        open={configModalVisible}
        onCancel={() => setConfigModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleConfigSubmit}
        >
          <Divider>基本配置</Divider>

          <Form.Item
            name="enabled"
            label="启用照度控制"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            name="autoMode"
            label="自动调节模式"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Divider>照度阈值设置</Divider>

          <Form.Item
            name="illuminanceThreshold"
            label="目标照度阈值 (lux)"
            rules={[{ required: true, message: '请输入照度阈值' }]}
          >
            <InputNumber
              min={0}
              max={1000}
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Divider>亮度调节范围</Divider>

          <Form.Item
            name="minBrightness"
            label="最小亮度 (%)"
            rules={[{ required: true, message: '请输入最小亮度' }]}
          >
            <InputNumber
              min={0}
              max={100}
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item
            name="maxBrightness"
            label="最大亮度 (%)"
            rules={[{ required: true, message: '请输入最大亮度' }]}
          >
            <InputNumber
              min={0}
              max={100}
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Divider>环境调节</Divider>

          <Form.Item
            name="weatherAdjustment"
            label="天气调节"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            name="seasonalAdjustment"
            label="季节调节"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Divider />

          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setConfigModalVisible(false)}>
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={updateLightConfigMutation.isPending}
              >
                保存配置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default DistributedLight
