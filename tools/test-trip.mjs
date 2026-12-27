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
const PORT = 5197;
const CDP_PORT = 9349;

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
    APP.S.progress['animals::neko']={n:3,ok:3,bad:0,last:1,lvl:3,due:1};
    APP.S.read['r::a-morning']=1;
    delete APP.S.trip;
    APP.saveNow();return '加载旧存档';
  });
  await send('Page.reload');await sleep(400);await waitFor("!!document.querySelector('.is-home')",'旧版迁移');
  await shot('trip-desktop');
  await screen(390);await sleep(180);await shot('trip-mobile');
  await test(()=>{
    const $=s=>document.querySelector(s);
    const need=window.need=(x,m)=>{if(!x)throw Error(m)};
    window.act=(s)=>{const b=$('[data-trip="'+s+'"]'); need(b&&!b.disabled,s);b.click()};
    window.play=(mistakes=0,x=null)=>{
      if($('[data-trip="start"]'))act('start');
      let n=0;
      while($('.t-choice')&&n<30){
        const q=$('.t-question h2').textContent;
        const right=x?x.lines.find(l=>APP.Furigana.reading(l)===q).zh:APP.WORDS.find(w=>w.zh===q).kana;
        const choices=[...document.querySelectorAll('.t-choice')];
        const i=choices.findIndex(c=>c.lastChild.textContent===right);
        need(i!==-1,'选项不唯一 '+q+' '+right);
        const option=choices[n<mistakes?(i+1)%choices.length:i];
        const before=APP.S.stats.total;
        option.click();option.click();
        need(APP.S.stats.total===before+1,'重复计分');
        need(choices[i].classList.contains('right'),'正确选项不符 '+q);
        act('next');n++;
      }
      need($('.t-result'),'未显示成绩');return n;
    };
    need(APP.S.trip.base===1&&APP.S.read['r::a-morning'],'旧版迁移');
    act('go');return '旧存档通过';
  });
  await shot('trip-preview');
  await test(()=>{act('start');return '答题开始'});
  await shot('trip-question');
  await test(()=>{
    need(play(2)===5,'首关题数'); need(APP.Trip.xp()===25,'经验值 1');
    act('retry');play();need(APP.Trip.xp()===60,'经验值 2 '+APP.Trip.xp());
    need(document.body.innerText.includes('多答对 2 题'),'复测未显示');
    need(Object.keys(APP.S.trip.fixes).length===2,'错题纠正');
    return '首次失败、复测、解锁和奖励通过';
  });
  await sleep(450);await shot('trip-result');
  await test(()=>{
    act('retry');play();need(APP.Trip.xp()===60,'重复奖励');
    APP.go('trip');act('story');play(1,JP_READING.articles[0]);act('backRead');
    need(document.querySelector('.t-mark.no'),'错句');
    act('read');play(0,JP_READING.articles[0]);
    need(APP.S.trip.badges.read&&APP.S.trip.xp>=100,'阅读奖章');
    APP.go('growth');return '逐句复测通过';
  });
  await shot('trip-growth-m');
  await screen(1280,960);await sleep(180);await shot('trip-growth');
  await test(async()=>{
    let data;APP.downloadText=(n,d)=>{data=d};act('export');
    const orig=document.createElement.bind(document);let input;
    document.createElement=(tag,...p)=>{const el=orig(tag,...p);if(tag==='input'){input=el;input.click=()=>{}}return el};
    act('import');document.createElement=orig;
    window.confirm=()=>true;APP.S.trip.xp=0;
    const transfer=new DataTransfer();transfer.items.add(new File([data],'a.json'));input.files=transfer.files;await input.onchange();
    need(APP.S.trip.xp===JSON.parse(data).trip.xp,'导入失败');
    return '导出导入通过';
  });
  await screen(320,720);
  await test(()=>{
    for(const page of ['growth','trip','reading','home']){
      APP.go(page);
      need(document.documentElement.scrollWidth<=innerWidth,'窄屏溢出 '+page+' '+document.documentElement.scrollWidth);
    }
    return '窄屏检查通过';
  });
  await screen(1280,900);
  await test(()=>{
    APP.go('trip');
    for(const m of Object.values(APP.S.trip.memory))m.day='2026-01-01';
    APP.go('rail');act('station');act('part');play(1);
    const kept=()=>Object.values(APP.S.trip.memory).filter(m=>m.kept).length;
    need(kept()===4,'隔天复测计数');act('retry');play();
    need(kept()===4,'同日重试改写结果');
    APP.go('trip');let count=5;
    for(let i=1;i<43;i++){act('go');count+=play();}
    need(count===230&&APP.S.trip.badges.all,'闯关覆盖 '+count);
    const texts=[...JP_READING.articles,...JP_READING.dialogues];
    let total=0;
    for(const x of texts){APP.go('reading');APP.Reading.openItem(x.id);act('read');total+=play(0,x);}
    need(total===246&&Object.keys(APP.S.trip.lines).length===246,'阅读覆盖 '+total);
    APP.go('trip');return {words:count,lines:total,passed:Object.keys(APP.S.trip.best).length};
  });
  await shot('trip-finish');
  await send('Page.reload');await sleep(450);
  await test(()=>{if(!APP.S.trip.badges.all)throw Error('存档丢失');return '刷新存档通过'});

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
