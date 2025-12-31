# 外部测试服务器功能指南

## 服务器信息
- **服务器IP**: 192.168.1.218
- **API端口**: 3005
- **MQTT端口**: 1883
- **WebSocket端口**: 9001

## 1. API服务测试

### 健康检查
```bash
# 基本健康检查
curl http://192.168.1.218:3005/api/health

# 预期响应
{"status":"ok","timestamp":"2025-09-21T06:06:28.522Z"}
```

### 认证测试
```bash
# 用户登录测试
curl -X POST http://192.168.1.218:3005/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# 预期响应包含JWT token
```

### 设备管理测试
```bash
# 获取设备列表（需要先登录获取token）
curl -X GET http://192.168.1.218:3005/api/devices \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 2. MQTT服务测试

### 使用mosquitto客户端测试
```bash
# 安装mosquitto客户端（如果未安装）
# Ubuntu/Debian: sudo apt install mosquitto-clients
# CentOS/RHEL: sudo yum install mosquitto

# 发布消息测试
mosquitto_pub -h 192.168.1.218 -p 1883 -t "test/topic" -m "Hello from external client"

# 订阅消息测试
mosquitto_sub -h 192.168.1.218 -p 1883 -t "test/topic" -v
```

### 使用Python测试MQTT
```python
import paho.mqtt.client as mqtt
import json

def on_connect(client, userdata, flags, rc):
    print(f"连接结果: {rc}")
    if rc == 0:
        print("MQTT连接成功")
        # 订阅测试主题
        client.subscribe("test/topic")
    else:
        print("MQTT连接失败")

def on_message(client, userdata, msg):
    print(f"收到消息: {msg.topic} -> {msg.payload.decode()}")

# 创建客户端
client = mqtt.Client()
client.on_connect = on_connect
client.on_message = on_message

# 连接到服务器
client.connect("192.168.1.218", 1883, 60)

# 发布测试消息
client.publish("test/topic", "Hello from Python client")

# 保持连接
client.loop_forever()
```

### 使用Node.js测试MQTT
```javascript
const mqtt = require('mqtt');

const client = mqtt.connect('mqtt://192.168.1.218:1883');

client.on('connect', () => {
    console.log('MQTT连接成功');

    // 订阅主题
    client.subscribe('test/topic');

    // 发布消息
    client.publish('test/topic', 'Hello from Node.js client');
});

client.on('message', (topic, message) => {
    console.log(`收到消息: ${topic} -> ${message.toString()}`);
});
```

## 3. WebSocket测试

### 使用JavaScript测试WebSocket
```javascript
const ws = new WebSocket('ws://192.168.1.218:3005');

ws.onopen = function() {
    console.log('WebSocket连接成功');

    // 发送测试消息
    ws.send(JSON.stringify({
        type: 'test',
        message: 'Hello WebSocket'
    }));
};

ws.onmessage = function(event) {
    console.log('收到消息:', event.data);
};

ws.onclose = function() {
    console.log('WebSocket连接关闭');
};

ws.onerror = function(error) {
    console.error('WebSocket错误:', error);
};
```

## 4. 灯笼设备模拟器测试

### 使用设备模拟器
```bash
# 启动设备模拟器
cd /root/project/laiyuanzhld/device-simulator
./start.sh

# 或者使用Web模拟器
# 访问: http://192.168.1.218:3005/device-simulator/web-simulator.html
```

### 模拟设备连接
```bash
# 使用mosquitto模拟设备
mosquitto_pub -h 192.168.1.218 -p 1883 \
  -t "lantern/device001/status" \
  -m '{"deviceId":"device001","name":"测试设备","status":"online","power":true,"brightness":80}'
```

## 5. 网络连接测试

### 端口连通性测试
```bash
# 测试API端口
telnet 192.168.1.218 3005

# 测试MQTT端口
telnet 192.168.1.218 1883

# 测试WebSocket端口
telnet 192.168.1.218 9001
```

### 使用nmap扫描
```bash
# 扫描开放端口
nmap -p 3005,1883,9001 192.168.1.218
```

## 6. 性能测试

### 使用curl进行压力测试
```bash
# 并发请求测试
for i in {1..10}; do
  curl -s http://192.168.1.218:3005/api/health &
done
wait
```

### 使用ab进行压力测试
```bash
# 安装apache2-utils
sudo apt install apache2-utils

# 进行压力测试
ab -n 100 -c 10 http://192.168.1.218:3005/api/health
```

## 7. 故障排除

### 常见问题
1. **连接被拒绝**: 检查防火墙设置
2. **超时**: 检查网络连接
3. **认证失败**: 检查用户名密码
4. **MQTT连接失败**: 检查MQTT服务状态

### 调试命令
```bash
# 检查服务状态
docker ps | grep mqtt
docker logs lantern-mqtt-broker

# 检查端口监听
ss -tlnp | grep -E ":(3005|1883|9001)"

# 检查网络连接
netstat -an | grep 192.168.1.218
```

## 8. 安全注意事项

1. **生产环境**: 建议启用MQTT认证
2. **防火墙**: 限制访问来源IP
3. **HTTPS**: 生产环境使用HTTPS
4. **监控**: 设置服务监控和告警

## 测试脚本示例

### 完整测试脚本
```bash
#!/bin/bash
SERVER_IP="192.168.1.218"
API_PORT="3005"
MQTT_PORT="1883"

echo "开始测试服务器功能..."

# 测试API健康检查
echo "1. 测试API健康检查..."
curl -s http://$SERVER_IP:$API_PORT/api/health

# 测试MQTT连接
echo "2. 测试MQTT连接..."
timeout 5 telnet $SERVER_IP $MQTT_PORT

# 测试MQTT发布
echo "3. 测试MQTT发布..."
mosquitto_pub -h $SERVER_IP -p $MQTT_PORT -t "test/topic" -m "External test message"

echo "测试完成！"
```

保存为 `test-server.sh` 并执行：
```bash
chmod +x test-server.sh
./test-server.sh
```

