#!/usr/bin/env node
/**
 * 极简静态服务器
 *   node tools/serve.mjs            只本机能访问（127.0.0.1）
 *   node tools/serve.mjs --lan      同一 WiFi 下的手机也能访问
 *   node tools/serve.mjs 8080       指定端口
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const LAN = args.includes('--lan');
const PORT = Number(args.find((a) => /^\d+$/.test(a)) || process.env.PORT || 5173);
const HOST = LAN ? '0.0.0.0' : '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch (e) {
    res.writeHead(400).end('bad request');
    return;
  }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }

  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('not found'); return; }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(buf);
  });
});

server.listen(PORT, HOST, () => {
  console.log('えことば 已启动');
  console.log('  本机：    http://127.0.0.1:' + PORT + '/');
  if (LAN) {
    const nets = os.networkInterfaces();
    const rows = [];
    for (const name of Object.keys(nets)) {
      for (const n of nets[name] || []) {
        if (n.family !== 'IPv4' || n.internal) continue;
        /* WSL / 虚拟机 / 虚拟网卡基本用不上，标出来免得连错 */
        const virtual = /^(vEthernet|WSL|docker|br-|vmnet|vboxnet|ham\d)/i.test(name);
        rows.push({ name, addr: n.address, virtual });
      }
    }
    rows.sort((a, b) => (a.virtual - b.virtual) || (/^192\.168\./.test(b.addr) - /^192\.168\./.test(a.addr)));
    if (!rows.length) console.log('  （没找到局域网地址，检查一下 WiFi）');
    rows.forEach((r) => {
      console.log('  手机访问：http://' + r.addr + ':' + PORT + '/   [' + r.name + (r.virtual ? ' · 虚拟网卡' : '') + ']');
    });
    console.log('\n注意：局域网是 http，手机上装不了完整的离线版（浏览器只允许 https 装 PWA）。');
    console.log('      iPhone 的 Safari 仍可「添加到主屏幕」，但需要连着 WiFi 才能用。');
    console.log('      想要真正离线：把 dist/ekotoba-standalone.html 这个单文件直接发到手机上打开。');
  }
  console.log('\n按 Ctrl+C 停止');
});
