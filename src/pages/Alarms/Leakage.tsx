import React, { useState } from 'react'
import {
  Card,
  Table,
  Button,
  Space,
  Select,
  Input,
  Tag,
  Empty,
  message,
  Modal,

  Divider,
  Descriptions,
  Popconfirm,
  DatePicker
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  SearchOutlined,
  ThunderboltOutlined,
  SettingOutlined,
  CheckOutlined,
  FileTextOutlined,
  AlertOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getAlarms, acknowledgeAlarm } from '@/api/alarms'
import { useAuthStore } from '@/stores/auth'
import { LeakageAlarm } from '@/api/types'
import dayjs from 'dayjs'

const { Option } = Select
const { RangePicker } = DatePicker

const LeakageAlarms: React.FC = () => {
  const [level, setLevel] = useState('')
  const [acknowledged, setAcknowledged] = useState('')
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null)
  const [keyword, setKeyword] = useState('')
  const [selectedAlarm, setSelectedAlarm] = useState<LeakageAlarm | null>(null)
  const [detailModalVisible, setDetailModalVisible] = useState(false)

  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  // 获取线路漏电告警列表
  const { data: alarmsData, isLoading } = useQuery({
    queryKey: ['leakage-alarms', level, acknowledged, dateRange, keyword],
    queryFn: () => getAlarms({
      page: 1,
      size: 20,
      category: 'leakage',
      level,
      acknowledged,
      keyword,
      startTime: dateRange?.[0]?.format('YYYY-MM-DD'),
      endTime: dateRange?.[1]?.format('YYYY-MM-DD')
    })
  })

  // 确认告警
  const acknowledgeMutation = useMutation({
    mutationFn: (alarmId: string) => acknowledgeAlarm(alarmId, user?.realName || 'Unknown'),
    onSuccess: () => {
      message.success('告警确认成功')
      queryClient.invalidateQueries({ queryKey: ['leakage-alarms'] })
    },
    onError: () => {
      message.error('告警确认失败')
    }
  })

  // 批量确认告警
  const batchAcknowledge = (alarmIds: string[]) => {
    Promise.all(
      alarmIds.map(id => acknowledgeAlarm(id, user?.realName || 'Unknown'))
    ).then(() => {
      message.success(`已确认 ${alarmIds.length} 条告警`)
      queryClient.invalidateQueries({ queryKey: ['leakage-alarms'] })
    }).catch(() => {
      message.error('批量确认失败')
    })
  }

  const columns: ColumnsType<LeakageAlarm> = [
    {
      title: '告警等级',
      dataIndex: 'level',
      key: 'level',
      width: 100,
      render: (level: string) => {
        const levelConfig = {
          critical: { color: 'red', text: '严重' },
          warning: { color: 'orange', text: '警告' },
          info: { color: 'blue', text: '信息' }
        }
        const config = levelConfig[level as keyof typeof levelConfig]
        return <Tag color={config?.color}>{config?.text}</Tag>
      }
    },
    {
      title: '告警标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '回路名称',
      dataIndex: 'loopName',
      key: 'loopName',
      width: 150,
    },
    {
      title: '当前电流',
      dataIndex: 'currentValue',
      key: 'currentValue',
      width: 120,
      render: (value: number, record: LeakageAlarm) => (
        <span style={{ color: value > record.threshold ? '#ff4d4f' : '#52c41a' }}>
          <ThunderboltOutlined style={{ marginRight: 4 }} />
          {value} {record.unit || 'A'}
        </span>
      )
    },
    {
      title: '阈值',
      dataIndex: 'threshold',
      key: 'threshold',
      width: 100,
      render: (threshold: number, record: LeakageAlarm) => (
        <span>{threshold} {record.unit || 'A'}</span>
      )
    },
    {
      title: '设备名称',
      dataIndex: 'deviceName',
      key: 'deviceName',
      width: 150,
    },
    {
      title: '位置',
      dataIndex: 'address',
      key: 'address',
      ellipsis: true,
      width: 200,
    },
    {
      title: '告警时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (time: string) => dayjs(time).format('YYYY-MM-DD HH:mm:ss')
    },
    {
      title: '状态',
      dataIndex: 'acknowledged',
      key: 'acknowledged',
      width: 80,
      render: (acknowledged: boolean, record: LeakageAlarm) => (
        <div>
          <Tag color={acknowledged ? 'green' : 'red'}>
            {acknowledged ? '已确认' : '未确认'}
          </Tag>
          {acknowledged && record.acknowledgedBy && (
            <div style={{ fontSize: 12, color: '#666' }}>
              by {record.acknowledgedBy}
            </div>
          )}
        </div>
      )
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: LeakageAlarm) => (
        <Space>
          {!record.acknowledged && (
            <Button
              type="link"
              size="small"
              icon={<CheckOutlined />}
              onClick={() => acknowledgeMutation.mutate(record.id)}
              loading={acknowledgeMutation.isPending}
            >
              确认
            </Button>
          )}
          <Button
            type="link"
            size="small"
            icon={<SettingOutlined />}
            onClick={() => showAlarmDetail(record)}
          >
            详情
          </Button>
          <Button
            type="link"
            size="small"
            icon={<FileTextOutlined />}
            onClick={() => message.info('派单功能开发中...')}
          >
            派单
          </Button>
        </Space>
      )
    }
  ]

  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])

  const rowSelection = {
    selectedRowKeys,
    onChange: setSelectedRowKeys,
    getCheckboxProps: (record: LeakageAlarm) => ({
      disabled: record.acknowledged,
    }),
  }

  const showAlarmDetail = (alarm: LeakageAlarm) => {
    setSelectedAlarm(alarm)
    setDetailModalVisible(true)
  }

  const closeDetailModal = () => {
    setSelectedAlarm(null)
    setDetailModalVisible(false)
  }

  return (
    <div>
      <Card>
        {/* 搜索和筛选 */}
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder="搜索告警标题或设备名称"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ width: 200 }}
              prefix={<SearchOutlined />}
            />

            <Select
              placeholder="告警等级"
              value={level}
              onChange={setLevel}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="critical">严重</Option>
              <Option value="warning">警告</Option>
              <Option value="info">信息</Option>
            </Select>

            <Select
              placeholder="确认状态"
              value={acknowledged}
              onChange={setAcknowledged}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="0">未确认</Option>
              <Option value="1">已确认</Option>
            </Select>

            <RangePicker
              value={dateRange}
              onChange={(dates) => setDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs] | null)}
              style={{ width: 250 }}
            />

            {selectedRowKeys.length > 0 && (
              <Popconfirm
                title={`确定要批量确认选中的 ${selectedRowKeys.length} 条告警吗？`}
                onConfirm={() => {
                  batchAcknowledge(selectedRowKeys as string[])
                  setSelectedRowKeys([])
                }}
                okText="确定"
                cancelText="取消"
              >
                <Button type="primary" icon={<CheckOutlined />}>
                  批量确认 ({selectedRowKeys.length})
                </Button>
              </Popconfirm>
            )}
          </Space>
        </div>

        {/* 告警列表 */}
        <Table
          columns={columns}
          dataSource={(alarmsData?.data?.list || []) as LeakageAlarm[]}
          loading={isLoading}
          rowKey="id"
          rowSelection={rowSelection}
          locale={{
            emptyText: (
              <Empty
                description="暂无线路漏电告警数据"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )
          }}
          pagination={{
            total: alarmsData?.data?.total || 0,
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `第 ${range[0]}-${range[1]} 条，共 ${total} 条告警`
          }}
          scroll={{ x: 1200 }}
        />
      </Card>

      {/* 告警详情模态框 */}
      <Modal
        title={<><AlertOutlined /> 线路漏电告警详情</>}
        open={detailModalVisible}
        onCancel={closeDetailModal}
        footer={[
          <Button key="close" onClick={closeDetailModal}>
            关闭
          </Button>
        ]}
        width={800}
      >
        {selectedAlarm && (
          <div>
            <Descriptions title="告警基本信息" bordered column={2}>
              <Descriptions.Item label="告警标题">{selectedAlarm.title}</Descriptions.Item>
              <Descriptions.Item label="告警等级">
                <Tag color={
                  selectedAlarm.level === 'critical' ? 'red' :
                  selectedAlarm.level === 'warning' ? 'orange' : 'blue'
                }>
                  {selectedAlarm.level === 'critical' ? '严重' :
                   selectedAlarm.level === 'warning' ? '警告' : '信息'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="设备名称">{selectedAlarm.deviceName}</Descriptions.Item>
              <Descriptions.Item label="回路名称">{selectedAlarm.loopName}</Descriptions.Item>
              <Descriptions.Item label="当前电流值">
                <span style={{ color: selectedAlarm.currentValue > selectedAlarm.threshold ? '#ff4d4f' : '#52c41a' }}>
                  {selectedAlarm.currentValue} {selectedAlarm.unit || 'A'}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="阈值">{selectedAlarm.threshold} {selectedAlarm.unit || 'A'}</Descriptions.Item>
              <Descriptions.Item label="告警时间">
                {dayjs(selectedAlarm.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="确认状态">
                <Tag color={selectedAlarm.acknowledged ? 'green' : 'red'}>
                  {selectedAlarm.acknowledged ? '已确认' : '未确认'}
                </Tag>
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <Descriptions title="位置信息" bordered column={1}>
              <Descriptions.Item label="地址">
                {selectedAlarm.location?.address || '暂无地址信息'}
              </Descriptions.Item>
              {selectedAlarm.location?.latitude && selectedAlarm.location?.longitude && (
                <Descriptions.Item label="坐标">
                  {selectedAlarm.location.latitude.toFixed(6)}, {selectedAlarm.location.longitude.toFixed(6)}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider />

            <Descriptions title="告警描述" bordered column={1}>
              <Descriptions.Item label="告警消息">{selectedAlarm.message}</Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default LeakageAlarms
