#!/bin/bash

# 莱源智慧路灯平台 - 自动化部署脚本

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

# 检查依赖
check_dependencies() {
    log "检查部署依赖..."

    # 检查Docker
    if ! command -v docker &> /dev/null; then
        error "Docker未安装，请先安装Docker"
    fi

    # 检查Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose未安装，请先安装Docker Compose"
    fi

    # 检查Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js未安装，请先安装Node.js"
    fi

    log "依赖检查完成"
}

# 环境检查
check_environment() {
    log "检查部署环境..."

    # 检查端口占用
    if lsof -Pi :80 -sTCP:LISTEN -t >/dev/null ; then
        warn "端口80已被占用"
    fi

    if lsof -Pi :443 -sTCP:LISTEN -t >/dev/null ; then
        warn "端口443已被占用"
    fi

    if lsof -Pi :8080 -sTCP:LISTEN -t >/dev/null ; then
        warn "端口8080已被占用"
    fi

    log "环境检查完成"
}

# 构建项目
build_project() {
    log "开始构建项目..."

    # 安装依赖
    log "安装前端依赖..."
    npm install

    # 构建前端
    log "构建前端项目..."
    npm run build

    log "项目构建完成"
}

# 创建SSL证书（自签名）
create_ssl_certificates() {
    log "创建SSL证书..."

    mkdir -p deploy/ssl

    if [ ! -f deploy/ssl/cert.pem ] || [ ! -f deploy/ssl/key.pem ]; then
        log "生成自签名SSL证书..."
        openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
            -keyout deploy/ssl/key.pem \
            -out deploy/ssl/cert.pem \
            -subj "/C=CN/ST=Beijing/L=Beijing/O=Laiyuan/OU=IT/CN=localhost"
    else
        log "SSL证书已存在"
    fi
}

# 启动服务
start_services() {
    log "启动Docker服务..."

    cd deploy

    # 停止现有服务
    log "停止现有服务..."
    docker-compose down --remove-orphans

    # 构建并启动服务
    log "构建并启动服务..."
    docker-compose up -d --build

    cd ..

    log "服务启动完成"
}

# 等待服务就绪
wait_for_services() {
    log "等待服务就绪..."

    local max_attempts=30
    local attempt=1

    while [ $attempt -le $max_attempts ]; do
        if curl -s http://localhost:8080/api/health > /dev/null; then
            log "后端服务已就绪"
            break
        fi

        if [ $attempt -eq $max_attempts ]; then
            error "后端服务启动超时"
        fi

        log "等待后端服务启动... (尝试 $attempt/$max_attempts)"
        sleep 2
        attempt=$((attempt + 1))
    done

    # 等待前端服务
    attempt=1
    while [ $attempt -le $max_attempts ]; do
        if curl -s http://localhost > /dev/null; then
            log "前端服务已就绪"
            break
        fi

        if [ $attempt -eq $max_attempts ]; then
            error "前端服务启动超时"
        fi

        log "等待前端服务启动... (尝试 $attempt/$max_attempts)"
        sleep 2
        attempt=$((attempt + 1))
    done
}

# 运行测试
run_tests() {
    log "运行部署后测试..."

    # 等待服务完全启动
    sleep 5

    # 运行自动化测试
    if node scripts/test-automation.js; then
        log "部署后测试通过"
    else
        warn "部署后测试失败，但继续部署"
    fi
}

# 显示部署信息
show_deployment_info() {
    log "部署完成！"
    echo
    echo -e "${BLUE}=== 部署信息 ===${NC}"
    echo -e "${GREEN}前端地址:${NC} http://localhost"
    echo -e "${GREEN}后端API:${NC} http://localhost:8080"
    echo -e "${GREEN}健康检查:${NC} http://localhost:8080/api/health"
    echo -e "${GREEN}监控面板:${NC} http://localhost:9090"
    echo
    echo -e "${BLUE}=== 默认登录信息 ===${NC}"
    echo -e "${GREEN}用户名:${NC} admin"
    echo -e "${GREEN}密码:${NC} password"
    echo
    echo -e "${BLUE}=== 常用命令 ===${NC}"
    echo -e "${GREEN}查看服务状态:${NC} cd deploy && docker-compose ps"
    echo -e "${GREEN}查看日志:${NC} cd deploy && docker-compose logs -f"
    echo -e "${GREEN}停止服务:${NC} cd deploy && docker-compose down"
    echo -e "${GREEN}重启服务:${NC} cd deploy && docker-compose restart"
    echo
}

# 清理函数
cleanup() {
    log "清理临时文件..."
    # 可以在这里添加清理逻辑
}

# 主函数
main() {
    log "开始部署莱源智慧路灯平台..."

    # 设置错误处理
    trap cleanup EXIT

    # 执行部署步骤
    check_dependencies
    check_environment
    build_project
    create_ssl_certificates
    start_services
    wait_for_services
    run_tests
    show_deployment_info

    log "部署完成！"
}

# 如果直接运行此脚本
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi















