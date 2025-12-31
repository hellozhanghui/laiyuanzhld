import React, { useState } from 'react'
import { Card, Row, Col, Statistic, DatePicker, Select, Space, Button, Tabs } from 'antd'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts'
import {
  FileTextOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { getWorkOrderStats } from '@/api/workOrders'
import dayjs from 'dayjs'
import ReportGenerator from '@/components/WorkOrder/ReportGenerator'

const { RangePicker } = DatePicker
const { Option } = Select

const WorkOrderStatistics: React.FC = () => {
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(30, 'day'),
    dayjs()
  ])
  const [timeUnit, setTimeUnit] = useState<'day' | 'week' | 'month'>('day')

  // 获取工单统计数据
  const { isLoading } = useQuery({
    queryKey: ['work-order-stats', dateRange, timeUnit],
    queryFn: () => getWorkOrderStats({
      startDate: dateRange[0].format('YYYY-MM-DD'),
      endDate: dateRange[1].format('YYYY-MM-DD'),
      timeUnit
    }),
    enabled: !!dateRange[0] && !!dateRange[1]
  })

  // 模拟数据
  const mockStats = {
    total: 156,
    pending: 23,
    inProgress: 45,
    completed: 88,
    cancelled: 12,
    avgProcessTime: 4.5,
    completionRate: 85.2
  }

  // 工单状态趋势数据
  const trendData = [
    { date: '01-01', pending: 20, inProgress: 35, completed: 65, cancelled: 5 },
    { date: '01-02', pending: 25, inProgress: 40, completed: 70, cancelled: 8 },
    { date: '01-03', pending: 30, inProgress: 45, completed: 75, cancelled: 10 },
    { date: '01-04', pending: 28, inProgress: 42, completed: 78, cancelled: 7 },
    { date: '01-05', pending: 23, inProgress: 38, completed: 82, cancelled: 6 },
    { date: '01-06', pending: 20, inProgress: 35, completed: 85, cancelled: 5 },
    { date: '01-07', pending: 18, inProgress: 32, completed: 88, cancelled: 4 }
  ]

  // 工单类型分布数据
  const typeData = [
    { name: '设备维护', value: 45, color: '#1890ff' },
    { name: '故障维修', value: 32, color: '#f5222d' },
    { name: '定期巡检', value: 28, color: '#52c41a' },
    { name: '应急处理', value: 15, color: '#faad14' },
    { name: '其他', value: 8, color: '#722ed1' }
  ]

  // 处理时长分布数据
  const durationData = [
    { range: '0-2小时', count: 25, percentage: 16 },
    { range: '2-4小时', count: 45, percentage: 29 },
    { range: '4-8小时', count: 38, percentage: 24 },
    { range: '8-24小时', count: 28, percentage: 18 },
    { range: '24小时以上', count: 20, percentage: 13 }
  ]

  // 负责人工作量数据
  const assigneeData = [
    { name: '张三', completed: 25, pending: 3, avgTime: 3.2 },
    { name: '李四', completed: 22, pending: 5, avgTime: 4.1 },
    { name: '王五', completed: 18, pending: 2, avgTime: 2.8 },
    { name: '赵六', completed: 15, pending: 4, avgTime: 5.2 },
    { name: '钱七', completed: 12, pending: 1, avgTime: 3.5 }
  ]



  return (
    <div>
      <Tabs
        defaultActiveKey="charts"
        size="large"
        items={[
          {
            key: 'charts',
            label: '图表统计',
            children: (
          <>
          <Card style={{ marginBottom: 16 }}>
            <Space>
              <span>统计时间：</span>
              <RangePicker
                value={dateRange}
                onChange={(dates) => dates && setDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs])}
                style={{ width: 250 }}
              />
              <span>时间单位：</span>
              <Select
                value={timeUnit}
                onChange={setTimeUnit}
                style={{ width: 100 }}
              >
                <Option value="day">按天</Option>
                <Option value="week">按周</Option>
                <Option value="month">按月</Option>
              </Select>
              <Button type="primary">刷新数据</Button>
            </Space>
          </Card>

      {/* 统计概览 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总工单数"
              value={mockStats.total}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="待处理"
              value={mockStats.pending}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="已完成"
              value={mockStats.completed}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="完成率"
              value={mockStats.completionRate}
              suffix="%"
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        {/* 工单状态趋势 */}
        <Col xs={24} lg={12}>
          <Card title="工单状态趋势" loading={isLoading}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="pending" stroke="#faad14" name="待处理" />
                <Line type="monotone" dataKey="inProgress" stroke="#1890ff" name="处理中" />
                <Line type="monotone" dataKey="completed" stroke="#52c41a" name="已完成" />
                <Line type="monotone" dataKey="cancelled" stroke="#f5222d" name="已取消" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* 工单类型分布 */}
        <Col xs={24} lg={12}>
          <Card title="工单类型分布" loading={isLoading}>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={typeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name} ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {typeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* 处理时长分布 */}
        <Col xs={24} lg={12}>
          <Card title="处理时长分布" loading={isLoading}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={durationData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="range" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#1890ff" name="工单数量" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* 负责人工作量 */}
        <Col xs={24} lg={12}>
          <Card title="负责人工作量" loading={isLoading}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={assigneeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" fill="#52c41a" name="已完成" />
                <Bar dataKey="pending" fill="#faad14" name="待处理" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* 详细统计表格 */}
      <Card title="详细统计" style={{ marginTop: 16 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <h4>处理时长统计</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <th style={{ padding: '8px', textAlign: 'left' }}>时长范围</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>工单数量</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>占比</th>
                </tr>
              </thead>
              <tbody>
                {durationData.map((item, index) => (
                  <tr key={index} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '8px' }}>{item.range}</td>
                    <td style={{ padding: '8px', textAlign: 'center' }}>{item.count}</td>
                    <td style={{ padding: '8px', textAlign: 'center' }}>{item.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Col>
          <Col xs={24} lg={12}>
            <h4>负责人统计</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <th style={{ padding: '8px', textAlign: 'left' }}>负责人</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>已完成</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>待处理</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>平均时长</th>
                </tr>
              </thead>
              <tbody>
                {assigneeData.map((item, index) => (
                  <tr key={index} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '8px' }}>{item.name}</td>
                    <td style={{ padding: '8px', textAlign: 'center' }}>{item.completed}</td>
                    <td style={{ padding: '8px', textAlign: 'center' }}>{item.pending}</td>
                    <td style={{ padding: '8px', textAlign: 'center' }}>{item.avgTime}小时</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Col>
        </Row>
      </Card>
      </>
            )
          },
          {
            key: 'reports',
            label: '报表生成',
            children: (
              <ReportGenerator
                onGenerate={(reportData) => {
                  // 报表生成逻辑
                }}
              />
            )
          }
        ]}
      />
    </div>
  )
}

export default WorkOrderStatistics
