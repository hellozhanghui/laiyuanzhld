import React, { useRef, useState } from 'react'
import { Card, Button, Space, List, Tag, Modal, Form, Input, Select, message } from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  EnvironmentOutlined
} from '@ant-design/icons'

const { Option } = Select

interface Area {
  id: string
  name: string
  type: 'maintenance' | 'patrol' | 'emergency'
  color: string
  coordinates: number[][]
  deviceCount: number
  status: 'active' | 'inactive'
}

interface AreaManagerProps {
  map: any
  onAreaSelect?: (area: Area) => void
  onAreaEdit?: (area: Area) => void
}

const AreaManager: React.FC<AreaManagerProps> = ({
  map,
  onAreaSelect
}) => {
  const [areas, setAreas] = useState<Area[]>([
    {
      id: '1',
      name: '涞源县城中心区',
      type: 'maintenance',
      color: '#1890ff',
      coordinates: [[115.123, 39.456], [115.125, 39.458], [115.127, 39.456]],
      deviceCount: 45,
      status: 'active'
    },
    {
      id: '2',
      name: '工业园区',
      type: 'patrol',
      color: '#52c41a',
      coordinates: [[115.130, 39.460], [115.135, 39.465], [115.140, 39.460]],
      deviceCount: 32,
      status: 'active'
    },
    {
      id: '3',
      name: '居民小区',
      type: 'emergency',
      color: '#faad14',
      coordinates: [[115.120, 39.450], [115.125, 39.455], [115.130, 39.450]],
      deviceCount: 28,
      status: 'inactive'
    }
  ])

  const [modalVisible, setModalVisible] = useState(false)
  const [editingArea, setEditingArea] = useState<Area | null>(null)
  const [form] = Form.useForm()
  const polygonsRef = useRef<any[]>([])

  // 绘制区域多边形
  const drawAreaPolygon = (area: Area) => {
    if (!map) return

    // 清除之前的多边形
    clearPolygons()

    const polygon = new (window as any).AMap.Polygon({
      path: area.coordinates,
      fillColor: area.color,
      fillOpacity: 0.3,
      strokeColor: area.color,
      strokeWeight: 2,
      strokeOpacity: 0.8,
      extData: area
    })

    // 添加点击事件
    polygon.on('click', () => {
      onAreaSelect?.(area)
    })

    map.add(polygon)
    polygonsRef.current.push(polygon)
  }

  // 清除所有多边形
  const clearPolygons = () => {
    polygonsRef.current.forEach(polygon => {
      map?.remove(polygon)
    })
    polygonsRef.current = []
  }

  // 显示所有区域
  const showAllAreas = () => {
    areas.forEach(area => {
      if (area.status === 'active') {
        drawAreaPolygon(area)
      }
    })
  }

  // 隐藏所有区域
  const hideAllAreas = () => {
    clearPolygons()
  }

  // 处理区域选择
  const handleAreaSelect = (area: Area) => {
    // 清除其他区域，只显示选中的区域
    clearPolygons()
    drawAreaPolygon(area)
    onAreaSelect?.(area)
  }

  // 处理区域编辑
  const handleAreaEdit = (area: Area) => {
    setEditingArea(area)
    form.setFieldsValue({
      name: area.name,
      type: area.type,
      color: area.color,
      status: area.status
    })
    setModalVisible(true)
  }

  // 处理区域删除
  const handleAreaDelete = (areaId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个区域吗？',
      onOk: () => {
        setAreas(areas.filter(area => area.id !== areaId))
        message.success('区域删除成功')
      }
    })
  }

  // 处理表单提交
  const handleFormSubmit = async () => {
    try {
      const values = await form.validateFields()

      if (editingArea) {
        // 更新区域
        setAreas(areas.map(area =>
          area.id === editingArea.id
            ? { ...area, ...values }
            : area
        ))
        message.success('区域更新成功')
      } else {
        // 创建新区域
        const newArea: Area = {
          id: Date.now().toString(),
          name: values.name,
          type: values.type,
          color: values.color,
          coordinates: [[115.120, 39.450], [115.125, 39.455], [115.130, 39.450]],
          deviceCount: 0,
          status: values.status
        }
        setAreas([...areas, newArea])
        message.success('区域创建成功')
      }

      setModalVisible(false)
      setEditingArea(null)
      form.resetFields()
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  const getTypeText = (type: string) => {
    const typeMap = {
      maintenance: '维护区域',
      patrol: '巡检区域',
      emergency: '应急区域'
    }
    return typeMap[type as keyof typeof typeMap] || type
  }

  const getTypeColor = (type: string) => {
    const colorMap = {
      maintenance: 'blue',
      patrol: 'green',
      emergency: 'orange'
    }
    return colorMap[type as keyof typeof colorMap] || 'default'
  }

  const getStatusColor = (status: string) => {
    return status === 'active' ? 'green' : 'gray'
  }

  const getStatusText = (status: string) => {
    return status === 'active' ? '启用' : '禁用'
  }

  return (
    <Card
      title={
        <Space>
          <EnvironmentOutlined />
          区域管理
        </Space>
      }
      extra={
        <Space>
          <Button size="small" onClick={showAllAreas}>
            显示所有
          </Button>
          <Button size="small" onClick={hideAllAreas}>
            隐藏所有
          </Button>
          <Button
            type="primary"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingArea(null)
              form.resetFields()
              setModalVisible(true)
            }}
          >
            新建区域
          </Button>
        </Space>
      }
    >
      <List
        dataSource={areas}
        renderItem={(area) => (
          <List.Item
            actions={[
              <Button
                key="view"
                type="link"
                size="small"
                icon={<EyeOutlined />}
                onClick={() => handleAreaSelect(area)}
              >
                查看
              </Button>,
              <Button
                key="edit"
                type="link"
                size="small"
                icon={<EditOutlined />}
                onClick={() => handleAreaEdit(area)}
              >
                编辑
              </Button>,
              <Button
                key="delete"
                type="link"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleAreaDelete(area.id)}
              >
                删除
              </Button>
            ]}
          >
            <List.Item.Meta
              title={
                <Space>
                  <span>{area.name}</span>
                  <Tag color={getTypeColor(area.type)}>
                    {getTypeText(area.type)}
                  </Tag>
                  <Tag color={getStatusColor(area.status)}>
                    {getStatusText(area.status)}
                  </Tag>
                </Space>
              }
              description={
                <Space>
                  <span>设备数量: {area.deviceCount}</span>
                  <span>坐标点: {area.coordinates.length}</span>
                </Space>
              }
            />
          </List.Item>
        )}
      />

      {/* 区域编辑弹窗 */}
      <Modal
        title={editingArea ? '编辑区域' : '新建区域'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false)
          setEditingArea(null)
          form.resetFields()
        }}
        onOk={handleFormSubmit}
        width={500}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="区域名称"
            rules={[{ required: true, message: '请输入区域名称' }]}
          >
            <Input placeholder="请输入区域名称" />
          </Form.Item>

          <Form.Item
            name="type"
            label="区域类型"
            rules={[{ required: true, message: '请选择区域类型' }]}
          >
            <Select placeholder="请选择区域类型">
              <Option value="maintenance">维护区域</Option>
              <Option value="patrol">巡检区域</Option>
              <Option value="emergency">应急区域</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="color"
            label="区域颜色"
            rules={[{ required: true, message: '请选择区域颜色' }]}
          >
            <Select placeholder="请选择区域颜色">
              <Option value="#1890ff">蓝色</Option>
              <Option value="#52c41a">绿色</Option>
              <Option value="#faad14">橙色</Option>
              <Option value="#f5222d">红色</Option>
              <Option value="#722ed1">紫色</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="status"
            label="区域状态"
            rules={[{ required: true, message: '请选择区域状态' }]}
          >
            <Select placeholder="请选择区域状态">
              <Option value="active">启用</Option>
              <Option value="inactive">禁用</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}

export default AreaManager












