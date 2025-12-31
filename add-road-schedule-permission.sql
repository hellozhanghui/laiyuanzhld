-- 添加道路分组定时权限
INSERT OR IGNORE INTO permissions (id, name, code, description, module, status) VALUES
('24', '道路分组定时', 'lantern:road_schedule', '管理道路分组定时策略', 'lantern', 'active');

-- 为超级管理员角色分配新权限
INSERT OR IGNORE INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT
    '24_super_admin_road_schedule',
    '1',
    '24',
    datetime('now');

-- 更新其他权限的ID以避免冲突
UPDATE permissions SET id = '25' WHERE code = 'notification:view' AND id = '24';
UPDATE permissions SET id = '26' WHERE code = 'notification:manage' AND id = '25';
UPDATE permissions SET id = '27' WHERE code = 'admin:database' AND id = '26';

-- 为超级管理员重新分配更新后的权限
INSERT OR IGNORE INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT
    '25_super_admin_notification_view',
    '1',
    '25',
    datetime('now')
WHERE EXISTS (SELECT 1 FROM permissions WHERE id = '25');

INSERT OR IGNORE INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT
    '26_super_admin_notification_manage',
    '1',
    '26',
    datetime('now')
WHERE EXISTS (SELECT 1 FROM permissions WHERE id = '26');

INSERT OR IGNORE INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT
    '27_super_admin_database',
    '1',
    '27',
    datetime('now')
WHERE EXISTS (SELECT 1 FROM permissions WHERE id = '27');

-- 查看权限配置结果
SELECT
    p.id,
    p.name,
    p.code,
    CASE WHEN rp.roleId IS NOT NULL THEN '已分配' ELSE '未分配' END as assigned
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permissionId AND rp.roleId = '1'
WHERE p.module = 'lantern'
ORDER BY p.id;