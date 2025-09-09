#!/usr/bin/env node

// API 测试脚本
// 用于测试 Cloudflare Workers 的 API 功能

const testData = {
  name: "测试用户",
  phone: "13800138000",
  currentPhone: "iphone",
  preferredModel: "iphone15pro",
  budget: "9000-12000",
  purchaseTime: "3months",
  features: ["camera", "performance", "battery"],
  additionalInfo: "这是一个测试提交",
  submittedAt: new Date().toISOString()
};

async function testAPI() {
  console.log("🧪 开始测试 API...");
  
  // 替换为你的 Worker URL
  const baseURL = "https://your-worker-name.your-subdomain.workers.dev";
  
  try {
    // 测试提交意愿
    console.log("📝 测试提交购买意愿...");
    const submitResponse = await fetch(`${baseURL}/api/submit-intention`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });
    
    if (submitResponse.ok) {
      const submitResult = await submitResponse.json();
      console.log("✅ 提交成功:", submitResult);
    } else {
      console.log("❌ 提交失败:", await submitResponse.text());
    }
    
    // 测试获取统计数据
    console.log("📊 测试获取统计数据...");
    const statsResponse = await fetch(`${baseURL}/api/statistics`);
    
    if (statsResponse.ok) {
      const statsResult = await statsResponse.json();
      console.log("✅ 统计数据:", statsResult);
    } else {
      console.log("❌ 获取统计数据失败:", await statsResponse.text());
    }
    
    // 测试获取提交列表
    console.log("📋 测试获取提交列表...");
    const listResponse = await fetch(`${baseURL}/api/submissions?limit=10`);
    
    if (listResponse.ok) {
      const listResult = await listResponse.json();
      console.log("✅ 提交列表:", listResult);
    } else {
      console.log("❌ 获取提交列表失败:", await listResponse.text());
    }
    
  } catch (error) {
    console.error("❌ 测试过程中出现错误:", error.message);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  console.log("请先部署你的 Worker，然后更新 baseURL 变量");
  console.log("然后运行: node test-api.js");
  // testAPI();
}

module.exports = { testAPI, testData };
