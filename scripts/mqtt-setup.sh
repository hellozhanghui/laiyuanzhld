#!/bin/bash

# MQTT服务设置脚本

echo "🚀 开始设置MQTT服务..."

# 检查Docker是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker未安装，请先安装Docker"
    exit 1
fi

# 检查Docker Compose是否安装
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose未安装，请先安装Docker Compose"
    exit 1
fi

# 创建必要的目录
echo "📁 创建必要的目录..."
mkdir -p mqtt/data
mkdir -p mqtt/log
mkdir -p mqtt/config

# 复制配置文件
echo "📋 复制MQTT配置文件..."
cp deploy/mosquitto.conf mqtt/config/

# 设置权限
echo "🔐 设置文件权限..."
chmod 755 mqtt/data
chmod 755 mqtt/log
chmod 644 mqtt/config/mosquitto.conf

# 创建Docker Compose文件
echo "🐳 创建Docker Compose配置..."
cat > mqtt/docker-compose.yml << EOF
version: '3.8'

services:
  mosquitto:
    image: eclipse-mosquitto:2.0
    container_name: lantern-mqtt-broker
    ports:
      - "1883:1883"
      - "9001:9001"
    volumes:
      - ./config/mosquitto.conf:/mosquitto/config/mosquitto.conf
      - ./data:/mosquitto/data
      - ./log:/mosquitto/log
    restart: unless-stopped
    networks:
      - lantern-network

networks:
  lantern-network:
    driver: bridge
EOF

# 启动MQTT服务
echo "🚀 启动MQTT服务..."
cd mqtt
docker-compose up -d

# 等待服务启动
echo "⏳ 等待MQTT服务启动..."
sleep 5

# 检查服务状态
if docker-compose ps | grep -q "Up"; then
    echo "✅ MQTT服务启动成功！"
    echo "📡 MQTT Broker: mqtt://localhost:1883"
    echo "🌐 WebSocket: ws://localhost:9001"
    echo "📊 管理界面: http://localhost:9001"
else
    echo "❌ MQTT服务启动失败"
    echo "📋 查看日志:"
    docker-compose logs
    exit 1
fi

# 测试连接
echo "🧪 测试MQTT连接..."
if command -v mosquitto_pub &> /dev/null; then
    mosquitto_pub -h localhost -t "test/topic" -m "Hello MQTT" -q 1
    if [ $? -eq 0 ]; then
        echo "✅ MQTT连接测试成功"
    else
        echo "⚠️  MQTT连接测试失败，但服务可能仍在运行"
    fi
else
    echo "ℹ️  未安装mosquitto客户端，跳过连接测试"
fi

echo ""
echo "🎉 MQTT服务设置完成！"
echo ""
echo "📚 使用说明："
echo "   - 启动服务: cd mqtt && docker-compose up -d"
echo "   - 停止服务: cd mqtt && docker-compose down"
echo "   - 查看日志: cd mqtt && docker-compose logs -f"
echo "   - 重启服务: cd mqtt && docker-compose restart"
echo ""
echo "🔧 配置说明："
echo "   - 配置文件: mqtt/config/mosquitto.conf"
echo "   - 数据目录: mqtt/data/"
echo "   - 日志目录: mqtt/log/"
echo ""
echo "🌐 访问地址："
echo "   - MQTT: mqtt://localhost:1883"
echo "   - WebSocket: ws://localhost:9001"
echo ""
echo "📖 更多信息请查看: docs/MQTT_PROTOCOL.md"










