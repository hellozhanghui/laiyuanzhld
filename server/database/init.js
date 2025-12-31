import path from 'path'
import sqlite3 from 'sqlite3'
import { fileURLToPath } from 'url'
import { getChinaTimeISO } from '../utils/timezone.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const dbPath = path.join(__dirname, '..', 'data', 'laiyuanzhld.db')

export const db = new sqlite3.Database(dbPath)

db.serialize(() => {
  db.run('PRAGMA foreign_keys = ON')
})

export async function initDatabase() {
  await runAsync(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE,
    password TEXT,
    realName TEXT,
    email TEXT,
    phone TEXT,
    status TEXT DEFAULT 'active',
    orgId TEXT,
    orgName TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  // 提供给 dashboard 的最小表
  await runAsync(`CREATE TABLE IF NOT EXISTS devices (
    id TEXT PRIMARY KEY,
    name TEXT,
    code TEXT UNIQUE,
    status TEXT DEFAULT 'offline',
    type TEXT,
    online INTEGER DEFAULT 0,
    latitude REAL,
    longitude REAL,
    address TEXT,
    orgId TEXT,
    orgName TEXT,
    properties TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  // 兼容已有数据库：补齐缺失列（SQLite 不支持 IF NOT EXISTS for column，尝试添加并忽略错误）
  try { await runAsync(`ALTER TABLE devices ADD COLUMN type TEXT`) } catch (e) {}
  try { await runAsync(`ALTER TABLE devices ADD COLUMN online INTEGER DEFAULT 0`) } catch (e) {}
  try { await runAsync(`ALTER TABLE devices ADD COLUMN properties TEXT`) } catch (e) {}

  await runAsync(`CREATE TABLE IF NOT EXISTS alarms (
    id TEXT PRIMARY KEY,
    title TEXT,
    message TEXT,
    level TEXT,
    category TEXT,
    deviceId TEXT,
    acknowledged INTEGER DEFAULT 0,
    resolved INTEGER DEFAULT 0,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS work_orders (
    id TEXT PRIMARY KEY,
    title TEXT,
    description TEXT,
    type TEXT,
    priority TEXT,
    status TEXT DEFAULT 'pending',
    assigneeId TEXT,
    creatorId TEXT,
    deviceId TEXT,
    orgId TEXT,
    dueAt TEXT,
    completedAt TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  // 兼容已有数据库：补充工单缺少的字段
  try { await runAsync(`ALTER TABLE work_orders ADD COLUMN creatorId TEXT`) } catch (e) {}
  try { await runAsync(`ALTER TABLE work_orders ADD COLUMN dueAt TEXT`) } catch (e) {}
  try { await runAsync(`ALTER TABLE work_orders ADD COLUMN completedAt TEXT`) } catch (e) {}

  // 迎宾灯笼相关表（与 /api/lantern 路由匹配）
  await runAsync(`CREATE TABLE IF NOT EXISTS roads (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    area_id TEXT,
    direction TEXT CHECK(direction IN ('N','S','E','W')),
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS lantern_controllers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    road_id TEXT,
    road_name TEXT,
    lat REAL,
    lng REAL,
    cloud_status TEXT DEFAULT 'offline' CHECK(cloud_status IN ('online','offline','fault')),
    local_status TEXT DEFAULT 'offline' CHECK(local_status IN ('online','offline','fault')),
    last_online_at TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS poles (
    id TEXT PRIMARY KEY,
    road_id TEXT NOT NULL,
    controller_id TEXT,
    pole_no INTEGER NOT NULL,
    side TEXT NOT NULL CHECK(side IN ('N','S','E','W')),
    lat REAL,
    lng REAL,
    status TEXT DEFAULT 'normal' CHECK(status IN ('normal','offline','fault')),
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS controller_pole_bindings (
    id TEXT PRIMARY KEY,
    controller_id TEXT NOT NULL,
    pole_id TEXT NOT NULL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(controller_id, pole_id)
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS controller_logs (
    id TEXT PRIMARY KEY,
    controller_id TEXT NOT NULL,
    at TEXT DEFAULT CURRENT_TIMESTAMP,
    action TEXT NOT NULL CHECK(action IN ('on','off')),
    operator TEXT,
    response_ms INTEGER,
    result TEXT
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS lantern_groups (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT CHECK(type IN ('area','road','landscape','custom')),
    description TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive')),
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS lantern_group_poles (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    pole_id TEXT NOT NULL,
    UNIQUE(group_id, pole_id)
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS lantern_schedules (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive')),
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS lantern_schedule_rules (
    id TEXT PRIMARY KEY,
    schedule_id TEXT NOT NULL,
    type TEXT CHECK(type IN ('daily','weekly','holiday','custom')),
    start_time TEXT,
    end_time TEXT,
    brightness INTEGER,
    color TEXT,
    enabled INTEGER DEFAULT 1,
    days_of_week TEXT,
    start_date TEXT,
    end_date TEXT,
    description TEXT
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS lantern_scenes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    on_strategy TEXT,
    off_strategy TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive')),
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)


  // 第三方API数据导入相关表
  await runAsync(`CREATE TABLE IF NOT EXISTS third_party_config (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
    name TEXT NOT NULL,
    base_url TEXT NOT NULL,
    api_key TEXT,
    secret_key TEXT,
    auth_type TEXT DEFAULT 'api_key',
    enabled INTEGER DEFAULT 0,
    sync_interval INTEGER DEFAULT 3600000,
    last_sync_time TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS sync_logs (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
    sync_type TEXT NOT NULL,
    action TEXT NOT NULL,
    status TEXT NOT NULL,
    message TEXT,
    total_count INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    duration INTEGER DEFAULT 0,
    error_details TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS data_mappings (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
    source_table TEXT NOT NULL,
    source_field TEXT NOT NULL,
    target_table TEXT NOT NULL,
    target_field TEXT NOT NULL,
    mapping_type TEXT DEFAULT 'direct',
    transform_rule TEXT,
    enabled INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  // 为第三方数据导入相关表创建索引
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_sync_logs_type ON sync_logs(sync_type)`) } catch (e) {}
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_sync_logs_status ON sync_logs(status)`) } catch (e) {}
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_sync_logs_created ON sync_logs(created_at DESC)`) } catch (e) {}
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_data_mappings_source ON data_mappings(source_table, source_field)`) } catch (e) {}
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_data_mappings_target ON data_mappings(target_table, target_field)`) } catch (e) {}

  // 权限管理相关表
  await runAsync(`CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS permissions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    module TEXT DEFAULT 'general',
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS user_roles (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    roleId TEXT NOT NULL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (roleId) REFERENCES roles (id) ON DELETE CASCADE,
    UNIQUE(userId, roleId)
  )`)

  await runAsync(`CREATE TABLE IF NOT EXISTS role_permissions (
    id TEXT PRIMARY KEY,
    roleId TEXT NOT NULL,
    permissionId TEXT NOT NULL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (roleId) REFERENCES roles (id) ON DELETE CASCADE,
    FOREIGN KEY (permissionId) REFERENCES permissions (id) ON DELETE CASCADE,
    UNIQUE(roleId, permissionId)
  )`)

  // 日志管理相关表
  await runAsync(`CREATE TABLE IF NOT EXISTS logs (
    id TEXT PRIMARY KEY,
    userId TEXT,
    username TEXT,
    action TEXT,
    module TEXT,
    level TEXT DEFAULT 'info',
    description TEXT,
    details TEXT,
    ip TEXT,
    userAgent TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  await runAsync(`CREATE INDEX IF NOT EXISTS idx_logs_created ON logs(createdAt DESC)`)
  await runAsync(`CREATE INDEX IF NOT EXISTS idx_logs_module ON logs(module)`)
  await runAsync(`CREATE INDEX IF NOT EXISTS idx_logs_level ON logs(level)`)

  // 通知管理相关表
  await runAsync(`CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    type TEXT DEFAULT 'info' CHECK(type IN ('success','warning','error','info')),
    isRead INTEGER DEFAULT 0,
    createTime TEXT DEFAULT CURRENT_TIMESTAMP,
    deviceId TEXT,
    deviceName TEXT,
    userId TEXT NOT NULL,
    userName TEXT NOT NULL,
    category TEXT,
    priority TEXT DEFAULT 'medium' CHECK(priority IN ('low','medium','high','urgent')),
    actionUrl TEXT,
    metadata TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
  )`)

  // 为通知表创建索引
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(userId)`) } catch (e) {}
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_notifications_isRead ON notifications(isRead)`) } catch (e) {}
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type)`) } catch (e) {}
  try { await runAsync(`CREATE INDEX IF NOT EXISTS idx_notifications_createTime ON notifications(createTime DESC)`) } catch (e) {}

  // 初始化基础权限数据
  try {
    // 插入超级管理员角色
    await runAsync(`INSERT OR IGNORE INTO roles (id, name, code, description, status) VALUES
      ('1', '超级管理员', 'super_admin', '系统超级管理员，拥有所有权限', 'active'),
      ('2', '管理员', 'admin', '系统管理员', 'active'),
      ('3', '普通用户', 'user', '普通用户', 'active')`)

    // 清空旧权限数据 (确保ID和Code符合新规范)
    await runAsync('DELETE FROM role_permissions')
    await runAsync('DELETE FROM permissions')

    // 插入基础权限
    await runAsync(`INSERT OR IGNORE INTO permissions (id, name, code, description, module, status) VALUES
      ('perm_dashboard_view', '仪表板查看', 'dashboard:view', '查看仪表板数据', 'dashboard', 'active'),

      ('perm_users_view', '用户列表', 'users:view', '查看用户列表', 'users', 'active'),
      ('perm_users_create', '创建用户', 'users:create', '创建新用户', 'users', 'active'),
      ('perm_users_edit', '编辑用户', 'users:edit', '编辑用户信息', 'users', 'active'),
      ('perm_users_delete', '删除用户', 'users:delete', '删除用户', 'users', 'active'),
      ('perm_users_reset_pwd', '重置密码', 'users:reset_password', '重置用户密码', 'users', 'active'),
      ('perm_users_status', '状态修改', 'users:status', '修改用户状态', 'users', 'active'),
      ('perm_users_assign_role', '分配角色', 'users:assign_role', '为用户分配角色', 'users', 'active'),

      ('perm_roles_view', '角色列表', 'roles:view', '查看角色列表', 'roles', 'active'),
      ('perm_roles_create', '创建角色', 'roles:create', '创建新角色', 'roles', 'active'),
      ('perm_roles_edit', '编辑角色', 'roles:edit', '编辑角色信息', 'roles', 'active'),
      ('perm_roles_delete', '删除角色', 'roles:delete', '删除角色', 'roles', 'active'),
      ('perm_roles_assign_perm', '分配权限', 'roles:assign_permission', '为角色分配权限', 'roles', 'active'),

      ('perm_permissions_view', '权限列表', 'permissions:view', '查看权限列表', 'permissions', 'active'),

      ('perm_orgs_view', '组织列表', 'orgs:view', '查看组织列表', 'orgs', 'active'),
      ('perm_orgs_create', '创建组织', 'orgs:create', '创建新组织', 'orgs', 'active'),
      ('perm_orgs_edit', '编辑组织', 'orgs:edit', '编辑组织信息', 'orgs', 'active'),
      ('perm_orgs_delete', '删除组织', 'orgs:delete', '删除组织', 'orgs', 'active'),

      ('perm_dict_view', '字典列表', 'dict:view', '查看字典列表', 'dict', 'active'),
      ('perm_dict_create', '创建字典', 'dict:create', '创建新字典', 'dict', 'active'),
      ('perm_dict_edit', '编辑字典', 'dict:edit', '编辑字典信息', 'dict', 'active'),
      ('perm_dict_delete', '删除字典', 'dict:delete', '删除字典', 'dict', 'active'),

      ('perm_logs_view', '日志列表', 'logs:view', '查看操作日志', 'logs', 'active'),
      ('perm_logs_clear', '清空日志', 'logs:clear', '清空操作日志', 'logs', 'active'),

      ('perm_third_party_view', '第三方配置查看', 'third_party:view', '查看第三方配置', 'third_party', 'active'),
      ('perm_third_party_edit', '第三方配置编辑', 'third_party:edit', '编辑第三方配置', 'third_party', 'active'),
      ('perm_third_party_sync', '第三方数据同步', 'third_party:sync', '执行数据同步', 'third_party', 'active'),

      ('perm_database_view', '数据库查看', 'database:view', '查看数据库信息', 'database', 'active'),
      ('perm_database_backup', '数据库备份', 'database:backup', '备份数据库', 'database', 'active'),
      ('perm_database_restore', '数据库恢复', 'database:restore', '恢复数据库', 'database', 'active'),
      ('perm_database_optimize', '数据库优化', 'database:optimize', '优化数据库', 'database', 'active'),

      ('perm_lantern_view', '灯笼查看', 'lantern:view', '查看灯笼设备', 'lantern', 'active'),
      ('perm_lantern_control', '灯笼控制', 'lantern:control', '控制灯笼开关/亮度', 'lantern', 'active'),
      ('perm_lantern_schedule', '灯笼排程', 'lantern:schedule', '管理灯笼定时任务', 'lantern', 'active'),
      ('perm_lantern_group', '灯笼分组', 'lantern:group', '管理灯笼分组', 'lantern', 'active'),

      ('perm_assets_view', '资产查看', 'assets:view', '查看资产列表', 'assets', 'active'),
      ('perm_assets_edit', '资产编辑', 'assets:edit', '编辑资产信息', 'assets', 'active'),
      ('perm_assets_delete', '资产删除', 'assets:delete', '删除资产', 'assets', 'active'),

      ('perm_alarms_view', '告警查看', 'alarms:view', '查看告警信息', 'alarms', 'active'),
      ('perm_alarms_process', '告警处理', 'alarms:process', '处理告警', 'alarms', 'active'),

      ('perm_workorders_view', '工单查看', 'work_orders:view', '查看工单列表', 'work_orders', 'active'),
      ('perm_workorders_create', '工单创建', 'work_orders:create', '创建新工单', 'work_orders', 'active'),
      ('perm_workorders_process', '工单处理', 'work_orders:process', '处理工单', 'work_orders', 'active'),

      ('perm_gis_view', 'GIS查看', 'gis:view', '查看GIS地图', 'gis', 'active'),

      ('perm_viz_view', '可视化查看', 'visualization:view', '查看数据可视化大屏', 'visualization', 'active')`)

    // 为超级管理员分配所有权限
    const permissions = await queryAsync('SELECT id FROM permissions')
    for (const permission of permissions) {
      await runAsync(`INSERT OR IGNORE INTO role_permissions (id, roleId, permissionId)
        VALUES (?, '1', ?)`, [permission.id + '_super', permission.id])
    }
  } catch (e) {
    console.log('初始化权限数据时出现问题:', e.message)
  }
}

function runAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err)
      else resolve()
    })
  })
}

function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err)
      else resolve(rows)
    })
  })
}
