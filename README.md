# 涞源路灯平台

基于 React 18 + TypeScript + Vite + Ant Design + TanStack Query + Axios 的智慧城市照明管理系统。

## 技术栈

- **构建工具**: Vite 5
- **前端框架**: React 18
- **开发语言**: TypeScript
- **UI组件库**: Ant Design 5
- **状态管理**: Zustand
- **数据请求**: TanStack Query + Axios
- **路由管理**: React Router v6
- **图表库**: ECharts
- **地图**: 高德地图 SDK

## 功能模块

### 1. 可视化智慧监控（Dashboard）
- KPI 统计卡片
- 设备状态分布图
- 告警趋势图
- 最新告警列表

### 2. 迎宾灯笼管理
- 控制面板（开/关、亮度、定时）
- 分组管理
- 定时策略

### 3. 资产管理
- 资产清单
- 资产档案
- 统计分析

### 4. 告警管理
- 线路漏电报警
- 灯杆倾斜报警
- 全部告警

### 5. GIS地图
- 设施建模
- 点位标识
- 图层切换
- 电子围栏

### 6. 分布式系统
- 授时管理
- 照度管理

### 7. 任务分派
- 工单列表
- 统计分析

### 8. 后台管理
- 用户管理
- 角色权限
- 组织架构
- 数据字典
- 操作日志
- 第三方数据集成
- 数据库管理工具

## 项目结构

```
src/
├── api/                 # API接口
│   ├── types.ts        # 类型定义
│   ├── http.ts         # HTTP客户端
│   ├── auth.ts         # 认证接口
│   └── dashboard.ts    # 仪表板接口
├── components/         # 公共组件
│   └── Layout/        # 布局组件
├── pages/             # 页面组件
│   ├── Dashboard/     # 仪表板
│   ├── Lantern/       # 迎宾灯笼
│   ├── Assets/        # 资产管理
│   ├── Alarms/        # 告警管理
│   ├── Gis/           # GIS地图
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

## 开发环境

### 环境要求
- Node.js >= 16
- npm >= 8

### 团队开发环境设置
```bash
# 新团队成员快速设置
git clone <repository-url>
cd laiyuanzhld
./scripts/team-setup.sh
```

## 🚀 快速启动

### 一键启动（推荐）
```bash
# 一键启动所有服务
./start.sh

# 或者使用交互式启动脚本
./scripts/quick-start.sh
```

### 手动启动
```bash
# 安装依赖
npm install

# 启动前端和后端服务
npm run dev:full

# 或者分别启动
npm run dev      # 启动前端
npm run server   # 启动后端
```

### 服务管理
```bash
# 检查服务状态
./status.sh

# 停止所有服务
./stop.sh

# 运行测试
node scripts/test-automation.js
```

### 安装依赖
```bash
npm install
```

### 启动开发服务器
```bash
npm run dev
```

### 构建生产版本
```bash
npm run build
```

### 代码检查
```bash
npm run lint
```

### 类型检查
```bash
npm run type-check
```

## 环境变量配置

创建 `.env` 文件并配置以下变量：

```env
# API基础URL
VITE_API_BASE=/api

# 应用标题
VITE_APP_TITLE=涞源路灯平台

# 是否启用开发工具
VITE_ENABLE_DEVTOOLS=true

# 高德地图API密钥
VITE_AMAP_KEY=your_amap_key_here
```

## 权限系统

项目采用基于角色的访问控制（RBAC）系统：

- **角色（Role）**: 定义用户角色，如管理员、操作员等
- **权限（Permission）**: 细粒度的功能权限，如 `dashboard:view`、`alarm:ack` 等
- **数据范围**: 控制用户可访问的数据范围

## 开发规范

### 代码规范
- 使用 TypeScript 严格模式
- 遵循 ESLint 规则
- 使用 Prettier 格式化代码

### 组件开发
- 使用函数式组件
- 使用 React Hooks
- 组件命名采用 PascalCase
- 文件命名采用 kebab-case

### API 开发
- 使用 TanStack Query 进行数据管理
- 统一错误处理
- 支持乐观更新

## 部署

### 构建
```bash
npm run build
```

### 部署到 Nginx
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /path/to/dist;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://backend-server;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 贡献指南

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

详细请参考 [贡献指南](./CONTRIBUTING.md) 和 [团队协作](./TEAM_COLLABORATION.md)

## 📚 相关文档

- [API文档](./API.md) - 完整的API接口文档
- [开发指南](./DEVELOPMENT.md) - 详细的技术开发指南
- [项目总结](./PROJECT_SUMMARY.md) - 项目完成情况总结
- [团队协作](./TEAM_COLLABORATION.md) - 团队协作流程和规范
- [贡献指南](./CONTRIBUTING.md) - 代码贡献规范和流程
- [项目看板](./PROJECT_BOARD.md) - 实时项目进度和状态
- [快速开始](./QUICK_START.md) - 新用户快速上手指南
- [设备注册文档](./docs/DEVICE_REGISTRATION.md) - 设备注册与上线流程
- [后台管理文档](./docs/BACKEND_MANAGEMENT.md) - 后台管理模块详细说明

## 许可证

MIT License
