import React, { useState } from 'react'
import {
  Row,
  Col,
  Card,
  Switch,
  Slider,
  Button,
  Select,
  Space,
  Tag,
  Table,
  message,
  ColorPicker,
  Tabs
} from 'antd'
import {
  BulbOutlined,
  PoweroffOutlined,
  SettingOutlined,
  SendOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDevices, controlDevice } from '@/api/devices'
import { LanternAPI } from '@/api/lanternbak11111'
import AdvancedControl from '@/components/Lantern/AdvancedControl'

const { Option } = Select

interface LanternDevice {
  id: string
  name: string
  code: string
  online: boolean
  status: string
  cloud_status?: string
  power_status?: 'on' | 'off'
  brightness?: number
  color?: string
  mode?: string
}

const LanternControl: React.FC = () => {
  const [selectedDevices, setSelectedDevices] = useState<string[]>([])
  const [brightness, setBrightness] = useState(100)
  const [color, setColor] = useState('#ff6b35')
  const [mode, setMode] = useState('manual')

  const queryClient = useQueryClient()

  // 获取迎宾灯笼设备列表
  const { data: devicesData, isLoading } = useQuery({
    queryKey: ['lantern-devices'],
    queryFn: () => LanternAPI.getControllers({
      page: 1,
      size: 0
    })
  })

  // 设备控制
  const controlMutation = useMutation({
    mutationFn: ({ deviceIds, command }: { deviceIds: string[]; command: any }) => {
      // 使用正确的灯笼控制API，支持混合设备类型
      return LanternAPI.control({
        ids: deviceIds,
        action: command.action === 'power' ? (command.value ? 'on' : 'off') : command.action,
        brightness: command.brightness,
        color: command.color,
        operator: 'admin'
      })
    },
    onSuccess: (response) => {
      message.success(response.data?.message || '控制指令发送成功')
      queryClient.invalidateQueries({ queryKey: ['lantern-devices'] })
    },
    onError: (error: any) => {
      message.error(`控制失败: ${error.message}`)
    }
  })

  // 真实设备控制
  const realDeviceControlMutation = useMutation({
    mutationFn: ({ deviceName, action }: { deviceName: string; action: string }) => {
      return LanternAPI.realDeviceControl({
        deviceName,
        action,
        operator: 'admin'
      })
    },
    onSuccess: (response) => {
      message.success(response.data?.message || '真实设备控制指令发送成功')
      queryClient.invalidateQueries({ queryKey: ['lantern-devices'] })
    },
    onError: (error: any) => {
      message.error(`真实设备控制失败: ${error.message}`)
    }
  })

  // OTA升级
  const otaMutation = useMutation({
    mutationFn: ({ deviceName, version }: { deviceName: string; version?: string }) => {
      return LanternAPI.otaUpdate({
        deviceName,
        version: version || 'update',
        operator: 'admin'
      })
    },
    onSuccess: (response) => {
      message.success(response.data?.message || 'OTA升级指令发送成功')
    },
    onError: (error: any) => {
      message.error(`OTA升级失败: ${error.message}`)
    }
  })

  const lanterns = devicesData?.data?.list || []

  // 处理设备开关
  const handlePowerToggle = (deviceId: string, power: boolean) => {
    controlMutation.mutate({
      deviceIds: [deviceId],
      command: { action: 'power', value: power }
    })
  }

  // 批量控制
  const handleBatchControl = () => {
    if (selectedDevices.length === 0) {
      message.warning('请先选择要控制的设备')
      return
    }

    controlMutation.mutate({
      deviceIds: selectedDevices,
      command: {
        action: 'on',
        brightness,
        color,
        mode
      }
    })
  }

  // 表格列配置
  const columns = [
    {
      title: '设备名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '设备编码',
      dataIndex: 'id',
      key: 'id',
    },
    {
      title: '设备类型',
      dataIndex: 'device_type',
      key: 'device_type',
      render: (type: string) => {
        const typeMap = {
          real_device: { color: 'blue', text: '真实设备' },
          lantern: { color: 'green', text: '模拟设备' },
          simulator: { color: 'orange', text: '模拟设备' }
        }
        const config = typeMap[type as keyof typeof typeMap] || { color: 'default', text: '未知' }
        return <Tag color={config.color}>{config.text}</Tag>
      }
    },
    {
      title: '在线状态',
      dataIndex: 'cloud_status',
      key: 'cloud_status',
      render: (status: string) => (
        <Tag color={status === 'online' ? 'green' : 'red'}>
          {status === 'online' ? '在线' : '离线'}
        </Tag>
      )
    },
    {
      title: '开关状态',
      key: 'power',
      render: (_: any, record: LanternDevice) => (
        <Switch
          checked={record.power_status === 'on'}
          disabled={record.cloud_status !== 'online'}
          onChange={(checked) => handlePowerToggle(record.id, checked)}
        />
      )
    },
    {
      title: '亮度',
      key: 'brightness',
      render: (_: any, record: LanternDevice) => (
        <span>{record.brightness || 100}%</span>
      )
    },
    {
      title: '颜色',
      key: 'color',
      render: (_: any, record: LanternDevice) => (
        <div
          style={{
            width: 20,
            height: 20,
            backgroundColor: record.color || '#ff6b35',
            border: '1px solid #d9d9d9',
            borderRadius: 4
          }}
        />
      )
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      render: (version: string) => version || '未知'
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: LanternDevice) => (
        <Space>
          {record.device_type === 'real_device' && (
            <>
              <Button
                type="link"
                size="small"
                onClick={() => realDeviceControlMutation.mutate({
                  deviceName: record.id,
                  action: 'on'
                })}
                loading={realDeviceControlMutation.isPending}
              >
                开启
              </Button>
              <Button
                type="link"
                size="small"
                onClick={() => realDeviceControlMutation.mutate({
                  deviceName: record.id,
                  action: 'off'
                })}
                loading={realDeviceControlMutation.isPending}
              >
                关闭
              </Button>
              <Button
                type="link"
                size="small"
                onClick={() => otaMutation.mutate({
                  deviceName: record.id,
                  version: 'update'
                })}
                loading={otaMutation.isPending}
              >
                OTA升级
              </Button>
            </>
          )}
        </Space>
      )
    }
  ]

  return (
    <div>
      <Tabs
        defaultActiveKey="basic"
        items={[
          {
            key: 'basic',
            label: '基础控制',
            icon: <BulbOutlined />,
            children: (
              <div>
                {/* 控制面板 */}
                <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={8}>
          <Card title="批量控制" extra={<SettingOutlined />}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <label>亮度控制：</label>
                <Slider
                  value={brightness}
                  onChange={setBrightness}
                  min={0}
                  max={100}
                  marks={{
                    0: '0%',
                    50: '50%',
                    100: '100%'
                  }}
                />
              </div>

              <div>
                <label>颜色设置：</label>
                <br />
                <ColorPicker
                  value={color}
                  onChange={(colorValue) => setColor(colorValue.toHexString())}
                  showText
                />
              </div>

              <div>
                <label>控制模式：</label>
                <Select
                  value={mode}
                  onChange={setMode}
                  style={{ width: '100%' }}
                >
                  <Option value="manual">手动模式</Option>
                  <Option value="auto">自动模式</Option>
                  <Option value="timer">定时模式</Option>
                  <Option value="festival">节日模式</Option>
                </Select>
              </div>

              <Button
                type="primary"
                icon={<SendOutlined />}
                onClick={handleBatchControl}
                loading={controlMutation.isPending}
                block
              >
                批量下发控制指令
              </Button>
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="快捷操作">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button
                icon={<PoweroffOutlined />}
                onClick={() => {
                  if (selectedDevices.length === 0) {
                    message.warning('请先选择设备')
                    return
                  }
                  controlMutation.mutate({
                    deviceIds: selectedDevices,
                    command: { action: 'power', value: true }
                  })
                }}
                block
              >
                批量开启
              </Button>

              <Button
                onClick={() => {
                  if (selectedDevices.length === 0) {
                    message.warning('请先选择设备')
                    return
                  }
                  controlMutation.mutate({
                    deviceIds: selectedDevices,
                    command: { action: 'power', value: false }
                  })
                }}
                block
              >
                批量关闭
              </Button>

              <Button
                type="dashed"
                onClick={() => {
                  setBrightness(50)
                  setColor('#ff6b35')
                  setMode('festival')
                  message.info('已设置为节日模式')
                }}
                block
              >
                节日模式
              </Button>

              <Button
                type="dashed"
                onClick={() => {
                  setBrightness(80)
                  setColor('#ffffff')
                  setMode('auto')
                  message.info('已设置为普通模式')
                }}
                block
              >
                普通模式
              </Button>
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="统计信息">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 'bold', color: '#1890ff' }}>
                {lanterns.length}
              </div>
              <div>设备总数</div>
            </div>
            <br />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 'bold', color: '#52c41a' }}>
                {lanterns.filter(l => l.online).length}
              </div>
              <div>在线设备</div>
            </div>
            <br />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 'bold', color: '#faad14' }}>
                {selectedDevices.length}
              </div>
              <div>已选设备</div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 设备列表 */}
      <Card title="迎宾灯笼设备列表" extra={<BulbOutlined />}>
        <Table
          columns={columns}
          dataSource={lanterns}
          loading={isLoading}
          rowKey="id"
          rowSelection={{
            selectedRowKeys: selectedDevices,
            onChange: (keys) => setSelectedDevices(keys as string[]),
            getCheckboxProps: (record) => ({
              disabled: !record.online,
            }),
          }}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `第 ${range[0]}-${range[1]} 条，共 ${total} 条设备`
          }}
        />
      </Card>
              </div>
            )
          },
          {
            key: 'advanced',
            label: '高级控制',
            icon: <ThunderboltOutlined />,
            children: <AdvancedControl />
          }
        ]}
      />
    </div>
  )
}

export default LanternControl
