import React, { useState } from 'react'
import { Row, Col, Card, Space, Button, Tag, Statistic } from 'antd'
import {
  EnvironmentOutlined,
  BulbOutlined,
  AlertOutlined,
  SettingOutlined,
  FullscreenOutlined
} from '@ant-design/icons'
import GisMap from '@/components/Map/GisMap'
import MapSearch from '@/components/Map/MapSearch'

const GisMapPage: React.FC = () => {
  const [mapHeight, setMapHeight] = useState(600)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const handleSearch = (keyword: string, type?: string) => {
    console.log('搜索:', keyword, '类型:', type)
    // 这里可以调用地图搜索功能
  }

  const handleFullscreen = () => {
    if (isFullscreen) {
      setMapHeight(600)
      setIsFullscreen(false)
    } else {
      setMapHeight(window.innerHeight - 200)
      setIsFullscreen(true)
    }
  }

  return (
    <div>
      {/* 搜索栏 */}
      <Card style={{ marginBottom: 16 }}>
        <MapSearch onSearch={handleSearch} />
      </Card>

      <Row gutter={[16, 16]}>
        {/* 地图区域 */}
        <Col xs={24} lg={18}>
          <Card
            title={
              <Space>
                <EnvironmentOutlined />
                GIS地图
              </Space>
            }
            extra={
              <Space>
                <Button
                  icon={<FullscreenOutlined />}
                  onClick={handleFullscreen}
                >
                  {isFullscreen ? '退出全屏' : '全屏'}
                </Button>
                <Button icon={<SettingOutlined />}>
                  地图设置
                </Button>
              </Space>
            }
          >
            <GisMap height={mapHeight} />
          </Card>
        </Col>

        {/* 侧边栏 */}
        <Col xs={24} lg={6}>
          <Space direction="vertical" style={{ width: '100%' }}>
            {/* 统计信息 */}
            <Card title="设备统计">
              <Space direction="vertical" style={{ width: '100%' }}>
                <Statistic
                  title="总设备数"
                  value={156}
                  prefix={<BulbOutlined />}
                />
                <Statistic
                  title="在线设备"
                  value={142}
                  valueStyle={{ color: '#3f8600' }}
                />
                <Statistic
                  title="离线设备"
                  value={14}
                  valueStyle={{ color: '#cf1322' }}
                />
                <Statistic
                  title="告警设备"
                  value={8}
                  valueStyle={{ color: '#faad14' }}
                  prefix={<AlertOutlined />}
                />
              </Space>
            </Card>

            {/* 设备类型 */}
            <Card title="设备类型">
              <Space direction="vertical" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>迎宾灯笼</span>
                  <Tag color="red">45</Tag>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>路灯</span>
                  <Tag color="blue">89</Tag>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>控制器</span>
                  <Tag color="green">12</Tag>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>传感器</span>
                  <Tag color="orange">10</Tag>
                </div>
              </Space>
            </Card>

            {/* 快速操作 */}
            <Card title="快速操作">
              <Space direction="vertical" style={{ width: '100%' }}>
                <Button block>显示所有设备</Button>
                <Button block>显示告警设备</Button>
                <Button block>显示离线设备</Button>
                <Button block>清除标记</Button>
                <Button block>导出设备位置</Button>
              </Space>
            </Card>

            {/* 图层控制 */}
            <Card title="图层控制">
              <Space direction="vertical" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>设备标记</span>
                  <Button size="small" type="primary">显示</Button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>告警区域</span>
                  <Button size="small">隐藏</Button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>管理区域</span>
                  <Button size="small">隐藏</Button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>巡检路径</span>
                  <Button size="small">隐藏</Button>
                </div>
              </Space>
            </Card>
          </Space>
        </Col>
      </Row>
    </div>
  )
}

export default GisMapPage















