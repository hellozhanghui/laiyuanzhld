# 后台管理系统文档 (Backend Management System)

本文档详细介绍了涞源路灯平台的后台管理模块功能。后台管理模块提供了对系统核心数据和配置的全面管理能力。

## 1. 用户管理 (User Management)
**路径**: `src/pages/Admin/Users.tsx`

用户管理模块用于管理系统登录用户。

### 1.1 数据模型
- **Username**: 登录账号 (唯一)
- **Real Name**: 真实姓名
- **Password**: 登录密码 (加密存储)
- **Status**: 账号状态 (`active` 正常 / `inactive` 禁用)
- **Organization**: 所属组织

### 1.2 主要功能
- **用户列表**: 分页展示用户信息。
- **搜索与筛选**: 支持按用户名/姓名/邮箱搜索，按状态和组织筛选。
- **用户操作**:
  - **添加用户**: 创建新用户，设置基本信息和初始密码。
  - **编辑用户**: 修改用户信息。
  - **分配角色**: 为用户分配一个或多个角色 (关联 `Roles` 模块)。
  - **重置密码**: 将用户密码重置为默认值。
  - **状态切换**: 启用/禁用用户账号。
  - **删除用户**: 删除用户数据。

## 2. 角色权限 (Role & Permission Management)
**路径**: `src/pages/Admin/Roles.tsx`, `src/pages/Admin/Permissions.tsx`

基于角色的访问控制 (RBAC) 系统。

### 2.1 角色管理 (Roles)
- **创建与编辑**: 定义角色名称和描述。
- **权限分配**: 为角色勾选对应的权限点。
- **状态管理**: 启用或禁用角色。

### 2.2 权限管理 (Permissions)
管理系统的细粒度权限点。

#### ⚠️ 权限代码规则 (Permission Code Rules)
权限代码必须遵循严格的命名规范，用于前端按钮控制和后端接口鉴权。

*   **格式**: `模块:操作` (module:action)
*   **允许字符**: 小写字母 (`a-z`) 和 下划线 (`_`)，必须包含冒号 (`:`)。
*   **正则表达式**: `/^[a-z_]+:[a-z_]+$/`

**示例**:
| 代码 | 说明 | 合法性 | Reasons |
| :--- | :--- | :--- | :--- |
| `dashboard:view` | 查看仪表盘 | ✅ | 符合规范 |
| `users:create` | 创建用户 | ✅ | 符合规范 |
| `system_settings:edit` | 编辑系统设置 | ✅ | 符合规范 |
| `Dashboard:View` | - | ❌ | 包含大写字母 |
| `user-create` | - | ❌ | 使用了连字符而非冒号 |
| `view` | - | ❌ | 缺少模块前缀 |

#### 主要字段
- **权限名称**: 人类可读的名称 (如 "查看用户")。
- **权限代码**: 系统识别码 (如 `users:view`)。
- **所属模块**: 权限归属的业务模块 (如 `users`, `dashboard`)。
- **描述**: 权限用途的详细说明。

## 3. 组织架构 (Organization Management)
**路径**: `src/pages/Admin/Orgs.tsx`

管理路灯管理部门或公司的层级结构。

- **组织树**: 树形展示组织架构，支持无限层级。
- **成员管理**: 查看归属于该组织下的所有用户。
- **数据关联**: 组织数据的删除会级联影响其子组织（通常有防误删检查）。

## 4. 数据字典 (Data Dictionary)
**路径**: `src/pages/Admin/Dict.tsx`

管理系统的静态配置数据，如设备类型、告警级别等。

- **字典类型 (DictType)**: 定义一类数据 (如 `device_type`)。
- **字典项 (DictItem)**: 定义具体的选项值 (如 `lamp_pole`, `camera`)。
  - **Label**: 显示文本
  - **Value**: 存储值
  - **Sort**: 排序权重

## 5. 操作日志 (Operation Logs)
**路径**: `src/pages/Admin/Logs.tsx`

记录用户的关键操作，用于审计和追踪。

- **日志内容**: 操作人、操作时间、IP地址、操作模块、操作类型、执行结果。
- **级别**: `INFO`, `WARN`, `ERROR`。
- **清理**: 支持按时间或手动清空日志（需高权限）。

## 6. 第三方数据 (Third Party Data)
**路径**: `src/pages/Admin/ThirdPartyData.tsx`

管理与外部系统的数据同步和集成。

- **配置**:设置外部API的 endpoint 和 认证信息。
- **同步控制**: 手动触发或定时触发数据同步任务。
- **同步日志**: 查看同步任务的执行历史和结果。

## 7. 数据库管理 (Database Management)
**路径**: `src/pages/Admin/Database.tsx`

提供可视化的数据库维护工具 (SQLite)。

- **表浏览**: 查看数据库中的所有表及其数据。
- **SQL查询**: 执行自定义 SQL 语句 (仅限高级管理员)。
- **备份/恢复**: 生成数据库快照文件和从快照还原。

## 8. 路由配置
后台管理的所有路由均位于 `/admin/*` 下，受 `PermissionRoute` 保护，未登录或无权限用户无法访问。

```tsx
// src/App.tsx 路由结构概览
<Route path="admin">
  <Route path="users" element={<UserManagement />} />
  <Route path="roles" element={<RoleManagement />} />
  <Route path="permissions" element={<PermissionManagement />} />
  <Route path="orgs" element={<OrgManagement />} />
  <Route path="dict" element={<DictManagement />} />
  <Route path="logs" element={<LogManagement />} />
  <Route path="third-party-data" element={<ThirdPartyData />} />
  <Route path="database" element={<DatabaseManagement />} />
</Route>
```
