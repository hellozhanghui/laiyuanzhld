一、协议说明

1. 采用 MQTT 方式传输控制
2. 用户名：admin（示例，可由平台配置）
3. 密码：123456（示例，可由平台配置）
4. 设备名 deviceName（示例：869455060089535）

二、物模型

上报 topic：things/10002/${deviceName}/property/up（该主题只用于设备上发消息）

请求示例：

```json
{
    "mn": "869455060089535",
    "reportStatus": "true"
}
```

| 字段 | 说明 |
| :--: | :--: |
| mn | 设备名 deviceName |
| reportStatus | true 为开启，false 为关闭 |

下发 topic：things/10002/${deviceName}/property/down（该主题只用于设备接收消息及控制命令）

```json
{
    "mn": "869455060089535",
    "reportStatus": "false"
}
```

| 字段 | 说明 |
| :--: | :--: |
| mn | 设备名 deviceName |
| reportStatus | true 为开启，false 为关闭 |

OTA 升级 topic：things/10002/${deviceName}/property/update（该主题只用于设备升级及版本显示）

```json
{
    "mn": "869455060089535",
    "reportStatus": "update"
}
```

| 字段 | 说明 |
| :--: | :--: |
| mn | 设备名 deviceName |
| reportStatus | true 为开启，false 为关闭，001.000.001 为版本，update 为设备升级 |

设备升级 URL 示例:

```
http://road.aioething.com/api/fota/download?filename=LD001.000.002.bin&imei=869455060089535
```

| 字段 | 说明 |
| :--: | :--: |
| filename | 升级包名字（包括文件类型）LD001.000.002.bin |
| imei | 设备名 deviceName |

三、平台对接说明（与内部主题兼容）

为兼容既有平台内部主题（lantern/...）与本协议格式，平台做如下映射与适配：

1) 控制命令适配（下发）
- 协议主题：things/10002/${deviceName}/property/down
- 平台内部语义：reportStatus=true → 开启；reportStatus=false → 关闭
- 平台在收到页面“开/关”操作时，会向该 down 主题发布对应报文

2) 状态上报适配（上行）
- 协议主题：things/10002/${deviceName}/property/up
- 平台解析 mn 作为设备唯一标识，reportStatus true/false 解析为 power on/off，并更新在线状态

3) OTA 升级适配
- 协议主题：things/10002/${deviceName}/property/update
- 平台在接收到 reportStatus=update 或版本号时，记录升级意图/版本，并可引导设备下载 `filename` 对应固件

4) 与平台内部主题（lantern/${deviceId}/...）的关系
- 当使用本协议主题时，平台不再要求设备订阅/发布 `lantern/${deviceId}` 前缀主题
- 平台网关层将完成如下映射：
  - things/10002/${deviceName}/property/down → 内部 control 语义
  - things/10002/${deviceName}/property/up → 内部 status 语义
  - things/10002/${deviceName}/property/update → 内部 ota 语义

四、测试与联调

1) 使用“模拟终端（控制器）”页面（/lantern/terminal）时，可切换到本协议：
- 上报：向 things/10002/${deviceName}/property/up 发布 mn 与 reportStatus
- 下发：订阅 things/10002/${deviceName}/property/down 并在收到报文后执行开/关
- 升级：订阅 things/10002/${deviceName}/property/update

2) 使用 MQTT 客户端（MQTTX/MQTT Explorer）验证：
- 连接 Broker，使用示例用户名/密码
- 订阅：things/10002/+/property/#
- 发布：依据上述示例 JSON 报文

五、安全与规范
- 建议生产使用 TLS 与基于主题的 ACL
- deviceName 建议与设备序列号/IMEI 一致，唯一且可追踪
- 报文编码使用 UTF-8，JSON 键名与枚举值大小写按本文档保持一致
