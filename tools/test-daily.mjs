#!/usr/bin/env node
/**
 * 冒烟测试：起本地服务 → 无头 Chrome 打开 → 走一遍主要流程 → 截图 + 报错汇总
 *   node tools/smoke.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'tools', 'shots');
const PORT = 5203;
const CDP_PORT = 9355;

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
const problems = [];
const note = (m) => console.log('  ' + m);

fs.mkdirSync(SHOTS, { recursive: true });

/* ---------- 启动服务与浏览器 ---------- */
const server = spawn(process.execPath, [path.join(ROOT, 'tools', 'serve.mjs'), String(PORT)], { stdio: 'ignore' });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ekotoba-'));
const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--mute-audio', '--allow-file-access-from-files',
  `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`,
  '--window-size=1280,900', 'about:blank'
], { stdio: 'ignore' });

function cleanup() {
  try { chrome.kill(); } catch (e) { /* noop */ }
  try { server.kill(); } catch (e) { /* noop */ }
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* noop */ }
}
process.on('exit', cleanup);

/* ---------- CDP 小客户端 ---------- */
let ws, msgId = 0;
const pending = new Map();
const listeners = [];

function send(method, params) {
  const id = ++msgId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });
}
function on(fn) { listeners.push(fn); }

async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      const list = await r.json();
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
          } else if (m.method) {
            listeners.forEach((fn) => fn(m));
          }
        };
        return;
      }
    } catch (e) { /* 浏览器还没起来 */ }
    await sleep(250);
  }
  throw new Error('连不上浏览器调试端口');
}

async function evaluate(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) {
    throw new Error('页面里报错: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  }
  return r.result.value;
}

async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  const file = path.join(SHOTS, name + '.png');
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  note('截图 ' + path.relative(ROOT, file));
}

async function waitFor(expr, label, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { if (await evaluate(expr)) return true; } catch (e) { /* 页面还没就绪 */ }
    await sleep(120);
  }
  problems.push('超时：' + label);
  return false;
}

async function clickSel(sel) {
  const ok = await evaluate(`(() => { const n = document.querySelector(${JSON.stringify(sel)}); if(!n) return false; n.click(); return true; })()`);
  if (!ok) problems.push('点不到：' + sel);
  await sleep(180);
  return ok;
}

/* ---------- 跑测试 ---------- */
try {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  on((m) => {
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      problems.push('JS 异常: ' + (d.exception?.description || d.text));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      problems.push('console.error: ' + m.params.args.map((a) => a.value || a.description).join(' '));
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      problems.push('日志错误: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
    } else if (m.method === 'Network.loadingFailed') {
      problems.push('资源加载失败: ' + (m.params.errorText || '') + ' ' + (m.params.type || ''));
    }
  });

  const {pathToFileURL}=await import('node:url');
  const screen=async(width,height=844)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<=600});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});
  await send('Page.navigate',{url:pathToFileURL(path.join(ROOT,'dist','ekotoba-standalone.html')).href});
  await waitFor("!!document.querySelector('.is-home')",'旅程');
  const test=async fn=>console.log(await evaluate('('+fn.toString()+')()'));
  await screen(375);await sleep(300);await shot('daily-home');
  await clickSel('#daily');await sleep(170);await shot('daily-meaning');
  await test(()=>{
    if(!document.querySelector('.daily-detail small')||!document.querySelector('#daily span').textContent)throw Error('missing daily gloss');
    const dates=new Set(),Real=Date;
    try{
      for(let i=1;i<=36;i++){
        window.Date=class extends Real{constructor(...args){super(...(args.length?args:[2026,11,i,12]));}};
        window.dispatchEvent(new Event('pageshow'));
        const el=document.querySelector('#daily');
        if(el.scrollWidth>el.clientWidth||!el.querySelector('span').textContent)throw Error(el.textContent);
        dates.add(el.querySelector('b').textContent);
      }
    }finally{window.Date=Real;window.dispatchEvent(new Event('pageshow'));}
    if(dates.size!==36)throw Error('date rotation');
    APP.closeModal();
    APP.go('quest');
    const press=window.press=(a,i)=>document.querySelector('[data-q='+a+']'+(i==null?'':'[data-i="'+i+'"]')).click();
    press('track',2);press('start');press('fight');
    const q=APP.S.trip.quest,r=q.run,p=APP.Quest.courses[2].flatMap(l=>l.cards);
    while(!r.wave){
      const c=p[r.current];
      if(document.querySelector('.qcard h2').textContent.includes(c.j))throw Error('leak');
      press('answer',r.opts.indexOf(c.z));press('next');
    }
    const c=p[r.current];
    if(!document.querySelector('.qcard h2').textContent.includes(c.r)||!r.opts.includes(c.j))throw Error('reverse prompt');
    return c.r+' -> '+c.j;
  });
  await sleep(2200);await shot('daily-boss');
  await test(()=>{
    const q=APP.S.trip.quest,r=q.run,p=APP.Quest.courses[2].flatMap(l=>l.cards),c=p[r.current];
    press('answer',r.opts.indexOf(c.j));
    const text=document.querySelector('.qresult').textContent;
    if(!text.includes(c.r)||!text.includes(c.z)||!text.includes(c.j))throw Error('feedback');
    const all=[...JP_READING.articles,...JP_READING.dialogues].flatMap(o=>o.lines).concat(JP_LIBRARY.examples,JP_LIBRARY.grammar);
    for(const x of all)if(/[一-鿿々]/.test(APP.Furigana.reading(x)))throw Error(x.ja);
    return all.length+' kana prompts OK';
  });
  await screen(320,700);await evaluate("APP.go('trip')");await test(()=>{if(document.documentElement.scrollWidth>320)throw Error('320')});
  await screen(820,850);await test(()=>{if(document.documentElement.scrollWidth>820)throw Error('820')});
} catch (e) {
  problems.push('测试脚本出错: ' + e.stack);
}

console.log('');
if (problems.length) {
  console.log('发现 ' + problems.length + ' 个问题：');
  [...new Set(problems)].forEach((p) => console.log('  ✗ ' + p));
  cleanup();
  process.exit(1);
} else {
  console.log('全部通过，没有报错。');
  cleanup();
  process.exit(0);
}
