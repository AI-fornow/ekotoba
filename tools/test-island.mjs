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
const PORT = 5201;
const CDP_PORT = 9353;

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
  await screen(375);await sleep(300);await shot('island-home');
  await test(()=>{
    const need=window.need=(x,s)=>{if(!x)throw Error(s)};
    window.press=(a,v)=>{
      let b=document.querySelector('[data-is="'+a+'"]'+(v===undefined?'':'[data-v="'+v+'"]'));
      need(b&&!b.disabled,a+' '+v);b.click();
    };
    window.nav=n=>document.querySelector('#nav [data-nav="'+n+'"]').click();
    need(document.querySelectorAll('#nav button').length===4,'nav');
    nav('arcade');press('open',0);press('play');press('pause');
    need(document.querySelector('.is-star').textContent==='暂停','pause');
    press('pause');return 'pause OK';
  });
  await shot('island-star');
  await test(()=>{
    const xp=APP.Trip.xp();
    for(let m=0;m<2;m++){
      if(m)press('play');
      for(let i=0;i<10;i++){
        const j=document.querySelector('.is-star').textContent;
        const ans='aiueo'['あいうえお'.indexOf(j)];
        const b=[...document.querySelectorAll('[data-is=catch]')].find(x=>i?x.textContent===ans:x.textContent!==ans);
        b.click();press('next');
      }
    }
    need(APP.Trip.xp()===xp+10&&APP.S.trip.arcade.best[0]===90,'bonus');
    press('lobby');press('open',1);press('play');
    return 'anti-duplicate OK';
  });
  await shot('island-pairs');
  await test(async()=>{
    const sleep=n=>new Promise(r=>setTimeout(r,n)),seen=new Map();
    const cards=()=>[...document.querySelectorAll('[data-is=flip]')];
    for(let n=0;n<30&&document.querySelector('.is-board');n++){
      const available=cards().map((b,j)=>j).filter(j=>!cards()[j].disabled);
      if(!available.length)break;
      let pair;
      for(const a of available)for(const b of available){
        if(JP_LIBRARY.vocab.some(c=>c.word===seen.get(a)&&c.reading===seen.get(b)))pair=[a,b];
      }
      for(const j of pair||available.sort((a,b)=>Number(seen.has(a))-Number(seen.has(b))).slice(0,2)){
        press('flip',j);seen.set(j,cards()[j].textContent);
      }
      if(document.querySelectorAll('.turned').length===2)await sleep(1050);
    }
    await sleep(820);need(APP.S.trip.arcade.plays[1]===1,'pair completion');
    press('lobby');press('open',2);press('level',3);press('play');
    return 'pairs OK';
  });
  await shot('island-word');
  await test(()=>{
    for(let n=0;n<5;n++){
      const word=document.querySelector('.is-intro h2').textContent;
      const zh=document.querySelector('.is-intro p').textContent;
      const r=JP_LIBRARY.vocab.find(w=>w.word===word&&w.zh===zh).reading;
      const fill=s=>{for(const c of s)[...document.querySelectorAll('[data-is=letter]:enabled')].find(b=>b.textContent===c).click()};
      if(!n){fill(r.slice(1)+r[0]);press('next');}
      fill(r);press('next');
    }
    need(APP.S.trip.arcade.best[2]===80&&APP.Island.valid(APP.S.trip.arcade),'retry');
    nav('study');return JSON.stringify(APP.S.trip.arcade);
  });
  await shot('island-study');
  await screen(320,700);
  await test(()=>{
    for(const page of ['trip','study','rail','arcade','growth','quest']){
      APP.go(page);need(document.documentElement.scrollWidth<=320,'overflow '+page);
    }
    APP.go('trip');return '320 OK';
  });
  await screen(1280,860);await sleep(280);await shot('island-desktop');
  await send('Page.reload');await sleep(600);
  await test(()=>{if(APP.S.trip.arcade.best[2]!==80)throw Error('reload');return 'reload OK'});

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
