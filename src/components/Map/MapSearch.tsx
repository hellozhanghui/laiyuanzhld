import React, { useState } from 'react'
import { Input, Button, Space, Select, AutoComplete } from 'antd'
import { SearchOutlined, EnvironmentOutlined } from '@ant-design/icons'

const { Option } = Select

interface MapSearchProps {
  onSearch: (keyword: string, type?: string) => void
  onLocationSelect?: (location: { lat: number; lng: number; name: string }) => void
  placeholder?: string
}

const MapSearch: React.FC<MapSearchProps> = ({
  onSearch,
  placeholder = '搜索地址或设备'
}) => {
  const [keyword, setKeyword] = useState('')
  const [searchType, setSearchType] = useState('all')

  // 模拟搜索建议
  const searchSuggestions = [
    { value: '涞源县政府', label: '涞源县政府' },
    { value: '涞源汽车站', label: '涞源汽车站' },
    { value: '涞源一中', label: '涞源一中' },
    { value: '涞源医院', label: '涞源医院' },
    { value: '迎宾灯笼001', label: '迎宾灯笼001' },
    { value: '路灯控制器002', label: '路灯控制器002' },
  ]

  const handleSearch = () => {
    if (keyword.trim()) {
      onSearch(keyword.trim(), searchType)
    }
  }



  const handleSuggestionSelect = (value: string) => {
    setKeyword(value)
    onSearch(value, searchType)
  }

  return (
    <div style={{ padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
      <Space.Compact style={{ width: '100%' }}>
        <Select
          value={searchType}
          onChange={setSearchType}
          style={{ width: 120 }}
        >
          <Option value="all">全部</Option>
          <Option value="address">地址</Option>
          <Option value="device">设备</Option>
          <Option value="landmark">地标</Option>
        </Select>

        <AutoComplete
          value={keyword}
          onChange={setKeyword}
          onSelect={handleSuggestionSelect}
          options={searchSuggestions}
          style={{ flex: 1 }}
          placeholder={placeholder}
        >
          <Input
            prefix={<SearchOutlined />}
            allowClear
          />
        </AutoComplete>

        <Button
          type="primary"
          icon={<SearchOutlined />}
          onClick={handleSearch}
        >
          搜索
        </Button>
      </Space.Compact>

      <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
        <EnvironmentOutlined /> 支持搜索地址、设备编码、地标建筑
      </div>
    </div>
  )
}

export default MapSearch












