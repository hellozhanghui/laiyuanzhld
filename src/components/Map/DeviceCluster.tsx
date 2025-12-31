import React from 'react'
import { Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import { Device } from '@/api/types'
import { Button, Tag } from 'antd'
import { gcj02towgs84 } from '@/utils/coordTransform'

interface DeviceClusterProps {
  devices: Device[]
  onMarkerClick?: (device: Device) => void
}

const DeviceCluster: React.FC<DeviceClusterProps> = ({
  devices,
  onMarkerClick
}) => {
  // 获取设备图标
  const getDeviceIcon = (type: string, status: string) => {
    const colors: Record<string, string> = {
      lantern: '#ff4d4f',
      streetlight: '#1890ff',
      controller: '#52c41a',
      sensor: '#faad14'
    }

    const color = colors[type] || (status === 'normal' ? '#52c41a' : '#ff4d4f')

    return L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6]
    })
  }

  return (
    <>
      {devices.map(device => {
        if (!device.latitude || !device.longitude) return null

        // 转换坐标从 GCJ-02 到 WGS-84
        const [wgsLng, wgsLat] = gcj02towgs84(device.longitude, device.latitude);

        return (
          <Marker
            key={device.id}
            position={[wgsLat, wgsLng]}
            icon={getDeviceIcon(device.type, device.status)}
            eventHandlers={{
              click: () => onMarkerClick?.(device)
            }}
          >
            <Popup>
              <div style={{ padding: '4px', minWidth: '180px' }}>
                <h4 style={{ margin: '0 0 8px 0', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
                  {device.name}
                </h4>
                <div style={{ fontSize: '12px', lineHeight: '1.8' }}>
                  <p style={{ margin: 0 }}><strong>编码:</strong> {device.code}</p>
                  <p style={{ margin: 0 }}><strong>类型:</strong> {device.type}</p>
                  <p style={{ margin: 0 }}>
                    <strong>状态:</strong>
                    <Tag color={device.status === 'normal' ? 'success' : 'error'} style={{ marginLeft: '4px' }}>
                      {device.status === 'normal' ? '在线' : '离线'}
                    </Tag>
                  </p>
                  <p style={{ margin: 0 }}><strong>位置:</strong> {device.address || '未知'}</p>
                </div>
                <div style={{ marginTop: '12px', textAlign: 'right' }}>
                  <Button size="small" type="primary" onClick={() => (window as any).deviceControl?.(device.id)}>
                    控制设备
                  </Button>
                </div>
              </div>
            </Popup>
          </Marker>
        )
      })}
    </>
  )
}

export default DeviceCluster
