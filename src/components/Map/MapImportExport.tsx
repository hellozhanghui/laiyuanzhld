import React, { useState } from 'react'
import { Card, Button, Space, Upload, Modal, Form, Input, Select, message, Progress, List, Tag } from 'antd'
import {
  ImportOutlined,
  ExportOutlined,
  FileTextOutlined,
  UploadOutlined,
  DownloadOutlined,
  DeleteOutlined,
  EyeOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'

const { Option } = Select
const { TextArea } = Input

interface MapData {
  id: string
  name: string
  type: 'devices' | 'areas' | 'fences' | 'tracks' | 'all'
  format: 'json' | 'csv' | 'kml' | 'geojson'
  size: number
  createdAt: string
  status: 'ready' | 'processing' | 'completed' | 'failed'
  description?: string
}

interface MapImportExportProps {
  onImport?: (data: any) => void
  onExport?: (type: string, format: string) => void
}

const MapImportExport: React.FC<MapImportExportProps> = ({
  onImport,
  onExport
}) => {
  const [importModalVisible, setImportModalVisible] = useState(false)
  const [exportModalVisible, setExportModalVisible] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [exportProgress, setExportProgress] = useState(0)
  const [importForm] = Form.useForm()
  const [exportForm] = Form.useForm()

  const [mapDataList, setMapDataList] = useState<MapData[]>([
    {
      id: '1',
      name: '设备数据_20240120',
      type: 'devices',
      format: 'json',
      size: 1024 * 50, // 50KB
      createdAt: '2024-01-20 08:00:00',
      status: 'completed',
      description: '包含所有设备位置和状态信息'
    },
    {
      id: '2',
      name: '区域管理数据',
      type: 'areas',
      format: 'geojson',
      size: 1024 * 25, // 25KB
      createdAt: '2024-01-20 07:30:00',
      status: 'completed',
      description: '管理区域边界和属性信息'
    },
    {
      id: '3',
      name: '电子围栏配置',
      type: 'fences',
      format: 'json',
      size: 1024 * 15, // 15KB
      createdAt: '2024-01-20 07:00:00',
      status: 'completed',
      description: '电子围栏配置和告警规则'
    }
  ])

  // 处理文件上传
  const handleFileUpload = (file: File) => {
    const isJson = file.type === 'application/json'
    const isCsv = file.type === 'text/csv'
    const isKml = file.name.endsWith('.kml')
    const isGeojson = file.name.endsWith('.geojson')

    if (!isJson && !isCsv && !isKml && !isGeojson) {
      message.error('只支持 JSON、CSV、KML、GeoJSON 格式的文件')
      return false
    }

    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      message.error('文件大小不能超过 10MB')
      return false
    }

    return true
  }

  // 开始导入
  const startImport = async () => {
    try {
      const values = await importForm.validateFields()

      setImportModalVisible(false)
      setImportProgress(0)

      // 模拟导入进度
      const interval = setInterval(() => {
        setImportProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval)
            message.success('数据导入完成')
            return 100
          }
          return prev + 10
        })
      }, 200)

      // 这里应该调用实际的导入API
      console.log('导入配置:', values)
      onImport?.(values)

    } catch (error) {
      console.error('导入配置验证失败:', error)
    }
  }

  // 开始导出
  const startExport = async () => {
    try {
      const values = await exportForm.validateFields()

      setExportModalVisible(false)
      setExportProgress(0)

      // 模拟导出进度
      const interval = setInterval(() => {
        setExportProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval)
            message.success('数据导出完成')

            // 添加到数据列表
            const newData: MapData = {
              id: Date.now().toString(),
              name: `${values.type}_${dayjs().format('YYYYMMDD_HHmmss')}`,
              type: values.type as any,
              format: values.format as any,
              size: Math.floor(Math.random() * 1024 * 100) + 1024 * 10, // 10-110KB
              createdAt: new Date().toISOString(),
              status: 'completed',
              description: values.description
            }
            setMapDataList([newData, ...mapDataList])
            return 100
          }
          return prev + 15
        })
      }, 300)

      // 这里应该调用实际的导出API
      console.log('导出配置:', values)
      onExport?.(values.type, values.format)

    } catch (error) {
      console.error('导出配置验证失败:', error)
    }
  }

  // 预览数据
  const previewData = (data: MapData) => {
    Modal.info({
      title: `预览: ${data.name}`,
      width: 800,
      content: (
        <div>
          <p><strong>数据类型:</strong> {getTypeText(data.type)}</p>
          <p><strong>文件格式:</strong> {data.format.toUpperCase()}</p>
          <p><strong>文件大小:</strong> {formatFileSize(data.size)}</p>
          <p><strong>创建时间:</strong> {dayjs(data.createdAt).format('YYYY-MM-DD HH:mm:ss')}</p>
          <p><strong>描述:</strong> {data.description || '无'}</p>
          <div style={{ marginTop: 16, padding: 16, backgroundColor: '#f5f5f5', borderRadius: 4 }}>
            <pre style={{ margin: 0, fontSize: '12px' }}>
              {JSON.stringify({
                type: data.type,
                format: data.format,
                sample: '示例数据内容...',
                timestamp: data.createdAt
              }, null, 2)}
            </pre>
          </div>
        </div>
      )
    })
  }

  // 删除数据
  const deleteData = (dataId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个数据文件吗？',
      onOk: () => {
        setMapDataList(mapDataList.filter(data => data.id !== dataId))
        message.success('数据删除成功')
      }
    })
  }

  const getTypeText = (type: string) => {
    const typeMap = {
      devices: '设备数据',
      areas: '区域数据',
      fences: '围栏数据',
      tracks: '轨迹数据',
      all: '全部数据'
    }
    return typeMap[type as keyof typeof typeMap] || type
  }

  const getStatusColor = (status: string) => {
    const statusMap = {
      ready: 'blue',
      processing: 'orange',
      completed: 'green',
      failed: 'red'
    }
    return statusMap[status as keyof typeof statusMap] || 'default'
  }

  const getStatusText = (status: string) => {
    const statusMap = {
      ready: '就绪',
      processing: '处理中',
      completed: '已完成',
      failed: '失败'
    }
    return statusMap[status as keyof typeof statusMap] || status
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div>
      <Card
        title={
          <Space>
            <FileTextOutlined />
            地图数据管理
          </Space>
        }
        extra={
          <Space>
            <Button
              type="primary"
              icon={<ImportOutlined />}
              onClick={() => setImportModalVisible(true)}
            >
              导入数据
            </Button>
            <Button
              icon={<ExportOutlined />}
              onClick={() => setExportModalVisible(true)}
            >
              导出数据
            </Button>
          </Space>
        }
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          {/* 数据列表 */}
          <div>
            <h3>数据文件列表</h3>
            <List
              dataSource={mapDataList}
              renderItem={(data) => (
                <List.Item
                  actions={[
                    <Button
                      key="preview"
                      type="link"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => previewData(data)}
                    >
                      预览
                    </Button>,
                    <Button
                      key="download"
                      type="link"
                      size="small"
                      icon={<DownloadOutlined />}
                      onClick={() => {
                        message.success('开始下载文件')
                      }}
                    >
                      下载
                    </Button>,
                    <Button
                      key="delete"
                      type="link"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => deleteData(data.id)}
                    >
                      删除
                    </Button>
                  ]}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        <span>{data.name}</span>
                        <Tag color={getTypeText(data.type) === '设备数据' ? 'blue' : 'green'}>
                          {getTypeText(data.type)}
                        </Tag>
                        <Tag color={getStatusColor(data.status)}>
                          {getStatusText(data.status)}
                        </Tag>
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size="small">
                        <span>{data.description}</span>
                        <span style={{ fontSize: '12px', color: '#666' }}>
                          格式: {data.format.toUpperCase()} |
                          大小: {formatFileSize(data.size)} |
                          创建: {dayjs(data.createdAt).format('YYYY-MM-DD HH:mm')}
                        </span>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </div>
        </Space>
      </Card>

      {/* 导入数据弹窗 */}
      <Modal
        title="导入地图数据"
        open={importModalVisible}
        onCancel={() => {
          setImportModalVisible(false)
          importForm.resetFields()
        }}
        onOk={startImport}
        width={600}
      >
        <Form form={importForm} layout="vertical">
          <Form.Item
            name="file"
            label="选择文件"
            rules={[{ required: true, message: '请选择要导入的文件' }]}
          >
            <Upload
              beforeUpload={handleFileUpload}
              maxCount={1}
              accept=".json,.csv,.kml,.geojson"
            >
              <Button icon={<UploadOutlined />}>选择文件</Button>
            </Upload>
          </Form.Item>

          <Form.Item
            name="type"
            label="数据类型"
            rules={[{ required: true, message: '请选择数据类型' }]}
          >
            <Select placeholder="请选择数据类型">
              <Option value="devices">设备数据</Option>
              <Option value="areas">区域数据</Option>
              <Option value="fences">围栏数据</Option>
              <Option value="tracks">轨迹数据</Option>
              <Option value="all">全部数据</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="description"
            label="数据描述"
          >
            <TextArea rows={3} placeholder="请输入数据描述" />
          </Form.Item>
        </Form>

        {importProgress > 0 && (
          <div style={{ marginTop: 16 }}>
            <Progress percent={importProgress} status="active" />
            <p style={{ textAlign: 'center', marginTop: 8 }}>
              正在导入数据，请稍候...
            </p>
          </div>
        )}
      </Modal>

      {/* 导出数据弹窗 */}
      <Modal
        title="导出地图数据"
        open={exportModalVisible}
        onCancel={() => {
          setExportModalVisible(false)
          exportForm.resetFields()
        }}
        onOk={startExport}
        width={600}
      >
        <Form form={exportForm} layout="vertical">
          <Form.Item
            name="type"
            label="数据类型"
            rules={[{ required: true, message: '请选择要导出的数据类型' }]}
          >
            <Select placeholder="请选择数据类型">
              <Option value="devices">设备数据</Option>
              <Option value="areas">区域数据</Option>
              <Option value="fences">围栏数据</Option>
              <Option value="tracks">轨迹数据</Option>
              <Option value="all">全部数据</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="format"
            label="导出格式"
            rules={[{ required: true, message: '请选择导出格式' }]}
          >
            <Select placeholder="请选择导出格式">
              <Option value="json">JSON</Option>
              <Option value="csv">CSV</Option>
              <Option value="kml">KML</Option>
              <Option value="geojson">GeoJSON</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="description"
            label="导出描述"
          >
            <TextArea rows={3} placeholder="请输入导出描述" />
          </Form.Item>
        </Form>

        {exportProgress > 0 && (
          <div style={{ marginTop: 16 }}>
            <Progress percent={exportProgress} status="active" />
            <p style={{ textAlign: 'center', marginTop: 8 }}>
              正在导出数据，请稍候...
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default MapImportExport















