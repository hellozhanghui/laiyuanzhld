import React, { useState, useEffect } from 'react'
import {
  Card,
  Row,
  Col,
  Statistic,
  Progress,
  Table,
  Button,
  Space,
  Tag,
  Modal,
  Typography,
  Badge,
  Switch,
  Slider,
  Form,
  InputNumber,
  Checkbox
} from 'antd'
import {
  ThunderboltOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  SettingOutlined,
  ReloadOutlined,
  RocketOutlined,
  DatabaseOutlined,
  CloudOutlined,
  MonitorOutlined
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts'

const { Text } = Typography

// 性能指标接口
interface PerformanceMetrics {
  cpu: {
    usage: number
    cores: number
    temperature: number
  }
  memory: {
    total: number
    used: number
    available: number
    usage: number
  }
  disk: {
    total: number
    used: number
    available: number
    usage: number
    iops: number
  }
  network: {
    upload: number
    download: number
    connections: number
  }
  database: {
    connections: number
    queries: number
    slowQueries: number
    cacheHitRate: number
  }
  application: {
    responseTime: number
    throughput: number
    errorRate: number
    activeUsers: number
  }
}

interface PerformanceIssue {
  id: string
  type: 'critical' | 'warning' | 'info'
  category: 'cpu' | 'memory' | 'disk' | 'network' | 'database' | 'application'
  title: string
  description: string
  impact: string
  recommendation: string
  status: 'active' | 'resolved'
  createdAt: string
  resolvedAt?: string
}

interface OptimizationAction {
  id: string
  title: string
  description: string
  impact: 'high' | 'medium' | 'low'
  effort: 'high' | 'medium' | 'low'
  category: string
  status: 'pending' | 'in_progress' | 'completed'
  estimatedTime: string
  actualTime?: string
}

const PerformanceOptimization: React.FC = () => {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null)
  const [issues, setIssues] = useState<PerformanceIssue[]>([])
  const [actions, setActions] = useState<OptimizationAction[]>([])
  const [loading, setLoading] = useState(false)
  const [autoOptimize, setAutoOptimize] = useState(false)
  const [settingsVisible, setSettingsVisible] = useState(false)

  // 模拟性能数据
  const mockMetrics: PerformanceMetrics = {
    cpu: {
      usage: 65,
      cores: 8,
      temperature: 45
    },
    memory: {
      total: 16384,
      used: 8192,
      available: 8192,
      usage: 50
    },
    disk: {
      total: 1000000,
      used: 600000,
      available: 400000,
      usage: 60,
      iops: 1500
    },
    network: {
      upload: 50,
      download: 100,
      connections: 250
    },
    database: {
      connections: 45,
      queries: 1200,
      slowQueries: 5,
      cacheHitRate: 85
    },
    application: {
      responseTime: 120,
      throughput: 800,
      errorRate: 0.5,
      activeUsers: 150
    }
  }

  // 模拟性能问题
  const mockIssues: PerformanceIssue[] = [
    {
      id: '1',
      type: 'warning',
      category: 'cpu',
      title: 'CPU使用率偏高',
      description: 'CPU使用率持续超过60%，可能影响系统响应速度',
      impact: '中等影响',
      recommendation: '建议优化查询语句，增加缓存，或考虑扩容',
      status: 'active',
      createdAt: '2024-01-20T10:00:00Z'
    },
    {
      id: '2',
      type: 'info',
      category: 'database',
      title: '慢查询检测',
      description: '检测到5个慢查询，平均执行时间超过2秒',
      impact: '轻微影响',
      recommendation: '建议优化相关SQL语句，添加索引',
      status: 'active',
      createdAt: '2024-01-20T09:30:00Z'
    }
  ]

  // 模拟优化动作
  const mockActions: OptimizationAction[] = [
    {
      id: '1',
      title: '数据库查询优化',
      description: '优化慢查询，添加必要索引',
      impact: 'high',
      effort: 'medium',
      category: 'database',
      status: 'pending',
      estimatedTime: '2小时'
    },
    {
      id: '2',
      title: '缓存策略优化',
      description: '增加Redis缓存，减少数据库访问',
      impact: 'high',
      effort: 'low',
      category: 'application',
      status: 'in_progress',
      estimatedTime: '1小时',
      actualTime: '45分钟'
    }
  ]

  useEffect(() => {
    loadPerformanceData()
    const interval = setInterval(loadPerformanceData, 30000) // 30秒更新一次
    return () => clearInterval(interval)
  }, [])

  const loadPerformanceData = async () => {
    setLoading(true)
    try {
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000))
      setMetrics(mockMetrics)
      setIssues(mockIssues)
      setActions(mockActions)
    } catch (error) {
      console.error('加载性能数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (usage: number) => {
    if (usage < 60) return 'green'
    if (usage < 80) return 'orange'
    return 'red'
  }

  const getIssueTypeColor = (type: string) => {
    switch (type) {
      case 'critical': return 'red'
      case 'warning': return 'orange'
      case 'info': return 'blue'
      default: return 'default'
    }
  }

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high': return 'red'
      case 'medium': return 'orange'
      case 'low': return 'green'
      default: return 'default'
    }
  }

  // 性能问题表格列配置
  const issueColumns: ColumnsType<PerformanceIssue> = [
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => (
        <Tag color={getIssueTypeColor(type)}>
          {type === 'critical' ? '严重' : type === 'warning' ? '警告' : '信息'}
        </Tag>
      )
    },
    {
      title: '类别',
      dataIndex: 'category',
      key: 'category',
      width: 100,
      render: (category: string) => (
        <Tag color="blue">{category}</Tag>
      )
    },
    {
      title: '问题',
      dataIndex: 'title',
      key: 'title',
      width: 200
    },
    {
      title: '影响',
      dataIndex: 'impact',
      key: 'impact',
      width: 100
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Badge
          status={status === 'active' ? 'processing' : 'success'}
          text={status === 'active' ? '活跃' : '已解决'}
        />
      )
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small">
            查看详情
          </Button>
          {record.status === 'active' && (
            <Button type="link" size="small">
              标记解决
            </Button>
          )}
        </Space>
      )
    }
  ]

  // 优化动作表格列配置
  const actionColumns: ColumnsType<OptimizationAction> = [
    {
      title: '优化动作',
      dataIndex: 'title',
      key: 'title',
      width: 200
    },
    {
      title: '影响',
      dataIndex: 'impact',
      key: 'impact',
      width: 100,
      render: (impact: string) => (
        <Tag color={getImpactColor(impact)}>
          {impact === 'high' ? '高' : impact === 'medium' ? '中' : '低'}
        </Tag>
      )
    },
    {
      title: '工作量',
      dataIndex: 'effort',
      key: 'effort',
      width: 100,
      render: (effort: string) => (
        <Tag color="blue">
          {effort === 'high' ? '高' : effort === 'medium' ? '中' : '低'}
        </Tag>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const statusMap = {
          pending: { color: 'default', text: '待处理' },
          in_progress: { color: 'processing', text: '进行中' },
          completed: { color: 'success', text: '已完成' }
        }
        const config = statusMap[status as keyof typeof statusMap]
        return <Badge status={config.color as any} text={config.text} />
      }
    },
    {
      title: '预估时间',
      dataIndex: 'estimatedTime',
      key: 'estimatedTime',
      width: 100
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: () => (
        <Space>
          <Button type="link" size="small">
            开始
          </Button>
          <Button type="link" size="small">
            详情
          </Button>
        </Space>
      )
    }
  ]

  // 性能趋势数据
  const performanceTrendData = [
    { time: '00:00', cpu: 45, memory: 50, disk: 55, network: 30 },
    { time: '02:00', cpu: 50, memory: 52, disk: 56, network: 35 },
    { time: '04:00', cpu: 55, memory: 54, disk: 57, network: 40 },
    { time: '06:00', cpu: 60, memory: 56, disk: 58, network: 45 },
    { time: '08:00', cpu: 65, memory: 58, disk: 59, network: 50 },
    { time: '10:00', cpu: 70, memory: 60, disk: 60, network: 55 },
    { time: '12:00', cpu: 75, memory: 62, disk: 61, network: 60 },
    { time: '14:00', cpu: 70, memory: 60, disk: 60, network: 55 },
    { time: '16:00', cpu: 65, memory: 58, disk: 59, network: 50 },
    { time: '18:00', cpu: 60, memory: 56, disk: 58, network: 45 },
    { time: '20:00', cpu: 55, memory: 54, disk: 57, network: 40 },
    { time: '22:00', cpu: 50, memory: 52, disk: 56, network: 35 }
  ]

  return (
    <div style={{ padding: '24px' }}>
      <Card
        title={
          <Space>
            <RocketOutlined />
            <span>系统性能优化</span>
          </Space>
        }
        extra={
          <Space>
            <Switch
              checked={autoOptimize}
              onChange={setAutoOptimize}
              checkedChildren="自动优化"
              unCheckedChildren="手动模式"
            />
            <Button
              icon={<SettingOutlined />}
              onClick={() => setSettingsVisible(true)}
            >
              优化设置
            </Button>
            <Button
              icon={<ReloadOutlined />}
              loading={loading}
              onClick={loadPerformanceData}
            >
              刷新
            </Button>
          </Space>
        }
      >
        {/* 性能概览 */}
        <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
          <Col span={6}>
            <Card size="small">
              <Statistic
                title="CPU使用率"
                value={metrics?.cpu.usage || 0}
                suffix="%"
                valueStyle={{ color: getStatusColor(metrics?.cpu.usage || 0) }}
                prefix={<ThunderboltOutlined />}
              />
              <Progress
                percent={metrics?.cpu.usage || 0}
                strokeColor={getStatusColor(metrics?.cpu.usage || 0)}
                showInfo={false}
                size="small"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic
                title="内存使用率"
                value={metrics?.memory.usage || 0}
                suffix="%"
                valueStyle={{ color: getStatusColor(metrics?.memory.usage || 0) }}
                prefix={<DatabaseOutlined />}
              />
              <Progress
                percent={metrics?.memory.usage || 0}
                strokeColor={getStatusColor(metrics?.memory.usage || 0)}
                showInfo={false}
                size="small"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic
                title="磁盘使用率"
                value={metrics?.disk.usage || 0}
                suffix="%"
                valueStyle={{ color: getStatusColor(metrics?.disk.usage || 0) }}
                prefix={<CloudOutlined />}
              />
              <Progress
                percent={metrics?.disk.usage || 0}
                strokeColor={getStatusColor(metrics?.disk.usage || 0)}
                showInfo={false}
                size="small"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic
                title="响应时间"
                value={metrics?.application.responseTime || 0}
                suffix="ms"
                valueStyle={{ color: getStatusColor(metrics?.application.responseTime || 0) }}
                prefix={<MonitorOutlined />}
              />
              <Text type="secondary" style={{ fontSize: '12px' }}>
                平均响应时间
              </Text>
            </Card>
          </Col>
        </Row>

        {/* 性能趋势图 */}
        <Card title="性能趋势" size="small" style={{ marginBottom: '24px' }}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={performanceTrendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <RechartsTooltip />
              <Line type="monotone" dataKey="cpu" stroke="#8884d8" name="CPU使用率" />
              <Line type="monotone" dataKey="memory" stroke="#82ca9d" name="内存使用率" />
              <Line type="monotone" dataKey="disk" stroke="#ffc658" name="磁盘使用率" />
              <Line type="monotone" dataKey="network" stroke="#ff7300" name="网络使用率" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* 性能问题和优化建议 */}
        <Row gutter={[16, 16]}>
          <Col span={12}>
            <Card
              title={
                <Space>
                  <WarningOutlined />
                  <span>性能问题</span>
                  <Badge count={issues.filter(i => i.status === 'active').length} />
                </Space>
              }
              size="small"
            >
              <Table
                dataSource={issues}
                columns={issueColumns}
                pagination={{ pageSize: 5 }}
                size="small"
                scroll={{ y: 300 }}
              />
            </Card>
          </Col>
          <Col span={12}>
            <Card
              title={
                <Space>
                  <CheckCircleOutlined />
                  <span>优化建议</span>
                </Space>
              }
              size="small"
            >
              <Table
                dataSource={actions}
                columns={actionColumns}
                pagination={{ pageSize: 5 }}
                size="small"
                scroll={{ y: 300 }}
              />
            </Card>
          </Col>
        </Row>

        {/* 优化设置模态框 */}
        <Modal
          title="性能优化设置"
          open={settingsVisible}
          onCancel={() => setSettingsVisible(false)}
          footer={[
            <Button key="cancel" onClick={() => setSettingsVisible(false)}>
              取消
            </Button>,
            <Button key="save" type="primary" onClick={() => setSettingsVisible(false)}>
              保存设置
            </Button>
          ]}
          width={600}
        >
          <Form layout="vertical">
            <Form.Item label="CPU使用率阈值">
              <Slider
                range
                defaultValue={[60, 80]}
                marks={{
                  0: '0%',
                  60: '60%',
                  80: '80%',
                  100: '100%'
                }}
              />
            </Form.Item>
            <Form.Item label="内存使用率阈值">
              <Slider
                range
                defaultValue={[70, 85]}
                marks={{
                  0: '0%',
                  70: '70%',
                  85: '85%',
                  100: '100%'
                }}
              />
            </Form.Item>
            <Form.Item label="磁盘使用率阈值">
              <Slider
                range
                defaultValue={[75, 90]}
                marks={{
                  0: '0%',
                  75: '75%',
                  90: '90%',
                  100: '100%'
                }}
              />
            </Form.Item>
            <Form.Item label="响应时间阈值 (ms)">
              <InputNumber
                min={100}
                max={1000}
                defaultValue={200}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item label="自动优化策略">
              <Checkbox.Group
                options={[
                  { label: '自动清理缓存', value: 'cache' },
                  { label: '自动重启服务', value: 'restart' },
                  { label: '自动扩容', value: 'scale' },
                  { label: '自动备份', value: 'backup' }
                ]}
                defaultValue={['cache']}
              />
            </Form.Item>
          </Form>
        </Modal>
      </Card>
    </div>
  )
}

export default PerformanceOptimization












