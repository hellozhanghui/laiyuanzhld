import React, { forwardRef, useEffect } from 'react'
import { Form, Input, Select, Button, Space } from 'antd'
import type { Role } from '@/api/permissions'

interface RoleFormProps {
  role?: Role | null
  onSubmit: (values: any) => void
  onCancel: () => void
}

const RoleForm = forwardRef<any, RoleFormProps>(({
  role,
  onSubmit,
  onCancel
}, ref) => {
  const [form] = Form.useForm()

  useEffect(() => {
    if (role) {
      form.setFieldsValue({
        ...role
      })
    } else {
      form.resetFields()
    }
  }, [role, form])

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
        name="name"
        label="角色名称"
        rules={[
          { required: true, message: '请输入角色名称' },
          { pattern: /^[a-zA-Z0-9_\u4e00-\u9fa5]{2,20}$/, message: '角色名称只能包含中文、英文、数字、下划线，长度2-20位' }
        ]}
      >
        <Input placeholder="请输入角色名称" />
      </Form.Item>

      <Form.Item
        name="description"
        label="角色描述"
        rules={[
          { required: true, message: '请输入角色描述' },
          { max: 200, message: '描述不能超过200个字符' }
        ]}
      >
        <Input.TextArea
          placeholder="请输入角色描述"
          rows={4}
          showCount
          maxLength={200}
        />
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
            {role ? '更新' : '创建'}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  )
})

RoleForm.displayName = 'RoleForm'

export default RoleForm
