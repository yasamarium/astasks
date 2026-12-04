import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import modelsHandler from './api/models.js';
import chatHandler from './api/chat.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (url.pathname === '/api/models') return modelsHandler(request, response);
  if (url.pathname === '/api/chat') {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 20_000) {
        response.writeHead(413, { 'Content-Type': 'application/json' });
        return response.end(JSON.stringify({ error: 'That chat request is too large.' }));
      }
      chunks.push(chunk);
    }
    try { request.body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
    catch {
      response.writeHead(400, { 'Content-Type': 'application/json' });
      return response.end(JSON.stringify({ error: 'Invalid JSON request.' }));
    }
    return chatHandler(request, response);
  }
  if (url.pathname.startsWith('/api/')) {
    response.writeHead(404, { 'Content-Type': 'application/json' });
    return response.end(JSON.stringify({ error: 'Not found.' }));
  }
  try {
    const html = await readFile(path.join(root, 'index.html'));
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(html);
  } catch {
    response.writeHead(500);
    response.end('Could not load the app.');
  }
});

server.listen(port, () => console.log(`Still is running at http://localhost:${port}`));
