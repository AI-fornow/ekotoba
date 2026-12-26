#!/usr/bin/env node
/**
 * 一次性迁移：把现有的 data/*.js 灌进 SQLite。
 *
 *   node tools/db-import.mjs           预检 + 导入
 *   node tools/db-import.mjs --check   只预检，不写库
 *
 * 导入是「全有或全无」：任何一条违反约束就整体回滚，库保持原样。
 * 预检会先把所有问题列出来，改完再跑。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_FILE = path.join(ROOT, 'db', 'ekotoba.db');
const SCHEMA = path.join(ROOT, 'db', 'schema.sql');
const CHECK_ONLY = process.argv.includes('--check');

/* ---------- 读现有 data/*.js ---------- */
const win = {};
win.window = win;
const run = (rel) => {
  const f = path.join(ROOT, rel);
  if (!fs.existsSync(f)) return false;
  new Function('window', fs.readFileSync(f, 'utf8'))(win);
  return true;
};

run('data/index.js');
const deckDir = path.join(ROOT, 'data', 'decks');
const deckFiles = fs.readdirSync(deckDir).filter((f) => f.endsWith('.js')).sort();
deckFiles.forEach((f) => run('data/decks/' + f));
run('data/scenes.js');
run('data/grammar/index.js');
const gramDir = path.join(ROOT, 'data', 'grammar');
fs.readdirSync(gramDir)
  .filter((f) => f.endsWith('.js') && f !== 'index.js')
  .sort()
  .forEach((f) => run('data/grammar/' + f));

const decks = win.JP_DECKS || [];
const scenes = win.JP_SCENES || [];
const patterns = (win.JP_GRAMMAR || {}).patterns || [];
const literals = (win.JP_GRAMMAR || {}).literal || [];

/* ---------- 预检：把数据库会拦下的错误提前说清楚 ---------- */
const problems = [];
const seenWord = new Map();

decks.forEach((d) => {
  if (!d.id) problems.push('词包缺 id');
  (d.words || []).forEach((w) => {
    const where = `${d.id}/${w.id || '?'}`;
    if (seenWord.has(w.id)) {
      problems.push(
        `单词 id 重复: "${w.id}" 同时出现在 ${seenWord.get(w.id)} 和 ${d.id}。` +
        `应用靠 id 查词，撞车会让其中一个词取不到（场景里会显示成另一个词）。`
      );
    } else if (w.id) seenWord.set(w.id, d.id);
    ['id', 'ja', 'kana', 'zh'].forEach((k) => {
      if (!w[k]) problems.push(`缺字段 ${k}: ${where}`);
    });
    if (w.ex && !Array.isArray(w.ex)) problems.push(`例句不是数组: ${where}`);
  });
});

const wordIds = new Set(seenWord.keys());
scenes.forEach((s) => {
  (s.items || []).forEach((it) => {
    if (!wordIds.has(it.w)) problems.push(`场景 ${s.id} 引用了不存在的单词: ${it.w}`);
    if (!(it.x >= 0 && it.x <= 100) || !(it.y >= 0 && it.y <= 100)) {
      problems.push(`场景 ${s.id}/${it.w} 坐标越界: x=${it.x} y=${it.y}`);
    }
    if (!(it.s > 0 && it.s <= 100)) problems.push(`场景 ${s.id}/${it.w} 大小越界: s=${it.s}`);
  });
});

patterns.forEach((p) => {
  const names = Object.keys(p.slots || {});
  const used = new Set();
  [p.tpl, p.tplKana, p.tplZh].forEach((t) => {
    [...String(t || '').matchAll(/\{(\w+?)(?:K|Zh)?\}/g)].forEach((m) => used.add(m[1]));
  });
  const missing = [...used].filter((n) => !names.includes(n));
  const unused = names.filter((n) => !used.has(n));
  if (missing.length) problems.push(`句型 ${p.id} 模板里的占位符没有对应槽位: ${missing.join(', ')}`);
  if (unused.length) problems.push(`句型 ${p.id} 有槽位没被模板用到: ${unused.join(', ')}`);
  (p.drills || []).forEach((d, i) => {
    if (!Array.isArray(d.opts) || d.opts.length !== 4) {
      problems.push(`句型 ${p.id} 第 ${i + 1} 题不是 4 个选项`);
    } else if (new Set(d.opts).size !== 4) {
      problems.push(`句型 ${p.id} 第 ${i + 1} 题有重复选项`);
    }
    if (!(d.ans >= 0 && d.ans <= 3)) problems.push(`句型 ${p.id} 第 ${i + 1} 题答案下标越界: ${d.ans}`);
  });
});

literals.forEach((l) => {
  ['id', 'scene', 'zh', 'bad', 'good'].forEach((k) => {
    if (!l[k]) problems.push(`直译陷阱 ${l.id || '?'} 缺字段 ${k}`);
  });
});

console.log(`读到：词包 ${decks.length}、单词 ${decks.reduce((n, d) => n + (d.words || []).length, 0)}、` +
  `场景 ${scenes.length}、句型 ${patterns.length}、直译陷阱 ${literals.length}`);

if (problems.length) {
  console.log(`\n预检发现 ${problems.length} 个问题，没有写库：`);
  problems.forEach((p) => console.log('  - ' + p));
  process.exit(1);
}
console.log('预检通过');
if (CHECK_ONLY) process.exit(0);

/* ---------- 写库 ---------- */
const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA foreign_keys = ON');
db.exec(fs.readFileSync(SCHEMA, 'utf8'));

db.exec('BEGIN');
try {
  /* 清空重建：这是迁移脚本，库里不该有别的东西 */
  ['literal_alts', 'literals', 'pattern_drills', 'pattern_slot_opts', 'pattern_slots',
    'patterns', 'scene_items', 'scenes', 'word_examples', 'words', 'decks', 'meta']
    .forEach((t) => db.exec(`DELETE FROM ${t}`));

  const insDeck = db.prepare(
    'INSERT INTO decks (id,name,kana,name_zh,icon,sort) VALUES (?,?,?,?,?,?)');
  const insWord = db.prepare(
    'INSERT INTO words (id,deck_id,ja,kana,romaji,zh,img,sort) VALUES (?,?,?,?,?,?,?,?)');
  const insEx = db.prepare(
    'INSERT INTO word_examples (word_id,ja,kana,zh) VALUES (?,?,?,?)');
  const insScene = db.prepare(
    'INSERT INTO scenes (id,name,kana,name_zh,bg,sort) VALUES (?,?,?,?,?,?)');
  const insItem = db.prepare(
    'INSERT INTO scene_items (scene_id,word_id,x,y,s,sort) VALUES (?,?,?,?,?,?)');
  const insPat = db.prepare(
    'INSERT INTO patterns (id,title,zh,level,howto,caution,tpl,tpl_kana,tpl_zh,sort) VALUES (?,?,?,?,?,?,?,?,?,?)');
  const insSlot = db.prepare(
    'INSERT INTO pattern_slots (pattern_id,name,label,sort) VALUES (?,?,?,?)');
  const insOpt = db.prepare(
    'INSERT INTO pattern_slot_opts (slot_id,v,k,zh,sort) VALUES (?,?,?,?,?)');
  const insDrill = db.prepare(
    'INSERT INTO pattern_drills (pattern_id,q,opt0,opt1,opt2,opt3,ans,why,sort) VALUES (?,?,?,?,?,?,?,?,?)');
  const insLit = db.prepare(
    'INSERT INTO literals (id,scene,zh,bad,good,kana,why,sort) VALUES (?,?,?,?,?,?,?,?)');
  const insAlt = db.prepare(
    'INSERT INTO literal_alts (literal_id,text,sort) VALUES (?,?,?)');

  decks.forEach((d, di) => {
    insDeck.run(d.id, d.name || '', d.kana || '', d.nameZh || '', d.icon || '', di);
    (d.words || []).forEach((w, wi) => {
      insWord.run(w.id, d.id, w.ja, w.kana, w.romaji || '', w.zh, w.img || '', wi);
      if (Array.isArray(w.ex) && w.ex.length) insEx.run(w.id, w.ex[0] || '', w.ex[1] || '', w.ex[2] || '');
    });
  });

  scenes.forEach((s, si) => {
    insScene.run(s.id, s.name || '', s.kana || '', s.nameZh || '', s.bg || '', si);
    (s.items || []).forEach((it, ii) => insItem.run(s.id, it.w, it.x, it.y, it.s, ii));
  });

  patterns.forEach((p, pi) => {
    insPat.run(p.id, p.title, p.zh, p.level || 'N5', p.howto || '', p.caution || '',
      p.tpl, p.tplKana || '', p.tplZh || '', pi);
    Object.keys(p.slots || {}).forEach((name, si) => {
      const slot = p.slots[name];
      const r = insSlot.run(p.id, name, slot.label || name, si);
      const slotId = Number(r.lastInsertRowid);
      (slot.opts || []).forEach((o, oi) => insOpt.run(slotId, o.v, o.k || '', o.zh || '', oi));
    });
    (p.drills || []).forEach((d, di) => {
      insDrill.run(p.id, d.q, d.opts[0], d.opts[1], d.opts[2], d.opts[3], d.ans, d.why || '', di);
    });
  });

  literals.forEach((l, li) => {
    insLit.run(l.id, l.scene, l.zh, l.bad, l.good, l.kana || '', l.why || '', li);
    (l.alt || []).forEach((a, ai) => insAlt.run(l.id, a, ai));
  });

  db.prepare('INSERT INTO meta (key,value) VALUES (?,?)').run('schema', '1');
  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  console.error('\n导入失败，已回滚：' + e.message);
  db.close();
  process.exit(1);
}

/* ---------- 报告 ---------- */
const count = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
console.log('\n已写入 ' + path.relative(ROOT, DB_FILE));
console.log(`  词包 ${count('decks')}、单词 ${count('words')}、例句 ${count('word_examples')}`);
console.log(`  场景 ${count('scenes')}、场景物品 ${count('scene_items')}`);
console.log(`  句型 ${count('patterns')}、槽位 ${count('pattern_slots')}、槽位选项 ${count('pattern_slot_opts')}、练习题 ${count('pattern_drills')}`);
console.log(`  直译陷阱 ${count('literals')}、备选说法 ${count('literal_alts')}`);
db.close();
