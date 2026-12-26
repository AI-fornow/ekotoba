#!/usr/bin/env node
/**
 * 把 db/seed-articles.js 和 db/seed-dialogues.js 灌进数据库。
 *
 *   node tools/db-seed-reading.mjs           校验 + 写入
 *   node tools/db-seed-reading.mjs --check   只校验，不写库
 *
 * 这是「一次性灌数据」：会先清空 articles / dialogues 再写入。
 * 内容进了库之后以库为准，以后改内容用 node tools/db.mjs exec "..."
 *
 * 校验重点（四层不能缺、假名标注必须对得上正文）：
 *   - 每行 ja / romaji / zh 都不能空
 *   - furigana 每一项的 b 必须真的出现在 ja 里，否则界面上会标错位置
 *   - furigana 的 k 必须和 b 不一样（标了等于没标）
 *   - 日语正文里不能混进中文（汉字不算，简体字算）
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_FILE = path.join(ROOT, 'db', 'ekotoba.db');
const SCHEMA = path.join(ROOT, 'db', 'schema.sql');
const CHECK_ONLY = process.argv.includes('--check');

const require = createRequire(import.meta.url);
const articles = require(path.join(ROOT, 'db', 'seed-articles.js'));
const dialogues = require(path.join(ROOT, 'db', 'seed-dialogues.js'));

/* ---------- 校验 ---------- */
const problems = [];

/* 简体字检测：只列日语里「绝不会出现」的简体字形。
   注意 会（会社）、来（来週）、点（点）、国、党、当 这类字日语也在用，
   不能放进这个表，否则会误报。 */
const SIMPLIFIED_ONLY = /[们这那哪谁什怎几对时说过还没么开关门东车马长风飞书买卖乐爱亲岁边远进运单产业务员问间闻见观头题颜红级结纸给经现应该样还发变动杂习书架读课]/;

/* 日语正文里不该出现的中文标点 */
const CN_PUNCT = /[，；：？！（）【】]/;

function checkLines(kind, owner, lines) {
  if (!Array.isArray(lines) || !lines.length) {
    problems.push(`${kind} ${owner} 没有内容`);
    return;
  }
  lines.forEach((l, i) => {
    const where = `${kind} ${owner} 第 ${i + 1} 行`;
    ['ja', 'romaji', 'zh'].forEach((k) => {
      if (!l[k] || !String(l[k]).trim()) problems.push(`${where} 缺 ${k}`);
    });
    if (l.ja && SIMPLIFIED_ONLY.test(l.ja)) {
      const hit = l.ja.match(SIMPLIFIED_ONLY)[0];
      problems.push(`${where} 日语正文里混进了简体字「${hit}」：${l.ja}`);
    }
    if (l.ja && CN_PUNCT.test(l.ja)) {
      const hit = l.ja.match(CN_PUNCT)[0];
      problems.push(`${where} 日语正文里混进了中文标点「${hit}」：${l.ja}`);
    }
    if (l.romaji && /[^\x00-\x7F'']/.test(l.romaji.replace(/[āīūēō]/g, ''))) {
      problems.push(`${where} 音译里有非 ASCII 字符：${l.romaji}`);
    }
    if (!Array.isArray(l.furigana)) {
      problems.push(`${where} furigana 不是数组`);
      return;
    }
    l.furigana.forEach((f, fi) => {
      const fw = `${where} 第 ${fi + 1} 个假名标注`;
      if (!f.b || !f.k) { problems.push(`${fw} 缺 b 或 k`); return; }
      if (!l.ja || l.ja.indexOf(f.b) < 0) {
        problems.push(`${fw} 的「${f.b}」没出现在正文里：${l.ja}`);
      }
      if (f.b === f.k) problems.push(`${fw} 假名和原文一样，等于没标：${f.b}`);
      /* 假名标注的原文必须是汉字词，假名/符号不用标 */
      if (!/[一-龯々]/.test(f.b)) {
        problems.push(`${fw} 的「${f.b}」不含汉字，不用标假名`);
      }
      if (/[一-龯]/.test(f.k)) problems.push(`${fw} 假名里混进了汉字：${f.k}`);
    });
    /* 同一个词标了两次会重复渲染 */
    const seen = new Set();
    l.furigana.forEach((f) => {
      if (seen.has(f.b)) problems.push(`${where} 「${f.b}」标了两次`);
      seen.add(f.b);
    });
  });
}

articles.forEach((a) => {
  const where = `文章 ${a.id}`;
  if (!a.id) problems.push('有文章缺 id');
  if (!a.title) problems.push(`${where} 缺标题`);
  if (!a.titleZh) problems.push(`${where} 缺中文标题`);
  if (a.title && SIMPLIFIED_ONLY.test(a.title)) problems.push(`${where} 标题混进了简体字：${a.title}`);
  if (a.person && !['first', 'second', 'third'].includes(a.person)) {
    problems.push(`${where} 的人称非法：${a.person}（只能是 first / second / third）`);
  }
  checkLines('文章', a.id, a.lines);
});

/* 同一主题的同一个人称不该重复 —— 否则列表里会出现两张一样的卡 */
{
  const seen = new Map();
  articles.forEach((a) => {
    if (!a.topic || !a.person) return;
    const k = a.topic + '::' + a.person;
    if (seen.has(k)) problems.push(`主题 ${a.topic} 的 ${a.person} 人称重复：${seen.get(k)} 和 ${a.id}`);
    seen.set(k, a.id);
  });
}

dialogues.forEach((d) => {
  const where = `对话 ${d.id}`;
  if (!d.id) problems.push('有对话缺 id');
  if (!d.title) problems.push(`${where} 缺标题`);
  if (!d.titleZh) problems.push(`${where} 缺中文标题`);
  if (d.title && SIMPLIFIED_ONLY.test(d.title)) problems.push(`${where} 标题混进了简体字：${d.title}`);
  checkLines('对话', d.id, d.lines);
});

/* id 不能重复 */
const dupCheck = (list, kind) => {
  const seen = new Set();
  list.forEach((x) => {
    if (seen.has(x.id)) problems.push(`${kind} id 重复：${x.id}`);
    seen.add(x.id);
  });
};
dupCheck(articles, '文章');
dupCheck(dialogues, '对话');

const nLines = (list) => list.reduce((n, x) => n + (x.lines || []).length, 0);
console.log(`读到：文章 ${articles.length} 篇 ${nLines(articles)} 行，对话 ${dialogues.length} 组 ${nLines(dialogues)} 行`);

if (problems.length) {
  console.log(`\n校验发现 ${problems.length} 个问题，没有写库：`);
  problems.forEach((p) => console.log('  - ' + p));
  process.exit(1);
}
console.log('校验通过');
if (CHECK_ONLY) process.exit(0);

/* ---------- 写库 ---------- */
const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA foreign_keys = ON');
db.exec(fs.readFileSync(SCHEMA, 'utf8'));   /* 新表不存在时建出来 */

db.exec('BEGIN');
try {
  ['article_lines', 'articles', 'dialogue_lines', 'dialogues']
    .forEach((t) => db.exec(`DELETE FROM ${t}`));

  const insA = db.prepare(
    'INSERT INTO articles (id,title,title_zh,level,scene,person,topic,sort) VALUES (?,?,?,?,?,?,?,?)');
  const insAL = db.prepare(
    'INSERT INTO article_lines (article_id,ja,furigana,romaji,zh,sort) VALUES (?,?,?,?,?,?)');
  const insD = db.prepare(
    'INSERT INTO dialogues (id,title,title_zh,level,scene,sort) VALUES (?,?,?,?,?,?)');
  const insDL = db.prepare(
    'INSERT INTO dialogue_lines (dialogue_id,speaker,ja,furigana,romaji,zh,sort) VALUES (?,?,?,?,?,?,?)');

  articles.forEach((a, ai) => {
    insA.run(a.id, a.title, a.titleZh || '', a.level || 'N5', a.scene || '',
      a.person || 'first', a.topic || '', ai);
    a.lines.forEach((l, li) => {
      insAL.run(a.id, l.ja, JSON.stringify(l.furigana || []), l.romaji || '', l.zh, li);
    });
  });

  dialogues.forEach((d, di) => {
    insD.run(d.id, d.title, d.titleZh || '', d.level || 'N5', d.scene || '', di);
    d.lines.forEach((l, li) => {
      insDL.run(d.id, l.speaker || '', l.ja, JSON.stringify(l.furigana || []),
        l.romaji || '', l.zh, li);
    });
  });

  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  console.error('\n写入失败，已回滚：' + e.message);
  db.close();
  process.exit(1);
}

const count = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
console.log('\n已写入 ' + path.relative(ROOT, DB_FILE));
console.log(`  文章 ${count('articles')} 篇 ${count('article_lines')} 行`);
console.log(`  对话 ${count('dialogues')} 组 ${count('dialogue_lines')} 行`);
db.close();
console.log('\n下一步：node tools/db-export.mjs');
