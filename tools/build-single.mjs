#!/usr/bin/env node
/**
 * 打包成单个 HTML：把 CSS、JS、词库、230 张插画全部内联进一个文件。
 *   node tools/build-single.mjs
 * 产物：dist/ekotoba-standalone.html
 *
 * 用途：不用起服务、不用联网，直接把这一个文件发到手机上（微信 / AirDrop / 邮件），
 * 用浏览器打开就能完整使用。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'dist');
const OUT = path.join(OUT_DIR, 'ekotoba-standalone.html');

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const used = new Set();

/* 1) 样式内联 */
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => {
  const css = fs.readFileSync(path.join(ROOT, href), 'utf8');
  used.add(href);
  return '<style>\n' + css + '\n</style>';
});

html = html.replaceAll('assets/icons/icon-192.png',()=> 'data:image/png;base64,'+fs.readFileSync(path.join(ROOT,'assets/icons/icon-192.png')).toString('base64'));
/* 2) 图标内联（iOS 加到主屏幕时用它当图标） */
html = html.replace(/<link rel="apple-touch-icon" href="([^"]+)">/g, (m, href) => {
  const buf = fs.readFileSync(path.join(ROOT, href));
  used.add(href);
  return '<link rel="apple-touch-icon" href="data:image/png;base64,' + buf.toString('base64') + '">';
});

/* 单文件没有同源目录，manifest 用不上，去掉免得报 404 */
html = html.replace(/<link rel="manifest" href="[^"]+">\n?/g, '');

/* 3) 脚本内联（保持原顺序） */
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
  let js = fs.readFileSync(path.join(ROOT, src), 'utf8');
  used.add(src);
  js = js.replace(/<\/script/gi, '<\\/script');   // 防止提前闭合
  return '<script>\n/* ---- ' + src + ' ---- */\n' + js + '\n</script>';
});

/* 4) 插画内联成 data URI */
const inlined = new Set();
html = html.replace(/assets\/img\/([0-9A-F-]+)\.svg/g, (m, hex) => {
  const file = path.join(ROOT, 'assets', 'img', hex + '.svg');
  if (!fs.existsSync(file)) return m;
  used.add('assets/img/' + hex + '.svg');
  inlined.add(hex);
  return 'data:image/svg+xml;base64,' + fs.readFileSync(file).toString('base64');
});

/* 5) 单文件里没有 Service Worker，去掉注册避免报错 */
html = html.replace(
  /if \('serviceWorker' in navigator && window\.isSecureContext\) \{[\s\S]*?\n    \}/,
  '/* 单文件版不需要 Service Worker：所有资源都已内联 */'
);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, html);

const kb = (fs.statSync(OUT).size / 1024).toFixed(0);
console.log('已生成 ' + path.relative(ROOT, OUT));
console.log('  内联资源文件 ' + used.size + ' 个（其中插画 ' + inlined.size + ' 张），体积 ' + kb + ' KB');
if (inlined.size < 230) console.log('  提示：只内联了 ' + inlined.size + ' 张插画，说明词库里有内置图缺失，先跑 fetch-images.mjs');
