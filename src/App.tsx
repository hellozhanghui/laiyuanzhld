import React, { Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Spin } from 'antd'
import { useAuthStore } from '@/stores/auth'
import { useWebSocket } from '@/hooks/useWebSocket'
import PermissionGuard from '@/components/Permission/PermissionGuard'
import AppLayout from '@/components/Layout/AppLayout'
import MobileLayout from '@/components/Mobile/MobileLayout'

// 懒加载页面组件
const LoginPage = React.lazy(() => import('@/pages/Login'))
const Dashboard = React.lazy(() => import('@/pages/Dashboard'))
const LanternControl = React.lazy(() => import('@/pages/Lantern/Control'))
const LanternGroups = React.lazy(() => import('@/pages/Lantern/Groups'))
const LanternSchedule = React.lazy(() => import('@/pages/Lantern/Schedule'))
const RoadSchedule = React.lazy(() => import('@/pages/Lantern/RoadSchedule'))
const LanternDevices = React.lazy(() => import('@/pages/Lantern/Devices'))
const MobileControllerBind = React.lazy(() => import('@/pages/Mobile/ControllerBind'))
const MQTTAnalysis = React.lazy(() => import('@/pages/MQTT/Analysis'))
const AssetList = React.lazy(() => import('@/pages/Assets/List'))
const AssetArchive = React.lazy(() => import('@/pages/Assets/Archive'))
const AssetStatistics = React.lazy(() => import('@/pages/Assets/Statistics'))
const LeakageAlarms = React.lazy(() => import('@/pages/Alarms/Leakage'))
const TiltAlarms = React.lazy(() => import('@/pages/Alarms/Tilt'))
const AllAlarms = React.lazy(() => import('@/pages/Alarms/All'))
const GisMap = React.lazy(() => import('@/pages/Gis'))
const DistributedTime = React.lazy(() => import('@/pages/Distributed/Time'))
const DistributedLight = React.lazy(() => import('@/pages/Distributed/Light'))
const WorkOrderList = React.lazy(() => import('@/pages/WorkOrder/List'))
const WorkOrderDetail = React.lazy(() => import('@/pages/WorkOrder/Detail'))
const WorkOrderStatistics = React.lazy(() => import('@/pages/WorkOrder/Statistics'))
const Visualization = React.lazy(() => import('@/pages/Visualization'))
const UserManagement = React.lazy(() => import('@/pages/Admin/Users'))
const RoleManagement = React.lazy(() => import('@/pages/Admin/Roles'))
const PermissionManagement = React.lazy(() => import('@/pages/Admin/Permissions'))
const OrgManagement = React.lazy(() => import('@/pages/Admin/Orgs'))
const DictManagement = React.lazy(() => import('@/pages/Admin/Dict'))
const LogManagement = React.lazy(() => import('@/pages/Admin/Logs'))
const ThirdPartyData = React.lazy(() => import('@/pages/Admin/ThirdPartyData'))
const DatabaseManagement = React.lazy(() => import('@/pages/Admin/Database'))
const Profile = React.lazy(() => import('@/pages/Profile'))
const Settings = React.lazy(() => import('@/pages/Settings'))
const Notifications = React.lazy(() => import('@/pages/Notifications'))
const NotFound = React.lazy(() => import('@/pages/NotFound'))
const Forbidden = React.lazy(() => import('@/pages/Forbidden'))

// 加载中组件
const PageLoading = () => (
  <div style={{
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '200px'
  }}>
    <Spin size="large">
      <div style={{ textAlign: 'center', marginTop: '16px', color: '#666' }}>
        页面加载中...
      </div>
    </Spin>
  </div>
)

// 路由守卫组件
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuthStore()

  if (!token) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

// 权限路由组件
const PermissionRoute: React.FC<{
  children: React.ReactNode
  permission?: string | string[]
}> = ({ children, permission }) => {
  if (!permission) {
    return <>{children}</>
  }

  return (
    <PermissionGuard
      permission={permission}
      fallback={<Navigate to="/403" replace />}
    >
      {children}
    </PermissionGuard>
  )
}

const App: React.FC = () => {
  const { token } = useAuthStore()

  // 延迟初始化WebSocket连接，避免阻塞页面加载
  const wsBaseUrl = `${window.location.origin.replace(/^http/, 'ws')}/ws`
  useWebSocket(token ? {
    url: wsBaseUrl,
    reconnectInterval: 10000, // 增加重连间隔
    maxReconnectAttempts: 3, // 减少重连次数
  } : {})

  return (
    <Routes>
      {/* 登录页 */}
      <Route
        path="/login"
        element={token ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />

      {/* 无权限页 */}
      <Route path="/403" element={<Forbidden />} />

      {/* 主应用布局 */}
      <Route path="/" element={
        <ProtectedRoute>
          <MobileLayout>
            <AppLayout />
          </MobileLayout>
        </ProtectedRoute>
      }>
        {/* 默认重定向 */}
        <Route index element={<Navigate to="/dashboard" replace />} />

        {/* 可视化智慧监控 */}
        <Route path="dashboard" element={
          <PermissionRoute permission="dashboard:view">
            <Suspense fallback={<PageLoading />}>
              <Dashboard />
            </Suspense>
          </PermissionRoute>
        } />

        {/* 迎宾灯笼管理 */}
        <Route path="lantern">
          <Route path="control" element={
            <PermissionRoute permission="lantern:control">
              <Suspense fallback={<PageLoading />}>
                <LanternControl />
              </Suspense>
            </PermissionRoute>
          } />
          <Route path="devices" element={
            <PermissionRoute permission="lantern:devices">
              <Suspense fallback={<PageLoading />}>
                <LanternDevices />
              </Suspense>
            </PermissionRoute>
          } />
          <Route path="groups" element={
            <PermissionRoute permission="lantern:group">
              <Suspense fallback={<PageLoading />}>
                <LanternGroups />
              </Suspense>
            </PermissionRoute>
          } />
          <Route path="schedule" element={
            <PermissionRoute permission="lantern:schedule">
              <Suspense fallback={<PageLoading />}>
                <LanternSchedule />
              </Suspense>
            </PermissionRoute>
          } />
          <Route path="road-schedule" element={
            <PermissionRoute permission="lantern:road_schedule">
              <Suspense fallback={<PageLoading />}>
                <RoadSchedule />
              </Suspense>
            </PermissionRoute>
          } />
        </Route>

        {/* MQTT协议分析 */}
        <Route path="mqtt">
          <Route path="analysis" element={
            <PermissionRoute permission="mqtt:analysis">
              <MQTTAnalysis />
            </PermissionRoute>
          } />
        </Route>

        {/* 资产管理 */}
        <Route path="assets">
          <Route path="list" element={
            <PermissionRoute permission="asset:list">
              <AssetList />
            </PermissionRoute>
          } />
          <Route path="archive" element={
            <PermissionRoute permission="asset:archive">
              <AssetArchive />
            </PermissionRoute>
          } />
          <Route path="statistics" element={
            <PermissionRoute permission="asset:statistics">
              <AssetStatistics />
            </PermissionRoute>
          } />
        </Route>

        {/* 告警管理 */}
        <Route path="alarms">
          <Route path="leakage" element={
            <PermissionRoute permission="alarm:leakage">
              <LeakageAlarms />
            </PermissionRoute>
          } />
          <Route path="tilt" element={
            <PermissionRoute permission="alarm:tilt">
              <TiltAlarms />
            </PermissionRoute>
          } />
          <Route path="all" element={
            <PermissionRoute permission="alarm:all">
              <AllAlarms />
            </PermissionRoute>
          } />
        </Route>

        {/* GIS地图 */}
        <Route path="gis" element={
          <PermissionRoute permission="gis:view">
            <GisMap />
          </PermissionRoute>
        } />

        {/* 分布式系统 */}
        <Route path="distributed">
          <Route path="time" element={
            <PermissionRoute permission="distributed:time">
              <DistributedTime />
            </PermissionRoute>
          } />
          <Route path="light" element={
            <PermissionRoute permission="distributed:light">
              <DistributedLight />
            </PermissionRoute>
          } />
        </Route>

        {/* 任务分派 */}
        <Route path="workorders">
          <Route path="list" element={
            <PermissionRoute permission="workorder:list">
              <WorkOrderList />
            </PermissionRoute>
          } />
          <Route path="detail/:id" element={
            <PermissionRoute permission="workorder:detail">
              <WorkOrderDetail />
            </PermissionRoute>
          } />
          <Route path="statistics" element={
            <PermissionRoute permission="workorder:statistics">
              <WorkOrderStatistics />
            </PermissionRoute>
          } />
        </Route>

        {/* 数据可视化 */}
        <Route path="visualization" element={
          <PermissionRoute permission="visualization:view">
            <Visualization />
          </PermissionRoute>
        } />

        {/* 后台管理 */}
        <Route path="admin">
          <Route path="users" element={
            <PermissionRoute permission="users:view">
              <UserManagement />
            </PermissionRoute>
          } />
          <Route path="roles" element={
            <PermissionRoute permission="roles:view">
              <RoleManagement />
            </PermissionRoute>
          } />
          <Route path="permissions" element={
            <PermissionRoute permission="permissions:view">
              <PermissionManagement />
            </PermissionRoute>
          } />
          <Route path="orgs" element={
            <PermissionRoute permission="orgs:view">
              <OrgManagement />
            </PermissionRoute>
          } />
          <Route path="dict" element={
            <PermissionRoute permission="dict:view">
              <DictManagement />
            </PermissionRoute>
          } />
          <Route path="logs" element={
            <PermissionRoute permission="logs:view">
              <LogManagement />
            </PermissionRoute>
          } />
          <Route path="third-party-data" element={
            <PermissionRoute permission="third_party:view">
              <ThirdPartyData />
            </PermissionRoute>
          } />
          <Route path="database" element={
            <PermissionRoute permission="database:view">
              <Suspense fallback={<PageLoading />}>
                <DatabaseManagement />
              </Suspense>
            </PermissionRoute>
          } />
        </Route>

        {/* 个人中心 */}
        <Route path="profile" element={
          <PermissionRoute>
            <Profile />
          </PermissionRoute>
        } />

        {/* 系统设置 */}
        <Route path="settings" element={
          <PermissionRoute>
            <Settings />
          </PermissionRoute>
        } />

        {/* 通知中心 */}
        <Route path="notifications" element={
          <PermissionRoute>
            <Notifications />
          </PermissionRoute>
        } />

        {/* 移动端控制器绑定 */}
        <Route path="mobile/controller-bind" element={
          <PermissionRoute permission="lantern:control">
            <Suspense fallback={<PageLoading />}>
              <MobileControllerBind />
            </Suspense>
          </PermissionRoute>
        } />
      </Route>

      {/* 404页面 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
