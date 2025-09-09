# 配置指南

本文档将指导你如何配置和部署这个 Telegram Mini App。

## 📋 前置要求

- Node.js 16+ 
- npm 或 yarn
- Cloudflare 账户
- Telegram Bot Token

## 🚀 快速配置

### 1. 安装依赖

```bash
npm install
```

### 2. 配置 Cloudflare

#### 2.1 创建 Workers 项目

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. 进入 Workers & Pages
3. 点击 "Create application"
4. 选择 "Create Worker"
5. 输入项目名称（如：tg-mini-apps）
6. 点击 "Deploy"

#### 2.2 创建 KV 命名空间

1. 在 Workers 页面，点击 "KV"
2. 点击 "Create a namespace"
3. 输入名称（如：submissions）
4. 记录下命名空间 ID

#### 2.3 更新 wrangler.toml

编辑 `wrangler.toml` 文件，替换以下内容：

```toml
name = "your-worker-name"  # 替换为你的 Worker 名称
main = "src/worker/index.ts"
compatibility_date = "2024-01-01"

[[kv_namespaces]]
binding = "SUBMISSIONS"
id = "your-kv-namespace-id"  # 替换为你的 KV 命名空间 ID
preview_id = "your-preview-kv-namespace-id"  # 替换为预览环境的 KV ID

[site]
bucket = "./dist"
```

### 3. 配置 Telegram Bot

#### 3.1 创建 Bot

1. 在 Telegram 中找到 [@BotFather](https://t.me/botfather)
2. 发送 `/newbot` 命令
3. 按照提示设置 Bot 名称和用户名
4. 保存 Bot Token

#### 3.2 配置 Mini App

1. 向 BotFather 发送 `/newapp` 命令
2. 选择你的 Bot
3. 设置 Mini App 标题和描述
4. 上传应用图标（可选）
5. 设置 Web App URL（部署后填写）

### 4. 本地开发

```bash
# 启动开发服务器
./dev.sh

# 或者手动启动
npm run dev
```

访问 http://localhost:3000/test.html 查看测试页面

### 5. 部署

```bash
# 构建项目
npm run build

# 部署到 Cloudflare
npm run deploy

# 或者使用部署脚本
./deploy.sh
```

### 6. 配置 Web App URL

部署完成后，将你的 Worker URL 配置到 BotFather：

```
https://your-worker-name.your-subdomain.workers.dev
```

## 🔧 详细配置

### 环境变量

在 `wrangler.toml` 中可以添加环境变量：

```toml
[vars]
ENVIRONMENT = "production"
MAX_SUBMISSIONS_PER_DAY = "100"
```

### 自定义域名

1. 在 Cloudflare Dashboard 中添加自定义域名
2. 更新 `wrangler.toml`：

```toml
[triggers]
custom_domains = ["your-domain.com"]
```

### 安全配置

#### 1. 速率限制

在生产环境中，建议添加速率限制：

```typescript
// 在 src/worker/index.ts 中添加
const rateLimit = {
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 5 // 每个IP最多5次请求
};
```

#### 2. Telegram 数据验证

实现 Telegram 数据验证：

```typescript
import crypto from 'crypto';

function validateTelegramData(initData: string, botToken: string): boolean {
  const urlParams = new URLSearchParams(initData);
  const hash = urlParams.get('hash');
  urlParams.delete('hash');
  
  const dataCheckString = Array.from(urlParams.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  
  const secretKey = crypto.createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();
  
  const calculatedHash = crypto.createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');
  
  return calculatedHash === hash;
}
```

### 监控和分析

#### 1. Cloudflare Analytics

在 `wrangler.toml` 中启用分析：

```toml
[analytics_engine_datasets]
SUBMISSIONS = "your-dataset-name"
```

#### 2. 错误监控

添加错误监控：

```typescript
// 在 src/worker/index.ts 中
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      // 你的代码
    } catch (error) {
      // 记录错误
      console.error('Worker error:', error);
      
      // 发送到错误监控服务
      await fetch('https://your-error-monitoring.com/api/errors', {
        method: 'POST',
        body: JSON.stringify({
          error: error.message,
          stack: error.stack,
          url: request.url,
          timestamp: new Date().toISOString()
        })
      });
      
      return new Response('Internal Server Error', { status: 500 });
    }
  }
};
```

## 🧪 测试

### 1. 本地测试

```bash
# 启动开发服务器
npm run dev

# 访问测试页面
open http://localhost:3000/test.html
```

### 2. 功能测试

- [ ] 表单验证
- [ ] 数据提交
- [ ] 成功消息显示
- [ ] 错误处理
- [ ] 响应式设计

### 3. Telegram 环境测试

1. 在 BotFather 中设置测试 URL
2. 在 Telegram 中测试 Mini App
3. 验证触觉反馈
4. 检查用户信息获取

## 🚨 常见问题

### 1. KV 命名空间错误

**错误**: `KV namespace not found`

**解决方案**:
- 检查 `wrangler.toml` 中的 KV ID 是否正确
- 确保 KV 命名空间已创建
- 运行 `wrangler kv:namespace list` 查看所有命名空间

### 2. CORS 错误

**错误**: `CORS policy blocked`

**解决方案**:
- 检查 `corsHeaders` 配置
- 确保前端和后端域名匹配
- 在开发环境中使用代理

### 3. 构建失败

**错误**: `Build failed`

**解决方案**:
- 检查 TypeScript 错误
- 确保所有依赖已安装
- 清理缓存：`rm -rf node_modules dist && npm install`

### 4. 部署失败

**错误**: `Deploy failed`

**解决方案**:
- 检查 `wrangler.toml` 配置
- 确保已登录 Cloudflare：`wrangler login`
- 检查 Worker 名称是否可用

## 📞 支持

如果遇到问题，请：

1. 检查本文档的常见问题部分
2. 查看 Cloudflare Workers 文档
3. 提交 Issue 到项目仓库
4. 联系开发团队

---

**最后更新**: 2024年1月
