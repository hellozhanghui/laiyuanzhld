# 数据库管理工具使用指南

## 概述

本系统已集成完整的数据库管理工具，提供数据持久化保障和便捷的数据库操作功能。

## 功能特性

### 1. 数据库表管理
- **表列表查看**: 显示所有数据库表
- **表结构查看**: 查看表的列信息、索引、外键约束
- **表数据浏览**: 分页查看表数据，支持搜索和排序
- **实时数据刷新**: 支持实时更新数据

### 2. SQL查询工具
- **SQL编辑器**: 支持语法高亮的SQL编辑器
- **常用模板**: 内置常用SQL查询模板
- **历史记录**: 保存SQL执行历史，支持快速重用
- **安全限制**: 只允许SELECT、INSERT、UPDATE、DELETE、PRAGMA语句
- **快捷键支持**:
  - `Ctrl+Enter`: 执行SQL
  - `Ctrl+↑/↓`: 浏览历史记录

### 3. 数据备份与恢复
- **手动备份**: 支持手动创建数据库备份
- **自动备份**:
  - 每天凌晨2点自动备份
  - 每周日凌晨3点创建周备份
- **备份管理**: 查看、删除备份文件
- **一键恢复**: 支持从任意备份恢复数据库
- **备份保护**: 恢复前自动创建紧急备份

### 4. 数据库优化
- **VACUUM操作**: 回收数据库空间
- **ANALYZE操作**: 更新数据库统计信息
- **性能监控**: 实时监控数据库大小和性能

### 5. 健康监控
- **连接检查**: 定期检查数据库连接状态
- **完整性检查**: 自动检查数据库完整性
- **空间监控**: 监控数据库文件大小和磁盘空间
- **告警机制**: 异常情况自动告警

## 访问方式

### 通过Web界面访问
1. 登录系统后，进入 **后台管理** → **数据库管理**
2. 需要 `admin:database` 权限

### 通过API访问
- 基础URL: `http://localhost:3005/api/database`
- 需要有效的JWT认证令牌

## API接口说明

### 表管理接口
```bash
# 获取所有表
GET /api/database/tables

# 获取表结构
GET /api/database/tables/{tableName}/structure

# 获取表数据
GET /api/database/tables/{tableName}/data?page=1&size=50&search=keyword

# 执行SQL查询
POST /api/database/query
{
  "sql": "SELECT * FROM users LIMIT 10",
  "params": []
}
```

### 备份管理接口
```bash
# 创建备份
POST /api/database/backup
{
  "description": "手动备份"
}

# 获取备份列表
GET /api/database/backups

# 恢复数据库
POST /api/database/restore
{
  "backupName": "laiyuanzhld_2025-09-22T00-50-02-912Z.db"
}

# 删除备份
DELETE /api/database/backups/{backupName}
```

### 系统管理接口
```bash
# 获取数据库统计
GET /api/database/stats

# 获取健康状态
GET /api/database/health

# 优化数据库
POST /api/database/optimize
```

## 使用示例

### 1. 查看用户表数据
```sql
SELECT id, username, realName, status, createdAt
FROM users
ORDER BY createdAt DESC
LIMIT 10;
```

### 2. 统计各表记录数
```sql
SELECT
  name as table_name,
  (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name=m.name) as record_count
FROM sqlite_master m
WHERE type='table'
AND name NOT LIKE 'sqlite_%'
ORDER BY record_count DESC;
```

### 3. 查看数据库大小
```sql
SELECT page_count * page_size as size_bytes,
       (page_count * page_size) / 1024 / 1024 as size_mb
FROM pragma_page_count(), pragma_page_size();
```

## 安全注意事项

1. **权限控制**: 只有具有 `admin:database` 权限的用户才能访问
2. **SQL限制**: 只允许安全的SQL语句，禁止DDL操作
3. **备份保护**: 重要操作前自动创建备份
4. **操作日志**: 所有操作都有详细日志记录

## 数据持久化保障

### 自动备份策略
- **日备份**: 每天凌晨2点自动备份
- **周备份**: 每周日凌晨3点创建周备份
- **手动备份**: 支持随时手动创建备份
- **备份保留**: 自动保留最近10个备份，超出自动清理

### 健康监控
- **连接监控**: 每5分钟检查数据库连接
- **完整性检查**: 定期检查数据库完整性
- **空间监控**: 监控数据库大小和磁盘空间
- **异常告警**: 发现问题及时告警

### 恢复机制
- **一键恢复**: 支持从任意备份快速恢复
- **紧急备份**: 恢复前自动创建当前数据库备份
- **回滚保护**: 恢复失败可快速回滚到恢复前状态

## 故障排除

### 常见问题

1. **无法访问数据库管理页面**
   - 检查用户权限是否包含 `admin:database`
   - 确认服务器正常运行

2. **SQL执行失败**
   - 检查SQL语法是否正确
   - 确认只使用了允许的SQL语句类型

3. **备份失败**
   - 检查磁盘空间是否充足
   - 确认备份目录权限正确

4. **恢复失败**
   - 检查备份文件是否存在
   - 确认备份文件完整性

### 日志查看
```bash
# 查看服务器日志
tail -f /root/project/laiyuanzhld/server_run.log

# 查看数据库服务日志
grep "数据库" /root/project/laiyuanzhld/server_run.log
```

## 最佳实践

1. **定期备份**: 建议在重要操作前手动创建备份
2. **监控空间**: 定期检查数据库大小，及时优化
3. **权限管理**: 严格控制数据库管理权限
4. **操作记录**: 重要操作前记录操作目的和时间
5. **测试恢复**: 定期测试备份恢复流程

## 技术支持

如遇到问题，请：
1. 查看系统日志
2. 检查权限配置
3. 联系系统管理员

---

**注意**: 数据库管理工具具有强大的功能，请谨慎操作，重要操作前务必创建备份。


