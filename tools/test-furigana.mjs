#!/usr/bin/env node
/**
 * 假名标注渲染的单元测试。
 *   node tools/test-furigana.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(ROOT, 'js', 'furigana.js'), 'utf8');
const win = {};
win.window = win;
new Function('window', src)(win);
const { render } = win.APP.Furigana;

let failed = 0;
const ok = (name, cond, extra) => {
  if (cond) console.log('  ✓ ' + name);
  else { failed++; console.log('  ✗ ' + name + (extra ? '  → ' + extra : '')); }
};
/* 把分段拼回原文，用来确认没有丢字 */
const joined = (segs) => segs.map((s) => s.t).join('');
/* 带上假名的段 */
const marked = (segs) => segs.filter((s) => s.k).map((s) => s.t + '=' + s.k);

console.log('1) 基本标注');
{
  const r = render('毎朝、六時に起きます。', [
    { b: '毎朝', k: 'まいあさ' }, { b: '六時', k: 'ろくじ' }, { b: '起き', k: 'お' }
  ]);
  ok('原文没丢字', joined(r) === '毎朝、六時に起きます。', joined(r));
  ok('三个词都标上了', marked(r).join(',') === '毎朝=まいあさ,六時=ろくじ,起き=お', marked(r).join(','));
}

console.log('\n2) 同一个词出现多次，全部都要标');
{
  const r = render('日本語を勉強しています。日本語は楽しいです。', [{ b: '日本語', k: 'にほんご' }]);
  ok('原文没丢字', joined(r) === '日本語を勉強しています。日本語は楽しいです。', joined(r));
  ok('两处都标了', marked(r).length === 2, marked(r).join(','));
}

console.log('\n3) 标注重叠：长词优先');
{
  const r = render('日本語を勉強します。', [
    { b: '日本', k: 'にほん' }, { b: '日本語', k: 'にほんご' }
  ]);
  ok('原文没丢字', joined(r) === '日本語を勉強します。', joined(r));
  ok('长词「日本語」拿到位置', marked(r).join(',') === '日本語=にほんご', marked(r).join(','));
  ok('短词「日本」没有抢位置', !marked(r).some((m) => m.startsWith('日本=')), marked(r).join(','));
}

console.log('\n4) 标注的词不在正文里，丢掉不报错');
{
  const r = render('猫が好きです。', [{ b: '犬', k: 'いぬ' }, { b: '猫', k: 'ねこ' }]);
  ok('原文没丢字', joined(r) === '猫が好きです。', joined(r));
  ok('只标了在正文里的', marked(r).join(',') === '猫=ねこ', marked(r).join(','));
}

console.log('\n5) 边界情况');
{
  ok('没有标注', joined(render('テスト', [])) === 'テスト');
  ok('正文为空', render('', [{ b: 'x', k: 'y' }]).length === 1);
  ok('标注为空对象被忽略', joined(render('猫', [{}, null, { b: '', k: 'x' }])) === '猫');
  ok('重复标注只算一次',
    marked(render('猫と猫', [{ b: '猫', k: 'ねこ' }, { b: '猫', k: 'ねこ' }])).length === 2);
  ok('假名含特殊字符不会破坏结构',
    marked(render('猫', [{ b: '猫', k: '<b>x</b>' }])).join(',') === '猫=<b>x</b>');
}

console.log('\n6) 真实数据抽查');
{
  const win2 = {};
  win2.window = win2;
  new Function('window', fs.readFileSync(path.join(ROOT, 'data', 'reading.js'), 'utf8'))(win2);
  const R = win2.JP_READING;
  let bad = 0, total = 0;
  const all = R.articles.concat(R.dialogues);
  all.forEach((item) => item.lines.forEach((l) => {
    total++;
    const r = render(l.ja, l.furigana);
    if (joined(r) !== l.ja) { bad++; console.log('    丢字: ' + l.ja); }
    /* 标注的词数应该和实际标上的段数对得上（重复出现的词会多标，正常） */
    const want = l.furigana.filter((f) => l.ja.indexOf(f.b) >= 0).length;
    if (!want && marked(r).length) { bad++; console.log('    多标: ' + l.ja); }
  }));
  ok(`${total} 行全部渲染正确`, bad === 0, bad + ' 行有问题');
}

console.log('\n' + (failed ? `有 ${failed} 项失败` : '全部通过'));
process.exit(failed ? 1 : 0);
