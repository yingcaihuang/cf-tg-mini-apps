const https = require('https');

// 测试 Analytics Engine 数据收集
async function testAnalytics() {
  console.log('🧪 测试 Analytics Engine 数据收集...\n');

  // 1. 测试表单提交（应该触发 Analytics 事件）
  console.log('1. 提交表单数据...');
  const formData = {
    name: "Analytics测试用户",
    phone: "13900139000",
    currentPhone: "iphone",
    preferredModel: "iphone15pro",
    budget: "9000-12000",
    purchaseTime: "3months",
    features: ["camera", "performance"],
    additionalInfo: "Analytics测试",
    submittedAt: new Date().toISOString()
  };

  try {
    const submitResponse = await makeRequest('POST', '/api/submit-intention', formData);
    console.log('✅ 表单提交成功:', submitResponse.data);
  } catch (error) {
    console.log('❌ 表单提交失败:', error.message);
  }

  // 2. 测试页面访问（应该触发页面访问事件）
  console.log('\n2. 访问主页面...');
  try {
    const pageResponse = await makeRequest('GET', '/');
    console.log('✅ 页面访问成功，状态码:', pageResponse.status);
  } catch (error) {
    console.log('❌ 页面访问失败:', error.message);
  }

  // 3. 检查 Analytics 数据
  console.log('\n3. 检查 Analytics 数据...');
  try {
    const analyticsResponse = await makeRequest('GET', '/api/analytics');
    console.log('✅ Analytics API 响应:', analyticsResponse);
  } catch (error) {
    console.log('❌ Analytics API 失败:', error.message);
  }

  console.log('\n📝 注意：Analytics Engine 的真实数据需要通过 Cloudflare Dashboard 查看');
  console.log('🔗 访问: https://dash.cloudflare.com/');
  console.log('📍 路径: Workers & Pages > tg-mini-apps > Analytics');
}

function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'tg-mini-apps.nfr-gcr-eastasia.workers.dev',
      port: 443,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Analytics-Test/1.0'
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const response = {
            status: res.statusCode,
            headers: res.headers,
            data: JSON.parse(body)
          };
          resolve(response);
        } catch (error) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: body
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

testAnalytics().catch(console.error);
