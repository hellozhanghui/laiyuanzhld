import React, { useState, useEffect, useRef } from 'react'
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Space,
  Modal,
  message,
  Tag,
  Popconfirm,
  Tooltip,
  Tabs,
  Typography
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import {
  getDictTypes,
  createDictType,
  updateDictType,
  deleteDictType,
  getDictItems,
  createDictItem,
  updateDictItem,
  deleteDictItem,
  type DictType,
  type DictItem
} from '@/api/dict'
import DictTypeForm from './components/DictTypeForm'
import DictItemForm from './components/DictItemForm'

const { Title } = Typography
const { TabPane } = Tabs

const DictManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState('types')

  // 字典类型状态
  const [dictTypesLoading, setDictTypesLoading] = useState(false)
  const [dictTypes, setDictTypes] = useState<DictType[]>([])
  const [dictTypesPagination, setDictTypesPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [dictTypesSearchForm, setDictTypesSearchForm] = useState({
    keyword: ''
  })

  // 字典项状态
  const [dictItemsLoading, setDictItemsLoading] = useState(false)
  const [dictItems, setDictItems] = useState<(DictItem & { typeCode: string; typeName: string })[]>([])
  const [dictItemsPagination, setDictItemsPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })
  const [dictItemsSearchForm, setDictItemsSearchForm] = useState({
    typeId: ''
  })

  // 模态框状态
  const [dictTypeModalVisible, setDictTypeModalVisible] = useState(false)
  const [dictItemModalVisible, setDictItemModalVisible] = useState(false)
  const [editingDictType, setEditingDictType] = useState<DictType | null>(null)
  const [editingDictItem, setEditingDictItem] = useState<DictItem | null>(null)

  // 表单引用
  const dictTypeFormRef = useRef<any>()
  const dictItemFormRef = useRef<any>()

  // 获取字典类型列表
  const fetchDictTypes = async (params = {}) => {
    setDictTypesLoading(true)
    try {
      const response = await getDictTypes({
        page: dictTypesPagination.current,
        size: dictTypesPagination.pageSize,
        ...dictTypesSearchForm,
        ...params
      })

      if (response.success) {
        setDictTypes(response.data.list)
        setDictTypesPagination(prev => ({
          ...prev,
          total: response.data.total
        }))
      }
    } catch (error) {
      message.error('获取字典类型列表失败')
    } finally {
      setDictTypesLoading(false)
    }
  }

  // 获取字典项列表
  const fetchDictItems = async (params = {}) => {
    setDictItemsLoading(true)
    try {
      const response = await getDictItems({
        page: dictItemsPagination.current,
        size: dictItemsPagination.pageSize,
        ...dictItemsSearchForm,
        ...params
      })

      if (response.success) {
        setDictItems(response.data.list)
        setDictItemsPagination(prev => ({
          ...prev,
          total: response.data.total
        }))
      }
    } catch (error) {
      message.error('获取字典项列表失败')
    } finally {
      setDictItemsLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'types') {
      fetchDictTypes()
    } else {
      fetchDictItems()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'types') {
      fetchDictTypes()
    }
  }, [dictTypesPagination.current, dictTypesPagination.pageSize, dictTypesSearchForm])

  useEffect(() => {
    if (activeTab === 'items') {
      fetchDictItems()
    }
  }, [dictItemsPagination.current, dictItemsPagination.pageSize, dictItemsSearchForm])

  // 字典类型操作
  const handleAddDictType = () => {
    setEditingDictType(null)
    setDictTypeModalVisible(true)
  }

  const handleEditDictType = (dictType: DictType) => {
    setEditingDictType(dictType)
    setDictTypeModalVisible(true)
  }

  const handleDeleteDictType = async (dictType: DictType) => {
    try {
      const response = await deleteDictType(dictType.id)
      if (response.success) {
        message.success('删除字典类型成功')
        fetchDictTypes()
      }
    } catch (error) {
      message.error('删除字典类型失败')
    }
  }

  const handleDictTypeSubmit = async (values: any) => {
    try {
      let response
      if (editingDictType) {
        response = await updateDictType(editingDictType.id, values)
      } else {
        response = await createDictType(values)
      }

      if (response.success) {
        message.success(editingDictType ? '更新字典类型成功' : '创建字典类型成功')
        setDictTypeModalVisible(false)
        fetchDictTypes()
      }
    } catch (error) {
      message.error(editingDictType ? '更新字典类型失败' : '创建字典类型失败')
    }
  }

  // 字典项操作
  const handleAddDictItem = () => {
    setEditingDictItem(null)
    setDictItemModalVisible(true)
  }

  const handleEditDictItem = (dictItem: DictItem) => {
    setEditingDictItem(dictItem)
    setDictItemModalVisible(true)
  }

  const handleDeleteDictItem = async (dictItem: DictItem) => {
    try {
      const response = await deleteDictItem(dictItem.id)
      if (response.success) {
        message.success('删除字典项成功')
        fetchDictItems()
      }
    } catch (error) {
      message.error('删除字典项失败')
    }
  }

  const handleDictItemSubmit = async (values: any) => {
    try {
      let response
      if (editingDictItem) {
        response = await updateDictItem(editingDictItem.id, values)
      } else {
        response = await createDictItem(values)
      }

      if (response.success) {
        message.success(editingDictItem ? '更新字典项成功' : '创建字典项成功')
        setDictItemModalVisible(false)
        fetchDictItems()
      }
    } catch (error) {
      message.error(editingDictItem ? '更新字典项失败' : '创建字典项失败')
    }
  }

  // 字典类型表格列配置
  const dictTypeColumns: ColumnsType<DictType> = [
    {
      title: '字典编码',
      dataIndex: 'code',
      width: 200,
      ellipsis: true
    },
    {
      title: '字典名称',
      dataIndex: 'name',
      width: 200,
      ellipsis: true
    },
    {
      title: '描述',
      dataIndex: 'description',
      width: 300,
      ellipsis: true
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (date) => date ? new Date(date).toLocaleString() : '-',
      ellipsis: true
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 160,
      render: (date) => date ? new Date(date).toLocaleString() : '-',
      ellipsis: true
    },
    {
      title: '操作',
      width: 150,
      render: (_, record) => (
        <Space>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEditDictType(record)}
            />
          </Tooltip>
          <Tooltip title="删除">
            <Popconfirm
              title="确定要删除这个字典类型吗？"
              description="删除后将同时删除该类型下的所有字典项，且不可恢复。"
              onConfirm={() => handleDeleteDictType(record)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      )
    }
  ]

  // 字典项表格列配置
  const dictItemColumns: ColumnsType<DictItem & { typeCode: string; typeName: string }> = [
    {
      title: '所属类型',
      dataIndex: 'typeName',
      width: 150,
      ellipsis: true,
      render: (text, record) => (
        <div>
          <div>{text}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>{record.typeCode}</div>
        </div>
      )
    },
    {
      title: '字典编码',
      dataIndex: 'code',
      width: 150,
      ellipsis: true
    },
    {
      title: '字典名称',
      dataIndex: 'name',
      width: 150,
      ellipsis: true
    },
    {
      title: '字典值',
      dataIndex: 'value',
      width: 150,
      ellipsis: true
    },
    {
      title: '排序',
      dataIndex: 'sort',
      width: 80,
      render: (sort) => sort || 0
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (status) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {status === 'active' ? '正常' : '禁用'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (date) => date ? new Date(date).toLocaleString() : '-',
      ellipsis: true
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 160,
      render: (date) => date ? new Date(date).toLocaleString() : '-',
      ellipsis: true
    },
    {
      title: '操作',
      width: 150,
      render: (_, record) => (
        <Space>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEditDictItem(record)}
            />
          </Tooltip>
          <Tooltip title="删除">
            <Popconfirm
              title="确定要删除这个字典项吗？"
              description="删除后不可恢复。"
              onConfirm={() => handleDeleteDictItem(record)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      )
    }
  ]

  return (
    <div>
      <Card>
        <Title level={3}>数据字典管理</Title>

        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="字典类型" key="types">
            {/* 字典类型搜索表单 */}
            <div style={{ marginBottom: 16 }}>
              <Space wrap>
                <Input
                  placeholder="搜索字典类型名称或编码"
                  prefix={<SearchOutlined />}
                  value={dictTypesSearchForm.keyword}
                  onChange={(e) => setDictTypesSearchForm(prev => ({ ...prev, keyword: e.target.value }))}
                  style={{ width: 250 }}
                />
                <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchDictTypes()}>
                  搜索
                </Button>
                <Button icon={<ReloadOutlined />} onClick={() => {
                  setDictTypesSearchForm({ keyword: '' })
                  fetchDictTypes()
                }}>
                  重置
                </Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddDictType}>
                  添加字典类型
                </Button>
              </Space>
            </div>

            {/* 字典类型列表 */}
            <Table
              columns={dictTypeColumns}
              dataSource={dictTypes}
              rowKey="id"
              loading={dictTypesLoading}
              pagination={{
                ...dictTypesPagination,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
                onChange: (page, pageSize) => {
                  setDictTypesPagination(prev => ({ ...prev, current: page, pageSize }))
                }
              }}
              scroll={{ x: 800 }}
            />
          </TabPane>

          <TabPane tab="字典项" key="items">
            {/* 字典项搜索表单 */}
            <div style={{ marginBottom: 16 }}>
              <Space wrap>
                <Select
                  placeholder="选择字典类型"
                  value={dictItemsSearchForm.typeId}
                  onChange={(value) => setDictItemsSearchForm(prev => ({ ...prev, typeId: value }))}
                  style={{ width: 200 }}
                  allowClear
                  showSearch
                  optionFilterProp="children"
                >
                  {dictTypes.map(type => (
                    <Select.Option key={type.id} value={type.id}>
                      {type.name} ({type.code})
                    </Select.Option>
                  ))}
                </Select>
                <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchDictItems()}>
                  搜索
                </Button>
                <Button icon={<ReloadOutlined />} onClick={() => {
                  setDictItemsSearchForm({ typeId: '' })
                  fetchDictItems()
                }}>
                  重置
                </Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddDictItem}>
                  添加字典项
                </Button>
              </Space>
            </div>

            {/* 字典项列表 */}
            <Table
              columns={dictItemColumns}
              dataSource={dictItems}
              rowKey="id"
              loading={dictItemsLoading}
              pagination={{
                ...dictItemsPagination,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
                onChange: (page, pageSize) => {
                  setDictItemsPagination(prev => ({ ...prev, current: page, pageSize }))
                }
              }}
              scroll={{ x: 1000 }}
            />
          </TabPane>
        </Tabs>
      </Card>

      {/* 字典类型表单模态框 */}
      <Modal
        title={editingDictType ? '编辑字典类型' : '添加字典类型'}
        open={dictTypeModalVisible}
        onCancel={() => setDictTypeModalVisible(false)}
        footer={null}
        width={600}
        destroyOnClose
      >
        <DictTypeForm
          ref={dictTypeFormRef}
          dictType={editingDictType}
          onSubmit={handleDictTypeSubmit}
          onCancel={() => setDictTypeModalVisible(false)}
        />
      </Modal>

      {/* 字典项表单模态框 */}
      <Modal
        title={editingDictItem ? '编辑字典项' : '添加字典项'}
        open={dictItemModalVisible}
        onCancel={() => setDictItemModalVisible(false)}
        footer={null}
        width={600}
        destroyOnClose
      >
        <DictItemForm
          ref={dictItemFormRef}
          dictItem={editingDictItem}
          dictTypes={dictTypes}
          onSubmit={handleDictItemSubmit}
          onCancel={() => setDictItemModalVisible(false)}
        />
      </Modal>
    </div>
  )
}

export default DictManagement
