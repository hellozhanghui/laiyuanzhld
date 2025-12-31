# 涞源路灯平台 - 开发文档

## 项目概述

涞源路灯平台是一个基于 React 18 + TypeScript + Vite + Ant Design + TanStack Query + Axios 的智慧城市照明管理系统。该系统包含9个核心模块，涵盖了从设备监控到后台管理的完整功能。

## 核心模块说明

### 1. 可视化智慧监控（Dashboard）
**功能描述**: 系统总览页面，提供关键指标监控和实时数据展示。

**主要功能**:
- KPI 统计卡片：设备总数、在线设备、未处理告警、今日能耗
- 设备状态分布图：在线/离线/故障/维护设备数量统计
- 告警趋势图：按时间展示告警数量变化趋势
- 最新告警列表：实时显示最新告警信息，支持快速确认和派单

**技术实现**:
- 使用 ECharts 绘制图表
- TanStack Query 实现数据缓存和自动刷新
- 响应式设计，支持移动端访问

### 2. 迎宾灯笼管理
**功能描述**: 专门用于管理迎宾灯笼的远程控制功能。

**主要功能**:
- 控制面板：开/关、亮度调节、定时设置、节日模式
- 分组管理：按区域、道路、景观进行分组管理
- 定时策略：时间表设置、阴雨日/节假日方案

**技术实现**:
- 实时控制指令下发
- 批量操作支持
- 策略冲突检测

### 3. 资产管理
**功能描述**: 完整的资产生命周期管理。

**主要功能**:
- 资产清单：筛选、导入导出、字段自定义
- 资产档案：基本信息、位置、历史工单、保修记录
- 统计分析：分类占比、状态占比、库存状态、寿命预估

**技术实现**:
- 二维码生成和扫描
- 资产标签管理
- 生命周期跟踪

### 4. 告警管理
**功能描述**: 多类型告警的统一管理和处理。

**主要功能**:
- 线路漏电报警：阈值配置、实时监控、历史记录
- 灯杆倾斜报警：角度监测、一键派单、复位校准
- 全部告警：统一告警处理界面

**技术实现**:
- 实时告警推送
- 告警级别分类
- 工单联动

### 5. GIS地图
**功能描述**: 基于地理信息系统的设备可视化和管理。

**主要功能**:
- 设施建模：设备在地图上的精确位置
- 图层切换：设备/告警/工单/能耗热力图
- 电子围栏：区域监控和告警
- 测距工具：距离测量和计算

**技术实现**:
- 高德地图 SDK 集成
- 海量点聚合
- 热力图展示

### 6. 分布式系统
**功能描述**: 分布式授时和照度管理系统。

**主要功能**:
- 授时管理：统一授时、日出日落偏移
- 照度管理：照度阈值联动、天气/季节联动

**技术实现**:
- 多时源支持（日历/北斗/GPS）
- 异常保护机制

### 7. 任务分派
**功能描述**: 工单流程管理和任务分配。

**主要功能**:
- 工单列表：状态看板、流程可视化
- 统计分析：人员效率、处理时长、超时告警

**技术实现**:
- 工作流引擎
- SLA 监控
- 自动派单

### 8. 后台管理
**功能描述**: 系统配置和用户权限管理。

**主要功能**:
- 用户管理：用户增删改查、角色分配
- 角色权限：RBAC 权限模型
- 组织架构：部门层级管理
- 数据字典：系统配置数据
- 操作日志：审计追踪

**技术实现**:
- 细粒度权限控制
- 数据范围隔离
- 操作审计

## 技术架构

### 前端技术栈
- **React 18**: 使用最新的 React 特性，包括 Concurrent Features
- **TypeScript**: 严格模式，提供完整的类型安全
- **Vite 5**: 快速的构建工具，支持热更新
- **Ant Design 5**: 企业级 UI 组件库
- **TanStack Query**: 数据获取和缓存管理
- **Zustand**: 轻量级状态管理
- **React Router v6**: 路由管理
- **ECharts**: 图表可视化

### 项目结构
```
src/
├── api/                 # API 接口层
│   ├── types.ts        # 类型定义
│   ├── http.ts         # HTTP 客户端配置
│   ├── auth.ts         # 认证相关接口
│   └── dashboard.ts    # 仪表板接口
├── components/         # 公共组件
│   └── Layout/        # 布局组件
├── pages/             # 页面组件
│   ├── Dashboard/     # 仪表板
│   ├── Lantern/       # 迎宾灯笼
│   ├── Assets/        # 资产管理
│   ├── Alarms/        # 告警管理
│   ├── Gis/           # GIS 地图
│   ├── Distributed/   # 分布式系统
│   ├── WorkOrders/    # 任务分派
│   └── Admin/         # 后台管理
├── stores/            # 状态管理
│   ├── auth.ts        # 认证状态
│   └── app.ts         # 应用状态
├── utils/             # 工具函数
├── App.tsx            # 主应用组件
└── main.tsx           # 应用入口
```

### 数据流设计
1. **API 层**: 统一的 HTTP 客户端，支持请求/响应拦截
2. **状态管理**: Zustand 管理全局状态，TanStack Query 管理服务端状态
3. **组件层**: 函数式组件 + Hooks，支持代码分割
4. **路由层**: 基于权限的路由守卫

## 开发规范

### 代码规范
- 使用 TypeScript 严格模式
- 遵循 ESLint 规则
- 组件命名采用 PascalCase
- 文件命名采用 kebab-case
- 使用函数式组件和 Hooks

### 组件开发规范
```typescript
// 组件示例
import React from 'react'
import { Card, Typography } from 'antd'

interface ComponentProps {
  title: string
  data?: any[]
}

const ExampleComponent: React.FC<ComponentProps> = ({ title, data = [] }) => {
  return (
    <Card>
      <Typography.Title level={3}>{title}</Typography.Title>
      {/* 组件内容 */}
    </Card>
  )
}

export default ExampleComponent
```

### API 开发规范
```typescript
// API 接口示例
import http from './http'
import { ApiResponse, PageResponse, Device } from './types'

export const getDevices = (params: QueryParams): Promise<ApiResponse<PageResponse<Device>>> => {
  return http.get('/devices', { params })
}

export const createDevice = (data: Partial<Device>): Promise<ApiResponse<Device>> => {
  return http.post('/devices', data)
}
```

### 状态管理规范
```typescript
// Zustand store 示例
import { create } from 'zustand'

interface AppState {
  loading: boolean
  setLoading: (loading: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
  loading: false,
  setLoading: (loading) => set({ loading }),
}))
```

## 权限系统设计

### RBAC 模型
- **用户 (User)**: 系统使用者
- **角色 (Role)**: 权限集合
- **权限 (Permission)**: 最小权限单元
- **组织 (Organization)**: 数据范围控制

### 权限控制层级
1. **路由级权限**: 控制页面访问
2. **组件级权限**: 控制功能按钮显示
3. **数据级权限**: 控制数据访问范围

### 权限代码规范
```
模块:操作
例如：
- dashboard:view     # 仪表板查看权限
- alarm:ack          # 告警确认权限
- device:control     # 设备控制权限
- user:create        # 用户创建权限
```

## 性能优化

### 代码分割
- 路由级代码分割
- 组件懒加载
- 第三方库按需引入

### 数据优化
- TanStack Query 缓存策略
- 分页加载
- 虚拟滚动

### 渲染优化
- React.memo 组件缓存
- useMemo/useCallback 优化
- 避免不必要的重渲染

## 测试策略

### 单元测试
- 使用 Vitest 进行单元测试
- 测试工具函数和业务逻辑
- 测试组件渲染和交互

### 集成测试
- 使用 Playwright 进行端到端测试
- 测试用户流程
- 测试关键功能

### 测试覆盖率
- 目标覆盖率：80%+
- 重点测试核心业务逻辑
- 定期进行回归测试

## 部署和运维

### 构建配置
```bash
# 开发环境
npm run dev

# 生产构建
npm run build

# 代码检查
npm run lint

# 类型检查
npm run type-check
```

### 环境配置
```env
# 开发环境
VITE_API_BASE=http://localhost:8080/api
VITE_ENABLE_DEVTOOLS=true

# 生产环境
VITE_API_BASE=https://api.example.com
VITE_ENABLE_DEVTOOLS=false
```

### 部署流程
1. 代码提交到 Git 仓库
2. CI/CD 自动构建
3. 运行测试套件
4. 部署到测试环境
5. 人工验证
6. 部署到生产环境

## 常见问题

### 开发环境问题
1. **依赖安装失败**: 清除 node_modules 重新安装
2. **TypeScript 错误**: 检查类型定义和导入
3. **热更新不工作**: 检查文件路径和组件导出

### 生产环境问题
1. **API 请求失败**: 检查网络配置和 CORS 设置
2. **权限问题**: 检查用户权限配置
3. **性能问题**: 使用浏览器开发工具分析

## 后续开发计划

### 短期目标（1-2个月）
- [ ] 完善各模块的基础功能
- [ ] 集成高德地图 SDK
- [ ] 实现实时数据推送
- [ ] 添加单元测试

### 中期目标（3-6个月）
- [ ] 移动端适配
- [ ] 国际化支持
- [ ] 高级图表功能
- [ ] 性能优化

### 长期目标（6个月以上）
- [ ] 微前端架构
- [ ] 离线功能支持
- [ ] AI 智能分析
- [ ] 多租户支持

