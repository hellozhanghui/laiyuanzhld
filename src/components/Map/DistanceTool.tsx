import React, { useRef, useState } from 'react'
import { Card, Button, Space, message } from 'antd'
import {
  AimOutlined,
  ClearOutlined,
  SaveOutlined,
  CalculatorOutlined
} from '@ant-design/icons'

interface DistanceToolProps {
  map: any
  onDistanceCalculated?: (distance: number) => void
}

const DistanceTool: React.FC<DistanceToolProps> = ({
  map,
  onDistanceCalculated
}) => {
  const [isMeasuring, setIsMeasuring] = useState(false)
  const [totalDistance, setTotalDistance] = useState(0)
  const [measurements, setMeasurements] = useState<Array<{
    id: string
    distance: number
    points: number[][]
  }>>([])
  const [currentMeasurement, setCurrentMeasurement] = useState<{
    points: number[][]
    polyline: any
  } | null>(null)

  const markersRef = useRef<any[]>([])
  const polylinesRef = useRef<any[]>([])

  // 开始测距
  const startMeasuring = () => {
    if (!map) {
      message.error('地图未加载')
      return
    }

    setIsMeasuring(true)
    setCurrentMeasurement({
      points: [],
      polyline: null
    })

    // 添加地图点击事件
    map.on('click', handleMapClick)
    message.info('点击地图开始测距，双击结束')
  }

  // 停止测距
  const stopMeasuring = () => {
    setIsMeasuring(false)
    if (map) {
      map.off('click', handleMapClick)
    }

    if (currentMeasurement && currentMeasurement.points.length > 1) {
      // 保存当前测量结果
      const distance = calculateTotalDistance(currentMeasurement.points)
      const newMeasurement = {
        id: Date.now().toString(),
        distance,
        points: [...currentMeasurement.points]
      }

      setMeasurements([...measurements, newMeasurement])
      setTotalDistance(totalDistance + distance)
      onDistanceCalculated?.(totalDistance + distance)

      message.success(`测量完成，距离: ${distance.toFixed(2)} 米`)
    }

    setCurrentMeasurement(null)
  }

  // 处理地图点击
  const handleMapClick = (e: any) => {
    if (!isMeasuring || !currentMeasurement) return

    const point = [e.lnglat.lng, e.lnglat.lat]
    const newPoints = [...currentMeasurement.points, point]

    // 更新当前测量
    setCurrentMeasurement({
      ...currentMeasurement,
      points: newPoints
    })

    // 添加标记点
    const marker = new (window as any).AMap.Marker({
      position: point,
      icon: new (window as any).AMap.Icon({
        size: new (window as any).AMap.Size(20, 20),
        image: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTAiIGN5PSIxMCIgcj0iOCIgZmlsbD0iIzE4OTBmZiIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIyIi8+Cjx0ZXh0IHg9IjEwIiB5PSIxMyIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEwIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+ezBuZXdQb2ludHMubGVuZ3RofTwvdGV4dD4KPC9zdmc+'
      })
    })

    map.add(marker)
    markersRef.current.push(marker)

    // 绘制连线
    if (newPoints.length > 1) {
      // 移除之前的连线
      if (currentMeasurement.polyline) {
        map.remove(currentMeasurement.polyline)
      }

      const polyline = new (window as any).AMap.Polyline({
        path: newPoints,
        strokeColor: '#1890ff',
        strokeWeight: 3,
        strokeOpacity: 0.8
      })

      map.add(polyline)
      setCurrentMeasurement({
        ...currentMeasurement,
        points: newPoints,
        polyline
      })
    }
  }

  // 计算总距离
  const calculateTotalDistance = (points: number[][]): number => {
    if (points.length < 2) return 0

    let totalDistance = 0
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1]
      const curr = points[i]
      totalDistance += calculateDistance(prev[1], prev[0], curr[1], curr[0])
    }

    return totalDistance
  }

  // 计算两点间距离（米）
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000 // 地球半径（米）
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  // 清除所有测量
  const clearAll = () => {
    // 清除标记点
    markersRef.current.forEach(marker => {
      map?.remove(marker)
    })
    markersRef.current = []

    // 清除连线
    polylinesRef.current.forEach(polyline => {
      map?.remove(polyline)
    })
    polylinesRef.current = []

    // 清除当前测量
    if (currentMeasurement?.polyline) {
      map?.remove(currentMeasurement.polyline)
    }

    setMeasurements([])
    setTotalDistance(0)
    setCurrentMeasurement(null)
    setIsMeasuring(false)

    if (map) {
      map.off('click', handleMapClick)
    }

    message.success('已清除所有测量')
  }

  // 保存测量结果
  const saveMeasurements = () => {
    if (measurements.length === 0) {
      message.warning('没有测量结果可保存')
      return
    }

    const data = {
      timestamp: new Date().toISOString(),
      totalDistance,
      measurements: measurements.map(m => ({
        id: m.id,
        distance: m.distance,
        points: m.points
      }))
    }

    // 这里可以调用API保存数据
    console.log('保存测量数据:', data)
    message.success('测量结果已保存')
  }

  return (
    <Card
      title={
        <Space>
          <CalculatorOutlined />
          测距工具
        </Space>
      }
      size="small"
    >
      <Space direction="vertical" style={{ width: '100%' }}>
        <div>
          <strong>总距离: {totalDistance.toFixed(2)} 米</strong>
        </div>

        <Space>
          <Button
            type={isMeasuring ? 'default' : 'primary'}
            icon={<AimOutlined />}
            onClick={isMeasuring ? stopMeasuring : startMeasuring}
            danger={isMeasuring}
          >
            {isMeasuring ? '停止测距' : '开始测距'}
          </Button>

          <Button
            icon={<ClearOutlined />}
            onClick={clearAll}
            disabled={measurements.length === 0 && !isMeasuring}
          >
            清除
          </Button>

          <Button
            icon={<SaveOutlined />}
            onClick={saveMeasurements}
            disabled={measurements.length === 0}
          >
            保存
          </Button>
        </Space>

        {measurements.length > 0 && (
          <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
            <h4>测量记录:</h4>
            {measurements.map((measurement, index) => (
              <div key={measurement.id} style={{ marginBottom: '8px' }}>
                <span>测量 {index + 1}: {measurement.distance.toFixed(2)} 米</span>
                <span style={{ marginLeft: '8px', color: '#666' }}>
                  ({measurement.points.length} 个点)
                </span>
              </div>
            ))}
          </div>
        )}

        {isMeasuring && (
          <div style={{ color: '#1890ff', fontSize: '12px' }}>
            提示: 点击地图添加测距点，点击"停止测距"完成当前测量
          </div>
        )}
      </Space>
    </Card>
  )
}

export default DistanceTool












