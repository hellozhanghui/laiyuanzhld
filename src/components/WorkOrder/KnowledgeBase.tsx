import React, { useState } from 'react'
import { Card, Button, Space, List, Tag, Modal, Form, Input, Select, message, Tree, Tabs } from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  BookOutlined,
  StarOutlined,
  LikeOutlined,
  DislikeOutlined,
  ShareAltOutlined
} from '@ant-design/icons'

const { Option } = Select
const { TextArea } = Input
const { Search } = Input

interface KnowledgeItem {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  author: string
  createdAt: string
  updatedAt: string
  views: number
  likes: number
  dislikes: number
  isStarred: boolean
  difficulty: 'easy' | 'medium' | 'hard'
  status: 'draft' | 'published' | 'archived'
}

interface KnowledgeCategory {
  key: string
  title: string
  children?: KnowledgeCategory[]
}

const KnowledgeBase: React.FC = () => {
  const [knowledgeList, setKnowledgeList] = useState<KnowledgeItem[]>([
    {
      id: '1',
      title: '路灯故障排查指南',
      content: '本文档详细介绍了路灯常见故障的排查方法和解决步骤...',
      category: '故障处理',
      tags: ['路灯', '故障', '排查', '维修'],
      author: '张工程师',
      createdAt: '2024-01-20 08:00:00',
      updatedAt: '2024-01-20 08:00:00',
      views: 156,
      likes: 23,
      dislikes: 2,
      isStarred: true,
      difficulty: 'medium',
      status: 'published'
    },
    {
      id: '2',
      title: '设备维护保养标准',
      content: '标准化的设备维护保养流程和注意事项...',
      category: '维护保养',
      tags: ['维护', '保养', '标准', '流程'],
      author: '李技术员',
      createdAt: '2024-01-19 10:30:00',
      updatedAt: '2024-01-19 10:30:00',
      views: 89,
      likes: 15,
      dislikes: 1,
      isStarred: false,
      difficulty: 'easy',
      status: 'published'
    },
    {
      id: '3',
      title: '紧急情况处理预案',
      content: '针对各种紧急情况的处理预案和应急响应流程...',
      category: '应急预案',
      tags: ['紧急', '预案', '应急', '响应'],
      author: '王主管',
      createdAt: '2024-01-18 14:20:00',
      updatedAt: '2024-01-18 14:20:00',
      views: 234,
      likes: 45,
      dislikes: 3,
      isStarred: true,
      difficulty: 'hard',
      status: 'published'
    }
  ])

  const [modalVisible, setModalVisible] = useState(false)
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null)
  const [searchText, setSearchText] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [form] = Form.useForm()

  const categories: KnowledgeCategory[] = [
    {
      key: 'all',
      title: '全部知识',
      children: [
        {
          key: '故障处理',
          title: '故障处理',
          children: [
            { key: '路灯故障', title: '路灯故障' },
            { key: '控制系统故障', title: '控制系统故障' },
            { key: '网络故障', title: '网络故障' }
          ]
        },
        {
          key: '维护保养',
          title: '维护保养',
          children: [
            { key: '定期维护', title: '定期维护' },
            { key: '预防性维护', title: '预防性维护' },
            { key: '设备保养', title: '设备保养' }
          ]
        },
        {
          key: '应急预案',
          title: '应急预案',
          children: [
            { key: '紧急处理', title: '紧急处理' },
            { key: '应急响应', title: '应急响应' },
            { key: '安全预案', title: '安全预案' }
          ]
        }
      ]
    }
  ]

  // 过滤知识列表
  const filteredKnowledge = knowledgeList.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchText.toLowerCase()) ||
                         item.content.toLowerCase().includes(searchText.toLowerCase()) ||
                         item.tags.some(tag => tag.toLowerCase().includes(searchText.toLowerCase()))

    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  // 创建知识条目
  const createKnowledge = () => {
    setEditingItem(null)
    form.resetFields()
    setModalVisible(true)
  }

  // 编辑知识条目
  const editKnowledge = (item: KnowledgeItem) => {
    setEditingItem(item)
    form.setFieldsValue({
      title: item.title,
      content: item.content,
      category: item.category,
      tags: item.tags,
      difficulty: item.difficulty,
      status: item.status
    })
    setModalVisible(true)
  }

  // 删除知识条目
  const deleteKnowledge = (itemId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个知识条目吗？',
      onOk: () => {
        setKnowledgeList(knowledgeList.filter(item => item.id !== itemId))
        message.success('知识条目删除成功')
      }
    })
  }

  // 处理表单提交
  const handleFormSubmit = async () => {
    try {
      const values = await form.validateFields()

      if (editingItem) {
        // 更新知识条目
        setKnowledgeList(knowledgeList.map(item =>
          item.id === editingItem.id
            ? {
                ...item,
                ...values,
                updatedAt: new Date().toISOString(),
                tags: Array.isArray(values.tags) ? values.tags : values.tags.split(',').map((tag: string) => tag.trim())
              }
            : item
        ))
        message.success('知识条目更新成功')
      } else {
        // 创建新知识条目
        const newItem: KnowledgeItem = {
          id: Date.now().toString(),
          title: values.title,
          content: values.content,
          category: values.category,
          tags: Array.isArray(values.tags) ? values.tags : values.tags.split(',').map((tag: string) => tag.trim()),
          author: '当前用户',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          views: 0,
          likes: 0,
          dislikes: 0,
          isStarred: false,
          difficulty: values.difficulty,
          status: values.status
        }
        setKnowledgeList([newItem, ...knowledgeList])
        message.success('知识条目创建成功')
      }

      setModalVisible(false)
      setEditingItem(null)
      form.resetFields()
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  // 处理点赞
  const handleLike = (itemId: string) => {
    setKnowledgeList(knowledgeList.map(item =>
      item.id === itemId
        ? { ...item, likes: item.likes + 1 }
        : item
    ))
    message.success('点赞成功')
  }

  // 处理点踩
  const handleDislike = (itemId: string) => {
    setKnowledgeList(knowledgeList.map(item =>
      item.id === itemId
        ? { ...item, dislikes: item.dislikes + 1 }
        : item
    ))
    message.success('反馈已记录')
  }

  // 处理收藏
  const handleStar = (itemId: string) => {
    setKnowledgeList(knowledgeList.map(item =>
      item.id === itemId
        ? { ...item, isStarred: !item.isStarred }
        : item
    ))
    message.success('收藏状态已更新')
  }

  // 处理分享
  const handleShare = (item: KnowledgeItem) => {
    Modal.info({
      title: '分享知识条目',
      content: (
        <div>
          <p><strong>标题:</strong> {item.title}</p>
          <p><strong>链接:</strong> {window.location.origin}/knowledge/{item.id}</p>
          <p><strong>二维码:</strong> 请使用二维码扫描器扫描</p>
        </div>
      )
    })
  }

  // 智能推荐
  const getRecommendations = () => {
    return knowledgeList
      .filter(item => item.views > 100 || item.likes > 20)
      .sort((a, b) => (b.views + b.likes) - (a.views + a.likes))
      .slice(0, 5)
  }

  const getDifficultyColor = (difficulty: string) => {
    const colorMap = {
      easy: 'green',
      medium: 'orange',
      hard: 'red'
    }
    return colorMap[difficulty as keyof typeof colorMap] || 'default'
  }

  const getDifficultyText = (difficulty: string) => {
    const textMap = {
      easy: '简单',
      medium: '中等',
      hard: '困难'
    }
    return textMap[difficulty as keyof typeof textMap] || difficulty
  }

  const getStatusColor = (status: string) => {
    const statusMap = {
      draft: 'gray',
      published: 'green',
      archived: 'orange'
    }
    return statusMap[status as keyof typeof statusMap] || 'default'
  }

  const getStatusText = (status: string) => {
    const statusMap = {
      draft: '草稿',
      published: '已发布',
      archived: '已归档'
    }
    return statusMap[status as keyof typeof statusMap] || status
  }

  return (
    <div>
      <Card
        title={
          <Space>
            <BookOutlined />
            工单知识库
          </Space>
        }
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={createKnowledge}
          >
            新建知识
          </Button>
        }
      >
        <Tabs
          defaultActiveKey="all"
          items={[
            {
              key: 'all',
              label: '全部知识',
              children: (
                <Space direction="vertical" style={{ width: '100%' }} size="middle">
                  {/* 搜索和筛选 */}
                  <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                    <Search
                      placeholder="搜索知识条目..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      style={{ width: 300 }}
                      allowClear
                    />
                    <Select
                      placeholder="选择分类"
                      value={selectedCategory}
                      onChange={setSelectedCategory}
                      style={{ width: 150 }}
                    >
                      <Option value="all">全部分类</Option>
                      <Option value="故障处理">故障处理</Option>
                      <Option value="维护保养">维护保养</Option>
                      <Option value="应急预案">应急预案</Option>
                    </Select>
                  </div>

                  {/* 知识列表 */}
                  <List
                    dataSource={filteredKnowledge}
                    renderItem={(item) => (
                      <List.Item
                        actions={[
                          <Button
                            key="view"
                            type="link"
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={() => {
                              Modal.info({
                                title: item.title,
                                width: 800,
                                content: (
                                  <div>
                                    <p><strong>分类:</strong> {item.category}</p>
                                    <p><strong>标签:</strong> {item.tags.join(', ')}</p>
                                    <p><strong>作者:</strong> {item.author}</p>
                                    <p><strong>创建时间:</strong> {item.createdAt}</p>
                                    <div style={{ marginTop: 16 }}>
                                      <p>{item.content}</p>
                                    </div>
                                  </div>
                                )
                              })
                            }}
                          >
                            查看
                          </Button>,
                          <Button
                            key="edit"
                            type="link"
                            size="small"
                            icon={<EditOutlined />}
                            onClick={() => editKnowledge(item)}
                          >
                            编辑
                          </Button>,
                          <Button
                            key="delete"
                            type="link"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => deleteKnowledge(item.id)}
                          >
                            删除
                          </Button>
                        ]}
                      >
                        <List.Item.Meta
                          title={
                            <Space>
                              <span>{item.title}</span>
                              <Tag color={getDifficultyColor(item.difficulty)}>
                                {getDifficultyText(item.difficulty)}
                              </Tag>
                              <Tag color={getStatusColor(item.status)}>
                                {getStatusText(item.status)}
                              </Tag>
                              {item.isStarred && (
                                <Tag color="gold" icon={<StarOutlined />}>
                                  已收藏
                                </Tag>
                              )}
                            </Space>
                          }
                          description={
                            <Space direction="vertical" size="small">
                              <span>{item.content.substring(0, 100)}...</span>
                              <Space>
                                {item.tags.map((tag: string) => (
                                  <Tag key={tag} color="blue">{tag}</Tag>
                                ))}
                              </Space>
                              <span style={{ fontSize: '12px', color: '#666' }}>
                                作者: {item.author} |
                                浏览: {item.views} |
                                点赞: {item.likes} |
                                创建: {item.createdAt}
                              </span>
                            </Space>
                          }
                        />
                      </List.Item>
                    )}
                  />
                </Space>
              )
            },
            {
              key: 'recommendations',
              label: '智能推荐',
              children: (
                <div>
                  <h3>热门推荐</h3>
                  <List
                    dataSource={getRecommendations()}
                    renderItem={(item) => (
                      <List.Item
                        actions={[
                          <Button
                            key="like"
                            type="link"
                            size="small"
                            icon={<LikeOutlined />}
                            onClick={() => handleLike(item.id)}
                          >
                            {item.likes}
                          </Button>,
                          <Button
                            key="dislike"
                            type="link"
                            size="small"
                            icon={<DislikeOutlined />}
                            onClick={() => handleDislike(item.id)}
                          >
                            {item.dislikes}
                          </Button>,
                          <Button
                            key="star"
                            type="link"
                            size="small"
                            icon={<StarOutlined />}
                            onClick={() => handleStar(item.id)}
                            style={{ color: item.isStarred ? '#faad14' : undefined }}
                          >
                            收藏
                          </Button>,
                          <Button
                            key="share"
                            type="link"
                            size="small"
                            icon={<ShareAltOutlined />}
                            onClick={() => handleShare(item)}
                          >
                            分享
                          </Button>
                        ]}
                      >
                        <List.Item.Meta
                          title={
                            <Space>
                              <span>{item.title}</span>
                              <Tag color={getDifficultyColor(item.difficulty)}>
                                {getDifficultyText(item.difficulty)}
                              </Tag>
                            </Space>
                          }
                          description={
                            <Space direction="vertical" size="small">
                              <span>{item.content.substring(0, 80)}...</span>
                              <Space>
                                {item.tags.slice(0, 3).map((tag: string) => (
                                  <Tag key={tag} color="blue">{tag}</Tag>
                                ))}
                              </Space>
                            </Space>
                          }
                        />
                      </List.Item>
                    )}
                  />
                </div>
              )
            },
            {
              key: 'categories',
              label: '分类管理',
              children: (
                <div style={{ display: 'flex', gap: 16 }}>
                  <div style={{ width: 300 }}>
                    <h3>知识分类</h3>
                    <Tree
                      treeData={categories}
                      defaultExpandAll
                      onSelect={(selectedKeys) => {
                        if (selectedKeys.length > 0) {
                          setSelectedCategory(selectedKeys[0] as string)
                        }
                      }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3>分类统计</h3>
                    <List
                      dataSource={[
                        { category: '故障处理', count: knowledgeList.filter(item => item.category === '故障处理').length },
                        { category: '维护保养', count: knowledgeList.filter(item => item.category === '维护保养').length },
                        { category: '应急预案', count: knowledgeList.filter(item => item.category === '应急预案').length }
                      ]}
                      renderItem={(item) => (
                        <List.Item>
                          <List.Item.Meta
                            title={item.category}
                            description={`${item.count} 个知识条目`}
                          />
                        </List.Item>
                      )}
                    />
                  </div>
                </div>
              )
            }
          ]}
        />
      </Card>

      {/* 知识编辑弹窗 */}
      <Modal
        title={editingItem ? '编辑知识条目' : '新建知识条目'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false)
          setEditingItem(null)
          form.resetFields()
        }}
        onOk={handleFormSubmit}
        width={800}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="title"
            label="标题"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="请输入知识条目标题" />
          </Form.Item>

          <Form.Item
            name="content"
            label="内容"
            rules={[{ required: true, message: '请输入内容' }]}
          >
            <TextArea rows={8} placeholder="请输入知识条目内容" />
          </Form.Item>

          <Form.Item
            name="category"
            label="分类"
            rules={[{ required: true, message: '请选择分类' }]}
          >
            <Select placeholder="请选择分类">
              <Option value="故障处理">故障处理</Option>
              <Option value="维护保养">维护保养</Option>
              <Option value="应急预案">应急预案</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="tags"
            label="标签"
          >
            <Select
              mode="tags"
              placeholder="请输入标签，按回车确认"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item
            name="difficulty"
            label="难度等级"
            rules={[{ required: true, message: '请选择难度等级' }]}
          >
            <Select placeholder="请选择难度等级">
              <Option value="easy">简单</Option>
              <Option value="medium">中等</Option>
              <Option value="hard">困难</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="status"
            label="状态"
            rules={[{ required: true, message: '请选择状态' }]}
          >
            <Select placeholder="请选择状态">
              <Option value="draft">草稿</Option>
              <Option value="published">发布</Option>
              <Option value="archived">归档</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default KnowledgeBase












