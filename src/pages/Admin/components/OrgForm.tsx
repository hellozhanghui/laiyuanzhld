import React, { forwardRef, useEffect } from 'react'
import { Form, Input, Select, Button, Space } from 'antd'
import type { Organization } from '@/api/organizations'

interface OrgFormProps {
  org?: Organization | null
  parentOrg?: Organization | null
  onSubmit: (values: any) => void
  onCancel: () => void
}

const OrgForm = forwardRef<any, OrgFormProps>(({
  org,
  parentOrg,
  onSubmit,
  onCancel
}, ref) => {
  const [form] = Form.useForm()

  useEffect(() => {
    if (org) {
      form.setFieldsValue({
        ...org
      })
    } else {
      form.resetFields()
      if (parentOrg) {
        // 如果有父组织，设置默认值
        form.setFieldsValue({
          status: 'active'
        })
      }
    }
  }, [org, parentOrg, form])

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
        label="组织名称"
        rules={[
          { required: true, message: '请输入组织名称' },
          { pattern: /^[\u4e00-\u9fa5a-zA-Z0-9\s]{2,50}$/, message: '组织名称只能包含中文、英文、数字和空格，长度2-50位' }
        ]}
      >
        <Input placeholder="请输入组织名称" />
      </Form.Item>

      <Form.Item
        name="code"
        label="组织编码"
        rules={[
          { required: true, message: '请输入组织编码' },
          { pattern: /^[A-Z0-9_]{2,20}$/, message: '组织编码只能包含大写字母、数字、下划线，长度2-20位' }
        ]}
      >
        <Input placeholder="请输入组织编码（如：COMPANY, DEPT001）" />
      </Form.Item>

      {parentOrg && (
        <Form.Item label="上级组织">
          <div style={{ padding: '8px 12px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
            <strong>{parentOrg.name}</strong> ({parentOrg.code})
          </div>
        </Form.Item>
      )}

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
            {org ? '更新' : '创建'}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  )
})

OrgForm.displayName = 'OrgForm'

export default OrgForm
