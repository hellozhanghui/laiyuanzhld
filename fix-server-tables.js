// 修复服务器上表结构冲突的脚本
import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 数据库路径
const dbPath = path.join(__dirname, 'server', 'data', 'laiyuanzhld.db')

console.log('修复数据库表结构...')
console.log('数据库路径:', dbPath)

try {
  const db = new Database(dbPath)

  // 检查并创建表（忽略重复列错误）
  const tables = [
    // 检查 roads 表
    `CREATE TABLE IF NOT EXISTS roads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      area_id TEXT,
      direction TEXT CHECK(direction IN ('N','S','E','W')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )`,

    // 检查 lantern_controllers 表
    `CREATE TABLE IF NOT EXISTS lantern_controllers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      road_id TEXT,
      location TEXT,
      device_type TEXT DEFAULT 'lantern',
      controller_no TEXT,
      operator_user_id TEXT,
      operator_phone TEXT,
      lat REAL,
      lng REAL,
      cloud_status TEXT DEFAULT 'offline' CHECK(cloud_status IN ('online','offline','fault')),
      local_status TEXT DEFAULT 'offline' CHECK(local_status IN ('online','offline','fault')),
      power_status TEXT CHECK(power_status IN ('on','off')),
      last_online_at TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (road_id) REFERENCES roads(id) ON DELETE SET NULL
    )`,

    // 检查 poles 表
    `CREATE TABLE IF NOT EXISTS poles (
      id TEXT PRIMARY KEY,
      road_id TEXT NOT NULL,
      controller_id TEXT,
      pole_no INTEGER NOT NULL,
      side TEXT NOT NULL CHECK(side IN ('N','S','E','W')),
      lat REAL,
      lng REAL,
      status TEXT DEFAULT 'normal' CHECK(status IN ('normal','offline','fault')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (road_id) REFERENCES roads(id) ON DELETE CASCADE,
      FOREIGN KEY (controller_id) REFERENCES lantern_controllers(id) ON DELETE SET NULL
    )`,

    // 检查道路定时策略相关表
    `CREATE TABLE IF NOT EXISTS road_schedules (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      schedule_type TEXT DEFAULT 'daily' CHECK(schedule_type IN ('daily', 'weekly', 'custom')),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      brightness INTEGER DEFAULT 80 CHECK(brightness >= 0 AND brightness <= 100),
      color TEXT DEFAULT '#FFD700',
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'disabled')),
      start_date TEXT,
      end_date TEXT,
      days_of_week TEXT,
      created_by TEXT,
      updated_by TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS road_schedule_targets (
      id TEXT PRIMARY KEY,
      schedule_id TEXT NOT NULL,
      road_id TEXT NOT NULL,
      override_start_time TEXT,
      override_end_time TEXT,
      override_brightness INTEGER,
      override_color TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (schedule_id) REFERENCES road_schedules(id) ON DELETE CASCADE,
      UNIQUE(schedule_id, road_id)
    )`,

    `CREATE TABLE IF NOT EXISTS road_schedule_execution_logs (
      id TEXT PRIMARY KEY,
      schedule_id TEXT NOT NULL,
      execution_type TEXT NOT NULL CHECK(execution_type IN ('auto', 'manual')),
      executed_at TEXT DEFAULT CURRENT_TIMESTAMP,
      total_roads INTEGER DEFAULT 0,
      total_controllers INTEGER DEFAULT 0,
      success_count INTEGER DEFAULT 0,
      failed_count INTEGER DEFAULT 0,
      execution_details TEXT,
      error_message TEXT,
      operator TEXT,
      FOREIGN KEY (schedule_id) REFERENCES road_schedules(id) ON DELETE CASCADE
    )`,

    `CREATE TABLE IF NOT EXISTS global_timer_settings (
      id TEXT PRIMARY KEY DEFAULT 'global_timer_config',
      global_on_time TEXT,
      global_off_time TEXT,
      global_timer_enabled INTEGER DEFAULT 0 CHECK(global_timer_enabled IN (0, 1)),
      global_brightness INTEGER DEFAULT 80 CHECK(global_brightness >= 0 AND global_brightness <= 100),
      global_color TEXT DEFAULT '#FFD700',
      skip_roads TEXT,
      updated_by TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`
  ]

  // 执行表创建
  tables.forEach(sql => {
    try {
      db.exec(sql)
      console.log('✅ 表创建成功:', sql.split('CREATE TABLE IF NOT EXISTS ')[1].split(' ')[0])
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('⚠️ 表已存在:', sql.split('CREATE TABLE IF NOT EXISTS ')[1].split(' ')[0])
      } else {
        console.error('❌ 表创建失败:', error.message)
      }
    }
  })

  // 检查并添加缺失的列（安全的方式）
  const addColumnSafely = (tableName, columnName, columnDef) => {
    try {
      // 检查列是否存在
      const tableInfo = db.prepare(`PRAGMA table_info(${tableName})`).all()
      const columnExists = tableInfo.some(col => col.name === columnName)

      if (!columnExists) {
        db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef}`)
        console.log(`✅ 添加列成功: ${tableName}.${columnName}`)
      } else {
        console.log(`⚠️ 列已存在: ${tableName}.${columnName}`)
      }
    } catch (error) {
      console.error(`❌ 添加列失败: ${tableName}.${columnName} -`, error.message)
    }
  }

  // 安全地添加可能缺失的列
  addColumnSafely('lantern_controllers', 'location', 'TEXT')
  addColumnSafely('lantern_controllers', 'device_type', "TEXT DEFAULT 'lantern'")
  addColumnSafely('lantern_controllers', 'controller_no', 'TEXT')
  addColumnSafely('lantern_controllers', 'operator_user_id', 'TEXT')
  addColumnSafely('lantern_controllers', 'operator_phone', 'TEXT')
  addColumnSafely('lantern_controllers', 'power_status', "TEXT CHECK(power_status IN ('on','off'))")

  // 不再添加 target_groups 列，因为已经存在
  console.log('⚠️ 跳过 target_groups 列添加（可能已存在）')

  // 创建索引
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_road_schedules_status ON road_schedules(status)',
    'CREATE INDEX IF NOT EXISTS idx_road_schedules_type ON road_schedules(schedule_type)',
    'CREATE INDEX IF NOT EXISTS idx_road_schedule_targets_schedule ON road_schedule_targets(schedule_id)',
    'CREATE INDEX IF NOT EXISTS idx_road_schedule_targets_road ON road_schedule_targets(road_id)'
  ]

  indexes.forEach(sql => {
    try {
      db.exec(sql)
      console.log('✅ 索引创建成功')
    } catch (error) {
      console.error('❌ 索引创建失败:', error.message)
    }
  })

  // 插入默认全局定时设置（如果不存在）
  try {
    db.exec(`INSERT OR IGNORE INTO global_timer_settings (
      id, global_on_time, global_off_time, global_timer_enabled, global_brightness, global_color, updated_by
    ) VALUES (
      'global_timer_config', '18:00', '06:00', 0, 80, '#FFD700', 'system'
    )`)
    console.log('✅ 默认全局定时设置插入成功')
  } catch (error) {
    console.error('❌ 插入默认设置失败:', error.message)
  }

  db.close()
  console.log('🎉 数据库修复完成！')

} catch (error) {
  console.error('❌ 数据库修复失败:', error)
  process.exit(1)
}