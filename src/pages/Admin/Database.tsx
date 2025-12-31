import React from 'react'
import { Card } from 'antd'
import DatabaseManager from '@/components/DatabaseManager'

const DatabasePage: React.FC = () => {
  return (
    <div style={{ padding: 24 }}>
      <DatabaseManager />
    </div>
  )
}

export default DatabasePage


