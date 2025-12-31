import React, { useState, useEffect } from 'react'
import {
  Card,
  Table,
  Button,
  Input,
  Switch,
  Slider,
  ColorPicker,
  Space,
  message,
  Tag,
  Statistic,
  Row,
  Col,
  Modal,
  Form,
  Divider
} from 'antd'
import {
  BulbOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  EnvironmentOutlined,
  SearchOutlined,
  ThunderboltOutlined,
  PoweroffOutlined
} from '@ant-design/icons'
import LanternAPI from '@/api/lantern'

interface StreetController {
  streetName: string
  controllers: Array<{
    id: string
    name: string
    status: string
    location: string
  }>
  total: number
  online: number
}

interface ControlParams {
  action: 'on' | 'off'
  brightness: number
  color: string
}

const StreetGroupControl: React.FC = () => {
  const [streets, setStreets] = useState<StreetController[]>([])
  const [loading, setLoading] = useState(false)
  const [controlLoading, setControlLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStreet, setSelectedStreet] = useState<string>('')
  const [controlParams, setControlParams] = useState<ControlParams>({
    action: 'on',
    brightness: 80,
    color: '#FFD700'
  })
  const [authModalVisible, setAuthModalVisible] = useState(false)
  const [authForm] = Form.useForm()

  useEffect(() => {
    fetchStreetControllers()
  }, [])

  const fetchStreetControllers = async () => {
    try {
      setLoading(true)
      const res: any = await LanternAPI.getStreetControllers()
      if (res.success) {
        setStreets(res.data.streets || [])
      }
    } catch (error) {
      message.error('加载街道控制器失败')
      console.error('加载街道控制器失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStreetControl = async (streetName: string) => {
    try {
      setControlLoading(true)
      const res: any = await LanternAPI.controlByStreet({
        streetName,
        action: controlParams.action,
        brightness: controlParams.brightness,
        color: controlParams.color,
        operator: 'admin'
      })

      if (res.success) {
        message.success(res.message)
        // 刷新街道数据以获取最新状态
        fetchStreetControllers()
      } else {
        message.error(res.message)
      }
    } catch (error) {
      message.error('街道控制失败')
      console.error('街道控制失败:', error)
    } finally {
      setControlLoading(false)
    }
  }

  const handleStreetClose = async (streetName: string) => {
    try {
      setControlLoading(true)
      const res: any = await LanternAPI.controlByStreet({
        streetName,
        action: 'off',
        brightness: 0,
        color: '#000000',
        operator: 'admin'
      })

      if (res.success) {
        message.success(`${streetName} 控制器已关闭`)
        fetchStreetControllers()
      } else {
        message.error(res.message)
      }
    } catch (error) {
      message.error('街道关闭失败')
      console.error('街道关闭失败:', error)
    } finally {
      setControlLoading(false)
    }
  }

  const handleAllClose = async () => {
    setAuthModalVisible(true)
  }

  const handleAuthSubmit = async () => {
    try {
      const values = await authForm.validateFields()
      setControlLoading(true)
      setAuthModalVisible(false)

      // 这里应该调用认证接口验证超级用户权限
      // 暂时简化处理，假设用户名是 admin
      if (values.username === 'admin' && values.password === 'bdlt@2025') {
        const promises = streets.map(street =>
          LanternAPI.controlByStreet({
            streetName: street.streetName,
            action: 'off',
            brightness: 0,
            color: '#000000',
            operator: values.username
          })
        )

        await Promise.all(promises)
        message.success('所有街道控制器已关闭')
        fetchStreetControllers()
      } else {
        message.error('用户名或密码错误，只有超级用户才能执行此操作')
      }
      authForm.resetFields()
    } catch (error) {
      if (error.errorFields) {
        // 表单验证错误
        return
      }
      message.error('认证失败')
      console.error('认证失败:', error)
    } finally {
      setControlLoading(false)
    }
  }

  const filteredStreets = streets.filter(street =>
    street.streetName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const columns = [
    {
      title: '街道名称',
      dataIndex: 'streetName',
      key: 'streetName',
      render: (text: string) => <strong>{text}</strong>
    },
    {
      title: '控制器数量',
      key: 'controllerStats',
      render: (_: any, record: StreetController) => (
        <Space>
          <BulbOutlined />
          <span>{record.online}/{record.total}</span>
          <Tag color={record.online === record.total ? 'green' : 'orange'}>
            {record.online === record.total ? '全部在线' : '部分离线'}
          </Tag>
        </Space>
      )
    },
    {
      title: '在线率',
      key: 'onlineRate',
      render: (_: any, record: StreetController) => {
        const rate = record.total > 0 ? Math.round((record.online / record.total) * 100) : 0
        return `${rate}%`
      }
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: StreetController) => (
        <Space>
          <Button
            type="primary"
            size="small"
            icon={controlParams.action === 'on' ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
            onClick={() => handleStreetControl(record.streetName)}
            loading={controlLoading}
            disabled={record.total === 0}
          >
            {controlParams.action === 'on' ? '开启' : '关闭'}
          </Button>
          <Button
            type="default"
            danger
            size="small"
            icon={<PoweroffOutlined />}
            onClick={() => handleStreetClose(record.streetName)}
            loading={controlLoading}
            disabled={record.total === 0}
          >
            关闭
          </Button>
          <Button
            size="small"
            icon={<EnvironmentOutlined />}
            onClick={() => setSelectedStreet(record.streetName)}
          >
            查看详情
          </Button>
        </Space>
      )
    }
  ]

  const totalControllers = streets.reduce((sum, street) => sum + street.total, 0)
  const totalOnline = streets.reduce((sum, street) => sum + street.online, 0)
  const overallOnlineRate = totalControllers > 0 ? Math.round((totalOnline / totalControllers) * 100) : 0

  const selectedStreetData = streets.find(s => s.streetName === selectedStreet)

  return (
    <div style={{ padding: '24px' }}>
      {/* 统计信息 */}
      <Row gutter={16} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="街道总数"
              value={streets.length}
              prefix={<EnvironmentOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总控制器数"
              value={totalControllers}
              prefix={<BulbOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="在线控制器"
              value={totalOnline}
              valueStyle={{ color: '#3f8600' }}
              prefix={<ThunderboltOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="整体在线率"
              value={overallOnlineRate}
              suffix="%"
              valueStyle={{ color: overallOnlineRate >= 90 ? '#3f8600' : overallOnlineRate >= 70 ? '#fa8c16' : '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 全部操作按钮 */}
      <Row style={{ marginBottom: '16px' }}>
        <Col span={24}>
          <Card size="small">
            <Space>
              <Button
                type="primary"
                danger
                icon={<PoweroffOutlined />}
                onClick={handleAllClose}
                loading={controlLoading}
                disabled={streets.length === 0 || totalControllers === 0}
              >
                全部关闭
              </Button>
              <span style={{ color: '#666' }}>
                一键关闭所有街道的灯笼控制器
              </span>
            </Space>
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        {/* 控制面板 */}
        <Col span={6}>
          <Card title="控制参数" size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <label>开关状态：</label>
                <Switch
                  checked={controlParams.action === 'on'}
                  onChange={(checked) => setControlParams(prev => ({
                    ...prev,
                    action: checked ? 'on' : 'off'
                  }))}
                  checkedChildren="开启"
                  unCheckedChildren="关闭"
                />
              </div>

              <div>
                <label>亮度：{controlParams.brightness}%</label>
                <Slider
                  value={controlParams.brightness}
                  onChange={(value) => setControlParams(prev => ({ ...prev, brightness: value }))}
                  min={0}
                  max={100}
                  marks={{ 0: '0%', 50: '50%', 100: '100%' }}
                />
              </div>

              <div>
                <label>颜色：</label>
                <ColorPicker
                  value={controlParams.color}
                  onChange={(color) => setControlParams(prev => ({ ...prev, color: color.toHexString() }))}
                  showText
                />
              </div>
            </Space>
          </Card>

          {/* 搜索框 */}
          <Card title="搜索街道" size="small" style={{ marginTop: '16px' }}>
            <Input
              placeholder="输入街道名称"
              prefix={<SearchOutlined />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </Card>
        </Col>

        {/* 街道列表 */}
        <Col span={18}>
          <Card title="街道分组控制">
            <Table
              columns={columns}
              dataSource={filteredStreets}
              rowKey="streetName"
              loading={loading}
              pagination={{
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total) => `共 ${total} 条街道记录`
              }}
            />
          </Card>
        </Col>
      </Row>

      {/* 街道详情弹窗 */}
      <Modal
        title={`${selectedStreet} - 控制器详情`}
        open={!!selectedStreet}
        onCancel={() => setSelectedStreet('')}
        footer={[
          <Button key="close" onClick={() => setSelectedStreet('')}>
            关闭
          </Button>,
          <Button
            key="control"
            type="primary"
            icon={controlParams.action === 'on' ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
            onClick={() => {
              handleStreetControl(selectedStreet)
              setSelectedStreet('')
            }}
            loading={controlLoading}
          >
            {controlParams.action === 'on' ? '全部开启' : '全部关闭'}
          </Button>
        ]}
        width={800}
      >
        {selectedStreetData && (
          <div>
            <Row gutter={16} style={{ marginBottom: '16px' }}>
              <Col span={8}>
                <Statistic title="控制器总数" value={selectedStreetData.total} />
              </Col>
              <Col span={8}>
                <Statistic title="在线数量" value={selectedStreetData.online} valueStyle={{ color: '#3f8600' }} />
              </Col>
              <Col span={8}>
                <Statistic
                  title="在线率"
                  value={selectedStreetData.total > 0 ? Math.round((selectedStreetData.online / selectedStreetData.total) * 100) : 0}
                  suffix="%"
                />
              </Col>
            </Row>

            <Divider />

            <Table
              dataSource={selectedStreetData.controllers}
              rowKey="id"
              size="small"
              pagination={false}
              columns={[
                {
                  title: '控制器ID',
                  dataIndex: 'id',
                  key: 'id'
                },
                {
                  title: '控制器名称',
                  dataIndex: 'name',
                  key: 'name'
                },
                {
                  title: '状态',
                  dataIndex: 'status',
                  key: 'status',
                  render: (status: string) => (
                    <Tag color={status === 'online' ? 'green' : 'red'}>
                      {status === 'online' ? '在线' : '离线'}
                    </Tag>
                  )
                },
                {
                  title: '位置',
                  dataIndex: 'location',
                  key: 'location'
                }
              ]}
            />
          </div>
        )}
      </Modal>

      {/* 超级用户认证弹窗 */}
      <Modal
        title="超级用户认证"
        open={authModalVisible}
        onOk={handleAuthSubmit}
        onCancel={() => {
          setAuthModalVisible(false)
          authForm.resetFields()
        }}
        okText="确认"
        cancelText="取消"
        width={400}
      >
        <Form
          form={authForm}
          layout="vertical"
        >
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="请输入超级用户名" />
          </Form.Item>

          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder="请输入超级用户密码" />
          </Form.Item>

          <div style={{
            padding: '12px',
            backgroundColor: '#fff7e6',
            borderRadius: '6px',
            border: '1px solid #ffd591',
            color: '#d46b08'
          }}>
            <strong>提示：</strong>只有超级用户才能执行全部关闭操作。
          </div>
        </Form>
      </Modal>
    </div>
  )
}

export default StreetGroupControl