#!/bin/bash

# 莱源智慧路灯平台 - 停止服务脚本

set -e

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}🛑 停止莱源智慧路灯平台服务...${NC}"

# 停止npm进程
echo -e "${BLUE}📦 停止npm进程...${NC}"
pkill -f "npm run" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true
pkill -f "node server" 2>/dev/null || true

# 停止Docker服务
if command -v docker-compose &> /dev/null; then
    echo -e "${BLUE}🐳 停止Docker服务...${NC}"
    cd deploy 2>/dev/null && docker-compose down 2>/dev/null || true
    cd ..
fi

# 检查是否还有相关进程
sleep 2
if pgrep -f "npm run\|vite\|node server" > /dev/null; then
    echo -e "${YELLOW}⚠️  强制停止剩余进程...${NC}"
    pkill -9 -f "npm run" 2>/dev/null || true
    pkill -9 -f "vite" 2>/dev/null || true
    pkill -9 -f "node server" 2>/dev/null || true
fi

echo -e "${GREEN}✅ 所有服务已停止${NC}"
echo
echo -e "${BLUE}📊 服务状态:${NC}"
echo -e "   前端服务: ${RED}已停止${NC}"
echo -e "   后端服务: ${RED}已停止${NC}"
echo -e "   WebSocket: ${RED}已停止${NC}"
echo















