# Telegram Mini App - iPhone 购买意愿收集

一个基于 Cloudflare Workers 的 Telegram Mini App，用于收集用户购买 Apple iPhone 的意愿信息。

## 🚀 功能特性

- 📱 **Telegram Mini App 集成** - 完美适配 Telegram 环境
- 🎨 **精美 UI 设计** - 现代化界面，支持深色模式
- 📊 **数据统计** - 实时统计用户偏好和购买意向
- 🔒 **数据安全** - 使用 Cloudflare KV 安全存储数据
- ⚡ **高性能** - 基于 Cloudflare Workers 的边缘计算
- 📱 **响应式设计** - 适配各种设备尺寸
- 🎯 **表单验证** - 实时验证和错误提示
- 📈 **触觉反馈** - 支持 Telegram 触觉反馈
- 📊 **数据分析** - Analytics Engine 集成，实时用户行为分析

## 🛠️ 技术栈

- **前端**: HTML5, CSS3, TypeScript, Vite
- **后端**: Cloudflare Workers
- **数据存储**: Cloudflare KV
- **数据分析**: Cloudflare Analytics Engine
- **部署**: Cloudflare Pages
- **UI 框架**: 原生 CSS (CSS Variables, Grid, Flexbox)

## 📋 表单字段

- 姓名
- 手机号码
- 当前使用的手机类型
- 感兴趣的 iPhone 型号
- 预算范围
- 计划购买时间
- 最看重的功能（多选）
- 其他需求或建议

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd cf-tg-mini-apps
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置 Cloudflare

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. 创建新的 Workers 项目
3. 创建 KV 命名空间用于存储数据
4. 更新 `wrangler.toml` 中的配置

### 4. 本地开发

```bash
# 启动开发服务器
npm run dev

# 构建项目
npm run build

# 预览构建结果
npm run preview
```

### 5. 部署到 Cloudflare

```bash
# 部署到生产环境
npm run deploy
```

## 📁 项目结构

```
cf-tg-mini-apps/
├── src/
│   ├── scripts/
│   │   └── main.ts          # 前端主逻辑
│   ├── styles/
│   │   └── main.css         # 样式文件
│   └── worker/
│       └── index.ts         # Cloudflare Workers 后端
├── index.html               # 主页面
├── package.json             # 项目配置
├── wrangler.toml           # Cloudflare Workers 配置
├── vite.config.ts          # Vite 配置
├── tsconfig.json           # TypeScript 配置
└── README.md               # 项目说明
```

## 🔧 配置说明

### wrangler.toml

```toml
name = "tg-mini-apps"
main = "src/worker/index.ts"
compatibility_date = "2024-01-01"

[[kv_namespaces]]
binding = "SUBMISSIONS"
id = "your-kv-namespace-id"
preview_id = "your-preview-kv-namespace-id"

[site]
bucket = "./dist"
```

### 环境变量

- `SUBMISSIONS`: Cloudflare KV 命名空间绑定

## 📊 API 接口

### 提交购买意愿

```http
POST /api/submit-intention
Content-Type: application/json

{
  "name": "张三",
  "phone": "13800138000",
  "currentPhone": "iphone",
  "preferredModel": "iphone15pro",
  "budget": "9000-12000",
  "purchaseTime": "3months",
  "features": ["camera", "performance"],
  "additionalInfo": "希望有更好的相机性能"
}
```

### 获取统计数据

```http
GET /api/statistics
```

### 获取提交列表

```http
GET /api/submissions?limit=50&offset=0
```

### 获取分析数据

```http
GET /api/analytics?time_range=24h&event_type=form_submission
```

### Analytics Dashboard

访问可视化分析界面：

```
https://your-worker.workers.dev/analytics-dashboard.html
```

## 🎨 自定义样式

### 动画感谢效果

项目包含精美的动画感谢页面，具有以下特性：

- **粒子背景**: 9个浮动粒子营造动态效果
- **渐变背景**: 蓝紫色渐变背景提升视觉吸引力
- **浮动装饰**: 彩色装饰元素增强页面活力
- **多种动画**: 弹跳、缩放、淡入等动画效果
- **倒计时**: 5秒自动关闭，支持手动关闭
- **触觉反馈**: 集成Telegram触觉反馈功能

### 样式配置

项目使用 CSS 变量进行主题配置，可以在 `src/styles/main.css` 中修改：

```css
:root {
  --primary-color: #007AFF;
  --secondary-color: #5856D6;
  --success-color: #34C759;
  --background-color: #F2F2F7;
  /* ... 更多变量 */
}
```

## 🔒 安全考虑

1. **数据验证**: 所有表单数据都经过严格验证
2. **CORS 配置**: 正确配置跨域请求
3. **输入过滤**: 防止 XSS 攻击
4. **速率限制**: 建议在生产环境中添加速率限制

## 📱 Telegram Mini App 集成

### 初始化

```javascript
// 在 Telegram 环境中初始化
if (window.Telegram?.WebApp) {
  const tg = window.Telegram.WebApp;
  tg.ready();
  tg.expand();
}
```

### 触觉反馈

```javascript
// 表单交互触觉反馈
tg.HapticFeedback.selectionChanged();
tg.HapticFeedback.impactOccurred('light');
tg.HapticFeedback.notificationOccurred('success');
```

## 🚀 部署步骤

1. **构建项目**
   ```bash
   npm run build
   ```

2. **配置 Cloudflare**
   - 创建 Workers 项目
   - 创建 KV 命名空间
   - 更新 wrangler.toml

3. **部署**
   ```bash
   npm run deploy
   ```

4. **配置 Telegram Bot**
   - 在 BotFather 中设置 Web App URL
   - 配置 Mini App 参数

## 📈 监控和分析

- 使用 Cloudflare Analytics 监控性能
- 通过 API 接口获取用户统计数据
- 监控 KV 存储使用情况

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

## 📄 许可证

MIT License

## 📞 支持

如有问题，请提交 Issue 或联系开发团队。

---

**版本**: 1.0.15  
**最后更新**: 2024年12月
