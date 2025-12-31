import React, { useEffect, useRef, useState } from 'react'
import { Card, Button, Space, Slider, Select, message } from 'antd'
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StepBackwardOutlined,
  StepForwardOutlined,
  ReloadOutlined,
  ClockCircleOutlined
} from '@ant-design/icons'

const { Option } = Select

interface TrackPoint {
  id: string
  timestamp: string
  longitude: number
  latitude: number
  speed: number
  direction: number
}

interface TrackPlayerProps {
  map: any
  deviceId?: string
  onTrackComplete?: () => void
}

const TrackPlayer: React.FC<TrackPlayerProps> = ({
  map,
  onTrackComplete
}) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [trackData, setTrackData] = useState<TrackPoint[]>([])
  const [selectedDevice, setSelectedDevice] = useState<string>('')

  const markerRef = useRef<any>(null)
  const polylineRef = useRef<any>(null)
  const animationRef = useRef<number | null>(null)

  // 模拟轨迹数据
  const mockTrackData: TrackPoint[] = [
    { id: '1', timestamp: '2024-01-20 08:00:00', longitude: 115.123, latitude: 39.456, speed: 25, direction: 90 },
    { id: '2', timestamp: '2024-01-20 08:05:00', longitude: 115.125, latitude: 39.458, speed: 30, direction: 95 },
    { id: '3', timestamp: '2024-01-20 08:10:00', longitude: 115.127, latitude: 39.460, speed: 28, direction: 100 },
    { id: '4', timestamp: '2024-01-20 08:15:00', longitude: 115.129, latitude: 39.462, speed: 32, direction: 105 },
    { id: '5', timestamp: '2024-01-20 08:20:00', longitude: 115.131, latitude: 39.464, speed: 35, direction: 110 },
    { id: '6', timestamp: '2024-01-20 08:25:00', longitude: 115.133, latitude: 39.466, speed: 40, direction: 115 },
    { id: '7', timestamp: '2024-01-20 08:30:00', longitude: 115.135, latitude: 39.468, speed: 38, direction: 120 },
    { id: '8', timestamp: '2024-01-20 08:35:00', longitude: 115.137, latitude: 39.470, speed: 42, direction: 125 }
  ]

  // 模拟设备列表
  const deviceList = [
    { id: 'device-001', name: '巡检车A' },
    { id: 'device-002', name: '巡检车B' },
    { id: 'device-003', name: '维护车C' }
  ]

  useEffect(() => {
    if (selectedDevice) {
      // 这里可以根据设备ID获取轨迹数据
      setTrackData(mockTrackData)
      setCurrentIndex(0)
    }
  }, [selectedDevice])

  // 开始播放
  const startPlayback = () => {
    if (trackData.length === 0) {
      message.warning('请先选择设备')
      return
    }

    setIsPlaying(true)
    playNextPoint()
  }

  // 停止播放
  const stopPlayback = () => {
    setIsPlaying(false)
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }
  }

  // 播放下一个点
  const playNextPoint = () => {
    if (!isPlaying || currentIndex >= trackData.length - 1) {
      stopPlayback()
      onTrackComplete?.()
      return
    }

    const nextIndex = currentIndex + 1
    setCurrentIndex(nextIndex)

    const point = trackData[nextIndex]
    updateMarkerPosition(point)
    updatePolyline()

    // 计算下一帧的延迟时间
    const delay = 1000 / playbackSpeed // 基础1秒间隔
    setTimeout(() => {
      if (isPlaying) {
        playNextPoint()
      }
    }, delay)
  }

  // 更新标记位置
  const updateMarkerPosition = (point: TrackPoint) => {
    if (!map) return

    // 移除之前的标记
    if (markerRef.current) {
      map.remove(markerRef.current)
    }

    // 创建新的标记
    const marker = new (window as any).AMap.Marker({
      position: [point.longitude, point.latitude],
      icon: new (window as any).AMap.Icon({
        size: new (window as any).AMap.Size(32, 32),
        image: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTQiIGZpbGw9IiNmNTIyMmQiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMiIvPgo8cGF0aCBkPSJNMTYgNkwxNiAyNk0xMCAxNkgyMiIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIyIi8+Cjwvc3ZnPg=='
      }),
      angle: point.direction
    })

    map.add(marker)
    markerRef.current = marker

    // 平滑移动到新位置
    map.setCenter([point.longitude, point.latitude])
  }

  // 更新轨迹线
  const updatePolyline = () => {
    if (!map) return

    // 移除之前的轨迹线
    if (polylineRef.current) {
      map.remove(polylineRef.current)
    }

    // 获取已播放的轨迹点
    const playedPoints = trackData.slice(0, currentIndex + 1)
    const path = playedPoints.map(p => [p.longitude, p.latitude])

    if (path.length > 1) {
      const polyline = new (window as any).AMap.Polyline({
        path,
        strokeColor: '#1890ff',
        strokeWeight: 4,
        strokeOpacity: 0.8,
        strokeStyle: 'solid'
      })

      map.add(polyline)
      polylineRef.current = polyline
    }
  }

  // 跳转到指定位置
  const jumpToPosition = (index: number) => {
    if (index < 0 || index >= trackData.length) return

    setCurrentIndex(index)
    const point = trackData[index]
    updateMarkerPosition(point)
    updatePolyline()
  }

  // 重置播放
  const resetPlayback = () => {
    stopPlayback()
    setCurrentIndex(0)

    // 清除标记和轨迹线
    if (markerRef.current) {
      map?.remove(markerRef.current)
      markerRef.current = null
    }
    if (polylineRef.current) {
      map?.remove(polylineRef.current)
      polylineRef.current = null
    }
  }

  // 清理资源
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [])

  const currentPoint = trackData[currentIndex]
  const progress = trackData.length > 0 ? (currentIndex / (trackData.length - 1)) * 100 : 0

  return (
    <Card
      title={
        <Space>
          <ClockCircleOutlined />
          轨迹回放
        </Space>
      }
      size="small"
    >
      <Space direction="vertical" style={{ width: '100%' }}>
        {/* 设备选择 */}
        <div>
          <span style={{ marginRight: '8px' }}>选择设备:</span>
          <Select
            value={selectedDevice}
            onChange={setSelectedDevice}
            style={{ width: 150 }}
            placeholder="选择设备"
          >
            {deviceList.map(device => (
              <Option key={device.id} value={device.id}>
                {device.name}
              </Option>
            ))}
          </Select>
        </div>

        {/* 播放控制 */}
        <Space>
          <Button
            icon={<StepBackwardOutlined />}
            onClick={() => jumpToPosition(0)}
            disabled={!selectedDevice}
          >
            开始
          </Button>
          <Button
            icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={isPlaying ? stopPlayback : startPlayback}
            type={isPlaying ? 'default' : 'primary'}
            disabled={!selectedDevice}
          >
            {isPlaying ? '暂停' : '播放'}
          </Button>
          <Button
            icon={<StepForwardOutlined />}
            onClick={() => jumpToPosition(trackData.length - 1)}
            disabled={!selectedDevice}
          >
            结束
          </Button>
          <Button
            icon={<ReloadOutlined />}
            onClick={resetPlayback}
            disabled={!selectedDevice}
          >
            重置
          </Button>
        </Space>

        {/* 播放速度 */}
        <div>
          <span style={{ marginRight: '8px' }}>播放速度:</span>
          <Select
            value={playbackSpeed}
            onChange={setPlaybackSpeed}
            style={{ width: 100 }}
          >
            <Option value={0.5}>0.5x</Option>
            <Option value={1}>1x</Option>
            <Option value={2}>2x</Option>
            <Option value={5}>5x</Option>
          </Select>
        </div>

        {/* 进度条 */}
        <div>
          <Slider
            value={progress}
            onChange={(value) => {
              const index = Math.floor((value / 100) * (trackData.length - 1))
              jumpToPosition(index)
            }}
            disabled={!selectedDevice}
          />
          <div style={{ fontSize: '12px', color: '#666' }}>
            进度: {currentIndex + 1} / {trackData.length}
          </div>
        </div>

        {/* 当前点信息 */}
        {currentPoint && (
          <div style={{
            padding: '8px',
            backgroundColor: '#f6f8fa',
            borderRadius: '4px',
            fontSize: '12px'
          }}>
            <div>时间: {currentPoint.timestamp}</div>
            <div>速度: {currentPoint.speed} km/h</div>
            <div>方向: {currentPoint.direction}°</div>
            <div>坐标: {currentPoint.longitude.toFixed(6)}, {currentPoint.latitude.toFixed(6)}</div>
          </div>
        )}
      </Space>
    </Card>
  )
}

export default TrackPlayer












