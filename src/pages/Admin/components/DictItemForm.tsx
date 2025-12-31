import React, { forwardRef, useEffect } from 'react'
import { Form, Input, Select, InputNumber } from 'antd'
import type { DictItem, DictType } from '@/api/dict'

interface DictItemFormProps {
  dictItem?: DictItem | null
  dictTypes: DictType[]
  onSubmit: (values: any) => void
  onCancel: () => void
}

const DictItemForm = forwardRef<any, DictItemFormProps>(({
  dictItem,
  dictTypes,
  onSubmit
}, ref) => {
  const [form] = Form.useForm()

  useEffect(() => {
    if (dictItem) {
      form.setFieldsValue({
        ...dictItem
      })
    } else {
      form.resetFields()
      form.setFieldsValue({
        status: 'active',
        sort: 0
      })
    }
  }, [dictItem, form])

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
        name="typeId"
        label="字典类型"
        rules={[
          { required: true, message: '请选择字典类型' }
        ]}
      >
        <Select
          placeholder="请选择字典类型"
          showSearch
          optionFilterProp="children"
        >
          {dictTypes.map(type => (
            <Select.Option key={type.id} value={type.id}>
              {type.name} ({type.code})
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item
        name="code"
        label="字典编码"
        rules={[
          { required: true, message: '请输入字典编码' },
          { pattern: /^[A-Z0-9_]{1,30}$/, message: '字典编码只能包含大写字母、数字、下划线，长度1-30位' }
        ]}
      >
        <Input placeholder="请输入字典编码" />
      </Form.Item>

      <Form.Item
        name="name"
        label="字典名称"
        rules={[
          { required: true, message: '请输入字典名称' },
          { pattern: /^[\u4e00-\u9fa5a-zA-Z0-9\s]{1,50}$/, message: '字典名称只能包含中文、英文、数字和空格，长度1-50位' }
        ]}
      >
        <Input placeholder="请输入字典名称" />
      </Form.Item>

      <Form.Item
        name="value"
        label="字典值"
        rules={[
          { max: 100, message: '字典值不能超过100个字符' }
        ]}
      >
        <Input placeholder="请输入字典值（可选）" />
      </Form.Item>

      <Form.Item
        name="sort"
        label="排序"
        rules={[
          { required: true, message: '请输入排序值' }
        ]}
        initialValue={0}
      >
        <InputNumber
          placeholder="请输入排序值"
          min={0}
          max={9999}
          style={{ width: '100%' }}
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
    </Form>
  )
})

DictItemForm.displayName = 'DictItemForm'

export default DictItemForm
