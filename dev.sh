#!/bin/bash

# 开发服务器启动脚本
# 版本: 1.0.0

echo "🚀 启动开发服务器..."

# 检查依赖
if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装，请先安装 Node.js"
    exit 1
fi

# 安装依赖（如果还没有安装）
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    npm install
fi

# 启动开发服务器
echo "🌐 启动 Vite 开发服务器..."
echo "📱 测试页面: http://localhost:3000/test.html"
echo "🎯 主页面: http://localhost:3000"
echo ""
echo "按 Ctrl+C 停止服务器"
echo ""

npm run dev
