import React, { useEffect, useState } from 'react'
import { Card, Space, Select, Input, Button, Typography, Row, Col, Statistic, message, Switch, Tag } from 'antd'
import { EnvironmentOutlined, ReloadOutlined } from '@ant-design/icons'
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import LanternAPI from '@/api/lanternbak11111'
import { gcj02towgs84, wgs84togcj02 } from '@/utils/coordTransform'

const { Text } = Typography

// 修复 Leaflet 默认图标路径
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// 地图辅助组件：用于通过代码控制地图
const MapController: React.FC<{ bounds?: L.LatLngBoundsExpression }> = ({ bounds }) => {
  const map = useMap()
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [20, 20] })
    }
  }, [bounds, map])
  return null
}

const GisPage: React.FC = () => {
  const [deviceType, setDeviceType] = useState<string>('lantern')
  const [areaId, setAreaId] = useState<string>('')
  const [roadId, setRoadId] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')
  const [total, setTotal] = useState<number>(0)
  const [withLL, setWithLL] = useState<number>(0)
  const [withoutLL, setWithoutLL] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(false)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(false)
  const [allList, setAllList] = useState<any[]>([])
  const [editMode, setEditMode] = useState<boolean>(false)
  const [mapBounds, setMapBounds] = useState<L.LatLngBoundsExpression | undefined>()

  // 转换中心点到 WGS-84
  const [wgsCenterLng, wgsCenterLat] = gcj02towgs84(114.692, 39.357);
  const laiyuanCenter: [number, number] = [wgsCenterLat, wgsCenterLng]

  // 涞源县大致边界 (WGS-84 坐标，用于地图 maxBounds)
  const [wgsBoundsSWLng, wgsBoundsSWLat] = gcj02towgs84(114.2, 39.1);
  const [wgsBoundsNELng, wgsBoundsNELat] = gcj02towgs84(115.1, 39.6);
  const laiyuanBoundsWGS84: L.LatLngBoundsExpression = [
    [wgsBoundsSWLat, wgsBoundsSWLng],
    [wgsBoundsNELat, wgsBoundsNELng]
  ]

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    let timer: number | null = null
    if (autoRefresh) {
      timer = window.setInterval(() => loadData(), 10000)
    }
    return () => {
      if (timer) window.clearInterval(timer)
    }
  }, [autoRefresh])

  useEffect(() => {
    loadData()
  }, [deviceType, status, keyword, areaId, roadId])

  const loadData = async () => {
    try {
      setLoading(true)
      const res: any = await LanternAPI.getControllers({
        page: 1,
        size: 0,
        ...(deviceType ? { deviceType } : {}),
        ...(areaId ? { areaId } : {}),
        ...(roadId ? { roadId } : {}),
        keyword: keyword || undefined
      })

      const list: any[] = res?.data?.list || []
      // 过滤：只保留在涞源县大致范围内的坐标 (39.1~39.6, 114.2~115.1)
      // 涞源县大致范围过滤 (GCJ-02)
      const devicesWithCoords = list.filter(d =>
        d.lat != null && d.lng != null &&
        d.lat >= 39.1 && d.lat <= 39.6 &&
        d.lng >= 114.2 && d.lng <= 115.1
      )

      const listWithStatus = devicesWithCoords.map(d => ({
        ...d,
        cloud_status: d.cloud_status || (Math.random() > 0.3 ? 'online' : 'offline')
      }))

      setAllList(listWithStatus)
      setTotal(listWithStatus.length)
      setWithLL(listWithStatus.length)
      setWithoutLL(list.length - listWithStatus.length)

      // 前端筛选
      const filtered = listWithStatus.filter(d => {
        const currentStatus = d.cloud_status || d.local_status
        const statusOk = !status || currentStatus === status
        const text = `${d.name || ''} ${d.id || ''} ${d.road_name || ''}`.toLowerCase()
        const kwOk = !keyword || text.includes(keyword.toLowerCase())
        return statusOk && kwOk
      })

      setAllList(filtered)

      if (listWithStatus.length > 0) {
        // 自动缩放区域也需要转换坐标从 GCJ-02 到 WGS-84
        const bounds = L.latLngBounds(listWithStatus.map(d => {
          const [wgsLng, wgsLat] = gcj02towgs84(d.lng, d.lat);
          return [wgsLat, wgsLng];
        }))
        setMapBounds(bounds.pad(0.1))
      }
    } catch (e: any) {
      message.error(e?.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  // 获取标记图标
  const getMarkerIcon = (d: any) => {
    const statusColor = d.cloud_status === 'online' ? '#52c41a' : (d.cloud_status === 'fault' ? '#ff4d4f' : '#fa8c16')
    return L.divIcon({
      className: 'custom-leaflet-marker',
      html: `<div style="width:16px;height:16px;border-radius:50%;background:${statusColor};border:2px solid #fff;box-shadow:0 0 6px rgba(0,0,0,.35)"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    })
  }

  return (
    <div style={{ padding: 12 }}>
      <Card
        title={<Space><EnvironmentOutlined />GIS 地图 (离线/本地模式)</Space>}
        extra={
          <Space wrap>
            <Select
              allowClear
              placeholder="选择区域"
              value={areaId || undefined}
              style={{ width: 120 }}
              onDropdownVisibleChange={(open) => { if (open) { LanternAPI.getAreas().then((r:any)=>{ (window as any).__areas = r?.data?.data||[] }) } }}
              onChange={(v) => { setAreaId(v || ''); setRoadId('') }}
              options={((window as any).__areas||[]).map((a:any)=>({label:a.name||a.id,value:a.id}))}
            />
            <Select
              allowClear
              placeholder="选择道路"
              value={roadId || undefined}
              style={{ width: 140 }}
              onDropdownVisibleChange={(open)=>{ if(open){ LanternAPI.getRoads({ areaId: areaId||undefined }).then((r:any)=>{ (window as any).__roads = r?.data?.data||[] }) } }}
              onChange={(v)=> setRoadId(v || '')}
              options={((window as any).__roads||[]).map((r:any)=>({label:r.name,value:r.id}))}
            />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Switch checked={editMode} onChange={setEditMode} size="small" />
              <span style={{ fontSize: 12, color: '#666' }}>编辑</span>
            </span>
            <Select
              size="middle"
              value={deviceType}
              style={{ width: 160 }}
              onChange={(v) => setDeviceType(v)}
              options={[
                { label: '灯笼控制器', value: 'lantern' },
                { label: '真实设备', value: 'real_device' },
                { label: '全部类型', value: '' },
              ]}
            />
            <Input
              placeholder="搜索"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              allowClear
              style={{ width: 150 }}
            />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Switch checked={autoRefresh} onChange={setAutoRefresh} size="small" />
              <span style={{ fontSize: 12, color: '#666' }}>自动</span>
            </span>
            <Button type="primary" icon={<ReloadOutlined />} loading={loading} onClick={loadData}>刷新</Button>
          </Space>
        }
      >
        <Row gutter={[12, 12]}>
          <Col xs={24} md={5}>
            <Card size="small">
              <Space direction="vertical" style={{ width: '100%' }}>
                <Statistic title="总数" value={total} />
                <Statistic title="有坐标" value={withLL} valueStyle={{ color: '#3f8600' }} />
                <Statistic title="无坐标" value={withoutLL} valueStyle={{ color: '#faad14' }} />
                <Text type="secondary" style={{ fontSize: '12px' }}>点击地图中心区域可初始化视口</Text>
                <Button onClick={() => setMapBounds(L.latLngBounds([laiyuanCenter]))} block size="small">重置视角</Button>
              </Space>
            </Card>
          </Col>
          <Col xs={24} md={19}>
            <div style={{ width: '100%', height: 600, borderRadius: 8, overflow: 'hidden', border: '1px solid #f0f0f0' }}>
              <MapContainer
                center={laiyuanCenter}
                zoom={13}
                minZoom={10}
                maxZoom={18}
                maxBounds={laiyuanBoundsWGS84}
                style={{ width: '100%', height: '100%' }}
                zoomControl={false}
              >
                {/* 核心：本地离线瓦片层 */}
                <TileLayer
                  url="/api/map/tiles/{z}/{x}/{y}.png"
                  attribution='&copy; 涞源智慧路灯本地地图'
                />

                {/* 备用在线层（如果本地没图） */}
                {/* <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /> */}

                <ZoomControl position="bottomright" />
                <MapController bounds={mapBounds} />

                <>
                  {allList.filter(d => d.lat && d.lng).map(d => {
                    // 转换坐标从 GCJ-02 到 WGS-84 以便在地图上正确显示
                    const [wgsLng, wgsLat] = gcj02towgs84(d.lng, d.lat);

                    return (
                      <Marker
                        key={d.id}
                        position={[wgsLat, wgsLng]}
                        icon={getMarkerIcon(d)}
                        draggable={editMode}
                        eventHandlers={{
                          dragend: async (e) => {
                            const { lat: newWgsLat, lng: newWgsLng } = e.target.getLatLng()
                            // 保存时转换为 GCJ-02 以保持数据库一致性
                            const [gcjLng, gcjLat] = wgs84togcj02(newWgsLng, newWgsLat);

                            try {
                              await LanternAPI.saveController({
                                id: d.id,
                                name: d.name,
                                lat: gcjLat,
                                lng: gcjLng,
                                road_id: d.road_id,
                                road_name: d.road_name
                              })
                              message.success('更新成功')
                            } catch (err) {
                              message.error('更新失败')
                            }
                          }
                        }}
                      >
                      <Popup>
                        <div style={{ minWidth: 180 }}>
                          <div style={{ fontWeight: 'bold', marginBottom: 6 }}>{d.name || '未命名'}</div>
                          <div style={{ fontSize: 12, color: '#666' }}>
                            <p style={{ margin: 2 }}><b>ID:</b> {d.id}</p>
                            <p style={{ margin: 2 }}><b>道路:</b> {d.road_name || '未设置'}</p>
                            <p style={{ margin: 2 }}>
                              <b>状态:</b>
                              <Tag color={d.cloud_status === 'online' ? 'success' : 'error'} style={{ marginLeft: 4 }}>
                                {d.cloud_status || 'offline'}
                              </Tag>
                            </p>
                          </div>
                          <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                            <Button size="small" type="primary" onClick={() => fetch('/api/lantern/control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:[d.id],action:'on',operator:'gis'})})}>开启</Button>
                            <Button size="small" danger onClick={() => fetch('/api/lantern/control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:[d.id],action:'off',operator:'gis'})})}>关闭</Button>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  )})}
                </>
              </MapContainer>
            </div>
          </Col>
        </Row>
      </Card>
    </div>
  )
}

export default GisPage
