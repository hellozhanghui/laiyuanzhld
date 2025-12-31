import React from 'react'
import { Result, Button, Space } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth'

const Forbidden: React.FC = () => {
  const navigate = useNavigate()
  const { logout } = useAuthStore()

  const handleBackToHome = () => {
    navigate('/dashboard')
  }

  const handleBackToLogin = () => {
    logout()
    navigate('/login')
  }

  return (
    <Result
      status="403"
      title="403"
      subTitle="抱歉，您没有权限访问该页面。"
      extra={
        <Space>
          <Button type="primary" onClick={handleBackToHome}>
            返回首页
          </Button>
          <Button onClick={handleBackToLogin}>
            重新登录
          </Button>
        </Space>
      }
    />
  )
}

export default Forbidden
