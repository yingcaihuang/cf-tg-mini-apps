#!/usr/bin/env node

// 测试线上部署访问情况
const baseURL = "https://tg-mini-apps.nfr-gcr-eastasia.workers.dev";

async function testDeployment() {
  console.log("🧪 测试线上部署访问情况...");
  console.log(`🌐 基础 URL: ${baseURL}`);
  
  const pages = [
    { name: "主页", path: "/" },
    { name: "导航页面", path: "/nav.html" },
    { name: "Analytics Dashboard", path: "/analytics-dashboard.html" },
    { name: "测试页面", path: "/test.html" },
    { name: "统计 API", path: "/api/statistics" },
    { name: "Analytics API", path: "/api/analytics" }
  ];
  
  console.log("\n📋 测试结果:");
  
  for (const page of pages) {
    try {
      const response = await fetch(`${baseURL}${page.path}`);
      const status = response.status;
      const statusText = response.statusText;
      
      let emoji = "❌";
      if (status >= 200 && status < 300) {
        emoji = "✅";
      } else if (status >= 300 && status < 400) {
        emoji = "🔄";
      }
      
      console.log(`  ${emoji} ${page.name}: ${status} ${statusText}`);
      
      // 对于 HTML 页面，检查内容
      if (status === 200 && page.path.endsWith('.html')) {
        const content = await response.text();
        const hasTitle = content.includes('<title>');
        const hasContent = content.length > 1000;
        console.log(`     📄 内容检查: ${hasTitle ? '✅ 有标题' : '❌ 无标题'} | ${hasContent ? '✅ 内容完整' : '❌ 内容过少'}`);
      }
      
      // 对于 API 端点，检查 JSON 响应
      if (status === 200 && page.path.startsWith('/api/')) {
        try {
          const json = await response.json();
          const hasSuccess = typeof json.success === 'boolean';
          console.log(`     📊 JSON 检查: ${hasSuccess ? '✅ 格式正确' : '❌ 格式错误'}`);
        } catch (e) {
          console.log(`     📊 JSON 检查: ❌ 无效 JSON`);
        }
      }
      
    } catch (error) {
      console.log(`  ❌ ${page.name}: 网络错误 - ${error.message}`);
    }
  }
  
  console.log("\n🔗 快速访问链接:");
  pages.forEach(page => {
    console.log(`  • ${page.name}: ${baseURL}${page.path}`);
  });
}

// 运行测试
testDeployment().catch(console.error);

