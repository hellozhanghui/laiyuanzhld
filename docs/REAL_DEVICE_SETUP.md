# 真实设备连接指南

## 🔌 连接真实设备

### 1. MQTT连接参数

**连接信息**：
- **Broker地址**: `localhost:1883` (或您的MQTT服务器地址)
- **用户名**: `admin` (可配置)
- **密码**: `123456` (可配置)
- **客户端ID**: 设备唯一标识 (建议使用设备序列号)

### 2. 支持的主题格式

#### 标准协议主题 (推荐)
```
上报: things/10002/{deviceName}/property/up
下发: things/10002/{deviceName}/property/down
升级: things/10002/{deviceName}/property/update
```

#### 平台内部主题 (兼容)
```
状态: lantern/{deviceId}/status
控制: lantern/{deviceId}/control
发现: lantern/discovery/{deviceId}
响应: lantern/{deviceId}/response
```

### 3. 消息格式

#### 设备状态上报
```json
{
  "mn": "869455060089535",
  "reportStatus": "true",
  "timestamp": "2025-09-19T01:30:00.000Z"
}
```

#### 设备发现消息
```json
{
  "deviceId": "869455060089535",
  "deviceName": "真实设备_001",
  "deviceType": "lantern",
  "location": "测试位置",
  "capabilities": ["power", "brightness", "color"],
  "status": "online",
  "timestamp": "2025-09-19T01:30:00.000Z"
}
```

#### 控制命令响应
```json
{
  "deviceId": "869455060089535",
  "action": "on",
  "result": "success",
  "timestamp": "2025-09-19T01:30:00.000Z"
}
```

## 🛠️ 设备配置示例

### Arduino/ESP32 示例代码

```cpp
#include <WiFi.h>
#include <PubSubClient.h>

const char* ssid = "your_wifi";
const char* password = "your_password";
const char* mqtt_server = "your_mqtt_server";
const char* device_id = "869455060089535";
const char* device_name = "真实设备_001";

WiFiClient espClient;
PubSubClient client(espClient);

void setup() {
  Serial.begin(115200);
  setup_wifi();
  client.setServer(mqtt_server, 1883);
  client.setCallback(callback);
}

void setup_wifi() {
  delay(10);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("WiFi connected");
}

void callback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }

  // 处理控制命令
  if (String(topic).indexOf("/property/down") > 0) {
    // 解析JSON并执行控制
    if (message.indexOf("\"reportStatus\":\"true\"") > 0) {
      // 开启设备
      digitalWrite(LED_PIN, HIGH);
      sendStatusUpdate("true");
    } else if (message.indexOf("\"reportStatus\":\"false\"") > 0) {
      // 关闭设备
      digitalWrite(LED_PIN, LOW);
      sendStatusUpdate("false");
    }
  }
}

void sendStatusUpdate(String status) {
  String topic = "things/10002/" + String(device_id) + "/property/up";
  String payload = "{\"mn\":\"" + String(device_id) + "\",\"reportStatus\":\"" + status + "\"}";

  client.publish(topic.c_str(), payload.c_str());
}

void sendDiscovery() {
  String topic = "lantern/discovery/" + String(device_id);
  String payload = "{\"deviceId\":\"" + String(device_id) + "\",\"deviceName\":\"" + String(device_name) + "\",\"deviceType\":\"lantern\",\"status\":\"online\"}";

  client.publish(topic.c_str(), payload.c_str());
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // 定期发送状态更新
  static unsigned long lastUpdate = 0;
  if (millis() - lastUpdate > 30000) { // 30秒
    sendStatusUpdate("true");
    lastUpdate = millis();
  }
}

void reconnect() {
  while (!client.connected()) {
    if (client.connect(device_id, "admin", "123456")) {
      // 订阅控制主题
      String controlTopic = "things/10002/" + String(device_id) + "/property/down";
      client.subscribe(controlTopic.c_str());

      // 发送设备发现
      sendDiscovery();
    } else {
      delay(5000);
    }
  }
}
```

### Python 示例代码

```python
import paho.mqtt.client as mqtt
import json
import time

class LanternDevice:
    def __init__(self, device_id, device_name):
        self.device_id = device_id
        self.device_name = device_name
        self.client = mqtt.Client(device_id)
        self.client.username_pw_set("admin", "123456")
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message
        self.power_status = False

    def on_connect(self, client, userdata, flags, rc):
        print(f"Connected with result code {rc}")

        # 订阅控制主题
        control_topic = f"things/10002/{self.device_id}/property/down"
        client.subscribe(control_topic)

        # 发送设备发现
        self.send_discovery()

    def on_message(self, client, userdata, msg):
        try:
            data = json.loads(msg.payload.decode())
            print(f"Received: {data}")

            if "reportStatus" in data:
                if data["reportStatus"] == "true":
                    self.power_status = True
                    print("Device turned ON")
                elif data["reportStatus"] == "false":
                    self.power_status = False
                    print("Device turned OFF")

                # 发送状态确认
                self.send_status_update()

        except Exception as e:
            print(f"Error processing message: {e}")

    def send_discovery(self):
        discovery_data = {
            "deviceId": self.device_id,
            "deviceName": self.device_name,
            "deviceType": "lantern",
            "location": "测试位置",
            "capabilities": ["power", "brightness", "color"],
            "status": "online",
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S.000Z")
        }

        topic = f"lantern/discovery/{self.device_id}"
        self.client.publish(topic, json.dumps(discovery_data))
        print(f"Discovery sent: {discovery_data}")

    def send_status_update(self):
        status_data = {
            "mn": self.device_id,
            "reportStatus": "true" if self.power_status else "false",
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S.000Z")
        }

        topic = f"things/10002/{self.device_id}/property/up"
        self.client.publish(topic, json.dumps(status_data))
        print(f"Status update sent: {status_data}")

    def start(self, broker_host="localhost", broker_port=1883):
        self.client.connect(broker_host, broker_port, 60)
        self.client.loop_start()

        # 定期发送状态更新
        while True:
            time.sleep(30)
            self.send_status_update()

# 使用示例
if __name__ == "__main__":
    device = LanternDevice("869455060089535", "真实设备_001")
    device.start()
```

## 🔍 测试验证

### 1. 使用MQTT客户端测试

**推荐工具**：
- MQTTX (跨平台)
- MQTT Explorer (Windows)
- mosquitto_pub/mosquitto_sub (命令行)

**测试步骤**：
```bash
# 1. 订阅所有消息
mosquitto_sub -h localhost -t "things/10002/+/property/+" -v

# 2. 发送设备发现
mosquitto_pub -h localhost -t "lantern/discovery/869455060089535" -m '{"deviceId":"869455060089535","deviceName":"真实设备_001","deviceType":"lantern","status":"online"}'

# 3. 发送状态上报
mosquitto_pub -h localhost -t "things/10002/869455060089535/property/up" -m '{"mn":"869455060089535","reportStatus":"true"}'
```

### 2. 平台验证

1. **设备发现**: 在"设备管理"页面查看设备是否出现
2. **状态同步**: 检查设备状态是否正确显示
3. **控制测试**: 在"控制面板"测试开关控制
4. **数据分析**: 在"MQTT协议分析"页面查看消息流

## ⚙️ 配置说明

### MQTT服务器配置

如果需要修改MQTT连接参数，编辑环境变量：

```bash
# .env 文件
MQTT_BROKER_URL=mqtt://your-mqtt-server:1883
MQTT_USERNAME=admin
MQTT_PASSWORD=123456
MQTT_BASE_TOPIC=lantern
```

### 设备认证

生产环境建议启用TLS和ACL：

```bash
# mosquitto.conf
listener 8883
cafile /path/to/ca.crt
certfile /path/to/server.crt
keyfile /path/to/server.key
require_certificate true
```

## 🚨 故障排查

### 常见问题

1. **设备无法连接**
   - 检查MQTT服务器地址和端口
   - 验证用户名密码
   - 确认网络连通性

2. **设备不显示在平台**
   - 检查设备发现消息格式
   - 确认主题名称正确
   - 查看MQTT分析页面的消息记录

3. **控制命令无响应**
   - 确认设备订阅了正确的控制主题
   - 检查消息格式和字段名
   - 查看设备日志输出

### 调试工具

- **MQTT分析页面**: 实时查看所有消息
- **后端日志**: `tail -f server_run.log`
- **设备日志**: 查看设备串口输出

## 📞 技术支持

如果遇到问题，请提供：
1. 设备类型和固件版本
2. MQTT客户端库版本
3. 错误日志和消息内容
4. 网络环境信息


