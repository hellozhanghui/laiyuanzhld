import React, { useState } from 'react'
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Select,
  Tag,
  Modal,
  Form,
  message,
  Popconfirm
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ExportOutlined,
  ImportOutlined
} from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDevices, createDevice, updateDevice, deleteDevice } from '@/api/devices'
import { Device } from '@/api/types'

const { Search } = Input
const { Option } = Select

const AssetList: React.FC = () => {
  const [searchText, setSearchText] = useState('')
  const [deviceType, setDeviceType] = useState('')
  const [deviceStatus, setDeviceStatus] = useState('')
  const [modalVisible, setModalVisible] = useState(false)
  const [editingDevice, setEditingDevice] = useState<Device | null>(null)
  const [form] = Form.useForm()

  const queryClient = useQueryClient()

  // 获取设备列表
  const { data: devicesData, isLoading } = useQuery({
    queryKey: ['devices', searchText, deviceType, deviceStatus],
    queryFn: () => getDevices({
      page: 1,
      size: 10,
      keyword: searchText,
      type: deviceType,
      status: deviceStatus
    })
  })

  // 创建设备
  const createMutation = useMutation({
    mutationFn: createDevice,
    onSuccess: () => {
      message.success('设备创建成功')
      setModalVisible(false)
      form.resetFields()
      queryClient.invalidateQueries({ queryKey: ['devices'] })
    },
    onError: () => {
      message.error('设备创建失败')
    }
  })

  // 更新设备
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Device> }) =>
      updateDevice(id, data),
    onSuccess: () => {
      message.success('设备更新成功')
      setModalVisible(false)
      setEditingDevice(null)
      form.resetFields()
      queryClient.invalidateQueries({ queryKey: ['devices'] })
    },
    onError: () => {
      message.error('设备更新失败')
    }
  })

  // 删除设备
  const deleteMutation = useMutation({
    mutationFn: deleteDevice,
    onSuccess: () => {
      message.success('设备删除成功')
      queryClient.invalidateQueries({ queryKey: ['devices'] })
    },
    onError: () => {
      message.error('设备删除失败')
    }
  })

  // 处理新增设备
  const handleAdd = () => {
    setEditingDevice(null)
    setModalVisible(true)
    form.resetFields()
  }

  // 处理编辑设备
  const handleEdit = (device: Device) => {
    setEditingDevice(device)
    setModalVisible(true)
    form.setFieldsValue(device)
  }

  // 处理删除设备
  const handleDelete = (deviceId: string) => {
    deleteMutation.mutate(deviceId)
  }

  // 处理表单提交
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      if (editingDevice) {
        updateMutation.mutate({ id: editingDevice.id, data: values })
      } else {
        createMutation.mutate(values)
      }
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  const columns = [
    {
      title: '设备名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '设备编码',
      dataIndex: 'code',
      key: 'code',
    },
    {
      title: '设备类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => {
        const typeMap = {
          lantern: '迎宾灯笼',
          streetlight: '路灯',
          controller: '控制器',
          sensor: '传感器'
        }
        return typeMap[type as keyof typeof typeMap] || type
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusConfig = {
          normal: { color: 'green', text: '正常' },
          fault: { color: 'red', text: '故障' },
          maintenance: { color: 'orange', text: '维护' },
          offline: { color: 'gray', text: '离线' }
        }
        const config = statusConfig[status as keyof typeof statusConfig]
        return <Tag color={config?.color}>{config?.text}</Tag>
      }
    },
    {
      title: '在线状态',
      dataIndex: 'online',
      key: 'online',
      render: (online: number) => (
        <Tag color={online ? 'green' : 'red'}>
          {online ? '在线' : '离线'}
        </Tag>
      )
    },
    {
      title: '位置',
      dataIndex: 'address',
      key: 'address',
      ellipsis: true,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (time: string) => new Date(time).toLocaleString()
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Device) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个设备吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <Card>
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Search
              placeholder="搜索设备名称或编码"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 200 }}
            />
            <Select
              placeholder="设备类型"
              value={deviceType}
              onChange={setDeviceType}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="lantern">迎宾灯笼</Option>
              <Option value="streetlight">路灯</Option>
              <Option value="controller">控制器</Option>
              <Option value="sensor">传感器</Option>
            </Select>
            <Select
              placeholder="设备状态"
              value={deviceStatus}
              onChange={setDeviceStatus}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="normal">正常</Option>
              <Option value="fault">故障</Option>
              <Option value="maintenance">维护</Option>
              <Option value="offline">离线</Option>
            </Select>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              新增设备
            </Button>
            <Button icon={<ImportOutlined />}>
              导入
            </Button>
            <Button icon={<ExportOutlined />}>
              导出
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={devicesData?.data?.list || []}
          loading={isLoading}
          rowKey="id"
          pagination={{
            total: devicesData?.data?.total || 0,
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`
          }}
        />
      </Card>

      <Modal
        title={editingDevice ? '编辑设备' : '新增设备'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false)
          setEditingDevice(null)
          form.resetFields()
        }}
        onOk={handleSubmit}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="设备名称"
            rules={[{ required: true, message: '请输入设备名称' }]}
          >
            <Input placeholder="请输入设备名称" />
          </Form.Item>
          <Form.Item
            name="code"
            label="设备编码"
            rules={[{ required: true, message: '请输入设备编码' }]}
          >
            <Input placeholder="请输入设备编码" />
          </Form.Item>
          <Form.Item
            name="type"
            label="设备类型"
            rules={[{ required: true, message: '请选择设备类型' }]}
          >
            <Select placeholder="请选择设备类型">
              <Option value="lantern">迎宾灯笼</Option>
              <Option value="streetlight">路灯</Option>
              <Option value="controller">控制器</Option>
              <Option value="sensor">传感器</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="status"
            label="设备状态"
            rules={[{ required: true, message: '请选择设备状态' }]}
          >
            <Select placeholder="请选择设备状态">
              <Option value="normal">正常</Option>
              <Option value="fault">故障</Option>
              <Option value="maintenance">维护</Option>
              <Option value="offline">离线</Option>
            </Select>
          </Form.Item>
          <Form.Item name="address" label="位置地址">
            <Input placeholder="请输入位置地址" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default AssetList
