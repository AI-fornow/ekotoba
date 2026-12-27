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
const PORT = 5188;
const CDP_PORT = 9345;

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

  console.log('1) 首页');
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitFor('document.body.classList.contains("ready")', '首页就绪');
  await shot('00-trip');
  await clickSel('[data-nav="study"]');await clickSel('[data-trip="home"]');
  const stat = await evaluate(`({
    decks: APP.DECKS.length, words: APP.WORDS.length,
    imgs: APP.WORDS.filter(APP.hasImg).length,
    scenes: APP.SCENES.length,
    deckCards: document.querySelectorAll('.deck-card').length,
    modeCards: document.querySelectorAll('.mode-card').length
  })`);
  note(JSON.stringify(stat));
  if (stat.decks !== 12) problems.push('词包数不是 12：' + stat.decks);
  if (stat.words !== 230) problems.push('单词数不是 230：' + stat.words);
  if (stat.imgs !== 230) problems.push('有图单词数不是 230：' + stat.imgs);
  if (stat.modeCards !== 4) problems.push('模式卡片不是 4');
  await shot('01-home');

  console.log('2) 配对练习');
  await clickSel('.mode-card[data-mode="match"]');
  await waitFor('document.querySelector(".match-imgs")', '配对界面');
  await shot('02-match');
  const before = await evaluate('APP.S.stats.total');
  // 把每张图和对应的词都点一遍（用页面里的数据，避免猜错）
  const pairs = await evaluate(`(() => {
    const imgs = [...document.querySelectorAll('.mimg')];
    const words = [...document.querySelectorAll('.mword')];
    return imgs.map(b => ({ img: b.dataset.k, word: words.find(w => w.dataset.k === b.dataset.k) ? b.dataset.k : null }));
  })()`);
  for (const p of pairs) {
    await evaluate(`document.querySelector('.mimg[data-k="${p.img}"]').click()`);
    await evaluate(`document.querySelector('.mword[data-k="${p.img}"]').click()`);
    await sleep(60);
  }
  await sleep(300);
  const after = await evaluate('APP.S.stats.total');
  note(`答对 ${after - before} 个 / 共 ${pairs.length} 个`);
  if (after - before !== pairs.length) problems.push('配对答题计数不对');
  await waitFor('!document.querySelector("#round-done").hidden', '本轮完成面板');
  await shot('03-match-round-done');

  console.log('3) 看图选词');
  await evaluate('APP.go("home")'); await sleep(200);
  await clickSel('.mode-card[data-mode="img2word"]');
  await waitFor('document.querySelector(".q-opts")', '选择题界面');
  await shot('04-img2word');
  const firstKey = await evaluate('document.querySelector(".opt").dataset.k');
  await evaluate('document.querySelector(".opt").click()');
  await sleep(250);
  await shot('05-img2word-answered');
  note('点了选项 ' + firstKey);

  console.log('4) 看词选图');
  await evaluate('APP.go("home")'); await sleep(200);
  await clickSel('.mode-card[data-mode="word2img"]');
  await waitFor('document.querySelector(".q-opts.imgs")', '看词选图界面');
  await shot('06-word2img');

  console.log('5) 闪卡');
  await evaluate('APP.go("home")'); await sleep(200);
  await clickSel('.mode-card[data-mode="flash"]');
  await waitFor('document.querySelector(".flash")', '闪卡界面');
  await clickSel('.flash');
  await sleep(650);
  await shot('07-flash-back');

  console.log('6) 场景');
  await evaluate('APP.go("scene")'); await sleep(300);
  await shot('08-scene-list');
  await clickSel('.scene-card[data-open="room"]');
  await waitFor('document.querySelector(".sc-stage")', '场景舞台');
  await shot('09-scene-explore');
  const items = await evaluate('document.querySelectorAll(".sc-item").length');
  note('房间场景物品数 ' + items);
  if (items < 8) problems.push('房间场景物品太少：' + items);
  await clickSel('.sc-item');
  await sleep(250);
  await shot('10-scene-card');
  await clickSel('#sc-mode [data-mode="challenge"]');
  await waitFor('document.querySelector(".sc-prompt .sc-q-word")', '挑战提示');
  await shot('11-scene-challenge');
  await clickSel('#sc-mode [data-mode="edit"]');
  await waitFor('document.querySelector(".ed-list")', '场景编辑器');
  await sleep(250);
  await shot('12-scene-edit');

  console.log('7) 词库管理');
  await evaluate('APP.go("manage")'); await sleep(300);
  await shot('13-manage');
  const rows = await evaluate('document.querySelectorAll(".mg-row:not(.head)").length');
  note('动物词包行数 ' + rows);
  if (rows !== 28) problems.push('动物词包行数不是 28：' + rows);
  await clickSel('[data-edit]');
  await waitFor('document.querySelector("#f-ja")', '单词编辑弹窗');
  // 在弹窗里面点一下不应该关掉它
  await evaluate('document.querySelector("#f-ja").click()');
  await sleep(150);
  const stillOpen = await evaluate('!!document.querySelector("#f-ja")');
  if (!stillOpen) problems.push('点弹窗内部居然把弹窗关掉了');
  await shot('14-manage-edit');
  // 点关闭按钮（图标本身）应该关掉
  await evaluate('document.querySelector(".modal-head [data-close] svg").dispatchEvent(new MouseEvent("click", {bubbles:true}))');
  await sleep(200);
  const closed = await evaluate('!document.querySelector("#f-ja")');
  if (!closed) problems.push('点关闭按钮没关掉弹窗');

  console.log('8) 设置');
  await evaluate('APP.closeModal()'); await sleep(150);
  await clickSel('#btn-settings');
  await waitFor('document.querySelector(".set-list")', '设置弹窗');
  await shot('15-settings');

  console.log('9) 窄屏');
  await evaluate('APP.closeModal()'); await sleep(150);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await evaluate('APP.go("home")'); await sleep(300);
  await shot('16-mobile-home');
  await clickSel('.mode-card[data-mode="match"]');
  await waitFor('document.querySelector(".match-imgs")', '手机配对界面');
  await shot('17-mobile-match');

  console.log('10) 浅色主题');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await evaluate('APP.go("home")'); await sleep(300);
  await shot('18-light-home');
  await clickSel('.mode-card[data-mode="word2img"]');
  await waitFor('document.querySelector(".q-opts.imgs")', '浅色看词选图');
  await shot('19-light-word2img');

  console.log('11) 自定义图片存取');
  const imgOK = await evaluate(`(async () => {
    const dataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    await APP.ImgStore.put('smoke-test', dataUrl, 't.png');
    await APP.ImgStore.all();
    return APP.ImgStore.get('smoke-test') === dataUrl;
  })()`);
  if (!imgOK) problems.push('自定义图片存不进去 / 读不出来');
  else note('图片库读写正常');

  console.log('12) 新增单词（走一遍自定义层）');
  await evaluate('APP.go("manage")'); await sleep(300);
  const n0 = await evaluate('APP.WORDS.length');
  await clickSel('[data-act="add-word"]');
  await waitFor('document.querySelector("#f-id")', '加单词弹窗');
  await evaluate(`(() => {
    const set = (id, v) => { const n = document.querySelector(id); n.value = v; };
    set('#f-id', 'smoke_word'); set('#f-ja', 'テスト'); set('#f-kana', 'てすと');
    set('#f-romaji', 'tesuto'); set('#f-zh', '测试'); set('#f-img', 'custom:smoke-test');
  })()`);
  await clickSel('[data-act="f-save"]');
  await sleep(400);
  const n1 = await evaluate('APP.WORDS.length');
  const added = await evaluate('!!APP.WORDS.find(w => w.id === "smoke_word" && APP.hasImg(w))');
  note(`单词 ${n0} → ${n1}，新词有图：${added}`);
  if (n1 !== n0 + 1 || !added) problems.push('新增单词没成功');
  // 清理，别污染默认状态
  await evaluate(`(() => {
    const c = APP.S.custom;
    c.overrides = {}; c.removed = {};
    APP.saveNow(); APP.rebuild();
  })()`);

  console.log('13) 语法模块');
  await evaluate('APP.go("grammar")'); await sleep(300);
  const g = await evaluate(`({
    patterns: window.JP_GRAMMAR.patterns.length,
    literal: window.JP_GRAMMAR.literal.length,
    cards: document.querySelectorAll('.pat-card').length
  })`);
  note(JSON.stringify(g));
  if (g.patterns !== 22) problems.push('句型数不是 22：' + g.patterns);
  if (g.literal < 45) problems.push('直译陷阱太少：' + g.literal);
  if (g.cards !== g.patterns) problems.push('句型卡片数不对');
  await shot('22-grammar-patterns');

  // 每个句型都能生成一句完整的句子，且没有残留的 {槽位}
  const gen = await evaluate(`(() => {
    const bad = [];
    window.JP_GRAMMAR.patterns.forEach((p) => {
      const keys = Object.keys(p.slots || {});
      keys.forEach((name) => {
        const o = p.slots[name].opts[0];
        ['v', 'k', 'zh'].forEach((f) => { if (!o[f]) bad.push(p.id + '/' + name + ' 缺 ' + f); });
      });
      (p.drills || []).forEach((d, i) => {
        if (!Array.isArray(d.opts) || d.opts.length !== 4) bad.push(p.id + ' drill' + i + ' 选项不是 4 个');
        if (!(d.ans >= 0 && d.ans < 4)) bad.push(p.id + ' drill' + i + ' ans 越界');
        if (new Set(d.opts).size !== 4) bad.push(p.id + ' drill' + i + ' 有重复选项');
        if (!d.why) bad.push(p.id + ' drill' + i + ' 缺解析');
      });
    });
    window.JP_GRAMMAR.literal.forEach((l) => {
      ['id', 'scene', 'zh', 'bad', 'good', 'why'].forEach((f) => {
        if (!l[f]) bad.push('literal ' + (l.id || '?') + ' 缺 ' + f);
      });
    });
    return bad;
  })()`);
  if (gen.length) problems.push('语法数据检查：' + gen.slice(0, 8).join(' | '));
  else note('语法数据完整性检查通过');

  await clickSel('.pat-card');
  await waitFor('document.querySelector(".gen-out")', '句型详情');
  const s1 = await evaluate('document.querySelector(".gen-ja").textContent');
  const hasSlot = await evaluate('/[{}]/.test(document.querySelector(".gen-ja").textContent)');
  if (hasSlot) problems.push('生成的句子里还有没替换的槽位：' + s1);
  note('默认生成：' + s1);
  await shot('23-grammar-detail');

  // 换一个词，句子应该跟着变
  const chips = await evaluate('document.querySelectorAll(".gen-chips .chip").length');
  if (chips < 4) problems.push('槽位选项太少：' + chips);
  await evaluate('document.querySelectorAll(".gen-chips .chip")[1].click()');
  await sleep(200);
  const s2 = await evaluate('document.querySelector(".gen-ja").textContent');
  if (s2 === s1) problems.push('换词之后句子没变');
  else note('换词后：' + s2);

  // 答题
  const dAns = await evaluate(`(() => {
    const p = window.JP_GRAMMAR.patterns.find(x => x.id === APP.Grammar.currentPatternId());
    return p ? p.drills[0].ans : -1;
  })()`);
  if (dAns < 0) problems.push('拿不到当前句型');
  else {
    await evaluate('document.querySelectorAll(".drill .opt")[' + dAns + '].click()');
    await sleep(250);
    const fb = await evaluate('!document.querySelector(".drill-fb").hidden');
    if (!fb) problems.push('答题后没出解析');
    await shot('24-grammar-drill');
  }

  await evaluate('APP.go("grammar")'); await sleep(250);
  await clickSel('#g-tabs [data-tab="literal"]');
  await waitFor('document.querySelector(".lit")', '直译陷阱列表');
  const lits = await evaluate('document.querySelectorAll(".lit").length');
  note('直译陷阱卡片 ' + lits + ' 条');
  if (lits !== g.literal) problems.push('直译卡片数不对');
  await shot('25-grammar-literal');

  // 遮答案模式
  await evaluate('document.querySelector("#lit-hide").click()');
  await sleep(200);
  const masked = await evaluate('document.querySelectorAll(".lit.masked").length');
  if (masked !== g.literal) problems.push('遮答案模式没生效');
  await evaluate('document.querySelector(".lit-reveal").click()');
  await sleep(150);
  const revealed = await evaluate('!document.querySelector(".lit").classList.contains("masked")');
  if (!revealed) problems.push('点「说出答案」没揭开');
  await shot('26-grammar-literal-masked');

  // 练习
  await clickSel('#g-tabs [data-tab="quiz"]');
  await sleep(200);
  await clickSel('[data-act="g-quiz-start"]');
  await waitFor('document.querySelector(".quiz-opts .opt")', '练习题');
  const qn = await evaluate('document.querySelectorAll(".quiz-opts .opt").length');
  if (qn !== 4) problems.push('练习选项不是 4 个：' + qn);
  await shot('27-grammar-quiz');
  await evaluate('document.querySelectorAll(".quiz-opts .opt")[0].click()');
  await sleep(250);
  await shot('28-grammar-quiz-answered');
  // 一路答完（10 题 = 10 次作答 + 10 次「下一题」）
  for (let i = 0; i < 40; i++) {
    const done = await evaluate('!!document.querySelector(".sum-acc")');
    if (done) break;
    const next = await evaluate('!!document.querySelector("[data-act=\'g-quiz-next\']")');
    if (next) { await evaluate('document.querySelector("[data-act=\'g-quiz-next\']").click()'); await sleep(140); continue; }
    await evaluate('document.querySelectorAll(".quiz-opts .opt")[0].click()');
    await sleep(140);
  }
  const finished = await evaluate('!!document.querySelector(".sum-acc")');
  if (!finished) problems.push('练习没走到结算');
  else note('练习走完并结算');
  await shot('29-grammar-quiz-done');

  console.log('14) 阅读模块');
  await evaluate('APP.go("reading")'); await sleep(350);
  const rdIdx = await evaluate(`({
    articles: window.JP_READING.articles.length,
    dialogues: window.JP_READING.dialogues.length,
    cards: document.querySelectorAll('.rd-card').length,
    groups: document.querySelectorAll('.rd-group').length
  })`);
  note(JSON.stringify(rdIdx));
  if (!rdIdx.articles) problems.push('没有文章数据');
  if (!rdIdx.dialogues) problems.push('没有对话数据');
  if (!rdIdx.cards) problems.push('阅读列表没渲染出卡片');
  await shot('32-reading-list');

  /* 文章详情：四层必须齐全且顺序正确 */
  await clickSel('.rd-card');
  await waitFor('document.querySelector(".rd-line")', '阅读详情');
  const four = await evaluate(`(() => {
    const line = document.querySelector('.rd-line');
    const ja = line.querySelector('.rd-ja');
    const rt = ja.querySelector('rt');
    const romaji = line.querySelector('.rd-romaji');
    const zh = line.querySelector('.rd-zh');
    const tops = [rt, ja, romaji, zh].map(n => n ? Math.round(n.getBoundingClientRect().top) : null);
    return {
      hasRuby: !!rt,
      rubyText: rt ? rt.textContent : '',
      ja: ja ? ja.textContent : '',
      romaji: romaji ? romaji.textContent : '',
      zh: zh ? zh.textContent : '',
      tops: tops,
      ordered: tops.every((t, i) => i === 0 || t === null || tops[i - 1] === null || t >= tops[i - 1]),
      lines: document.querySelectorAll('.rd-line').length
    };
  })()`);
  note(`四层：假名「${four.rubyText}」→ 正文「${four.ja}」→ 音译「${four.romaji}」→ 中译「${four.zh}」`);
  note(`从上到下顺序正确：${four.ordered}`);
  if (!four.hasRuby) problems.push('第一层假名没渲染出来');
  if (!four.romaji) problems.push('第三层音译没渲染出来');
  if (!four.zh) problems.push('第四层中译没渲染出来');
  if (!four.ordered) problems.push('四层顺序不对');
  await shot('33-reading-article');

  /* 关掉假名层 */
  await clickSel('[data-layer="kana"]'); await sleep(200);
  const noKana = await evaluate(`(() => {
    const rt = document.querySelector('.rd-ja rt');
    return rt ? getComputedStyle(rt).display : 'none';
  })()`);
  note(`关掉假名后 rt 的 display：${noKana}`);
  if (noKana !== 'none') problems.push('关掉假名层后注音仍然显示');
  await clickSel('[data-layer="kana"]'); await sleep(150);

  /* 关掉中译层 */
  await clickSel('[data-layer="zh"]'); await sleep(200);
  const noZh = await evaluate('document.querySelectorAll(".rd-line .rd-zh").length');
  if (noZh !== 0) problems.push('关掉中译层后中译仍然显示');
  await clickSel('[data-layer="zh"]'); await sleep(150);

  /* 标记已读 */
  await clickSel('[data-act="rd-read"]'); await sleep(200);
  const readMark = await evaluate('!!(APP.S.read && Object.keys(APP.S.read).length)');
  note('已读标记：' + readMark);
  if (!readMark) problems.push('标记已读没生效');

  /* 对话：要有说话人 */
  await evaluate('APP.go("reading")'); await sleep(250);
  await clickSel('#rd-tabs [data-tab="dialogues"]'); await sleep(250);
  await clickSel('.rd-card'); await sleep(300);
  const dlg = await evaluate(`({
    speakers: Array.from(document.querySelectorAll('.rd-speaker')).map(n => n.textContent),
    lines: document.querySelectorAll('.rd-line').length
  })`);
  note(`对话 ${dlg.lines} 句，说话人：${dlg.speakers.join(' → ')}`);
  if (!dlg.speakers.length) problems.push('对话没有说话人标记');
  await shot('34-reading-dialogue');

  /* 清理已读标记，别污染默认状态 */
  await evaluate('APP.S.read = {}; APP.saveNow();');

  console.log('15) PWA：清单、图标、离线');
  const man = await evaluate(`fetch('manifest.webmanifest').then(r => r.json())`);
  note(`清单：${man.name} / display=${man.display} / 图标 ${man.icons.length} 个`);
  if (man.display !== 'standalone') problems.push('manifest display 不是 standalone');
  if (!man.icons.length) problems.push('manifest 没有图标');

  const iconCodes = await evaluate(`Promise.all(
    ${JSON.stringify(man.icons.map((i) => i.src))}.map(u => fetch(u).then(r => r.ok ? 'ok' : 'fail:' + r.status))
  )`);
  if (iconCodes.some((c) => c !== 'ok')) problems.push('图标加载失败：' + iconCodes.join(','));
  else note('图标全部可访问');

  const swOK = await waitFor(`navigator.serviceWorker && navigator.serviceWorker.ready.then(() => true)`, 'Service Worker 注册', 10000);
  if (!swOK) problems.push('Service Worker 没注册上');
  else note('Service Worker 已注册');

  // 重新加载一次，让页面被 SW 接管
  await send('Page.reload', { ignoreCache: false });
  await waitFor('document.body.classList.contains("ready")', '重载后首页');
  const cached = await evaluate(`caches.open('ekotoba-v7-island').then(c => c.keys()).then(k => k.length)`);
  note(`缓存里的文件数 ${cached}`);
  if (cached < 40) problems.push('缓存文件太少：' + cached);

  // 断网后再打开
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send('Page.reload', { ignoreCache: false });
  const offlineBoot = await waitFor('document.body.classList.contains("ready") && APP.WORDS.length === 230', '断网后还能启动', 10000);
  if (!offlineBoot) problems.push('断网后启动失败');
  else {
    const imgLoaded = await evaluate(`new Promise((res) => {
      const im = new Image();
      im.onload = () => res(true); im.onerror = () => res(false);
      im.src = APP.imgUrl(APP.WORDS[0]);
      setTimeout(() => res(false), 4000);
    })`);
    note('断网后图片能显示：' + imgLoaded);
    if (!imgLoaded) problems.push('断网后图片加载失败');
  }
  await shot('20-offline');
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

  console.log('16) 单文件版（file:// 直接打开）');
  const single = path.join(ROOT, 'dist', 'ekotoba-standalone.html');
  if (!fs.existsSync(single)) {
    problems.push('dist/ekotoba-standalone.html 不存在，先跑 node tools/build-single.mjs');
  } else {
    await send('Page.navigate', { url: 'file:///' + single.replace(/\\/g, '/') });
    const booted = await waitFor('document.body.classList.contains("ready")', '单文件版启动', 10000);
    if (!booted) problems.push('单文件版启动失败');
    else {
      const info = await evaluate(`({
        words: APP.WORDS.length,
        withImg: APP.WORDS.filter(APP.hasImg).length,
        decks: APP.DECKS.length,
        scenes: APP.SCENES.length,
        externalRefs: [...document.querySelectorAll('script[src],link[rel=stylesheet]')].length
      })`);
      note(JSON.stringify(info));
      if (info.words !== 230 || info.withImg !== 230) problems.push('单文件版词库不完整');
      if (info.externalRefs !== 0) problems.push('单文件版还有外部引用 ' + info.externalRefs + ' 个');

      const imgOK = await evaluate(`new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im.naturalWidth > 0); im.onerror = () => res(false);
        im.src = APP.imgUrl(APP.WORDS[0]);
        setTimeout(() => res(false), 4000);
      })`);
      note('单文件版图片能显示：' + imgOK);
      if (!imgOK) problems.push('单文件版图片加载失败');

      await evaluate('APP.go("home")');
      await clickSel('.mode-card[data-mode="match"]');
      await waitFor('document.querySelector(".match-imgs")', '单文件版配对界面');
      await shot('21-single-match');
    }
  }

} catch (e) {
  problems.push('测试脚本出错: ' + e.message);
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
