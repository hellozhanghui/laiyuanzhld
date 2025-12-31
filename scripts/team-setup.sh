#!/bin/bash

# 涞源路灯平台 - 团队开发环境设置脚本
# 用于快速设置统一的开发环境

echo "🚀 开始设置团队开发环境..."

# 检查Node.js版本
echo "📋 检查Node.js版本..."
NODE_VERSION=$(node -v)
echo "当前Node.js版本: $NODE_VERSION"

# 检查npm版本
echo "📋 检查npm版本..."
NPM_VERSION=$(npm -v)
echo "当前npm版本: $NPM_VERSION"

# 安装依赖
echo "📦 安装项目依赖..."
npm install

# 创建必要的目录
echo "📁 创建必要的目录..."
mkdir -p server/data
mkdir -p server/uploads
mkdir -p logs
mkdir -p temp

# 设置环境变量
echo "🔧 设置环境变量..."
if [ ! -f .env.local ]; then
    cat > .env.local << EOF
# 开发环境配置
NODE_ENV=development
PORT=3000
SERVER_PORT=8080
DATABASE_PATH=server/data/laiyuanzhld.db
UPLOAD_PATH=server/uploads
LOG_LEVEL=debug
EOF
    echo "✅ 创建 .env.local 文件"
else
    echo "ℹ️  .env.local 文件已存在"
fi

# 初始化数据库
echo "🗄️ 初始化数据库..."
node server/database/init.js

# 检查端口占用
echo "🔍 检查端口占用..."
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null ; then
    echo "⚠️  端口3000已被占用"
else
    echo "✅ 端口3000可用"
fi

if lsof -Pi :8080 -sTCP:LISTEN -t >/dev/null ; then
    echo "⚠️  端口8080已被占用"
else
    echo "✅ 端口8080可用"
fi

# 设置Git钩子
echo "🔗 设置Git钩子..."
if [ -d .git ]; then
    # 创建pre-commit钩子
    mkdir -p .git/hooks
    cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
echo "🔍 运行代码检查..."
npm run lint
if [ $? -ne 0 ]; then
    echo "❌ 代码检查失败，请修复后重新提交"
    exit 1
fi

echo "🔍 运行类型检查..."
npm run type-check
if [ $? -ne 0 ]; then
    echo "❌ 类型检查失败，请修复后重新提交"
    exit 1
fi

echo "✅ 代码检查通过"
EOF
    chmod +x .git/hooks/pre-commit
    echo "✅ 设置pre-commit钩子"
else
    echo "ℹ️  不是Git仓库，跳过Git钩子设置"
fi

# 创建开发工具配置
echo "🛠️ 创建开发工具配置..."
mkdir -p .vscode

# 检查是否安装了推荐的扩展
echo "📋 检查VS Code扩展..."
if command -v code &> /dev/null; then
    echo "推荐安装以下VS Code扩展:"
    echo "- esbenp.prettier-vscode"
    echo "- dbaeumer.vscode-eslint"
    echo "- ms-vscode.vscode-typescript-next"
    echo "- bradlc.vscode-tailwindcss"
else
    echo "ℹ️  未检测到VS Code，请手动安装推荐扩展"
fi

# 创建开发脚本
echo "📝 创建开发脚本..."
cat > scripts/dev-start.sh << 'EOF'
#!/bin/bash
echo "🚀 启动开发环境..."
echo "前端: http://localhost:3000"
echo "后端: http://localhost:8080"
echo "API文档: http://localhost:8080/api/health"
echo ""
echo "按 Ctrl+C 停止服务"
npm run dev:full
EOF
chmod +x scripts/dev-start.sh

# 创建测试脚本
echo "📝 创建测试脚本..."
cat > scripts/test-all.sh << 'EOF'
#!/bin/bash
echo "🧪 运行所有测试..."
echo "1. 代码检查..."
npm run lint
echo "2. 类型检查..."
npm run type-check
echo "3. 构建检查..."
npm run build
echo "✅ 所有检查完成"
EOF
chmod +x scripts/test-all.sh

# 显示完成信息
echo ""
echo "🎉 团队开发环境设置完成！"
echo ""
echo "📋 下一步操作:"
echo "1. 启动开发环境: npm run dev:full"
echo "2. 或者使用脚本: ./scripts/dev-start.sh"
echo "3. 运行测试: ./scripts/test-all.sh"
echo ""
echo "📚 相关文档:"
echo "- README.md - 项目概述"
echo "- QUICK_START.md - 快速开始"
echo "- DEVELOPMENT_TEAMS.md - 团队协作"
echo "- CONTRIBUTING.md - 贡献指南"
echo ""
echo "🔗 访问地址:"
echo "- 前端: http://localhost:3000"
echo "- 后端: http://localhost:8080"
echo "- 默认登录: admin / password"
echo ""
echo "💡 提示:"
echo "- 使用 ./scripts/dev-start.sh 快速启动"
echo "- 使用 ./scripts/test-all.sh 运行测试"
echo "- 查看 tasks/ 目录了解开发任务"
echo "- 遵循 CONTRIBUTING.md 中的开发规范"















