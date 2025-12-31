import React, { useState } from 'react'
import {
  Card,
  Table,
  Button,
  Space,
  Select,
  Tag,
  message,
  Popconfirm,
  DatePicker,
  Input
} from 'antd'
import {
  CheckOutlined,
  FileTextOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getAlarms, acknowledgeAlarm } from '@/api/alarms'
import { useAuthStore } from '@/stores/auth'
import { Alarm } from '@/api/types'
import dayjs from 'dayjs'

const { Option } = Select
const { RangePicker } = DatePicker

const AllAlarms: React.FC = () => {
  const [level, setLevel] = useState('')
  const [category, setCategory] = useState('')
  const [acknowledged, setAcknowledged] = useState('')
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null)
  const [keyword, setKeyword] = useState('')

  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  // 获取告警列表
  const { data: alarmsData, isLoading } = useQuery({
    queryKey: ['alarms', level, category, acknowledged, dateRange, keyword],
    queryFn: () => getAlarms({
      page: 1,
      size: 20,
      level,
      category,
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
      queryClient.invalidateQueries({ queryKey: ['alarms'] })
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
      queryClient.invalidateQueries({ queryKey: ['alarms'] })
    }).catch(() => {
      message.error('批量确认失败')
    })
  }

  const columns = [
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
      title: '告警类别',
      dataIndex: 'category',
      key: 'category',
      width: 100,
      render: (category: string) => {
        const categoryMap = {
          leakage: '线路漏电',
          tilt: '灯杆倾斜',
          offline: '设备离线',
          fault: '设备故障',
          other: '其他'
        }
        return categoryMap[category as keyof typeof categoryMap] || category
      }
    },
    {
      title: '告警标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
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
      render: (acknowledged: boolean, record: Alarm) => (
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
      render: (_: any, record: Alarm) => (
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
            icon={<FileTextOutlined />}
            onClick={() => message.info('派单功能开发中...')}
          >
            派单
          </Button>
        </Space>
      )
    }
  ]

  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([])

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys: React.Key[]) => setSelectedRowKeys(keys as string[]),
    getCheckboxProps: (record: Alarm) => ({
      disabled: record.acknowledged,
    }),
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
              placeholder="告警类别"
              value={category}
              onChange={setCategory}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="leakage">线路漏电</Option>
              <Option value="tilt">灯杆倾斜</Option>
              <Option value="offline">设备离线</Option>
              <Option value="fault">设备故障</Option>
              <Option value="other">其他</Option>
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
                  batchAcknowledge(selectedRowKeys)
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
          dataSource={alarmsData?.data?.list || []}
          loading={isLoading}
          rowKey="id"
          rowSelection={rowSelection}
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
    </div>
  )
}

export default AllAlarms
