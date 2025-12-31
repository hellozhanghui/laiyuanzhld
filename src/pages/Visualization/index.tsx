import React, { useState, useEffect } from 'react'
import { Row, Col, Tabs, Space, Button, Select, DatePicker, message, Spin } from 'antd'
import {
  BarChartOutlined,
  PieChartOutlined,
  LineChartOutlined,
  RadarChartOutlined,
  DotChartOutlined,
  DownloadOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import AdvancedCharts from '@/components/Charts/AdvancedCharts'
import { getVisualizationData } from '@/api/statistics'
const { RangePicker } = DatePicker
const { Option } = Select

const Visualization: React.FC = () => {
  const [selectedTimeRange, setSelectedTimeRange] = useState<[any, any] | null>(null)
  const [selectedDataType, setSelectedDataType] = useState('all')
  const [loading, setLoading] = useState(false)
  const [allData, setAllData] = useState<any[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      // 使用 suppressErrorMessage: true 来禁用 http.ts 中的全局错误提示
      const response = await getVisualizationData({
        suppressErrorMessage: true
      } as any)
      if (response && (response as any).success) {
        setAllData((response as any).data)
      } else {
        message.error('加载失败')
      }
    } catch (err: any) {
      message.error('加载失败')
    } finally {
      setLoading(false)
    }
  }

  // 转换数据源用于不同Tab展示
  const dataSources = {
    all: allData,
    devices: allData.map(d => ({
      name: d.name,
      在线设备: d.在线设备 || 0,
      离线设备: d.离线设备 || 0,
      故障设备: d.故障设备 || 0,
      维护设备: d.维护设备 || 0,
      value: d.在线设备 || 0
    })),
    alarms: allData.map(d => ({
      name: d.name,
      严重告警: d.严重告警 || 0,
      一般告警: d.一般告警 || 0,
      轻微告警: d.轻微告警 || 0,
      处理率: d.处理率 || 0,
      value: d.严重告警 || 0
    })),
    workorders: allData.map(d => ({
      name: d.name,
      新建工单: d.新建工单 || 0,
      处理中: d.处理中 || 0,
      已完成: d.已完成 || 0,
      完成率: d.完成率 || 0,
      value: d.新建工单 || 0
    }))
  }

  const currentData = dataSources[selectedDataType as keyof typeof dataSources] || dataSources.all

  const handleRefresh = () => {
    loadData()
  }

  const handleExport = () => {
    message.info('导出功能开发中...')
  }

  return (
    <div style={{ padding: '24px' }}>
      <Spin spinning={loading}>
        {/* 页面标题和操作栏 */}
        <div style={{ marginBottom: '24px' }}>
        <Row justify="space-between" align="middle">
          <Col>
            <h2 style={{ margin: 0 }}>
              <BarChartOutlined style={{ marginRight: '8px' }} />
              数据可视化分析
            </h2>
            <p style={{ margin: '8px 0 0 0', color: '#666' }}>
              多维度数据展示和趋势分析
            </p>
          </Col>
          <Col>
            <Space>
              <Select
                value={selectedDataType}
                onChange={setSelectedDataType}
                style={{ width: 120 }}
                placeholder="选择数据类型"
              >
                <Option value="all">全部数据</Option>
                <Option value="devices">设备数据</Option>
                <Option value="alarms">告警数据</Option>
                <Option value="workorders">工单数据</Option>
              </Select>
              <RangePicker
                value={selectedTimeRange as any}
                onChange={(dates) => setSelectedTimeRange(dates as any)}
                placeholder={['开始时间', '结束时间']}
              />
              <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
                刷新
              </Button>
              <Button icon={<DownloadOutlined />} onClick={handleExport}>
                导出
              </Button>
            </Space>
          </Col>
        </Row>
      </div>

      {/* 图表展示区域 */}
      <Tabs
        defaultActiveKey="overview"
        size="large"
        items={[
          {
            key: 'overview',
            label: (
              <span>
                <LineChartOutlined />
                概览分析
              </span>
            ),
            children: (
          <Row gutter={[24, 24]}>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="趋势分析"
                data={currentData}
                type="line"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="分布统计"
                data={currentData}
                type="pie"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="对比分析"
                data={currentData}
                type="bar"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="组合展示"
                data={currentData}
                type="composed"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
          </Row>
            )
          },
          {
            key: 'devices',
            label: (
              <span>
                <BarChartOutlined />
                设备分析
              </span>
            ),
            children: (
          <Row gutter={[24, 24]}>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="设备状态分布"
                data={dataSources.devices}
                type="pie"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="设备数量趋势"
                data={dataSources.devices}
                type="area"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="设备状态对比"
                data={dataSources.devices}
                type="bar"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="设备性能雷达图"
                data={dataSources.devices}
                type="radar"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
          </Row>
            )
          },
          {
            key: 'alarms',
            label: (
              <span>
                <PieChartOutlined />
                告警分析
              </span>
            ),
            children: (
          <Row gutter={[24, 24]}>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="告警类型分布"
                data={dataSources.alarms}
                type="pie"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="告警趋势分析"
                data={dataSources.alarms}
                type="line"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="告警处理效率"
                data={dataSources.alarms}
                type="bar"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="告警散点分析"
                data={dataSources.alarms}
                type="scatter"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
          </Row>
            )
          },
          {
            key: 'workorders',
            label: (
              <span>
                <RadarChartOutlined />
                工单分析
              </span>
            ),
            children: (
          <Row gutter={[24, 24]}>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="工单状态分布"
                data={dataSources.workorders}
                type="pie"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="工单处理趋势"
                data={dataSources.workorders}
                type="line"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="工单完成率对比"
                data={dataSources.workorders}
                type="bar"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="工单效率分析"
                data={dataSources.workorders}
                type="composed"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
          </Row>
            )
          },
          {
            key: 'advanced',
            label: (
              <span>
                <DotChartOutlined />
                高级分析
              </span>
            ),
            children: (
          <Row gutter={[24, 24]}>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="多维度雷达图"
                data={currentData}
                type="radar"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="散点分布图"
                data={currentData}
                type="scatter"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="面积堆叠图"
                data={currentData}
                type="area"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
            <Col xs={24} lg={12}>
              <AdvancedCharts
                title="组合图表"
                data={currentData}
                type="composed"
                height={400}
                onRefresh={handleRefresh}
              />
            </Col>
          </Row>
            )
          }
        ]}
      />
      </Spin>
    </div>
  )
}

export default Visualization
