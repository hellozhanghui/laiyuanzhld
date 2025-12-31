import React from 'react'
import {
  Modal,
  Table,
  Tag,
  Space,
  Typography,
  Divider,
  Card,
  Row,
  Col,
  Statistic
} from 'antd'
import {
  TableOutlined,
  KeyOutlined,
  LinkOutlined,
  InfoCircleOutlined
} from '@ant-design/icons'
import { TableStructure } from '../../api/database'

const { Title, Text } = Typography

interface TableStructureViewProps {
  visible: boolean
  tableName: string
  structure: TableStructure | null
  onClose: () => void
}

const TableStructureView: React.FC<TableStructureViewProps> = ({
  visible,
  tableName,
  structure,
  onClose
}) => {
  // 表结构列定义
  const structureColumns = [
    {
      title: '列名',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: any) => (
        <Space>
          {record.pk ? <KeyOutlined style={{ color: '#faad14' }} /> : null}
          <Text strong={record.pk}>{text}</Text>
        </Space>
      )
    },
    {
      title: '数据类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag color="blue">{type}</Tag>
    },
    {
      title: '非空',
      dataIndex: 'notnull',
      key: 'notnull',
      render: (notnull: number) => (
        notnull ? <Tag color="red">NOT NULL</Tag> : <Tag color="default">NULL</Tag>
      )
    },
    {
      title: '默认值',
      dataIndex: 'dflt_value',
      key: 'dflt_value',
      render: (value: any) => (
        value !== null ? <Text code>{String(value)}</Text> : <Text type="secondary">无</Text>
      )
    },
    {
      title: '主键',
      dataIndex: 'pk',
      key: 'pk',
      render: (pk: number) => (
        pk ? <Tag color="gold">PRIMARY KEY</Tag> : <Text type="secondary">-</Text>
      )
    }
  ]

  // 索引列定义
  const indexColumns = [
    {
      title: '索引名',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text code>{text}</Text>
    },
    {
      title: '唯一性',
      dataIndex: 'unique',
      key: 'unique',
      render: (unique: number) => (
        unique ? <Tag color="green">UNIQUE</Tag> : <Tag color="default">NON-UNIQUE</Tag>
      )
    },
    {
      title: '来源',
      dataIndex: 'origin',
      key: 'origin',
      render: (origin: string) => <Tag color="purple">{origin}</Tag>
    },
    {
      title: '部分索引',
      dataIndex: 'partial',
      key: 'partial',
      render: (partial: number) => (
        partial ? <Tag color="orange">YES</Tag> : <Tag color="default">NO</Tag>
      )
    }
  ]

  // 外键列定义
  const foreignKeyColumns = [
    {
      title: '列名',
      dataIndex: 'from',
      key: 'from',
      render: (text: string) => <Text code>{text}</Text>
    },
    {
      title: '引用表',
      dataIndex: 'table',
      key: 'table',
      render: (text: string) => (
        <Space>
          <TableOutlined />
          <Text strong>{text}</Text>
        </Space>
      )
    },
    {
      title: '引用列',
      dataIndex: 'to',
      key: 'to',
      render: (text: string) => <Text code>{text}</Text>
    },
    {
      title: '更新规则',
      dataIndex: 'on_update',
      key: 'on_update',
      render: (rule: string) => (
        rule ? <Tag color="cyan">{rule}</Tag> : <Text type="secondary">-</Text>
      )
    },
    {
      title: '删除规则',
      dataIndex: 'on_delete',
      key: 'on_delete',
      render: (rule: string) => (
        rule ? <Tag color="magenta">{rule}</Tag> : <Text type="secondary">-</Text>
      )
    }
  ]

  return (
    <Modal
      title={
        <Space>
          <TableOutlined />
          表结构: {tableName}
        </Space>
      }
      open={visible}
      onCancel={onClose}
      width="80%"
      style={{ top: 20 }}
      footer={null}
    >
      {structure && (
        <div>
          {/* 统计信息 */}
          <Row gutter={16} style={{ marginBottom: 24 }}>
            <Col span={6}>
              <Card size="small">
                <Statistic
                  title="列数"
                  value={structure.structure.length}
                  prefix={<InfoCircleOutlined />}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card size="small">
                <Statistic
                  title="主键列数"
                  value={structure.structure.filter(col => col.pk).length}
                  prefix={<KeyOutlined />}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card size="small">
                <Statistic
                  title="索引数"
                  value={structure.indexes.length}
                  prefix={<TableOutlined />}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card size="small">
                <Statistic
                  title="外键数"
                  value={structure.foreignKeys.length}
                  prefix={<LinkOutlined />}
                />
              </Card>
            </Col>
          </Row>

          {/* 表结构 */}
          <Card title="表结构" size="small" style={{ marginBottom: 16 }}>
            <Table
              columns={structureColumns}
              dataSource={structure.structure}
              pagination={false}
              size="small"
              rowKey="cid"
            />
          </Card>

          {/* 索引信息 */}
          {structure.indexes.length > 0 && (
            <Card title="索引信息" size="small" style={{ marginBottom: 16 }}>
              <Table
                columns={indexColumns}
                dataSource={structure.indexes}
                pagination={false}
                size="small"
                rowKey="name"
              />
            </Card>
          )}

          {/* 外键信息 */}
          {structure.foreignKeys.length > 0 && (
            <Card title="外键约束" size="small">
              <Table
                columns={foreignKeyColumns}
                dataSource={structure.foreignKeys}
                pagination={false}
                size="small"
                rowKey={(record, index) => `${record.from}-${index}`}
              />
            </Card>
          )}

          {/* 如果没有索引和外键 */}
          {structure.indexes.length === 0 && structure.foreignKeys.length === 0 && (
            <Card title="其他信息" size="small">
              <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>
                <InfoCircleOutlined style={{ fontSize: 24, marginBottom: 8 }} />
                <div>该表没有索引和外键约束</div>
              </div>
            </Card>
          )}
        </div>
      )}
    </Modal>
  )
}

export default TableStructureView


