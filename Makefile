# Simple Makefile to start/stop frontend (Vite) and backend (Node/Express) in dev mode
# Usage:
#   make dev   - start both services in background
#   make stop  - stop both services

SHELL := /bin/bash
PROJECT_ROOT := $(PWD)
PIDS_DIR := $(PROJECT_ROOT)/.pids
FRONTEND_LOG := $(PROJECT_ROOT)/frontend_run.log
BACKEND_LOG := $(PROJECT_ROOT)/server_run.log
FRONTEND_PID := $(PIDS_DIR)/frontend.pid
BACKEND_PID := $(PIDS_DIR)/backend.pid

.PHONY: dev stop status logs mqtt-setup mqtt-start mqtt-stop mqtt-logs

ensure_dirs:
	@mkdir -p $(PIDS_DIR)

is_running = sh -c 'test -f "$(1)" && ps -p $$(cat "$(1)") > /dev/null 2>&1'

start_backend:
	@NODE_ENV=development nohup npm run server > $(BACKEND_LOG) 2>&1 & echo $$! > $(BACKEND_PID)
	@echo "Backend started (PID $$(cat $(BACKEND_PID))) → logs: $(BACKEND_LOG)"

start_frontend:
	@NODE_ENV=development nohup npm run dev -- --host > $(FRONTEND_LOG) 2>&1 & echo $$! > $(FRONTEND_PID)
	@echo "Frontend started (PID $$(cat $(FRONTEND_PID))) → logs: $(FRONTEND_LOG)"

# Start both services if not already running
dev: ensure_dirs
	@if $(call is_running,$(BACKEND_PID)); then \
		echo "Backend already running (PID $$(cat $(BACKEND_PID)))"; \
	else \
		$(MAKE) start_backend; \
	fi
	@if $(call is_running,$(FRONTEND_PID)); then \
		echo "Frontend already running (PID $$(cat $(FRONTEND_PID)))"; \
	else \
		$(MAKE) start_frontend; \
	fi
	@echo "Dev environment is up. Use: make status | make logs | make stop"

# Stop services by killing processes on specified ports
stop:
	@echo "Stopping services by ports..."
	@for port in {3000..3005} {8080..8085} {8889..8890}; do \
		for pid in $$(lsof -ti:$$port 2>/dev/null); do \
			if [ -n "$$pid" ]; then \
				kill -9 $$pid 2>/dev/null; \
				echo "已强制关闭端口 $$port 上的进程 (PID: $$pid)"; \
			fi; \
		done; \
	done
	@echo "All services stopped."

# Show running status
status:
	@echo "Backend:  $$(test -f $(BACKEND_PID) && cat $(BACKEND_PID) || echo '-')"; \
	if $(call is_running,$(BACKEND_PID)); then ps -p $$(cat $(BACKEND_PID)) -o pid,ppid,stat,etime,command | sed -n '1p;2p'; else echo "(not running)"; fi
	@echo "Frontend: $$(test -f $(FRONTEND_PID) && cat $(FRONTEND_PID) || echo '-')"; \
	if $(call is_running,$(FRONTEND_PID)); then ps -p $$(cat $(FRONTEND_PID)) -o pid,ppid,stat,etime,command | sed -n '1p;2p'; else echo "(not running)"; fi

# Quick log tail helper
logs:
	@echo "--- Backend (tail -n 50) ---" && tail -n 50 $(BACKEND_LOG) 2>/dev/null || true
	@echo "--- Frontend (tail -n 50) ---" && tail -n 50 $(FRONTEND_LOG) 2>/dev/null || true

# MQTT服务管理
mqtt-setup:
	@echo "设置MQTT服务..."
	@./scripts/mqtt-setup.sh

mqtt-start:
	@echo "启动MQTT服务..."
	@cd mqtt && docker-compose up -d

mqtt-stop:
	@echo "停止MQTT服务..."
	@cd mqtt && docker-compose down

mqtt-logs:
	@echo "查看MQTT服务日志..."
	@cd mqtt && docker-compose logs -f

mqtt-status:
	@echo "MQTT服务状态:"
	@cd mqtt && docker-compose ps
