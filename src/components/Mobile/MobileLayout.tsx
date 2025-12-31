import React, { useState, useEffect } from 'react'
import { Layout, Menu, Button, Drawer, Avatar, Dropdown, Badge, Space, Divider } from 'antd'
import {
  MenuOutlined,
  HomeOutlined,
  DashboardOutlined,
  SettingOutlined,
  UserOutlined,
  BellOutlined,
  LogoutOutlined,
  MobileOutlined,
  LinkOutlined
} from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth'

const { Header, Content } = Layout

interface MobileLayoutProps {
  children: React.ReactNode
}

const MobileLayout: React.FC<MobileLayoutProps> = ({ children }) => {
  const [drawerVisible, setDrawerVisible] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()

  // 检测是否为移动设备
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)

    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // 移动端菜单项
  const mobileMenuItems = [
    {
      key: '/',
      icon: <HomeOutlined />,
      label: '首页',
    },
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '仪表板',
    },
    {
      key: '/gis',
      icon: <MobileOutlined />,
      label: '地图',
    },
    {
      key: '/mobile/controller-bind',
      icon: <LinkOutlined />,
      label: '设备绑定',
    },
    {
      key: '/workorders',
      icon: <DashboardOutlined />,
      label: '工单',
    },
    {
      key: '/alarms',
      icon: <BellOutlined />,
      label: '告警',
    },
    {
      key: '/devices',
      icon: <SettingOutlined />,
      label: '设备',
    },
    {
      key: '/assets',
      icon: <DashboardOutlined />,
      label: '资产',
    },
    {
      key: '/admin',
      icon: <UserOutlined />,
      label: '管理',
    }
  ]

  // 用户菜单
  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料',
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '设置',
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
      }
    }
  ]

  // 处理菜单点击
  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
    setDrawerVisible(false)
  }

  // 获取当前选中的菜单项
  const getSelectedKeys = () => {
    const pathname = location.pathname
    return [pathname]
  }

  if (!isMobile) {
    return <>{children}</>
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* 移动端头部 */}
      <Header
        style={{
          padding: '0 16px',
          background: '#fff',
          borderBottom: '1px solid #f0f0f0',
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1000,
          height: '56px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <Space>
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={() => setDrawerVisible(true)}
            style={{ fontSize: '18px' }}
          />
          <span style={{ fontSize: '16px', fontWeight: 'bold' }}>
            来源智慧路灯
          </span>
        </Space>

        <Space>
          <Badge count={5} size="small">
            <Button
              type="text"
              icon={<BellOutlined />}
              onClick={() => navigate('/alarms')}
            />
          </Badge>

          <Dropdown
            menu={{ items: userMenuItems }}
            placement="bottomRight"
            trigger={['click']}
          >
            <Avatar
              size="small"
              icon={<UserOutlined />}
              style={{ cursor: 'pointer' }}
            />
          </Dropdown>
        </Space>
      </Header>

      {/* 侧边抽屉 */}
      <Drawer
        title={
          <Space>
            <Avatar icon={<UserOutlined />} />
            <div>
              <div style={{ fontWeight: 'bold' }}>{user?.username || '用户'}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>{user?.roles?.[0]?.name || '角色'}</div>
            </div>
          </Space>
        }
        placement="left"
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        width={280}
        styles={{ body: { padding: 0 } }}
      >
        <Menu
          mode="inline"
          selectedKeys={getSelectedKeys()}
          items={mobileMenuItems}
          onClick={handleMenuClick}
          style={{ border: 'none' }}
        />

        <Divider />

        <div style={{ padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>
            系统状态
          </div>
          <div style={{ fontSize: '14px', color: '#52c41a' }}>
            ● 系统运行正常
          </div>
        </div>
      </Drawer>

      {/* 主内容区域 */}
      <Content
        style={{
          marginTop: '56px',
          padding: '16px',
          background: '#f5f5f5',
          minHeight: 'calc(100vh - 56px)'
        }}
      >
        <div style={{
          background: '#fff',
          borderRadius: '8px',
          padding: '16px',
          minHeight: 'calc(100vh - 88px)'
        }}>
          {children}
        </div>
      </Content>

      {/* 底部导航栏 */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: '#fff',
          borderTop: '1px solid #f0f0f0',
          padding: '8px 0',
          zIndex: 1000
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-around' }}>
          <Button
            type="text"
            icon={<HomeOutlined />}
            onClick={() => navigate('/')}
            style={{
              color: location.pathname === '/' ? '#1890ff' : '#666',
              fontSize: '12px'
            }}
          >
            首页
          </Button>
          <Button
            type="text"
            icon={<DashboardOutlined />}
            onClick={() => navigate('/dashboard')}
            style={{
              color: location.pathname === '/dashboard' ? '#1890ff' : '#666',
              fontSize: '12px'
            }}
          >
            仪表板
          </Button>
          <Button
            type="text"
            icon={<MobileOutlined />}
            onClick={() => navigate('/gis')}
            style={{
              color: location.pathname === '/gis' ? '#1890ff' : '#666',
              fontSize: '12px'
            }}
          >
            地图
          </Button>
          <Button
            type="text"
            icon={<BellOutlined />}
            onClick={() => navigate('/alarms')}
            style={{
              color: location.pathname === '/alarms' ? '#1890ff' : '#666',
              fontSize: '12px'
            }}
          >
            告警
          </Button>
          <Button
            type="text"
            icon={<LinkOutlined />}
            onClick={() => navigate('/mobile/controller-bind')}
            style={{
              color: location.pathname === '/mobile/controller-bind' ? '#1890ff' : '#666',
              fontSize: '12px'
            }}
          >
            绑定
          </Button>
          <Button
            type="text"
            icon={<SettingOutlined />}
            onClick={() => setDrawerVisible(true)}
            style={{
              color: '#666',
              fontSize: '12px'
            }}
          >
            更多
          </Button>
        </div>
      </div>
    </Layout>
  )
}

export default MobileLayout
