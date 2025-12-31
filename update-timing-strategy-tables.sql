-- 涞源路灯平台定时策略表结构更新脚本
-- 执行前请备份数据库：cp server/data/laiyuanzhld.db server/data/laiyuanzhld_backup_$(date +%Y%m%d_%H%M%S).db

-- ========================================
-- 1. 更新 road_schedules 表结构
-- ========================================

-- 添加缺失的字段（如果不存在）
ALTER TABLE road_schedules ADD COLUMN start_date TEXT;
ALTER TABLE road_schedules ADD COLUMN end_date TEXT;
ALTER TABLE road_schedules ADD COLUMN days_of_week TEXT;

-- 确保字段类型和约束正确
-- SQLite不支持直接修改列约束，所以通过重建表的方式

-- 备份现有数据
CREATE TABLE IF NOT EXISTS road_schedules_backup AS SELECT * FROM road_schedules;

-- 删除旧表
DROP TABLE IF EXISTS road_schedules;

-- 重新创建表结构
CREATE TABLE road_schedules (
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
    days_of_week TEXT, -- JSON数组格式, 如: [1,2,3,4,5]
    created_by TEXT,
    updated_by TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 恢复数据
INSERT INTO road_schedules SELECT
    id, name, description, schedule_type, start_time, end_time,
    brightness, color, status,
    -- 新字段设置默认值
    NULL as start_date,
    NULL as end_date,
    NULL as days_of_week,
    created_by, updated_by, created_at, updated_at
FROM road_schedules_backup;

-- 删除备份表
DROP TABLE IF EXISTS road_schedules_backup;

-- ========================================
-- 2. 更新 road_schedule_targets 表结构
-- ========================================

-- 备份现有数据
CREATE TABLE IF NOT EXISTS road_schedule_targets_backup AS SELECT * FROM road_schedule_targets;

-- 删除旧表
DROP TABLE IF EXISTS road_schedule_targets;

-- 重新创建表结构
CREATE TABLE road_schedule_targets (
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
);

-- 恢复数据
INSERT INTO road_schedule_targets SELECT * FROM road_schedule_targets_backup;

-- 删除备份表
DROP TABLE IF EXISTS road_schedule_targets_backup;

-- ========================================
-- 3. 创建/更新定时策略执行日志表
-- ========================================

DROP TABLE IF EXISTS road_schedule_execution_logs;

CREATE TABLE road_schedule_execution_logs (
    id TEXT PRIMARY KEY,
    schedule_id TEXT NOT NULL,
    execution_type TEXT NOT NULL CHECK(execution_type IN ('auto', 'manual')),
    executed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    total_roads INTEGER DEFAULT 0,
    total_controllers INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    execution_details TEXT, -- JSON格式存储详细信息
    error_message TEXT,
    operator TEXT,
    FOREIGN KEY (schedule_id) REFERENCES road_schedules(id) ON DELETE CASCADE
);

-- ========================================
-- 4. 创建/更新全局定时设置表
-- ========================================

DROP TABLE IF EXISTS global_timer_settings;

CREATE TABLE global_timer_settings (
    id TEXT PRIMARY KEY DEFAULT 'global_timer_config',
    global_on_time TEXT,    -- 全局开启时间 HH:mm
    global_off_time TEXT,   -- 全局关闭时间 HH:mm
    global_timer_enabled INTEGER DEFAULT 0 CHECK(global_timer_enabled IN (0, 1)),
    global_brightness INTEGER DEFAULT 80 CHECK(global_brightness >= 0 AND global_brightness <= 100),
    global_color TEXT DEFAULT '#FFD700',
    skip_roads TEXT, -- JSON数组格式存储道路ID列表
    updated_by TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认的全局定时设置（如果不存在）
INSERT OR IGNORE INTO global_timer_settings (
    id,
    global_on_time,
    global_off_time,
    global_timer_enabled,
    global_brightness,
    global_color,
    updated_by
) VALUES (
    'global_timer_config',
    '18:00',   -- 默认18:00开启
    '06:00',   -- 默认06:00关闭
    0,         -- 默认关闭全局定时
    80,        -- 默认亮度80%
    '#FFD700', -- 默认金黄色
    'system'
);

-- ========================================
-- 5. 创建索引以优化查询性能
-- ========================================

-- road_schedules 表索引
CREATE INDEX IF NOT EXISTS idx_road_schedules_status ON road_schedules(status);
CREATE INDEX IF NOT EXISTS idx_road_schedules_type ON road_schedules(schedule_type);
CREATE INDEX IF NOT EXISTS idx_road_schedules_time ON road_schedules(start_time, end_time);

-- road_schedule_targets 表索引
CREATE INDEX IF NOT EXISTS idx_road_schedule_targets_schedule ON road_schedule_targets(schedule_id);
CREATE INDEX IF NOT EXISTS idx_road_schedule_targets_road ON road_schedule_targets(road_id);

-- road_schedule_execution_logs 表索引
CREATE INDEX IF NOT EXISTS idx_road_schedule_logs_executed ON road_schedule_execution_logs(executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_road_schedule_logs_schedule ON road_schedule_execution_logs(schedule_id);

-- ========================================
-- 6. 创建视图：道路分组定时策略详情
-- ========================================

DROP VIEW IF EXISTS v_road_schedule_details;

CREATE VIEW v_road_schedule_details AS
SELECT
    rs.id,
    rs.name,
    rs.description,
    rs.schedule_type,
    rs.start_time,
    rs.end_time,
    rs.brightness,
    rs.color,
    rs.status,
    rs.start_date,
    rs.end_date,
    rs.days_of_week,
    rs.created_by,
    rs.created_at,
    rs.updated_at,
    COUNT(rst.road_id) as target_road_count,
    GROUP_CONCAT(r.name) as target_road_names
FROM road_schedules rs
LEFT JOIN road_schedule_targets rst ON rs.id = rst.schedule_id
LEFT JOIN roads r ON rst.road_id = r.id
WHERE rs.status != 'disabled'
GROUP BY rs.id
ORDER BY rs.created_at DESC;

-- ========================================
-- 7. 数据完整性检查和修复
-- ========================================

-- 检查是否有无效的定时策略记录
DELETE FROM road_schedule_targets
WHERE schedule_id NOT IN (SELECT id FROM road_schedules);

-- 检查是否有无效的道路关联
DELETE FROM road_schedule_targets
WHERE road_id NOT IN (SELECT id FROM roads);

-- ========================================
-- 8. 添加示例数据（可选）
-- ========================================

-- 添加示例道路分组定时策略
INSERT OR IGNORE INTO road_schedules (
    id,
    name,
    description,
    schedule_type,
    start_time,
    end_time,
    brightness,
    color,
    status,
    days_of_week,
    created_by
) VALUES (
    'daily_evening_schedule',
    '晚间照明策略',
    '每日晚间自动开启迎宾灯笼，提供照明服务',
    'daily',
    '18:00',
    '06:00',
    80,
    '#FFD700',
    'active',
    '[1,2,3,4,5,6,7]', -- 每天都执行
    'system'
);

-- ========================================
-- 执行完成提示
-- ========================================

-- 显示更新后的表结构
.schema road_schedules
.schema road_schedule_targets
.schema road_schedule_execution_logs
.schema global_timer_settings

-- 显示数据统计
SELECT 'road_schedules' as table_name, COUNT(*) as record_count FROM road_schedules
UNION ALL
SELECT 'road_schedule_targets' as table_name, COUNT(*) as record_count FROM road_schedule_targets
UNION ALL
SELECT 'road_schedule_execution_logs' as table_name, COUNT(*) as record_count FROM road_schedule_execution_logs
UNION ALL
SELECT 'global_timer_settings' as table_name, COUNT(*) as record_count FROM global_timer_settings;

-- 显示执行完成信息
SELECT '定时策略表结构更新完成！' as message, datetime('now') as completed_at;