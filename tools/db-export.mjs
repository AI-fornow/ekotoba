#!/usr/bin/env node
/**
 * 从数据库导出成应用能读的 data/*.js。
 *
 *   node tools/db-export.mjs
 *
 * 会重新生成：
 *   data/decks/NN-<id>.js   每个词包一个文件
 *   data/scenes.js
 *   data/grammar/patterns.js
 *   data/grammar/literal.js
 *   index.html 里 AUTO-DATA 之间的 <script> 列表
 *   sw.js 里 AUTO-SHELL 之间的缓存清单
 *
 * 不会碰 data/custom.js（那是你自己的文件）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_FILE = path.join(ROOT, 'db', 'ekotoba.db');
const DATA = path.join(ROOT, 'data');

if (!fs.existsSync(DB_FILE)) {
  console.error('找不到 db/ekotoba.db，先跑 node tools/db-import.mjs');
  process.exit(1);
}

const db = new DatabaseSync(DB_FILE, { readOnly: true });
db.exec('PRAGMA foreign_keys = ON');

/* ---------- 小工具 ---------- */
const q = (s) => "'" + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const BANNER = (what) =>
  `/* 自动生成，请勿手改。\n * 来源：db/ekotoba.db（${what}）\n * 改内容请改数据库，然后跑 node tools/db-export.mjs\n */\n`;

/* ---------- 读库 ---------- */
const decks = db.prepare('SELECT * FROM decks ORDER BY sort, id').all();
const words = db.prepare('SELECT * FROM words ORDER BY deck_id, sort, id').all();
const examples = new Map(
  db.prepare('SELECT * FROM word_examples').all().map((e) => [e.word_id, e])
);
const scenes = db.prepare('SELECT * FROM scenes ORDER BY sort, id').all();
const items = db.prepare('SELECT * FROM scene_items ORDER BY scene_id, sort, id').all();
const patterns = db.prepare('SELECT * FROM patterns ORDER BY sort, id').all();
const slots = db.prepare('SELECT * FROM pattern_slots ORDER BY pattern_id, sort, id').all();
const slotOpts = db.prepare('SELECT * FROM pattern_slot_opts ORDER BY slot_id, sort, id').all();
const drills = db.prepare('SELECT * FROM pattern_drills ORDER BY pattern_id, sort, id').all();
const literals = db.prepare('SELECT * FROM literals ORDER BY sort, id').all();
const alts = db.prepare('SELECT * FROM literal_alts ORDER BY literal_id, sort, id').all();
const articles = db.prepare('SELECT * FROM articles ORDER BY sort, id').all();
const articleLines = db.prepare('SELECT * FROM article_lines ORDER BY article_id, sort, id').all();
const dialogues = db.prepare('SELECT * FROM dialogues ORDER BY sort, id').all();
const dialogueLines = db.prepare('SELECT * FROM dialogue_lines ORDER BY dialogue_id, sort, id').all();
db.close();

const groupBy = (rows, key) => {
  const m = new Map();
  rows.forEach((r) => {
    if (!m.has(r[key])) m.set(r[key], []);
    m.get(r[key]).push(r);
  });
  return m;
};
const wordsByDeck = groupBy(words, 'deck_id');
const itemsByScene = groupBy(items, 'scene_id');
const slotsByPattern = groupBy(slots, 'pattern_id');
const optsBySlot = groupBy(slotOpts, 'slot_id');
const drillsByPattern = groupBy(drills, 'pattern_id');
const altsByLiteral = groupBy(alts, 'literal_id');
const linesByArticle = groupBy(articleLines, 'article_id');
const linesByDialogue = groupBy(dialogueLines, 'dialogue_id');

/* ---------- 导出前校验：库里的东西导出后应用能不能正常用 ---------- */
const problems = [];
words.forEach((w) => {
  if (!w.img) problems.push(`单词 ${w.id} 没有图片（会显示「待填充」占位）`);
});
items.forEach((it) => {
  const w = words.find((x) => x.id === it.word_id);
  if (!w) problems.push(`场景物品引用了不存在的单词 ${it.word_id}`);
});
patterns.forEach((p) => {
  const names = (slotsByPattern.get(p.id) || []).map((s) => s.name);
  const used = new Set();
  [p.tpl, p.tpl_kana, p.tpl_zh].forEach((t) => {
    [...String(t || '').matchAll(/\{(\w+?)(?:K|Zh)?\}/g)].forEach((m) => used.add(m[1]));
  });
  [...used].filter((n) => !names.includes(n))
    .forEach((n) => problems.push(`句型 ${p.id} 模板占位符 {${n}} 没有对应槽位`));
  names.filter((n) => !used.has(n))
    .forEach((n) => problems.push(`句型 ${p.id} 的槽位 ${n} 没被模板用到`));
});

/* 阅读模块的四层校验：缺层、假名标注对不上正文，都会让界面标错位置 */
const checkReading = (kind, owner, lines) => {
  if (!lines.length) { problems.push(`${kind} ${owner} 没有内容`); return; }
  lines.forEach((l, i) => {
    const where = `${kind} ${owner} 第 ${i + 1} 行`;
    if (!l.ja) problems.push(`${where} 缺日语正文`);
    if (!l.zh) problems.push(`${where} 缺中译`);
    let furi = [];
    try { furi = JSON.parse(l.furigana || '[]'); } catch (e) {
      problems.push(`${where} furigana 不是合法 JSON`);
      return;
    }
    if (!Array.isArray(furi)) { problems.push(`${where} furigana 不是数组`); return; }
    furi.forEach((f) => {
      if (!f || !f.b || !f.k) { problems.push(`${where} 假名标注缺 b 或 k`); return; }
      if (l.ja.indexOf(f.b) < 0) {
        problems.push(`${where} 假名标注「${f.b}」没出现在正文里：${l.ja}`);
      }
    });
  });
};
articles.forEach((a) => checkReading('文章', a.id, linesByArticle.get(a.id) || []));
dialogues.forEach((d) => checkReading('对话', d.id, linesByDialogue.get(d.id) || []));
if (problems.length) {
  console.log(`导出前发现 ${problems.length} 个问题：`);
  problems.forEach((p) => console.log('  - ' + p));
  console.log('\n仍然继续导出（缺图不算错误）。');
}

/* ---------- 词包 ---------- */
const deckDir = path.join(DATA, 'decks');
fs.mkdirSync(deckDir, { recursive: true });
const written = [];
const deckSrcList = [];

decks.forEach((d, i) => {
  const file = String(i + 1).padStart(2, '0') + '-' + d.id + '.js';
  const rel = 'data/decks/' + file;
  const ws = wordsByDeck.get(d.id) || [];
  let src = BANNER('词包 ' + d.id) + 'window.JP_DECKS.push({\n';
  src += `  id: ${q(d.id)},\n  name: ${q(d.name)},\n  kana: ${q(d.kana)},\n`;
  src += `  nameZh: ${q(d.name_zh)},\n  icon: ${q(d.icon)},\n  words: [\n`;
  ws.forEach((w, wi) => {
    const ex = examples.get(w.id);
    src += `    { id:${q(w.id)}, ja:${q(w.ja)}, kana:${q(w.kana)}, romaji:${q(w.romaji)}, ` +
      `zh:${q(w.zh)}, img:${q(w.img)}`;
    if (ex) src += `, ex:[${q(ex.ja)},${q(ex.kana)},${q(ex.zh)}]`;
    src += ' }' + (wi < ws.length - 1 ? ',' : '') + '\n';
  });
  src += '  ]\n});\n';
  fs.writeFileSync(path.join(deckDir, file), src);
  written.push(rel);
  deckSrcList.push(rel);
});

/* 删掉数据库里已经不存在的词包文件 */
fs.readdirSync(deckDir)
  .filter((f) => f.endsWith('.js'))
  .forEach((f) => {
    if (!deckSrcList.includes('data/decks/' + f)) {
      fs.unlinkSync(path.join(deckDir, f));
      console.log('  删除已不在库里的词包文件: data/decks/' + f);
    }
  });

/* ---------- 场景 ---------- */
let sc = BANNER('场景') + 'window.JP_SCENES.push(\n';
scenes.forEach((s, si) => {
  const its = itemsByScene.get(s.id) || [];
  sc += '  {\n';
  sc += `    id: ${q(s.id)},\n    name: ${q(s.name)},\n    kana: ${q(s.kana)},\n`;
  sc += `    nameZh: ${q(s.name_zh)},\n    bg: ${q(s.bg)},\n    items: [\n`;
  its.forEach((it, ii) => {
    sc += `      { w:${q(it.word_id)}, x:${it.x}, y:${it.y}, s:${it.s} }` +
      (ii < its.length - 1 ? ',' : '') + '\n';
  });
  sc += '    ]\n  }' + (si < scenes.length - 1 ? ',' : '') + '\n';
});
sc += ');\n';
fs.writeFileSync(path.join(DATA, 'scenes.js'), sc);
written.push('data/scenes.js');

/* ---------- 句型 ---------- */
const gramDir = path.join(DATA, 'grammar');
fs.mkdirSync(gramDir, { recursive: true });
let pt = BANNER('句型') + 'window.JP_GRAMMAR.patterns.push(\n';
patterns.forEach((p, pi) => {
  pt += '  {\n';
  pt += `    id: ${q(p.id)},\n    title: ${q(p.title)},\n    zh: ${q(p.zh)},\n`;
  pt += `    level: ${q(p.level)},\n`;
  pt += `    howto: ${q(p.howto)},\n    caution: ${q(p.caution)},\n`;
  pt += `    tpl: ${q(p.tpl)},\n    tplKana: ${q(p.tpl_kana)},\n    tplZh: ${q(p.tpl_zh)},\n`;
  const ss = slotsByPattern.get(p.id) || [];
  pt += '    slots: {\n';
  ss.forEach((s, si) => {
    pt += `      ${s.name}: { label: ${q(s.label)}, opts: [\n`;
    const os = optsBySlot.get(s.id) || [];
    os.forEach((o, oi) => {
      pt += `        { v: ${q(o.v)}, k: ${q(o.k)}, zh: ${q(o.zh)} }` +
        (oi < os.length - 1 ? ',' : '') + '\n';
    });
    pt += '      ] }' + (si < ss.length - 1 ? ',' : '') + '\n';
  });
  pt += '    },\n';
  const ds = drillsByPattern.get(p.id) || [];
  pt += '    drills: [\n';
  ds.forEach((d, di) => {
    pt += `      { q: ${q(d.q)}, opts: [\n`;
    [d.opt0, d.opt1, d.opt2, d.opt3].forEach((o, oi) => {
      pt += `        ${q(o)}` + (oi < 3 ? ',' : '') + '\n';
    });
    pt += `      ], ans: ${d.ans}, why: ${q(d.why)} }` + (di < ds.length - 1 ? ',' : '') + '\n';
  });
  pt += '    ]\n  }' + (pi < patterns.length - 1 ? ',' : '') + '\n';
});
pt += ');\n';
fs.writeFileSync(path.join(gramDir, 'patterns.js'), pt);
written.push('data/grammar/patterns.js');

/* ---------- 直译陷阱 ---------- */
let lt = BANNER('直译陷阱') + 'window.JP_GRAMMAR.literal.push(\n';
literals.forEach((l, li) => {
  lt += `  { id: ${q(l.id)}, scene: ${q(l.scene)}, zh: ${q(l.zh)},\n`;
  lt += `    bad: ${q(l.bad)},\n    good: ${q(l.good)}, kana: ${q(l.kana)},\n`;
  const as = altsByLiteral.get(l.id) || [];
  if (as.length) lt += `    alt: [${as.map((a) => q(a.text)).join(', ')}],\n`;
  lt += `    why: ${q(l.why)} }` + (li < literals.length - 1 ? ',' : '') + '\n';
});
lt += ');\n';
fs.writeFileSync(path.join(gramDir, 'literal.js'), lt);
written.push('data/grammar/literal.js');

/* 旧的拆分文件（patterns-1/2.js）不再使用，删掉免得混淆 */
['patterns-1.js', 'patterns-2.js'].forEach((f) => {
  const p = path.join(gramDir, f);
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
    console.log('  删除旧文件: data/grammar/' + f);
  }
});

/* ---------- 阅读：文章 + 对话 ----------
 * 每行四层：furigana（汉字词假名）/ ja（日语正文）/ romaji（音译）/ zh（中译） */
const furiOut = (raw) => {
  let arr = [];
  try { arr = JSON.parse(raw || '[]'); } catch (e) { arr = []; }
  if (!arr.length) return '[]';
  return '[' + arr.map((f) => `{ b: ${q(f.b)}, k: ${q(f.k)} }`).join(', ') + ']';
};

let rd = BANNER('文章与对话') +
  'window.JP_READING = window.JP_READING || { articles: [], dialogues: [] };\n\n';

rd += 'window.JP_READING.articles.push(\n';
articles.forEach((a, ai) => {
  rd += '  {\n';
  rd += `    id: ${q(a.id)},\n    title: ${q(a.title)},\n    titleZh: ${q(a.title_zh)},\n`;
  rd += `    level: ${q(a.level)},\n    scene: ${q(a.scene)},\n    lines: [\n`;
  const ls = linesByArticle.get(a.id) || [];
  ls.forEach((l, li) => {
    rd += `      { ja: ${q(l.ja)},\n        furigana: ${furiOut(l.furigana)},\n` +
      `        romaji: ${q(l.romaji)},\n        zh: ${q(l.zh)} }` +
      (li < ls.length - 1 ? ',' : '') + '\n';
  });
  rd += '    ]\n  }' + (ai < articles.length - 1 ? ',' : '') + '\n';
});
rd += ');\n\n';

rd += 'window.JP_READING.dialogues.push(\n';
dialogues.forEach((d, di) => {
  rd += '  {\n';
  rd += `    id: ${q(d.id)},\n    title: ${q(d.title)},\n    titleZh: ${q(d.title_zh)},\n`;
  rd += `    level: ${q(d.level)},\n    scene: ${q(d.scene)},\n    lines: [\n`;
  const ls = linesByDialogue.get(d.id) || [];
  ls.forEach((l, li) => {
    rd += `      { speaker: ${q(l.speaker)},\n        ja: ${q(l.ja)},\n` +
      `        furigana: ${furiOut(l.furigana)},\n` +
      `        romaji: ${q(l.romaji)},\n        zh: ${q(l.zh)} }` +
      (li < ls.length - 1 ? ',' : '') + '\n';
  });
  rd += '    ]\n  }' + (di < dialogues.length - 1 ? ',' : '') + '\n';
});
rd += ');\n';
fs.writeFileSync(path.join(DATA, 'reading.js'), rd);
written.push('data/reading.js');

/* ---------- index.html 的脚本列表 ---------- */
const indexFile = path.join(ROOT, 'index.html');
let html = fs.readFileSync(indexFile, 'utf8');
const dataList = ['data/index.js', ...deckSrcList, 'data/scenes.js',
  'data/grammar/index.js', 'data/grammar/patterns.js', 'data/grammar/literal.js',
  'data/reading.js'];
const block = dataList.map((s) => `<script src="${s}"></script>`).join('\n');
const reData = /(<!-- AUTO-DATA:BEGIN -->)[\s\S]*?(<!-- AUTO-DATA:END -->)/;
if (!reData.test(html)) {
  console.error('index.html 里找不到 AUTO-DATA 标记，无法更新脚本列表');
  process.exit(1);
}
html = html.replace(reData, (m, a, b) => a + '\n' + block + '\n' + b);
fs.writeFileSync(indexFile, html);
written.push('index.html');

/* ---------- sw.js 的缓存清单 ---------- */
const swFile = path.join(ROOT, 'sw.js');
let sw = fs.readFileSync(swFile, 'utf8');
const shell = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/trip.css', 'css/library.css', 'css/town.css', 'css/quest.css', 'js/island.js', 'css/island.css', 'js/theme.js', 'css/theme.css', 'js/daily.js', 'css/daily.css', 'js/quest.js', 'js/town.js', 'data/library.js', 'js/library.js', 'js/furigana.js', 'js/trip.js',
  'js/core.js', 'js/game.js', 'js/grammar.js', 'js/scene.js', 'js/reading.js',
  'js/manage.js', 'js/main.js',
  ...dataList, 'data/custom.js',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-192.png', 'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png'
];
const shellBlock = 'const SHELL = [\n' + shell.map((s) => `  '${s}'`).join(',\n') + '\n];';
const reShell = /(\/\* AUTO-SHELL:BEGIN \*\/)[\s\S]*?(\/\* AUTO-SHELL:END \*\/)/;
if (!reShell.test(sw)) {
  console.error('sw.js 里找不到 AUTO-SHELL 标记，无法更新缓存清单');
  process.exit(1);
}
sw = sw.replace(reShell, (m, a, b) => a + '\n' + shellBlock + '\n' + b);
fs.writeFileSync(swFile, sw);
written.push('sw.js');

/* ---------- 报告 ---------- */
console.log(`已从数据库导出 ${written.length} 个文件：`);
console.log(`  词包 ${decks.length}、单词 ${words.length}、场景 ${scenes.length}、句型 ${patterns.length}、直译陷阱 ${literals.length}`);
console.log('  index.html / sw.js 的文件清单已同步');
if (problems.length) console.log(`  注意：有 ${problems.length} 个提示，见上`);
