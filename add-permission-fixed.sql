-- 修复权限配置（适配UUID系统）

-- 1. 获取下一个数字ID
-- 注意：在sqlite3中我们使用数字ID，不是UUID

-- 2. 添加道路分组定时权限（使用数字ID）
INSERT INTO permissions (id, name, code, description, module, status, createdAt, updatedAt)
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

-- 3. 为超级管理员分配权限
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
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

-- 4. 验证结果
SELECT '权限配置完成' as status;
SELECT
    p.id,
    p.name,
    p.code,
    CASE WHEN rp.permissionId IS NOT NULL THEN '已分配' ELSE '未分配' END as assigned
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permissionId AND rp.roleId = (SELECT id FROM roles WHERE code = 'super_admin')
WHERE p.code = 'lantern:road_schedule';

-- 5. 显示所有灯笼相关权限
SELECT
    '所有灯笼权限:' as info;
SELECT
    p.id,
    p.name,
    p.code,
    CASE WHEN rp.permissionId IS NOT NULL THEN '已分配' ELSE '未分配' END as assigned
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permissionId AND rp.roleId = (SELECT id FROM roles WHERE code = 'super_admin')
WHERE p.module = 'lantern'
ORDER BY p.id;