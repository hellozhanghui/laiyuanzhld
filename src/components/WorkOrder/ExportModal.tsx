import React, { useState } from 'react'
import { Modal, Form, Select, DatePicker, Checkbox, Space, Button, message } from 'antd'
import { DownloadOutlined, FileExcelOutlined, FilePdfOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'

const { Option } = Select
const { RangePicker } = DatePicker

interface ExportModalProps {
  visible: boolean
  onCancel: () => void
  onExport: (params: ExportParams) => void
}

interface ExportParams {
  format: 'excel' | 'pdf'
  dateRange: [string, string]
  status: string[]
  type: string[]
  priority: string[]
  fields: string[]
}

const ExportModal: React.FC<ExportModalProps> = ({
  visible,
  onCancel,
  onExport
}) => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const handleExport = async () => {
    try {
      const values = await form.validateFields()
      setLoading(true)

      const params: ExportParams = {
        format: values.format,
        dateRange: [
          values.dateRange[0].format('YYYY-MM-DD'),
          values.dateRange[1].format('YYYY-MM-DD')
        ],
        status: values.status || [],
        type: values.type || [],
        priority: values.priority || [],
        fields: values.fields || []
      }

      await onExport(params)
      message.success('导出任务已提交，请稍后下载')
      onCancel()
    } catch (error) {
      console.error('导出参数验证失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const exportFields = [
    { label: '工单编号', value: 'code' },
    { label: '工单标题', value: 'title' },
    { label: '工单描述', value: 'description' },
    { label: '工单类型', value: 'type' },
    { label: '优先级', value: 'priority' },
    { label: '状态', value: 'status' },
    { label: '负责人', value: 'assigneeName' },
    { label: '创建人', value: 'creatorName' },
    { label: '创建时间', value: 'createdAt' },
    { label: '截止时间', value: 'dueDate' },
    { label: '完成时间', value: 'completedAt' },
    { label: '处理时长', value: 'processTime' }
  ]

  return (
    <Modal
      title="导出工单数据"
      open={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button
          key="export"
          type="primary"
          icon={<DownloadOutlined />}
          loading={loading}
          onClick={handleExport}
        >
          开始导出
        </Button>
      ]}
      width={600}
    >
      <Form form={form} layout="vertical" initialValues={{
        format: 'excel',
        dateRange: [dayjs().subtract(30, 'day'), dayjs()],
        fields: ['code', 'title', 'type', 'priority', 'status', 'assigneeName', 'createdAt']
      }}>
        <Form.Item
          name="format"
          label="导出格式"
          rules={[{ required: true, message: '请选择导出格式' }]}
        >
          <Select>
            <Option value="excel">
              <Space>
                <FileExcelOutlined style={{ color: '#52c41a' }} />
                Excel (.xlsx)
              </Space>
            </Option>
            <Option value="pdf">
              <Space>
                <FilePdfOutlined style={{ color: '#f5222d' }} />
                PDF (.pdf)
              </Space>
            </Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="dateRange"
          label="时间范围"
          rules={[{ required: true, message: '请选择时间范围' }]}
        >
          <RangePicker
            style={{ width: '100%' }}
            placeholder={['开始日期', '结束日期']}
          />
        </Form.Item>

        <Form.Item name="status" label="工单状态">
          <Select mode="multiple" placeholder="选择工单状态" allowClear>
            <Option value="pending">待处理</Option>
            <Option value="in_progress">处理中</Option>
            <Option value="completed">已完成</Option>
            <Option value="cancelled">已取消</Option>
          </Select>
        </Form.Item>

        <Form.Item name="type" label="工单类型">
          <Select mode="multiple" placeholder="选择工单类型" allowClear>
            <Option value="maintenance">设备维护</Option>
            <Option value="repair">故障维修</Option>
            <Option value="inspection">定期巡检</Option>
            <Option value="emergency">应急处理</Option>
            <Option value="other">其他</Option>
          </Select>
        </Form.Item>

        <Form.Item name="priority" label="优先级">
          <Select mode="multiple" placeholder="选择优先级" allowClear>
            <Option value="high">高</Option>
            <Option value="medium">中</Option>
            <Option value="low">低</Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="fields"
          label="导出字段"
          rules={[{ required: true, message: '请选择导出字段' }]}
        >
          <Checkbox.Group options={exportFields} />
        </Form.Item>
      </Form>

      <div style={{
        padding: '12px',
        backgroundColor: '#f6f8fa',
        borderRadius: '6px',
        marginTop: '16px'
      }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>导出说明:</h4>
        <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#666' }}>
          <li>支持按时间范围、状态、类型、优先级筛选</li>
          <li>可选择需要导出的字段</li>
          <li>Excel格式支持数据分析和处理</li>
          <li>PDF格式适合打印和存档</li>
          <li>大量数据导出可能需要较长时间</li>
        </ul>
      </div>
    </Modal>
  )
}

export default ExportModal















