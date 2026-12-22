// server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

// 根目录就是当前脚本所在目录
const ROOT_DIR = __dirname;

const mimeMap = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveFile(filePath, res) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = mimeMap[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain;charset=utf-8' });
      return res.end('404 Not Found');
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  // 访问 / 就指向根目录下 index.html
  let reqPath = req.url;
  if (reqPath === '/') {
    reqPath = '/index.html';
  }

  const filePath = path.join(ROOT_DIR, reqPath);

  // 防路径穿越，不能跑到根目录外面
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain;charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stat) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain;charset=utf-8' });
      return res.end('404 Not Found');
    }
    // 如果请求是一个文件夹，直接 404，不再自动找文件夹内 index
    if (stat.isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain;charset=utf-8' });
      return res.end('404 Not Found');
    }
    serveFile(filePath, res);
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`服务运行在 http://localhost:${PORT}`);
  console.log(`资源根目录：${ROOT_DIR}`);
});
