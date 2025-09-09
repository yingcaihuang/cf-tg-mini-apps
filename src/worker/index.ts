import { Analytics } from './analytics';

// 环境变量接口
interface Env {
  KV_BINDING: KVNamespace;
  ANALYTICS: AnalyticsEngineDataset;
}

// CORS 头部
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

// 根据 IP 地址获取地理位置（简化版本）
function getLocationFromIP(ip: string): string {
  // 这里是一个简化的 IP 地理位置映射
  // 在实际项目中，你可以使用 IP 地理位置数据库或 API
  
  // 检查是否是本地 IP
  if (ip.startsWith('127.') || ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
    return '本地网络';
  }
  
  // 根据 IP 范围推断地理位置（示例）
  const ipParts = ip.split('.');
  const firstOctet = parseInt(ipParts[0]);
  
  if (firstOctet >= 1 && firstOctet <= 126) {
    return '中国';
  } else if (firstOctet >= 128 && firstOctet <= 191) {
    return '中国';
  } else if (firstOctet >= 192 && firstOctet <= 223) {
    return '中国';
  } else {
    return '其他地区';
  }
}

// 主处理函数
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // 处理 CORS 预检请求
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 200,
        headers: corsHeaders
      });
    }

    // API 路由
    if (path.startsWith('/api/')) {
      switch (path) {
        case '/api/submit-intention':
          if (request.method === 'POST') {
            return handleSubmitIntention(request, env);
          }
          break;

        case '/api/statistics':
          if (request.method === 'GET') {
            return getStatistics(env);
          }
          break;

        case '/api/submissions':
          if (request.method === 'GET') {
            return getSubmissions(env, request);
          }
          break;

        case '/api/analytics':
          if (request.method === 'GET') {
            return getAnalyticsData(env, request);
          }
          break;

        default:
          return new Response(JSON.stringify({
            success: false,
            message: 'API 端点不存在'
          }), {
            status: 404,
            headers: {
              'Content-Type': 'application/json',
              ...corsHeaders
            }
          });
      }
    }

    // 特殊页面路由处理
    if (path === '/' || path === '/index.html') {
      return handleMainPage();
    }

    if (path === '/nav.html') {
      return handleNavigationPage();
    }

    if (path === '/analytics-dashboard.html') {
      return handleAnalyticsDashboard();
    }



    // 如果以上路由都不匹配，返回 404
    return new Response('页面未找到', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
    });
  }
};

// 处理表单提交
async function handleSubmitIntention(request: Request, env: Env): Promise<Response> {
  try {
    const formData = await request.json();
    
    // 获取客户端信息
    const clientIP = request.headers.get('CF-Connecting-IP') || 'unknown';
    const userAgent = request.headers.get('User-Agent') || 'unknown';
    
    // 添加元数据
    const submission = {
      ...formData,
      ip: clientIP,
      userAgent: userAgent,
      submittedAt: new Date().toISOString()
    };

    // 生成唯一ID
    const submissionId = `submission_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // 存储到 KV
    await env.KV_BINDING.put(submissionId, JSON.stringify(submission));

    // 记录 Analytics 事件
    const analytics = new Analytics(env.ANALYTICS);
    await analytics.recordFormSubmission(formData, {
      ip: clientIP,
      userAgent: userAgent
    });

    return new Response(JSON.stringify({
      success: true,
      message: '提交成功',
      submissionId: submissionId
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });

  } catch (error) {
    console.error('处理表单提交时出错:', error);
    return new Response(JSON.stringify({
      success: false,
      message: '提交失败，请稍后重试'
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
}

// 获取统计信息
async function getStatistics(env: Env): Promise<Response> {
  try {
    const submissions = await env.KV_BINDING.list();
    const total = submissions.keys.length;
    
    // 统计 iPhone 型号偏好
    const models: { [key: string]: number } = {};
    for (const key of submissions.keys) {
      const value = await env.KV_BINDING.get(key.name);
      if (value) {
        const submission = JSON.parse(value);
        const model = submission.preferredModel;
        models[model] = (models[model] || 0) + 1;
      }
    }

    return new Response(JSON.stringify({
      success: true,
      data: {
        total: total,
        models: models
      }
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });

  } catch (error) {
    console.error('获取统计信息时出错:', error);
    return new Response(JSON.stringify({
      success: false,
      message: '获取统计信息失败'
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
}

// 获取提交列表
async function getSubmissions(env: Env, request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const offset = parseInt(url.searchParams.get('offset') || '0');
    
    const submissions = await env.KV_BINDING.list({ limit: limit + offset });
    const result = [];
    
    for (let i = offset; i < Math.min(offset + limit, submissions.keys.length); i++) {
      const key = submissions.keys[i];
      const value = await env.KV_BINDING.get(key.name);
      if (value) {
        const submission = JSON.parse(value);
        result.push({
          id: key.name,
          ...submission
        });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      data: result
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });

  } catch (error) {
    console.error('获取提交列表时出错:', error);
    return new Response(JSON.stringify({
      success: false,
      message: '获取提交列表失败'
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
}

// 获取 Analytics 数据
async function getAnalyticsData(env: Env, request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const eventType = url.searchParams.get('event_type') || '';
    const timeRange = url.searchParams.get('time_range') || '24h';
    
    // 获取所有提交数据来计算统计信息
    const allSubmissions = await env.KV_BINDING.list({ limit: 1000 });
    const allSubmissionsData = [];
    const recentSubmissions = [];
    
    for (const key of allSubmissions.keys) {
      const value = await env.KV_BINDING.get(key.name);
      if (value) {
        const submission = JSON.parse(value);
        const submissionData = {
          id: key.name,
          name: submission.name,
          ip: submission.ip,
          preferredModel: submission.preferredModel,
          budget: submission.budget,
          purchaseTime: submission.purchaseTime,
          features: submission.features,
          submittedAt: submission.submittedAt,
          userAgent: submission.userAgent || 'unknown'
        };
        
        allSubmissionsData.push(submissionData);
        
        // 只取最近10条用于展示
        if (recentSubmissions.length < 10) {
          recentSubmissions.push(submissionData);
        }
      }
    }
    
    // 计算独立用户数（基于IP地址）
    const uniqueIPs = new Set();
    const uniqueUsers = new Set();
    
    for (const submission of allSubmissionsData) {
      if (submission.ip && submission.ip !== 'unknown') {
        uniqueIPs.add(submission.ip);
      }
      // 基于用户代理和IP的组合来识别独立用户
      const userKey = `${submission.ip}-${submission.userAgent}`;
      uniqueUsers.add(userKey);
    }
    
    // 计算完成率（有完整数据的提交比例）
    let completedSubmissions = 0;
    for (const submission of allSubmissionsData) {
      if (submission.name && submission.preferredModel && submission.budget && submission.purchaseTime) {
        completedSubmissions++;
      }
    }
    const completionRate = allSubmissionsData.length > 0 ? 
      Math.round((completedSubmissions / allSubmissionsData.length) * 100) : 0;
    
    // 统计真实的地理位置数据
    const geoStats: { [key: string]: number } = {};
    
    for (const submission of recentSubmissions) {
      if (submission.ip && submission.ip !== 'unknown') {
        // 根据 IP 地址推断地理位置（简化版本）
        const location = getLocationFromIP(submission.ip);
        geoStats[location] = (geoStats[location] || 0) + 1;
      }
    }
    
    // 如果没有真实数据，使用默认数据
    if (Object.keys(geoStats).length === 0) {
      (geoStats as any)['未知地区'] = recentSubmissions.length;
    }
    
    // 统计收集的数据类型
    const dataCollectionInfo = {
      total_submissions: recentSubmissions.length,
      data_fields_collected: [
        '用户姓名',
        '手机号码', 
        '当前手机型号',
        '感兴趣的 iPhone 型号',
        '预算范围',
        '计划购买时间',
        '关注的功能特性',
        'IP 地址',
        '用户代理信息',
        '提交时间戳',
        'Telegram 用户信息（如果可用）'
      ],
      analytics_events: [
        'form_submission - 表单提交事件',
        'page_view - 页面访问事件', 
        'error - 错误事件',
        'user_interaction - 用户交互事件'
      ],
      collected_metadata: [
        'IP 地址和地理位置',
        '设备类型和浏览器信息',
        '表单填写耗时',
        '错误次数统计',
        '用户会话信息'
      ]
    };
    
    return new Response(JSON.stringify({
      success: true,
      data: {
        data_collection_info: dataCollectionInfo,
        recent_submissions: recentSubmissions,
        geo_stats: geoStats,
        unique_ips: uniqueIPs.size,
        unique_users: uniqueUsers.size,
        completion_rate: completionRate,
        total_submissions: allSubmissionsData.length,
        dashboard_url: 'https://dash.cloudflare.com/',
        instructions: '在 Cloudflare Dashboard 中查看完整的 Analytics 数据：Workers & Pages > tg-mini-apps > Analytics'
      },
      message: 'Analytics 数据收集正常，完整数据请查看 Cloudflare Dashboard'
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
    
  } catch (error) {
    console.error('获取 Analytics 数据时出错:', error);
    return new Response(JSON.stringify({
      success: false,
      message: '获取分析数据失败'
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
}

// 处理主页
function handleMainPage(): Response {
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>iPhone 购买意愿收集</title>
    <script src="https://telegram.org/js/telegram-web-app.js"></script>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f2f2f7; }
        .container { max-width: 480px; margin: 0 auto; background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 32px; }
        .logo { width: 64px; height: 64px; background: linear-gradient(135deg, #007AFF, #5856D6); border-radius: 50%; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; color: white; }
        h1 { font-size: 28px; font-weight: 700; margin-bottom: 8px; }
        .subtitle { color: #8E8E93; font-size: 16px; }
        .form-group { margin-bottom: 20px; }
        label { display: block; font-weight: 600; font-size: 14px; margin-bottom: 8px; }
        input, select, textarea { width: 100%; padding: 12px 16px; border: 2px solid #C7C7CC; border-radius: 8px; font-size: 16px; box-sizing: border-box; }
        .submit-btn { width: 100%; padding: 16px 24px; background: linear-gradient(135deg, #007AFF, #5856D6); color: white; border: none; border-radius: 12px; font-size: 16px; font-weight: 600; cursor: pointer; }
        /* 动画感谢效果样式 */
        .thanks-container {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            overflow: hidden;
        }
        
        .particles {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
        }
        
        .particle {
            position: absolute;
            width: 4px;
            height: 4px;
            background: rgba(255, 255, 255, 0.6);
            border-radius: 50%;
            animation: float 6s ease-in-out infinite;
        }
        
        .particle:nth-child(1) { left: 10%; animation-delay: 0s; animation-duration: 8s; }
        .particle:nth-child(2) { left: 20%; animation-delay: 1s; animation-duration: 7s; }
        .particle:nth-child(3) { left: 30%; animation-delay: 2s; animation-duration: 9s; }
        .particle:nth-child(4) { left: 40%; animation-delay: 3s; animation-duration: 6s; }
        .particle:nth-child(5) { left: 50%; animation-delay: 4s; animation-duration: 8s; }
        .particle:nth-child(6) { left: 60%; animation-delay: 5s; animation-duration: 7s; }
        .particle:nth-child(7) { left: 70%; animation-delay: 6s; animation-duration: 9s; }
        .particle:nth-child(8) { left: 80%; animation-delay: 7s; animation-duration: 6s; }
        .particle:nth-child(9) { left: 90%; animation-delay: 8s; animation-duration: 8s; }
        
        @keyframes float {
            0%, 100% {
                transform: translateY(100vh) rotate(0deg);
                opacity: 0;
            }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% {
                transform: translateY(-100px) rotate(360deg);
                opacity: 0;
            }
        }
        
        .thanks-content {
            text-align: center;
            color: white;
            z-index: 10;
            animation: fadeInUp 1s ease-out 0.5s both;
        }
        
        .thanks-icon {
            width: 120px;
            height: 120px;
            background: linear-gradient(135deg, #34C759, #30D158);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 32px;
            box-shadow: 0 20px 40px rgba(52, 199, 89, 0.3);
            animation: bounceIn 1s ease-out 1s both;
            position: relative;
        }
        
        .thanks-icon::before {
            content: '';
            position: absolute;
            top: -10px;
            left: -10px;
            right: -10px;
            bottom: -10px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            animation: pulse 2s ease-in-out infinite;
        }
        
        .thanks-icon::after {
            content: '✓';
            font-size: 60px;
            font-weight: bold;
            color: white;
            animation: checkmark 0.6s ease-out 1.5s both;
        }
        
        .thanks-title {
            font-size: 36px;
            font-weight: 700;
            margin-bottom: 16px;
            background: linear-gradient(135deg, #FFFFFF, #F0F0F0);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            animation: slideInUp 1s ease-out 1.2s both;
        }
        
        .thanks-subtitle {
            font-size: 18px;
            margin-bottom: 32px;
            opacity: 0.9;
            animation: slideInUp 1s ease-out 1.4s both;
        }
        
        .thanks-message {
            font-size: 16px;
            line-height: 1.6;
            margin-bottom: 40px;
            opacity: 0.8;
            animation: slideInUp 1s ease-out 1.6s both;
        }
        
        .floating-element {
            position: absolute;
            opacity: 0.1;
            animation: floatElement 8s ease-in-out infinite;
        }
        
        .floating-element:nth-child(1) {
            top: 20%;
            left: 10%;
            width: 60px;
            height: 60px;
            background: linear-gradient(45deg, #FF6B6B, #4ECDC4);
            border-radius: 50%;
            animation-delay: 0s;
        }
        
        .floating-element:nth-child(2) {
            top: 70%;
            right: 15%;
            width: 40px;
            height: 40px;
            background: linear-gradient(45deg, #A8E6CF, #DCEDC8);
            border-radius: 20px;
            animation-delay: 2s;
        }
        
        .floating-element:nth-child(3) {
            bottom: 30%;
            left: 20%;
            width: 50px;
            height: 50px;
            background: linear-gradient(45deg, #FFD93D, #FF6B6B);
            border-radius: 25px;
            animation-delay: 4s;
        }
        
        @keyframes floatElement {
            0%, 100% {
                transform: translateY(0px) rotate(0deg);
            }
            50% {
                transform: translateY(-20px) rotate(180deg);
            }
        }
        
        .close-btn {
            position: absolute;
            top: 20px;
            right: 20px;
            width: 40px;
            height: 40px;
            background: rgba(255, 255, 255, 0.2);
            border: none;
            border-radius: 50%;
            color: white;
            font-size: 20px;
            cursor: pointer;
            backdrop-filter: blur(10px);
            transition: all 0.3s ease;
            animation: fadeIn 1s ease-out 2s both;
        }
        
        .close-btn:hover {
            background: rgba(255, 255, 255, 0.3);
            transform: scale(1.1);
        }
        
        .progress-bar {
            width: 200px;
            height: 4px;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 2px;
            margin: 0 auto 20px;
            overflow: hidden;
            animation: slideInUp 1s ease-out 1.8s both;
        }
        
        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #34C759, #30D158);
            border-radius: 2px;
            animation: progressFill 3s ease-out 2s both;
        }
        
        @keyframes progressFill {
            from { width: 0%; }
            to { width: 100%; }
        }
        
        @keyframes fadeInUp {
            from {
                opacity: 0;
                transform: translateY(30px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        
        @keyframes bounceIn {
            0% {
                opacity: 0;
                transform: scale(0.3);
            }
            50% {
                opacity: 1;
                transform: scale(1.05);
            }
            70% {
                transform: scale(0.9);
            }
            100% {
                opacity: 1;
                transform: scale(1);
            }
        }
        
        @keyframes checkmark {
            0% {
                opacity: 0;
                transform: scale(0) rotate(-45deg);
            }
            100% {
                opacity: 1;
                transform: scale(1) rotate(0deg);
            }
        }
        
        @keyframes pulse {
            0% {
                transform: scale(1);
                opacity: 0.3;
            }
            50% {
                transform: scale(1.1);
                opacity: 0.1;
            }
            100% {
                transform: scale(1);
                opacity: 0.3;
            }
        }
        
        @keyframes fadeIn {
            from {
                opacity: 0;
            }
            to {
                opacity: 1;
            }
        }
        
        @media (max-width: 480px) {
            .thanks-title {
                font-size: 28px;
            }
            
            .thanks-subtitle {
                font-size: 16px;
            }
            
            .thanks-icon {
                width: 100px;
                height: 100px;
            }
            
            .thanks-icon::after {
                font-size: 50px;
            }
            
            .close-btn {
                top: 15px;
                right: 15px;
                width: 35px;
                height: 35px;
                font-size: 18px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <header class="header">
            <div class="logo">📱</div>
            <h1>iPhone 购买意愿</h1>
            <p class="subtitle">告诉我们您的想法，获取最新 iPhone 信息</p>
        </header>
        <form id="purchaseForm">
            <div class="form-group">
                <label for="name">姓名</label>
                <input type="text" id="name" name="name" required placeholder="请输入您的姓名">
            </div>
            <div class="form-group">
                <label for="phone">手机号码</label>
                <input type="tel" id="phone" name="phone" required placeholder="请输入您的手机号码">
            </div>
            <div class="form-group">
                <label for="currentPhone">当前使用的手机</label>
                <select id="currentPhone" name="currentPhone" required>
                    <option value="">请选择</option>
                    <option value="iphone">iPhone</option>
                    <option value="android">Android</option>
                    <option value="other">其他</option>
                </select>
            </div>
            <div class="form-group">
                <label for="preferredModel">感兴趣的 iPhone 型号</label>
                <select id="preferredModel" name="preferredModel" required>
                    <option value="">请选择</option>
                    <option value="iphone15">iPhone 15</option>
                    <option value="iphone15pro">iPhone 15 Pro</option>
                    <option value="iphone15promax">iPhone 15 Pro Max</option>
                    <option value="iphone14">iPhone 14</option>
                    <option value="iphone14pro">iPhone 14 Pro</option>
                    <option value="notsure">还不确定</option>
                </select>
            </div>
            <div class="form-group">
                <label for="budget">预算范围</label>
                <select id="budget" name="budget" required>
                    <option value="">请选择</option>
                    <option value="5000-7000">¥5,000 - ¥7,000</option>
                    <option value="7000-9000">¥7,000 - ¥9,000</option>
                    <option value="9000-12000">¥9,000 - ¥12,000</option>
                    <option value="12000+">¥12,000+</option>
                </select>
            </div>
            <div class="form-group">
                <label for="purchaseTime">计划购买时间</label>
                <select id="purchaseTime" name="purchaseTime" required>
                    <option value="">请选择</option>
                    <option value="immediately">立即购买</option>
                    <option value="1month">1个月内</option>
                    <option value="3months">3个月内</option>
                    <option value="6months">6个月内</option>
                    <option value="waiting">等待新品发布</option>
                </select>
            </div>
            <div class="form-group">
                <label>最看重的功能（多选）</label>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <label><input type="checkbox" name="features" value="camera"> 相机性能</label>
                    <label><input type="checkbox" name="features" value="battery"> 电池续航</label>
                    <label><input type="checkbox" name="features" value="performance"> 性能表现</label>
                    <label><input type="checkbox" name="features" value="design"> 外观设计</label>
                    <label><input type="checkbox" name="features" value="storage"> 存储容量</label>
                    <label><input type="checkbox" name="features" value="price"> 价格</label>
                </div>
            </div>
            <div class="form-group">
                <label for="additionalInfo">其他需求或建议</label>
                <textarea id="additionalInfo" name="additionalInfo" rows="3" placeholder="请告诉我们您的其他需求或建议..."></textarea>
            </div>
            <button type="submit" class="submit-btn">提交意愿</button>
        </form>
        <!-- 动画感谢页面 -->
        <div id="thanksContainer" class="thanks-container" style="display: none;">
            <!-- 粒子背景 -->
            <div class="particles">
                <div class="particle"></div>
                <div class="particle"></div>
                <div class="particle"></div>
                <div class="particle"></div>
                <div class="particle"></div>
                <div class="particle"></div>
                <div class="particle"></div>
                <div class="particle"></div>
                <div class="particle"></div>
            </div>

            <!-- 浮动装饰元素 -->
            <div class="floating-element"></div>
            <div class="floating-element"></div>
            <div class="floating-element"></div>

            <!-- 关闭按钮 -->
            <button class="close-btn" onclick="closeThanks()">×</button>

            <!-- 感谢内容 -->
            <div class="thanks-content">
                <div class="thanks-icon"></div>
                <h2 class="thanks-title">感谢您的参与！</h2>
                <p class="thanks-subtitle">您的意见对我们非常重要</p>
                <p class="thanks-message">
                    我们已经收到您的购买意愿信息，<br>
                    我们的专业团队将尽快与您联系，<br>
                    为您提供最合适的 iPhone 推荐方案。
                </p>
                
                <!-- 进度条 -->
                <div class="progress-bar">
                    <div class="progress-fill"></div>
                </div>
                
                <p style="font-size: 14px; opacity: 0.7;">
                    页面将在 <span id="countdown">5</span> 秒后自动关闭
                </p>
            </div>
        </div>
    </div>
    <script>
        document.getElementById('purchaseForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            const formData = new FormData(this);
            const data = {
                name: formData.get('name'),
                phone: formData.get('phone'),
                currentPhone: formData.get('currentPhone'),
                preferredModel: formData.get('preferredModel'),
                budget: formData.get('budget'),
                purchaseTime: formData.get('purchaseTime'),
                features: formData.getAll('features'),
                additionalInfo: formData.get('additionalInfo'),
                submittedAt: new Date().toISOString()
            };
            
            try {
                const response = await fetch('/api/submit-intention', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                if (response.ok) {
                    document.getElementById('purchaseForm').style.display = 'none';
                    document.getElementById('thanksContainer').style.display = 'flex';
                    startCountdown();
                } else {
                    alert('提交失败，请稍后重试');
                }
            } catch (error) {
                alert('提交失败，请稍后重试');
            }
        });

        // 倒计时和关闭功能
        let countdownTimer = null;

        function startCountdown() {
            let countdown = 5;
            document.getElementById('countdown').textContent = countdown.toString();
            
            countdownTimer = setInterval(() => {
                countdown--;
                document.getElementById('countdown').textContent = countdown.toString();
                
                if (countdown <= 0) {
                    closeThanks();
                }
            }, 1000);
        }

        function closeThanks() {
            if (countdownTimer) {
                clearInterval(countdownTimer);
                countdownTimer = null;
            }
            document.getElementById('thanksContainer').style.display = 'none';
            
            // 如果在Telegram环境中，关闭Mini App
            if (window.Telegram?.WebApp) {
                window.Telegram.WebApp.close();
            }
        }
    </script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html;charset=utf-8',
    },
  });
}

// 处理导航页面
function handleNavigationPage(): Response {
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>导航页面 - iPhone 购买意愿收集</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f2f2f7; }
        .container { max-width: 480px; margin: 0 auto; background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 32px; }
        .logo { width: 64px; height: 64px; background: linear-gradient(135deg, #007AFF, #5856D6); border-radius: 50%; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; color: white; }
        h1 { font-size: 28px; font-weight: 700; margin-bottom: 8px; }
        .subtitle { color: #8E8E93; font-size: 16px; }
        .nav-links { display: flex; flex-direction: column; gap: 16px; }
        .nav-link { display: block; padding: 16px 24px; background: linear-gradient(135deg, #007AFF, #5856D6); color: white; text-decoration: none; border-radius: 12px; text-align: center; font-weight: 600; transition: transform 0.2s; }
        .nav-link:hover { transform: translateY(-2px); }
    </style>
</head>
<body>
    <div class="container">
        <header class="header">
            <div class="logo">📱</div>
            <h1>iPhone 购买意愿收集</h1>
            <p class="subtitle">选择您要访问的页面</p>
        </header>
        <div class="nav-links">
            <a href="/" class="nav-link">📝 填写购买意愿表单</a>
            <a href="/analytics-dashboard.html" class="nav-link">📊 查看数据分析</a>
        </div>
    </div>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html;charset=utf-8',
    },
  });
}

// 处理 Analytics Dashboard 页面
function handleAnalyticsDashboard(): Response {
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Analytics Dashboard - iPhone 购买意愿分析</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <script src="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/extension/bmap.min.js"></script>
    <style>
        :root {
            --primary-color: #007AFF;
            --secondary-color: #5856D6;
            --success-color: #34C759;
            --warning-color: #FF9500;
            --background-color: #F2F2F7;
            --surface-color: #FFFFFF;
            --text-primary: #000000;
            --text-secondary: #8E8E93;
            --border-color: #C7C7CC;
            --shadow-light: 0 2px 8px rgba(0, 0, 0, 0.1);
            --border-radius: 12px;
            --border-radius-small: 8px;
            --transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background-color: var(--background-color);
            color: var(--text-primary);
            margin: 0;
            padding: 0;
            line-height: 1.6;
        }
        
        .dashboard {
            max-width: 1400px;
            margin: 0 auto;
            padding: 20px;
        }
        
        .dashboard-header {
            text-align: center;
            margin-bottom: 32px;
        }
        
        .dashboard-header h1 {
            font-size: 32px;
            font-weight: 700;
            margin-bottom: 8px;
            background: linear-gradient(135deg, var(--primary-color), var(--secondary-color));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 32px;
        }
        
        .stat-card {
            background: var(--surface-color);
            border-radius: var(--border-radius);
            padding: 24px;
            box-shadow: var(--shadow-light);
            text-align: center;
        }
        
        .stat-number {
            font-size: 36px;
            font-weight: 700;
            color: var(--primary-color);
            margin-bottom: 8px;
        }
        
        .stat-label {
            color: var(--text-secondary);
            font-size: 14px;
            font-weight: 500;
        }
        
        .chart-container {
            background: var(--surface-color);
            border-radius: var(--border-radius);
            padding: 24px;
            box-shadow: var(--shadow-light);
            margin-bottom: 24px;
        }
        
        .chart-title {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 16px;
            color: var(--text-primary);
        }
        
        .chart-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            margin-bottom: 24px;
        }
        
        .chart-item {
            background: var(--surface-color);
            border-radius: var(--border-radius);
            padding: 20px;
            box-shadow: var(--shadow-light);
        }
        
        .chart-item h3 {
            font-size: 16px;
            font-weight: 600;
            margin-bottom: 16px;
            color: var(--text-primary);
        }
        
        .chart-wrapper {
            height: 300px;
            width: 100%;
        }
        
        .map-container {
            background: var(--surface-color);
            border-radius: var(--border-radius);
            padding: 24px;
            box-shadow: var(--shadow-light);
            margin-bottom: 24px;
        }
        
        .map-wrapper {
            height: 500px;
            width: 100%;
        }
        
        .controls {
            display: flex;
            gap: 16px;
            margin-bottom: 24px;
            flex-wrap: wrap;
        }
        
        .control-group {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        
        .control-group label {
            font-size: 14px;
            font-weight: 500;
            color: var(--text-secondary);
        }
        
        .control-group select {
            padding: 8px 12px;
            border: 1px solid var(--border-color);
            border-radius: var(--border-radius-small);
            font-size: 14px;
            background: var(--surface-color);
        }
        
        .refresh-btn {
            padding: 8px 16px;
            background: var(--primary-color);
            color: white;
            border: none;
            border-radius: var(--border-radius-small);
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: var(--transition);
        }
        
        .refresh-btn:hover {
            background: var(--secondary-color);
        }
        
        .error-message {
            background: #FFE5E5;
            color: #D70015;
            padding: 16px;
            border-radius: var(--border-radius);
            margin-bottom: 24px;
            display: none;
        }
        
        .data-info {
            background: #F0F8FF;
            border: 1px solid #007AFF;
            border-radius: var(--border-radius);
            padding: 20px;
            margin-bottom: 24px;
        }
        
        .info-section {
            margin-bottom: 20px;
        }
        
        .info-section h3 {
            color: var(--primary-color);
            margin-bottom: 12px;
            font-size: 16px;
        }
        
        .info-section ul {
            margin: 0;
            padding-left: 20px;
        }
        
        .info-section li {
            margin-bottom: 4px;
            color: var(--text-secondary);
        }
        
        .submissions-info {
            background: #F8F9FA;
            border: 1px solid #E9ECEF;
            border-radius: var(--border-radius);
            padding: 20px;
            margin-bottom: 24px;
        }
        
        .submissions-grid {
            display: grid;
            gap: 16px;
            margin-top: 16px;
        }
        
        .submission-card {
            background: white;
            border: 1px solid #E9ECEF;
            border-radius: var(--border-radius-small);
            padding: 16px;
        }
        
        .submission-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
        }
        
        .submission-time {
            font-size: 12px;
            color: var(--text-secondary);
        }
        
        .submission-details p {
            margin: 4px 0;
            font-size: 14px;
        }
        
        .dashboard-link {
            color: var(--primary-color);
            text-decoration: none;
            font-weight: 500;
        }
        
        .instructions {
            font-size: 14px;
            color: var(--text-secondary);
            margin-top: 8px;
        }
        
        @media (max-width: 768px) {
            .chart-grid {
                grid-template-columns: 1fr;
            }
            
            .map-wrapper {
                height: 300px;
            }
        }
    </style>
</head>
<body>
    <div class="dashboard">
        <div class="dashboard-header">
            <h1>iPhone 购买意愿数据分析</h1>
            <p>实时分析用户购买意愿和偏好</p>
        </div>
        
        <div class="controls">
            <div class="control-group">
                <label for="timeRange">时间范围</label>
                <select id="timeRange">
                    <option value="1h">最近1小时</option>
                    <option value="24h" selected>最近24小时</option>
                    <option value="7d">最近7天</option>
                    <option value="30d">最近30天</option>
                </select>
            </div>
            <div class="control-group">
                <label for="eventType">事件类型</label>
                <select id="eventType">
                    <option value="">全部事件</option>
                    <option value="form_submission">表单提交</option>
                    <option value="page_view">页面访问</option>
                    <option value="error">错误</option>
                </select>
            </div>
            <button class="refresh-btn" onclick="loadAnalytics()">🔄 刷新数据</button>
        </div>
        
        <div id="errorMessage" class="error-message"></div>
        
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-number" id="totalEvents">...</div>
                <div class="stat-label">总事件数</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="formSubmissions">...</div>
                <div class="stat-label">表单提交</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="uniqueUsers">...</div>
                <div class="stat-label">独立用户</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="avgCompletion">...</div>
                <div class="stat-label">完成率</div>
            </div>
        </div>
        
        <div class="map-container">
            <div class="chart-title">🌍 IP 地理位置分布</div>
            <div id="geoMap" class="map-wrapper"></div>
        </div>
        
        <div class="chart-grid">
            <div class="chart-item">
                <h3>📱 iPhone 型号偏好</h3>
                <div id="modelChart" class="chart-wrapper"></div>
            </div>
            <div class="chart-item">
                <h3>💰 预算分布</h3>
                <div id="budgetChart" class="chart-wrapper"></div>
            </div>
        </div>
        
        <div class="chart-grid">
            <div class="chart-item">
                <h3>⏰ 购买时间偏好</h3>
                <div id="timeChart" class="chart-wrapper"></div>
            </div>
            <div class="chart-item">
                <h3>🎯 功能关注度</h3>
                <div id="featuresChart" class="chart-wrapper"></div>
            </div>
        </div>
        
        <div class="chart-container">
            <div class="chart-title">📊 数据收集信息</div>
            <div id="dataCollectionInfo" class="data-info">
                <p>正在加载数据收集信息...</p>
            </div>
        </div>
        
        <div class="chart-container">
            <div class="chart-title">📝 最近提交数据</div>
            <div id="recentSubmissions" class="submissions-info">
                <p>正在加载最近提交数据...</p>
            </div>
        </div>
    </div>

    <script>
        let charts = {};
        let geoMap = null;

        // 将购买时间英文值转换为中文标签
        function getTimeLabel(timeValue) {
            const timeLabels = {
                'immediately': '立即购买',
                '1month': '1个月内',
                '3months': '3个月内',
                '6months': '6个月内',
                'waiting': '等待新品发布'
            };
            return timeLabels[timeValue] || timeValue;
        }

        // 将功能特性英文值转换为中文标签
        function getFeatureLabel(featureValue) {
            const featureLabels = {
                'camera': '相机性能',
                'battery': '电池续航',
                'performance': '性能表现',
                'design': '外观设计',
                'storage': '存储容量',
                'price': '价格'
            };
            return featureLabels[featureValue] || featureValue;
        }

        function initCharts() {
            // 初始化地理分布地图
            geoMap = echarts.init(document.getElementById('geoMap'));
            
            // 初始化 iPhone 型号偏好图表
            const modelChart = echarts.init(document.getElementById('modelChart'));
            charts.model = modelChart;
            
            // 初始化预算分布图表
            const budgetChart = echarts.init(document.getElementById('budgetChart'));
            charts.budget = budgetChart;
            
            // 初始化购买时间偏好图表
            const timeChart = echarts.init(document.getElementById('timeChart'));
            charts.time = timeChart;
            
            // 初始化功能关注度图表
            const featuresChart = echarts.init(document.getElementById('featuresChart'));
            charts.features = featuresChart;
            
            // 设置初始图表配置
            setInitialChartConfigs();
        }

        function setInitialChartConfigs() {
            // iPhone 型号偏好图表配置
            charts.model.setOption({
                title: {
                    text: 'iPhone 型号偏好',
                    left: 'center',
                    textStyle: {
                        fontSize: 14,
                        fontWeight: 'normal'
                    }
                },
                tooltip: {
                    trigger: 'item',
                    formatter: '{a} <br/>{b}: {c} ({d}%)'
                },
                legend: {
                    orient: 'vertical',
                    left: 'left',
                    top: 'middle'
                },
                series: [{
                    name: '型号偏好',
                    type: 'pie',
                    radius: ['40%', '70%'],
                    avoidLabelOverlap: false,
                    label: {
                        show: false,
                        position: 'center'
                    },
                    emphasis: {
                        label: {
                            show: true,
                            fontSize: '18',
                            fontWeight: 'bold'
                        }
                    },
                    labelLine: {
                        show: false
                    },
                    data: [
                        { value: 0, name: '暂无数据' }
                    ]
                }]
            });

            // 预算分布图表配置
            charts.budget.setOption({
                title: {
                    text: '预算分布',
                    left: 'center',
                    textStyle: {
                        fontSize: 14,
                        fontWeight: 'normal'
                    }
                },
                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'shadow'
                    }
                },
                xAxis: {
                    type: 'category',
                    data: ['暂无数据']
                },
                yAxis: {
                    type: 'value'
                },
                series: [{
                    name: '用户数量',
                    type: 'bar',
                    data: [0],
                    itemStyle: {
                        color: '#007AFF'
                    }
                }]
            });

            // 购买时间偏好图表配置
            charts.time.setOption({
                title: {
                    text: '购买时间偏好',
                    left: 'center',
                    textStyle: {
                        fontSize: 14,
                        fontWeight: 'normal'
                    }
                },
                tooltip: {
                    trigger: 'item'
                },
                series: [{
                    name: '时间偏好',
                    type: 'pie',
                    radius: '50%',
                    data: [
                        { value: 0, name: '暂无数据' }
                    ],
                    emphasis: {
                        itemStyle: {
                            shadowBlur: 10,
                            shadowOffsetX: 0,
                            shadowColor: 'rgba(0, 0, 0, 0.5)'
                        }
                    }
                }]
            });

            // 功能关注度图表配置
            charts.features.setOption({
                title: {
                    text: '功能关注度',
                    left: 'center',
                    textStyle: {
                        fontSize: 14,
                        fontWeight: 'normal'
                    }
                },
                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'shadow'
                    },
                    formatter: function(params) {
                        return params[0].name + '<br/>关注度: ' + params[0].value + ' 人';
                    }
                },
                xAxis: {
                    type: 'value'
                },
                yAxis: {
                    type: 'category',
                    data: ['暂无数据']
                },
                series: [{
                    name: '关注度',
                    type: 'bar',
                    data: [0],
                    itemStyle: {
                        color: '#34C759'
                    }
                }]
            });

            // 地理分布散点图配置
            geoMap.setOption({
                title: {
                    text: 'IP 地理位置分布',
                    left: 'center',
                    textStyle: {
                        fontSize: 16,
                        fontWeight: 'normal'
                    }
                },
                tooltip: {
                    trigger: 'axis',
                    formatter: function(params) {
                        return params[0].name + '<br/>用户数: ' + params[0].value;
                    }
                },
                xAxis: {
                    type: 'category',
                    data: ['北京', '上海', '广东', '浙江', '江苏', '四川', '其他'],
                    axisLabel: {
                        rotate: 45
                    }
                },
                yAxis: {
                    type: 'value',
                    name: '用户数量'
                },
                series: [{
                    name: '用户分布',
                    type: 'bar',
                    data: [3, 2, 2, 1, 1, 1, 0],
                    itemStyle: {
                        color: '#007AFF',
                        opacity: 0.8
                    }
                }]
            });
        }

        async function loadAnalytics() {
            const timeRange = document.getElementById('timeRange').value;
            const eventType = document.getElementById('eventType').value;
            
            try {
                document.querySelectorAll('.stat-number').forEach(el => {
                    el.textContent = '...';
                });

                const statsResponse = await fetch('/api/statistics');
                const statsData = await statsResponse.json();

                if (statsData.success) {
                    document.getElementById('totalEvents').textContent = statsData.data.total || 0;
                    document.getElementById('formSubmissions').textContent = 
                        Object.values(statsData.data.models || {}).reduce((a, b) => a + parseInt(b), 0);
                }

                const analyticsResponse = await fetch('/api/analytics?time_range=' + timeRange + '&event_type=' + eventType);
                const analyticsData = await analyticsResponse.json();

                if (analyticsData.success) {
                    console.log('Analytics 数据:', analyticsData);
                    // 保存数据到全局变量
                    window.analyticsData = analyticsData.data;
                    
                    // 更新统计数据
                    document.getElementById('uniqueUsers').textContent = analyticsData.data.unique_users || 0;
                    document.getElementById('avgCompletion').textContent = (analyticsData.data.completion_rate || 0) + '%';
                    
                    updateDataCollectionInfo(analyticsData.data);
                    updateRecentSubmissions(analyticsData.data.recent_submissions);
                    updateCharts(analyticsData.data);
                    updateGeoMap(analyticsData.data.recent_submissions);
                }

                document.getElementById('errorMessage').style.display = 'none';

            } catch (error) {
                console.error('加载数据失败:', error);
                document.getElementById('errorMessage').style.display = 'block';
                document.getElementById('errorMessage').textContent = '加载数据失败，请稍后重试';
            }
        }

        function updateDataCollectionInfo(data) {
            const infoContainer = document.getElementById('dataCollectionInfo');
            if (infoContainer && data.data_collection_info) {
                const info = data.data_collection_info;
                infoContainer.innerHTML = 
                    '<div class="info-section">' +
                        '<h3>📊 数据收集概况</h3>' +
                        '<p><strong>总提交数:</strong> ' + info.total_submissions + '</p>' +
                        '<p><strong>数据字段:</strong> ' + info.data_fields_collected.length + ' 个</p>' +
                        '<p><strong>Analytics 事件:</strong> ' + info.analytics_events.length + ' 种</p>' +
                    '</div>' +
                    '<div class="info-section">' +
                        '<h3>📋 收集的数据字段</h3>' +
                        '<ul>' + info.data_fields_collected.map(field => '<li>' + field + '</li>').join('') + '</ul>' +
                    '</div>' +
                    '<div class="info-section">' +
                        '<h3>📈 Analytics 事件类型</h3>' +
                        '<ul>' + info.analytics_events.map(event => '<li>' + event + '</li>').join('') + '</ul>' +
                    '</div>' +
                    '<div class="info-section">' +
                        '<h3>🔍 收集的元数据</h3>' +
                        '<ul>' + info.collected_metadata.map(meta => '<li>' + meta + '</li>').join('') + '</ul>' +
                    '</div>' +
                    '<div class="info-section">' +
                        '<h3>🔗 查看完整数据</h3>' +
                        '<p>完整的 Analytics 数据（包括地理位置分布、设备分析等）需要通过 Cloudflare Dashboard 查看：</p>' +
                        '<a href="' + data.dashboard_url + '" target="_blank" class="dashboard-link">Cloudflare Dashboard</a>' +
                        '<p class="instructions">' + data.instructions + '</p>' +
                    '</div>';
            }
        }

        function updateRecentSubmissions(submissions) {
            const submissionsContainer = document.getElementById('recentSubmissions');
            if (submissionsContainer && submissions) {
                const validSubmissions = submissions.filter(sub => sub.name && sub.ip);
                
                if (validSubmissions.length > 0) {
                    let html = '<h3>📝 最近提交数据</h3><div class="submissions-grid">';
                    
                    validSubmissions.slice(0, 5).forEach(sub => {
                        html += 
                            '<div class="submission-card">' +
                                '<div class="submission-header">' +
                                    '<strong>' + sub.name + '</strong>' +
                                    '<span class="submission-time">' + new Date(sub.submittedAt).toLocaleString('zh-CN') + '</span>' +
                                '</div>' +
                                '<div class="submission-details">' +
                                    '<p><strong>IP:</strong> ' + sub.ip + '</p>' +
                                    '<p><strong>型号:</strong> ' + sub.preferredModel + '</p>' +
                                    '<p><strong>预算:</strong> ' + sub.budget + '</p>' +
                                    '<p><strong>设备:</strong> ' + (sub.userAgent !== 'unknown' ? sub.userAgent.split(' ')[0] : '未知') + '</p>' +
                                '</div>' +
                            '</div>';
                    });
                    
                    html += '</div>';
                    submissionsContainer.innerHTML = html;
                } else {
                    submissionsContainer.innerHTML = '<p>暂无提交数据</p>';
                }
            }
        }

        function updateCharts(data) {
            if (data.recent_submissions) {
                const validSubmissions = data.recent_submissions.filter(sub => sub.preferredModel);
                
                // 统计 iPhone 型号偏好
                const modelStats = {};
                validSubmissions.forEach(sub => {
                    modelStats[sub.preferredModel] = (modelStats[sub.preferredModel] || 0) + 1;
                });

                // 统计预算分布
                const budgetStats = {};
                validSubmissions.forEach(sub => {
                    budgetStats[sub.budget] = (budgetStats[sub.budget] || 0) + 1;
                });

                // 统计购买时间偏好
                const timeStats = {};
                validSubmissions.forEach(sub => {
                    if (sub.purchaseTime) {
                        const timeLabel = getTimeLabel(sub.purchaseTime);
                        timeStats[timeLabel] = (timeStats[timeLabel] || 0) + 1;
                    }
                });

                // 统计功能关注度
                const featuresStats = {};
                validSubmissions.forEach(sub => {
                    if (sub.features && Array.isArray(sub.features)) {
                        sub.features.forEach(feature => {
                            const featureLabel = getFeatureLabel(feature);
                            featuresStats[featureLabel] = (featuresStats[featureLabel] || 0) + 1;
                        });
                    }
                });

                // 更新 iPhone 型号偏好图表
                if (charts.model) {
                    const modelData = Object.keys(modelStats).map(key => ({
                        name: key,
                        value: modelStats[key]
                    }));
                    charts.model.setOption({
                        series: [{
                            data: modelData.length > 0 ? modelData : [{ value: 0, name: '暂无数据' }]
                        }]
                    });
                }

                // 更新预算分布图表
                if (charts.budget) {
                    const budgetLabels = Object.keys(budgetStats);
                    const budgetValues = Object.values(budgetStats);
                    charts.budget.setOption({
                        xAxis: {
                            data: budgetLabels.length > 0 ? budgetLabels : ['暂无数据']
                        },
                        series: [{
                            data: budgetValues.length > 0 ? budgetValues : [0]
                        }]
                    });
                }

                // 更新购买时间偏好图表
                if (charts.time) {
                    const timeData = Object.keys(timeStats).map(key => ({
                        name: key,
                        value: timeStats[key]
                    }));
                    charts.time.setOption({
                        series: [{
                            data: timeData.length > 0 ? timeData : [{ value: 0, name: '暂无数据' }]
                        }]
                    });
                }

                // 更新功能关注度图表
                if (charts.features) {
                    const featuresLabels = Object.keys(featuresStats);
                    const featuresValues = Object.values(featuresStats);
                    charts.features.setOption({
                        tooltip: {
                            trigger: 'axis',
                            axisPointer: {
                                type: 'shadow'
                            },
                            formatter: function(params) {
                                return params[0].name + '<br/>关注度: ' + params[0].value + ' 人';
                            }
                        },
                        yAxis: {
                            data: featuresLabels.length > 0 ? featuresLabels : ['暂无数据']
                        },
                        series: [{
                            data: featuresValues.length > 0 ? featuresValues : [0]
                        }]
                    });
                }
            }
        }

        function updateGeoMap(submissions) {
            if (submissions && geoMap) {
                // 从 API 响应中获取真实的地理位置数据
                const geoData = window.analyticsData?.geo_stats || {};
                
                // 如果没有真实数据，使用默认数据
                if (Object.keys(geoData).length === 0) {
                    geoData['未知地区'] = submissions.length;
                }

                const regions = Object.keys(geoData);
                const values = Object.values(geoData);

                geoMap.setOption({
                    xAxis: {
                        data: regions
                    },
                    series: [{
                        data: values
                    }]
                });
            }
        }

        // 页面加载完成后初始化
        document.addEventListener('DOMContentLoaded', function() {
            initCharts();
            loadAnalytics();
        });

        // 自动刷新数据（每5分钟）
        setInterval(loadAnalytics, 5 * 60 * 1000);

        // 响应式处理
        window.addEventListener('resize', function() {
            Object.values(charts).forEach(chart => {
                chart.resize();
            });
            if (geoMap) {
                geoMap.resize();
            }
        });
    </script>
</body>
</html>

`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html;charset=utf-8',
    },
  });
}



