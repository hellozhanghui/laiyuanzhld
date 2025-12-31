import React, { useState, useEffect } from 'react'
import {
  Card,
  Tabs,
  Form,
  Input,
  Button,
  Switch,
  InputNumber,
  message,
  Table,
  Tag,
  Space,
  Alert,
  Modal
} from 'antd'
import {
  SettingOutlined,
  ImportOutlined,
  HistoryOutlined,
  PlayCircleOutlined,
  StopOutlined,
  ReloadOutlined,
  ApiOutlined
} from '@ant-design/icons'
import * as thirdPartyApi from '@/api/thirdParty'
import type { ThirdPartyConfig, SyncLog, SyncStatus } from '@/api/thirdParty'

const { TabPane } = Tabs

const ThirdPartyData: React.FC = () => {
  // 状态管理
  const [loading, setLoading] = useState(false)
  const [configLoading, setConfigLoading] = useState(false)
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null)
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [testModalVisible, setTestModalVisible] = useState(false)
  const [testResult, setTestResult] = useState<any>(null)

  // 表单
  const [configForm] = Form.useForm()

  // 获取同步状态
  const fetchSyncStatus = async () => {
    try {
      const response = await thirdPartyApi.getSyncStatus()
      if (response.success) {
        setSyncStatus(response.data)
        // 更新配置表单
        if (response.data.config) {
          configForm.setFieldsValue(response.data.config)
        }
      }
    } catch (error) {
      console.error('获取同步状态失败:', error)
    }
  }

  // 获取同步日志
  const fetchSyncLogs = async () => {
    setLogsLoading(true)
    try {
      const response = await thirdPartyApi.getSyncLogs({
        page: 1,
        size: 50
      })
      if (response.success) {
        setSyncLogs(response.data.list)
      }
    } catch (error) {
      console.error('获取同步日志失败:', error)
    } finally {
      setLogsLoading(false)
    }
  }

  // 组件加载时获取数据
  useEffect(() => {
    fetchSyncStatus()
    fetchSyncLogs()
  }, [])

  // 保存配置
  const handleSaveConfig = async (values: ThirdPartyConfig) => {
    setConfigLoading(true)
    try {
      const response = await thirdPartyApi.updateThirdPartyConfig(values)
      if (response.success) {
        message.success('配置保存成功')
        await fetchSyncStatus()
      }
    } catch (error) {
      console.error('保存配置失败:', error)
    } finally {
      setConfigLoading(false)
    }
  }

  // 测试连接
  const handleTestConnection = async () => {
    setLoading(true)
    setTestResult(null)
    try {
      const response = await thirdPartyApi.testConnection()
      setTestResult(response)
      setTestModalVisible(true)
    } catch (error: any) {
      setTestResult({
        success: false,
        message: error.message || '连接测试失败'
      })
      setTestModalVisible(true)
    } finally {
      setLoading(false)
    }
  }

  // 导入设备数据
  const handleImportDevices = async () => {
    setImporting(true)
    try {
      const response = await thirdPartyApi.importDevices()
      if (response.success) {
        message.success(response.message)
        await fetchSyncStatus()
        await fetchSyncLogs()
      }
    } catch (error: any) {
      message.error(error.message || '导入设备数据失败')
    } finally {
      setImporting(false)
    }
  }

  // 导入告警数据
  const handleImportAlarms = async () => {
    setImporting(true)
    try {
      const response = await thirdPartyApi.importAlarms()
      if (response.success) {
        message.success(response.message)
        await fetchSyncStatus()
        await fetchSyncLogs()
      }
    } catch (error: any) {
      message.error(error.message || '导入告警数据失败')
    } finally {
      setImporting(false)
    }
  }

  // 手动触发同步
  const handleTriggerSync = async () => {
    setLoading(true)
    try {
      const response = await thirdPartyApi.triggerSync()
      if (response.success) {
        message.success('同步任务已触发')
        await fetchSyncStatus()
        await fetchSyncLogs()
      }
    } catch (error: any) {
      message.error(error.message || '触发同步失败')
    } finally {
      setLoading(false)
    }
  }

  // 启动定时任务
  const handleStartScheduler = async () => {
    setLoading(true)
    try {
      const response = await thirdPartyApi.startScheduler()
      if (response.success) {
        message.success(response.message)
        await fetchSyncStatus()
      }
    } catch (error: any) {
      message.error(error.message || '启动定时任务失败')
    } finally {
      setLoading(false)
    }
  }

  // 停止定时任务
  const handleStopScheduler = async () => {
    setLoading(true)
    try {
      const response = await thirdPartyApi.stopScheduler()
      if (response.success) {
        message.success(response.message)
        await fetchSyncStatus()
      }
    } catch (error: any) {
      message.error(error.message || '停止定时任务失败')
    } finally {
      setLoading(false)
    }
  }

  // 重启定时任务
  const handleRestartScheduler = async () => {
    setLoading(true)
    try {
      const response = await thirdPartyApi.restartScheduler()
      if (response.success) {
        message.success(response.message)
        await fetchSyncStatus()
      }
    } catch (error: any) {
      message.error(error.message || '重启定时任务失败')
    } finally {
      setLoading(false)
    }
  }

  // 同步日志表格列配置
  const logColumns = [
    {
      title: '同步类型',
      dataIndex: 'sync_type',
      key: 'sync_type',
      render: (type: string) => {
        const typeMap = {
          devices: '设备数据',
          alarms: '告警数据',
          scheduler: '定时任务'
        }
        return typeMap[type as keyof typeof typeMap] || type
      }
    },
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap = {
          running: { color: 'blue', text: '运行中' },
          completed: { color: 'green', text: '已完成' },
          failed: { color: 'red', text: '失败' }
        }
        const config = statusMap[status as keyof typeof statusMap] || { color: 'default', text: status }
        return <Tag color={config.color}>{config.text}</Tag>
      }
    },
    {
      title: '总数量',
      dataIndex: 'total_count',
      key: 'total_count'
    },
    {
      title: '成功',
      dataIndex: 'success_count',
      key: 'success_count'
    },
    {
      title: '失败',
      dataIndex: 'failed_count',
      key: 'failed_count'
    },
    {
      title: '耗时(ms)',
      dataIndex: 'duration',
      key: 'duration'
    },
    {
      title: '执行时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time: string) => new Date(time).toLocaleString()
    }
  ]

  return (
    <div>
      <Card title="第三方数据管理" style={{ marginBottom: 16 }}>
        {syncStatus && (
          <Alert
            message={
              syncStatus.isConnected
                ? `第三方API已连接，最后同步时间: ${syncStatus.lastSync?.created_at ? new Date(syncStatus.lastSync.created_at).toLocaleString() : '从未同步'}`
                : '第三方API未配置或未启用'
            }
            type={syncStatus.isConnected ? 'success' : 'warning'}
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}
      </Card>

      <Tabs defaultActiveKey="config" type="card">
        {/* API配置 */}
        <TabPane tab={<span><SettingOutlined />API配置</span>} key="config">
          <Card title="第三方API配置">
            <Form
              form={configForm}
              layout="vertical"
              onFinish={handleSaveConfig}
            >
              <Form.Item
                label="配置名称"
                name="name"
                rules={[{ required: true, message: '请输入配置名称' }]}
              >
                <Input placeholder="请输入配置名称" />
              </Form.Item>

              <Form.Item
                label="API地址"
                name="base_url"
                rules={[
                  { required: true, message: '请输入API地址' },
                  { pattern: /^https?:\/\/.+/, message: '请输入有效的URL地址' }
                ]}
              >
                <Input placeholder="https://api.third-party.com" />
              </Form.Item>

              <Form.Item
                label="认证类型"
                name="auth_type"
                rules={[{ required: true, message: '请选择认证类型' }]}
              >
                <select>
                  <option value="api_key">API Key</option>
                  <option value="bearer_token">Bearer Token</option>
                </select>
              </Form.Item>

              <Form.Item label="API密钥" name="api_key">
                <Input.Password placeholder="请输入API密钥" />
              </Form.Item>

              <Form.Item label="密钥" name="secret_key">
                <Input.Password placeholder="请输入密钥（如有）" />
              </Form.Item>

              <Form.Item label="启用同步" name="enabled" valuePropName="checked">
                <Switch />
              </Form.Item>

              <Form.Item
                label="同步间隔（分钟）"
                name="sync_interval"
                rules={[{ required: true, message: '请输入同步间隔' }]}
              >
                <InputNumber
                  min={1}
                  max={1440}
                  formatter={(value) => `${value}分钟`}
                  parser={(value) => Math.min(1440, Math.max(1, parseInt(value?.replace('分钟', '') || '1'))) as 1 | 1440}
                />
              </Form.Item>

              <Form.Item>
                <Space>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={configLoading}
                  >
                    保存配置
                  </Button>
                  <Button
                    icon={<ApiOutlined />}
                    onClick={handleTestConnection}
                    loading={loading}
                  >
                    测试连接
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </Card>
        </TabPane>

        {/* 数据导入 */}
        <TabPane tab={<span><ImportOutlined />数据导入</span>} key="import">
          <Card title="数据导入">
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Alert
                message="数据导入说明"
                description="手动触发数据导入将立即从第三方API获取最新数据并同步到本地系统。导入过程可能需要一些时间，请耐心等待。"
                type="info"
                showIcon
              />

              <Space wrap>
                <Button
                  type="primary"
                  icon={<ImportOutlined />}
                  onClick={handleImportDevices}
                  loading={importing}
                  disabled={!syncStatus?.isConnected}
                >
                  导入设备数据
                </Button>

                <Button
                  type="primary"
                  icon={<ImportOutlined />}
                  onClick={handleImportAlarms}
                  loading={importing}
                  disabled={!syncStatus?.isConnected}
                >
                  导入告警数据
                </Button>

                <Button
                  icon={<PlayCircleOutlined />}
                  onClick={handleTriggerSync}
                  loading={loading}
                  disabled={!syncStatus?.isConnected}
                >
                  手动触发同步
                </Button>
              </Space>

              {/* 定时任务控制 */}
              <Card title="定时任务控制" size="small">
                <Space wrap>
                  <Button
                    icon={<PlayCircleOutlined />}
                    onClick={handleStartScheduler}
                    loading={loading}
                    disabled={!syncStatus?.isConnected}
                  >
                    启动定时任务
                  </Button>

                  <Button
                    icon={<StopOutlined />}
                    onClick={handleStopScheduler}
                    loading={loading}
                    disabled={!syncStatus?.scheduler?.isRunning}
                  >
                    停止定时任务
                  </Button>

                  <Button
                    icon={<ReloadOutlined />}
                    onClick={handleRestartScheduler}
                    loading={loading}
                    disabled={!syncStatus?.isConnected}
                  >
                    重启定时任务
                  </Button>
                </Space>

                {syncStatus?.scheduler && (
                  <div style={{ marginTop: 16 }}>
                    <p>定时任务状态: {syncStatus.scheduler.isRunning ? '运行中' : '已停止'}</p>
                    <p>活跃任务数: {syncStatus.scheduler.jobCount}</p>
                  </div>
                )}
              </Card>
            </Space>
          </Card>
        </TabPane>

        {/* 同步日志 */}
        <TabPane tab={<span><HistoryOutlined />同步日志</span>} key="logs">
          <Card title="同步日志">
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchSyncLogs}
              loading={logsLoading}
              style={{ marginBottom: 16 }}
            >
              刷新
            </Button>

            <Table
              columns={logColumns}
              dataSource={syncLogs}
              rowKey="id"
              loading={logsLoading}
              pagination={{
                pageSize: 20,
                showSizeChanger: false
              }}
            />
          </Card>
        </TabPane>
      </Tabs>

      {/* 测试连接结果弹窗 */}
      <Modal
        title="连接测试结果"
        open={testModalVisible}
        onCancel={() => setTestModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setTestModalVisible(false)}>
            关闭
          </Button>
        ]}
      >
        {testResult && (
          <div>
            <Alert
              message={testResult.success ? '连接成功' : '连接失败'}
              description={testResult.message}
              type={testResult.success ? 'success' : 'error'}
              showIcon
              style={{ marginBottom: 16 }}
            />
            {testResult.success && testResult.data && (
              <pre style={{ background: '#f5f5f5', padding: 16, borderRadius: 4 }}>
                {JSON.stringify(testResult.data, null, 2)}
              </pre>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ThirdPartyData
