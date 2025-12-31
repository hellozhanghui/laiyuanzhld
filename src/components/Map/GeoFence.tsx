import React, { useRef, useState } from 'react'
import { Card, Button, Space, List, Tag, Modal, Form, Input, Select, Switch, message } from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  BorderOutlined,
  AlertOutlined
} from '@ant-design/icons'

const { Option } = Select

interface GeoFence {
  id: string
  name: string
  type: 'circle' | 'polygon' | 'rectangle'
  coordinates: number[][]
  radius?: number
  color: string
  status: 'active' | 'inactive'
  alertEnabled: boolean
  alertType: 'enter' | 'exit' | 'both'
  description: string
}

interface GeoFenceProps {
  map: any
  onFenceSelect?: (fence: GeoFence) => void
  onFenceAlert?: (fence: GeoFence, event: 'enter' | 'exit') => void
}

const GeoFence: React.FC<GeoFenceProps> = ({
  map,
  onFenceSelect
}) => {
  const [fences, setFences] = useState<GeoFence[]>([
    {
      id: '1',
      name: '工业园区围栏',
      type: 'polygon',
      coordinates: [[115.123, 39.456], [115.125, 39.458], [115.127, 39.456], [115.125, 39.454]],
      color: '#ff4d4f',
      status: 'active',
      alertEnabled: true,
      alertType: 'both',
      description: '工业园区安全围栏'
    },
    {
      id: '2',
      name: '学校周边围栏',
      type: 'circle',
      coordinates: [[115.130, 39.460]],
      radius: 500,
      color: '#1890ff',
      status: 'active',
      alertEnabled: true,
      alertType: 'enter',
      description: '学校周边500米安全围栏'
    },
    {
      id: '3',
      name: '居民区围栏',
      type: 'rectangle',
      coordinates: [[115.120, 39.450], [115.125, 39.455]],
      color: '#52c41a',
      status: 'inactive',
      alertEnabled: false,
      alertType: 'exit',
      description: '居民区安全围栏'
    }
  ])

  const [modalVisible, setModalVisible] = useState(false)
  const [editingFence, setEditingFence] = useState<GeoFence | null>(null)
  const [drawingMode, setDrawingMode] = useState(false)
  const [form] = Form.useForm()
  const fencesRef = useRef<any[]>([])
  const drawingRef = useRef<any>(null)

  // 绘制围栏
  const drawFence = (fence: GeoFence) => {
    if (!map) return

    // 清除之前的围栏
    clearFences()

    let geometry: any

    switch (fence.type) {
      case 'circle':
        geometry = new (window as any).AMap.Circle({
          center: fence.coordinates[0],
          radius: fence.radius || 100,
          fillColor: fence.color,
          fillOpacity: 0.2,
          strokeColor: fence.color,
          strokeWeight: 2,
          strokeOpacity: 0.8,
          extData: fence
        })
        break

      case 'polygon':
        geometry = new (window as any).AMap.Polygon({
          path: fence.coordinates,
          fillColor: fence.color,
          fillOpacity: 0.2,
          strokeColor: fence.color,
          strokeWeight: 2,
          strokeOpacity: 0.8,
          extData: fence
        })
        break

      case 'rectangle':
        const bounds = new (window as any).AMap.Bounds(fence.coordinates[0], fence.coordinates[1])
        geometry = new (window as any).AMap.Rectangle({
          bounds,
          fillColor: fence.color,
          fillOpacity: 0.2,
          strokeColor: fence.color,
          strokeWeight: 2,
          strokeOpacity: 0.8,
          extData: fence
        })
        break
    }

    if (geometry) {
      // 添加点击事件
      geometry.on('click', () => {
        onFenceSelect?.(fence)
      })

      map.add(geometry)
      fencesRef.current.push(geometry)
    }
  }

  // 清除所有围栏
  const clearFences = () => {
    fencesRef.current.forEach(fence => {
      map?.remove(fence)
    })
    fencesRef.current = []
  }

  // 显示所有围栏
  const showAllFences = () => {
    fences.forEach(fence => {
      if (fence.status === 'active') {
        drawFence(fence)
      }
    })
  }

  // 隐藏所有围栏
  const hideAllFences = () => {
    clearFences()
  }

  // 开始绘制模式
  const startDrawing = (type: 'circle' | 'polygon' | 'rectangle') => {
    if (!map) return

    setDrawingMode(true)
    clearFences()

    switch (type) {
      case 'circle':
        drawingRef.current = new (window as any).AMap.CircleEditor(map, new (window as any).AMap.Circle({
          center: [115.123, 39.456],
          radius: 100
        }))
        break

      case 'polygon':
        drawingRef.current = new (window as any).AMap.PolygonEditor(map, new (window as any).AMap.Polygon({
          path: [[115.123, 39.456], [115.125, 39.458], [115.127, 39.456]]
        }))
        break

      case 'rectangle':
        drawingRef.current = new (window as any).AMap.RectangleEditor(map, new (window as any).AMap.Rectangle({
          bounds: new (window as any).AMap.Bounds([115.120, 39.450], [115.125, 39.455])
        }))
        break
    }

    if (drawingRef.current) {
      drawingRef.current.open()
      message.info('请在地图上绘制围栏，完成后点击保存')
    }
  }

  // 停止绘制模式
  const stopDrawing = () => {
    if (drawingRef.current) {
      drawingRef.current.close()
      drawingRef.current = null
    }
    setDrawingMode(false)
  }

  // 处理围栏选择
  const handleFenceSelect = (fence: GeoFence) => {
    clearFences()
    drawFence(fence)
    onFenceSelect?.(fence)
  }

  // 处理围栏编辑
  const handleFenceEdit = (fence: GeoFence) => {
    setEditingFence(fence)
    form.setFieldsValue({
      name: fence.name,
      type: fence.type,
      color: fence.color,
      status: fence.status,
      alertEnabled: fence.alertEnabled,
      alertType: fence.alertType,
      description: fence.description
    })
    setModalVisible(true)
  }

  // 处理围栏删除
  const handleFenceDelete = (fenceId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个电子围栏吗？',
      onOk: () => {
        setFences(fences.filter(fence => fence.id !== fenceId))
        message.success('围栏删除成功')
      }
    })
  }

  // 处理表单提交
  const handleFormSubmit = async () => {
    try {
      const values = await form.validateFields()

      if (editingFence) {
        // 更新围栏
        setFences(fences.map(fence =>
          fence.id === editingFence.id
            ? { ...fence, ...values }
            : fence
        ))
        message.success('围栏更新成功')
      } else {
        // 创建新围栏
        const newFence: GeoFence = {
          id: Date.now().toString(),
          name: values.name,
          type: values.type,
          coordinates: [[115.123, 39.456], [115.125, 39.458], [115.127, 39.456]],
          color: values.color,
          status: values.status,
          alertEnabled: values.alertEnabled,
          alertType: values.alertType,
          description: values.description
        }
        setFences([...fences, newFence])
        message.success('围栏创建成功')
      }

      setModalVisible(false)
      setEditingFence(null)
      form.resetFields()
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  const getTypeText = (type: string) => {
    const typeMap = {
      circle: '圆形围栏',
      polygon: '多边形围栏',
      rectangle: '矩形围栏'
    }
    return typeMap[type as keyof typeof typeMap] || type
  }

  const getAlertTypeText = (type: string) => {
    const alertMap = {
      enter: '进入告警',
      exit: '离开告警',
      both: '进出告警'
    }
    return alertMap[type as keyof typeof alertMap] || type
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
          <BorderOutlined />
          电子围栏
        </Space>
      }
      extra={
        <Space>
          <Button size="small" onClick={showAllFences}>
            显示所有
          </Button>
          <Button size="small" onClick={hideAllFences}>
            隐藏所有
          </Button>
          <Button
            type="primary"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingFence(null)
              form.resetFields()
              setModalVisible(true)
            }}
          >
            新建围栏
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {/* 绘制工具 */}
        <Card size="small" title="绘制工具">
          <Space>
            <Button
              size="small"
              onClick={() => startDrawing('circle')}
              disabled={drawingMode}
            >
              绘制圆形
            </Button>
            <Button
              size="small"
              onClick={() => startDrawing('polygon')}
              disabled={drawingMode}
            >
              绘制多边形
            </Button>
            <Button
              size="small"
              onClick={() => startDrawing('rectangle')}
              disabled={drawingMode}
            >
              绘制矩形
            </Button>
            {drawingMode && (
              <Button
                size="small"
                danger
                onClick={stopDrawing}
              >
                停止绘制
              </Button>
            )}
          </Space>
        </Card>

        {/* 围栏列表 */}
        <List
          dataSource={fences}
          renderItem={(fence) => (
            <List.Item
              actions={[
                <Button
                  key="view"
                  type="link"
                  size="small"
                  icon={<EyeOutlined />}
                  onClick={() => handleFenceSelect(fence)}
                >
                  查看
                </Button>,
                <Button
                  key="edit"
                  type="link"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => handleFenceEdit(fence)}
                >
                  编辑
                </Button>,
                <Button
                  key="delete"
                  type="link"
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => handleFenceDelete(fence.id)}
                >
                  删除
                </Button>
              ]}
            >
              <List.Item.Meta
                title={
                  <Space>
                    <span>{fence.name}</span>
                    <Tag color={getTypeText(fence.type) === '圆形围栏' ? 'blue' : 'green'}>
                      {getTypeText(fence.type)}
                    </Tag>
                    <Tag color={getStatusColor(fence.status)}>
                      {getStatusText(fence.status)}
                    </Tag>
                    {fence.alertEnabled && (
                      <Tag color="orange" icon={<AlertOutlined />}>
                        {getAlertTypeText(fence.alertType)}
                      </Tag>
                    )}
                  </Space>
                }
                description={
                  <Space direction="vertical" size="small">
                    <span>{fence.description}</span>
                    <span style={{ fontSize: '12px', color: '#666' }}>
                      坐标点: {fence.coordinates.length} 个
                      {fence.radius && ` | 半径: ${fence.radius}米`}
                    </span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Space>

      {/* 围栏编辑弹窗 */}
      <Modal
        title={editingFence ? '编辑电子围栏' : '新建电子围栏'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false)
          setEditingFence(null)
          form.resetFields()
        }}
        onOk={handleFormSubmit}
        width={500}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="围栏名称"
            rules={[{ required: true, message: '请输入围栏名称' }]}
          >
            <Input placeholder="请输入围栏名称" />
          </Form.Item>

          <Form.Item
            name="type"
            label="围栏类型"
            rules={[{ required: true, message: '请选择围栏类型' }]}
          >
            <Select placeholder="请选择围栏类型">
              <Option value="circle">圆形围栏</Option>
              <Option value="polygon">多边形围栏</Option>
              <Option value="rectangle">矩形围栏</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="color"
            label="围栏颜色"
            rules={[{ required: true, message: '请选择围栏颜色' }]}
          >
            <Select placeholder="请选择围栏颜色">
              <Option value="#ff4d4f">红色</Option>
              <Option value="#1890ff">蓝色</Option>
              <Option value="#52c41a">绿色</Option>
              <Option value="#faad14">橙色</Option>
              <Option value="#722ed1">紫色</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="status"
            label="围栏状态"
            rules={[{ required: true, message: '请选择围栏状态' }]}
          >
            <Select placeholder="请选择围栏状态">
              <Option value="active">启用</Option>
              <Option value="inactive">禁用</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="alertEnabled"
            label="启用告警"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            name="alertType"
            label="告警类型"
            rules={[{ required: true, message: '请选择告警类型' }]}
          >
            <Select placeholder="请选择告警类型">
              <Option value="enter">进入告警</Option>
              <Option value="exit">离开告警</Option>
              <Option value="both">进出告警</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="description"
            label="围栏描述"
          >
            <Input.TextArea rows={3} placeholder="请输入围栏描述" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}

export default GeoFence
