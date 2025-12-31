import React, { useState } from 'react'
import { Card, Form, Select, DatePicker, Button, Space, Table, message, Modal } from 'antd'
import {
  FileTextOutlined,
  DownloadOutlined,
  EyeOutlined,
  PrinterOutlined,
  BarChartOutlined
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { getWorkOrderStats } from '@/api/workOrders'
import dayjs from 'dayjs'

const { Option } = Select
const { RangePicker } = DatePicker

interface ReportGeneratorProps {
  onGenerate?: (reportData: any) => void
}

interface ReportData {
  summary: {
    total: number
    completed: number
    pending: number
    inProgress: number
    cancelled: number
    completionRate: number
    avgProcessTime: number
  }
  trends: Array<{
    date: string
    created: number
    completed: number
  }>
  topIssues: Array<{
    type: string
    count: number
    percentage: number
  }>
  performance: Array<{
    assignee: string
    completed: number
    avgTime: number
    rating: number
  }>
}

const ReportGenerator: React.FC<ReportGeneratorProps> = ({
  onGenerate
}) => {
  const [form] = Form.useForm()
  const [reportType, setReportType] = useState<string>('summary')
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(30, 'day'),
    dayjs()
  ])
  const [previewVisible, setPreviewVisible] = useState(false)
  const [reportData, setReportData] = useState<ReportData | null>(null)

  // 获取统计数据
  const { isLoading } = useQuery({
    queryKey: ['work-order-stats', dateRange],
    queryFn: () => getWorkOrderStats({
      startDate: dateRange[0].format('YYYY-MM-DD'),
      endDate: dateRange[1].format('YYYY-MM-DD')
    }),
    enabled: !!dateRange[0] && !!dateRange[1]
  })

  // 生成报表数据
  const generateReport = () => {
    const mockData: ReportData = {
      summary: {
        total: 156,
        completed: 132,
        pending: 15,
        inProgress: 8,
        cancelled: 1,
        completionRate: 84.6,
        avgProcessTime: 4.2
      },
      trends: [
        { date: '2024-01-15', created: 12, completed: 10 },
        { date: '2024-01-16', created: 15, completed: 13 },
        { date: '2024-01-17', created: 18, completed: 16 },
        { date: '2024-01-18', created: 14, completed: 12 },
        { date: '2024-01-19', created: 20, completed: 18 },
        { date: '2024-01-20', created: 16, completed: 14 }
      ],
      topIssues: [
        { type: '设备维护', count: 45, percentage: 28.8 },
        { type: '故障维修', count: 32, percentage: 20.5 },
        { type: '定期巡检', count: 28, percentage: 17.9 },
        { type: '应急处理', count: 15, percentage: 9.6 },
        { type: '其他', count: 8, percentage: 5.1 }
      ],
      performance: [
        { assignee: '张三', completed: 25, avgTime: 3.2, rating: 4.5 },
        { assignee: '李四', completed: 22, avgTime: 4.1, rating: 4.2 },
        { assignee: '王五', completed: 18, avgTime: 2.8, rating: 4.8 },
        { assignee: '赵六', completed: 15, avgTime: 5.2, rating: 3.9 },
        { assignee: '钱七', completed: 12, avgTime: 3.5, rating: 4.1 }
      ]
    }

    setReportData(mockData)
    onGenerate?.(mockData)
    message.success('报表生成成功')
  }

  // 预览报表
  const previewReport = () => {
    if (!reportData) {
      message.warning('请先生成报表')
      return
    }
    setPreviewVisible(true)
  }

  // 导出报表
  const exportReport = (format: 'pdf' | 'excel') => {
    if (!reportData) {
      message.warning('请先生成报表')
      return
    }
    message.success(`${format.toUpperCase()}报表导出功能开发中...`)
  }

  // 打印报表
  const printReport = () => {
    if (!reportData) {
      message.warning('请先生成报表')
      return
    }
    window.print()
  }

  const summaryColumns = [
    {
      title: '指标',
      dataIndex: 'metric',
      key: 'metric',
    },
    {
      title: '数值',
      dataIndex: 'value',
      key: 'value',
    },
    {
      title: '单位',
      dataIndex: 'unit',
      key: 'unit',
    }
  ]

  const trendColumns = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
    },
    {
      title: '创建工单',
      dataIndex: 'created',
      key: 'created',
    },
    {
      title: '完成工单',
      dataIndex: 'completed',
      key: 'completed',
    },
    {
      title: '完成率',
      key: 'rate',
      render: (_: any, record: any) => `${((record.completed / record.created) * 100).toFixed(1)}%`
    }
  ]

  const issueColumns = [
    {
      title: '问题类型',
      dataIndex: 'type',
      key: 'type',
    },
    {
      title: '数量',
      dataIndex: 'count',
      key: 'count',
    },
    {
      title: '占比',
      dataIndex: 'percentage',
      key: 'percentage',
      render: (value: number) => `${value}%`
    }
  ]

  const performanceColumns = [
    {
      title: '负责人',
      dataIndex: 'assignee',
      key: 'assignee',
    },
    {
      title: '完成数量',
      dataIndex: 'completed',
      key: 'completed',
    },
    {
      title: '平均处理时间',
      dataIndex: 'avgTime',
      key: 'avgTime',
      render: (value: number) => `${value}小时`
    },
    {
      title: '评分',
      dataIndex: 'rating',
      key: 'rating',
      render: (value: number) => `${value}/5.0`
    }
  ]

  return (
    <Card
      title={
        <Space>
          <BarChartOutlined />
          工单报表生成
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="large">
        {/* 报表配置 */}
        <Form form={form} layout="inline">
          <Form.Item label="报表类型">
            <Select
              value={reportType}
              onChange={setReportType}
              style={{ width: 150 }}
            >
              <Option value="summary">汇总报表</Option>
              <Option value="trend">趋势分析</Option>
              <Option value="performance">绩效分析</Option>
              <Option value="comprehensive">综合分析</Option>
            </Select>
          </Form.Item>

          <Form.Item label="时间范围">
            <RangePicker
              value={dateRange}
              onChange={(dates) => dates && setDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs])}
              style={{ width: 250 }}
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              icon={<FileTextOutlined />}
              onClick={generateReport}
              loading={isLoading}
            >
              生成报表
            </Button>
          </Form.Item>
        </Form>

        {/* 操作按钮 */}
        <Space>
          <Button
            icon={<EyeOutlined />}
            onClick={previewReport}
            disabled={!reportData}
          >
            预览
          </Button>
          <Button
            icon={<DownloadOutlined />}
            onClick={() => exportReport('excel')}
            disabled={!reportData}
          >
            导出Excel
          </Button>
          <Button
            icon={<DownloadOutlined />}
            onClick={() => exportReport('pdf')}
            disabled={!reportData}
          >
            导出PDF
          </Button>
          <Button
            icon={<PrinterOutlined />}
            onClick={printReport}
            disabled={!reportData}
          >
            打印
          </Button>
        </Space>

        {/* 报表预览 */}
        {reportData && (
          <div>
            <h3>报表预览</h3>

            {reportType === 'summary' && (
              <Table
                dataSource={[
                  { metric: '总工单数', value: reportData.summary.total, unit: '个' },
                  { metric: '已完成', value: reportData.summary.completed, unit: '个' },
                  { metric: '待处理', value: reportData.summary.pending, unit: '个' },
                  { metric: '处理中', value: reportData.summary.inProgress, unit: '个' },
                  { metric: '完成率', value: reportData.summary.completionRate, unit: '%' },
                  { metric: '平均处理时间', value: reportData.summary.avgProcessTime, unit: '小时' }
                ]}
                columns={summaryColumns}
                pagination={false}
                size="small"
              />
            )}

            {reportType === 'trend' && (
              <Table
                dataSource={reportData.trends}
                columns={trendColumns}
                pagination={false}
                size="small"
              />
            )}

            {reportType === 'performance' && (
              <Table
                dataSource={reportData.performance}
                columns={performanceColumns}
                pagination={false}
                size="small"
              />
            )}

            {reportType === 'comprehensive' && (
              <Space direction="vertical" style={{ width: '100%' }}>
                <div>
                  <h4>工单汇总</h4>
                  <Table
                    dataSource={[
                      { metric: '总工单数', value: reportData.summary.total, unit: '个' },
                      { metric: '完成率', value: reportData.summary.completionRate, unit: '%' },
                      { metric: '平均处理时间', value: reportData.summary.avgProcessTime, unit: '小时' }
                    ]}
                    columns={summaryColumns}
                    pagination={false}
                    size="small"
                  />
                </div>

                <div>
                  <h4>问题类型分布</h4>
                  <Table
                    dataSource={reportData.topIssues}
                    columns={issueColumns}
                    pagination={false}
                    size="small"
                  />
                </div>

                <div>
                  <h4>人员绩效</h4>
                  <Table
                    dataSource={reportData.performance}
                    columns={performanceColumns}
                    pagination={false}
                    size="small"
                  />
                </div>
              </Space>
            )}
          </div>
        )}
      </Space>

      {/* 预览模态框 */}
      <Modal
        title="报表预览"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={[
          <Button key="close" onClick={() => setPreviewVisible(false)}>
            关闭
          </Button>,
          <Button key="print" icon={<PrinterOutlined />} onClick={printReport}>
            打印
          </Button>
        ]}
        width={800}
      >
        {reportData && (
          <div>
            <h2>工单管理报表</h2>
            <p>生成时间: {dayjs().format('YYYY-MM-DD HH:mm:ss')}</p>
            <p>统计周期: {dateRange[0].format('YYYY-MM-DD')} 至 {dateRange[1].format('YYYY-MM-DD')}</p>

            <div style={{ marginTop: '20px' }}>
              <h3>关键指标</h3>
              <p>总工单数: {reportData.summary.total}</p>
              <p>完成率: {reportData.summary.completionRate}%</p>
              <p>平均处理时间: {reportData.summary.avgProcessTime}小时</p>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  )
}

export default ReportGenerator












