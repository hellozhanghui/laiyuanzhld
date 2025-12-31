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
  DatePicker,
  Progress
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  SearchOutlined,
  SafetyOutlined,
  SettingOutlined,
  CheckOutlined,
  FileTextOutlined,
  AlertOutlined,
  CompassOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getAlarms, acknowledgeAlarm } from '@/api/alarms'
import { useAuthStore } from '@/stores/auth'
import { TiltAlarm } from '@/api/types'
import dayjs from 'dayjs'

const { Option } = Select
const { RangePicker } = DatePicker

const TiltAlarms: React.FC = () => {
  const [level, setLevel] = useState('')
  const [acknowledged, setAcknowledged] = useState('')
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null)
  const [keyword, setKeyword] = useState('')
  const [selectedAlarm, setSelectedAlarm] = useState<TiltAlarm | null>(null)
  const [detailModalVisible, setDetailModalVisible] = useState(false)

  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  // 获取灯杆倾斜告警列表
  const { data: alarmsData, isLoading } = useQuery({
    queryKey: ['tilt-alarms', level, acknowledged, dateRange, keyword],
    queryFn: () => getAlarms({
      page: 1,
      size: 20,
      category: 'tilt',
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
      queryClient.invalidateQueries({ queryKey: ['tilt-alarms'] })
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
      queryClient.invalidateQueries({ queryKey: ['tilt-alarms'] })
    }).catch(() => {
      message.error('批量确认失败')
    })
  }

  const columns: ColumnsType<TiltAlarm> = [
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
      title: '灯杆名称',
      dataIndex: 'poleName',
      key: 'poleName',
      width: 150,
    },
    {
      title: '倾斜角度',
      dataIndex: 'angle',
      key: 'angle',
      width: 120,
      render: (angle: number, record: TiltAlarm) => (
        <div>
          <span style={{ color: angle > record.threshold ? '#ff4d4f' : '#52c41a' }}>
            <SafetyOutlined style={{ marginRight: 4 }} />
            {angle}°
          </span>
          <div style={{ fontSize: 12, color: '#666' }}>
            阈值: {record.threshold}°
          </div>
        </div>
      )
    },
    {
      title: '倾斜方向',
      dataIndex: 'direction',
      key: 'direction',
      width: 100,
      render: (direction: string) => {
        const directionMap = {
          north: '北',
          south: '南',
          east: '东',
          west: '西'
        }
        return (
          <span>
            <CompassOutlined style={{ marginRight: 4 }} />
            {directionMap[direction as keyof typeof directionMap] || direction}
          </span>
        )
      }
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
      render: (acknowledged: boolean, record: TiltAlarm) => (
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
      render: (_: any, record: TiltAlarm) => (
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
    getCheckboxProps: (record: TiltAlarm) => ({
      disabled: record.acknowledged,
    }),
  }

  const showAlarmDetail = (alarm: TiltAlarm) => {
    setSelectedAlarm(alarm)
    setDetailModalVisible(true)
  }

  const closeDetailModal = () => {
    setSelectedAlarm(null)
    setDetailModalVisible(false)
  }

  // 计算倾斜统计数据
  const tiltStats = React.useMemo(() => {
    if (!alarmsData?.data?.list) {
      return {
        total: 0,
        criticalCount: 0,
        warningCount: 0,
        avgAngle: 0
      }
    }

    const alarms = alarmsData.data.list as TiltAlarm[]
    const total = alarms.length
    const criticalCount = alarms.filter(a => a.level === 'critical').length
    const warningCount = alarms.filter(a => a.level === 'warning').length
    const avgAngle = total > 0 ? alarms.reduce((sum, a) => sum + a.angle, 0) / total : 0

    return {
      total,
      criticalCount,
      warningCount,
      avgAngle: Math.round(avgAngle * 100) / 100
    }
  }, [alarmsData])

  return (
    <div>
      {/* 倾斜统计卡片 */}
      <Card style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#1890ff' }}>
              {tiltStats.total}
            </div>
            <div style={{ color: '#666' }}>总告警数</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#ff4d4f' }}>
              {tiltStats.criticalCount}
            </div>
            <div style={{ color: '#666' }}>严重倾斜</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#fa8c16' }}>
              {tiltStats.warningCount}
            </div>
            <div style={{ color: '#666' }}>警告倾斜</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: '#52c41a' }}>
              {tiltStats.avgAngle}°
            </div>
            <div style={{ color: '#666' }}>平均角度</div>
          </div>
        </div>
      </Card>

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
          dataSource={(alarmsData?.data?.list || []) as TiltAlarm[]}
          loading={isLoading}
          rowKey="id"
          rowSelection={rowSelection}
          locale={{
            emptyText: (
              <Empty
                description="暂无灯杆倾斜告警数据"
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
        title={<><AlertOutlined /> 灯杆倾斜告警详情</>}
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
              <Descriptions.Item label="灯杆名称">{selectedAlarm.poleName}</Descriptions.Item>
              <Descriptions.Item label="倾斜角度">
                <span style={{ color: selectedAlarm.angle > selectedAlarm.threshold ? '#ff4d4f' : '#52c41a' }}>
                  {selectedAlarm.angle}°
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="阈值">{selectedAlarm.threshold}°</Descriptions.Item>
              <Descriptions.Item label="倾斜方向">
                <CompassOutlined style={{ marginRight: 4 }} />
                {selectedAlarm.direction === 'north' ? '北' :
                 selectedAlarm.direction === 'south' ? '南' :
                 selectedAlarm.direction === 'east' ? '东' :
                 selectedAlarm.direction === 'west' ? '西' : selectedAlarm.direction}
              </Descriptions.Item>
              <Descriptions.Item label="告警时间">
                {dayjs(selectedAlarm.createdAt).format('YYYY-MM-DD HH:mm:ss')}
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

            <Divider />

            <Descriptions title="倾斜进度" bordered column={1}>
              <Descriptions.Item label="倾斜程度">
                <Progress
                  percent={Math.min((selectedAlarm.angle / selectedAlarm.threshold) * 100, 100)}
                  status={selectedAlarm.angle > selectedAlarm.threshold ? 'exception' : 'normal'}
                  strokeColor={selectedAlarm.angle > selectedAlarm.threshold ? '#ff4d4f' : '#52c41a'}
                  format={() => `${selectedAlarm.angle}° / ${selectedAlarm.threshold}°`}
                />
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default TiltAlarms
