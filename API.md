# 涞源路灯平台 API 文档

## 基础信息

- **基础URL**: `http://localhost:8080/api`
- **认证方式**: Bearer Token (JWT)
- **数据格式**: JSON

## 认证相关

### 登录
- **URL**: `POST /auth/login`
- **请求体**:
```json
{
  "username": "admin",
  "password": "password"
}
```
- **响应**:
```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "1",
      "username": "admin",
      "realName": "系统管理员",
      "email": "admin@example.com",
      "phone": "13800138000",
      "status": "active",
      "orgId": "1",
      "orgName": "涞源路灯管理部"
    },
    "permissions": ["dashboard:view", "lantern:control", "alarm:ack"]
  }
}
```

### 获取当前用户信息
- **URL**: `GET /auth/me`
- **请求头**: `Authorization: Bearer <token>`
- **响应**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1",
      "username": "admin",
      "realName": "系统管理员",
      "email": "admin@example.com",
      "phone": "13800138000",
      "status": "active",
      "orgId": "1",
      "orgName": "涞源路灯管理部"
    },
    "permissions": ["dashboard:view", "lantern:control", "alarm:ack"]
  }
}
```

### 修改密码
- **URL**: `POST /auth/change-password`
- **请求头**: `Authorization: Bearer <token>`
- **请求体**:
```json
{
  "oldPassword": "oldpassword",
  "newPassword": "newpassword"
}
```

## 仪表板相关

### 获取仪表板统计数据
- **URL**: `GET /dashboard/stats`
- **响应**:
```json
{
  "success": true,
  "data": {
    "totalDevices": 100,
    "onlineDevices": 85,
    "offlineDevices": 15,
    "totalAlarms": 25,
    "unhandledAlarms": 8,
    "totalWorkOrders": 50,
    "pendingWorkOrders": 12,
    "energyConsumption": 850.5
  }
}
```

### 获取最新告警
- **URL**: `GET /dashboard/latest-alarms?page=1&size=10`
- **响应**:
```json
{
  "success": true,
  "data": {
    "list": [
      {
        "id": "1",
        "title": "设备离线告警",
        "message": "迎宾灯笼-001设备离线",
        "level": "warning",
        "category": "offline",
        "deviceId": "1",
        "deviceName": "迎宾灯笼-001",
        "latitude": 39.9042,
        "longitude": 116.4074,
        "address": "北京市东城区天安门广场",
        "acknowledged": 0,
        "createdAt": "2024-01-01T10:00:00.000Z"
      }
    ],
    "total": 25,
    "page": 1,
    "size": 10
  }
}
```

## 设备管理

### 获取设备列表
- **URL**: `GET /devices?page=1&size=10&keyword=&type=&status=&orgId=`
- **响应**:
```json
{
  "success": true,
  "data": {
    "list": [
      {
        "id": "1",
        "name": "迎宾灯笼-001",
        "code": "LANTERN001",
        "type": "lantern",
        "status": "normal",
        "online": 1,
        "latitude": 39.9042,
        "longitude": 116.4074,
        "address": "北京市东城区天安门广场",
        "orgId": "1",
        "orgName": "涞源路灯管理部",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 100,
    "page": 1,
    "size": 10
  }
}
```

### 创建设备
- **URL**: `POST /devices`
- **请求体**:
```json
{
  "name": "新设备",
  "code": "DEVICE001",
  "type": "lantern",
  "status": "normal",
  "online": 1,
  "latitude": 39.9042,
  "longitude": 116.4074,
  "address": "北京市东城区",
  "orgId": "1",
  "orgName": "涞源路灯管理部"
}
```

### 更新设备
- **URL**: `PUT /devices/:id`
- **请求体**: 同创建设备

### 删除设备
- **URL**: `DELETE /devices/:id`

## 告警管理

### 获取告警列表
- **URL**: `GET /alarms?page=1&size=10&level=&category=&acknowledged=&deviceId=`
- **响应**:
```json
{
  "success": true,
  "data": {
    "list": [
      {
        "id": "1",
        "title": "设备离线告警",
        "message": "迎宾灯笼-001设备离线",
        "level": "warning",
        "category": "offline",
        "deviceId": "1",
        "deviceName": "迎宾灯笼-001",
        "latitude": 39.9042,
        "longitude": 116.4074,
        "address": "北京市东城区天安门广场",
        "acknowledged": 0,
        "createdAt": "2024-01-01T10:00:00.000Z"
      }
    ],
    "total": 25,
    "page": 1,
    "size": 10
  }
}
```

### 确认告警
- **URL**: `POST /alarms/:id/acknowledge`
- **请求体**:
```json
{
  "acknowledgedBy": "admin"
}
```

### 创建告警
- **URL**: `POST /alarms`
- **请求体**:
```json
{
  "title": "新告警",
  "message": "告警描述",
  "level": "warning",
  "category": "offline",
  "deviceId": "1",
  "deviceName": "设备名称",
  "latitude": 39.9042,
  "longitude": 116.4074,
  "address": "北京市东城区"
}
```

## 资产管理

### 获取资产列表
- **URL**: `GET /assets?page=1&size=10&keyword=&category=&status=&orgId=`

## 工单管理

### 获取工单列表
- **URL**: `GET /workorders?page=1&size=10&status=&priority=&category=&assigneeId=`

## 用户管理

### 获取用户列表
- **URL**: `GET /users?page=1&size=10&keyword=&status=&orgId=`

## 错误响应格式

```json
{
  "success": false,
  "message": "错误描述"
}
```

## 状态码说明

- `200`: 请求成功
- `400`: 请求参数错误
- `401`: 未授权
- `403`: 禁止访问
- `404`: 资源不存在
- `500`: 服务器内部错误

## 默认用户

系统初始化时会创建以下默认用户：

- **用户名**: `admin`
- **密码**: `password`
- **角色**: 系统管理员
- **权限**: 所有权限

## 数据库表结构

### users 表
- id: 用户ID
- username: 用户名
- password: 密码（加密）
- realName: 真实姓名
- email: 邮箱
- phone: 电话
- avatar: 头像
- status: 状态
- orgId: 组织ID
- orgName: 组织名称

### devices 表
- id: 设备ID
- name: 设备名称
- code: 设备编码
- type: 设备类型
- status: 设备状态
- online: 在线状态
- latitude: 纬度
- longitude: 经度
- address: 地址
- orgId: 组织ID
- orgName: 组织名称

### alarms 表
- id: 告警ID
- title: 告警标题
- message: 告警消息
- level: 告警级别
- category: 告警类别
- deviceId: 设备ID
- deviceName: 设备名称
- latitude: 纬度
- longitude: 经度
- address: 地址
- acknowledged: 是否已确认
- acknowledgedBy: 确认人
- acknowledgedAt: 确认时间

### work_orders 表
- id: 工单ID
- title: 工单标题
- description: 工单描述
- status: 工单状态
- priority: 优先级
- category: 工单类别
- assigneeId: 指派人员ID
- assigneeName: 指派人员姓名
- reporterId: 报告人ID
- reporterName: 报告人姓名
- latitude: 纬度
- longitude: 经度
- address: 地址
- estimatedHours: 预计工时
- actualHours: 实际工时
- dueAt: 截止时间
- completedAt: 完成时间















