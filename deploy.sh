#!/bin/bash

# Telegram Mini App 部署脚本
# 版本: 1.0.0

set -e

echo "🚀 开始部署 Telegram Mini App..."

# 检查依赖
echo "📦 检查依赖..."
if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装，请先安装 Node.js"
    exit 1
fi

if ! command -v wrangler &> /dev/null; then
    echo "❌ wrangler 未安装，请运行: npm install -g wrangler"
    exit 1
fi

# 安装依赖
echo "📦 安装项目依赖..."
npm install

# 构建项目
echo "🔨 构建项目..."
npm run build

# 检查构建结果
if [ ! -d "dist" ]; then
    echo "❌ 构建失败，dist 目录不存在"
    exit 1
fi

# 部署到 Cloudflare
echo "☁️ 部署到 Cloudflare Workers..."
wrangler deploy

echo "✅ 部署完成！"
echo "🌐 你的 Mini App 已部署到 Cloudflare Workers"
echo "📱 记得在 BotFather 中配置 Web App URL"
echo "📊 Analytics Dashboard: https://your-worker.workers.dev/analytics-dashboard.html"
