import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ExportModal from '@/components/WorkOrder/ExportModal'
import {
  Card,
  Table,
  Button,
  Space,
  Tag,
  Input,
  Select,
  DatePicker,
  Modal,
  Form,
  message,
  Popconfirm,
  Badge
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  DownloadOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getWorkOrders, createWorkOrder, updateWorkOrder, deleteWorkOrder } from '@/api/workOrders'
import { getUsers } from '@/api/users'
import { WorkOrder } from '@/api/types'
import dayjs from 'dayjs'

const { Search } = Input
const { Option } = Select
const { RangePicker } = DatePicker

const WorkOrderList: React.FC = () => {
  const navigate = useNavigate()
  const [searchText, setSearchText] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [exportModalVisible, setExportModalVisible] = useState(false)
  const [editingWorkOrder, setEditingWorkOrder] = useState<WorkOrder | null>(null)
  const [form] = Form.useForm()

  const queryClient = useQueryClient()

  // 获取工单列表
  const { data: workOrdersData, isLoading } = useQuery({
    queryKey: ['work-orders', searchText, status, priority, dateRange],
    queryFn: () => getWorkOrders({
      page: 1,
      size: 20,
      keyword: searchText,
      status,
      priority,
      startDate: dateRange?.[0]?.format('YYYY-MM-DD'),
      endDate: dateRange?.[1]?.format('YYYY-MM-DD')
    })
  })

  // 获取用户列表 (用于指派)
  const { data: usersData } = useQuery({
    queryKey: ['users-list'],
    queryFn: () => getUsers({ page: 1, size: 100, status: 'active' })
  })

  // 创建工单
  const createMutation = useMutation({
    mutationFn: createWorkOrder,
    onSuccess: () => {
      message.success('工单创建成功')
      setModalVisible(false)
      form.resetFields()
      queryClient.invalidateQueries({ queryKey: ['work-orders'] })
    },
    onError: () => {
      message.error('工单创建失败')
    }
  })

  // 更新工单
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<WorkOrder> }) =>
      updateWorkOrder(id, data),
    onSuccess: () => {
      message.success('工单更新成功')
      setModalVisible(false)
      setEditingWorkOrder(null)
      form.resetFields()
      queryClient.invalidateQueries({ queryKey: ['work-orders'] })
    },
    onError: () => {
      message.error('工单更新失败')
    }
  })

  // 删除工单
  const deleteMutation = useMutation({
    mutationFn: deleteWorkOrder,
    onSuccess: () => {
      message.success('工单删除成功')
      queryClient.invalidateQueries({ queryKey: ['work-orders'] })
    },
    onError: () => {
      message.error('工单删除失败')
    }
  })

  // 处理新增工单
  const handleAdd = () => {
    setEditingWorkOrder(null)
    setModalVisible(true)
    form.resetFields()
  }

  // 处理编辑工单
  const handleEdit = (workOrder: WorkOrder) => {
    setEditingWorkOrder(workOrder)
    setModalVisible(true)
    form.setFieldsValue({
      ...workOrder,
      dueDate: workOrder.dueAt ? dayjs(workOrder.dueAt) : undefined
    })
  }

  // 处理删除工单
  const handleDelete = (workOrderId: string) => {
    deleteMutation.mutate(workOrderId)
  }

  // 处理导出
  const handleExport = async (params: any) => {
    // 这里可以调用导出API
    // 导出参数处理
    message.success('导出功能开发中...')
  }

  // 处理表单提交
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      const submitData = {
        ...values,
        dueDate: values.dueDate?.format('YYYY-MM-DD HH:mm:ss')
      }

      if (editingWorkOrder) {
        updateMutation.mutate({ id: editingWorkOrder.id, data: submitData })
      } else {
        createMutation.mutate(submitData)
      }
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  const columns = [
    {
      title: '工单编号',
      dataIndex: 'code',
      key: 'code',
      width: 120,
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const typeMap = {
          maintenance: '维护',
          repair: '维修',
          inspection: '巡检',
          emergency: '紧急',
          routine: '例行'
        }
        return typeMap[type as keyof typeof typeMap] || type
      }
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (priority: string) => {
        const priorityConfig = {
          high: { color: 'red', text: '高' },
          medium: { color: 'orange', text: '中' },
          low: { color: 'green', text: '低' }
        }
        const config = priorityConfig[priority as keyof typeof priorityConfig]
        return <Tag color={config?.color}>{config?.text}</Tag>
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const statusConfig = {
          pending: { color: 'orange', text: '待处理', icon: <ClockCircleOutlined /> },
          in_progress: { color: 'blue', text: '处理中', icon: <FileTextOutlined /> },
          completed: { color: 'green', text: '已完成', icon: <CheckCircleOutlined /> },
          cancelled: { color: 'gray', text: '已取消' }
        }
        const config = statusConfig[status as keyof typeof statusConfig]
        return (
          <Badge
            status={config?.color as any}
            text={
              <span>
                {config?.text}
              </span>
            }
          />
        )
      }
    },
    {
      title: '负责人',
      dataIndex: 'assigneeName',
      key: 'assigneeName',
      width: 100,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (time: string) => dayjs(time).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '截止时间',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 160,
      render: (time: string) => time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: WorkOrder) => (
        <Space>
                    <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/workorders/detail/${record.id}`)}
          >
            查看
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个工单吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <Card>
        {/* 搜索和筛选 */}
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Search
              placeholder="搜索工单标题或编号"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 200 }}
              prefix={<SearchOutlined />}
            />

            <Select
              placeholder="工单状态"
              value={status}
              onChange={setStatus}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="pending">待处理</Option>
              <Option value="in_progress">处理中</Option>
              <Option value="completed">已完成</Option>
              <Option value="cancelled">已取消</Option>
            </Select>

            <Select
              placeholder="优先级"
              value={priority}
              onChange={setPriority}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="high">高</Option>
              <Option value="medium">中</Option>
              <Option value="low">低</Option>
            </Select>

            <RangePicker
              value={dateRange}
              onChange={(dates) => setDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs] | null)}
              style={{ width: 250 }}
            />

                          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                新建工单
              </Button>
              <Button icon={<DownloadOutlined />} onClick={() => setExportModalVisible(true)}>
                导出数据
              </Button>
          </Space>
        </div>

        {/* 工单列表 */}
        <Table
          columns={columns}
          dataSource={workOrdersData?.data?.list || []}
          loading={isLoading}
          rowKey="id"
          pagination={{
            total: workOrdersData?.data?.total || 0,
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `第 ${range[0]}-${range[1]} 条，共 ${total} 条工单`
          }}
          scroll={{ x: 1200 }}
        />
      </Card>

      {/* 工单表单弹窗 */}
      <Modal
        title={editingWorkOrder ? '编辑工单' : '新建工单'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false)
          setEditingWorkOrder(null)
          form.resetFields()
        }}
        onOk={handleSubmit}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="title"
            label="工单标题"
            rules={[{ required: true, message: '请输入工单标题' }]}
          >
            <Input placeholder="请输入工单标题" />
          </Form.Item>

          <Form.Item
            name="description"
            label="工单描述"
            rules={[{ required: true, message: '请输入工单描述' }]}
          >
            <Input.TextArea rows={4} placeholder="请输入工单描述" />
          </Form.Item>

          <Form.Item
            name="type"
            label="工单类型"
            rules={[{ required: true, message: '请选择工单类型' }]}
          >
            <Select placeholder="请选择工单类型">
              <Option value="maintenance">维护</Option>
              <Option value="repair">维修</Option>
              <Option value="inspection">巡检</Option>
              <Option value="emergency">紧急</Option>
              <Option value="routine">例行</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="priority"
            label="优先级"
            rules={[{ required: true, message: '请选择优先级' }]}
          >
            <Select placeholder="请选择优先级">
              <Option value="high">高</Option>
              <Option value="medium">中</Option>
              <Option value="low">低</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="assigneeId"
            label="负责人"
            rules={[{ required: true, message: '请选择负责人' }]}
          >
            <Select placeholder="请选择负责人">
              {usersData?.data?.list?.map((user: any) => (
                <Option key={user.id} value={user.id}>{user.realName}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="dueDate"
            label="截止时间"
          >
            <DatePicker
              showTime
              style={{ width: '100%' }}
              placeholder="请选择截止时间"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* 导出模态框 */}
      <ExportModal
        visible={exportModalVisible}
        onCancel={() => setExportModalVisible(false)}
        onExport={handleExport}
      />
    </div>
  )
}

export default WorkOrderList
