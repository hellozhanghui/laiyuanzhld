import { useEffect, useRef, useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth'

interface WebSocketMessage {
  type: string
  data?: any
  message?: string
  timestamp: string
}

interface UseWebSocketOptions {
  url?: string
  onMessage?: (message: WebSocketMessage) => void
  onOpen?: () => void
  onClose?: () => void
  onError?: (error: Event) => void
  reconnectInterval?: number
  maxReconnectAttempts?: number
}

export const useWebSocket = (options: UseWebSocketOptions = {}) => {
  const {
    url = '',
    onMessage,
    onOpen,
    onClose,
    onError,
    reconnectInterval = 5000,
    maxReconnectAttempts = 5
  } = options

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null)
  const queryClient = useQueryClient()
  const { token } = useAuthStore()

  const connect = useCallback(() => {
    if (!url) {
      return
    }
    // 避免重复连接：OPEN 或 CONNECTING 时不再创建
    if (
      wsRef.current?.readyState === WebSocket.OPEN ||
      wsRef.current?.readyState === WebSocket.CONNECTING
    ) {
      return
    }

    try {
      const wsUrl = token ? `${url}?token=${token}` : url
      const ws = new WebSocket(wsUrl)

      ws.onopen = () => {
        console.log('WebSocket连接已建立')
        setIsConnected(true)
        reconnectAttemptsRef.current = 0
        onOpen?.()

        // 启动客户端心跳，避免中间代理闲置断开
        if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current)
        heartbeatIntervalRef.current = setInterval(() => {
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            try {
              wsRef.current.send(JSON.stringify({ type: 'ping', timestamp: new Date().toISOString() }))
            } catch {}
          }
        }, Math.max(15000, Math.min(30000, reconnectInterval)))
      }

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data)
          setLastMessage(message)
          handleMessage(message)
          onMessage?.(message)
        } catch (error) {
          console.error('WebSocket消息解析错误:', error)
        }
      }

      ws.onclose = (event) => {
        console.log('WebSocket连接已关闭:', event.code, event.reason)
        setIsConnected(false)
        onClose?.()

        // 自动重连
        if (heartbeatIntervalRef.current) {
          clearInterval(heartbeatIntervalRef.current)
          heartbeatIntervalRef.current = null
        }

        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          const attempt = reconnectAttemptsRef.current + 1
          const backoff = Math.min(30000, reconnectInterval * Math.pow(2, attempt - 1))
          const jitter = Math.floor(Math.random() * 500)
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttemptsRef.current = attempt
            console.log(`尝试重连 (${attempt}/${maxReconnectAttempts})，间隔: ${backoff + jitter}ms`)
            connect()
          }, backoff + jitter)
        }
      }

      ws.onerror = (error) => {
        console.error('WebSocket错误:', error)
        onError?.(error)
      }

      wsRef.current = ws
    } catch (error) {
      console.error('WebSocket连接失败:', error)
    }
  }, [url, token, onMessage, onOpen, onClose, onError, reconnectInterval, maxReconnectAttempts])

  const handleMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case 'welcome':
        // 服务端连接成功提示，忽略
        break
      case 'auth_success':
        // 已认证，后续可根据需要做用户态标记
        break
      case 'auth_required':
      case 'auth_error':
        // 认证相关提示，先忽略或后续通知用户
        break
      case 'alarm':
        // 新告警推送
        queryClient.invalidateQueries({ queryKey: ['latest-alarms'] })
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
        queryClient.invalidateQueries({ queryKey: ['alarms'] })
        break
      case 'device_status':
        // 设备状态更新
        queryClient.invalidateQueries({ queryKey: ['devices'] })
        queryClient.invalidateQueries({ queryKey: ['lantern-devices'] })
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
        break
      case 'workorder_update':
        // 工单更新
        queryClient.invalidateQueries({ queryKey: ['workorders'] })
        queryClient.invalidateQueries({ queryKey: ['workorder-stats'] })
        break
      case 'dashboard_update':
        // 仪表板数据更新
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
        break
      case 'pong':
        // 心跳响应
        console.log('收到心跳响应')
        break
      case 'ping':
        // 服务端心跳，回 pong
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }))
        }
        break
      default:
        console.log('未知消息类型:', message.type)
    }
  }, [queryClient])

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }

    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }

    setIsConnected(false)
  }, [])

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    } else {
      console.warn('WebSocket未连接，无法发送消息')
    }
  }, [])

  // 订阅频道
  const subscribe = useCallback((channel: string, filters?: any) => {
    sendMessage({
      type: 'subscribe',
      channel,
      filters
    })
  }, [sendMessage])

  // 取消订阅
  const unsubscribe = useCallback((channel: string) => {
    sendMessage({
      type: 'unsubscribe',
      channel
    })
  }, [sendMessage])

  // 加入房间
  const joinRoom = useCallback((room: string) => {
    sendMessage({
      type: 'join_room',
      room
    })
  }, [sendMessage])

  // 离开房间
  const leaveRoom = useCallback((room: string) => {
    sendMessage({
      type: 'leave_room',
      room
    })
  }, [sendMessage])

  useEffect(() => {
    if (!url) return

    // 在 React 开发模式（StrictMode）下，副作用会被立即卸载/重装一次。
    // 为避免“刚创建就被关闭”导致的浏览器报错（closed before established），
    // 将首次连接放入微小延迟里，并在清理时取消它。
    const timer = setTimeout(() => {
      connect()
    }, 0)

    return () => {
      clearTimeout(timer)
      disconnect()
    }
  }, [connect, disconnect, url])

  return {
    isConnected,
    lastMessage,
    sendMessage,
    subscribe,
    unsubscribe,
    joinRoom,
    leaveRoom,
    connect,
    disconnect
  }
}
