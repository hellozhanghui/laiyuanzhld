-- 增强迎宾灯笼定时策略的数据库结构
-- 为道路分组定时策略添加专用表

-- 1. 道路分组定时策略表
CREATE TABLE IF NOT EXISTS road_schedules (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    -- 策略类型：daily(每日), weekly(每周), custom(自定义)
    schedule_type TEXT DEFAULT 'daily' CHECK(schedule_type IN ('daily', 'weekly', 'custom')),
    -- 时间设置
    start_time TEXT NOT NULL, -- 格式: HH:mm
    end_time TEXT NOT NULL,   -- 格式: HH:mm
    -- 亮度和颜色设置
    brightness INTEGER DEFAULT 80 CHECK(brightness >= 0 AND brightness <= 100),
    color TEXT DEFAULT '#FFD700',
    -- 状态
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'disabled')),
    -- 适用日期范围
    start_date TEXT,
    end_date TEXT,
    -- 星期设置 (1-7, 1=周一)
    days_of_week TEXT, -- JSON数组格式, 如: [1,2,3,4,5]
    -- 创建和更新信息
    created_by TEXT,
    updated_by TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 2. 道路分组定时策略-道路关联表
CREATE TABLE IF NOT EXISTS road_schedule_targets (
    id TEXT PRIMARY KEY,
    schedule_id TEXT NOT NULL,
    -- 目标道路ID
    road_id TEXT NOT NULL,
    -- 特殊覆盖设置 (可选，如果某条道路需要特殊的时间设置)
    override_start_time TEXT,
    override_end_time TEXT,
    override_brightness INTEGER,
    override_color TEXT,
    -- 创建时间
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (schedule_id) REFERENCES road_schedules(id) ON DELETE CASCADE,
    UNIQUE(schedule_id, road_id)
);

-- 3. 定时策略执行日志表
CREATE TABLE IF NOT EXISTS road_schedule_execution_logs (
    id TEXT PRIMARY KEY,
    schedule_id TEXT NOT NULL,
    execution_type TEXT NOT NULL CHECK(execution_type IN ('auto', 'manual')),
    -- 执行时间
    executed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    -- 执行结果
    total_roads INTEGER DEFAULT 0,
    total_controllers INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    -- 执行详情
    execution_details TEXT, -- JSON格式存储详细信息
    error_message TEXT,
    operator TEXT,
    FOREIGN KEY (schedule_id) REFERENCES road_schedules(id) ON DELETE CASCADE
);

-- 4. 全局定时设置表 (用于统一控制所有控制器)
CREATE TABLE IF NOT EXISTS global_timer_settings (
    id TEXT PRIMARY KEY DEFAULT 'global_timer_config',
    -- 全局开关设置
    global_on_time TEXT,    -- 全局开启时间 HH:mm
    global_off_time TEXT,   -- 全局关闭时间 HH:mm
    -- 是否启用全局定时
    global_timer_enabled INTEGER DEFAULT 0 CHECK(global_timer_enabled IN (0, 1)),
    -- 全局亮度设置
    global_brightness INTEGER DEFAULT 80 CHECK(global_brightness >= 0 AND global_brightness <= 100),
    global_color TEXT DEFAULT '#FFD700',
    -- 跳过设置 (哪些道路不参与全局定时)
    skip_roads TEXT, -- JSON数组格式存储道路ID列表
    -- 更新时间
    updated_by TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 5. 道路状态快照表 (记录定时执行前的状态，用于恢复)
CREATE TABLE IF NOT EXISTS road_status_snapshots (
    id TEXT PRIMARY KEY,
    schedule_id TEXT,
    snapshot_time TEXT DEFAULT CURRENT_TIMESTAMP,
    -- 快照数据 (JSON格式存储每个道路的状态)
    snapshot_data TEXT, -- {"road_id": {"controllers": [{"id": "status": "on/off"}]}}
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (schedule_id) REFERENCES road_schedules(id) ON DELETE CASCADE
);

-- 创建索引以优化查询性能
CREATE INDEX IF NOT EXISTS idx_road_schedules_status ON road_schedules(status);
CREATE INDEX IF NOT EXISTS idx_road_schedules_type ON road_schedules(schedule_type);
CREATE INDEX IF NOT EXISTS idx_road_schedules_time ON road_schedules(start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_road_schedule_targets_schedule ON road_schedule_targets(schedule_id);
CREATE INDEX IF NOT EXISTS idx_road_schedule_targets_road ON road_schedule_targets(road_id);
CREATE INDEX IF NOT EXISTS idx_road_schedule_logs_executed ON road_schedule_execution_logs(executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_road_schedule_logs_schedule ON road_schedule_execution_logs(schedule_id);
CREATE INDEX IF NOT EXISTS idx_road_status_snapshots_schedule ON road_status_snapshots(schedule_id);
CREATE INDEX IF NOT EXISTS idx_road_status_snapshots_time ON road_status_snapshots(snapshot_time DESC);

-- 插入默认的全局定时设置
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

-- 为现有道路表添加字段
ALTER TABLE roads ADD COLUMN skip_global_timer INTEGER DEFAULT 0;
ALTER TABLE roads ADD COLUMN custom_brightness INTEGER;
ALTER TABLE roads ADD COLUMN custom_color TEXT;
ALTER TABLE roads ADD COLUMN road_priority INTEGER DEFAULT 1; -- 道路优先级

-- 创建视图：道路分组定时策略详情
CREATE VIEW IF NOT EXISTS v_road_schedule_details AS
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

-- 创建视图：定时策略执行统计
CREATE VIEW IF NOT EXISTS v_schedule_execution_stats AS
SELECT
    schedule_id,
    COUNT(*) as total_executions,
    SUM(success_count) as total_successes,
    SUM(failed_count) as total_failures,
    MAX(executed_at) as last_execution_at,
    AVG(success_count * 100.0 / total_controllers) as avg_success_rate
FROM road_schedule_execution_logs
WHERE total_controllers > 0
GROUP BY schedule_id;
