// 新的 Analytics Dashboard HTML 内容
const newAnalyticsDashboardHTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Analytics Dashboard - iPhone 购买意愿分析</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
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
            max-width: 1200px;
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
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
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
        
        .filters {
            display: flex;
            gap: 16px;
            margin-bottom: 24px;
            flex-wrap: wrap;
        }
        
        .filter-group {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        
        .filter-group label {
            font-size: 12px;
            font-weight: 600;
            color: var(--text-secondary);
        }
        
        .filter-group select {
            padding: 8px 12px;
            border: 2px solid var(--border-color);
            border-radius: var(--border-radius-small);
            font-size: 14px;
            background: var(--surface-color);
            color: var(--text-primary);
        }

        .data-info {
            max-height: 400px;
            overflow-y: auto;
        }

        .info-section {
            margin-bottom: 24px;
            padding: 16px;
            background: rgba(0, 122, 255, 0.05);
            border-radius: var(--border-radius);
            border-left: 4px solid var(--primary-color);
        }

        .info-section h3 {
            margin: 0 0 12px 0;
            font-size: 16px;
            font-weight: 600;
            color: var(--primary-color);
        }

        .info-section ul {
            margin: 8px 0;
            padding-left: 20px;
        }

        .info-section li {
            margin: 4px 0;
            font-size: 14px;
        }

        .dashboard-link {
            display: inline-block;
            padding: 8px 16px;
            background: var(--primary-color);
            color: white;
            text-decoration: none;
            border-radius: var(--border-radius);
            font-weight: 500;
            margin: 8px 0;
        }

        .dashboard-link:hover {
            background: var(--secondary-color);
        }

        .instructions {
            font-size: 12px;
            color: var(--text-secondary);
            margin-top: 8px;
        }

        .submissions-info {
            max-height: 400px;
            overflow-y: auto;
        }

        .submissions-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 16px;
        }

        .submission-card {
            background: rgba(0, 122, 255, 0.05);
            border: 1px solid rgba(0, 122, 255, 0.2);
            border-radius: var(--border-radius);
            padding: 16px;
        }

        .submission-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 1px solid rgba(0, 122, 255, 0.2);
        }

        .submission-time {
            font-size: 12px;
            color: var(--text-secondary);
        }

        .submission-details p {
            margin: 4px 0;
            font-size: 14px;
        }

        .submission-details strong {
            color: var(--primary-color);
        }
        
        .refresh-btn {
            padding: 8px 16px;
            background: var(--primary-color);
            color: white;
            border: none;
            border-radius: var(--border-radius-small);
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: var(--transition);
        }
        
        .refresh-btn:hover {
            background: var(--secondary-color);
        }
        
        .loading {
            text-align: center;
            padding: 40px;
            color: var(--text-secondary);
        }
        
        .error {
            background: #fee;
            border: 1px solid #fcc;
            color: #c33;
            padding: 16px;
            border-radius: var(--border-radius-small);
            margin-bottom: 24px;
        }
    </style>
</head>
<body>
    <div class="dashboard">
        <div class="dashboard-header">
            <h1>📊 Analytics Dashboard</h1>
            <p>iPhone 购买意愿数据分析</p>
        </div>

        <div class="filters">
            <div class="filter-group">
                <label>时间范围</label>
                <select id="timeRange">
                    <option value="1h">最近1小时</option>
                    <option value="24h" selected>最近24小时</option>
                    <option value="7d">最近7天</option>
                    <option value="30d">最近30天</option>
                </select>
            </div>
            <div class="filter-group">
                <label>事件类型</label>
                <select id="eventType">
                    <option value="">全部事件</option>
                    <option value="form_submission">表单提交</option>
                    <option value="page_view">页面访问</option>
                    <option value="error">错误</option>
                </select>
            </div>
            <div class="filter-group">
                <label>&nbsp;</label>
                <button class="refresh-btn" onclick="loadAnalytics()">🔄 刷新数据</button>
            </div>
        </div>

        <div id="errorMessage" class="error" style="display: none;"></div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-number" id="totalEvents">-</div>
                <div class="stat-label">总事件数</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="formSubmissions">-</div>
                <div class="stat-label">表单提交</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="pageViews">-</div>
                <div class="stat-label">页面访问</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="errors">-</div>
                <div class="stat-label">错误数量</div>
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

        <div class="chart-container">
            <div class="chart-title">🌍 IP 分布</div>
            <canvas id="geoChart" width="400" height="200"></canvas>
        </div>

        <div class="chart-container">
            <div class="chart-title">🎯 iPhone 型号偏好</div>
            <canvas id="modelChart" width="400" height="200"></canvas>
        </div>
    </div>

    <script>
        let charts = {};

        // 初始化图表
        function initCharts() {
            // 地理分布图表
            const geoCtx = document.getElementById('geoChart').getContext('2d');
            charts.geo = new Chart(geoCtx, {
                type: 'doughnut',
                data: {
                    labels: ['总提交', '独立IP', '其他'],
                    datasets: [{
                        data: [0, 0, 0],
                        backgroundColor: ['#007AFF', '#5856D6', '#34C759']
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });

            // iPhone 型号偏好图表
            const modelCtx = document.getElementById('modelChart').getContext('2d');
            charts.model = new Chart(modelCtx, {
                type: 'bar',
                data: {
                    labels: [],
                    datasets: [{
                        label: '选择人数',
                        data: [],
                        backgroundColor: '#007AFF'
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
        }

        // 加载分析数据
        async function loadAnalytics() {
            const timeRange = document.getElementById('timeRange').value;
            const eventType = document.getElementById('eventType').value;
            
            try {
                // 显示加载状态
                document.querySelectorAll('.stat-number').forEach(el => {
                    el.textContent = '...';
                });

                // 获取统计数据
                const statsResponse = await fetch('/api/statistics');
                const statsData = await statsResponse.json();

                if (statsData.success) {
                    // 更新统计卡片
                    document.getElementById('totalEvents').textContent = statsData.data.total || 0;
                    document.getElementById('formSubmissions').textContent = 
                        Object.values(statsData.data.models || {}).reduce((a, b) => a + parseInt(b), 0);
                    document.getElementById('pageViews').textContent = 'N/A';
                    document.getElementById('errors').textContent = 'N/A';
                }

                // 获取 Analytics 数据
                const analyticsResponse = await fetch(\`/api/analytics?time_range=\${timeRange}&event_type=\${eventType}\`);
                const analyticsData = await analyticsResponse.json();

                if (analyticsData.success) {
                    console.log('Analytics 数据:', analyticsData);
                    
                    // 更新数据收集信息
                    updateDataCollectionInfo(analyticsData.data);
                    
                    // 更新最近提交数据
                    updateRecentSubmissions(analyticsData.data.recent_submissions);
                    
                    // 更新图表数据
                    updateCharts(analyticsData.data);
                }

                // 隐藏错误消息
                document.getElementById('errorMessage').style.display = 'none';

            } catch (error) {
                console.error('加载数据失败:', error);
                document.getElementById('errorMessage').style.display = 'block';
                document.getElementById('errorMessage').textContent = '加载数据失败，请稍后重试';
            }
        }

        // 更新数据收集信息
        function updateDataCollectionInfo(data) {
            const infoContainer = document.getElementById('dataCollectionInfo');
            if (infoContainer && data.data_collection_info) {
                const info = data.data_collection_info;
                
                infoContainer.innerHTML = \`
                    <div class="info-section">
                        <h3>📊 数据收集概况</h3>
                        <p><strong>总提交数:</strong> \${info.total_submissions}</p>
                        <p><strong>数据字段:</strong> \${info.data_fields_collected.length} 个</p>
                        <p><strong>Analytics 事件:</strong> \${info.analytics_events.length} 种</p>
                    </div>
                    
                    <div class="info-section">
                        <h3>📋 收集的数据字段</h3>
                        <ul>
                            \${info.data_fields_collected.map(field => \`<li>\${field}</li>\`).join('')}
                        </ul>
                    </div>
                    
                    <div class="info-section">
                        <h3>📈 Analytics 事件类型</h3>
                        <ul>
                            \${info.analytics_events.map(event => \`<li>\${event}</li>\`).join('')}
                        </ul>
                    </div>
                    
                    <div class="info-section">
                        <h3>🔍 收集的元数据</h3>
                        <ul>
                            \${info.collected_metadata.map(meta => \`<li>\${meta}</li>\`).join('')}
                        </ul>
                    </div>
                    
                    <div class="info-section">
                        <h3>🔗 查看完整数据</h3>
                        <p>完整的 Analytics 数据（包括地理位置分布、设备分析等）需要通过 Cloudflare Dashboard 查看：</p>
                        <a href="\${data.dashboard_url}" target="_blank" class="dashboard-link">Cloudflare Dashboard</a>
                        <p class="instructions">\${data.instructions}</p>
                    </div>
                \`;
            }
        }

        // 更新最近提交数据
        function updateRecentSubmissions(submissions) {
            const submissionsContainer = document.getElementById('recentSubmissions');
            if (submissionsContainer && submissions) {
                const validSubmissions = submissions.filter(sub => sub.name && sub.ip);
                
                if (validSubmissions.length > 0) {
                    submissionsContainer.innerHTML = \`
                        <h3>📝 最近提交数据</h3>
                        <div class="submissions-grid">
                            \${validSubmissions.slice(0, 5).map(sub => \`
                                <div class="submission-card">
                                    <div class="submission-header">
                                        <strong>\${sub.name}</strong>
                                        <span class="submission-time">\${new Date(sub.submittedAt).toLocaleString('zh-CN')}</span>
                                    </div>
                                    <div class="submission-details">
                                        <p><strong>IP:</strong> \${sub.ip}</p>
                                        <p><strong>型号:</strong> \${sub.preferredModel}</p>
                                        <p><strong>预算:</strong> \${sub.budget}</p>
                                        <p><strong>设备:</strong> \${sub.userAgent !== 'unknown' ? sub.userAgent.split(' ')[0] : '未知'}</p>
                                    </div>
                                </div>
                            \`).join('')}
                        </div>
                    \`;
                } else {
                    submissionsContainer.innerHTML = '<p>暂无提交数据</p>';
                }
            }
        }

        // 更新图表数据
        function updateCharts(data) {
            if (data.recent_submissions) {
                const validSubmissions = data.recent_submissions.filter(sub => sub.preferredModel);
                
                // 统计 iPhone 型号偏好
                const modelStats = {};
                validSubmissions.forEach(sub => {
                    modelStats[sub.preferredModel] = (modelStats[sub.preferredModel] || 0) + 1;
                });

                // 更新 iPhone 型号偏好图表
                if (charts.model) {
                    const labels = Object.keys(modelStats);
                    const values = Object.values(modelStats);
                    
                    charts.model.data.labels = labels;
                    charts.model.data.datasets[0].data = values;
                    charts.model.update();
                }

                // 更新地理分布图表（使用 IP 信息）
                if (charts.geo) {
                    const ipCount = validSubmissions.length;
                    const uniqueIPs = new Set(validSubmissions.map(sub => sub.ip)).size;
                    
                    charts.geo.data.labels = ['总提交', '独立IP', '其他'];
                    charts.geo.data.datasets[0].data = [ipCount, uniqueIPs, 0];
                    charts.geo.update();
                }
            }
        }

        // 页面加载完成后初始化
        document.addEventListener('DOMContentLoaded', function() {
            initCharts();
            loadAnalytics();
        });

        // 自动刷新数据（每5分钟）
        setInterval(loadAnalytics, 5 * 60 * 1000);
    </script>
</body>
</html>`;

module.exports = newAnalyticsDashboardHTML;
