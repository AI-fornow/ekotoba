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

/* 星渡小狐。96 单位画布，前景与夜空分层供 Android 自适应图标使用。 */
const GLYPH = `<g stroke="#112540" stroke-width="3" stroke-linejoin="round">
<path fill="#ec4c39" d="M57 71Q76 73 86 61L84 72L92 75Q80 84 64 82L69 91Q52 85 46 80Z"/>
<path fill="#ffbc43" d="M21 76L33 68H63L75 76L66 92H30Z"/>
<path fill="#fc5840" d="M19 65Q48 77 77 65L73 78Q49 92 23 78Z"/>
<path fill="#ff973b" d="M16 46Q9 28 14 9Q29 12 39 25Q48 23 57 25Q67 12 82 9Q87 28 80 46L90 55L83 57L87 62Q69 77 48 77Q27 77 9 62L13 57L6 55Z"/>
<path fill="#ffbc57" stroke="none" d="M16 38L15 15L34 29L28 30ZM80 38L81 15L62 29L68 30Z"/>
<path fill="#ad472c" stroke="none" d="M19 35L18 19L31 30ZM77 35L78 19L65 30Z"/>
<path fill="#fff2d1" stroke="none" d="M11 54L19 51Q34 48 42 60Q48 56 54 60Q62 48 77 51L85 54L80 56L84 61Q66 75 48 75Q30 75 12 61L16 56Z"/>
<path fill="#13bcae" d="M13 34Q48 21 83 34L81 43Q48 32 15 43Z"/>
<path stroke="#80efcb" stroke-width="2" fill="none" d="M17 36Q48 25 79 36"/>
<circle cx="48" cy="32" r="15" fill="#ffda70"/>
<path stroke="none" fill="#fff5cd" d="M36 32a12 12 0 1 0 24 0a12 12 0 1 0-24 0"/>
<g fill="#112540" stroke="none"><ellipse cx="29" cy="51" rx="5" ry="6.5"/><ellipse cx="67" cy="51" rx="5" ry="6.5"/>
<path d="M43 58Q43 56 48 56T53 58Q53 60 48 63Q43 60 43 58"/></g>
<g fill="white" stroke="none"><circle cx="27.5" cy="48.5" r="1.8"/><circle cx="65.5" cy="48.5" r="1.8"/></g>
<path fill="none" stroke-width="2.4" stroke-linecap="round" d="M42 63Q45 67 48 62Q51 67 54 63"/>
<path stroke="#ff9472" stroke-width="3.6" stroke-linecap="round" d="M21 60H27M69 60H75"/>
</g><text x="48" y="40" fill="#122940" stroke="#122940" stroke-width=".55" font-family="Yu Gothic,Microsoft YaHei,sans-serif" text-anchor="middle" font-size="21.5" font-weight="900">あ</text>`;
function svgFor(size,bleed,layer){
  const bg=`<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#11223f"/><stop offset="1" stop-color="#237d93"/></linearGradient></defs>
    <rect width="96" height="96" rx="${bleed?0:21}" fill="url(#sky)"/>`;
  const scale=layer==='front'?.64:bleed?.8:.94,off=48*(1-scale);
  const fox=`<g transform="translate(${off} ${off}) scale(${scale})">
    <path fill="#ffe28b" d="M48 4L50 10L56 12L50 14L48 20L46 14L40 12L46 10ZM5 31L7 36L11 38L7 40L5 45L3 40L0 38L3 36ZM90 26L92 31L96 33L92 35L90 40L88 35L84 33L88 31Z"/>${GLYPH}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}">${layer==='front'?'':bg}${layer==='sky'?'':fox}</svg>`;
}

const JOBS = [
  {file:'fox.png',size:432,bleed:false,layer:'front'},
  {file:'sky.png',size:432,bleed:true,layer:'sky'},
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
      svgFor(job.size, job.bleed, job.layer);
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
