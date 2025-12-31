import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Card,
  Descriptions,
  Tag,
  Button,
  Space,
  Timeline,
  Modal,
  Form,
  Input,
  Select,
  message,

  Row,
  Col,
  Statistic,
  Badge,
  Tabs
} from 'antd'
import {
  ArrowLeftOutlined,
  EditOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  UserOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getWorkOrderDetail, getWorkOrderLogs, addWorkOrderLog, updateWorkOrderStatus } from '@/api/workOrders'

import dayjs from 'dayjs'
import WorkflowManager from '@/components/WorkOrder/WorkflowManager'
import KnowledgeBase from '@/components/WorkOrder/KnowledgeBase'

const { Option } = Select
const { TextArea } = Input

const WorkOrderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [logModalVisible, setLogModalVisible] = useState(false)
  const [statusModalVisible, setStatusModalVisible] = useState(false)
  const [form] = Form.useForm()

  const queryClient = useQueryClient()

  // 获取工单详情
  const { data: workOrder, isLoading } = useQuery({
    queryKey: ['work-order-detail', id],
    queryFn: () => getWorkOrderDetail(id!),
    enabled: !!id
  })

  // 获取工单日志
  const { data: logs } = useQuery({
    queryKey: ['work-order-logs', id],
    queryFn: () => getWorkOrderLogs(id!),
    enabled: !!id
  })

  // 添加日志
  const addLogMutation = useMutation({
    mutationFn: (content: string) => addWorkOrderLog(id!, content),
    onSuccess: () => {
      message.success('日志添加成功')
      setLogModalVisible(false)
      form.resetFields()
      queryClient.invalidateQueries({ queryKey: ['work-order-logs', id] })
    },
    onError: () => {
      message.error('日志添加失败')
    }
  })

  // 更新状态
  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => updateWorkOrderStatus(id!, status),
    onSuccess: () => {
      message.success('状态更新成功')
      setStatusModalVisible(false)
      queryClient.invalidateQueries({ queryKey: ['work-order-detail', id] })
      queryClient.invalidateQueries({ queryKey: ['work-order-logs', id] })
    },
    onError: () => {
      message.error('状态更新失败')
    }
  })

  const handleAddLog = async () => {
    try {
      const values = await form.validateFields()
      addLogMutation.mutate(values.content)
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  const handleUpdateStatus = async () => {
    try {
      const values = await form.validateFields()
      updateStatusMutation.mutate(values.status)
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  const getStatusColor = (status: string) => {
    const statusConfig = {
      pending: 'orange',
      in_progress: 'blue',
      completed: 'green',
      cancelled: 'gray'
    }
    return statusConfig[status as keyof typeof statusConfig] || 'default'
  }

  const getStatusText = (status: string) => {
    const statusMap = {
      pending: '待处理',
      in_progress: '处理中',
      completed: '已完成',
      cancelled: '已取消'
    }
    return statusMap[status as keyof typeof statusMap] || status
  }

  const getPriorityColor = (priority: string) => {
    const priorityConfig = {
      high: 'red',
      medium: 'orange',
      low: 'green'
    }
    return priorityConfig[priority as keyof typeof priorityConfig] || 'default'
  }

  const getPriorityText = (priority: string) => {
    const priorityMap = {
      high: '高',
      medium: '中',
      low: '低'
    }
    return priorityMap[priority as keyof typeof priorityMap] || priority
  }

  if (isLoading) {
    return <Card loading={true} />
  }

  if (!workOrder?.data) {
    return <Card>工单不存在</Card>
  }

  const workOrderData = workOrder.data

  return (
    <div>
      {/* 头部操作 */}
      <Card style={{ marginBottom: 16 }}>
        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/workorders')}
          >
            返回列表
          </Button>
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => navigate(`/workorders/edit/${id}`)}
          >
            编辑工单
          </Button>
          <Button
            icon={<FileTextOutlined />}
            onClick={() => setLogModalVisible(true)}
          >
            添加日志
          </Button>
          <Button
            icon={<CheckOutlined />}
            onClick={() => setStatusModalVisible(true)}
          >
            更新状态
          </Button>
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        {/* 工单详情 */}
        <Col xs={24} lg={16}>
          <Card title="工单详情">
            <Descriptions bordered column={2}>
              <Descriptions.Item label="工单编号" span={1}>
                {workOrderData.code}
              </Descriptions.Item>
              <Descriptions.Item label="工单状态" span={1}>
                <Badge
                  status={getStatusColor(workOrderData.status) as any}
                  text={getStatusText(workOrderData.status)}
                />
              </Descriptions.Item>
              <Descriptions.Item label="工单标题" span={2}>
                {workOrderData.title}
              </Descriptions.Item>
              <Descriptions.Item label="工单描述" span={2}>
                {workOrderData.description}
              </Descriptions.Item>
              <Descriptions.Item label="工单类型">
                {workOrderData.category}
              </Descriptions.Item>
              <Descriptions.Item label="优先级">
                <Tag color={getPriorityColor(workOrderData.priority)}>
                  {getPriorityText(workOrderData.priority)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="负责人">
                {workOrderData.assigneeName || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="创建人">
                {workOrderData.reporterName || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(workOrderData.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="截止时间">
                {workOrderData.dueAt ?
                  dayjs(workOrderData.dueAt).format('YYYY-MM-DD HH:mm:ss') :
                  '-'
                }
              </Descriptions.Item>
              <Descriptions.Item label="完成时间">
                {workOrderData.completedAt ?
                  dayjs(workOrderData.completedAt).format('YYYY-MM-DD HH:mm:ss') :
                  '-'
                }
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        {/* 统计信息 */}
        <Col xs={24} lg={8}>
          <Card title="统计信息">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Statistic
                title="处理时长"
                value={workOrderData.createdAt ?
                  dayjs().diff(dayjs(workOrderData.createdAt), 'hour') : 0
                }
                suffix="小时"
                prefix={<ClockCircleOutlined />}
              />
              <Statistic
                title="日志数量"
                value={logs?.data?.length || 0}
                prefix={<FileTextOutlined />}
              />
              <Statistic
                title="剩余时间"
                value={workOrderData.dueAt ?
                  dayjs(workOrderData.dueAt).diff(dayjs(), 'hour') : 0
                }
                suffix="小时"
                valueStyle={{
                  color: workOrderData.dueAt &&
                    dayjs(workOrderData.dueAt).diff(dayjs(), 'hour') < 24 ?
                    '#cf1322' : '#3f8600'
                }}
              />
            </Space>
          </Card>
        </Col>
      </Row>

            {/* 处理日志和工作流 */}
      <Tabs
        defaultActiveKey="logs"
        style={{ marginTop: 16 }}
        items={[
          {
            key: 'logs',
            label: '处理日志',
            children: (
              <Card title="处理日志">
                <Timeline>
                  {logs?.data?.map((log: any, index: number) => (
                    <Timeline.Item
                      key={index}
                      dot={<UserOutlined style={{ fontSize: '16px' }} />}
                    >
                      <div>
                        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                          {log.userName} - {dayjs(log.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                        </div>
                        <div>{log.content}</div>
                      </div>
                    </Timeline.Item>
                  ))}
                </Timeline>
              </Card>
            )
          },
          {
            key: 'workflow',
            label: '工作流管理',
            children: (
              <WorkflowManager
                workOrderId={id}
                onWorkflowComplete={(workflowInstance) => {
                  console.log('工作流完成:', workflowInstance)
                  message.success('工作流已完成')
                }}
              />
            )
          },
          {
            key: 'knowledge',
            label: '知识库',
            children: <KnowledgeBase />
          }
        ]}
      />

      {/* 添加日志弹窗 */}
      <Modal
        title="添加处理日志"
        open={logModalVisible}
        onCancel={() => setLogModalVisible(false)}
        onOk={handleAddLog}
        confirmLoading={addLogMutation.isPending}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="content"
            label="日志内容"
            rules={[{ required: true, message: '请输入日志内容' }]}
          >
            <TextArea rows={4} placeholder="请输入处理日志内容" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 更新状态弹窗 */}
      <Modal
        title="更新工单状态"
        open={statusModalVisible}
        onCancel={() => setStatusModalVisible(false)}
        onOk={handleUpdateStatus}
        confirmLoading={updateStatusMutation.isPending}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="status"
            label="工单状态"
            rules={[{ required: true, message: '请选择工单状态' }]}
          >
            <Select placeholder="请选择工单状态">
              <Option value="pending">待处理</Option>
              <Option value="in_progress">处理中</Option>
              <Option value="completed">已完成</Option>
              <Option value="cancelled">已取消</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default WorkOrderDetail
