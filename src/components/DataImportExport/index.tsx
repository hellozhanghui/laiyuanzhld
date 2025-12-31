import React, { useState } from 'react'
import {
  Card,
  Button,
  Upload,
  Table,
  message,
  Modal,
  Progress,
  Space,
  Select,
  DatePicker,
  Form,
  Input,
  Checkbox,
  Alert,
  Tag
} from 'antd'
import {
  UploadOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  FileTextOutlined,
  DeleteOutlined,
  EyeOutlined,
  SettingOutlined
} from '@ant-design/icons'
import type { UploadFile, UploadProps } from 'antd/es/upload/interface'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'

const { RangePicker } = DatePicker
const { Option } = Select

// 数据导入导出接口
interface ImportExportConfig {
  dataType: 'devices' | 'alarms' | 'workorders' | 'assets'
  format: 'excel' | 'csv' | 'json'
  dateRange?: [dayjs.Dayjs, dayjs.Dayjs]
  fields: string[]
  filters?: Record<string, any>
}

const DataImportExport: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'import' | 'export'>('import')
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [exportProgress, setExportProgress] = useState(0)
  const [previewData, setPreviewData] = useState<any[]>([])
  const [previewVisible, setPreviewVisible] = useState(false)
  const [configVisible, setConfigVisible] = useState(false)
  const [importConfig] = useState<ImportExportConfig>({
    dataType: 'devices',
    format: 'excel',
    fields: []
  })
  const [exportConfig] = useState<ImportExportConfig>({
    dataType: 'devices',
    format: 'excel',
    fields: []
  })

  // 数据字段配置
  const fieldConfigs = {
    devices: [
      { key: 'id', label: '设备ID', required: true },
      { key: 'name', label: '设备名称', required: true },
      { key: 'type', label: '设备类型', required: true },
      { key: 'status', label: '设备状态', required: true },
      { key: 'location', label: '安装位置' },
      { key: 'area', label: '所属区域' },
      { key: 'install_date', label: '安装日期' },
      { key: 'last_maintenance', label: '最后维护时间' }
    ],
    alarms: [
      { key: 'id', label: '告警ID', required: true },
      { key: 'title', label: '告警标题', required: true },
      { key: 'level', label: '告警级别', required: true },
      { key: 'category', label: '告警类别', required: true },
      { key: 'device_id', label: '设备ID' },
      { key: 'description', label: '告警描述' },
      { key: 'created_at', label: '告警时间' },
      { key: 'acknowledged', label: '是否已确认' }
    ],
    workorders: [
      { key: 'id', label: '工单ID', required: true },
      { key: 'title', label: '工单标题', required: true },
      { key: 'type', label: '工单类型', required: true },
      { key: 'status', label: '工单状态', required: true },
      { key: 'priority', label: '优先级' },
      { key: 'assignee', label: '负责人' },
      { key: 'description', label: '工单描述' },
      { key: 'created_at', label: '创建时间' }
    ],
    assets: [
      { key: 'id', label: '资产ID', required: true },
      { key: 'name', label: '资产名称', required: true },
      { key: 'type', label: '资产类型', required: true },
      { key: 'status', label: '资产状态', required: true },
      { key: 'location', label: '存放位置' },
      { key: 'purchase_date', label: '购买日期' },
      { key: 'warranty_expiry', label: '保修到期' },
      { key: 'value', label: '资产价值' }
    ]
  }

  // 上传配置
  const uploadProps: UploadProps = {
    fileList,
    beforeUpload: (file) => {
      const isValidFormat = /\.(xlsx|xls|csv|json)$/.test(file.name)
      if (!isValidFormat) {
        message.error('只支持 Excel、CSV、JSON 格式文件！')
        return false
      }
      const isLt10M = file.size / 1024 / 1024 < 10
      if (!isLt10M) {
        message.error('文件大小不能超过 10MB！')
        return false
      }
      return false // 阻止自动上传
    },
    onChange: ({ fileList: newFileList }) => {
      setFileList(newFileList)
    },
    onRemove: (file) => {
      const index = fileList.indexOf(file)
      const newFileList = fileList.slice()
      newFileList.splice(index, 1)
      setFileList(newFileList)
    }
  }

  // 预览数据
  const handlePreview = async () => {
    try {
      // 模拟读取文件数据
      const mockData = [
        { id: '001', name: '路灯001', type: 'LED', status: 'online', location: 'A区1号' },
        { id: '002', name: '路灯002', type: 'LED', status: 'offline', location: 'A区2号' },
        { id: '003', name: '路灯003', type: 'LED', status: 'fault', location: 'A区3号' }
      ]
      setPreviewData(mockData)
      setPreviewVisible(true)
    } catch (error) {
      message.error('预览文件失败')
    }
  }

  // 开始导入
  const handleImport = async () => {
    if (fileList.length === 0) {
      message.warning('请选择要导入的文件')
      return
    }

    setImporting(true)
    setImportProgress(0)

    try {
      // 模拟导入过程
      for (let i = 0; i <= 100; i += 10) {
        await new Promise(resolve => setTimeout(resolve, 200))
        setImportProgress(i)
      }

      message.success('数据导入成功！')
      setFileList([])
    } catch (error) {
      message.error('数据导入失败')
    } finally {
      setImporting(false)
      setImportProgress(0)
    }
  }

  // 开始导出
  const handleExport = async () => {
    setExporting(true)
    setExportProgress(0)

    try {
      // 模拟导出过程
      for (let i = 0; i <= 100; i += 10) {
        await new Promise(resolve => setTimeout(resolve, 150))
        setExportProgress(i)
      }

      message.success('数据导出成功！')
    } catch (error) {
      message.error('数据导出失败')
    } finally {
      setExporting(false)
      setExportProgress(0)
    }
  }

  // 预览表格列配置
  const previewColumns: ColumnsType<any> = [
    {
      title: '设备ID',
      dataIndex: 'id',
      key: 'id',
      width: 100
    },
    {
      title: '设备名称',
      dataIndex: 'name',
      key: 'name',
      width: 120
    },
    {
      title: '设备类型',
      dataIndex: 'type',
      key: 'type',
      width: 100
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const statusMap = {
          online: { color: 'green', text: '在线' },
          offline: { color: 'red', text: '离线' },
          fault: { color: 'orange', text: '故障' }
        }
        const config = statusMap[status as keyof typeof statusMap] || { color: 'default', text: status }
        return <Tag color={config.color}>{config.text}</Tag>
      }
    },
    {
      title: '位置',
      dataIndex: 'location',
      key: 'location',
      width: 120
    }
  ]

  return (
    <div style={{ padding: '24px' }}>
      <Card title="数据导入导出" extra={
        <Space>
          <Button
            type={activeTab === 'import' ? 'primary' : 'default'}
            onClick={() => setActiveTab('import')}
          >
            数据导入
          </Button>
          <Button
            type={activeTab === 'export' ? 'primary' : 'default'}
            onClick={() => setActiveTab('export')}
          >
            数据导出
          </Button>
        </Space>
      }>
        {activeTab === 'import' ? (
          <div>
            <Alert
              message="数据导入说明"
              description="支持 Excel (.xlsx/.xls)、CSV (.csv)、JSON (.json) 格式文件，文件大小不超过 10MB。请确保数据格式正确，必填字段完整。"
              type="info"
              showIcon
              style={{ marginBottom: '24px' }}
            />

            <Card title="选择文件" size="small" style={{ marginBottom: '16px' }}>
              <Upload {...uploadProps} listType="text">
                <Button icon={<UploadOutlined />}>选择文件</Button>
              </Upload>
            </Card>

            {fileList.length > 0 && (
              <Card title="文件列表" size="small" style={{ marginBottom: '16px' }}>
                <Table
                  dataSource={fileList}
                  columns={[
                    { title: '文件名', dataIndex: 'name', key: 'name' },
                    { title: '大小', dataIndex: 'size', key: 'size', render: (size) => `${(size / 1024).toFixed(2)} KB` },
                    {
                      title: '操作',
                      key: 'action',
                      render: (_, record) => (
                        <Space>
                          <Button
                            type="link"
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={() => handlePreview()}
                          >
                            预览
                          </Button>
                          <Button
                            type="link"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => {
                              const newFileList = fileList.filter(f => f.uid !== record.uid)
                              setFileList(newFileList)
                            }}
                          >
                            删除
                          </Button>
                        </Space>
                      )
                    }
                  ]}
                  pagination={false}
                  size="small"
                />
              </Card>
            )}

            <Card title="导入配置" size="small" style={{ marginBottom: '16px' }}>
              <Form layout="inline" initialValues={importConfig}>
                <Form.Item label="数据类型" name="dataType">
                  <Select style={{ width: 120 }}>
                    <Option value="devices">设备数据</Option>
                    <Option value="alarms">告警数据</Option>
                    <Option value="workorders">工单数据</Option>
                    <Option value="assets">资产数据</Option>
                  </Select>
                </Form.Item>
                <Form.Item label="文件格式" name="format">
                  <Select style={{ width: 120 }}>
                    <Option value="excel">Excel</Option>
                    <Option value="csv">CSV</Option>
                    <Option value="json">JSON</Option>
                  </Select>
                </Form.Item>
                <Form.Item>
                  <Button
                    type="primary"
                    icon={<UploadOutlined />}
                    loading={importing}
                    onClick={handleImport}
                    disabled={fileList.length === 0}
                  >
                    开始导入
                  </Button>
                </Form.Item>
              </Form>
            </Card>

            {importing && (
              <Card title="导入进度" size="small">
                <Progress percent={importProgress} status="active" />
              </Card>
            )}
          </div>
        ) : (
          <div>
            <Alert
              message="数据导出说明"
              description="支持导出设备、告警、工单、资产等数据，可选择导出格式和字段，支持按时间范围筛选。"
              type="info"
              showIcon
              style={{ marginBottom: '24px' }}
            />

            <Card title="导出配置" size="small" style={{ marginBottom: '16px' }}>
              <Form layout="vertical" initialValues={exportConfig}>
                <Form.Item label="数据类型" name="dataType">
                  <Select>
                    <Option value="devices">设备数据</Option>
                    <Option value="alarms">告警数据</Option>
                    <Option value="workorders">工单数据</Option>
                    <Option value="assets">资产数据</Option>
                  </Select>
                </Form.Item>

                <Form.Item label="导出格式" name="format">
                  <Select>
                    <Option value="excel">
                      <Space>
                        <FileExcelOutlined />
                        Excel (.xlsx)
                      </Space>
                    </Option>
                    <Option value="csv">
                      <Space>
                        <FileTextOutlined />
                        CSV (.csv)
                      </Space>
                    </Option>
                    <Option value="json">
                      <Space>
                        <FileTextOutlined />
                        JSON (.json)
                      </Space>
                    </Option>
                  </Select>
                </Form.Item>

                <Form.Item label="时间范围" name="dateRange">
                  <RangePicker style={{ width: '100%' }} />
                </Form.Item>

                <Form.Item label="导出字段">
                  <Checkbox.Group
                    options={fieldConfigs[exportConfig.dataType as keyof typeof fieldConfigs].map(field => ({
                      label: field.label,
                      value: field.key,
                      disabled: field.required
                    }))}
                    defaultValue={fieldConfigs[exportConfig.dataType as keyof typeof fieldConfigs].map(f => f.key)}
                  />
                </Form.Item>

                <Form.Item>
                  <Space>
                    <Button
                      type="primary"
                      icon={<DownloadOutlined />}
                      loading={exporting}
                      onClick={handleExport}
                    >
                      开始导出
                    </Button>
                    <Button
                      icon={<SettingOutlined />}
                      onClick={() => setConfigVisible(true)}
                    >
                      高级配置
                    </Button>
                  </Space>
                </Form.Item>
              </Form>
            </Card>

            {exporting && (
              <Card title="导出进度" size="small">
                <Progress percent={exportProgress} status="active" />
              </Card>
            )}
          </div>
        )}
      </Card>

      {/* 数据预览模态框 */}
      <Modal
        title="数据预览"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        width={800}
        footer={[
          <Button key="cancel" onClick={() => setPreviewVisible(false)}>
            关闭
          </Button>
        ]}
      >
        <Table
          dataSource={previewData}
          columns={previewColumns}
          pagination={{ pageSize: 10 }}
          size="small"
          scroll={{ x: 600 }}
        />
      </Modal>

      {/* 高级配置模态框 */}
      <Modal
        title="高级配置"
        open={configVisible}
        onCancel={() => setConfigVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setConfigVisible(false)}>
            取消
          </Button>,
          <Button key="ok" type="primary" onClick={() => setConfigVisible(false)}>
            确定
          </Button>
        ]}
      >
        <Form layout="vertical">
          <Form.Item label="数据过滤">
            <Input.TextArea
              placeholder="请输入过滤条件（JSON格式）"
              rows={4}
            />
          </Form.Item>
          <Form.Item label="排序规则">
            <Input placeholder="例如：created_at DESC" />
          </Form.Item>
          <Form.Item label="最大导出数量">
            <Input type="number" placeholder="10000" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default DataImportExport












