import React from 'react'
import { Card, Avatar, Descriptions, Form, Input, Button, message, Divider } from 'antd'
import { UserOutlined } from '@ant-design/icons'
import { useAuthStore } from '@/stores/auth'
import { changePassword } from '@/api/auth'

const Profile: React.FC = () => {
  const { user } = useAuthStore()

  const [form] = Form.useForm()

  const onFinish = async (values: any) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('两次输入的新密码不一致')
      return
    }
    try {
      await changePassword({ oldPassword: values.oldPassword, newPassword: values.newPassword })
      message.success('密码修改成功，请使用新密码重新登录')
    } catch (e: any) {
      message.error(e?.message || '密码修改失败')
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <Card title="个人中心" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <Avatar size={80} src={user?.avatar} icon={<UserOutlined />} />
          <h2 style={{ marginTop: '16px' }}>{user?.realName}</h2>
        </div>

        <Descriptions title="账户信息" bordered column={1}>
          <Descriptions.Item label="用户名">{user?.username}</Descriptions.Item>
          <Descriptions.Item label="真实姓名">{user?.realName}</Descriptions.Item>
          <Descriptions.Item label="邮箱">{user?.email || '未设置'}</Descriptions.Item>
          <Descriptions.Item label="角色">{user?.realName || '普通用户'}</Descriptions.Item>
          <Descriptions.Item label="所属组织">{user?.orgName || '未设置'}</Descriptions.Item>
        </Descriptions>

        <Divider />
        <h3 style={{ marginBottom: 16 }}>修改密码</h3>
        <Form
          form={form}
          layout="vertical"
          style={{ maxWidth: 480 }}
          onFinish={onFinish}
        >
          <Form.Item
            label="旧密码"
            name="oldPassword"
            rules={[{ required: true, message: '请输入旧密码' }]}
          >
            <Input.Password placeholder="请输入旧密码" autoComplete="current-password" />
          </Form.Item>
          <Form.Item
            label="新密码"
            name="newPassword"
            rules={[{ required: true, message: '请输入新密码' }, { min: 6, message: '新密码长度不能少于6位' }]}
          >
            <Input.Password placeholder="请输入新密码（至少6位）" autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            label="确认新密码"
            name="confirmPassword"
            dependencies={["newPassword"]}
            rules={[{ required: true, message: '请再次输入新密码' }]}
          >
            <Input.Password placeholder="请再次输入新密码" autoComplete="new-password" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">提交修改</Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}

export default Profile
