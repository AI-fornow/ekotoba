#!/usr/bin/env node
/**
 * 验证朗读模块在移动端的行为，重点是那个真 bug：
 * 手机上 getVoices() 首次返回空、voiceschanged 不触发时，
 * 旧代码只在启动时扫一次 → 永远选不到日语语音。
 *
 *   node tools/test-voice.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const core = fs.readFileSync(path.join(ROOT, 'js', 'core.js'), 'utf8');

let failed = 0;
const ok = (name, cond, extra) => {
  if (cond) console.log('  ✓ ' + name + (extra ? '  → ' + extra : ''));
  else { failed++; console.log('  ✗ ' + name + (extra ? '  → ' + extra : '')); }
};

/* 造一个假的浏览器环境来跑 core.js 里的 Speech */
function makeEnv(voicesAtStart, voicesLater) {
  const listeners = [];
  const spoken = [];
  const synth = {
    getVoices: () => (synth._phase === 0 ? voicesAtStart : voicesLater),
    addEventListener: (ev, fn) => listeners.push(fn),
    cancel: () => {},
    speak: (u) => spoken.push(u),
    _phase: 0
  };
  const timers = [];
  const win = {
    speechSynthesis: synth,
    SpeechSynthesisUtterance: function (text) { this.text = text; },
    localStorage: { getItem: () => null, setItem: () => {} },
    indexedDB: undefined,
    document: { querySelector: () => null, addEventListener: () => {} },
    navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' },
    location: { protocol: 'https:' },
    addEventListener: () => {},
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {},
    console
  };
  win.window = win;
  win.self = win;
  win.Date = Date;
  win.Math = Math;
  win.JSON = JSON;
  win.Array = Array;
  win.Object = Object;
  win.String = String;
  win.Number = Number;
  win.Set = Set;
  win.Map = Map;
  win.Promise = Promise;
  win.Intl = Intl;

  new Function('window', 'document', 'navigator', 'location', 'localStorage',
    'speechSynthesis', 'SpeechSynthesisUtterance', 'setTimeout', 'clearTimeout',
    'console', core)(win, win.document, win.navigator, win.location, win.localStorage,
      synth, win.SpeechSynthesisUtterance, win.setTimeout, win.clearTimeout, console);

  return { APP: win.APP, synth, spoken, timers, listeners };
}

const jaVoice = (name, extra) => Object.assign({ name, lang: 'ja-JP', localService: true }, extra || {});
const zhVoice = { name: 'Chinese', lang: 'zh-CN', localService: true };

console.log('1) 手机典型情况：启动时没有语音，之后才有');
{
  const { APP, synth } = makeEnv([], [zhVoice, jaVoice('Kyoko')]);
  const S = APP.Speech;
  S.init();
  ok('启动时没选到日语语音', S.picked === false);
  /* 模拟手机：语音列表悄悄就绪了，但 voiceschanged 没触发 */
  synth._phase = 1;
  /* 关键：用户点朗读时应该重新扫 */
  S.speak('猫');
  ok('朗读时重新扫描，选到了日语语音', S.picked === true, S.voice && S.voice.name);
  ok('utterance 用了日语语音', APP.Speech.voice && APP.Speech.voice.lang === 'ja-JP');
}

console.log('\n2) 旧行为对照：只在启动时扫一次会怎样');
{
  const { APP, synth } = makeEnv([], [zhVoice, jaVoice('Kyoko')]);
  const S = APP.Speech;
  S.init();
  synth._phase = 1;
  /* 不重新扫，直接读 —— 这就是旧代码的行为 */
  const u = { lang: 'ja-JP' };
  ok('旧代码：voice 仍是 null', S.voice === null, '→ 会退回系统默认（中文）');
}

console.log('\n3) 完全没有日语语音');
{
  const { APP } = makeEnv([zhVoice], [zhVoice]);
  const S = APP.Speech;
  S.init();
  S.scan();
  const st = S.status();
  ok('状态报告为 bad', st.level === 'bad');
  ok('提示没有日语语音', /没有日语/.test(st.text), st.text);
  ok('给出 noja 指引', st.hint === 'noja');
}

console.log('\n4) 语音正常');
{
  const { APP } = makeEnv([zhVoice, jaVoice('Google 日本語')], [zhVoice, jaVoice('Google 日本語')]);
  const S = APP.Speech;
  S.init();
  const st = S.status();
  ok('状态报告为 ok', st.level === 'ok', st.text);
}

console.log('\n5) 优先挑高质量音色');
{
  const { APP } = makeEnv([jaVoice('plain'), jaVoice('Kyoko')], [jaVoice('plain'), jaVoice('Kyoko')]);
  const S = APP.Speech;
  S.init();
  S.scan();
  ok('挑中了 Kyoko 而不是第一个', S.voice.name === 'Kyoko', S.voice.name);
}

console.log('\n6) 浏览器不支持朗读');
{
  const win = { localStorage: { getItem: () => null, setItem: () => {} }, document: { querySelector: () => null, addEventListener: () => {} }, navigator: {}, location: { protocol: 'https:' }, addEventListener: () => {}, setTimeout: () => {}, clearTimeout: () => {}, console };
  win.window = win; win.self = win;
  new Function('window', 'document', 'navigator', 'location', 'localStorage', 'setTimeout', 'clearTimeout', 'console', core)
    (win, win.document, win.navigator, win.location, win.localStorage, win.setTimeout, win.clearTimeout, console);
  const S = win.APP.Speech;
  ok('ok 为 false', S.ok === false);
  ok('speak 返回 false', S.speak('猫') === false);
  const st = S.status();
  ok('状态说明不支持', /不支持/.test(st.text), st.text);
}

console.log('\n' + (failed ? `有 ${failed} 项失败` : '全部通过'));
process.exit(failed ? 1 : 0);
