import React, { useState } from 'react'
import { Card, Button, Space, List, Tag, Modal, Form, Input, Select, Steps, message, Timeline } from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  BranchesOutlined,
  CheckCircleOutlined,
  UserOutlined
} from '@ant-design/icons'

const { Option } = Select
const { TextArea } = Input

interface WorkflowStep {
  id: string
  name: string
  type: 'approval' | 'execution' | 'review'
  assignee: string
  description: string
  order: number
  required: boolean
}

interface Workflow {
  id: string
  name: string
  description: string
  steps: WorkflowStep[]
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

interface WorkflowInstance {
  id: string
  workflowId: string
  workOrderId: string
  currentStep: number
  status: 'running' | 'completed' | 'cancelled'
  steps: Array<{
    stepId: string
    status: 'pending' | 'in_progress' | 'completed' | 'rejected'
    assignee: string
    comment?: string
    completedAt?: string
  }>
  createdAt: string
}

interface WorkflowManagerProps {
  workOrderId?: string
  onWorkflowComplete?: (workflowInstance: WorkflowInstance) => void
}

const WorkflowManager: React.FC<WorkflowManagerProps> = ({
  workOrderId,
  onWorkflowComplete
}) => {
  const [workflows, setWorkflows] = useState<Workflow[]>([
    {
      id: '1',
      name: '标准维修流程',
      description: '适用于一般设备维修的标准工作流程',
      steps: [
        {
          id: '1-1',
          name: '工单审核',
          type: 'approval',
          assignee: '张三',
          description: '审核工单的合理性和优先级',
          order: 1,
          required: true
        },
        {
          id: '1-2',
          name: '现场检查',
          type: 'execution',
          assignee: '李四',
          description: '现场检查设备状况',
          order: 2,
          required: true
        },
        {
          id: '1-3',
          name: '维修执行',
          type: 'execution',
          assignee: '王五',
          description: '执行设备维修工作',
          order: 3,
          required: true
        },
        {
          id: '1-4',
          name: '质量验收',
          type: 'review',
          assignee: '赵六',
          description: '验收维修质量',
          order: 4,
          required: true
        }
      ],
      status: 'active',
      createdAt: '2024-01-20 08:00:00',
      updatedAt: '2024-01-20 08:00:00'
    },
    {
      id: '2',
      name: '紧急处理流程',
      description: '适用于紧急故障的快速处理流程',
      steps: [
        {
          id: '2-1',
          name: '紧急响应',
          type: 'execution',
          assignee: '应急小组',
          description: '立即响应紧急情况',
          order: 1,
          required: true
        },
        {
          id: '2-2',
          name: '现场处理',
          type: 'execution',
          assignee: '技术专家',
          description: '现场紧急处理',
          order: 2,
          required: true
        },
        {
          id: '2-3',
          name: '事后评估',
          type: 'review',
          assignee: '管理层',
          description: '评估处理效果',
          order: 3,
          required: false
        }
      ],
      status: 'active',
      createdAt: '2024-01-20 08:00:00',
      updatedAt: '2024-01-20 08:00:00'
    }
  ])

  const [workflowInstances, setWorkflowInstances] = useState<WorkflowInstance[]>([])
  const [modalVisible, setModalVisible] = useState(false)
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null)
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null)
  const [form] = Form.useForm()

  // 启动工作流
  const startWorkflow = (workflow: Workflow) => {
    if (!workOrderId) {
      message.error('请先选择工单')
      return
    }

    const instance: WorkflowInstance = {
      id: Date.now().toString(),
      workflowId: workflow.id,
      workOrderId,
      currentStep: 0,
      status: 'running',
      steps: workflow.steps.map(step => ({
        stepId: step.id,
        status: 'pending',
        assignee: step.assignee
      })),
      createdAt: new Date().toISOString()
    }

    setWorkflowInstances([...workflowInstances, instance])
    setSelectedWorkflow(workflow)
    message.success('工作流启动成功')
  }

  // 处理工作流步骤
  const handleStepAction = (instanceId: string, stepIndex: number, action: 'approve' | 'reject' | 'complete', comment?: string) => {
    const instance = workflowInstances.find(i => i.id === instanceId)
    if (!instance) return

    const updatedInstance = { ...instance }
    const step = updatedInstance.steps[stepIndex]

    switch (action) {
      case 'approve':
      case 'complete':
        step.status = 'completed'
        step.comment = comment
        step.completedAt = new Date().toISOString()

        if (stepIndex < updatedInstance.steps.length - 1) {
          updatedInstance.currentStep = stepIndex + 1
          updatedInstance.steps[stepIndex + 1].status = 'in_progress'
        } else {
          updatedInstance.status = 'completed'
          onWorkflowComplete?.(updatedInstance)
        }
        break

      case 'reject':
        step.status = 'rejected'
        step.comment = comment
        updatedInstance.status = 'cancelled'
        break
    }

    setWorkflowInstances(workflowInstances.map(i => i.id === instanceId ? updatedInstance : i))
    message.success('步骤处理成功')
  }

  // 创建工作流
  const createWorkflow = () => {
    setEditingWorkflow(null)
    form.resetFields()
    setModalVisible(true)
  }

  // 编辑工作流
  const editWorkflow = (workflow: Workflow) => {
    setEditingWorkflow(workflow)
    form.setFieldsValue({
      name: workflow.name,
      description: workflow.description,
      status: workflow.status
    })
    setModalVisible(true)
  }

  // 删除工作流
  const deleteWorkflow = (workflowId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个工作流吗？',
      onOk: () => {
        setWorkflows(workflows.filter(w => w.id !== workflowId))
        message.success('工作流删除成功')
      }
    })
  }

  // 处理表单提交
  const handleFormSubmit = async () => {
    try {
      const values = await form.validateFields()

      if (editingWorkflow) {
        // 更新工作流
        setWorkflows(workflows.map(w =>
          w.id === editingWorkflow.id
            ? { ...w, ...values, updatedAt: new Date().toISOString() }
            : w
        ))
        message.success('工作流更新成功')
      } else {
        // 创建新工作流
        const newWorkflow: Workflow = {
          id: Date.now().toString(),
          name: values.name,
          description: values.description,
          steps: [],
          status: values.status,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
        setWorkflows([...workflows, newWorkflow])
        message.success('工作流创建成功')
      }

      setModalVisible(false)
      setEditingWorkflow(null)
      form.resetFields()
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  const getStepTypeText = (type: string) => {
    const typeMap = {
      approval: '审批',
      execution: '执行',
      review: '验收'
    }
    return typeMap[type as keyof typeof typeMap] || type
  }

  const getStepTypeColor = (type: string) => {
    const colorMap = {
      approval: 'blue',
      execution: 'green',
      review: 'orange'
    }
    return colorMap[type as keyof typeof colorMap] || 'default'
  }

  const getStatusColor = (status: string) => {
    const statusMap = {
      active: 'green',
      inactive: 'gray',
      running: 'blue',
      completed: 'green',
      cancelled: 'red'
    }
    return statusMap[status as keyof typeof statusMap] || 'default'
  }

  const getStatusText = (status: string) => {
    const statusMap = {
      active: '启用',
      inactive: '禁用',
      running: '运行中',
      completed: '已完成',
      cancelled: '已取消'
    }
    return statusMap[status as keyof typeof statusMap] || status
  }

  return (
    <div>
      <Card
        title={
          <Space>
            <BranchesOutlined />
            工作流管理
          </Space>
        }
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={createWorkflow}
          >
            新建工作流
          </Button>
        }
      >
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          {/* 工作流列表 */}
          <div>
            <h3>工作流模板</h3>
            <List
              dataSource={workflows}
              renderItem={(workflow) => (
                <List.Item
                  actions={[
                    <Button
                      key="start"
                      type="primary"
                      size="small"
                      onClick={() => startWorkflow(workflow)}
                      disabled={workflow.status === 'inactive'}
                    >
                      启动
                    </Button>,
                    <Button
                      key="view"
                      type="link"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => setSelectedWorkflow(workflow)}
                    >
                      查看
                    </Button>,
                    <Button
                      key="edit"
                      type="link"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => editWorkflow(workflow)}
                    >
                      编辑
                    </Button>,
                    <Button
                      key="delete"
                      type="link"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => deleteWorkflow(workflow.id)}
                    >
                      删除
                    </Button>
                  ]}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        <span>{workflow.name}</span>
                        <Tag color={getStatusColor(workflow.status)}>
                          {getStatusText(workflow.status)}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size="small">
                        <span>{workflow.description}</span>
                        <span style={{ fontSize: '12px', color: '#666' }}>
                          步骤数: {workflow.steps.length} |
                          创建时间: {workflow.createdAt}
                        </span>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </div>

          {/* 工作流实例 */}
          {workflowInstances.length > 0 && (
            <div>
              <h3>运行中的工作流</h3>
              {workflowInstances.map(instance => {
                const workflow = workflows.find(w => w.id === instance.workflowId)
                if (!workflow) return null

                return (
                  <Card key={instance.id} size="small" style={{ marginBottom: 16 }}>
                    <div style={{ marginBottom: 16 }}>
                      <h4>{workflow.name} - {getStatusText(instance.status)}</h4>
                      <p>当前步骤: {instance.currentStep + 1} / {workflow.steps.length}</p>
                    </div>

                    <Steps
                      current={instance.currentStep}
                      size="small"
                      items={workflow.steps.map((step, index) => {
                        const instanceStep = instance.steps[index]
                        return {
                          title: step.name,
                          description: (
                            <div>
                              <div>{step.assignee}</div>
                              {instanceStep?.comment && (
                                <div style={{ fontSize: '12px', color: '#666' }}>
                                  备注: {instanceStep.comment}
                                </div>
                              )}
                            </div>
                          ),
                          status: instanceStep?.status === 'completed' ? 'finish' :
                                 instanceStep?.status === 'in_progress' ? 'process' : 'wait'
                        }
                      })}
                    />

                    {instance.status === 'running' && instance.steps[instance.currentStep]?.status === 'in_progress' && (
                      <div style={{ marginTop: 16 }}>
                        <Space>
                          <Button
                            type="primary"
                            size="small"
                            onClick={() => handleStepAction(instance.id, instance.currentStep, 'complete')}
                          >
                            完成步骤
                          </Button>
                          <Button
                            size="small"
                            onClick={() => {
                              Modal.confirm({
                                title: '拒绝步骤',
                                content: (
                                  <Input.TextArea
                                    placeholder="请输入拒绝原因"
                                    onChange={() => {
                                      // 这里可以保存拒绝原因
                                    }}
                                  />
                                ),
                                onOk: () => handleStepAction(instance.id, instance.currentStep, 'reject')
                              })
                            }}
                          >
                            拒绝
                          </Button>
                        </Space>
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>
          )}

          {/* 工作流详情 */}
          {selectedWorkflow && (
            <div>
              <h3>工作流详情: {selectedWorkflow.name}</h3>
              <Card size="small">
                <p>{selectedWorkflow.description}</p>
                <Timeline>
                  {selectedWorkflow.steps.map((step, index) => (
                    <Timeline.Item
                      key={step.id}
                      dot={index === 0 ? <CheckCircleOutlined style={{ color: '#52c41a' }} /> : undefined}
                    >
                      <div>
                        <Space>
                          <span style={{ fontWeight: 'bold' }}>{step.name}</span>
                          <Tag color={getStepTypeColor(step.type)}>
                            {getStepTypeText(step.type)}
                          </Tag>
                          <Tag color="blue">
                            <UserOutlined /> {step.assignee}
                          </Tag>
                        </Space>
                        <div style={{ marginTop: 4, color: '#666' }}>
                          {step.description}
                        </div>
                      </div>
                    </Timeline.Item>
                  ))}
                </Timeline>
              </Card>
            </div>
          )}
        </Space>
      </Card>

      {/* 工作流编辑弹窗 */}
      <Modal
        title={editingWorkflow ? '编辑工作流' : '新建工作流'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false)
          setEditingWorkflow(null)
          form.resetFields()
        }}
        onOk={handleFormSubmit}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="工作流名称"
            rules={[{ required: true, message: '请输入工作流名称' }]}
          >
            <Input placeholder="请输入工作流名称" />
          </Form.Item>

          <Form.Item
            name="description"
            label="工作流描述"
          >
            <TextArea rows={3} placeholder="请输入工作流描述" />
          </Form.Item>

          <Form.Item
            name="status"
            label="工作流状态"
            rules={[{ required: true, message: '请选择工作流状态' }]}
          >
            <Select placeholder="请选择工作流状态">
              <Option value="active">启用</Option>
              <Option value="inactive">禁用</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default WorkflowManager
