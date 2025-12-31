#!/bin/bash

# 莱源智慧路灯平台 - 服务状态检查脚本

set -e

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}🔍 莱源智慧路灯平台 - 服务状态检查${NC}"
echo

# 检查前端服务
echo -e "${BLUE}📱 前端服务状态:${NC}"
frontend_running=false
for port in 3000 3001 3002; do
    if curl -s http://localhost:$port > /dev/null 2>&1; then
        echo -e "   ✅ 端口 $port: ${GREEN}运行中${NC}"
        frontend_running=true
        FRONTEND_PORT=$port
    else
        echo -e "   ❌ 端口 $port: ${RED}未运行${NC}"
    fi
done

if [ "$frontend_running" = false ]; then
    echo -e "   ${RED}❌ 前端服务未运行${NC}"
else
    echo -e "   ${GREEN}✅ 前端服务运行正常${NC}"
fi

echo

# 检查后端服务
echo -e "${BLUE}🔧 后端服务状态:${NC}"
if curl -s http://localhost:8080/api/health > /dev/null 2>&1; then
    echo -e "   ✅ 端口 8080: ${GREEN}运行中${NC}"
    health_response=$(curl -s http://localhost:8080/api/health)
    echo -e "   📊 健康检查: ${CYAN}$health_response${NC}"
    backend_running=true
else
    echo -e "   ❌ 端口 8080: ${RED}未运行${NC}"
    echo -e "   ${RED}❌ 后端服务未运行${NC}"
    backend_running=false
fi

echo

# 检查WebSocket服务
echo -e "${BLUE}🔌 WebSocket服务状态:${NC}"
if pgrep -f "WebSocket" > /dev/null; then
    echo -e "   ✅ WebSocket: ${GREEN}运行中${NC}"
    websocket_running=true
else
    echo -e "   ❌ WebSocket: ${RED}未运行${NC}"
    websocket_running=false
fi

echo

# 检查数据库
echo -e "${BLUE}🗄️  数据库状态:${NC}"
if [ -f "server/database/laiyuan.db" ]; then
    echo -e "   ✅ 数据库文件: ${GREEN}存在${NC}"
    db_size=$(ls -lh server/database/laiyuan.db | awk '{print $5}')
    echo -e "   📊 数据库大小: ${CYAN}$db_size${NC}"
else
    echo -e "   ❌ 数据库文件: ${RED}不存在${NC}"
fi

echo

# 检查进程
echo -e "${BLUE}⚙️  进程状态:${NC}"
npm_processes=$(pgrep -f "npm run" | wc -l)
vite_processes=$(pgrep -f "vite" | wc -l)
node_processes=$(pgrep -f "node server" | wc -l)

echo -e "   📦 npm进程: ${CYAN}$npm_processes${NC} 个"
echo -e "   ⚡ vite进程: ${CYAN}$vite_processes${NC} 个"
echo -e "   🖥️  node进程: ${CYAN}$node_processes${NC} 个"

echo

# 总体状态
echo -e "${CYAN}📊 总体状态:${NC}"
if [ "$frontend_running" = true ] && [ "$backend_running" = true ]; then
    echo -e "   ${GREEN}✅ 系统运行正常${NC}"
    echo
    echo -e "${GREEN}🎉 莱源智慧路灯平台运行正常！${NC}"
    echo
    echo -e "${BLUE}📱 访问地址:${NC}"
    if [ ! -z "$FRONTEND_PORT" ]; then
        echo -e "   前端: http://localhost:$FRONTEND_PORT"
    fi
    echo -e "   后端: http://localhost:8080"
    echo -e "   健康检查: http://localhost:8080/api/health"
    echo
    echo -e "${BLUE}🔐 登录信息:${NC}"
    echo -e "   用户名: admin"
    echo -e "   密码: password"
else
    echo -e "   ${RED}❌ 系统运行异常${NC}"
    echo
    echo -e "${YELLOW}💡 建议:${NC}"
    if [ "$frontend_running" = false ]; then
        echo -e "   - 启动前端服务: npm run dev"
    fi
    if [ "$backend_running" = false ]; then
        echo -e "   - 启动后端服务: npm run server"
    fi
    echo -e "   - 启动完整环境: npm run dev:full"
    echo -e "   - 使用快速启动: ./start.sh"
fi

echo















