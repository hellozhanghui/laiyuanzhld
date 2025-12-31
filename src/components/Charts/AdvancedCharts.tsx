import React, { useState } from 'react'
import { Card, Row, Col, Select, DatePicker, Button, Space, Statistic, Progress } from 'antd'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ScatterChart,
  Scatter,
  ComposedChart
} from 'recharts'
import {
  LineChartOutlined,
  BarChartOutlined,
  PieChartOutlined,
  RadarChartOutlined,
  DotChartOutlined,
  DownloadOutlined,
  ReloadOutlined
} from '@ant-design/icons'

const { RangePicker } = DatePicker
const { Option } = Select

interface ChartData {
  name: string
  value: number
  [key: string]: any
}

interface AdvancedChartsProps {
  title?: string
  data?: ChartData[]
  type?: 'line' | 'area' | 'bar' | 'pie' | 'radar' | 'scatter' | 'composed'
  height?: number
  onRefresh?: () => void
}

const AdvancedCharts: React.FC<AdvancedChartsProps> = ({
  title = '数据可视化',
  data = [],
  type = 'line',
  height = 400,
  onRefresh
}) => {
  const [selectedType, setSelectedType] = useState(type)
  const [timeRange, setTimeRange] = useState<[any, any] | null>(null)

  // 使用正式数据或空数组，不再依赖内部模拟数据以避免混乱
  const chartData: any[] = data && data.length > 0 ? data : []
  const hasData = chartData.length > 0

  // 动态饼图数据
  const lastDataPoint = hasData ? chartData[chartData.length - 1] : {}
  const pieData = hasData ? [
    { name: '在线设备', value: lastDataPoint.在线设备 || lastDataPoint.value || 0, color: '#52c41a' },
    { name: '离线设备', value: lastDataPoint.离线设备 || 0, color: '#d9d9d9' },
    { name: '故障设备', value: lastDataPoint.故障设备 || 0, color: '#ff4d4f' },
    { name: '维护设备', value: lastDataPoint.维护设备 || 0, color: '#faad14' }
  ].filter(item => item.value > 0) : []

  // 如果没有具体状态数据，展示空状态
  if (pieData.length === 0 && hasData) {
    pieData.push({ name: '无状态数据', value: 0, color: '#d9d9d9' })
  }

  const radarData = [
    { subject: '设备稳定性', A: 95, B: 85, fullMark: 100 },
    { subject: '响应速度', A: 88, B: 92, fullMark: 100 },
    { subject: '故障率', A: 92, B: 78, fullMark: 100 },
    { subject: '维护效率', A: 85, B: 90, fullMark: 100 },
    { subject: '用户满意度', A: 90, B: 88, fullMark: 100 }
  ]

  const scatterData = [
    { x: 100, y: 200, z: 200 },
    { x: 120, y: 100, z: 260 },
    { x: 170, y: 300, z: 400 },
    { x: 140, y: 250, z: 280 },
    { x: 150, y: 400, z: 500 },
    { x: 110, y: 280, z: 200 }
  ]

  // 渲染不同类型的图表
  const renderChart = () => {
    switch (selectedType) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="设备数量" stroke="#8884d8" strokeWidth={2} />
              <Line type="monotone" dataKey="告警数量" stroke="#82ca9d" strokeWidth={2} />
              <Line type="monotone" dataKey="工单数量" stroke="#ffc658" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        )

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="设备数量" stackId="1" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
              <Area type="monotone" dataKey="告警数量" stackId="1" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.6} />
              <Area type="monotone" dataKey="工单数量" stackId="1" stroke="#ffc658" fill="#ffc658" fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        )

      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="设备数量" fill="#8884d8" />
              <Bar dataKey="告警数量" fill="#82ca9d" />
              <Bar dataKey="工单数量" fill="#ffc658" />
            </BarChart>
          </ResponsiveContainer>
        )

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent = 0 }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )

      case 'radar':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="subject" />
              <PolarRadiusAxis angle={30} domain={[0, 100]} />
              <Radar name="当前系统" dataKey="A" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
              <Radar name="对比系统" dataKey="B" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.6} />
              <Legend />
            </RadarChart>
          </ResponsiveContainer>
        )

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <ScatterChart>
              <CartesianGrid />
              <XAxis type="number" dataKey="x" name="设备数量" />
              <YAxis type="number" dataKey="y" name="告警数量" />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} />
              <Legend />
              <Scatter name="数据点" data={scatterData} fill="#8884d8" />
            </ScatterChart>
          </ResponsiveContainer>
        )

      case 'composed':
        return (
          <ResponsiveContainer width="100%" height={height}>
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="设备数量" fill="#8884d8" />
              <Line type="monotone" dataKey="在线率" stroke="#ff7300" strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        )

      default:
        return null
    }
  }

  // 计算统计数据
  const getStats = () => {
    if (chartData.length === 0) return {}

    // 对于趋势图点对点汇总，通常取最后一个点代表当前状态
    const latest: any = chartData[chartData.length - 1] || {}

    // 如果是告警或工单，且看起来像是计数（而不是累积），可能需要求和，
    // 但为了让顶层卡片一致，我们这里统一取最新值，或根据字段性质处理
    const totalDevices = latest.设备数量 || latest.value || 0
    const totalAlarms = chartData.reduce((sum, item) => sum + (item.告警数量 || 0), 0)
    const totalWorkOrders = chartData.reduce((sum, item) => sum + (item.工单数量 || 0), 0)
    const avgOnlineRate = latest.在线率 || 0

    return {
      totalDevices,
      totalAlarms,
      totalWorkOrders,
      avgOnlineRate: typeof avgOnlineRate === 'number' ? avgOnlineRate.toFixed(1) : avgOnlineRate
    }
  }

  const stats = getStats()

  return (
    <Card
      title={
        <Space>
          {selectedType === 'line' && <LineChartOutlined />}
          {selectedType === 'bar' && <BarChartOutlined />}
          {selectedType === 'pie' && <PieChartOutlined />}
          {selectedType === 'radar' && <RadarChartOutlined />}
          {selectedType === 'scatter' && <DotChartOutlined />}
          {title}
        </Space>
      }
      extra={
        <Space>
          <Select
            value={selectedType}
            onChange={setSelectedType}
            style={{ width: 120 }}
          >
            <Option value="line">折线图</Option>
            <Option value="area">面积图</Option>
            <Option value="bar">柱状图</Option>
            <Option value="pie">饼图</Option>
            <Option value="radar">雷达图</Option>
            <Option value="scatter">散点图</Option>
            <Option value="composed">组合图</Option>
          </Select>
          <RangePicker
            value={timeRange as any}
            onChange={(dates) => setTimeRange(dates as any)}
            placeholder={['开始时间', '结束时间']}
          />
          <Button icon={<ReloadOutlined />} onClick={onRefresh}>
            刷新
          </Button>
          <Button icon={<DownloadOutlined />}>
            导出
          </Button>
        </Space>
      }
    >
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="设备总数"
              value={stats.totalDevices}
              suffix="台"
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="告警总数"
              value={stats.totalAlarms}
              suffix="次"
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="工单总数"
              value={stats.totalWorkOrders}
              suffix="个"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic
              title="平均在线率"
              value={stats.avgOnlineRate}
              suffix="%"
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 图表区域 */}
      <div style={{ height }}>
        {renderChart()}
      </div>

      {/* 进度条 */}
      {selectedType === 'pie' && (
        <div style={{ marginTop: 24 }}>
          <h4>设备状态分布</h4>
          {pieData.map((item, index) => (
            <div key={index} style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>{item.name}</span>
                <span>{item.value}%</span>
              </div>
              <Progress
                percent={item.value}
                strokeColor={item.color}
                showInfo={false}
                size="small"
              />
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

export default AdvancedCharts
