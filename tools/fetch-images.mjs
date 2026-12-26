#!/usr/bin/env node
/**
 * 素材下载器：把词库/场景里引用的 OpenMoji 插画下载到 assets/img/。
 *
 *   node tools/fetch-images.mjs          只下载缺失的
 *   node tools/fetch-images.mjs --force  全部重新下载
 *
 * 图片来源：OpenMoji 15.1.0（CC BY-SA 4.0），经 jsDelivr 分发。
 * 换素材源：改 BASE 即可，只要 URL 里能塞进 {HEX}。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://cdn.jsdelivr.net/npm/openmoji@15.1.0/color/svg/{HEX}.svg';
const OUT = path.join(ROOT, 'assets', 'img');
const FORCE = process.argv.includes('--force');

/* 数据源是数据库。id 唯一、字段非空这些由库里的约束保证，这里只管图片 */
const db = new DatabaseSync(path.join(ROOT, 'db', 'ekotoba.db'), { readOnly: true });
const words = db.prepare('SELECT id, deck_id, ja, kana, zh, img FROM words ORDER BY deck_id, sort').all();
const deckCount = db.prepare('SELECT COUNT(*) AS n FROM decks').get().n;
db.close();

const hexes = new Set();
const problems = [];

for (const w of words) {
  if (!w.img) { problems.push(`无图片(将显示占位): ${w.deck_id}/${w.id}`); continue; }
  const m = /^assets\/img\/([0-9A-F-]+)\.svg$/i.exec(w.img);
  if (m) hexes.add(m[1].toUpperCase());
  else if (w.img.startsWith('assets/')) {
    const p = path.join(ROOT, w.img);
    if (!fs.existsSync(p)) problems.push(`本地图片不存在: ${w.img}`);
  }
}
if (!words.length) problems.push('数据库里没有单词，先跑 node tools/db-import.mjs');

fs.mkdirSync(OUT, { recursive: true });
const all = [...hexes].sort();
console.log(`词包 ${deckCount} 个，单词 ${words.length} 个，需要插画 ${all.length} 张`);

let ok = 0, skip = 0, fail = [];
for (const hex of all) {
  const file = path.join(OUT, `${hex}.svg`);
  if (!FORCE && fs.existsSync(file) && fs.statSync(file).size > 200) { skip++; continue; }
  const url = BASE.replace('{HEX}', hex);
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 200 || !buf.toString('utf8', 0, 200).includes('<svg')) {
      throw new Error('返回的不是 SVG');
    }
    fs.writeFileSync(file, buf);
    ok++;
  } catch (e) {
    fail.push(`${hex} (${e.message})`);
  }
}

console.log(`下载 ${ok}，已有跳过 ${skip}，失败 ${fail.length}`);
if (fail.length) console.log('失败清单:\n  ' + fail.join('\n  '));
if (problems.length) console.log('数据检查:\n  ' + problems.join('\n  '));

/* 给 Service Worker 用：列出全部插画，方便离线时预热缓存 */
const listed = fs.readdirSync(OUT).filter((f) => f.toLowerCase().endsWith('.svg')).sort();
fs.writeFileSync(
  path.join(OUT, 'index.json'),
  JSON.stringify(listed.map((f) => 'assets/img/' + f), null, 0) + '\n'
);
console.log(`已更新 assets/img/index.json（${listed.length} 张）`);

process.exit(fail.length ? 1 : 0);
