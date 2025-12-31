-- 手动创建道路定时策略相关表的SQL脚本
-- 如果服务器依赖有问题，可以直接使用sqlite3执行此脚本

-- 创建道路分组定时策略表
CREATE TABLE IF NOT EXISTS road_schedules (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    schedule_type TEXT DEFAULT 'daily' CHECK(schedule_type IN ('daily', 'weekly', 'custom')),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    brightness INTEGER DEFAULT 80 CHECK(brightness >= 0 AND brightness <= 100),
    color TEXT DEFAULT '#FFD700',
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'disabled')),
    target_groups TEXT,
    created_by TEXT,
    updated_by TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 创建道路分组定时策略-道路关联表
CREATE TABLE IF NOT EXISTS road_schedule_targets (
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

-- 创建定时策略执行日志表
CREATE TABLE IF NOT EXISTS road_schedule_execution_logs (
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
);

-- 创建全局定时设置表
CREATE TABLE IF NOT EXISTS global_timer_settings (
    id TEXT PRIMARY KEY DEFAULT 'global_timer_config',
    global_on_time TEXT,
    global_off_time TEXT,
    global_timer_enabled INTEGER DEFAULT 0 CHECK(global_timer_enabled IN (0, 1)),
    global_brightness INTEGER DEFAULT 80 CHECK(global_brightness >= 0 AND global_brightness <= 100),
    global_color TEXT DEFAULT '#FFD700',
    skip_roads TEXT,
    updated_by TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认全局定时设置
INSERT OR IGNORE INTO global_timer_settings (
    id, global_on_time, global_off_time, global_timer_enabled, global_brightness, global_color, updated_by
) VALUES (
    'global_timer_config', '18:00', '06:00', 0, 80, '#FFD700', 'system'
);

-- 添加权限（如果不存在）
INSERT OR IGNORE INTO permissions (id, name, code, description, module, status, createdAt, updatedAt)
SELECT
    COALESCE(MAX(CAST(id AS INTEGER)), 0) + 1,
    '道路分组定时',
    'lantern:road_schedule',
    '管理道路分组定时策略',
    'lantern',
    'active',
    datetime('now'),
    datetime('now')
FROM permissions
WHERE id GLOB '[0-9][0-9]*';

-- 为超级管理员分配权限
INSERT OR IGNORE INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))),
    r.id,
    p.id,
    datetime('now')
FROM permissions p, roles r
WHERE p.code = 'lantern:road_schedule'
AND r.code = 'super_admin'
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    WHERE rp.permissionId = p.id AND rp.roleId = r.id
);

-- 验证表创建成功
SELECT 'Tables created successfully' as status;

-- 显示创建的表
SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'road_%' OR name = 'global_timer_settings';

-- 验证权限配置
SELECT 'Permission setup completed' as status;
SELECT
    p.id,
    p.name,
    p.code,
    CASE WHEN rp.permissionId IS NOT NULL THEN '已分配' ELSE '未分配' END as assigned
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permissionId AND rp.roleId = (SELECT id FROM roles WHERE code = 'super_admin')
WHERE p.code = 'lantern:road_schedule';