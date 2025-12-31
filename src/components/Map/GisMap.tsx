import React from 'react'
import { Card, Alert } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getDevices } from '@/api/devices'
import DeviceCluster from './DeviceCluster'

// 修复 Leaflet 默认图标路径问题
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

interface GisMapProps {
  height?: number
  showControls?: boolean
  showSearch?: boolean
  onMapReady?: (map: L.Map) => void
}

// 内部函数：地图就绪处理器
const MapEventHandler: React.FC<{ onMapReady?: (map: L.Map) => void }> = ({ onMapReady }) => {
  const map = useMap()
  React.useEffect(() => {
    if (map) {
      onMapReady?.(map)
    }
  }, [map, onMapReady])
  return null
}

const GisMap: React.FC<GisMapProps> = ({
  height = 600,
  showControls = true,
  showSearch = true,
  onMapReady
}) => {
  // 获取设备数据
  const { data: devicesData } = useQuery({
    queryKey: ['devices-locations'],
    queryFn: () => getDevices({ page: 1, size: 100 }),
    staleTime: 5 * 60 * 1000,
  })

  // 默认中心点：河北省保定市涞源县
  const laiyuanCenter: [number, number] = [39.357, 114.692]

  return (
    <Card
      title="GIS地图 (离线模式)"
      extra={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {showSearch && <span style={{ fontSize: '12px', color: '#666' }}>离线环境下搜索功能受限</span>}
        </div>
      }
    >
      <div style={{ position: 'relative' }}>
        <div
          style={{
            height,
            width: '100%',
            border: '1px solid #d9d9d9',
            borderRadius: '6px',
            overflow: 'hidden'
          }}
        >
          <MapContainer
            center={laiyuanCenter}
            zoom={13}
            zoomControl={false}
            style={{ height: '100%', width: '100%' }}
          >
            {/* 核心：本地离线瓦片层 */}
            {/* 这里的地址指向我们后端在 server/index.js 中配置的路径 */}
            <TileLayer
              attribution='&copy; <a href="http://localhost:3005">涞源本地地图数据</a>'
              url="/api/map/tiles/{z}/{x}/{y}.png"
              minZoom={10}
              maxZoom={18}
              // 如果本地瓦片不存在，可以配置一个备用在线层，或者让它显示空白
            />

            {/* 备用层 (可选，如果本地没图时会自动尝试加载) */}
            {/* <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /> */}

            {showControls && <ZoomControl position="bottomright" />}

            <MapEventHandler onMapReady={onMapReady} />

            {/* 设备聚合组件 */}
            {devicesData?.data?.list && (
              <DeviceCluster
                devices={devicesData.data.list}
              />
            )}
          </MapContainer>
        </div>

        <div style={{ marginTop: '10px' }}>
          <Alert
            message="离线地图配置提示"
            description="请确保已将保定/涞源地图瓦片放置在服务器 `server/data/map_tiles` 目录下（格式：z/x/y.png）。"
            type="info"
            showIcon
          />
        </div>
      </div>
    </Card>
  )
}

export default GisMap
