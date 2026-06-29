const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 9321;
const LOG_FILE = path.join(__dirname, 'trae-debug-log-frontend-real-time-update.ndjson');
const ENV_FILE = path.join(__dirname, '.dbg', 'frontend-real-time-update.env');

// 确保.dbg目录存在
const dbgDir = path.join(__dirname, '.dbg');
if (!fs.existsSync(dbgDir)) {
  fs.mkdirSync(dbgDir, { recursive: true });
}

// 写入环境文件
fs.writeFileSync(ENV_FILE, `DEBUG_SESSION_ID=frontend-real-time-update
DEBUG_SERVER_URL=http://localhost:${PORT}
LOG_FILE=${LOG_FILE}
`);

console.log('✅ 调试环境文件已创建:', ENV_FILE);

const server = http.createServer((req, res) => {
  const { method, url } = req;
  
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  if (method === 'POST' && url === '/log') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const logEntry = JSON.parse(body);
        logEntry.timestamp = new Date().toISOString();
        logEntry.sessionId = 'frontend-real-time-update';
        
        const logLine = JSON.stringify(logEntry) + '\n';
        fs.appendFileSync(LOG_FILE, logLine, 'utf8');
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: '日志已记录' }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }
  
  if (method === 'GET' && url === '/logs') {
    try {
      const logs = fs.existsSync(LOG_FILE) 
        ? fs.readFileSync(LOG_FILE, 'utf8').trim().split('\n').map(line => JSON.parse(line))
        : [];
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ logs, count: logs.length }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }
  
  if (method === 'GET' && url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'healthy', sessionId: 'frontend-real-time-update' }));
    return;
  }
  
  if (method === 'DELETE' && url === '/logs') {
    if (fs.existsSync(LOG_FILE)) {
      fs.writeFileSync(LOG_FILE, '', 'utf8');
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: '日志已清空' }));
    return;
  }
  
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: '未找到端点' }));
});

server.listen(PORT, () => {
  console.log(`🚀 调试服务器已启动: http://localhost:${PORT}`);
  console.log(`📝 日志文件: ${LOG_FILE}`);
  console.log(`🌍 环境文件: ${ENV_FILE}`);
});

// 设置空闲超时 (20分钟)
const IDLE_TIMEOUT = 20 * 60 * 1000;
let lastActivity = Date.now();

function checkIdle() {
  const now = Date.now();
  if (now - lastActivity > IDLE_TIMEOUT) {
    console.log('⏰ 调试服务器空闲超时，正在关闭...');
    server.close();
    process.exit(0);
  }
}

// 每5分钟检查一次空闲状态
setInterval(checkIdle, 5 * 60 * 1000);

// 更新活动时间
server.on('request', () => {
  lastActivity = Date.now();
});