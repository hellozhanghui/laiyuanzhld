import React, { useState, useEffect } from 'react'
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Space,
  Modal,
  message,
  Tag,
  Popconfirm,
  Tooltip,
  DatePicker,
  Descriptions,
  Statistic,
  Row,
  Col,
  Typography
} from 'antd'
import {
  SearchOutlined,
  ReloadOutlined,
  EyeOutlined,
  ClearOutlined,
  BarChartOutlined
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import type { Dayjs } from 'dayjs'
import { getLogs, clearLogs, getLogStats, type LogEntry, type LogStats } from '@/api/logs'

const { Title } = Typography
const { RangePicker } = DatePicker

const LogManagement: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [stats, setStats] = useState<LogStats | null>(null)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [searchForm, setSearchForm] = useState({
    keyword: '',
    userId: '',
    action: '',
    module: '',
    level: '' as 'debug' | 'info' | 'warn' | 'error' | '',
    timeRange: null as [Dayjs, Dayjs] | null
  })

  // 模态框状态
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null)

  // 获取操作日志列表
  const fetchLogs = async () => {
    setLoading(true)
    try {
      const response = await getLogs({
        page: pagination.current,
        size: pagination.pageSize,
        keyword: searchForm.keyword,
        userId: searchForm.userId,
        action: searchForm.action,
        module: searchForm.module,
        level: searchForm.level || undefined,
        startTime: searchForm.timeRange?.[0]?.format('YYYY-MM-DD HH:mm:ss'),
        endTime: searchForm.timeRange?.[1]?.format('YYYY-MM-DD HH:mm:ss')
      })

      if (response.success) {
        setLogs(response.data.list)
        setPagination(prev => ({
          ...prev,
          total: response.data.total
        }))
      }
    } catch (error) {
      message.error('获取操作日志失败')
    } finally {
      setLoading(false)
    }
  }

  // 获取日志统计
  const fetchStats = async () => {
    try {
      const response = await getLogStats()
      if (response.success) {
        setStats(response.data)
      }
    } catch (error) {
      message.error('获取日志统计失败')
    }
  }

  useEffect(() => {
    fetchLogs()
    fetchStats()
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [pagination.current, pagination.pageSize, searchForm])

  // 搜索
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }))
    fetchLogs()
  }

  // 重置搜索
  const handleReset = () => {
    setSearchForm({
      keyword: '',
      userId: '',
      action: '',
      module: '',
      level: '',
      timeRange: null
    })
    setPagination(prev => ({ ...prev, current: 1 }))
  }

  // 查看日志详情
  const handleViewDetail = (log: LogEntry) => {
    setSelectedLog(log)
    setDetailModalVisible(true)
  }

  // 批量删除
  const handleBatchDelete = async () => {
    try {
      const response = await clearLogs('yes')
      if (response.success) {
        message.success('清空操作日志成功')
        fetchLogs()
        fetchStats()
      }
    } catch (error) {
      message.error('清空操作日志失败')
    }
  }

  // 时间范围选择
  const handleTimeRangeChange = (dates: any) => {
    setSearchForm(prev => ({
      ...prev,
      timeRange: dates
    }))
  }

  // 获取日志级别标签颜色
  const getLevelColor = (level: string) => {
    switch (level) {
      case 'error': return 'red'
      case 'warn': return 'orange'
      case 'info': return 'blue'
      case 'debug': return 'gray'
      default: return 'default'
    }
  }

  // 表格列配置
  const columns: ColumnsType<LogEntry> = [
    {
      title: '用户名',
      dataIndex: 'userRealName',
      width: 120,
      render: (text, record) => text || record.username,
      ellipsis: true
    },
    {
      title: '操作',
      dataIndex: 'action',
      width: 120,
      ellipsis: true
    },
    {
      title: '模块',
      dataIndex: 'module',
      width: 120,
      ellipsis: true
    },
    {
      title: '级别',
      dataIndex: 'level',
      width: 80,
      render: (level) => (
        <Tag color={getLevelColor(level)}>
          {level.toUpperCase()}
        </Tag>
      )
    },
    {
      title: '描述',
      dataIndex: 'description',
      width: 300,
      ellipsis: true
    },
    {
      title: 'IP地址',
      dataIndex: 'ip',
      width: 120,
      ellipsis: true
    },
    {
      title: '操作时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (date) => new Date(date).toLocaleString(),
      ellipsis: true
    },
    {
      title: '操作',
      width: 100,
      render: (_, record) => (
        <Space>
          <Tooltip title="查看详情">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleViewDetail(record)}
            />
          </Tooltip>
        </Space>
      )
    }
  ]

  return (
    <div>
      {/* 统计卡片 */}
      {stats && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Card>
              <Statistic
                title="总日志数"
                value={stats.total}
                prefix={<BarChartOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="今日日志数"
                value={stats.today}
                prefix={<BarChartOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="活跃模块数"
                value={stats.moduleStats.length}
                prefix={<BarChartOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="活跃操作数"
                value={stats.actionStats.length}
                prefix={<BarChartOutlined />}
              />
            </Card>
          </Col>
        </Row>
      )}

      <Card>
        <Title level={3}>操作日志管理</Title>

        {/* 搜索表单 */}
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder="搜索描述或详情"
              prefix={<SearchOutlined />}
              value={searchForm.keyword}
              onChange={(e) => setSearchForm(prev => ({ ...prev, keyword: e.target.value }))}
              style={{ width: 200 }}
            />
            <Select
              placeholder="选择模块"
              value={searchForm.module}
              onChange={(value) => setSearchForm(prev => ({ ...prev, module: value }))}
              style={{ width: 120 }}
              allowClear
            >
              {stats?.moduleStats.map(stat => (
                <Select.Option key={stat.module} value={stat.module}>
                  {stat.module}
                </Select.Option>
              ))}
            </Select>
            <Select
              placeholder="选择操作"
              value={searchForm.action}
              onChange={(value) => setSearchForm(prev => ({ ...prev, action: value }))}
              style={{ width: 120 }}
              allowClear
            >
              {stats?.actionStats.map(stat => (
                <Select.Option key={stat.action} value={stat.action}>
                  {stat.action}
                </Select.Option>
              ))}
            </Select>
            <Select
              placeholder="选择级别"
              value={searchForm.level}
              onChange={(value) => setSearchForm(prev => ({ ...prev, level: value }))}
              style={{ width: 120 }}
              allowClear
            >
              <Select.Option value="debug">DEBUG</Select.Option>
              <Select.Option value="info">INFO</Select.Option>
              <Select.Option value="warn">WARN</Select.Option>
              <Select.Option value="error">ERROR</Select.Option>
            </Select>
            <RangePicker
              value={searchForm.timeRange}
              onChange={handleTimeRangeChange}
              style={{ width: 240 }}
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
              搜索
            </Button>
            <Button icon={<ReloadOutlined />} onClick={handleReset}>
              重置
            </Button>
            <Popconfirm
              title="确定要清空所有操作日志吗？"
              description="此操作不可恢复，请谨慎操作。"
              onConfirm={handleBatchDelete}
              okText="确定"
              cancelText="取消"
            >
              <Button type="primary" danger icon={<ClearOutlined />}>
                清空日志
              </Button>
            </Popconfirm>
          </Space>
        </div>

        {/* 日志列表 */}
        <Table
          columns={columns}
          dataSource={logs}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
            onChange: (page, pageSize) => {
              setPagination(prev => ({ ...prev, current: page, pageSize }))
            }
          }}
          scroll={{ x: 800 }}
        />
      </Card>

      {/* 日志详情模态框 */}
      <Modal
        title="操作日志详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            关闭
          </Button>
        ]}
        width={700}
        destroyOnClose
      >
        {selectedLog && (
          <Descriptions column={1} bordered>
            <Descriptions.Item label="用户ID">{selectedLog.userId}</Descriptions.Item>
            <Descriptions.Item label="用户名">{selectedLog.username}</Descriptions.Item>
            <Descriptions.Item label="用户姓名">{selectedLog.userRealName || '-'}</Descriptions.Item>
            <Descriptions.Item label="操作">{selectedLog.action}</Descriptions.Item>
            <Descriptions.Item label="模块">{selectedLog.module}</Descriptions.Item>
            <Descriptions.Item label="级别">
              <Tag color={getLevelColor(selectedLog.level)}>
                {selectedLog.level.toUpperCase()}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="描述">{selectedLog.description}</Descriptions.Item>
            <Descriptions.Item label="详情">
              <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {selectedLog.details || '无'}
              </pre>
            </Descriptions.Item>
            <Descriptions.Item label="IP地址">{selectedLog.ip || '-'}</Descriptions.Item>
            <Descriptions.Item label="用户代理">{selectedLog.userAgent || '-'}</Descriptions.Item>
            <Descriptions.Item label="操作时间">
              {new Date(selectedLog.createdAt).toLocaleString()}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  )
}

export default LogManagement
