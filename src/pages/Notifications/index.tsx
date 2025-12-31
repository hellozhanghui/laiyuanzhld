import React, { useState, useEffect } from 'react'
import {
  Card,
  List,
  Avatar,
  Button,
  Empty,
  Tag,
  Space,
  message,
  Spin,
  Divider
} from 'antd'
import {
  BellOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  DeleteOutlined,
  CheckOutlined
} from '@ant-design/icons'
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification
} from '@/api/notifications'
import type { NotificationItem, NotificationQuery } from '@/api/types'

const Notifications: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)

  // 获取通知列表
  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const params: NotificationQuery = {
        page: 1,
        size: 50,
        isRead: undefined // 获取所有通知
      }
      const response = await getNotifications(params)
      if (response.success) {
        setNotifications(response.data.list)
      } else {
        message.error(response.message || '获取通知失败')
      }
    } catch (error) {
      message.error('获取通知失败')
      console.error('获取通知失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 标记通知为已读
  const markAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id)
      setNotifications(prev =>
        prev.map(item =>
          item.id === id ? { ...item, isRead: true } : item
        )
      )
      message.success('标记已读成功')
    } catch (error) {
      message.error('标记已读失败')
      console.error('标记已读失败:', error)
    }
  }

  // 标记所有通知为已读
  const markAllAsRead = async () => {
    setMarkingAll(true)
    try {
      await markAllNotificationsAsRead()
      setNotifications(prev =>
        prev.map(item => ({ ...item, isRead: true }))
      )
      message.success('全部标记已读成功')
    } catch (error) {
      message.error('批量标记失败')
      console.error('批量标记失败:', error)
    } finally {
      setMarkingAll(false)
    }
  }

  // 删除通知
  const deleteNotificationItem = async (id: string) => {
    try {
      await deleteNotification(id)
      setNotifications(prev => prev.filter(item => item.id !== id))
      message.success('删除成功')
    } catch (error) {
      message.error('删除失败')
      console.error('删除失败:', error)
    }
  }

  // 获取通知图标
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />
      case 'warning':
        return <ExclamationCircleOutlined style={{ color: '#faad14' }} />
      case 'error':
        return <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />
      default:
        return <InfoCircleOutlined style={{ color: '#1890ff' }} />
    }
  }

  // 获取通知类型标签
  const getTypeTag = (type: string) => {
    const typeMap = {
      success: { color: 'green', text: '成功' },
      warning: { color: 'orange', text: '警告' },
      error: { color: 'red', text: '错误' },
      info: { color: 'blue', text: '信息' }
    }
    const config = typeMap[type as keyof typeof typeMap] || typeMap.info
    return <Tag color={config.color}>{config.text}</Tag>
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const unreadCount = notifications.filter(item => !item.isRead).length

  return (
    <div style={{ padding: '24px' }}>
      <Card
        title={
          <Space>
            <BellOutlined />
            通知中心
            {unreadCount > 0 && (
              <Tag color="red">{unreadCount}条未读</Tag>
            )}
          </Space>
        }
        extra={
          unreadCount > 0 && (
            <Button
              type="primary"
              icon={<CheckOutlined />}
              loading={markingAll}
              onClick={markAllAsRead}
            >
              全部标记已读
            </Button>
          )
        }
      >
        <Spin spinning={loading}>
          {notifications.length > 0 ? (
            <List
              dataSource={notifications}
              renderItem={(item) => (
                <List.Item
                  key={item.id}
                  actions={[
                    !item.isRead && (
                      <Button
                        key="read"
                        type="text"
                        size="small"
                        onClick={() => markAsRead(item.id)}
                      >
                        标记已读
                      </Button>
                    ),
                    <Button
                      key="delete"
                      type="text"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => deleteNotificationItem(item.id)}
                    >
                      删除
                    </Button>
                  ].filter(Boolean)}
                  style={{
                    backgroundColor: item.isRead ? 'transparent' : '#f6ffed',
                    padding: '12px 0'
                  }}
                >
                  <List.Item.Meta
                    avatar={<Avatar icon={getNotificationIcon(item.type)} />}
                    title={
                      <Space>
                        <span style={{ fontWeight: item.isRead ? 'normal' : 'bold' }}>
                          {item.title}
                        </span>
                        {getTypeTag(item.type)}
                      </Space>
                    }
                    description={
                      <div>
                        <div style={{ marginBottom: 8 }}>{item.content}</div>
                        <div style={{ fontSize: '12px', color: '#999' }}>
                          {item.createTime}
                          {item.deviceId && (
                            <>
                              <Divider type="vertical" />
                              设备ID: {item.deviceId}
                            </>
                          )}
                        </div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          ) : (
            <Empty
              image={<BellOutlined style={{ fontSize: '48px', color: '#d9d9d9' }} />}
              description="暂无通知"
            />
          )}
        </Spin>
      </Card>
    </div>
  )
}

export default Notifications
