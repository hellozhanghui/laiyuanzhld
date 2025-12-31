#!/bin/bash
# MQTT服务器状态跟踪工具

API_BASE="http://localhost:3000/api"
REFRESH_INTERVAL=5

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
NC='\033[0m' # No Color

# 清理函数
cleanup() {
    echo ""
    echo "🛑 停止MQTT监控..."
    exit 0
}

# 捕获Ctrl+C
trap cleanup SIGINT

# 获取MQTT服务状态
get_mqtt_status() {
    curl -s "$API_BASE/mqtt/status" | jq -r '.data'
}

# 获取设备统计
get_device_stats() {
    curl -s "$API_BASE/mqtt/devices" | jq -r '.data'
}

# 获取消息统计
get_message_stats() {
    curl -s "$API_BASE/mqtt/messages" | jq -r '.data.messages | length'
}

# 格式化时间
format_time() {
    date '+%Y-%m-%d %H:%M:%S'
}

# 显示服务状态
show_service_status() {
    local status_data=$1
    local connected=$(echo "$status_data" | jq -r '.service.connected')
    local client_id=$(echo "$status_data" | jq -r '.service.clientId')
    local broker_url=$(echo "$status_data" | jq -r '.service.brokerUrl')
    local subscriptions=$(echo "$status_data" | jq -r '.service.subscriptions')

    echo -e "${BLUE}📡 MQTT服务状态${NC}"
    echo -e "  连接状态: $([ "$connected" = "true" ] && echo -e "${GREEN}✅ 已连接${NC}" || echo -e "${RED}❌ 未连接${NC}")"
    echo -e "  客户端ID: ${CYAN}$client_id${NC}"
    echo -e "  服务器地址: ${CYAN}$broker_url${NC}"
    echo -e "  订阅主题数: ${YELLOW}$subscriptions${NC}"
    echo ""
}

# 显示统计信息
show_stats() {
    local status_data=$1
    local total_messages=$(echo "$status_data" | jq -r '.stats.totalMessages')
    local online_devices=$(echo "$status_data" | jq -r '.stats.onlineDevices')
    local device_count=$(echo "$status_data" | jq -r '.deviceCount')
    local last_update=$(echo "$status_data" | jq -r '.stats.lastUpdate')

    echo -e "${PURPLE}📊 统计信息${NC}"
    echo -e "  总消息数: ${YELLOW}$total_messages${NC}"
    echo -e "  在线设备: ${GREEN}$online_devices${NC}"
    echo -e "  总设备数: ${CYAN}$device_count${NC}"
    echo -e "  最后更新: ${WHITE}$last_update${NC}"
    echo ""
}

# 显示设备列表
show_devices() {
    local devices_data=$1

    echo -e "${GREEN}🔌 设备列表${NC}"
    echo -e "${WHITE}设备ID${NC}                    ${WHITE}状态${NC}    ${WHITE}消息数${NC}    ${WHITE}最后活跃${NC}"
    echo -e "${WHITE}────────────────────────────────────────────────────────────────${NC}"

    echo "$devices_data" | jq -r '.[] | "\(.deviceId) \(if .isOnline then "🟢在线" else "🔴离线" end) \(.messageCount) \(.lastSeen)"' | while read -r line; do
        device_id=$(echo "$line" | awk '{print $1}')
        status=$(echo "$line" | awk '{print $2}')
        msg_count=$(echo "$line" | awk '{print $3}')
        last_seen=$(echo "$line" | awk '{print $4}')

        # 截断设备ID显示
        if [ ${#device_id} -gt 20 ]; then
            device_id="${device_id:0:17}..."
        fi

        printf "%-20s %-8s %-8s %s\n" "$device_id" "$status" "$msg_count" "$last_seen"
    done
    echo ""
}

# 显示实时消息
show_recent_messages() {
    local recent_messages=$(curl -s "$API_BASE/mqtt/messages?limit=5" | jq -r '.data.messages[]')

    if [ -n "$recent_messages" ]; then
        echo -e "${CYAN}📨 最近消息${NC}"
        echo "$recent_messages" | jq -r '"\(.timestamp) - \(.topic) - \(.type)"' | while read -r line; do
            echo -e "  ${WHITE}$line${NC}"
        done
        echo ""
    fi
}

# 主监控循环
monitor_loop() {
    while true; do
        clear
        echo -e "${WHITE}🚀 MQTT服务器状态监控${NC} - $(format_time)"
        echo -e "${WHITE}════════════════════════════════════════════════════════════${NC}"
        echo ""

        # 获取数据
        local status_data=$(get_mqtt_status)
        local devices_data=$(get_device_stats)

        # 显示信息
        show_service_status "$status_data"
        show_stats "$status_data"
        show_devices "$devices_data"
        show_recent_messages

        echo -e "${YELLOW}按 Ctrl+C 退出监控${NC}"
        echo -e "${WHITE}刷新间隔: ${REFRESH_INTERVAL}秒${NC}"

        sleep $REFRESH_INTERVAL
    done
}

# 显示帮助信息
show_help() {
    echo "MQTT服务器状态跟踪工具"
    echo ""
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  -h, --help     显示帮助信息"
    echo "  -i, --interval 设置刷新间隔（秒，默认5秒）"
    echo "  -s, --status   显示一次状态后退出"
    echo "  -d, --devices  显示设备列表后退出"
    echo "  -m, --messages 显示最近消息后退出"
    echo ""
    echo "示例:"
    echo "  $0                    # 启动实时监控"
    echo "  $0 -i 10              # 每10秒刷新一次"
    echo "  $0 -s                 # 显示一次状态"
    echo "  $0 -d                 # 显示设备列表"
}

# 显示一次状态
show_once() {
    echo -e "${WHITE}🚀 MQTT服务器状态${NC} - $(format_time)"
    echo -e "${WHITE}════════════════════════════════════════════════════════════${NC}"
    echo ""

    local status_data=$(get_mqtt_status)
    local devices_data=$(get_device_stats)

    show_service_status "$status_data"
    show_stats "$status_data"
    show_devices "$devices_data"
}

# 显示设备列表
show_devices_only() {
    echo -e "${WHITE}🔌 MQTT设备列表${NC} - $(format_time)"
    echo -e "${WHITE}════════════════════════════════════════════════════════════${NC}"
    echo ""

    local devices_data=$(get_device_stats)
    show_devices "$devices_data"
}

# 显示最近消息
show_messages_only() {
    echo -e "${WHITE}📨 最近MQTT消息${NC} - $(format_time)"
    echo -e "${WHITE}════════════════════════════════════════════════════════════${NC}"
    echo ""

    show_recent_messages
}

# 解析命令行参数
case "${1:-}" in
    -h|--help)
        show_help
        exit 0
        ;;
    -i|--interval)
        REFRESH_INTERVAL="${2:-5}"
        monitor_loop
        ;;
    -s|--status)
        show_once
        exit 0
        ;;
    -d|--devices)
        show_devices_only
        exit 0
        ;;
    -m|--messages)
        show_messages_only
        exit 0
        ;;
    "")
        monitor_loop
        ;;
    *)
        echo "未知选项: $1"
        show_help
        exit 1
        ;;
esac


