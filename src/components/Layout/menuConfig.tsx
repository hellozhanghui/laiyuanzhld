import React from 'react'
import {
  DashboardOutlined,
  BulbOutlined,
  DatabaseOutlined,
  AlertOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  UserOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  SafetyOutlined,
  BarChartOutlined,
  TeamOutlined,
  FileTextOutlined,
  ApiOutlined,
  KeyOutlined,
  ApartmentOutlined,
  BookOutlined,
} from '@ant-design/icons'
import type { MenuProps } from 'antd'

// 菜单项类型
export interface MenuItem {
  key: string
  icon?: React.ReactNode
  label: string
  children?: MenuItem[]
  permission?: string
}

// 菜单配置
export const menuItems: MenuItem[] = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: '可视化智慧监控',
    permission: 'dashboard:view',
  },
  {
    key: '/lantern',
    icon: <BulbOutlined />,
    label: '迎宾灯笼管理',
    permission: 'lantern:view',
    children: [
      {
        key: '/lantern/control',
        label: '控制面板',
        permission: 'lantern:control',
      },
      {
        key: '/lantern/devices',
        label: '设备管理',
        permission: 'lantern:devices',
      },
      {
        key: '/lantern/groups',
        label: '分组管理',
        permission: 'lantern:group',
      },
      {
        key: '/lantern/schedule',
        label: '定时策略',
        permission: 'lantern:schedule',
      },
      {
        key: '/lantern/road-schedule',
        label: '道路分组定时',
        permission: 'lantern:road_schedule',
      },
    ],
  },
  {
    key: '/mqtt',
    icon: <ApiOutlined />,
    label: 'MQTT协议分析',
    permission: 'mqtt:analysis',
    children: [
      {
        key: '/mqtt/analysis',
        label: '数据分析',
        permission: 'mqtt:analysis',
      },
    ],
  },
  {
    key: '/assets',
    icon: <DatabaseOutlined />,
    label: '资产管理',
    permission: 'asset:view',
    children: [
      {
        key: '/assets/list',
        label: '资产清单',
        permission: 'asset:list',
      },
      {
        key: '/assets/archive',
        label: '资产档案',
        permission: 'asset:archive',
      },
      {
        key: '/assets/statistics',
        label: '统计分析',
        permission: 'asset:statistics',
      },
    ],
  },
  {
    key: '/alarms',
    icon: <AlertOutlined />,
    label: '告警管理',
    permission: 'alarm:view',
    children: [
      {
        key: '/alarms/leakage',
        icon: <ThunderboltOutlined />,
        label: '线路漏电报警',
        permission: 'alarm:leakage',
      },
      {
        key: '/alarms/tilt',
        icon: <SafetyOutlined />,
        label: '灯杆倾斜报警',
        permission: 'alarm:tilt',
      },
      {
        key: '/alarms/all',
        label: '全部告警',
        permission: 'alarm:all',
      },
    ],
  },
  {
    key: '/gis',
    icon: <EnvironmentOutlined />,
    label: 'GIS地图',
    permission: 'gis:view',
  },
  {
    key: '/distributed',
    icon: <ClockCircleOutlined />,
    label: '分布式系统',
    permission: 'distributed:view',
    children: [
      {
        key: '/distributed/time',
        label: '授时管理',
        permission: 'distributed:time',
      },
      {
        key: '/distributed/light',
        label: '照度管理',
        permission: 'distributed:light',
      },
    ],
  },
  {
    key: '/workorders',
    icon: <FileTextOutlined />,
    label: '任务分派',
    permission: 'workorder:view',
    children: [
      {
        key: '/workorders/list',
        label: '工单列表',
        permission: 'workorder:list',
      },
      {
        key: '/workorders/statistics',
        label: '统计分析',
        permission: 'workorder:statistics',
      },
    ],
  },
  {
    key: '/visualization',
    icon: <BarChartOutlined />,
    label: '数据可视化',
    permission: 'visualization:view',
  },
  {
    key: '/admin',
    icon: <SettingOutlined />,
    label: '后台管理',
    permission: 'users:view', // 改为 users:view 或保留 admin:view 如果后端有对应逻辑，通常用子菜单的权限之一
    children: [
      {
        key: '/admin/users', // Changed from path to key
        label: '用户管理', // Changed from name to label
        icon: <UserOutlined />,
        permission: 'users:view',
      },
      {
        key: '/admin/roles', // Changed from path to key
        label: '角色管理', // Changed from name to label
        icon: <TeamOutlined />,
        permission: 'roles:view',
      },
      {
        key: '/admin/permissions', // Changed from path to key
        label: '权限管理', // Changed from name to label
        icon: <KeyOutlined />,
        permission: 'permissions:view',
      },
      {
        key: '/admin/orgs', // Changed from path to key
        label: '组织架构', // Changed from name to label
        icon: <ApartmentOutlined />, // Added icon
        permission: 'orgs:view',
      },
      {
        key: '/admin/dict', // Changed from path to key
        label: '字典管理', // Changed from name to label
        icon: <BookOutlined />, // Added icon
        permission: 'dict:view',
      },
      {
        key: '/admin/logs', // Changed from path to key
        label: '操作日志', // Changed from name to label
        icon: <FileTextOutlined />,
        permission: 'logs:view',
      },
      {
        key: '/admin/third-party-data', // Changed from path to key
        label: '第三方数据', // Changed from name to label
        icon: <ApiOutlined />,
        permission: 'third_party:view',
      },
      {
        key: '/admin/database', // Changed from path to key
        label: '数据库管理', // Changed from name to label
        icon: <DatabaseOutlined />,
        permission: 'database:view',
      },
    ],
  },
]

// 根据权限过滤菜单
export const filterMenuByPermission = (items: MenuItem[]): MenuItem[] => {

  return items.filter(item => {
    // 临时禁用权限检查，显示所有菜单
    // if (item.permission && !hasPermission(item.permission)) {
    //   return false
    // }

    // 递归过滤子菜单
    if (item.children) {
      const filteredChildren = filterMenuByPermission(item.children)
      if (filteredChildren.length === 0) {
        return false
      }
      item.children = filteredChildren
    }

    return true
  })
}

// 获取过滤后的菜单
export const getFilteredMenuItems = (): MenuProps['items'] => {
  const filteredItems = filterMenuByPermission(menuItems)

  // 递归转换MenuItem为Ant Design Menu期望的格式
  const convertMenuItem = (item: MenuItem): NonNullable<MenuProps['items']>[0] => {
    const convertedItem: any = {
      key: item.key,
      icon: item.icon,
      label: item.label,
    }

    if (item.children && item.children.length > 0) {
      convertedItem.children = item.children.map(convertMenuItem)
    }

    return convertedItem
  }

  return filteredItems.map(convertMenuItem)
}
