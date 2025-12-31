#!/bin/bash
# MQTT服务器状态检查脚本

API_BASE="http://localhost:3000/api"

echo "🚀 MQTT服务器状态检查"
echo "========================================"

# 检查MQTT服务状态
echo "📡 检查MQTT服务状态..."
STATUS_RESPONSE=$(curl -s "$API_BASE/mqtt/status")

if [ $? -eq 0 ]; then
    echo "✅ MQTT服务响应正常"

    # 解析状态信息
    CONNECTED=$(echo "$STATUS_RESPONSE" | jq -r '.data.service.connected')
    CLIENT_ID=$(echo "$STATUS_RESPONSE" | jq -r '.data.service.clientId')
    BROKER_URL=$(echo "$STATUS_RESPONSE" | jq -r '.data.service.brokerUrl')
    SUBSCRIPTIONS=$(echo "$STATUS_RESPONSE" | jq -r '.data.service.subscriptions')

    echo "  连接状态: $([ "$CONNECTED" = "true" ] && echo "✅ 已连接" || echo "❌ 未连接")"
    echo "  客户端ID: $CLIENT_ID"
    echo "  服务器地址: $BROKER_URL"
    echo "  订阅主题数: $SUBSCRIPTIONS"
else
    echo "❌ MQTT服务无响应"
    exit 1
fi

echo ""

# 检查设备统计
echo "📊 检查设备统计..."
DEVICES_RESPONSE=$(curl -s "$API_BASE/mqtt/devices")

if [ $? -eq 0 ]; then
    echo "✅ 设备统计响应正常"

    TOTAL_DEVICES=$(echo "$DEVICES_RESPONSE" | jq -r '.data | length')
    ONLINE_DEVICES=$(echo "$DEVICES_RESPONSE" | jq -r '.data[] | select(.isOnline == true) | .deviceId' | wc -l)

    echo "  总设备数: $TOTAL_DEVICES"
    echo "  在线设备: $ONLINE_DEVICES"

    # 显示在线设备
    if [ "$ONLINE_DEVICES" -gt 0 ]; then
        echo "  在线设备列表:"
        echo "$DEVICES_RESPONSE" | jq -r '.data[] | select(.isOnline == true) | "    - \(.deviceId) (消息数: \(.messageCount))"'
    else
        echo "  当前无在线设备"
    fi
else
    echo "❌ 设备统计无响应"
fi

echo ""

# 检查消息统计
echo "📨 检查消息统计..."
MESSAGES_RESPONSE=$(curl -s "$API_BASE/mqtt/messages")

if [ $? -eq 0 ]; then
    echo "✅ 消息统计响应正常"

    TOTAL_MESSAGES=$(echo "$MESSAGES_RESPONSE" | jq -r '.data.messages | length')
    echo "  总消息数: $TOTAL_MESSAGES"

    # 显示最近5条消息
    echo "  最近消息:"
    echo "$MESSAGES_RESPONSE" | jq -r '.data.messages[0:5][] | "    \(.timestamp) - \(.topic) - \(.type)"'
else
    echo "❌ 消息统计无响应"
fi

echo ""

# 检查平台设备管理
echo "🔌 检查平台设备管理..."
PLATFORM_RESPONSE=$(curl -s "$API_BASE/lantern/controllers")

if [ $? -eq 0 ]; then
    echo "✅ 平台设备管理响应正常"

    PLATFORM_DEVICES=$(echo "$PLATFORM_RESPONSE" | jq -r '.data.list | length')
    ONLINE_PLATFORM_DEVICES=$(echo "$PLATFORM_RESPONSE" | jq -r '.data.list[] | select(.cloud_status == "online") | .id' | wc -l)

    echo "  平台设备数: $PLATFORM_DEVICES"
    echo "  平台在线设备: $ONLINE_PLATFORM_DEVICES"
else
    echo "❌ 平台设备管理无响应"
fi

echo ""
echo "========================================"
echo "🎉 MQTT服务器状态检查完成！"
echo ""
echo "💡 提示:"
echo "  - 使用 ./mqtt-monitor.sh 启动实时监控"
echo "  - 使用 ./mqtt-monitor.sh -s 显示一次状态"
echo "  - 使用 ./mqtt-monitor.sh -d 显示设备列表"
echo "  - 使用 ./mqtt-monitor.sh -m 显示最近消息"


