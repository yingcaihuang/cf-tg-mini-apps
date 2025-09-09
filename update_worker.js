const fs = require('fs');

// 读取新的 Analytics Dashboard HTML
const newHtml = fs.readFileSync('analytics-dashboard.html', 'utf8');

// 读取 Worker 文件
let workerContent = fs.readFileSync('src/worker/index.ts', 'utf8');

// 找到 handleAnalyticsDashboard 函数的开始和结束位置
const startMarker = 'function handleAnalyticsDashboard(): Response {';
const endMarker = '  return new Response(html, {';

const startIndex = workerContent.indexOf(startMarker);
if (startIndex === -1) {
  console.error('找不到 handleAnalyticsDashboard 函数');
  process.exit(1);
}

// 找到函数结束位置
const endIndex = workerContent.indexOf(endMarker, startIndex);
if (endIndex === -1) {
  console.error('找不到函数结束位置');
  process.exit(1);
}

// 提取函数开始部分（包括函数声明和 const html = `）
const functionStart = workerContent.substring(0, startIndex + startMarker.length);
const functionStartWithHtml = functionStart + '\n  const html = `' + newHtml + '`;\n\n';

// 提取函数结束部分
const functionEnd = workerContent.substring(endIndex);

// 组合新的内容
const newWorkerContent = functionStartWithHtml + functionEnd;

// 写回文件
fs.writeFileSync('src/worker/index.ts', newWorkerContent);

console.log('Worker 文件已更新');
