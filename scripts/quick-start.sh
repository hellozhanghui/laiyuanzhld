#!/bin/bash

# 莱源智慧路灯平台 - 快速启动脚本
# 用于快速启动开发环境和生产环境

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 项目信息
PROJECT_NAME="莱源智慧路灯平台"
VERSION="1.0.0"

# 日志函数
log() {
    echo -e "${GREEN}[$(date +'%H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

info() {
    echo -e "${BLUE}[$(date +'%H:%M:%S')] INFO: $1${NC}"
}

success() {
    echo -e "${GREEN}[$(date +'%H:%M:%S')] SUCCESS: $1${NC}"
}

# 显示项目信息
show_banner() {
    echo
    echo -e "${CYAN}╔══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║                    $PROJECT_NAME                    ║${NC}"
    echo -e "${CYAN}║                         Version $VERSION                        ║${NC}"
    echo -e "${CYAN}╚══════════════════════════════════════════════════════════════╝${NC}"
    echo
}

# 显示菜单
show_menu() {
    echo -e "${PURPLE}请选择启动模式:${NC}"
    echo
    echo -e "${GREEN}1)${NC} 开发环境启动 (前端 + 后端)"
    echo -e "${GREEN}2)${NC} 仅启动前端服务"
    echo -e "${GREEN}3)${NC} 仅启动后端服务"
    echo -e "${GREEN}4)${NC} 生产环境部署 (Docker)"
    echo -e "${GREEN}5)${NC} 运行测试"
    echo -e "${GREEN}6)${NC} 检查服务状态"
    echo -e "${GREEN}7)${NC} 停止所有服务"
    echo -e "${GREEN}8)${NC} 清理环境"
    echo -e "${GREEN}0)${NC} 退出"
    echo
}

# 检查依赖
check_dependencies() {
    log "检查系统依赖..."

    # 检查Node.js
    if ! command -v node &> /dev/null; then
        error "Node.js未安装，请先安装Node.js"
    fi

    # 检查npm
    if ! command -v npm &> /dev/null; then
        error "npm未安装，请先安装npm"
    fi

    # 检查Docker (可选)
    if ! command -v docker &> /dev/null; then
        warn "Docker未安装，生产环境部署功能将不可用"
    fi

    # 检查Docker Compose (可选)
    if ! command -v docker-compose &> /dev/null; then
        warn "Docker Compose未安装，生产环境部署功能将不可用"
    fi

    success "依赖检查完成"
}

# 安装依赖
install_dependencies() {
    log "安装项目依赖..."

    if [ ! -d "node_modules" ]; then
        npm install
        success "依赖安装完成"
    else
        info "依赖已存在，跳过安装"
    fi
}

# 检查端口占用
check_ports() {
    log "检查端口占用..."

    local ports=("3000" "3001" "3002" "8080")
    local occupied_ports=()

    for port in "${ports[@]}"; do
        if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
            occupied_ports+=($port)
        fi
    done

    if [ ${#occupied_ports[@]} -gt 0 ]; then
        warn "以下端口已被占用: ${occupied_ports[*]}"
        echo -e "${YELLOW}建议先停止占用端口的服务，或使用其他端口${NC}"
    else
        success "端口检查完成，无冲突"
    fi
}

# 启动开发环境
start_dev_environment() {
    log "启动开发环境..."

    # 检查是否有后台进程
    if pgrep -f "npm run dev:full" > /dev/null; then
        warn "检测到已有开发环境在运行"
        echo -e "${YELLOW}是否要重启开发环境? (y/N)${NC}"
        read -r response
        if [[ "$response" =~ ^[Yy]$ ]]; then
            stop_all_services
        else
            info "保持现有服务运行"
            return
        fi
    fi

    # 启动完整开发环境
    log "启动前端和后端服务..."
    npm run dev:full &

    # 等待服务启动
    sleep 5

    # 检查服务状态
    check_service_status

    success "开发环境启动完成"
}

# 仅启动前端
start_frontend_only() {
    log "启动前端服务..."

    # 检查后端是否运行
    if ! curl -s http://localhost:8080/api/health > /dev/null 2>&1; then
        warn "后端服务未运行，前端可能无法正常工作"
        echo -e "${YELLOW}是否继续启动前端? (y/N)${NC}"
        read -r response
        if [[ ! "$response" =~ ^[Yy]$ ]]; then
            return
        fi
    fi

    npm run dev &

    sleep 3
    success "前端服务启动完成"
}

# 仅启动后端
start_backend_only() {
    log "启动后端服务..."

    # 检查sqlite依赖
    if ! npm list sqlite > /dev/null 2>&1; then
        log "安装sqlite依赖..."
        npm install sqlite
    fi

    npm run server &

    sleep 3

    # 检查后端服务
    if curl -s http://localhost:8080/api/health > /dev/null 2>&1; then
        success "后端服务启动完成"
    else
        error "后端服务启动失败"
    fi
}

# 生产环境部署
start_production() {
    log "启动生产环境..."

    if ! command -v docker &> /dev/null; then
        error "Docker未安装，无法启动生产环境"
    fi

    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose未安装，无法启动生产环境"
    fi

    # 检查部署脚本是否存在
    if [ ! -f "deploy/deploy.sh" ]; then
        error "部署脚本不存在，请先运行部署准备"
    fi

    # 运行部署脚本
    ./deploy/deploy.sh
}

# 运行测试
run_tests() {
    log "运行系统测试..."

    # 检查测试脚本是否存在
    if [ ! -f "scripts/test-automation.js" ]; then
        error "测试脚本不存在"
    fi

    # 检查后端服务是否运行
    if ! curl -s http://localhost:8080/api/health > /dev/null 2>&1; then
        warn "后端服务未运行，启动后端服务..."
        start_backend_only
        sleep 5
    fi

    # 运行测试
    node scripts/test-automation.js

    success "测试完成"
}

# 检查服务状态
check_service_status() {
    log "检查服务状态..."

    echo
    echo -e "${CYAN}=== 服务状态检查 ===${NC}"

    # 检查前端服务
    local frontend_ports=("3000" "3001" "3002")
    local frontend_running=false

    for port in "${frontend_ports[@]}"; do
        if curl -s http://localhost:$port > /dev/null 2>&1; then
            echo -e "${GREEN}✅ 前端服务运行在端口 $port${NC}"
            frontend_running=true
            break
        fi
    done

    if [ "$frontend_running" = false ]; then
        echo -e "${RED}❌ 前端服务未运行${NC}"
    fi

    # 检查后端服务
    if curl -s http://localhost:8080/api/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ 后端服务运行正常${NC}"
        local health_response=$(curl -s http://localhost:8080/api/health)
        echo -e "${BLUE}   健康检查: $health_response${NC}"
    else
        echo -e "${RED}❌ 后端服务未运行${NC}"
    fi

    # 检查WebSocket服务
    if pgrep -f "WebSocket" > /dev/null; then
        echo -e "${GREEN}✅ WebSocket服务运行正常${NC}"
    else
        echo -e "${YELLOW}⚠️  WebSocket服务状态未知${NC}"
    fi

    echo
}

# 停止所有服务
stop_all_services() {
    log "停止所有服务..."

    # 停止npm进程
    pkill -f "npm run" 2>/dev/null || true
    pkill -f "vite" 2>/dev/null || true
    pkill -f "node server" 2>/dev/null || true

    # 停止Docker服务
    if command -v docker-compose &> /dev/null; then
        cd deploy 2>/dev/null && docker-compose down 2>/dev/null || true
        cd ..
    fi

    success "所有服务已停止"
}

# 清理环境
cleanup_environment() {
    log "清理环境..."

    # 停止服务
    stop_all_services

    # 清理node_modules (可选)
    echo -e "${YELLOW}是否删除node_modules? (y/N)${NC}"
    read -r response
    if [[ "$response" =~ ^[Yy]$ ]]; then
        rm -rf node_modules
        success "node_modules已删除"
    fi

    # 清理构建文件
    rm -rf dist
    rm -rf build

    # 清理日志文件
    find . -name "*.log" -delete 2>/dev/null || true

    success "环境清理完成"
}

# 显示帮助信息
show_help() {
    echo
    echo -e "${CYAN}=== 使用说明 ===${NC}"
    echo
    echo -e "${GREEN}开发环境启动:${NC}"
    echo "  选择选项1，将同时启动前端和后端服务"
    echo "  前端地址: http://localhost:3000 (或3001, 3002)"
    echo "  后端地址: http://localhost:8080"
    echo
    echo -e "${GREEN}生产环境部署:${NC}"
    echo "  选择选项4，将使用Docker部署完整生产环境"
    echo "  需要先安装Docker和Docker Compose"
    echo
    echo -e "${GREEN}服务管理:${NC}"
    echo "  选项6: 检查当前服务状态"
    echo "  选项7: 停止所有服务"
    echo "  选项8: 清理开发环境"
    echo
    echo -e "${GREEN}默认登录信息:${NC}"
    echo "  用户名: admin"
    echo "  密码: password"
    echo
}

# 主函数
main() {
    show_banner

    # 检查依赖
    check_dependencies

    # 安装依赖
    install_dependencies

    # 检查端口
    check_ports

    # 主循环
    while true; do
        show_menu
        echo -e "${PURPLE}请输入选项 (0-8):${NC}"
        read -r choice

        case $choice in
            1)
                start_dev_environment
                ;;
            2)
                start_frontend_only
                ;;
            3)
                start_backend_only
                ;;
            4)
                start_production
                ;;
            5)
                run_tests
                ;;
            6)
                check_service_status
                ;;
            7)
                stop_all_services
                ;;
            8)
                cleanup_environment
                ;;
            0)
                echo
                echo -e "${GREEN}感谢使用 $PROJECT_NAME！${NC}"
                echo
                exit 0
                ;;
            h|H|help|HELP)
                show_help
                ;;
            *)
                echo -e "${RED}无效选项，请重新选择${NC}"
                ;;
        esac

        echo
        echo -e "${YELLOW}按回车键继续...${NC}"
        read -r
    done
}

# 如果直接运行此脚本
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    # 设置信号处理
    trap 'echo -e "\n${RED}收到中断信号，正在清理...${NC}"; stop_all_services; exit 1' INT TERM

    main "$@"
fi















