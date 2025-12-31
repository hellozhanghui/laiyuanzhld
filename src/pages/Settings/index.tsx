import React from 'react'
import { Card, Alert, Empty } from 'antd'
import { SettingOutlined } from '@ant-design/icons'

const Settings: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <Card title={<><SettingOutlined /> 系统设置</>} style={{ maxWidth: '800px', margin: '0 auto' }}>
        <Alert
          message="暂无设置可用"
          description="当前系统暂无可配置的设置项。如有需要，请联系系统管理员。"
          type="info"
          showIcon
          style={{ marginBottom: '20px' }}
        />

        <Empty
          description="系统设置功能正在开发中..."
          style={{ marginTop: '40px' }}
        />
      </Card>
    </div>
  )
}

export default Settings
