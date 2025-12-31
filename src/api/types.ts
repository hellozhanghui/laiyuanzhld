// 基础类型定义
export interface BaseEntity {
  id: string
  createdAt: string
  updatedAt: string
}

// 用户相关类型
export interface User extends BaseEntity {
  username: string
  realName: string
  email: string
  phone: string
  avatar?: string
  status: 'active' | 'inactive'
  roles: Role[]
  orgId: string
  orgName: string
}

export interface Role extends BaseEntity {
  name: string
  code: string
  description: string
  permissions: Permission[]
}

export interface Permission {
  id: string
  name: string
  code: string
  type: 'menu' | 'button'
  parentId?: string
}

// 组织架构
export interface Organization extends BaseEntity {
  name: string
  code: string
  parentId?: string
  level: number
  path: string
  status: 'active' | 'inactive'
  children?: Organization[]
}

// 设备相关类型
export interface Device extends BaseEntity {
  name: string
  code: string
  type: DeviceType
  status: DeviceStatus
  online: boolean
  location?: GeoLocation
  // 兼容现有使用：直接使用 latitude/longitude/address
  latitude?: number
  longitude?: number
  address?: string
  orgId: string
  orgName: string
  properties: Record<string, any>
  lastHeartbeat?: string
}

export type DeviceType = 'lantern' | 'streetlight' | 'controller' | 'sensor'
export type DeviceStatus = 'normal' | 'fault' | 'maintenance' | 'offline'

export interface GeoLocation {
  latitude: number
  longitude: number
  address?: string
}

// 迎宾灯笼
export interface Lantern extends Device {
  brightness: number
  color: string
  mode: 'manual' | 'auto' | 'timer' | 'festival'
  schedule?: Schedule
  groupId?: string
}

export interface Schedule {
  id: string
  name: string
  enabled: boolean
  rules: ScheduleRule[]
}

export interface ScheduleRule {
  dayOfWeek: number[]
  startTime: string
  endTime: string
  brightness: number
  color: string
}

// 告警相关类型
export interface Alarm extends BaseEntity {
  title: string
  message: string
  level: AlarmLevel
  category: AlarmCategory
  deviceId: string
  deviceName: string
  location: GeoLocation
  acknowledged: boolean
  acknowledgedBy?: string
  acknowledgedAt?: string
  workOrderId?: string
  properties: Record<string, any>
}

export type AlarmLevel = 'critical' | 'warning' | 'info'
export type AlarmCategory = 'leakage' | 'tilt' | 'offline' | 'fault' | 'other'

// 线路漏电告警
export interface LeakageAlarm extends Alarm {
  loopId: string
  loopName: string
  currentValue: number
  threshold: number
  unit: string
}

// 灯杆倾斜告警
export interface TiltAlarm extends Alarm {
  poleId: string
  poleName: string
  angle: number
  threshold: number
  direction: 'north' | 'south' | 'east' | 'west'
}

// 工单相关类型
export interface WorkOrder extends BaseEntity {
  code?: string
  title: string
  description?: string
  status: WorkOrderStatus
  priority: WorkOrderPriority
  category: WorkOrderCategory
  assigneeId?: string
  assigneeName?: string
  reporterId: string
  reporterName: string
  location?: GeoLocation
  dueAt?: string
  estimatedHours?: number
  actualHours?: number
  completedAt?: string
  alarmIds?: string[]
  deviceIds?: string[]
  attachments?: Attachment[]
}

export type WorkOrderStatus = 'pending' | 'assigned' | 'in_progress' | 'completed' | 'closed'
export type WorkOrderPriority = 'low' | 'medium' | 'high' | 'urgent'
export type WorkOrderCategory = 'maintenance' | 'repair' | 'inspection' | 'emergency'

export interface Attachment {
  id: string
  name: string
  url: string
  size: number
  type: string
  uploadedAt: string
}

// 资产管理
export interface Asset extends BaseEntity {
  name: string
  code: string
  category: AssetCategory
  type: string
  model: string
  manufacturer: string
  status: AssetStatus
  location: GeoLocation
  orgId: string
  orgName: string
  purchaseDate: string
  warrantyExpiry?: string
  lifecycle: number // 预计寿命（月）
  currentAge: number // 当前使用时间（月）
  value: number
  qrCode: string
  properties: Record<string, any>
}

export type AssetCategory = 'lantern' | 'pole' | 'controller' | 'sensor' | 'cable' | 'other'
export type AssetStatus = 'in_use' | 'spare' | 'scrapped' | 'maintenance'

// 分布式系统配置
export interface DistributedConfig extends BaseEntity {
  name: string
  type: 'time' | 'light' | 'illuminance'
  enabled: boolean
  timeSource: 'calendar' | 'beidou' | 'gps'
  offsetMinutes: number
  threshold?: number
  properties: Record<string, any>
}

// 分页响应
export interface PageResponse<T> {
  list: T[]
  total: number
  page: number
  size: number
}

// 通用响应
export interface ApiResponse<T = any> {
  code: number
  message: string
  data: T
  success: boolean
}

// 查询参数
export interface QueryParams {
  page?: number
  size?: number
  keyword?: string
  status?: string
  startTime?: string
  endTime?: string
  orgId?: string
  [key: string]: any
}

// 地图相关
export interface MapPoint {
  id: string
  type: string
  location: GeoLocation
  properties: Record<string, any>
}

export interface MapLayer {
  id: string
  name: string
  type: 'point' | 'line' | 'polygon' | 'heatmap'
  visible: boolean
  opacity: number
  data: MapPoint[]
}

// 统计数据类型
export interface DashboardStats {
  totalDevices: number
  onlineDevices: number
  offlineDevices: number
  totalAlarms: number
  unhandledAlarms: number
  totalWorkOrders: number
  pendingWorkOrders: number
  energyConsumption: number
}

export interface ChartData {
  name: string
  value: number
  [key: string]: any
}

// 字典数据
export interface DictItem {
  id: string
  code: string
  name: string
  value: string
  sort: number
  status: 'active' | 'inactive'
}

export interface DictType {
  id: string
  code: string
  name: string
  description: string
  items: DictItem[]
}

// 通知相关类型
export interface NotificationItem extends BaseEntity {
  title: string
  content: string
  type: NotificationType
  isRead: boolean
  createTime: string
  deviceId?: string
  deviceName?: string
  userId: string
  userName: string
  category?: string
  priority?: NotificationPriority
  actionUrl?: string
  metadata?: Record<string, any>
}

export type NotificationType = 'success' | 'warning' | 'error' | 'info'
export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface NotificationQuery extends QueryParams {
  type?: NotificationType
  isRead?: boolean
  priority?: NotificationPriority
  category?: string
}

export interface NotificationStats {
  total: number
  unread: number
  today: number
  thisWeek: number
}
