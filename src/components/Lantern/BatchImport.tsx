import React, { useState } from 'react'
import {
  Modal,
  Upload,
  Button,
  Table,
  message,
  Progress,
  Space,
  Tag,
  Card,
  Row,
  Col,
  Statistic
} from 'antd'
import {
  UploadOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons'
import * as XLSX from 'xlsx'
import LanternAPI from '@/api/lanternbak11111'

interface ImportData {
  device_id?: string
  name: string
  road_id: string
  road_name: string
  location?: string
  lat: number
  lng: number
  cloud_status: 'online' | 'offline' | 'fault'
  local_status: 'online' | 'offline' | 'fault'
}

interface ImportResult {
  success: number
  failed: number
  errors: string[]
}

const BatchImport: React.FC = () => {
  const [visible, setVisible] = useState(false)
  const [importData, setImportData] = useState<ImportData[]>([])
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [progress, setProgress] = useState(0)

  // 下载模板
  const downloadTemplate = () => {
    const templateData = [
      {
        '设备ID': 'ctrl_dev_001',
        '控制器名称': '控制器001',
        '道路ID': 'road_001',
        '道路名称': '迎宾大道',
        '位置': '迎宾大道',
        '经度': 116.4074,
        '纬度': 39.9042,
        '云端状态': 'online',
        '本地状态': 'online'
      }
    ]

    const ws = XLSX.utils.json_to_sheet(templateData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '设备管理_控制器导入模板')
    XLSX.writeFile(wb, '设备管理_控制器导入模板.xlsx')
    message.success('模板下载成功')
  }

  // 解析Excel文件（支持多种经纬度列名与合并列）
  const parseExcel = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)

        const toNumber = (v: any): number => {
          if (v === undefined || v === null) return NaN
          if (typeof v === 'number') return v
          let s = String(v).trim()
          if (!s) return NaN
          // 统一全角/中文标点
          s = s.replace(/[，；；、]/g, ',')
          // 去方向字母，记录符号
          let sign = 1
          if (/^[SW南西]/i.test(s)) sign = -1
          s = s.replace(/[NSEW南北东西]/gi, '')
          // 替换度分秒为分隔
          s = s.replace(/[°º]/g, ' ').replace(/[′']/g, ' ').replace(/[″"]/g, ' ')
          // 若存在单个逗号且无空格，可能是小数分隔，替换为点
          if (!/\s/.test(s) && (s.match(/,/g)?.length === 1)) s = s.replace(',', '.')
          // 先尝试普通小数
          const mDec = s.match(/-?\d+(?:\.\d+)?/)
          if (mDec) return sign * parseFloat(mDec[0])
          // 尝试DMS格式：d m s
          const parts = s.split(/[\s,]+/).filter(Boolean)
          if (parts.length >= 1) {
            const d = parseFloat(parts[0])
            const m = parts.length >= 2 ? parseFloat(parts[1]) : 0
            const sec = parts.length >= 3 ? parseFloat(parts[2]) : 0
            if (!isNaN(d)) {
              const val = Math.abs(d) + (isNaN(m) ? 0 : m / 60) + (isNaN(sec) ? 0 : sec / 3600)
              return sign * (d < 0 ? -val : val)
            }
          }
          return NaN
        }

        const parsedData: ImportData[] = jsonData.map((row: any, index: number) => {
          // 规范化表头与模糊匹配
          const entries = Object.entries(row || {})
          const normalizedMap: Record<string, any> = {}
          const normalizeKey = (k: any) => String(k)
            .replace(/[\uFEFF\r\n\t]/g, '')
            .replace(/\s+/g, '')
            .replace(/[()（）]/g, '')
            .toLowerCase()
          for (const [k, v] of entries) {
            normalizedMap[normalizeKey(k)] = v
          }

          // 通用取值方法（先精确匹配，再规范化匹配，最后模糊正则）
          const getVal = (keys: string[], fuzzyRegs?: RegExp[]): any => {
            // 1) 原始精确
            for (const k of keys) {
              if (row[k] !== undefined && row[k] !== null && String(row[k]).toString().trim() !== '') return row[k]
            }
            // 2) 规范化等值
            const normKeys = keys.map(k => normalizeKey(k))
            for (const nk of Object.keys(normalizedMap)) {
              if (normKeys.includes(nk)) {
                const val = normalizedMap[nk]
                if (val !== undefined && val !== null && String(val).toString().trim() !== '') return val
              }
            }
            // 3) 模糊匹配（如“纬度(°)”或“  纬  度  ”）
            if (fuzzyRegs && fuzzyRegs.length) {
              for (const nk of Object.keys(normalizedMap)) {
                if (fuzzyRegs.some(r => r.test(nk))) {
                  const val = normalizedMap[nk]
                  if (val !== undefined && val !== null && String(val).toString().trim() !== '') return val
                }
              }
            }
            return undefined
          }

          // 支持经纬度多种列名与合并列
          let latRaw: any = getVal(['纬度', 'latitude', 'lat', 'Y', 'y'], [/纬度/, /latitude/, /\blat\b/])
          let lngRaw: any = getVal(['经度', 'longitude', 'lng', 'LON', 'X', 'x'], [/经度/, /longitude/, /\blng\b/, /\blon\b/])
          const combined = getVal(['经纬度', '坐标', 'coord', 'coordinates'])
          if ((latRaw === undefined || lngRaw === undefined) && combined !== undefined) {
            const text = String(combined).replace(/；|，/g, ',').replace(/\s+/g, ' ').trim()
            // 支持 "lng,lat" 或 "lat,lng" 两种顺序，若第一项绝对值>90 则认为是经度在前
            const parts = text.split(/[ ,]+/).filter(Boolean)
            if (parts.length >= 2) {
              const n0 = parseFloat(parts[0])
              const n1 = parseFloat(parts[1])
              if (!isNaN(n0) && !isNaN(n1)) {
                if (Math.abs(n0) > 90) { // 经度在前
                  lngRaw = lngRaw ?? n0
                  latRaw = latRaw ?? n1
                } else if (Math.abs(n1) > 90) { // 纬度在前（极少数格式）
                  latRaw = latRaw ?? n0
                  lngRaw = lngRaw ?? n1
                } else {
                  // 默认按 lat,lng 解析
                  latRaw = latRaw ?? n0
                  lngRaw = lngRaw ?? n1
                }
              }
            }
          }

          const latNum = toNumber(latRaw)
          const lngNum = toNumber(lngRaw)

          return {
            device_id: (getVal(['设备ID', 'device_id', 'id']) || ''),
            name: (getVal(['控制器名称', '名称', '设备名称', 'name']) || `控制器_${index + 1}`),
            road_id: (getVal(['道路ID', 'road_id']) || `road_${index + 1}`),
            road_name: (getVal(['道路名称', '街道名称', 'location', 'road_name']) || '未知道路'),
            location: (getVal(['位置', 'location']) || getVal(['道路名称', 'road_name'])),
            lat: isNaN(latNum) ? 0 : latNum,
            lng: isNaN(lngNum) ? 0 : lngNum,
            cloud_status: (getVal(['云端状态', 'cloud_status']) || 'offline'),
            local_status: (getVal(['本地状态', 'local_status']) || 'offline')
          } as ImportData
        })

        setImportData(parsedData)
        message.success(`成功解析 ${parsedData.length} 条数据`)
      } catch (error) {
        message.error('文件解析失败，请检查文件格式')
      }
    }
    reader.readAsArrayBuffer(file)
  }

  // 验证数据
  const validateData = (data: ImportData[]): string[] => {
    const errors: string[] = []

    data.forEach((item, index) => {
      // 设备ID可选，但如果填写则需要是字符串
      if (item.device_id && typeof item.device_id !== 'string') {
        errors.push(`第${index + 1}行：设备ID格式错误`)
      }
      if (!item.name) errors.push(`第${index + 1}行：控制器名称不能为空`)
      if (!item.road_id) errors.push(`第${index + 1}行：道路ID不能为空`)
      if (!item.road_name) errors.push(`第${index + 1}行：道路名称不能为空`)
      if (isNaN(item.lat) || isNaN(item.lng)) errors.push(`第${index + 1}行：经纬度格式错误`)
      if ((!isNaN(item.lat) && isNaN(item.lng)) || (isNaN(item.lat) && !isNaN(item.lng))) {
        errors.push(`第${index + 1}行：经纬度必须成对填写（缺少其中一个）`)
      }
      if (!['online', 'offline', 'fault'].includes(item.cloud_status)) {
        errors.push(`第${index + 1}行：云端状态必须是online/offline/fault`)
      }
    })

    return errors
  }

  // 批量导入
  const handleImport = async () => {
    if (importData.length === 0) {
      message.warning('请先上传数据文件')
      return
    }

    const errors = validateData(importData)
    if (errors.length > 0) {
      message.error(`数据验证失败：${errors.join('; ')}`)
      return
    }

    setImporting(true)
    setProgress(0)
    const result: ImportResult = { success: 0, failed: 0, errors: [] }

    try {
      for (let i = 0; i < importData.length; i++) {
        const item = importData[i]

        try {
          // 仅导入控制器
          await LanternAPI.saveController({
            id: item.device_id && item.device_id.trim() ? item.device_id.trim() : `ctrl_${Date.now()}_${i}`,
            name: item.name,
            road_id: item.road_id,
            road_name: item.road_name,
            location: item.location || item.road_name,
            lat: item.lat,
            lng: item.lng,
            cloud_status: item.cloud_status,
            local_status: item.local_status
          })

          result.success++
        } catch (error) {
          result.failed++
          result.errors.push(`第${i + 1}行导入失败：${error}`)
        }

        setProgress(Math.round(((i + 1) / importData.length) * 100))
      }

      setImportResult(result)
      message.success(`导入完成：成功 ${result.success} 条，失败 ${result.failed} 条`)
    } catch (error) {
      message.error('导入过程中发生错误')
    } finally {
      setImporting(false)
    }
  }

  const columns = [
    {
      title: '设备ID',
      dataIndex: 'device_id',
      key: 'device_id',
    },
    {
      title: '控制器名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '道路名称',
      dataIndex: 'road_name',
      key: 'road_name',
    },
    {
      title: '位置',
      dataIndex: 'location',
      key: 'location',
    },
    {
      title: '纬度',
      dataIndex: 'lat',
      key: 'lat',
      render: (v: number) => (v === 0 || isNaN(v as any)) ? '' : v
    },
    {
      title: '经度',
      dataIndex: 'lng',
      key: 'lng',
      render: (v: number) => (v === 0 || isNaN(v as any)) ? '' : v
    },
    {
      title: '云端状态',
      dataIndex: 'cloud_status',
      key: 'cloud_status',
      render: (status: string) => (
        <Tag color={status === 'online' ? 'green' : status === 'fault' ? 'red' : 'default'}>
          {status}
        </Tag>
      )
    },
    {
      title: '本地状态',
      dataIndex: 'local_status',
      key: 'local_status',
      render: (status: string) => (
        <Tag color={status === 'online' ? 'green' : status === 'fault' ? 'red' : 'default'}>
          {status}
        </Tag>
      )
    }
  ]

  return (
    <>
      <Button
        type="primary"
        icon={<UploadOutlined />}
        onClick={() => setVisible(true)}
      >
        批量导入
      </Button>

      <Modal
        title="批量导入控制器"
        open={visible}
        onCancel={() => setVisible(false)}
        width={1000}
        footer={[
          <Button key="download" icon={<DownloadOutlined />} onClick={downloadTemplate}>
            下载模板
          </Button>,
          <Button key="import" type="primary" loading={importing} onClick={handleImport}>
            开始导入
          </Button>
        ]}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Card>
            <Upload
              accept=".xlsx,.xls"
              showUploadList={false}
              beforeUpload={(file) => {
                parseExcel(file)
                return false
              }}
            >
              <Button icon={<FileExcelOutlined />}>
                选择Excel文件
              </Button>
            </Upload>
            <div style={{ marginTop: 8, color: '#666' }}>
              支持 .xlsx 和 .xls 格式，请先下载模板文件（仅控制器信息）
            </div>
          </Card>

          {importing && (
            <Card>
              <Progress percent={progress} status="active" />
              <div style={{ textAlign: 'center', marginTop: 8 }}>
                正在导入数据...
              </div>
            </Card>
          )}

          {importResult && (
            <Card>
              <Row gutter={16}>
                <Col span={8}>
                  <Statistic
                    title="成功导入"
                    value={importResult.success}
                    valueStyle={{ color: '#3f8600' }}
                    prefix={<CheckCircleOutlined />}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="导入失败"
                    value={importResult.failed}
                    valueStyle={{ color: '#cf1322' }}
                    prefix={<ExclamationCircleOutlined />}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="总数据"
                    value={importData.length}
                    prefix={<FileExcelOutlined />}
                  />
                </Col>
              </Row>
            </Card>
          )}

          {importData.length > 0 && (
            <Card title="预览数据">
              <Table
                columns={columns}
                dataSource={importData}
                rowKey={(_, index) => index?.toString() || ''}
                pagination={{ pageSize: 5 }}
                size="small"
              />
            </Card>
          )}
        </Space>
      </Modal>
    </>
  )
}

export default BatchImport
