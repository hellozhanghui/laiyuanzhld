import React, { useState } from 'react'
import {
  Card,
  Table,
  Button,
  Space,
  Select,
  Input,
  Tag,
  Empty,
  message,
  Descriptions,
  Modal,
  Divider
} from 'antd'
import {
  SearchOutlined,
  EyeOutlined,
  QrcodeOutlined,
  EnvironmentOutlined
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { getDevices } from '@/api/devices'
import { Device } from '@/api/types'
import dayjs from 'dayjs'

const { Option } = Select

const AssetArchive: React.FC = () => {
  const [searchKeyword, setSearchKeyword] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedAsset, setSelectedAsset] = useState<Device | null>(null)
  const [detailModalVisible, setDetailModalVisible] = useState(false)

  // 获取资产列表（暂时使用设备API，后面可以扩展为专门的资产API）
  const { data: assetsData, isLoading } = useQuery({
    queryKey: ['assets', searchKeyword, categoryFilter, statusFilter],
    queryFn: () => getDevices({
      keyword: searchKeyword,
      type: categoryFilter,
      status: statusFilter,
      page: 1,
      size: 20
    })
  })

  const columns = [
    {
      title: '资产编号',
      dataIndex: 'code',
      key: 'code',
      width: 120,
      render: (code: string) => <Tag color="blue">{code}</Tag>
    },
    {
      title: '资产名称',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
    },
    {
      title: '资产类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const typeMap = {
          lantern: '迎宾灯笼',
          streetlight: '路灯',
          controller: '控制器',
          sensor: '传感器'
        }
        return typeMap[type as keyof typeof typeMap] || type
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const statusConfig = {
          normal: { color: 'green', text: '正常' },
          fault: { color: 'red', text: '故障' },
          maintenance: { color: 'orange', text: '维修' },
          offline: { color: 'gray', text: '离线' }
        }
        const config = statusConfig[status as keyof typeof statusConfig]
        return <Tag color={config?.color}>{config?.text}</Tag>
      }
    },
    {
      title: '位置',
      dataIndex: 'address',
      key: 'address',
      ellipsis: true,
      width: 200,
    },
    {
      title: '所属组织',
      dataIndex: 'orgName',
      key: 'orgName',
      width: 120,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: any, record: Device) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => showAssetDetail(record)}
          >
            详情
          </Button>
          <Button
            type="link"
            size="small"
            icon={<QrcodeOutlined />}
            onClick={() => message.info('二维码功能开发中...')}
          >
            二维码
          </Button>
        </Space>
      )
    }
  ]

  const showAssetDetail = (asset: Device) => {
    setSelectedAsset(asset)
    setDetailModalVisible(true)
  }

  const closeDetailModal = () => {
    setSelectedAsset(null)
    setDetailModalVisible(false)
  }

  return (
    <div>
      <Card>
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder="搜索资产名称或编号"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              style={{ width: 200 }}
              prefix={<SearchOutlined />}
            />

            <Select
              placeholder="资产类型"
              value={categoryFilter}
              onChange={setCategoryFilter}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="lantern">迎宾灯笼</Option>
              <Option value="streetlight">路灯</Option>
              <Option value="controller">控制器</Option>
              <Option value="sensor">传感器</Option>
            </Select>

            <Select
              placeholder="状态"
              value={statusFilter}
              onChange={setStatusFilter}
              allowClear
              style={{ width: 120 }}
            >
              <Option value="normal">正常</Option>
              <Option value="fault">故障</Option>
              <Option value="maintenance">维修</Option>
              <Option value="offline">离线</Option>
            </Select>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={assetsData?.data?.list || []}
          loading={isLoading}
          rowKey="id"
          locale={{
            emptyText: (
              <Empty
                description="暂无资产数据"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )
          }}
          pagination={{
            total: assetsData?.data?.total || 0,
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `第 ${range[0]}-${range[1]} 条，共 ${total} 条资产`
          }}
          scroll={{ x: 800 }}
        />
      </Card>

      {/* 资产详情模态框 */}
      <Modal
        title="资产详情"
        open={detailModalVisible}
        onCancel={closeDetailModal}
        footer={[
          <Button key="close" onClick={closeDetailModal}>
            关闭
          </Button>
        ]}
        width={800}
      >
        {selectedAsset && (
          <div>
            <Descriptions title="基本信息" bordered column={2}>
              <Descriptions.Item label="资产编号">{selectedAsset.code}</Descriptions.Item>
              <Descriptions.Item label="资产名称">{selectedAsset.name}</Descriptions.Item>
              <Descriptions.Item label="资产类型">{selectedAsset.type}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={selectedAsset.online ? 'green' : 'red'}>
                  {selectedAsset.online ? '在线' : '离线'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="所属组织">{selectedAsset.orgName}</Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(selectedAsset.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <Descriptions title="位置信息" bordered column={1}>
              <Descriptions.Item label="地址">
                <Space>
                  <EnvironmentOutlined />
                  {selectedAsset.address || '暂无地址信息'}
                </Space>
              </Descriptions.Item>
              {selectedAsset.latitude && selectedAsset.longitude && (
                <Descriptions.Item label="坐标">
                  {selectedAsset.latitude.toFixed(6)}, {selectedAsset.longitude.toFixed(6)}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider />

            <Descriptions title="其他信息" bordered column={2}>
              <Descriptions.Item label="最后心跳">
                {selectedAsset.lastHeartbeat ?
                  dayjs(selectedAsset.lastHeartbeat).format('YYYY-MM-DD HH:mm:ss') :
                  '暂无心跳数据'
                }
              </Descriptions.Item>
              <Descriptions.Item label="更新时间">
                {dayjs(selectedAsset.updatedAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default AssetArchive
