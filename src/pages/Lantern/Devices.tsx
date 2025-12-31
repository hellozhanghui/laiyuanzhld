import React, { useEffect, useState } from 'react'
import { Card, Row, Col, Form, Input, Button, Table, Tag, Space, Drawer, message, Pagination, Popconfirm, Modal } from 'antd'
import { SearchOutlined, ReloadOutlined, BulbOutlined, CloudOutlined, FileTextOutlined, DeleteOutlined } from '@ant-design/icons'
import LanternAPI from '@/api/lantern'
import BatchImport from '@/components/Lantern/BatchImport'



interface ControllerRow {
  id: string
  name: string
  road_id?: string
  road_name?: string
  lat?: number
  lng?: number
  cloud_status: 'online' | 'offline' | 'fault'
  local_status: 'online' | 'offline' | 'fault'
  last_online_at?: string
  createdAt?: string
  updatedAt?: string
}

// 灯杆功能已移除

const statusTag = (status?: string, mapping?: Record<string, any>) => {
  if (!status) return <Tag>未知</Tag>
  const map = mapping || { online: 'green', offline: 'default', fault: 'red', normal: 'green' }
  const color = map[status] || 'default'
  return <Tag color={color}>{status}</Tag>
}

const DevicesPage: React.FC = () => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [ctrlData, setCtrlData] = useState<{ list: ControllerRow[]; total: number; page: number; size: number }>({ list: [], total: 0, page: 1, size: 10 })
  // 灯杆相关状态已移除
  const [activeController, setActiveController] = useState<ControllerRow | null>(null)
  const [logVisible, setLogVisible] = useState(false)
  const [logs, setLogs] = useState<any>({ list: [], total: 0, page: 1, size: 10 })
  const [editVisible, setEditVisible] = useState(false)
  const [editForm] = Form.useForm()

  const fetchControllers = async (page = ctrlData.page, size = ctrlData.size) => {
    const values = form.getFieldsValue()
    setLoading(true)
    try {
      const res: any = await LanternAPI.getControllers({ page, size, id: values.id, roadId: values.roadId, areaId: values.areaId, keyword: values.keyword })
      setCtrlData(res?.data || { list: [], total: 0, page, size })
    } catch (e) {
      message.error('加载控制器失败')
    } finally {
      setLoading(false)
    }
  }

  // 灯杆数据拉取逻辑已移除

  useEffect(() => {
    fetchControllers(1, 10)
  }, [])

  const query = () => {
    fetchControllers(1, ctrlData.size)
  }

  const reset = () => {
    form.resetFields()
    query()
  }

  const handleDelete = async (id: string) => {
    try {
      await LanternAPI.deleteController(id)
      message.success('删除成功')
      fetchControllers()
    } catch (e) {
      message.error('删除失败')
    }
  }

  const columnsControllers = [
    { title: '设备ID', dataIndex: 'id', key: 'id', width: 120 },
    { title: '名称', dataIndex: 'name', key: 'name', width: 150 },
    { title: '道路', dataIndex: 'road_name', key: 'road_name', width: 120 },
    { title: '位置', dataIndex: 'location', key: 'location', width: 150 },
    { title: '云端', dataIndex: 'cloud_status', key: 'cloud_status', width: 80, render: (v: string) => statusTag(v) },
    { title: '本地', dataIndex: 'local_status', key: 'local_status', width: 80, render: (v: string) => statusTag(v) },
    { title: '最近在线', dataIndex: 'last_online_at', key: 'last_online_at', width: 150 },
    {
      title: '操作', key: 'action', render: (_: any, r: ControllerRow) => (
        <Space>
          <Button size="small" icon={<FileTextOutlined />} onClick={() => openLogs(r)}>日志</Button>
          <Button size="small" type="primary" icon={<BulbOutlined />} onClick={() => control([r.id], 'on')}>开</Button>
          <Button size="small" danger icon={<BulbOutlined />} onClick={() => control([r.id], 'off')}>关</Button>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm title="确定要删除该控制器吗？" onConfirm={() => handleDelete(r.id)} okText="确定" cancelText="取消">
            <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  // 灯杆表格列配置已移除

  const openLogs = async (ctrl: ControllerRow) => {
    setActiveController(ctrl)
    try {
      const res: any = await LanternAPI.getControllerLogs(ctrl.id, { page: 1, size: 10 })
      setLogs(res?.data || { list: [], total: 0, page: 1, size: 10 })
      setLogVisible(true)
    } catch (e) {
      message.error('加载日志失败')
    }
  }

  const openEdit = (ctrl: ControllerRow) => {
    setActiveController(ctrl)
    setTimeout(() => {
      editForm.setFieldsValue({
        id: ctrl.id,
        name: ctrl.name,
        road_id: ctrl.road_id,
        road_name: ctrl.road_name,
        lat: ctrl.lat,
        lng: ctrl.lng,
        cloud_status: ctrl.cloud_status,
        local_status: ctrl.local_status
      })
    }, 0)
    setEditVisible(true)
  }

  const submitEdit = async () => {
    try {
      const values = await editForm.validateFields()
      await LanternAPI.saveController(values)
      message.success('保存成功')
      setEditVisible(false)
      fetchControllers()
    } catch (e) {}
  }

  const control = async (ids: string[], action: 'on' | 'off') => {
    try {
      await LanternAPI.control({ ids, action })
      message.success(`${action === 'on' ? '开启' : '关闭'}指令已发送`)
      fetchControllers()
    } catch (e) {
      message.error('下发控制失败')
    }
  }

  // 绑定/解绑灯杆功能已移除

  return (
    <div style={{ padding: 24 }}>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline">
          <Form.Item name="id" label="设备ID">
            <Input placeholder="设备ID" allowClear />
          </Form.Item>
          <Form.Item name="areaId" label="区域">
            <Input placeholder="区域ID" allowClear />
          </Form.Item>
          <Form.Item name="roadId" label="道路">
            <Input placeholder="道路ID" allowClear />
          </Form.Item>
          <Form.Item name="keyword" label="关键字">
            <Input placeholder="名称/道路名称" allowClear />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={query}>查询</Button>
              <Button icon={<ReloadOutlined />} onClick={reset}>重置</Button>
              <BatchImport />
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Row gutter={16}>
        <Col span={24}>
          <Card title={<Space><CloudOutlined />控制器</Space>}>
            <Table
              rowKey="id"
              columns={columnsControllers}
              dataSource={ctrlData.list}
              loading={loading}
              pagination={false}
              scroll={{ x: 1000 }}
              onRow={(record) => ({ onClick: () => setActiveController(record) })}
            />
            <div style={{ marginTop: 12, textAlign: 'right' }}>
              <Pagination
                size="small"
                current={ctrlData.page}
                pageSize={ctrlData.size}
                total={ctrlData.total}
                onChange={(p, s) => fetchControllers(p, s)}
              />
            </div>
          </Card>
        </Col>
      </Row>

      <Drawer width={520} title={`控制器日志 - ${activeController?.name || ''}`} open={logVisible} onClose={() => setLogVisible(false)}>
        <Table
          size="small"
          rowKey="id"
          columns={[
            { title: '时间', dataIndex: 'at', key: 'at' },
            { title: '动作', dataIndex: 'action', key: 'action' },
            { title: '操作人', dataIndex: 'operator', key: 'operator' },
            { title: '响应(ms)', dataIndex: 'response_ms', key: 'response_ms' },
            { title: '结果', dataIndex: 'result', key: 'result' }
          ]}
          dataSource={logs.list}
          pagination={false}
        />
      </Drawer>

      <Modal
        title={`编辑控制器 - ${activeController?.id || ''}`}
        open={editVisible}
        onOk={submitEdit}
        onCancel={() => setEditVisible(false)}
        okText="保存"
        cancelText="取消"
        destroyOnClose
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="id" label="设备ID" rules={[{ required: true, message: '设备ID必填' }]}>
            <Input disabled />
          </Form.Item>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '名称必填' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="road_id" label="道路ID">
            <Input />
          </Form.Item>
          <Form.Item name="road_name" label="道路名称">
            <Input />
          </Form.Item>
          <Form.Item name="lat" label="纬度">
            <Input type="number" />
          </Form.Item>
          <Form.Item name="lng" label="经度">
            <Input type="number" />
          </Form.Item>
          <Form.Item name="cloud_status" label="云端状态">
            <Input />
          </Form.Item>
          <Form.Item name="local_status" label="本地状态">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default DevicesPage
