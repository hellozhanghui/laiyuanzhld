import React, { useState, useEffect } from 'react'
import {
  Card,
  Tabs,
  Table,
  Button,
  Input,
  Space,
  message,
  Modal,
  Form,
  Select,
  Tag,
  Statistic,
  Row,
  Col,
  Popconfirm,
  Tooltip,
  Divider
} from 'antd'
import {
  DatabaseOutlined,
  TableOutlined,
  SearchOutlined,
  ReloadOutlined,
  ExportOutlined,
  ImportOutlined,
  CodeOutlined,
  InfoCircleOutlined,
  DownloadOutlined,
  UploadOutlined
} from '@ant-design/icons'
import DatabaseAPI, { TableStructure, TableData, DatabaseStats, BackupInfo } from '../../api/database'
import SQLQueryDialog from './SQLQueryDialog'
import TableStructureView from './TableStructureView'

const { TabPane } = Tabs
const { Search } = Input

interface DatabaseManagerProps {
  className?: string
}

const DatabaseManager: React.FC<DatabaseManagerProps> = ({ className }) => {
  const [activeTab, setActiveTab] = useState('tables')
  const [tables, setTables] = useState<string[]>([])
  const [selectedTable, setSelectedTable] = useState<string>('')
  const [tableData, setTableData] = useState<TableData | null>(null)
  const [tableStructure, setTableStructure] = useState<TableStructure | null>(null)
  const [databaseStats, setDatabaseStats] = useState<DatabaseStats | null>(null)
  const [backups, setBackups] = useState<BackupInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 50,
    total: 0
  })
  const [sqlDialogVisible, setSqlDialogVisible] = useState(false)
  const [structureDialogVisible, setStructureDialogVisible] = useState(false)

  // 加载表列表
  const loadTables = async () => {
    try {
      setLoading(true)
      const response = await DatabaseAPI.getTables()
      setTables(response.data)
      if (response.data.length > 0 && !selectedTable) {
        setSelectedTable(response.data[0])
      }
    } catch (error) {
      message.error('加载表列表失败')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // 加载表数据
  const loadTableData = async (tableName: string, page = 1, size = 50, search = '') => {
    try {
      setLoading(true)
      const response = await DatabaseAPI.getTableData(tableName, {
        page,
        size,
        search
      })
      setTableData(response.data)
      setPagination({
        current: response.data.page,
        pageSize: response.data.size,
        total: response.data.total
      })
    } catch (error) {
      message.error('加载表数据失败')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // 加载表结构
  const loadTableStructure = async (tableName: string) => {
    try {
      setLoading(true)
      const response = await DatabaseAPI.getTableStructure(tableName)
      setTableStructure(response.data)
    } catch (error) {
      message.error('加载表结构失败')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // 加载数据库统计
  const loadDatabaseStats = async () => {
    try {
      const response = await DatabaseAPI.getDatabaseStats()
      setDatabaseStats(response.data)
    } catch (error) {
      message.error('加载数据库统计失败')
      console.error(error)
    }
  }

  // 加载备份列表
  const loadBackups = async () => {
    try {
      const response = await DatabaseAPI.getBackups()
      setBackups(response.data)
    } catch (error) {
      message.error('加载备份列表失败')
      console.error(error)
    }
  }

  // 备份数据库
  const handleBackup = async () => {
    try {
      setLoading(true)
      const response = await DatabaseAPI.backupDatabase('手动备份')
      message.success('数据库备份成功')
      loadBackups()
    } catch (error) {
      message.error('数据库备份失败')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // 恢复数据库
  const handleRestore = async (backupName: string) => {
    try {
      setLoading(true)
      await DatabaseAPI.restoreDatabase(backupName)
      message.success('数据库恢复成功')
      loadTables()
      loadDatabaseStats()
      loadBackups()
    } catch (error) {
      message.error('数据库恢复失败')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // 删除备份
  const handleDeleteBackup = async (backupName: string) => {
    try {
      setLoading(true)
      await DatabaseAPI.deleteBackup(backupName)
      message.success('备份删除成功')
      loadBackups()
    } catch (error) {
      message.error('备份删除失败')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // 优化数据库
  const handleOptimize = async () => {
    try {
      setLoading(true)
      await DatabaseAPI.optimizeDatabase()
      message.success('数据库优化成功')
      loadDatabaseStats()
    } catch (error) {
      message.error('数据库优化失败')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  // 处理表选择
  const handleTableSelect = (tableName: string) => {
    setSelectedTable(tableName)
    setSearchText('')
    loadTableData(tableName, 1, pagination.pageSize, '')
  }

  // 处理搜索
  const handleSearch = (value: string) => {
    setSearchText(value)
    loadTableData(selectedTable, 1, pagination.pageSize, value)
  }

  // 处理分页变化
  const handleTableChange = (page: number, pageSize?: number) => {
    const newPageSize = pageSize || pagination.pageSize
    setPagination(prev => ({ ...prev, current: page, pageSize: newPageSize }))
    loadTableData(selectedTable, page, newPageSize, searchText)
  }

  // 处理刷新
  const handleRefresh = () => {
    if (activeTab === 'tables') {
      loadTables()
      if (selectedTable) {
        loadTableData(selectedTable, pagination.current, pagination.pageSize, searchText)
      }
    } else if (activeTab === 'stats') {
      loadDatabaseStats()
    } else if (activeTab === 'backup') {
      loadBackups()
    }
  }

  // 初始化加载
  useEffect(() => {
    loadTables()
    loadDatabaseStats()
    loadBackups()
  }, [])

  // 当选中表变化时加载数据
  useEffect(() => {
    if (selectedTable) {
      loadTableData(selectedTable, 1, pagination.pageSize, '')
    }
  }, [selectedTable])

  // 生成表格列
  const generateColumns = () => {
    if (!tableData || tableData.records.length === 0) return []

    const firstRecord = tableData.records[0]
    return Object.keys(firstRecord).map(key => ({
      title: key,
      dataIndex: key,
      key,
      ellipsis: true,
      render: (text: any) => {
        if (text === null || text === undefined) {
          return <Tag color="default">NULL</Tag>
        }
        if (typeof text === 'string' && text.length > 100) {
          return (
            <Tooltip title={text}>
              {text.substring(0, 100)}...
            </Tooltip>
          )
        }
        return String(text)
      }
    }))
  }

  return (
    <div className={className}>
      <Card title={
        <Space>
          <DatabaseOutlined />
          数据库管理工具
        </Space>
      }>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          {/* 表管理 */}
          <TabPane tab={
            <span>
              <TableOutlined />
              表管理
            </span>
          } key="tables">
            <Row gutter={16}>
              <Col span={6}>
                <Card size="small" title="数据表" extra={
                  <Button
                    type="text"
                    icon={<ReloadOutlined />}
                    onClick={handleRefresh}
                    loading={loading}
                  />
                }>
                  <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    {tables.map(table => (
                      <div
                        key={table}
                        style={{
                          padding: '8px 12px',
                          cursor: 'pointer',
                          borderRadius: '4px',
                          backgroundColor: selectedTable === table ? '#e6f7ff' : 'transparent',
                          border: selectedTable === table ? '1px solid #1890ff' : '1px solid transparent'
                        }}
                        onClick={() => handleTableSelect(table)}
                      >
                        <TableOutlined style={{ marginRight: 8 }} />
                        {table}
                      </div>
                    ))}
                  </div>
                </Card>
              </Col>
              <Col span={18}>
                <Card
                  size="small"
                  title={
                    <Space>
                      {selectedTable && (
                        <>
                          <span>表数据: {selectedTable}</span>
                          <Button
                            type="link"
                            icon={<InfoCircleOutlined />}
                            onClick={() => {
                              loadTableStructure(selectedTable)
                              setStructureDialogVisible(true)
                            }}
                          >
                            查看结构
                          </Button>
                        </>
                      )}
                    </Space>
                  }
                  extra={
                    <Space>
                      <Search
                        placeholder="搜索数据"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        onSearch={handleSearch}
                        style={{ width: 200 }}
                        allowClear
                      />
                      <Button
                        type="primary"
                        icon={<CodeOutlined />}
                        onClick={() => setSqlDialogVisible(true)}
                      >
                        SQL查询
                      </Button>
                    </Space>
                  }
                >
                  <Table
                    columns={generateColumns()}
                    dataSource={tableData?.records || []}
                    loading={loading}
                    pagination={{
                      current: pagination.current,
                      pageSize: pagination.pageSize,
                      total: pagination.total,
                      showSizeChanger: true,
                      showQuickJumper: true,
                      showTotal: (total, range) =>
                        `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
                      onChange: handleTableChange,
                      onShowSizeChange: handleTableChange
                    }}
                    scroll={{ x: 'max-content' }}
                    size="small"
                  />
                </Card>
              </Col>
            </Row>
          </TabPane>

          {/* 数据库统计 */}
          <TabPane tab={
            <span>
              <InfoCircleOutlined />
              统计信息
            </span>
          } key="stats">
            <Row gutter={16}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="总表数"
                    value={databaseStats?.totalTables || 0}
                    prefix={<TableOutlined />}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="总记录数"
                    value={databaseStats?.totalRecords || 0}
                    prefix={<DatabaseOutlined />}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="数据库大小"
                    value={databaseStats?.databaseSize ? (databaseStats.databaseSize / 1024 / 1024).toFixed(2) : 0}
                    suffix="MB"
                    prefix={<DatabaseOutlined />}
                  />
                </Card>
              </Col>
            </Row>
            <Divider />
            <Card
              title="表统计详情"
              extra={
                <Button
                  type="primary"
                  icon={<ReloadOutlined />}
                  onClick={handleOptimize}
                  loading={loading}
                >
                  优化数据库
                </Button>
              }
            >
              <Table
                dataSource={databaseStats?.tables || []}
                columns={[
                  {
                    title: '表名',
                    dataIndex: 'name',
                    key: 'name',
                    render: (text: string) => (
                      <Space>
                        <TableOutlined />
                        {text}
                      </Space>
                    )
                  },
                  {
                    title: '记录数',
                    dataIndex: 'count',
                    key: 'count',
                    render: (count: number) => (
                      <Tag color="blue">{count.toLocaleString()}</Tag>
                    )
                  }
                ]}
                pagination={false}
                size="small"
              />
            </Card>
          </TabPane>

          {/* 备份管理 */}
          <TabPane tab={
            <span>
              <ExportOutlined />
              备份管理
            </span>
          } key="backup">
            <Space style={{ marginBottom: 16 }}>
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                onClick={handleBackup}
                loading={loading}
              >
                创建备份
              </Button>
              <Button
                icon={<ReloadOutlined />}
                onClick={handleRefresh}
                loading={loading}
              >
                刷新
              </Button>
            </Space>
            <Table
              dataSource={backups}
              columns={[
                {
                  title: '备份文件名',
                  dataIndex: 'name',
                  key: 'name',
                  render: (text: string) => (
                    <Space>
                      <ExportOutlined />
                      {text}
                    </Space>
                  )
                },
                {
                  title: '文件大小',
                  dataIndex: 'size',
                  key: 'size',
                  render: (size: number) => `${(size / 1024 / 1024).toFixed(2)} MB`
                },
                {
                  title: '创建时间',
                  dataIndex: 'created',
                  key: 'created',
                  render: (date: string) => new Date(date).toLocaleString()
                },
                {
                  title: '修改时间',
                  dataIndex: 'modified',
                  key: 'modified',
                  render: (date: string) => new Date(date).toLocaleString()
                },
                {
                  title: '操作',
                  key: 'action',
                  render: (_, record: BackupInfo) => (
                    <Space>
                      <Popconfirm
                        title="确定要恢复这个备份吗？这将覆盖当前数据库！"
                        onConfirm={() => handleRestore(record.name)}
                        okText="确定"
                        cancelText="取消"
                      >
                        <Button
                          type="link"
                          icon={<UploadOutlined />}
                          danger
                        >
                          恢复
                        </Button>
                      </Popconfirm>
                      <Popconfirm
                        title="确定要删除这个备份吗？"
                        onConfirm={() => handleDeleteBackup(record.name)}
                        okText="确定"
                        cancelText="取消"
                      >
                        <Button
                          type="link"
                          danger
                        >
                          删除
                        </Button>
                      </Popconfirm>
                    </Space>
                  )
                }
              ]}
              pagination={false}
              size="small"
            />
          </TabPane>
        </Tabs>
      </Card>

      {/* SQL查询对话框 */}
      <SQLQueryDialog
        visible={sqlDialogVisible}
        onClose={() => setSqlDialogVisible(false)}
        onRefresh={handleRefresh}
      />

      {/* 表结构对话框 */}
      <TableStructureView
        visible={structureDialogVisible}
        tableName={selectedTable}
        structure={tableStructure}
        onClose={() => setStructureDialogVisible(false)}
      />
    </div>
  )
}

export default DatabaseManager
