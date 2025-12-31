#!/bin/bash

# 莱源智慧路灯平台 - 一键启动脚本
# 快速启动开发环境

set -e

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🚀 启动莱源智慧路灯平台...${NC}"

# 检查依赖
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}❌ Node.js未安装，请先安装Node.js${NC}"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo -e "${YELLOW}❌ npm未安装，请先安装npm${NC}"
    exit 1
fi

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo -e "${BLUE}📦 安装项目依赖...${NC}"
    npm install
fi

# 检查sqlite依赖
if ! npm list sqlite > /dev/null 2>&1; then
    echo -e "${BLUE}📦 安装sqlite依赖...${NC}"
    npm install sqlite
fi

# 停止现有服务
echo -e "${BLUE}🛑 停止现有服务...${NC}"
pkill -f "npm run" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true
pkill -f "node server" 2>/dev/null || true

# 启动服务
echo -e "${BLUE}🚀 启动开发环境...${NC}"
npm run dev:full &

# 等待服务启动
echo -e "${BLUE}⏳ 等待服务启动...${NC}"
sleep 8

# 检查服务状态
echo -e "${BLUE}🔍 检查服务状态...${NC}"

# 检查前端服务
frontend_running=false
for port in 3000 3001 3002; do
    if curl -s http://localhost:$port > /dev/null 2>&1; then
        echo -e "${GREEN}✅ 前端服务运行在端口 $port${NC}"
        frontend_running=true
        break
    fi
done

if [ "$frontend_running" = false ]; then
    echo -e "${YELLOW}⚠️  前端服务启动中...${NC}"
fi

# 检查后端服务
if curl -s http://localhost:8080/api/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ 后端服务运行正常${NC}"
    health_response=$(curl -s http://localhost:8080/api/health)
    echo -e "${BLUE}   健康检查: $health_response${NC}"
else
    echo -e "${YELLOW}⚠️  后端服务启动中...${NC}"
fi

echo
echo -e "${GREEN}🎉 莱源智慧路灯平台启动完成！${NC}"
echo
echo -e "${BLUE}📱 访问地址:${NC}"
echo -e "   前端: http://localhost:3000 (或3001, 3002)"
echo -e "   后端: http://localhost:8080"
echo -e "   健康检查: http://localhost:8080/api/health"
echo
echo -e "${BLUE}🔐 登录信息:${NC}"
echo -e "   用户名: admin"
echo -e "   密码: password"
echo
echo -e "${YELLOW}💡 提示: 按 Ctrl+C 停止服务${NC}"
echo

# 保持脚本运行
wait















