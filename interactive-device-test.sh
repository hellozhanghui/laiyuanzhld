#!/bin/bash
# 交互式设备测试脚本 - 模拟真实设备行为

DEVICE_ID="INTERACTIVE_DEVICE_001"
DEVICE_NAME="交互式设备_001"
MQTT_HOST="localhost"
MQTT_PORT="1883"

# 设备状态
POWER_STATUS=false
BRIGHTNESS=100
COLOR="{\"r\":255,\"g\":255,\"b\":255}"

echo "🚀 启动交互式设备测试"
echo "📋 设备ID: $DEVICE_ID"
echo "📋 设备名称: $DEVICE_NAME"
echo "📋 MQTT服务器: $MQTT_HOST:$MQTT_PORT"
echo "💡 初始状态: 关闭"
echo "----------------------------------------"

# 发送设备发现消息
send_discovery() {
    echo "📤 发送设备发现消息..."
    mosquitto_pub -h $MQTT_HOST -p $MQTT_PORT \
      -t "lantern/discovery/$DEVICE_ID" \
      -m "{\"deviceId\":\"$DEVICE_ID\",\"deviceName\":\"$DEVICE_NAME\",\"deviceType\":\"lantern\",\"location\":\"测试实验室\",\"capabilities\":[\"power\",\"brightness\",\"color\"],\"status\":\"online\",\"timestamp\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\"}"
    echo "✅ 设备发现消息已发送"
}

# 发送状态更新
send_status() {
    local timestamp=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)
    mosquitto_pub -h $MQTT_HOST -p $MQTT_PORT \
      -t "lantern/$DEVICE_ID/status" \
      -m "{\"deviceId\":\"$DEVICE_ID\",\"power\":$POWER_STATUS,\"brightness\":$BRIGHTNESS,\"color\":$COLOR,\"temperature\":25,\"voltage\":220,\"current\":$([ $POWER_STATUS = true ] && echo 0.5 || echo 0),\"timestamp\":\"$timestamp\"}"
    echo "📤 状态更新: 电源=$([ $POWER_STATUS = true ] && echo "开" || echo "关"), 亮度=${BRIGHTNESS}%"
}

# 发送控制响应
send_response() {
    local action=$1
    local timestamp=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)
    mosquitto_pub -h $MQTT_HOST -p $MQTT_PORT \
      -t "lantern/$DEVICE_ID/response" \
      -m "{\"deviceId\":\"$DEVICE_ID\",\"action\":\"$action\",\"result\":\"success\",\"timestamp\":\"$timestamp\",\"currentState\":{\"power\":$POWER_STATUS,\"brightness\":$BRIGHTNESS,\"color\":$COLOR}}"
    echo "📤 控制响应已发送: $action"
}

# 处理控制命令
handle_control() {
    local message=$1
    echo "🎯 收到控制命令: $message"

    # 简单的JSON解析
    if echo "$message" | grep -q '"action":"on"'; then
        POWER_STATUS=true
        echo "💡 设备已开启"
        send_response "on"
    elif echo "$message" | grep -q '"action":"off"'; then
        POWER_STATUS=false
        echo "🌙 设备已关闭"
        send_response "off"
    fi

    # 解析亮度
    if echo "$message" | grep -q '"brightness"'; then
        BRIGHTNESS=$(echo "$message" | grep -o '"brightness":[0-9]*' | cut -d: -f2)
        echo "🔆 亮度已设置为: ${BRIGHTNESS}%"
        send_response "brightness"
    fi

    # 解析颜色
    if echo "$message" | grep -q '"color"'; then
        COLOR=$(echo "$message" | grep -o '"color":{[^}]*}')
        echo "🎨 颜色已更新"
        send_response "color"
    fi

    # 发送状态更新
    send_status
}

# 清理函数
cleanup() {
    echo ""
    echo "🛑 设备正在关闭..."
    # 发送离线状态
    mosquitto_pub -h $MQTT_HOST -p $MQTT_PORT \
      -t "lantern/$DEVICE_ID/status" \
      -m "{\"deviceId\":\"$DEVICE_ID\",\"power\":false,\"status\":\"offline\",\"timestamp\":\"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)\"}"
    exit 0
}

# 捕获Ctrl+C
trap cleanup SIGINT

# 发送设备发现
send_discovery

# 等待2秒让平台处理
sleep 2

# 检查设备是否已添加到平台
echo "🔍 检查设备是否已添加到平台..."
DEVICE_EXISTS=$(curl -s http://localhost:3000/api/lantern/controllers | jq -r ".data.list[] | select(.id == \"$DEVICE_ID\") | .id")

if [ "$DEVICE_EXISTS" = "$DEVICE_ID" ]; then
    echo "✅ 设备已成功添加到平台"
else
    echo "❌ 设备未添加到平台"
    exit 1
fi

# 订阅控制主题
echo "📡 订阅控制主题: lantern/$DEVICE_ID/control"
mosquitto_sub -h $MQTT_HOST -p $MQTT_PORT \
  -t "lantern/$DEVICE_ID/control" \
  -v &
SUB_PID=$!

# 定期发送状态更新（每15秒）
echo "⏰ 开始定期状态更新（每15秒）"
echo "按 Ctrl+C 退出设备"
echo "----------------------------------------"

while true; do
    send_status
    sleep 15
done


