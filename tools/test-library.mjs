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
const PORT = 5198;
const CDP_PORT = 9350;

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
  await test(()=>{
    APP.S.settings.autoSpeak=false;
    const $=s=>document.querySelector(s);
    const need=window.need=(v,n)=>{if(!v)throw Error(n)};
    window.hit=(a,i)=>{let s='[data-lib="'+a+'"]'+(i===undefined?'':'[data-value="'+i+'"]');let b=$(s);need(b&&!b.disabled,'missing '+s);b.click()};
    APP.go('study');hit('jump','vocab');
    let q=$('#lib-search');q.value='えいが';q.dispatchEvent(new Event('input',{bubbles:true}));
    need($('.lib-card').textContent.includes('电影'),'search');
    q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));
    window.pass=(kind,fail=0)=>{
      const src=JP_LIBRARY,items=kind==='vocab'?src.vocab:kind==='grammar'?src.grammar:[...src.examples,...src.grammar];
      if($('[data-lib=quiz]'))hit('quiz');
      let n=0;
      while($('.t-question')&&n<=6){
        const prompt=$('.t-question h2').cloneNode(true);
        prompt.querySelectorAll('rt').forEach(t=>t.remove());
        const answers=items.filter(x=>kind==='vocab'?x.zh===prompt.textContent:prompt.textContent.endsWith(APP.Furigana.reading(x))).map(x=>kind==='vocab'?x.reading:kind==='grammar'?x.note:x.zh);
        let buttons=[...document.querySelectorAll('.t-choice')];
        need(buttons.length===4,'choices '+buttons.length);
        const valid=buttons.filter(b=>answers.includes(b.lastChild.textContent));
        need(valid.length===1,'not unique '+prompt.textContent+' '+answers);
        let pick=n<fail?buttons.find(b=>b!==valid[0]):valid[0];
        let total=APP.S.stats.total;pick.click();pick.click();
        need(APP.S.stats.total===total+1,'double count');
        need(valid[0].classList.contains('right'),'wrong grading '+prompt.textContent);
        hit('next');n++;
      }
      need($('.t-result'),'no result');return n;
    };
    return '词典搜索通过';
  });
  await shot('lib-home');
  await screen(360);
  await test(()=>{need(document.documentElement.scrollWidth<=360,'list overflow');hit('learn',0);return 'preview'});
  await shot('lib-mobile');
  await test(()=>{pass('vocab',2);need(APP.Trip.xp()>0,'xp');hit('retry');pass('vocab');need(document.body.innerText.includes('这次答对了'),'retry');hit('list');hit('mode','grammar');hit('level','N4');return 'retry OK'});
  await shot('lib-grammar');
  await test(()=>{hit('learn',5);hit('quiz');need(document.documentElement.scrollWidth<=360,'quiz overflow');return 'quiz'});
  await shot('lib-quiz');
  await test(()=>{pass('grammar',1);hit('list');hit('review');pass('grammar');hit('list');hit('mode','examples');hit('learn',20);need(!!document.querySelector('a[href*="sentences/show"]'),'attribution missing');return 'review OK'});
  await shot('lib-tatoeba');
  await screen(1280,900);
  await test(()=>{APP.go('library');return 'desktop'});
  for(const l of ['N5','N4'])for(const k of ['vocab','grammar','examples']){
    console.log(await evaluate(`(()=>{
      hit('level','${l}');hit('mode','${k}');
      const count=document.querySelectorAll('.lib-picker button').length;
      let n=0;
      for(let i=0;i<count;i++){hit('learn',i);n+=pass('${k}');hit('list');}
      return ['${l}','${k}',count,n];
    })()`));
  }
  await test(()=>{let s=APP.S.trip.best;let groups=Object.keys(s).filter(k=>k.startsWith('library:'));need(groups.every(k=>s[k].pass),'not passed');need(Object.keys(APP.S.progress).length===1856,'count');APP.go('growth');return [groups.length,APP.Trip.xp(),localStorage.getItem('ekotoba:v1').length]});
  await shot('lib-growth');
  await send('Page.reload');await sleep(550);
  await test(()=>{if(Object.keys(APP.S.progress).length!==1856)throw Error('persist');return 'restore OK'});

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
