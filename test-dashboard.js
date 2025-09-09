#!/usr/bin/env node

// 测试 Analytics Dashboard 访问
// 用于验证 Dashboard 页面是否可以正常访问

const fs = require('fs');
const path = require('path');

async function testDashboard() {
  console.log("🧪 测试 Analytics Dashboard...");
  
  // 检查文件是否存在
  const dashboardPath = path.join(__dirname, 'dist', 'analytics-dashboard.html');
  
  if (fs.existsSync(dashboardPath)) {
    console.log("✅ Analytics Dashboard 文件存在");
    
    // 读取文件内容
    const content = fs.readFileSync(dashboardPath, 'utf8');
    
    // 检查关键元素
    const checks = [
      { name: 'HTML 结构', test: content.includes('<!DOCTYPE html>') },
      { name: 'Dashboard 标题', test: content.includes('Analytics Dashboard') },
      { name: 'Chart.js 引用', test: content.includes('chart.js') },
      { name: '统计卡片', test: content.includes('stats-grid') },
      { name: '图表容器', test: content.includes('chart-container') },
      { name: 'JavaScript 功能', test: content.includes('loadAnalytics') }
    ];
    
    console.log("\n📋 功能检查:");
    checks.forEach(check => {
      const status = check.test ? '✅' : '❌';
      console.log(`  ${status} ${check.name}`);
    });
    
    // 检查文件大小
    const stats = fs.statSync(dashboardPath);
    console.log(`\n📊 文件信息:`);
    console.log(`  大小: ${(stats.size / 1024).toFixed(2)} KB`);
    console.log(`  最后修改: ${stats.mtime.toLocaleString()}`);
    
  } else {
    console.log("❌ Analytics Dashboard 文件不存在");
    console.log("请确保已运行 npm run build");
  }
  
  // 检查 dist 目录结构
  console.log("\n📁 dist 目录结构:");
  const distPath = path.join(__dirname, 'dist');
  if (fs.existsSync(distPath)) {
    const files = fs.readdirSync(distPath);
    files.forEach(file => {
      const filePath = path.join(distPath, file);
      const stats = fs.statSync(filePath);
      const size = stats.isDirectory() ? 'DIR' : `${(stats.size / 1024).toFixed(2)} KB`;
      console.log(`  ${stats.isDirectory() ? '📁' : '📄'} ${file} (${size})`);
    });
  } else {
    console.log("❌ dist 目录不存在");
  }
}

// 运行测试
testDashboard().catch(console.error);
