import React, { useState, useEffect } from 'react'
import {
  Card,
  Table,
  Button,
  Space,
  Tag,
  Statistic,
  Row,
  Col,
  Input,
  Select,
  DatePicker,
  message,
  Modal,
  Tabs,
  Progress,
  Tooltip,
  Badge
} from 'antd'
import { formatDateTime, getCurrentTimeString } from '@/utils'
import {
  ReloadOutlined,
  DeleteOutlined,
  DownloadOutlined,
  SendOutlined,
  EyeOutlined,
  WifiOutlined,
  MessageOutlined,
  ClockCircleOutlined,
  ServerOutlined,
  DatabaseOutlined,
  ApiOutlined,
  MonitorOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import http from '@/api/http'

const { Option } = Select
const { TextArea } = Input
const { RangePicker } = DatePicker
const { TabPane } = Tabs

interface MQTTMessage {
  id: string
  timestamp: string
  topic: string
  message: string
  type: 'received' | 'sent'
  size: number
  clientId?: string
}

interface DeviceStats {
  deviceId: string
  messageCount: number
  lastSeen: string
  topics: string[]
  isOnline: boolean
}

interface ConnectionStats {
  totalMessages: number
  onlineDevices: number
  lastUpdate: string
}

interface ServiceStatus {
  connected: boolean
  clientId: string
  brokerUrl: string
  subscriptions: number
}

interface ServerStatus {
  service: ServiceStatus
  stats: ConnectionStats
  deviceCount: number
}

const MQTTAnalysis: React.FC = () => {
  const [selectedMessage, setSelectedMessage] = useState<MQTTMessage | null>(null)
  const [testModalVisible, setTestModalVisible] = useState(false)
  const [testTopic, setTestTopic] = useState('')
  const [testMessage, setTestMessage] = useState('')
  const [filters, setFilters] = useState({
    deviceId: '',
    type: '',
    page: 1,
    size: 50
  })

  const queryClient = useQueryClient()

  // 获取连接状态和统计
  const { data: statusData, refetch: refetchStatus } = useQuery({
    queryKey: ['mqtt-status'],
    queryFn: () => http.get('/mqtt/status'),
    refetchInterval: 5000
  })

  // 获取消息历史
  const { data: messagesData, refetch: refetchMessages } = useQuery({
    queryKey: ['mqtt-messages', filters],
    queryFn: () => http.get('/mqtt/messages', { params: filters }),
    refetchInterval: 3000
  })

  // 获取设备统计
  const { data: devicesData, refetch: refetchDevices } = useQuery({
    queryKey: ['mqtt-devices'],
    queryFn: () => http.get('/mqtt/devices'),
    refetchInterval: 10000
  })

  // 清空消息历史
  const clearMessagesMutation = useMutation({
    mutationFn: () => http.delete('/mqtt/messages'),
    onSuccess: () => {
      message.success('消息历史已清空')
      queryClient.invalidateQueries({ queryKey: ['mqtt-messages'] })
      queryClient.invalidateQueries({ queryKey: ['mqtt-status'] })
    }
  })

  // 发送测试消息
  const sendTestMutation = useMutation({
    mutationFn: (data: { topic: string; message: string }) =>
      http.post('/mqtt/test', data),
    onSuccess: () => {
      message.success('测试消息已发送')
      setTestModalVisible(false)
      setTestTopic('')
      setTestMessage('')
      queryClient.invalidateQueries({ queryKey: ['mqtt-messages'] })
    }
  })

  // 导出数据
  const exportData = (format: 'json' | 'csv') => {
    const url = `/api/mqtt/export?format=${format}`
    window.open(url, '_blank')
  }

  const handleRefresh = () => {
    refetchStatus()
    refetchMessages()
    refetchDevices()
  }

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
  }

  const handleSendTest = () => {
    if (!testTopic || !testMessage) {
      message.error('请填写主题和消息内容')
      return
    }

    try {
      const messageData = JSON.parse(testMessage)
      sendTestMutation.mutate({ topic: testTopic, message: messageData })
    } catch (error) {
      message.error('消息格式错误，请输入有效的JSON')
    }
  }

  const messageColumns = [
    {
      title: '时间',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 180,
      render: (time: string) => (
        <Tooltip title={time}>
          <span>{formatDateTime(time)}</span>
        </Tooltip>
      )
    },
    {
      title: '主题',
      dataIndex: 'topic',
      key: 'topic',
      width: 200,
      render: (topic: string) => (
        <Tag color="blue" style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {topic}
        </Tag>
      )
    },
    {
      title: '客户端ID',
      dataIndex: 'clientId',
      key: 'clientId',
      width: 150,
      render: (clientId: string) => (
        <Tag color="purple" style={{ maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {clientId || '未知'}
        </Tag>
      )
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 80,
      render: (type: string) => (
        <Tag color={type === 'received' ? 'green' : 'orange'}>
          {type === 'received' ? '接收' : '发送'}
        </Tag>
      )
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      width: 80,
      render: (size: number) => `${size} B`
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: any, record: MQTTMessage) => (
        <Button
          size="small"
          icon={<EyeOutlined />}
          onClick={() => setSelectedMessage(record)}
        >
          查看
        </Button>
      )
    }
  ]

  const deviceColumns = [
    {
      title: '设备ID',
      dataIndex: 'deviceId',
      key: 'deviceId',
      width: 150
    },
    {
      title: '状态',
      dataIndex: 'isOnline',
      key: 'isOnline',
      width: 80,
      render: (isOnline: boolean) => (
        <Badge
          status={isOnline ? 'success' : 'default'}
          text={isOnline ? '在线' : '离线'}
        />
      )
    },
    {
      title: '消息数量',
      dataIndex: 'messageCount',
      key: 'messageCount',
      width: 100,
      render: (count: number) => (
        <Tag color="blue">{count}</Tag>
      )
    },
    {
      title: '最后活跃',
      dataIndex: 'lastSeen',
      key: 'lastSeen',
      width: 150,
      render: (time: string) => (
        <Tooltip title={time}>
          <span>{formatDateTime(time)}</span>
        </Tooltip>
      )
    },
    {
      title: '订阅主题',
      dataIndex: 'topics',
      key: 'topics',
      render: (topics: string[]) => (
        <div>
          {topics.slice(0, 2).map(topic => (
            <Tag key={topic} size="small" style={{ marginBottom: 2 }}>
              {topic}
            </Tag>
          ))}
          {topics.length > 2 && (
            <Tag size="small">+{topics.length - 2}</Tag>
          )}
        </div>
      )
    }
  ]

  const serverStatus: ServerStatus = statusData?.data || {
    service: { connected: false, clientId: '', brokerUrl: '', subscriptions: 0 },
    stats: { totalMessages: 0, onlineDevices: 0, lastUpdate: getCurrentTimeString() },
    deviceCount: 0
  }

  const connectionStats = serverStatus.stats
  const serviceStatus = serverStatus.service
  const messages = messagesData?.data?.messages || []
  const devices = devicesData?.data || []

  return (
    <div style={{ padding: 24 }}>
      <Card title="MQTT协议数据分析" style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={6}>
            <Statistic
              title="连接状态"
              value={serviceStatus.connected ? '已连接' : '未连接'}
              prefix={<WifiOutlined style={{ color: serviceStatus.connected ? '#52c41a' : '#ff4d4f' }} />}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="总消息数"
              value={connectionStats.totalMessages}
              prefix={<MessageOutlined />}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="在线设备"
              value={connectionStats.onlineDevices}
              prefix={<Badge status="success" />}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="最后更新"
              value={formatDateTime(connectionStats.lastUpdate, 'HH:mm:ss')}
              prefix={<ClockCircleOutlined />}
            />
          </Col>
        </Row>
      </Card>

      {/* MQTT服务器状态详情 */}
      <Card title="MQTT服务器状态" style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={8}>
            <Card size="small" title="服务连接">
              <div style={{ marginBottom: 8 }}>
                <strong>状态:</strong>
                <Tag color={serviceStatus.connected ? 'success' : 'error'} style={{ marginLeft: 8 }}>
                  {serviceStatus.connected ? '已连接' : '未连接'}
                </Tag>
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>服务器:</strong>
                <Tag color="blue" style={{ marginLeft: 8 }}>
                  {serviceStatus.brokerUrl || '未知'}
                </Tag>
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>客户端ID:</strong>
                <span style={{ marginLeft: 8, fontSize: 12, color: '#666' }}>
                  {serviceStatus.clientId || '未知'}
                </span>
              </div>
              <div>
                <strong>订阅主题:</strong>
                <Tag color="green" style={{ marginLeft: 8 }}>
                  {serviceStatus.subscriptions} 个
                </Tag>
              </div>
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small" title="消息统计">
              <div style={{ marginBottom: 8 }}>
                <strong>总消息数:</strong>
                <Tag color="blue" style={{ marginLeft: 8 }}>
                  {connectionStats.totalMessages}
                </Tag>
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>在线设备:</strong>
                <Tag color="success" style={{ marginLeft: 8 }}>
                  {connectionStats.onlineDevices}
                </Tag>
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>总设备数:</strong>
                <Tag color="default" style={{ marginLeft: 8 }}>
                  {serverStatus.deviceCount}
                </Tag>
              </div>
              <div>
                <strong>最后更新:</strong>
                <span style={{ marginLeft: 8, fontSize: 12, color: '#666' }}>
                  {formatDateTime(connectionStats.lastUpdate)}
                </span>
              </div>
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small" title="系统监控">
              <div style={{ marginBottom: 8 }}>
                <strong>消息频率:</strong>
                <Progress
                  percent={Math.min((connectionStats.totalMessages / 1000) * 100, 100)}
                  size="small"
                  style={{ marginLeft: 8 }}
                />
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>设备在线率:</strong>
                <Progress
                  percent={serverStatus.deviceCount > 0 ? (connectionStats.onlineDevices / serverStatus.deviceCount) * 100 : 0}
                  size="small"
                  style={{ marginLeft: 8 }}
                  strokeColor={connectionStats.onlineDevices > 0 ? '#52c41a' : '#ff4d4f'}
                />
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>服务健康度:</strong>
                <Tag color={serviceStatus.connected ? 'success' : 'error'} style={{ marginLeft: 8 }}>
                  {serviceStatus.connected ? '健康' : '异常'}
                </Tag>
              </div>
              <div>
                <Button
                  size="small"
                  icon={<ReloadOutlined />}
                  onClick={handleRefresh}
                  style={{ width: '100%' }}
                >
                  刷新状态
                </Button>
              </div>
            </Card>
          </Col>
        </Row>
      </Card>

      <Card>
        <Tabs defaultActiveKey="messages">
          <TabPane tab="服务器状态" key="status">
            <div style={{ marginBottom: 16 }}>
              <Space>
                <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
                  刷新状态
                </Button>
                <Button
                  icon={<MonitorOutlined />}
                  onClick={() => window.open('/mqtt/analysis', '_blank')}
                >
                  打开监控页面
                </Button>
              </Space>
            </div>

            <Row gutter={16}>
              <Col span={12}>
                <Card title="连接详情" size="small">
                  <div style={{ marginBottom: 12 }}>
                    <strong>MQTT服务器:</strong>
                    <div style={{ marginTop: 4, padding: 8, background: '#f5f5f5', borderRadius: 4 }}>
                      {serviceStatus.brokerUrl || '未连接'}
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <strong>客户端ID:</strong>
                    <div style={{ marginTop: 4, padding: 8, background: '#f5f5f5', borderRadius: 4, fontSize: 12 }}>
                      {serviceStatus.clientId || '未知'}
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <strong>订阅主题数:</strong>
                    <Tag color="green" style={{ marginLeft: 8 }}>
                      {serviceStatus.subscriptions} 个
                    </Tag>
                  </div>
                  <div>
                    <strong>连接状态:</strong>
                    <Tag color={serviceStatus.connected ? 'success' : 'error'} style={{ marginLeft: 8 }}>
                      {serviceStatus.connected ? '已连接' : '未连接'}
                    </Tag>
                  </div>
                </Card>
              </Col>
              <Col span={12}>
                <Card title="性能指标" size="small">
                  <div style={{ marginBottom: 12 }}>
                    <strong>消息处理量:</strong>
                    <Progress
                      percent={Math.min((connectionStats.totalMessages / 1000) * 100, 100)}
                      size="small"
                      style={{ marginTop: 4 }}
                    />
                    <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                      {connectionStats.totalMessages} / 1000 消息
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <strong>设备在线率:</strong>
                    <Progress
                      percent={serverStatus.deviceCount > 0 ? (connectionStats.onlineDevices / serverStatus.deviceCount) * 100 : 0}
                      size="small"
                      style={{ marginTop: 4 }}
                      strokeColor={connectionStats.onlineDevices > 0 ? '#52c41a' : '#ff4d4f'}
                    />
                    <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                      {connectionStats.onlineDevices} / {serverStatus.deviceCount} 设备
                    </div>
                  </div>
                  <div>
                    <strong>系统健康度:</strong>
                    <div style={{ marginTop: 4 }}>
                      <Tag color={serviceStatus.connected ? 'success' : 'error'}>
                        {serviceStatus.connected ? '健康' : '异常'}
                      </Tag>
                      <span style={{ marginLeft: 8, fontSize: 12, color: '#666' }}>
                        最后检查: {formatDateTime(connectionStats.lastUpdate, 'HH:mm:ss')}
                      </span>
                    </div>
                  </div>
                </Card>
              </Col>
            </Row>
          </TabPane>

          <TabPane tab="消息历史" key="messages">
            <div style={{ marginBottom: 16 }}>
              <Space>
                <Input
                  placeholder="设备ID"
                  value={filters.deviceId}
                  onChange={(e) => handleFilterChange('deviceId', e.target.value)}
                  style={{ width: 150 }}
                />
                <Select
                  placeholder="消息类型"
                  value={filters.type}
                  onChange={(value) => handleFilterChange('type', value)}
                  style={{ width: 120 }}
                  allowClear
                >
                  <Option value="received">接收</Option>
                  <Option value="sent">发送</Option>
                </Select>
                <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
                  刷新
                </Button>
                <Button
                  icon={<DeleteOutlined />}
                  danger
                  onClick={() => clearMessagesMutation.mutate()}
                >
                  清空历史
                </Button>
                <Button
                  icon={<DownloadOutlined />}
                  onClick={() => exportData('json')}
                >
                  导出JSON
                </Button>
                <Button
                  icon={<DownloadOutlined />}
                  onClick={() => exportData('csv')}
                >
                  导出CSV
                </Button>
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  onClick={() => setTestModalVisible(true)}
                >
                  发送测试
                </Button>
              </Space>
            </div>

            <Table
              columns={messageColumns}
              dataSource={messages}
              rowKey="id"
              size="small"
              scroll={{ x: 800 }}
              pagination={{
                current: filters.page,
                pageSize: filters.size,
                total: messagesData?.data?.total || 0,
                onChange: (page, size) => {
                  setFilters(prev => ({ ...prev, page, size: size || 50 }))
                }
              }}
            />
          </TabPane>

          <TabPane tab="设备统计" key="devices">
            <Table
              columns={deviceColumns}
              dataSource={devices}
              rowKey="deviceId"
              size="small"
              scroll={{ x: 800 }}
            />
          </TabPane>
        </Tabs>
      </Card>

      {/* 消息详情模态框 */}
      <Modal
        title="消息详情"
        open={!!selectedMessage}
        onCancel={() => setSelectedMessage(null)}
        footer={null}
        width={800}
      >
        {selectedMessage && (
          <div>
            <p><strong>时间:</strong> {formatDateTime(selectedMessage.timestamp)}</p>
            <p><strong>主题:</strong> <Tag color="blue">{selectedMessage.topic}</Tag></p>
            <p><strong>客户端ID:</strong> <Tag color="purple">{selectedMessage.clientId || '未知'}</Tag></p>
            <p><strong>类型:</strong> <Tag color={selectedMessage.type === 'received' ? 'green' : 'orange'}>
              {selectedMessage.type === 'received' ? '接收' : '发送'}
            </Tag></p>
            <p><strong>大小:</strong> {selectedMessage.size} 字节</p>
            <p><strong>消息内容:</strong></p>
            <pre style={{
              background: '#f5f5f5',
              padding: 12,
              borderRadius: 4,
              maxHeight: 400,
              overflow: 'auto'
            }}>
              {JSON.stringify(JSON.parse(selectedMessage.message), null, 2)}
            </pre>
          </div>
        )}
      </Modal>

      {/* 发送测试消息模态框 */}
      <Modal
        title="发送测试消息"
        open={testModalVisible}
        onCancel={() => setTestModalVisible(false)}
        onOk={handleSendTest}
        confirmLoading={sendTestMutation.isPending}
      >
        <div style={{ marginBottom: 16 }}>
          <label>主题:</label>
          <Input
            placeholder="例如: lantern/test/device"
            value={testTopic}
            onChange={(e) => setTestTopic(e.target.value)}
          />
        </div>
        <div>
          <label>消息内容 (JSON格式):</label>
          <TextArea
            rows={6}
            placeholder='{"action": "test", "data": "hello"}'
            value={testMessage}
            onChange={(e) => setTestMessage(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  )
}

export default MQTTAnalysis
