import React from 'react'
import { Row, Col, Card, Statistic, Table, Tag, Button, Space, message } from 'antd'
import {
  BulbOutlined,
  AlertOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDashboardStats, getLatestAlarms } from '@/api/dashboard'
import { acknowledgeAlarm } from '@/api/alarms'
import { Alarm } from '@/api/types'
import { useAuthStore } from '@/stores/auth'
import ReactECharts from 'echarts-for-react'
import './index.css'

const Dashboard: React.FC = () => {
  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  // 获取仪表板统计数据 - 优化缓存策略
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: getDashboardStats,
    staleTime: 5 * 60 * 1000, // 5分钟内数据被认为是新鲜的
    refetchInterval: 60000, // 1分钟刷新一次，减少频率
    refetchOnWindowFocus: false, // 窗口聚焦时不自动刷新
  })

  // 获取最新告警 - 优化缓存策略
  const { data: alarms, isLoading: alarmsLoading } = useQuery({
    queryKey: ['latest-alarms'],
    queryFn: getLatestAlarms,
    staleTime: 2 * 60 * 1000, // 2分钟内数据被认为是新鲜的
    refetchInterval: 30000, // 30秒刷新一次，减少频率
    refetchOnWindowFocus: false, // 窗口聚焦时不自动刷新
  })

  // 确认告警
  const acknowledgeMutation = useMutation({
    mutationFn: (alarmId: string) => acknowledgeAlarm(alarmId, user?.realName || 'Unknown'),
    onSuccess: () => {
      message.success('告警确认成功')
      queryClient.invalidateQueries({ queryKey: ['latest-alarms'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
    onError: () => {
      message.error('告警确认失败')
    }
  })

  // 处理确认告警
  const handleAcknowledgeAlarm = (alarmId: string) => {
    acknowledgeMutation.mutate(alarmId)
  }

  // 处理创建工单
  const handleCreateWorkOrder = (_alarmId: string) => {
    message.info('工单创建功能开发中...')
  }

  // 设备状态统计图表配置
  const deviceStatusOption = {
    title: {
      text: '设备状态分布',
      left: 'center',
      textStyle: {
        fontSize: 14,
        fontWeight: 'normal'
      }
    },
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      data: ['在线', '离线', '故障', '维护']
    },
    series: [
      {
        name: '设备状态',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: '18',
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: [
          { value: stats?.data?.onlineDevices || 0, name: '在线', itemStyle: { color: '#52c41a' } },
          { value: stats?.data?.offlineDevices || 0, name: '离线', itemStyle: { color: '#ff4d4f' } },
          { value: (stats?.data?.totalDevices || 0) - (stats?.data?.onlineDevices || 0) - (stats?.data?.offlineDevices || 0), name: '故障', itemStyle: { color: '#faad14' } },
          { value: 0, name: '维护', itemStyle: { color: '#1890ff' } }
        ]
      }
    ]
  }

  // 告警趋势图表配置
  const alarmTrendOption = {
    title: {
      text: '告警趋势',
      left: 'center',
      textStyle: {
        fontSize: 14,
        fontWeight: 'normal'
      }
    },
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      data: ['严重告警', '警告告警', '信息告警'],
      bottom: 0
    },
    xAxis: {
      type: 'category',
      data: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00']
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '严重告警',
        type: 'line',
        data: [3, 2, 1, 4, 2, 3, 1],
        itemStyle: { color: '#ff4d4f' }
      },
      {
        name: '警告告警',
        type: 'line',
        data: [8, 6, 5, 9, 7, 8, 6],
        itemStyle: { color: '#faad14' }
      },
      {
        name: '信息告警',
        type: 'line',
        data: [15, 12, 10, 16, 14, 15, 12],
        itemStyle: { color: '#1890ff' }
      }
    ]
  }

  // 最新告警表格列配置
  const alarmColumns = [
    {
      title: '告警等级',
      dataIndex: 'level',
      key: 'level',
      render: (level: string) => {
        const levelConfig = {
          critical: { color: 'red', text: '严重' },
          warning: { color: 'orange', text: '警告' },
          info: { color: 'blue', text: '信息' }
        }
        const config = levelConfig[level as keyof typeof levelConfig]
        return <Tag color={config.color}>{config.text}</Tag>
      }
    },
    {
      title: '告警描述',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: '设备名称',
      dataIndex: 'deviceName',
      key: 'deviceName'
    },
    {
      title: '告警时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (time: string) => new Date(time).toLocaleString()
    },
    {
      title: '状态',
      dataIndex: 'acknowledged',
      key: 'acknowledged',
      render: (acknowledged: boolean) => (
        <Tag color={acknowledged ? 'green' : 'red'}>
          {acknowledged ? '已确认' : '未确认'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Alarm) => (
        <Space>
          {!record.acknowledged && (
            <Button
              type="link"
              size="small"
              onClick={() => handleAcknowledgeAlarm(record.id)}
            >
              确认
            </Button>
          )}
          <Button
            type="link"
            size="small"
            onClick={() => handleCreateWorkOrder(record.id)}
          >
            派单
          </Button>
        </Space>
      )
    }
  ]

  return (
    <div className="dashboard">
      {/* KPI统计卡片 */}
      <Row gutter={[16, 16]} className="stats-row">
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="设备总数"
              value={stats?.data?.totalDevices || 0}
              prefix={<BulbOutlined />}
              loading={statsLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="在线设备"
              value={stats?.data?.onlineDevices || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
              loading={statsLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="未处理告警"
              value={stats?.data?.unhandledAlarms || 0}
              prefix={<AlertOutlined />}
              valueStyle={{ color: '#ff4d4f' }}
              loading={statsLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="今日能耗(kWh)"
              value={stats?.data?.energyConsumption || 0}
              prefix={<ThunderboltOutlined />}
              precision={2}
              loading={statsLoading}
            />
          </Card>
        </Col>
      </Row>

      {/* 图表区域 */}
      <Row gutter={[16, 16]} className="charts-row">
        <Col xs={24} lg={12}>
          <Card title="设备状态分布" className="chart-card">
            <ReactECharts option={deviceStatusOption} style={{ height: '300px' }} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="告警趋势" className="chart-card">
            <ReactECharts option={alarmTrendOption} style={{ height: '300px' }} />
          </Card>
        </Col>
      </Row>

      {/* 最新告警表格 */}
      <Row gutter={[16, 16]} className="table-row">
        <Col span={24}>
          <Card
            title={
              <Space>
                <AlertOutlined />
                最新告警
              </Space>
            }
            extra={
              <Button type="link" onClick={() => console.log('查看全部告警')}>
                查看全部
              </Button>
            }
          >
            <Table
              columns={alarmColumns}
              dataSource={alarms?.data?.list || []}
              loading={alarmsLoading}
              pagination={false}
              size="small"
              rowKey="id"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard
