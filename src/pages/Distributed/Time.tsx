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

} from 'antd'
import {
  SearchOutlined,
  SettingOutlined,
  SyncOutlined,
  ClockCircleOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDevices } from '@/api/devices'
import { Device } from '@/api/types'
import dayjs from 'dayjs'

const { Option } = Select

const DistributedTime: React.FC = () => {
  const [searchKeyword, setSearchKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null)
  const [configModalVisible, setConfigModalVisible] = useState(false)
  const [form] = Form.useForm()
  const queryClient = useQueryClient()

  // 获取设备列表
  const { data: devicesData, isLoading } = useQuery({
    queryKey: ['distributed-devices', searchKeyword, typeFilter],
    queryFn: () => getDevices({
      keyword: searchKeyword,
      type: typeFilter,
      page: 1,
      size: 20
    })
  })

  // 更新设备授时配置
  const updateTimeConfigMutation = useMutation({
    mutationFn: async (data: any) => {
      // 这里应该调用实际的API，现在先用模拟
      return new Promise(resolve => setTimeout(() => resolve(data), 1000))
    },
    onSuccess: () => {
      message.success('授时配置更新成功')
      setConfigModalVisible(false)
      form.resetFields()
      queryClient.invalidateQueries({ queryKey: ['distributed-devices'] })
    },
    onError: () => {
      message.error('授时配置更新失败')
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
      title: '授时状态',
      dataIndex: 'online',
      key: 'timeSync',
      width: 100,
      render: (online: boolean) => (
        <Tag color={online ? 'green' : 'red'}>
          {online ? '已同步' : '未同步'}
        </Tag>
      )
    },
    {
      title: '最后同步时间',
      dataIndex: 'lastHeartbeat',
      key: 'lastSync',
      width: 160,
      render: (time: string) => time ?
        dayjs(time).format('YYYY-MM-DD HH:mm:ss') :
        '暂无同步记录'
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
      width: 150,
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
          <Button
            type="link"
            size="small"
            icon={<SyncOutlined />}
            onClick={() => handleSyncTime(record)}
            loading={false}
          >
            同步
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
      timeSource: 'calendar',
      offsetMinutes: 0,
      sunriseOffset: 0,
      sunsetOffset: 0
    })
  }

  const handleSyncTime = (device: Device) => {
    message.success(`正在同步设备 ${device.name} 的时间...`)
    // 这里应该调用实际的同步API
  }

  const handleConfigSubmit = (values: any) => {
    updateTimeConfigMutation.mutate({
      deviceId: selectedDevice?.id,
      ...values
    })
  }

  return (
    <div>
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

      {/* 授时配置模态框 */}
      <Modal
        title={<><ClockCircleOutlined /> 授时配置 - {selectedDevice?.name}</>}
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
            label="启用授时"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            name="timeSource"
            label="时间源"
            rules={[{ required: true, message: '请选择时间源' }]}
          >
            <Select>
              <Option value="calendar">日历时间</Option>
              <Option value="beidou">北斗授时</Option>
              <Option value="gps">GPS授时</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="offsetMinutes"
            label="时间偏移（分钟）"
            rules={[{ required: true, message: '请输入时间偏移' }]}
          >
            <InputNumber
              min={-120}
              max={120}
              style={{ width: '100%' }}
              placeholder="正数为提前，负数为延后"
            />
          </Form.Item>

          <Divider>日出日落联动</Divider>

          <Form.Item
            name="sunriseOffset"
            label="日出偏移（分钟）"
          >
            <InputNumber
              min={-120}
              max={120}
              style={{ width: '100%' }}
              placeholder="日出后延迟开启的时间"
            />
          </Form.Item>

          <Form.Item
            name="sunsetOffset"
            label="日落偏移（分钟）"
          >
            <InputNumber
              min={-120}
              max={120}
              style={{ width: '100%' }}
              placeholder="日落后延迟关闭的时间"
            />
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
                loading={updateTimeConfigMutation.isPending}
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

export default DistributedTime
