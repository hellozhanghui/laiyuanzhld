import React, { forwardRef, useEffect } from 'react'
import { Form, Input, Select, Button, Space } from 'antd'
import type { UserWithOrg } from '@/api/users'
import type { Organization } from '@/api/organizations'

interface UserFormProps {
  user?: UserWithOrg | null
  organizations: Organization[]
  onSubmit: (values: any) => void
  onCancel: () => void
}

const UserForm = forwardRef<any, UserFormProps>(({
  user,
  organizations,
  onSubmit,
  onCancel
}, ref) => {
  const [form] = Form.useForm()

  useEffect(() => {
    if (user) {
      form.setFieldsValue({
        ...user,
        password: undefined // 编辑时不显示密码
      })
    } else {
      form.resetFields()
    }
  }, [user, form])

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      onSubmit(values)
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  // 暴露方法给父组件
  React.useImperativeHandle(ref, () => ({
    submit: handleSubmit
  }))

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
    >
      <Form.Item
        name="username"
        label="用户名"
        rules={[
          { required: true, message: '请输入用户名' },
          { pattern: /^[a-zA-Z0-9_]{3,20}$/, message: '用户名只能包含字母、数字、下划线，长度3-20位' }
        ]}
      >
        <Input placeholder="请输入用户名" disabled={!!user} />
      </Form.Item>

      {!user && (
        <Form.Item
          name="password"
          label="密码"
          rules={[
            { required: true, message: '请输入密码' },
            { min: 6, message: '密码长度不能少于6位' }
          ]}
        >
          <Input.Password placeholder="请输入密码" />
        </Form.Item>
      )}

      <Form.Item
        name="realName"
        label="姓名"
        rules={[
          { required: true, message: '请输入姓名' },
          { pattern: /^[\u4e00-\u9fa5a-zA-Z\s]{2,20}$/, message: '姓名只能包含中文、英文和空格，长度2-20位' }
        ]}
      >
        <Input placeholder="请输入真实姓名" />
      </Form.Item>

      <Form.Item
        name="email"
        label="邮箱"
        rules={[
          { type: 'email', message: '请输入正确的邮箱格式' }
        ]}
      >
        <Input placeholder="请输入邮箱地址" />
      </Form.Item>

      <Form.Item
        name="phone"
        label="手机号码"
        rules={[
          { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码' }
        ]}
      >
        <Input placeholder="请输入手机号码" />
      </Form.Item>

      <Form.Item
        name="orgId"
        label="所属组织"
        rules={[
          { required: true, message: '请选择所属组织' }
        ]}
      >
        <Select
          placeholder="请选择所属组织"
          showSearch
          optionFilterProp="children"
        >
          {organizations.map(org => (
            <Select.Option key={org.id} value={org.id}>
              {org.name}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item
        name="status"
        label="状态"
        rules={[
          { required: true, message: '请选择状态' }
        ]}
        initialValue="active"
      >
        <Select placeholder="请选择状态">
          <Select.Option value="active">正常</Select.Option>
          <Select.Option value="inactive">禁用</Select.Option>
        </Select>
      </Form.Item>

      <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
        <Space>
          <Button onClick={onCancel}>
            取消
          </Button>
          <Button type="primary" htmlType="submit">
            {user ? '更新' : '创建'}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  )
})

UserForm.displayName = 'UserForm'

export default UserForm
