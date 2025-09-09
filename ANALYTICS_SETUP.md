# Analytics Engine 配置指南

本文档将指导你如何配置和使用 Cloudflare Analytics Engine 来分析用户行为数据。

## 📊 Analytics Engine 概述

Analytics Engine 是 Cloudflare 提供的高性能数据分析服务，可以实时收集和分析用户行为数据，帮助你了解：

- 用户来源和地理分布
- 设备类型和浏览器统计
- 表单提交行为分析
- 错误率和性能监控
- 用户偏好和趋势分析

## 🚀 快速配置

### 1. 创建 Analytics Engine Dataset

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. 进入 Workers & Pages
3. 选择你的 Worker 项目
4. 点击 "Settings" > "Analytics Engine"
5. 点击 "Create dataset"
6. 输入数据集名称：`analytics_index`
7. 选择数据保留期（建议 30 天）
8. 点击 "Create"

### 2. 更新 wrangler.toml

确保你的 `wrangler.toml` 包含以下配置：

```toml
[[analytics_engine_datasets]]
binding = "ANALYTICS"
index = "analytics_index"
```

### 3. 部署更新

```bash
npm run deploy
```

## 📈 数据收集

### 自动收集的数据

系统会自动收集以下数据：

#### 用户信息
- **IP 地址**: 用户来源 IP
- **地理位置**: 国家、地区、城市
- **设备信息**: 设备类型、操作系统、浏览器
- **Telegram 用户 ID**: 如果用户在 Telegram 环境中

#### 事件数据
- **表单提交**: 提交时间、填写耗时、错误次数
- **页面访问**: 访问时间、页面 URL、加载时间
- **错误记录**: 错误类型、错误消息、发生页面
- **用户交互**: 点击、滚动等交互行为

### 数据格式

每个事件包含以下字段：

```typescript
interface AnalyticsEvent {
  timestamp: number;        // 事件时间戳
  event_type: string;       // 事件类型
  user_id?: string;         // 用户 ID
  ip_address?: string;      // IP 地址
  user_agent?: string;      // 用户代理
  country?: string;         // 国家
  region?: string;          // 地区
  city?: string;            // 城市
  device_type?: string;     // 设备类型
  browser?: string;         // 浏览器
  os?: string;              // 操作系统
}
```

## 📊 数据分析

### 1. Cloudflare Dashboard

在 Cloudflare Dashboard 中查看 Analytics 数据：

1. 进入 Workers & Pages
2. 选择你的 Worker
3. 点击 "Analytics Engine"
4. 选择你的数据集
5. 使用 SQL 查询分析数据

### 2. 常用查询示例

#### 获取表单提交统计
```sql
SELECT 
  count() as submissions,
  avg(_sample_interval) as avg_interval
FROM analytics_index 
WHERE _event_type = 'form_submission'
```

#### 获取地理分布
```sql
SELECT 
  _ip_address,
  count() as count
FROM analytics_index 
GROUP BY _ip_address
ORDER BY count DESC
LIMIT 10
```

#### 获取设备类型分布
```sql
SELECT 
  _user_agent,
  count() as count
FROM analytics_index 
GROUP BY _user_agent
ORDER BY count DESC
```

#### 获取错误统计
```sql
SELECT 
  _error_type,
  count() as count
FROM analytics_index 
WHERE _event_type = 'error'
GROUP BY _error_type
ORDER BY count DESC
```

### 3. Analytics Dashboard

访问 `https://your-worker.workers.dev/analytics-dashboard.html` 查看可视化分析界面。

## 🔧 自定义配置

### 1. 添加自定义事件

在 `src/worker/analytics.ts` 中添加新的事件类型：

```typescript
// 记录自定义事件
async recordCustomEvent(
  eventName: string,
  metadata: {
    ip?: string;
    userAgent?: string;
    telegramUser?: any;
    customData?: any;
  }
): Promise<void> {
  await this.analytics.writeDataPoint({
    blobs: [
      'custom_event',
      metadata.telegramUser?.id?.toString() || 'anonymous',
      metadata.ip || 'unknown',
      eventName,
      JSON.stringify(metadata.customData || {})
    ],
    doubles: [Date.now()],
    indexes: ['event_type', 'user_id', 'ip_address', 'custom_event']
  });
}
```

### 2. 地理位置服务

默认使用 ipapi.co 服务获取地理位置信息。你可以替换为其他服务：

```typescript
// 使用 MaxMind GeoIP2
async function getGeoLocation(ip: string): Promise<{
  country?: string;
  region?: string;
  city?: string;
}> {
  try {
    const response = await fetch(`https://geoip-db.com/json/${ip}`);
    if (response.ok) {
      const data = await response.json();
      return {
        country: data.country_name,
        region: data.state,
        city: data.city
      };
    }
  } catch (error) {
    console.error('获取地理位置信息失败:', error);
  }
  
  return {};
}
```

### 3. 数据过滤

添加数据过滤规则以保护用户隐私：

```typescript
// 过滤敏感数据
function sanitizeData(data: any): any {
  const sanitized = { ...data };
  
  // 移除敏感信息
  delete sanitized.phone;
  delete sanitized.name;
  
  // 匿名化 IP 地址
  if (sanitized.ip) {
    sanitized.ip = sanitized.ip.split('.').slice(0, 3).join('.') + '.0';
  }
  
  return sanitized;
}
```

## 📊 监控和告警

### 1. 设置告警

在 Cloudflare Dashboard 中设置告警：

1. 进入 "Analytics Engine"
2. 选择你的数据集
3. 点击 "Alerts"
4. 创建新的告警规则

### 2. 常用告警规则

#### 错误率告警
```sql
SELECT 
  count() as error_count
FROM analytics_index 
WHERE _event_type = 'error' 
  AND _time >= now() - interval '1 hour'
```

#### 表单提交异常告警
```sql
SELECT 
  count() as submission_count
FROM analytics_index 
WHERE _event_type = 'form_submission' 
  AND _time >= now() - interval '1 hour'
```

## 🔒 隐私保护

### 1. 数据最小化

只收集必要的数据：
- 不收集个人身份信息
- IP 地址匿名化处理
- 数据自动过期删除

### 2. 用户同意

在表单中添加隐私政策说明：

```html
<div class="privacy-notice">
  <p>我们收集匿名数据以改善服务体验。您的个人信息不会被用于其他目的。</p>
</div>
```

### 3. 数据导出和删除

提供数据导出和删除功能：

```typescript
// 删除用户数据
async function deleteUserData(userId: string): Promise<void> {
  // 实现数据删除逻辑
}
```

## 📈 性能优化

### 1. 批量写入

对于高流量场景，使用批量写入：

```typescript
// 批量写入事件
async function batchWriteEvents(events: AnalyticsEvent[]): Promise<void> {
  const batchSize = 100;
  for (let i = 0; i < events.length; i += batchSize) {
    const batch = events.slice(i, i + batchSize);
    await Promise.all(batch.map(event => this.analytics.writeDataPoint(event)));
  }
}
```

### 2. 缓存优化

缓存地理位置和设备信息：

```typescript
// 缓存地理位置信息
const geoCache = new Map<string, any>();

async function getCachedGeoLocation(ip: string): Promise<any> {
  if (geoCache.has(ip)) {
    return geoCache.get(ip);
  }
  
  const geoData = await getGeoLocation(ip);
  geoCache.set(ip, geoData);
  
  // 设置缓存过期时间
  setTimeout(() => geoCache.delete(ip), 24 * 60 * 60 * 1000);
  
  return geoData;
}
```

## 🚨 故障排除

### 常见问题

1. **数据不显示**
   - 检查 Analytics Engine 是否正确配置
   - 确认数据写入权限
   - 检查查询语法

2. **性能问题**
   - 优化查询语句
   - 使用适当的索引
   - 减少数据写入频率

3. **隐私问题**
   - 检查数据收集范围
   - 确保符合 GDPR 要求
   - 实施数据匿名化

### 调试技巧

1. **启用详细日志**
   ```typescript
   console.log('Analytics 事件:', event);
   ```

2. **测试数据写入**
   ```typescript
   // 测试数据写入
   await analytics.recordFormSubmission(testData, metadata);
   ```

3. **验证配置**
   ```bash
   wrangler analytics list
   ```

## 📞 支持

如果遇到问题，请：

1. 查看 Cloudflare Analytics Engine 文档
2. 检查 Worker 日志
3. 提交 Issue 到项目仓库
4. 联系 Cloudflare 支持

---

**最后更新**: 2024年1月
