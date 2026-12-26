#!/usr/bin/env node
/**
 * 诊断朗读：看浏览器实际能用哪些语音、朗读会不会选中日语。
 *   node tools/check-voice.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 5197;
const CDP_PORT = 9346;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
].filter(Boolean);
const chromePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromePath) { console.error('找不到 Chrome/Edge'); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn(process.execPath, [path.join(ROOT, 'tools', 'serve.mjs'), String(PORT)], { stdio: 'ignore' });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ekotoba-voice-'));
const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`,
  '--window-size=900,700', 'about:blank'
], { stdio: 'ignore' });

const cleanup = () => { try { chrome.kill(); } catch (e) {} try { server.kill(); } catch (e) {} };
process.on('exit', cleanup);

let ws, id = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id;
  pending.set(i, { res, rej });
  ws.send(JSON.stringify({ id: i, method, params }));
});

try {
  let target = null;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250);
    try {
      const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json();
      target = list.find((t) => t.type === 'page');
    } catch (e) { /* 还没起来 */ }
  }
  if (!target) throw new Error('浏览器没起来');

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    }
  });

  await send('Page.enable');
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(2500);

  const r = await send('Runtime.evaluate', {
    returnByValue: true,
    awaitPromise: true,
    expression: `(async () => {
      const synth = window.speechSynthesis;
      if (!synth) return { supported: false };
      // voiceschanged 可能还没触发，等一下
      let vs = synth.getVoices();
      for (let i = 0; i < 20 && !vs.length; i++) { await new Promise(r => setTimeout(r, 150)); vs = synth.getVoices(); }
      const ja = vs.filter(v => /^ja([-_]|$)/i.test(v.lang));
      const byLang = {};
      vs.forEach(v => { const k = v.lang; byLang[k] = (byLang[k] || 0) + 1; });
      return {
        supported: true,
        total: vs.length,
        byLang,
        jaCount: ja.length,
        jaVoices: ja.map(v => v.name + ' [' + v.lang + ']'),
        appVoice: window.APP && APP.Speech ? (APP.Speech.voice ? APP.Speech.voice.name + ' [' + APP.Speech.voice.lang + ']' : null) : 'n/a',
        allVoices: vs.map(v => v.name + ' [' + v.lang + ']')
      };
    })()`
  });

  const d = r.result.value;
  console.log('=== 浏览器语音 ===');
  if (!d.supported) { console.log('  浏览器不支持 speechSynthesis'); }
  else {
    console.log(`  语音总数：${d.total}`);
    console.log('  按语言：', JSON.stringify(d.byLang));
    console.log(`  日语语音：${d.jaCount} 个`);
    if (d.jaVoices.length) d.jaVoices.forEach((v) => console.log('    ' + v));
    console.log(`  应用选中的语音：${d.appVoice === null ? '（没选中——会用系统默认，中文）' : d.appVoice}`);
    console.log('\n  全部语音：');
    d.allVoices.forEach((v) => console.log('    ' + v));
    console.log('\n=== 结论 ===');
    if (d.jaCount === 0) {
      console.log('  ✗ 没有日语语音。朗读会用中文语音硬读日语。');
      console.log('  需要装日语语音包。');
    } else {
      console.log('  ✓ 有日语语音，朗读正常。');
    }
  }
} catch (e) {
  console.error('诊断失败：' + e.message);
} finally {
  cleanup();
  process.exit(0);
}
