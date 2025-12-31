# 迎宾灯笼管理系统 - 新功能说明

## 概述

本文档介绍了迎宾灯笼管理系统新增的功能，包括批量导入、高级控制、MQTT通信等。

## 🆕 新增功能

### 1. 批量导入灯笼数据功能

#### 功能描述
支持通过Excel文件批量导入灯笼设备数据，包括控制器和灯杆信息。

#### 使用方法
1. 进入 **迎宾灯笼管理** → **设备管理** 页面
2. 点击 **批量导入** 按钮
3. 下载Excel模板文件
4. 填写设备数据后上传文件
5. 预览数据并执行导入

#### 支持的数据字段
- 控制器名称
- 道路ID和名称
- 经纬度坐标
- 云端/本地状态
- 灯杆号和方位
- 灯杆状态

#### 数据验证
- 必填字段检查
- 数据格式验证
- 业务规则校验（如灯杆编号与方位匹配）

### 2. 高级控制功能

#### 功能描述
提供三种控制模式：批量控制、计划控制、按街道控制。

#### 控制模式

##### 批量控制
- 对所有选中的设备进行统一控制
- 支持亮度、颜色、开关状态调节
- 实时参数设置和批量下发

##### 计划控制
- 按时间计划自动执行控制指令
- 支持单次执行、每日重复、每周重复
- 可设置开始和结束时间

##### 按街道控制
- 按街道区域进行批量控制
- 支持多街道选择
- 显示街道设备统计信息

#### 使用方法
1. 进入 **迎宾灯笼管理** → **控制面板** → **高级控制**
2. 选择控制模式
3. 设置控制参数
4. 执行控制指令

### 3. MQTT通信功能

#### 功能描述
实现了完整的MQTT通信协议，支持设备控制、状态监控和批量操作。

#### 核心组件

##### MQTT服务 (mqttService.js)
- 负责与MQTT代理服务器通信
- 处理控制指令发送和响应接收
- 支持设备状态订阅和查询

##### MQTT模拟器 (mqttSimulator.js)
- 模拟50个灯笼设备
- 响应控制指令并模拟设备行为
- 提供设备状态统计和监控

##### MQTT测试界面
- 实时显示MQTT服务状态
- 设备列表和状态监控
- 控制指令测试和批量操作

#### 使用方法
1. 启动MQTT服务：`make mqtt-setup`
2. 进入 **迎宾灯笼管理** → **控制面板** → **MQTT测试**
3. 查看服务状态和设备列表
4. 执行控制指令测试

### 4. MQTT协议规范

#### 主题结构
```
lantern/<设备ID>/<命令类型>
```

#### 主要主题
- `lantern/<deviceId>/control` - 设备控制指令
- `lantern/<deviceId>/status` - 设备状态上报
- `lantern/<deviceId>/response` - 控制指令响应
- `lantern/batch/control` - 批量控制指令

#### 消息格式
所有消息使用JSON格式，包含时间戳、请求ID、设备ID等基础字段。

## 🚀 快速开始

### 1. 安装依赖
```bash
npm install
```

### 2. 启动MQTT服务
```bash
make mqtt-setup
```

### 3. 启动开发服务器
```bash
make dev
```

### 4. 访问系统
- 前端地址：http://localhost:3000
- 后端API：http://localhost:8080
- MQTT服务：mqtt://localhost:1883

## 📚 详细文档

### API文档
- [MQTT协议说明](MQTT_PROTOCOL.md)
- [API接口文档](../API.md)

### 部署文档
- [Docker部署](../deploy/)
- [环境配置](../env)

## 🔧 配置说明

### 环境变量
```bash
# MQTT配置
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_USERNAME=admin
MQTT_PASSWORD=password
MQTT_CLIENT_ID=lantern_service
```

### MQTT服务管理
```bash
# 设置MQTT服务
make mqtt-setup

# 启动MQTT服务
make mqtt-start

# 停止MQTT服务
make mqtt-stop

# 查看MQTT日志
make mqtt-logs

# 查看MQTT状态
make mqtt-status
```

## 🧪 测试功能

### 1. 批量导入测试
1. 下载Excel模板
2. 填写测试数据
3. 上传并验证导入结果

### 2. 高级控制测试
1. 选择不同控制模式
2. 设置控制参数
3. 执行控制指令
4. 验证设备响应

### 3. MQTT通信测试
1. 查看MQTT服务状态
2. 发送控制指令
3. 监控设备响应
4. 测试批量操作

## 🐛 故障排除

### 常见问题

#### MQTT连接失败
- 检查MQTT服务是否启动
- 验证连接配置
- 查看服务日志

#### 批量导入失败
- 检查Excel文件格式
- 验证数据字段
- 查看错误提示

#### 控制指令无响应
- 确认设备在线状态
- 检查MQTT连接
- 验证指令格式

### 日志查看
```bash
# 查看应用日志
make logs

# 查看MQTT日志
make mqtt-logs

# 查看服务器日志
tail -f server_run.log
```

## 🔄 版本更新

### v1.1.0 新功能
- ✅ 批量导入灯笼数据
- ✅ 高级控制功能（批量、计划、街道控制）
- ✅ MQTT通信协议
- ✅ MQTT模拟器
- ✅ 完整的测试界面

### 后续计划
- 🔄 设备自动发现
- 🔄 实时数据推送
- 🔄 设备故障诊断
- 🔄 能耗统计分析

## 📞 技术支持

如有问题或建议，请联系开发团队：
- 邮箱：dev@laiyuanzhld.com
- 文档：查看项目文档目录
- 问题反馈：提交GitHub Issue

## 📚 文档资源

- **新功能说明**: `docs/NEW_FEATURES.md`
- **MQTT协议文档**: `docs/MQTT_PROTOCOL.md`
- **设备注册与上线流程**: `docs/DEVICE_REGISTRATION.md`
- **部署配置**: `deploy/mosquitto.conf`
- **自动化脚本**: `scripts/mqtt-setup.sh`
