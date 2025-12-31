import React, { useState, useEffect, useRef } from 'react'
import {
  Card,
  Tree,
  Button,
  Input,
  Space,
  Modal,
  message,
  Tag,
  Popconfirm,
  Table,
  Typography
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
  TeamOutlined
} from '@ant-design/icons'
import type { DataNode } from 'antd/es/tree'
import type { ColumnsType } from 'antd/es/table'
import {
  getOrganizations,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  getOrganizationUsers,
  type Organization
} from '@/api/organizations'
import OrgForm from './components/OrgForm'
import type { UserWithOrg } from '@/api/users'

const { Title } = Typography
const { DirectoryTree } = Tree

const OrgManagement: React.FC = () => {
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [treeData, setTreeData] = useState<DataNode[]>([])
  const [searchValue, setSearchValue] = useState('')
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([])
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null)
  const [orgUsers, setOrgUsers] = useState<UserWithOrg[]>([])
  const [userLoading, setUserLoading] = useState(false)

  // 模态框状态
  const [orgModalVisible, setOrgModalVisible] = useState(false)
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null)
  const [parentOrg, setParentOrg] = useState<Organization | null>(null)

  // 表单引用
  const orgFormRef = useRef<any>()

  // 将组织数据转换为树形结构
  const convertToTreeData = (orgs: Organization[]): DataNode[] => {
    const buildTree = (items: Organization[], parentId: string | null = null): DataNode[] => {
      return items
        .filter(item => item.parentId === parentId)
        .map(item => ({
          title: (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{item.name}</span>
              <Space>
                <Tag color={item.status === 'active' ? 'green' : 'red'}>
                  {item.status === 'active' ? '正常' : '禁用'}
                </Tag>
                <Button
                  type="text"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleAddChildOrg(item)
                  }}
                />
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleEditOrg(item)
                  }}
                />
                <Popconfirm
                  title="确定要删除这个组织吗？"
                  description="删除后不可恢复，该组织下的所有子组织和用户将被移除。"
                  onConfirm={(e) => {
                    e?.stopPropagation()
                    handleDeleteOrg(item)
                  }}
                  onCancel={(e) => e?.stopPropagation()}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={(e) => e.stopPropagation()}
                  />
                </Popconfirm>
              </Space>
            </div>
          ),
          key: item.id,
          data: item,
          children: buildTree(items, item.id),
          isLeaf: false
        }))
    }
    return buildTree(orgs)
  }

  // 获取组织列表
  const fetchOrganizations = async () => {
    try {
      const response = await getOrganizations()
      if (response.success) {
        setOrganizations(response.data)
        setTreeData(convertToTreeData(response.data))
      }
    } catch (error) {
      message.error('获取组织列表失败')
    }
  }

  // 获取组织下的用户
  const fetchOrgUsers = async (orgId: string) => {
    setUserLoading(true)
    try {
      const response = await getOrganizationUsers(orgId)
      if (response.success) {
        setOrgUsers(response.data.list)
      }
    } catch (error) {
      message.error('获取组织用户失败')
    } finally {
      setUserLoading(false)
    }
  }

  useEffect(() => {
    fetchOrganizations()
  }, [])

  // 树节点选择
  const handleTreeSelect = (selectedKeys: React.Key[], info: any) => {
    if (selectedKeys.length > 0) {
      const org = info.node.data
      setSelectedOrg(org)
      fetchOrgUsers(org.id)
    } else {
      setSelectedOrg(null)
      setOrgUsers([])
    }
  }

  // 树节点展开
  const handleTreeExpand = (expandedKeys: React.Key[]) => {
    setExpandedKeys(expandedKeys)
  }

  // 添加根组织
  const handleAddRootOrg = () => {
    setEditingOrg(null)
    setParentOrg(null)
    setOrgModalVisible(true)
  }

  // 添加子组织
  const handleAddChildOrg = (parent: Organization) => {
    setEditingOrg(null)
    setParentOrg(parent)
    setOrgModalVisible(true)
  }

  // 编辑组织
  const handleEditOrg = (org: Organization) => {
    setEditingOrg(org)
    setParentOrg(null)
    setOrgModalVisible(true)
  }

  // 删除组织
  const handleDeleteOrg = async (org: Organization) => {
    try {
      const response = await deleteOrganization(org.id)
      if (response.success) {
        message.success('删除组织成功')
        fetchOrganizations()
        if (selectedOrg?.id === org.id) {
          setSelectedOrg(null)
          setOrgUsers([])
        }
      }
    } catch (error) {
      message.error('删除组织失败')
    }
  }

  // 提交组织表单
  const handleOrgSubmit = async (values: any) => {
    try {
      let response
      if (editingOrg) {
        response = await updateOrganization(editingOrg.id, values)
      } else {
        const submitData = {
          ...values,
          parentId: parentOrg?.id || null
        }
        response = await createOrganization(submitData)
      }

      if (response.success) {
        message.success(editingOrg ? '更新组织成功' : '创建组织成功')
        setOrgModalVisible(false)
        fetchOrganizations()
      }
    } catch (error) {
      message.error(editingOrg ? '更新组织失败' : '创建组织失败')
    }
  }

  // 搜索过滤
  const onSearch = (value: string) => {
    setSearchValue(value)
    if (value) {
      const filteredOrgs = organizations.filter(org =>
        org.name.toLowerCase().includes(value.toLowerCase()) ||
        org.code.toLowerCase().includes(value.toLowerCase())
      )
      setTreeData(convertToTreeData(filteredOrgs))
    } else {
      setTreeData(convertToTreeData(organizations))
    }
  }

  // 用户表格列配置
  const userColumns: ColumnsType<UserWithOrg> = [
    {
      title: '用户名',
      dataIndex: 'username',
      width: 120
    },
    {
      title: '姓名',
      dataIndex: 'realName',
      width: 120
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      width: 200
    },
    {
      title: '手机',
      dataIndex: 'phone',
      width: 130
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (status) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {status === 'active' ? '正常' : '禁用'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 160,
      render: (date) => new Date(date).toLocaleString()
    }
  ]

  return (
    <div style={{ display: 'flex', gap: 16 }}>
      {/* 左侧组织树 */}
      <Card style={{ width: 400, flexShrink: 0 }}>
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Input
              placeholder="搜索组织"
              prefix={<SearchOutlined />}
              value={searchValue}
              onChange={(e) => onSearch(e.target.value)}
              style={{ width: 200 }}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchOrganizations} />
          </Space>
        </div>

        <div style={{ marginBottom: 16 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddRootOrg}>
            添加根组织
          </Button>
        </div>

        <DirectoryTree
          treeData={treeData}
          expandedKeys={expandedKeys}
          onExpand={handleTreeExpand}
          onSelect={handleTreeSelect}
          height={600}
          showLine
        />
      </Card>

      {/* 右侧详情 */}
      <Card style={{ flex: 1 }}>
        {selectedOrg ? (
          <div>
            <Title level={4}>
              <TeamOutlined style={{ marginRight: 8 }} />
              {selectedOrg.name} - 用户列表
            </Title>
            <Table
              columns={userColumns}
              dataSource={orgUsers}
              rowKey="id"
              loading={userLoading}
              pagination={false}
              scroll={{ y: 500 }}
              size="small"
            />
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '50px 0', color: '#999' }}>
            <TeamOutlined style={{ fontSize: 48, marginBottom: 16 }} />
            <div>请选择组织查看详情</div>
          </div>
        )}
      </Card>

      {/* 组织表单模态框 */}
      <Modal
        title={
          editingOrg
            ? '编辑组织'
            : parentOrg
              ? `添加子组织 - ${parentOrg.name}`
              : '添加根组织'
        }
        open={orgModalVisible}
        onCancel={() => setOrgModalVisible(false)}
        footer={null}
        width={600}
        destroyOnClose
      >
        <OrgForm
          ref={orgFormRef}
          org={editingOrg}
          parentOrg={parentOrg}
          onSubmit={handleOrgSubmit}
          onCancel={() => setOrgModalVisible(false)}
        />
      </Modal>
    </div>
  )
}

export default OrgManagement
