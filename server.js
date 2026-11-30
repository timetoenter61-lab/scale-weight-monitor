const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 8080;
let lastScaleData = null;

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  // Handle data submission from RS232 app
  if (pathname === '/data' && (req.method === 'POST' || req.method === 'GET')) {
    console.log('📊 Data received from scale:', query);
    
    // Extract weight from various possible fields (net, weight, value, etc.)
    const weight = query.net || query.weight || query.value || query.gross || '';
    const unit = query.unit || 'kg';
    
    // Store the data for the web page to access
    lastScaleData = { weight, unit, timestamp: new Date().toISOString() };
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, received: lastScaleData }));
    return;
  }

  // Handle API endpoint for web page to fetch latest data
  if (pathname === '/api/latest') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(lastScaleData || { error: 'No data yet' }));
    return;
  }

  // Serve static files
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.join(__dirname, filePath);

  const ext = path.extname(filePath);
  let contentType = 'text/html';
  if (ext === '.js') contentType = 'application/javascript';
  if (ext === '.css') contentType = 'text/css';
  if (ext === '.json') contentType = 'application/json';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html' });
      res.end('<h1>404 - File Not Found</h1>');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`📱 Data endpoint: http://<your-pc-ip>:${PORT}/data?net=75.5&unit=kg`);
  console.log(`📱 Access from other devices on your network at http://<your-pc-ip>:${PORT}`);
});
