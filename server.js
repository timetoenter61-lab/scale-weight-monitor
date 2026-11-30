const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const querystring = require('querystring');

const PORT = 8080;
let lastScaleData = null;

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  console.log(`📨 Request: ${req.method} ${req.url}`);

  // Handle data submission from RS232 app (GET or POST)
  if (pathname === '/data') {
    console.log('📊 Query params received:', query);
    
    // Try to extract weight from common field names
    const weight = query.net || query.weight || query.value || query.gross || query.reading || '';
    const unit = query.unit || query.units || 'kg';
    
    if (weight) {
      lastScaleData = { weight, unit, timestamp: new Date().toISOString() };
      console.log('✅ Data stored:', lastScaleData);
      
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ success: true, received: lastScaleData }));
      return;
    } else {
      console.log('⚠️ No weight value found in query params');
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'No weight parameter provided' }));
      return;
    }
  }

  // Handle POST data (if app sends as form data)
  if (pathname === '/data' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      console.log('📊 POST body received:', body);
      const data = querystring.parse(body);
      const weight = data.net || data.weight || data.value || data.gross || '';
      const unit = data.unit || 'kg';
      
      if (weight) {
        lastScaleData = { weight, unit, timestamp: new Date().toISOString() };
        console.log('✅ Data stored:', lastScaleData);
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ success: true, received: lastScaleData }));
      } else {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'No weight parameter provided' }));
      }
    });
    return;
  }

  // Handle API endpoint for web page to fetch latest data
  if (pathname === '/api/latest') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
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
  console.log(`\n✅ Server running at http://localhost:${PORT}`);
  console.log(`📱 Data endpoint examples:`);
  console.log(`   GET:  http://localhost:${PORT}/data?net=75.5&unit=kg`);
  console.log(`   GET:  http://localhost:${PORT}/data?weight=75.5&unit=kg`);
  console.log(`   POST: Send form data with 'net' or 'weight' field`);
  console.log(`📊 Check data: http://localhost:${PORT}/api/latest`);
  console.log(`\n🔍 Watching for incoming data...\n`);
});
