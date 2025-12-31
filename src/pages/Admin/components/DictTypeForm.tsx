import React, { forwardRef, useEffect } from 'react'
import { Form, Input } from 'antd'
import type { DictType } from '@/api/dict'

interface DictTypeFormProps {
  dictType?: DictType | null
  onSubmit: (values: any) => void
  onCancel: () => void
}

const DictTypeForm = forwardRef<any, DictTypeFormProps>(({
  dictType,
  onSubmit
}, ref) => {
  const [form] = Form.useForm()

  useEffect(() => {
    if (dictType) {
      form.setFieldsValue({
        ...dictType
      })
    } else {
      form.resetFields()
    }
  }, [dictType, form])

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
        name="code"
        label="字典编码"
        rules={[
          { required: true, message: '请输入字典编码' },
          { pattern: /^[A-Z0-9_]{2,20}$/, message: '字典编码只能包含大写字母、数字、下划线，长度2-20位' }
        ]}
      >
        <Input placeholder="请输入字典编码（如：DEVICE_TYPE, ALARM_LEVEL）" />
      </Form.Item>

      <Form.Item
        name="name"
        label="字典名称"
        rules={[
          { required: true, message: '请输入字典名称' },
          { pattern: /^[\u4e00-\u9fa5a-zA-Z0-9\s]{2,50}$/, message: '字典名称只能包含中文、英文、数字和空格，长度2-50位' }
        ]}
      >
        <Input placeholder="请输入字典名称" />
      </Form.Item>

      <Form.Item
        name="description"
        label="描述"
        rules={[
          { max: 200, message: '描述不能超过200个字符' }
        ]}
      >
        <Input.TextArea
          placeholder="请输入字典描述（可选）"
          rows={4}
          showCount
          maxLength={200}
        />
      </Form.Item>
    </Form>
  )
})

DictTypeForm.displayName = 'DictTypeForm'

export default DictTypeForm
