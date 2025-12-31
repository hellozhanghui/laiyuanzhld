import React, { useState } from 'react'
import { Form, Input, Button, Card, message } from 'antd'
import { UserOutlined, LockOutlined, BulbOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth'
import { login } from '@/api/auth'
import './index.css'

interface LoginForm {
  username: string
  password: string
}

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { login: loginStore } = useAuthStore()

  const handleSubmit = async (values: LoginForm) => {
    try {
      setLoading(true)
      const response = await login(values)

      if (response.success) {
        const { token, user, permissions } = response.data
        // Fix: Map Permission[] to string[] for store
        const permissionCodes = Array.isArray(permissions)
          ? permissions.map((p: any) => typeof p === 'string' ? p : p.code)
          : [];
        loginStore(token, user, permissionCodes)
        message.success('登录成功')
        navigate('/dashboard')
      } else {
        message.error(response.message || '登录失败')
      }
    } catch (error: any) {
      console.error('Login Error:', error);
      const errMsg = error.message || 'Unknown Error';
      message.error('登录失败，请检查网络连接: ' + errMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-background">
        <div className="login-content">
          <Card className="login-card">
            <div className="login-header">
              <BulbOutlined className="login-logo" />
              <h1>涞源路灯平台</h1>
              <p>智慧城市照明管理系统</p>
            </div>

            <Form
              name="login"
              onFinish={handleSubmit}
              autoComplete="off"
              size="large"
            >
              <Form.Item
                name="username"
                rules={[
                  { required: true, message: '请输入用户名' },
                  { min: 3, message: '用户名至少3个字符' }
                ]}
              >
                <Input
                  prefix={<UserOutlined />}
                  placeholder="用户名"
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[
                  { required: true, message: '请输入密码' },
                  { min: 6, message: '密码至少6个字符' }
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="密码"
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                >
                  登录
                </Button>
              </Form.Item>
            </Form>

            <div className="login-footer">
              <p>© 2024 涞源路灯平台. All rights reserved.</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
