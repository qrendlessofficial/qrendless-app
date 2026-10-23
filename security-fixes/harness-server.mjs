/**
 * Production-shaped static harness server (mirrors Cloudflare Pages):
 * - /path/ -> serves path/index.html directly (200, NO redirects)
 * - /sw.js -> Cache-Control: no-store (mirrors _headers)
 * - everything else -> static file
 * Site files live in /tmp/qre-swtest (not part of the repo).
 */
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { join, normalize } from 'path';

const ROOT = '/tmp/qre-swtest';
const PORT = 4321;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    let p = decodeURIComponent(u.pathname);
    if (p.endsWith('/')) p += 'index.html';
    p = normalize(p).replace(/^(\.\.[/\\])+/, '');
    let file = join(ROOT, p);
    let body;
    try {
      body = await readFile(file);
    } catch {
      // CF Pages pretty-URL behavior: /about -> /about/index.html
      try {
        body = await readFile(join(ROOT, p, 'index.html'));
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('not found');
        return;
      }
    }
    const ext = file.slice(file.lastIndexOf('.'));
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (p === '/sw.js' || p === '/version.json') headers['Cache-Control'] = 'no-store';
    res.writeHead(200, headers);
    res.end(body);
  } catch (e) {
    res.writeHead(500);
    res.end('server error');
  }
}).listen(PORT, () => console.log('harness on :' + PORT));
