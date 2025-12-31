import React from 'react'
import {
  Card,
  Row,
  Col,
  Statistic,
  Progress,
  Empty,
  Spin
} from 'antd'
import {
  DatabaseOutlined,
  AlertOutlined,
  CheckCircleOutlined,
  BulbOutlined
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { getDevices } from '@/api/devices'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'

const AssetStatistics: React.FC = () => {
  // 获取设备统计数据
  const { data: devicesData, isLoading } = useQuery({
    queryKey: ['devices-stats'],
    queryFn: () => getDevices({ page: 1, size: 1000 }) // 获取所有设备用于统计
  })

  // 计算统计数据
  const stats = React.useMemo(() => {
    if (!devicesData?.data?.list) {
      return {
        total: 0,
        byType: [],
        byStatus: [],
        onlineRate: 0,
        normalRate: 0
      }
    }

    const devices = devicesData.data.list
    const total = devices.length

    // 按类型统计
    const typeCount: Record<string, number> = {}
    devices.forEach(device => {
      typeCount[device.type] = (typeCount[device.type] || 0) + 1
    })

    const byType = Object.entries(typeCount).map(([type, count]) => ({
      name: type === 'lantern' ? '迎宾灯笼' :
            type === 'streetlight' ? '路灯' :
            type === 'controller' ? '控制器' :
            type === 'sensor' ? '传感器' : type,
      value: count,
      percentage: ((count / total) * 100).toFixed(1)
    }))

    // 按状态统计
    const statusCount: Record<string, number> = {}
    devices.forEach(device => {
      statusCount[device.status] = (statusCount[device.status] || 0) + 1
    })

    const byStatus = Object.entries(statusCount).map(([status, count]) => ({
      name: status === 'normal' ? '正常' :
            status === 'fault' ? '故障' :
            status === 'maintenance' ? '维修' :
            status === 'offline' ? '离线' : status,
      value: count,
      percentage: ((count / total) * 100).toFixed(1)
    }))

    const onlineCount = devices.filter(d => d.online).length
    const normalCount = devices.filter(d => d.status === 'normal').length

    return {
      total,
      byType,
      byStatus,
      onlineRate: total > 0 ? (onlineCount / total * 100) : 0,
      normalRate: total > 0 ? (normalCount / total * 100) : 0
    }
  }, [devicesData])

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8']

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
      </div>
    )
  }

  if (stats.total === 0) {
    return (
      <Card>
        <Empty
          description="暂无资产统计数据"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </Card>
    )
  }

  return (
    <div>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总资产数"
              value={stats.total}
              prefix={<DatabaseOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="在线率"
              value={stats.onlineRate}
              prefix={<CheckCircleOutlined />}
              suffix="%"
              valueStyle={{ color: '#1890ff' }}
              precision={1}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="正常率"
              value={stats.normalRate}
              prefix={<BulbOutlined />}
              suffix="%"
              valueStyle={{ color: '#52c41a' }}
              precision={1}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="故障率"
              value={100 - stats.normalRate}
              prefix={<AlertOutlined />}
              suffix="%"
              valueStyle={{ color: '#ff4d4f' }}
              precision={1}
            />
          </Card>
        </Col>
      </Row>

      {/* 图表区域 */}
      <Row gutter={16}>
        <Col span={12}>
          <Card title="资产类型分布" style={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.byType}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name}: ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {stats.byType.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col span={12}>
          <Card title="资产状态分布" style={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byStatus}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#8884d8" name="数量" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* 状态进度条 */}
      <Row gutter={16} style={{ marginTop: 24 }}>
        <Col span={12}>
          <Card title="设备在线状态">
            <div style={{ marginBottom: 8 }}>
              <span>在线设备: {Math.round(stats.total * stats.onlineRate / 100)} / {stats.total}</span>
            </div>
            <Progress
              percent={stats.onlineRate}
              status={stats.onlineRate > 80 ? 'success' : stats.onlineRate > 50 ? 'normal' : 'exception'}
              strokeColor={stats.onlineRate > 80 ? '#52c41a' : stats.onlineRate > 50 ? '#1890ff' : '#ff4d4f'}
            />
          </Card>
        </Col>

        <Col span={12}>
          <Card title="设备正常状态">
            <div style={{ marginBottom: 8 }}>
              <span>正常设备: {Math.round(stats.total * stats.normalRate / 100)} / {stats.total}</span>
            </div>
            <Progress
              percent={stats.normalRate}
              status={stats.normalRate > 80 ? 'success' : stats.normalRate > 50 ? 'normal' : 'exception'}
              strokeColor={stats.normalRate > 80 ? '#52c41a' : stats.normalRate > 50 ? '#1890ff' : '#ff4d4f'}
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default AssetStatistics
