# 系统登录信息

## 默认管理员账号

### 登录凭据
- **用户名**: `admin`
- **密码**: `password`
- **角色**: 系统管理员
- **邮箱**: admin@example.com
- **手机**: 13800138000

### 访问地址
- **前端应用**: http://localhost:8889
- **后端API**: http://localhost:3005/api

### 登录步骤
1. 打开浏览器访问 http://localhost:8889
2. 在登录页面输入：
   - 用户名：`admin`
   - 密码：`password`
3. 点击登录按钮

### 系统状态
- ✅ 后端服务正常运行 (端口 3005)
- ✅ 前端服务正常运行 (端口 8889)
- ✅ 数据库连接正常
- ✅ 管理员用户已创建

### 其他配置信息

#### MQTT配置
- **用户名**: `admin`
- **密码**: `password`
- **地址**: mqtt://localhost:1883

#### JWT密钥
- 开发环境密钥: `your-super-secret-jwt-key-for-development-and-testing-only`

### 安全提醒
⚠️ **重要**: 这是开发环境的默认密码，生产环境请务必修改！

### 创建新用户
如需创建新的管理员用户，可以运行：
```bash
node create_admin.js
```

---
*最后更新: 2024年12月*

