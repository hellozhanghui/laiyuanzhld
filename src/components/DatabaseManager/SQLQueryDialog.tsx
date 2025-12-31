import React, { useState, useRef } from 'react'
import {
  Modal,
  Form,
  Input,
  Button,
  Space,
  message,
  Table,
  Tag,
  Divider,
  Row,
  Col,
  Statistic,
  Tooltip
} from 'antd'
import {
  PlayCircleOutlined,
  ClearOutlined,
  CopyOutlined,
  InfoCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons'
import DatabaseAPI, { QueryResult } from '../../api/database'

const { TextArea } = Input

interface SQLQueryDialogProps {
  visible: boolean
  onClose: () => void
  onRefresh: () => void
}

const SQLQueryDialog: React.FC<SQLQueryDialogProps> = ({
  visible,
  onClose,
  onRefresh
}) => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<QueryResult | null>(null)
  const [executionTime, setExecutionTime] = useState<number>(0)
  const [sqlHistory, setSqlHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const textAreaRef = useRef<any>(null)

  // 常用SQL模板
  const sqlTemplates = [
    {
      name: '查看所有表',
      sql: 'SELECT name FROM sqlite_master WHERE type="table" AND name NOT LIKE "sqlite_%";'
    },
    {
      name: '查看表结构',
      sql: 'PRAGMA table_info(users);'
    },
    {
      name: '查看表索引',
      sql: 'PRAGMA index_list(users);'
    },
    {
      name: '查看外键',
      sql: 'PRAGMA foreign_key_list(users);'
    },
    {
      name: '统计记录数',
      sql: 'SELECT COUNT(*) as total FROM users;'
    },
    {
      name: '查看最近记录',
      sql: 'SELECT * FROM users ORDER BY createdAt DESC LIMIT 10;'
    },
    {
      name: '数据库大小',
      sql: 'SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size();'
    }
  ]

  // 执行SQL
  const handleExecute = async () => {
    try {
      const values = await form.validateFields()
      const { sql } = values

      if (!sql.trim()) {
        message.warning('请输入SQL语句')
        return
      }

      setLoading(true)
      const startTime = Date.now()

      const response = await DatabaseAPI.executeQuery(sql)
      const endTime = Date.now()

      setResult(response.data)
      setExecutionTime(endTime - startTime)

      // 添加到历史记录
      if (!sqlHistory.includes(sql)) {
        setSqlHistory(prev => [sql, ...prev.slice(0, 9)]) // 保留最近10条
      }
      setHistoryIndex(-1)

      message.success('SQL执行成功')

      // 如果是修改操作，刷新数据
      const upperSql = sql.trim().toUpperCase()
      if (upperSql.startsWith('INSERT') || upperSql.startsWith('UPDATE') || upperSql.startsWith('DELETE')) {
        onRefresh()
      }
    } catch (error: any) {
      console.error('SQL执行失败:', error)
      message.error(error.response?.data?.message || 'SQL执行失败')
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  // 清空结果
  const handleClear = () => {
    setResult(null)
    setExecutionTime(0)
  }

  // 清空SQL
  const handleClearSQL = () => {
    form.setFieldsValue({ sql: '' })
    setResult(null)
    setExecutionTime(0)
  }

  // 复制SQL
  const handleCopySQL = async () => {
    const sql = form.getFieldValue('sql')
    if (sql) {
      try {
        await navigator.clipboard.writeText(sql)
        message.success('SQL已复制到剪贴板')
      } catch (error) {
        message.error('复制失败')
      }
    }
  }

  // 使用模板
  const handleUseTemplate = (template: string) => {
    form.setFieldsValue({ sql: template })
    textAreaRef.current?.focus()
  }

  // 历史记录导航
  const handleHistoryUp = () => {
    if (sqlHistory.length > 0) {
      const newIndex = historyIndex === -1 ? 0 : Math.min(historyIndex + 1, sqlHistory.length - 1)
      setHistoryIndex(newIndex)
      form.setFieldsValue({ sql: sqlHistory[newIndex] })
    }
  }

  const handleHistoryDown = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      setHistoryIndex(newIndex)
      form.setFieldsValue({ sql: sqlHistory[newIndex] })
    } else if (historyIndex === 0) {
      setHistoryIndex(-1)
      form.setFieldsValue({ sql: '' })
    }
  }

  // 生成结果表格列
  const generateResultColumns = () => {
    if (!result || !result.data || result.data.length === 0) return []

    const firstRecord = result.data[0]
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

  // 关闭对话框
  const handleClose = () => {
    form.resetFields()
    setResult(null)
    setExecutionTime(0)
    setHistoryIndex(-1)
    onClose()
  }

  return (
    <Modal
      title={
        <Space>
          <PlayCircleOutlined />
          SQL查询工具
        </Space>
      }
      open={visible}
      onCancel={handleClose}
      width="90%"
      style={{ top: 20 }}
      footer={null}
    >
      <Row gutter={16}>
        {/* SQL编辑区域 */}
        <Col span={16}>
          <Form form={form} layout="vertical">
            <Form.Item
              name="sql"
              label="SQL语句"
              rules={[{ required: true, message: '请输入SQL语句' }]}
            >
              <TextArea
                ref={textAreaRef}
                rows={8}
                placeholder="请输入SQL语句，支持SELECT、INSERT、UPDATE、DELETE、PRAGMA语句"
                style={{ fontFamily: 'Monaco, Consolas, "Courier New", monospace' }}
                onKeyDown={(e) => {
                  // Ctrl+Enter 执行
                  if (e.ctrlKey && e.key === 'Enter') {
                    e.preventDefault()
                    handleExecute()
                  }
                  // 上下箭头浏览历史
                  if (e.key === 'ArrowUp' && e.ctrlKey) {
                    e.preventDefault()
                    handleHistoryUp()
                  }
                  if (e.key === 'ArrowDown' && e.ctrlKey) {
                    e.preventDefault()
                    handleHistoryDown()
                  }
                }}
              />
            </Form.Item>
          </Form>

          <Space style={{ marginBottom: 16 }}>
            <Button
              type="primary"
              icon={<PlayCircleOutlined />}
              onClick={handleExecute}
              loading={loading}
            >
              执行 (Ctrl+Enter)
            </Button>
            <Button
              icon={<ClearOutlined />}
              onClick={handleClearSQL}
            >
              清空SQL
            </Button>
            <Button
              icon={<CopyOutlined />}
              onClick={handleCopySQL}
            >
              复制SQL
            </Button>
            <Button
              icon={<ClearOutlined />}
              onClick={handleClear}
            >
              清空结果
            </Button>
          </Space>

          {/* 执行结果 */}
          {result && (
            <div>
              <Divider>执行结果</Divider>
              <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={8}>
                  <Statistic
                    title="执行时间"
                    value={executionTime}
                    suffix="ms"
                    prefix={<CheckCircleOutlined />}
                  />
                </Col>
                {result.type === 'query' && (
                  <Col span={8}>
                    <Statistic
                      title="返回记录数"
                      value={result.data?.length || 0}
                      prefix={<InfoCircleOutlined />}
                    />
                  </Col>
                )}
                {result.type === 'execute' && (
                  <Col span={8}>
                    <Statistic
                      title="影响行数"
                      value={result.changes || 0}
                      prefix={<ExclamationCircleOutlined />}
                    />
                  </Col>
                )}
              </Row>

              {result.type === 'query' && result.data && result.data.length > 0 && (
                <Table
                  columns={generateResultColumns()}
                  dataSource={result.data}
                  pagination={{
                    pageSize: 20,
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total, range) =>
                      `第 ${range[0]}-${range[1]} 条，共 ${total} 条`
                  }}
                  scroll={{ x: 'max-content', y: 400 }}
                  size="small"
                />
              )}

              {result.type === 'execute' && (
                <div style={{ padding: 16, backgroundColor: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: 6 }}>
                  <Space>
                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                    <span>SQL执行成功</span>
                  </Space>
                  <div style={{ marginTop: 8 }}>
                    <p>影响行数: {result.changes}</p>
                    {result.lastID && <p>最后插入ID: {result.lastID}</p>}
                  </div>
                </div>
              )}
            </div>
          )}
        </Col>

        {/* 侧边栏 */}
        <Col span={8}>
          {/* SQL模板 */}
          <div style={{ marginBottom: 24 }}>
            <h4>常用SQL模板</h4>
            <div style={{ maxHeight: 200, overflowY: 'auto' }}>
              {sqlTemplates.map((template, index) => (
                <div
                  key={index}
                  style={{
                    padding: '8px 12px',
                    marginBottom: 4,
                    backgroundColor: '#f5f5f5',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid #d9d9d9'
                  }}
                  onClick={() => handleUseTemplate(template.sql)}
                >
                  <div style={{ fontWeight: 'bold', fontSize: 12 }}>{template.name}</div>
                  <div style={{ fontSize: 11, color: '#666', marginTop: 2 }}>
                    {template.sql.length > 50 ? template.sql.substring(0, 50) + '...' : template.sql}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 历史记录 */}
          {sqlHistory.length > 0 && (
            <div>
              <h4>历史记录 (Ctrl+↑/↓)</h4>
              <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                {sqlHistory.map((sql, index) => (
                  <div
                    key={index}
                    style={{
                      padding: '8px 12px',
                      marginBottom: 4,
                      backgroundColor: index === historyIndex ? '#e6f7ff' : '#f5f5f5',
                      borderRadius: 4,
                      cursor: 'pointer',
                      border: index === historyIndex ? '1px solid #1890ff' : '1px solid #d9d9d9'
                    }}
                    onClick={() => {
                      setHistoryIndex(index)
                      form.setFieldsValue({ sql })
                    }}
                  >
                    <div style={{ fontSize: 11, color: '#666' }}>
                      {sql.length > 60 ? sql.substring(0, 60) + '...' : sql}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 使用说明 */}
          <div style={{ marginTop: 24 }}>
            <h4>使用说明</h4>
            <ul style={{ fontSize: 12, color: '#666', paddingLeft: 16 }}>
              <li>支持 SELECT、INSERT、UPDATE、DELETE、PRAGMA 语句</li>
              <li>Ctrl+Enter 快速执行SQL</li>
              <li>Ctrl+↑/↓ 浏览历史记录</li>
              <li>点击模板快速插入常用SQL</li>
              <li>修改操作会自动刷新数据</li>
            </ul>
          </div>
        </Col>
      </Row>
    </Modal>
  )
}

export default SQLQueryDialog


