import http from './http'

export interface TableStructure {
  structure: Array<{
    cid: number
    name: string
    type: string
    notnull: number
    dflt_value: any
    pk: number
  }>
  indexes: Array<{
    seq: number
    name: string
    unique: number
    origin: string
    partial: number
  }>
  foreignKeys: Array<{
    id: number
    seq: number
    table: string
    from: string
    to: string
    on_update: string
    on_delete: string
    match: string
  }>
}

export interface TableData {
  records: any[]
  total: number
  page: number
  size: number
  totalPages: number
}

export interface DatabaseStats {
  tables: Array<{
    name: string
    count: number
  }>
  totalTables: number
  totalRecords: number
  databaseSize: number
}

export interface BackupInfo {
  name: string
  path: string
  size: number
  created: string
  modified: string
}

export interface QueryResult {
  type: 'query' | 'execute'
  data?: any[]
  changes?: number
  lastID?: number
}

export const DatabaseAPI = {
  // 获取所有表名
  getTables() {
    return http.get<string[]>('/database/tables')
  },

  // 获取表结构信息
  getTableStructure(tableName: string) {
    return http.get<TableStructure>(`/database/tables/${tableName}/structure`)
  },

  // 获取表数据
  getTableData(
    tableName: string,
    params: {
      page?: number
      size?: number
      search?: string
      sortBy?: string
      sortOrder?: 'ASC' | 'DESC'
    } = {}
  ) {
    return http.get<TableData>(`/database/tables/${tableName}/data`, { params })
  },

  // 执行SQL查询
  executeQuery(sql: string, params: any[] = []) {
    return http.post<QueryResult>('/database/query', { sql, params })
  },

  // 获取数据库统计信息
  getDatabaseStats() {
    return http.get<DatabaseStats>('/database/stats')
  },

  // 备份数据库
  backupDatabase() {
    return http.post<{
      backupPath: string
      timestamp: string
    }>('/database/backup')
  },

  // 获取备份列表
  getBackups() {
    return http.get<BackupInfo[]>('/database/backups')
  },

  // 恢复数据库
  restoreDatabase(backupName: string) {
    return http.post<{
      restoredFrom: string
      currentBackup: string
      timestamp: string
    }>('/database/restore', { backupName })
  },

  // 删除备份
  deleteBackup(backupName: string) {
    return http.delete(`/database/backups/${backupName}`)
  },

  // 优化数据库
  optimizeDatabase() {
    return http.post('/database/optimize')
  },

  // 获取数据库健康状态
  getDatabaseHealth() {
    return http.get<{
      fileSize: number
      fileSizeMB: string
      tableCount: number
      totalRecords: number
      lastModified: string
      createdAt: string
    }>('/database/health')
  }
}

export default DatabaseAPI
