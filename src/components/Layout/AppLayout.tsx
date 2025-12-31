import React, { useState, useEffect } from 'react'
import { Layout, Menu, Button, Avatar, Dropdown, Space, Badge } from 'antd'
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  BulbOutlined,
  UserOutlined,
  SettingOutlined,
  LogoutOutlined,
  BellOutlined,
} from '@ant-design/icons'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { getUnreadCount } from '@/api/notifications'
import { getFilteredMenuItems } from './menuConfig'
import './AppLayout.css'

const { Header, Sider, Content } = Layout

const AppLayout: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { sidebarCollapsed, toggleSidebar } = useAppStore()

  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [openKeys, setOpenKeys] = useState<string[]>([])
  const [unreadCount, setUnreadCount] = useState<number>(0)

  // 获取未读通知数量
  const fetchUnreadCount = async () => {
    try {
      const response = await getUnreadCount()
      if (response.success) {
        setUnreadCount(response.data)
      }
    } catch (error) {
      console.error('获取未读通知数量失败:', error)
    }
  }

  // 根据当前路径设置选中的菜单项
  useEffect(() => {
    const pathname = location.pathname
    const keys = pathname.split('/').filter(Boolean)
    setSelectedKeys([pathname])

    // 设置展开的子菜单
    if (keys.length > 1) {
      setOpenKeys([`/${keys[0]}`])
    }
  }, [location.pathname])

  // 组件加载时获取未读通知数量 - 优化频率
  useEffect(() => {
    if (user) {
      fetchUnreadCount()
      // 每2分钟刷新一次未读数量，减少请求频率
      const interval = setInterval(fetchUnreadCount, 120000)
      return () => clearInterval(interval)
    }
  }, [user])

  // 处理菜单点击
  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  // 处理菜单展开/收起
  const handleOpenChange = (keys: string[]) => {
    setOpenKeys(keys)
  }

  // 用户下拉菜单
  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
      onClick: () => navigate('/profile'),
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '系统设置',
      onClick: () => navigate('/settings'),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        logout()
        navigate('/login')
      },
    },
  ]

  return (
    <Layout className="app-layout">
      <Sider
        trigger={null}
        collapsible
        collapsed={sidebarCollapsed}
        className="app-sider"
      >
        <div className="logo">
          <BulbOutlined />
          {!sidebarCollapsed && <span>涞源路灯平台</span>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={selectedKeys}
          openKeys={openKeys}
          onOpenChange={handleOpenChange}
          onClick={handleMenuClick}
          items={getFilteredMenuItems()}
        />
      </Sider>

      <Layout>
        <Header className="app-header">
          <div className="header-left">
            <Button
              type="text"
              icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={toggleSidebar}
              className="trigger-btn"
            />
          </div>

          <div className="header-right">
            <Space size="large">
              {/* 通知 */}
              <Badge count={unreadCount} size="small">
                <Button
                  type="text"
                  icon={<BellOutlined />}
                  className="header-btn"
                  onClick={() => {
                    navigate('/notifications')
                    // 点击后刷新未读数量
                    setTimeout(fetchUnreadCount, 1000)
                  }}
                />
              </Badge>

              {/* 用户信息 */}
              <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                <Space className="user-info">
                  <Avatar size="small" src={user?.avatar}>
                    {user?.realName?.charAt(0)}
                  </Avatar>
                  {!sidebarCollapsed && (
                    <span className="username">{user?.realName}</span>
                  )}
                </Space>
              </Dropdown>
            </Space>
          </div>
        </Header>

        <Content className="app-content">
          <div className="content-wrapper">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default AppLayout
