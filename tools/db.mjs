#!/usr/bin/env node
/**
 * 数据库小工具：查、看、改。
 *
 *   node tools/db.mjs stats                  各表行数
 *   node tools/db.mjs decks                  列出词包
 *   node tools/db.mjs words 动物             搜单词（日语/假名/中文/罗马音）
 *   node tools/db.mjs scene room             看某个场景摆了哪些词
 *   node tools/db.mjs noimg                 找出没配图的单词
 *   node tools/db.mjs orphans               找出没被任何场景用到的词
 *   node tools/db.mjs sql "SELECT ..."      直接跑 SQL（只读）
 *   node tools/db.mjs exec "UPDATE ..."     跑会改库的 SQL
 *
 * 改完库记得跑 node tools/db-export.mjs 让应用生效。
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_FILE = path.join(ROOT, 'db', 'ekotoba.db');
const [cmd, ...rest] = process.argv.slice(2);

const db = new DatabaseSync(DB_FILE, { readOnly: cmd !== 'exec' });
db.exec('PRAGMA foreign_keys = ON');

const pad = (s, n) => {
  let w = 0;
  for (const ch of String(s)) w += ch.charCodeAt(0) > 255 ? 2 : 1;
  return String(s) + ' '.repeat(Math.max(0, n - w));
};

const table = (cols, rows) => {
  if (!rows.length) { console.log('  （没有结果）'); return; }
  const widths = cols.map((c) => Math.max(c.length, ...rows.map((r) => {
    let w = 0;
    for (const ch of String(r[c] ?? '')) w += ch.charCodeAt(0) > 255 ? 2 : 1;
    return w;
  })));
  console.log('  ' + cols.map((c, i) => pad(c, widths[i])).join('  '));
  console.log('  ' + widths.map((w) => '-'.repeat(w)).join('  '));
  rows.forEach((r) => console.log('  ' + cols.map((c, i) => pad(r[c] ?? '', widths[i])).join('  ')));
};

switch (cmd) {
  case 'stats': {
    const tables = ['decks', 'words', 'word_examples', 'scenes', 'scene_items',
      'patterns', 'pattern_slots', 'pattern_slot_opts', 'pattern_drills', 'literals', 'literal_alts'];
    console.log('db/ekotoba.db');
    table(['表', '行数'], tables.map((t) => ({
      表: t, 行数: db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n
    })));
    const noimg = db.prepare("SELECT COUNT(*) AS n FROM words WHERE img = ''").get().n;
    console.log(`\n  没配图的单词：${noimg}`);
    break;
  }

  case 'decks':
    table(['id', '日语', '中文', '单词数'],
      db.prepare(`SELECT d.id, d.name, d.name_zh, COUNT(w.id) AS n
                  FROM decks d LEFT JOIN words w ON w.deck_id = d.id
                  GROUP BY d.id ORDER BY d.sort`).all()
        .map((r) => ({ id: r.id, 日语: r.name, 中文: r.name_zh, 单词数: r.n })));
    break;

  case 'words': {
    const kw = rest[0] || '';
    const like = '%' + kw + '%';
    const rows = db.prepare(`SELECT id, ja, kana, romaji, zh, deck_id, img FROM words
      WHERE ja LIKE ? OR kana LIKE ? OR zh LIKE ? OR romaji LIKE ? OR id LIKE ?
      ORDER BY deck_id, sort`).all(like, like, like, like, like);
    console.log(`  匹配「${kw}」：${rows.length} 个`);
    table(['id', '日语', '假名', '中文', '词包', '图'], rows.map((r) => ({
      id: r.id, 日语: r.ja, 假名: r.kana, 中文: r.zh, 词包: r.deck_id,
      图: r.img ? r.img.replace('assets/img/', '') : '（无）'
    })));
    break;
  }

  case 'scene': {
    const id = rest[0];
    const s = db.prepare('SELECT * FROM scenes WHERE id = ?').get(id);
    if (!s) { console.log('  没有这个场景。用 node tools/db.mjs sql "SELECT id,name_zh FROM scenes" 看有哪些'); break; }
    console.log(`  ${s.name}（${s.name_zh}）  背景: ${s.bg}`);
    table(['单词id', '日语', '中文', 'x', 'y', '大小'],
      db.prepare(`SELECT i.word_id, w.ja, w.zh, i.x, i.y, i.s FROM scene_items i
                  JOIN words w ON w.id = i.word_id WHERE i.scene_id = ? ORDER BY i.sort`).all(id)
        .map((r) => ({ 单词id: r.word_id, 日语: r.ja, 中文: r.zh, x: r.x, y: r.y, 大小: r.s })));
    break;
  }

  case 'noimg':
    table(['id', '日语', '中文', '词包'],
      db.prepare("SELECT id, ja, zh, deck_id FROM words WHERE img = '' ORDER BY deck_id, sort").all()
        .map((r) => ({ id: r.id, 日语: r.ja, 中文: r.zh, 词包: r.deck_id })));
    break;

  case 'orphans': {
    const rows = db.prepare(`SELECT w.id, w.ja, w.zh, w.deck_id FROM words w
      WHERE NOT EXISTS (SELECT 1 FROM scene_items i WHERE i.word_id = w.id)
      ORDER BY w.deck_id, w.sort`).all();
    console.log(`  没被任何场景用到的词：${rows.length} 个（正常，场景只覆盖一部分）`);
    table(['id', '日语', '中文', '词包'], rows.slice(0, 40)
      .map((r) => ({ id: r.id, 日语: r.ja, 中文: r.zh, 词包: r.deck_id })));
    if (rows.length > 40) console.log(`  …… 还有 ${rows.length - 40} 个`);
    break;
  }

  case 'sql': {
    const rows = db.prepare(rest[0]).all();
    if (!rows.length) { console.log('  （没有结果）'); break; }
    table(Object.keys(rows[0]), rows);
    break;
  }

  case 'exec': {
    const r = db.prepare(rest[0]).run();
    console.log(`  影响了 ${r.changes} 行`);
    console.log('  记得跑 node tools/db-export.mjs 让应用生效');
    break;
  }

  default:
    console.log(`用法：
  node tools/db.mjs stats                各表行数
  node tools/db.mjs decks                列出词包
  node tools/db.mjs words 猫             搜单词
  node tools/db.mjs scene room           看场景摆位
  node tools/db.mjs noimg                找出没配图的词
  node tools/db.mjs orphans              找出没进场景的词
  node tools/db.mjs sql "SELECT ..."     跑只读 SQL
  node tools/db.mjs exec "UPDATE ..."    改库

改完库跑 node tools/db-export.mjs 让应用生效。`);
}

db.close();
