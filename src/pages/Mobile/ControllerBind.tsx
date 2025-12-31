import React, { useState, useEffect } from 'react'
import {
  Card,
  Form,
  Input,
  Button,
  message,
  Space,
  Typography,
  Row,
  Col,
  Select,
  InputNumber,
  Divider,
  Alert,
  Spin
} from 'antd'
import {
  MobileOutlined,
  EnvironmentOutlined,
  LinkOutlined,
  SaveOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import LanternAPI from '@/api/lanternbak11111'
import { useAuthStore } from '@/stores/auth'

const { Title, Text } = Typography
const { Option } = Select

interface ControllerBindForm {
  id: string
  name: string
  road_id: string
  road_name: string
  location: string
  lat: number
  lng: number
  controller_no: string
  operator_user_id: string
  operator_phone: string
  device_type: 'lantern' | 'real_device'
}

const MobileControllerBind: React.FC = () => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [controllerList, setControllerList] = useState<any[]>([])
  const [selectedController, setSelectedController] = useState<any>(null)
  const { user } = useAuthStore()

  // 获取控制器列表
  const fetchControllers = async () => {
    setLoading(true)
    try {
      const res: any = await LanternAPI.getControllers({ page: 1, size: 100 })
      setControllerList(res?.data?.list || [])
    } catch (e) {
      message.error('获取控制器列表失败')
    } finally {
      setLoading(false)
    }
  }

  // 获取控制器详情
  const fetchControllerDetail = async (id: string) => {
    try {
      const res: any = await LanternAPI.getControllers({ id, page: 1, size: 1 })
      const controller = res?.data?.list?.[0]
      if (controller) {
        setSelectedController(controller)
        form.setFieldsValue({
          id: controller.id,
          name: controller.name,
          road_id: controller.road_id,
          road_name: controller.road_name,
          location: controller.location,
          lat: controller.lat,
          lng: controller.lng,
          controller_no: controller.controller_no,
          operator_user_id: controller.operator_user_id,
          operator_phone: controller.phone,
          device_type: controller.device_type || 'lantern'
        })
      }
    } catch (e) {
      message.error('获取控制器详情失败')
    }
  }

  // 保存绑定信息
  const handleSubmit = async (values: ControllerBindForm) => {
    setSubmitting(true)
    try {
      // 更新控制器信息
      await LanternAPI.saveController({
        id: values.id,
        name: values.name,
        road_id: values.road_id,
        road_name: values.road_name,
        lat: values.lat,
        lng: values.lng,
        cloud_status: 'offline',
        local_status: 'offline'
      })

      // 如果是真实设备，调用绑定接口
      if (values.device_type === 'real_device') {
        await LanternAPI.realDeviceBind({
          deviceName: values.id,
          location: values.location,
          controller_no: values.controller_no,
          operator_user_id: values.operator_user_id,
          operator_phone: values.operator_phone
        })
      }

      message.success('绑定信息保存成功')
      fetchControllers()
    } catch (e) {
      message.error('保存失败')
    } finally {
      setSubmitting(false)
    }
  }

  // 获取当前位置
  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          form.setFieldsValue({
            lat: parseFloat(latitude.toFixed(6)),
            lng: parseFloat(longitude.toFixed(6))
          })
          message.success('已获取当前位置')
        },
        (error) => {
          message.error('获取位置失败: ' + error.message)
        }
      )
    } else {
      message.error('浏览器不支持定位功能')
    }
  }

  useEffect(() => {
    fetchControllers()
  }, [])

  return (
    <div style={{ padding: '8px', minHeight: '100vh', background: '#f5f5f5' }}>
      <Card style={{ margin: 0, borderRadius: '8px' }}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <Title level={4} style={{ margin: 0, color: '#1890ff', fontSize: '18px' }}>
              <MobileOutlined /> 设备绑定
            </Title>
            <Text type="secondary" style={{ fontSize: '12px' }}>工作人员专用</Text>
          </div>

          <Alert
            message="操作说明"
            description="选择控制器，填写设备信息、位置、街道等详细信息。"
            type="info"
            showIcon
            style={{ marginBottom: 8, fontSize: '12px' }}
            size="small"
          />

          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            size="middle"
          >
            <Row gutter={16}>
              <Col span={24}>
                <Form.Item
                  name="id"
                  label="选择控制器"
                  rules={[{ required: true, message: '请选择控制器' }]}
                >
                  <Select
                    placeholder="请选择要绑定的控制器"
                    loading={loading}
                    onChange={(value) => {
                      fetchControllerDetail(value)
                    }}
                    showSearch
                    filterOption={(input, option) =>
                      (option?.children as string)?.toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {controllerList.map(controller => (
                      <Option key={controller.id} value={controller.id}>
                        {controller.id} - {controller.name}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            <Divider>基本信息</Divider>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="name"
                  label="设备名称"
                  rules={[{ required: true, message: '请输入设备名称' }]}
                >
                  <Input placeholder="请输入设备名称" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="device_type"
                  label="设备类型"
                  rules={[{ required: true, message: '请选择设备类型' }]}
                >
                  <Select placeholder="请选择设备类型">
                    <Option value="lantern">模拟设备</Option>
                    <Option value="real_device">真实设备</Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="controller_no"
                  label="控制器编号"
                >
                  <Input placeholder="请输入控制器编号" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="location"
                  label="街道位置"
                >
                  <Input placeholder="请输入街道位置" />
                </Form.Item>
              </Col>
            </Row>

            <Divider>位置信息</Divider>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="lat"
                  label="纬度"
                  rules={[
                    { required: true, message: '请输入纬度' },
                    { type: 'number', min: -90, max: 90, message: '纬度范围：-90 到 90' }
                  ]}
                >
                  <InputNumber
                    placeholder="纬度"
                    style={{ width: '100%' }}
                    precision={6}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lng"
                  label="经度"
                  rules={[
                    { required: true, message: '请输入经度' },
                    { type: 'number', min: -180, max: 180, message: '经度范围：-180 到 180' }
                  ]}
                >
                  <InputNumber
                    placeholder="经度"
                    style={{ width: '100%' }}
                    precision={6}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item>
              <Button
                type="dashed"
                icon={<EnvironmentOutlined />}
                onClick={getCurrentLocation}
                style={{ width: '100%' }}
              >
                获取当前位置
              </Button>
            </Form.Item>

            <Divider>道路信息</Divider>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="road_id"
                  label="道路ID"
                >
                  <Input placeholder="请输入道路ID" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="road_name"
                  label="道路名称"
                >
                  <Input placeholder="请输入道路名称" />
                </Form.Item>
              </Col>
            </Row>

            <Divider>运维信息</Divider>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="operator_user_id"
                  label="运维人员ID"
                >
                  <Input placeholder="请输入运维人员ID" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="operator_phone"
                  label="联系电话"
                  rules={[
                    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码' }
                  ]}
                >
                  <Input placeholder="请输入联系电话" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item style={{ marginTop: 16 }}>
              <Space size="middle" style={{ width: '100%', justifyContent: 'center' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={submitting}
                  size="middle"
                  style={{ minWidth: 100, height: '40px' }}
                >
                  保存
                </Button>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={() => {
                    form.resetFields()
                    setSelectedController(null)
                  }}
                  size="middle"
                  style={{ height: '40px' }}
                >
                  重置
                </Button>
              </Space>
            </Form.Item>
          </Form>

          {selectedController && (
            <Card size="small" style={{ background: '#f9f9f9', marginTop: 8 }}>
              <Title level={5} style={{ fontSize: '14px', margin: '0 0 8px 0' }}>当前控制器信息</Title>
              <Row gutter={[8, 4]}>
                <Col span={24}>
                  <Text strong style={{ fontSize: '12px' }}>设备ID：</Text>
                  <Text style={{ fontSize: '12px' }}>{selectedController.id}</Text>
                </Col>
                <Col span={24}>
                  <Text strong style={{ fontSize: '12px' }}>设备名称：</Text>
                  <Text style={{ fontSize: '12px' }}>{selectedController.name}</Text>
                </Col>
                <Col span={12}>
                  <Text strong style={{ fontSize: '12px' }}>云端：</Text>
                  <Text style={{
                    fontSize: '12px',
                    color: selectedController.cloud_status === 'online' ? 'green' : 'red'
                  }}>
                    {selectedController.cloud_status}
                  </Text>
                </Col>
                <Col span={12}>
                  <Text strong style={{ fontSize: '12px' }}>本地：</Text>
                  <Text style={{
                    fontSize: '12px',
                    color: selectedController.local_status === 'online' ? 'green' : 'red'
                  }}>
                    {selectedController.local_status}
                  </Text>
                </Col>
                {selectedController.last_online_at && (
                  <Col span={24}>
                    <Text strong style={{ fontSize: '12px' }}>最后在线：</Text>
                    <Text style={{ fontSize: '12px' }}>{selectedController.last_online_at}</Text>
                  </Col>
                )}
              </Row>
            </Card>
          )}
        </Space>
      </Card>
    </div>
  )
}

export default MobileControllerBind
