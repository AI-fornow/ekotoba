/* ============================================================
 * えことば — Service Worker：装到手机主屏幕后离线也能用
 *
 * 策略：缓存优先 + 后台更新（stale-while-revalidate）。
 * 第一次联网打开后，所有用到的文件都会进缓存；
 * 激活后会把 230 张插画在后台悄悄预热一遍，之后断网也能玩。
 *
 * 改了词库或样式后，把 VERSION 加一，手机上才会拿到新版本。
 * ============================================================ */
const VERSION = 'v9-fox';
const CACHE = 'ekotoba-' + VERSION;

/* 应用外壳：这些必须先缓存，不然离线连首页都打不开。
   下面这一段由 node tools/db-export.mjs 自动生成，不要手改。 */
/* AUTO-SHELL:BEGIN */
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'css/trip.css', 'css/library.css', 'css/town.css', 'css/quest.css', 'js/island.js', 'css/island.css', 'js/theme.js', 'css/theme.css', 'js/daily.js', 'css/daily.css', 'js/quest.js', 'js/town.js', 'data/library.js', 'js/library.js',
  'js/furigana.js',
  'js/trip.js',
  'js/core.js',
  'js/game.js',
  'js/grammar.js',
  'js/scene.js',
  'js/reading.js',
  'js/manage.js',
  'js/main.js',
  'data/index.js',
  'data/decks/01-animals.js',
  'data/decks/02-food.js',
  'data/decks/03-drinks.js',
  'data/decks/04-transport.js',
  'data/decks/05-nature.js',
  'data/decks/06-body.js',
  'data/decks/07-home.js',
  'data/decks/08-places.js',
  'data/decks/09-actions.js',
  'data/decks/10-colors.js',
  'data/decks/11-time.js',
  'data/decks/12-people.js',
  'data/scenes.js',
  'data/grammar/index.js',
  'data/grammar/patterns.js',
  'data/grammar/literal.js',
  'data/reading.js',
  'data/custom.js',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-192.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png'
];
/* AUTO-SHELL:END */

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(
        SHELL.map((u) => c.add(u).catch(() => null))   // 单个文件失败不影响整体安装
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
    warmImages();          // 后台预热，不阻塞
  })());
});

/* 把全部插画提前拉进缓存 */
async function warmImages() {
  try {
    const c = await caches.open(CACHE);
    const res = await fetch('assets/img/index.json', { cache: 'no-cache' });
    if (!res.ok) return;
    await c.put('assets/img/index.json', res.clone());
    const list = await res.json();
    for (let i = 0; i < list.length; i += 12) {
      const batch = list.slice(i, i + 12);
      await Promise.all(batch.map((u) => c.match(u).then((hit) => (hit ? null : c.add(u).catch(() => null)))));
    }
  } catch (err) { /* 离线或清单不存在，忽略 */ }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 不管跨域资源

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });

    const fromNet = fetch(req).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    }).catch(() => null);

    if (cached) {
      e.waitUntil(fromNet);   // 有缓存先用，同时后台更新
      return cached;
    }
    const res = await fromNet;
    if (res) return res;

    // 断网、又没缓存：给一个看得懂的提示
    if (req.mode === 'navigate') {
      return new Response(
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<body style="font-family:system-ui;padding:32px;line-height:1.7">' +
        '<h2>现在连不上网络</h2><p>这个页面还没缓存过。联网打开一次，之后就能离线用了。</p></body>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }
    return new Response('', { status: 504 });
  })());
});

/* 页面可以主动要求立刻更新 */
self.addEventListener('message', (e) => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
