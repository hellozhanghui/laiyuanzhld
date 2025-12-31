# 迎宾灯笼设备注册与上线流程说明

适用对象：现场安装、调试工程师与设备对接开发人员。

## 一、前置准备
- 确认 MQTT 代理可用：`MQTT_BROKER_URL`、用户名/密码或证书
- 设备已烧录固件，具备 MQTT 客户端能力
- 平台后端已运行：`make dev`（默认 API: `http://localhost:8080`）
- 平台前端已运行：`http://localhost:3000`
- 协议参考：`docs/MQTT_PROTOCOL.md`

## 二、设备开机与上线
1) 设备上电→自检通过。
2) 设备连接网络（以太网/4G/WiFi）。
3) 设备作为 MQTT 客户端连接代理：
   - `clientId`: `lantern_controller_<deviceId>`（建议唯一且可追踪）
   - 建议 60s keepalive，clean session 启用
4) 设备订阅平台下发主题（至少以下）：
   - `lantern/<deviceId>/control`
   - `lantern/<deviceId>/config`
   - `lantern/<deviceId>/schedule`
5) 设备上报首次状态（含心跳信息）：
   - 主题：`lantern/<deviceId>/status`
   - 字段建议：`status, power, brightness, color, mode, lastSeen, location{lat,lng}, street`
6) 平台收到状态后，设备即在管理页面可见（在线）。

> 注：示例连接与上报格式详见 `docs/MQTT_PROTOCOL.md`。

## 三、在管理页面查看设备
- 进入：`迎宾灯笼管理 → 模拟设备` 或 `迎宾灯笼管理 → 控制面板 → MQTT测试`
- 在线设备将展示为“在线”，可进行开/关、亮度、批量控制测试
- 也可在 `迎宾灯笼管理 → 设备管理` 中按控制器/灯杆维度管理（需落库）

## 四、设备命名与信息编辑
设备命名/信息维护有两种途径：

### 方式A：通过管理页面（推荐）
- 路径：`迎宾灯笼管理 → 设备管理`
- 可编辑：
  - 控制器：名称、所属道路、经纬度、在线状态
  - 灯杆：所属道路、绑定控制器、灯杆号、方位、经纬度、状态
- 导入：支持 Excel 批量导入（按钮“批量导入”）

对应后端接口（示例）：
- 保存控制器：`POST /api/lantern/controllers`
  ```json
  {
    "id": "ctrl_001", "name": "迎宾大道_控制器1",
    "road_id": "road_001", "lat": 39.90, "lng": 116.40,
    "cloud_status": "online", "local_status": "online"
  }
  ```
- 保存灯杆：`POST /api/lantern/poles`
  ```json
  {
    "id": "pole_001", "road_id": "road_001",
    "controller_id": "ctrl_001", "pole_no": 1, "side": "N",
    "lat": 39.90, "lng": 116.40, "status": "normal"
  }
  ```

### 方式B：由设备上报配置（自动命名/更新）
- 主题：`lantern/<deviceId>/config`
- 设备可上报建议的 `name/street/location/settings`，平台可用于填充或对齐
- 平台侧也可下发 `config` 指令使设备本地保存显示名称等（按设备实现）

## 五、设备绑定与分组（可选）
- 绑定控制器-灯杆：
  - 绑定：`POST /api/lantern/bindings` `{ id, controller_id, pole_id }`
  - 解绑：`DELETE /api/lantern/bindings?controller_id=..&pole_id=..`
- 分组管理：`迎宾灯笼管理 → 分组管理`（区域/道路/景观/自定义）
- 分组后可在控制面板按分组/街道批量控制

## 六、控制与验证流程（上线自测）
1) 页面确认在线：`模拟设备` 页面设备展示为“在线”。
2) 单台控制：点击“开启/关闭”，观察设备响应与状态上报变化。
3) 亮度/颜色：调整参数后下发，确认设备亮度/颜色变更并上报。
4) 批量控制：多选设备，同步下发开/关或亮度指令，抽检多台状态。
5) 计划控制：在“高级控制/定时策略”设置时间段与规则，按时验证。
6) 日志核对：`设备管理 → 控制器 → 日志` 查看下发记录与响应耗时。

接口示例（MQTT经由后端调用）：
- 单台控制：`POST /api/mqtt/control`
  ```json
  { "deviceId": "lantern_001", "command": { "action": "on", "brightness": 80 } }
  ```
- 批量控制：`POST /api/mqtt/batch-control`
  ```json
  { "deviceIds": ["lantern_001","lantern_002"], "command": { "action": "off" } }
  ```
- 服务状态：`GET /api/mqtt/status`

## 七、常见问题（FAQ）
- 看不到设备？
  - 检查 MQTT 是否连接 & 主题是否正确
  - 设备是否上报了 `status` 消息
  - 浏览器 `模拟设备` 页面是否自动刷新（3~5s）
- 命名未更新？
  - 若通过导入/页面编辑，确保保存成功
  - 若依赖设备上报 `config`，请确认设备按协议上报
- 批量控制失败？
  - 部分设备离线；或代理限流；或主题权限限制

## 八、建议与最佳实践
- 设备 ID 与实际物理标签一一对应，避免重复
- 首次上电即上报 `status`，并定期 `heartbeat`
- 颜色与亮度值做入参边界校验，避免越界
- 生产环境启用 TLS 与基于主题的 ACL 授权

—— 如需协助，请联系平台研发。

## 九、模拟终端页面（Web 控制器）
用于无硬件时的上线联调与培训演示。

- 入口：前端 → 迎宾灯笼管理 → 模拟终端（控制器） 或 直接访问 `/lantern/terminal`
- 默认 Broker：`ws://broker.emqx.io:8083/mqtt`（可修改）
- 操作步骤：
  1) 填写 Broker、Device ID（如 `lantern_web_001`），点击连接
  2) 页面自动订阅平台下发主题，并上报首次状态
  3) 在平台“控制面板/模拟设备”对该设备进行开/关/亮度测试
  4) 可手动“上报状态/心跳/配置”，或注入“故障”再恢复
- 日志：实时显示 PUB/SUB 消息，便于排障

> 建议：对接真机时，将该页面参数与真机保持一致（主题、ID、心跳周期等）。
