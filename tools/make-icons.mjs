#!/usr/bin/env node
/**
 * 生成 PWA 图标：用无头 Chrome 把 SVG 渲染成指定尺寸的 PNG。
 *   node tools/make-icons.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets', 'icons');
const CDP_PORT = 9356;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);
const chromePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromePath) { console.error('找不到 Chrome / Edge，可用 CHROME_PATH 指定'); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* 图标本体：一张「笑脸 + 图片」的抽象图形，呼应「看图学词」 */
const GLYPH =
  '<path d="M27 49c6.6 13.4 13.2 20.1 19.8 20.1s13.2-6.7 19.8-20.1" fill="none" stroke="#fff" stroke-width="7.2" stroke-linecap="round"/>' +
  '<circle cx="34.5" cy="34" r="6.3" fill="#fff"/>' +
  '<circle cx="61.5" cy="34" r="6.3" fill="#fff"/>';

/* bleed=true：满铺（Android maskable / iOS 会自己裁圆角）；false：圆角方块，透明底 */
function svgFor(size, bleed) {
  const rx = bleed ? 0 : 22;
  const bg = `<rect x="0" y="0" width="96" height="96" rx="${rx}" fill="#4a5fd4"/>`;
  const grad = bleed
    ? '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#5b70e6"/><stop offset="1" stop-color="#3f51c4"/></linearGradient></defs>' +
      `<rect x="0" y="0" width="96" height="96" fill="url(#g)"/>`
    : '';
  /* maskable 需要把图形缩到安全区（中间 80%）里 */
  const scale = bleed ? 0.8 : 0.86;
  const off = (96 - 96 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}">` +
    (bleed ? grad : bg) +
    `<g transform="translate(${off} ${off}) scale(${scale})">${GLYPH}</g></svg>`;
}

const JOBS = [
  { file: 'icon-192.png', size: 192, bleed: false },
  { file: 'icon-512.png', size: 512, bleed: false },
  { file: 'icon-maskable-192.png', size: 192, bleed: true },
  { file: 'icon-maskable-512.png', size: 512, bleed: true },
  { file: 'apple-touch-icon.png', size: 180, bleed: true }
];

fs.mkdirSync(OUT, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ekotoba-icon-'));
const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
  `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

function cleanup() {
  try { chrome.kill(); } catch (e) { /* noop */ }
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* noop */ }
}
process.on('exit', cleanup);

let ws, msgId = 0;
const pending = new Map();
function send(method, params) {
  const id = ++msgId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });
}

async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
        ws.onmessage = (ev) => {
          const m = JSON.parse(ev.data);
          if (m.id && pending.has(m.id)) {
            const p = pending.get(m.id);
            pending.delete(m.id);
            m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
          }
        };
        return;
      }
    } catch (e) { /* 还没起来 */ }
    await sleep(250);
  }
  throw new Error('连不上浏览器调试端口');
}

try {
  await connect();
  await send('Page.enable');
  for (const job of JOBS) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: job.size, height: job.size, deviceScaleFactor: 1, mobile: false
    });
    if (!job.bleed) {
      await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    } else {
      await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 74, g: 95, b: 212, a: 1 } });
    }
    const html = '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent}svg{display:block}</style>' +
      svgFor(job.size, job.bleed);
    const r = await send('Page.navigate', { url: 'data:text/html;charset=utf-8,' + encodeURIComponent(html) });
    if (r.errorText) throw new Error(r.errorText);
    await sleep(260);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const file = path.join(OUT, job.file);
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
    console.log('  ' + path.relative(ROOT, file) + '  ' + fs.statSync(file).size + ' B');
  }
  console.log('图标生成完成');
  cleanup();
  process.exit(0);
} catch (e) {
  console.error('生成失败：' + e.message);
  cleanup();
  process.exit(1);
}
