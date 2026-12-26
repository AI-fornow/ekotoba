/* ============================================================
 * えことば — 阅读模块
 *   文章：短文，逐句四层
 *   对话：日常会话，带说话人
 *
 * 每一行严格四层，从上到下：
 *   1. 假名   正文里汉字词的假名（ruby，标在汉字正上方）
 *   2. 正文   日语
 *   3. 音译   罗马音
 *   4. 中译   中文
 *
 * 四层都能单独关掉，方便「先自己读，再看答案」。
 * ============================================================ */
(function () {
  'use strict';
  const A = APP;
  const { $, $$, esc, ICON, toast } = A;

  let st = {
    tab: 'articles',   // articles | dialogues
    id: null,          // 当前文章/对话 id
    layers: { kana: true, romaji: true, zh: true },
    playing: false
  };

  const R = () => window.JP_READING || { articles: [], dialogues: [] };
  const list = () => (st.tab === 'articles' ? R().articles : R().dialogues);
  const cur = () => list().find((x) => x.id === st.id) || null;

  /* ---------- 已读标记 ---------- */
  const rkey = (id) => 'r::' + id;
  function isRead(id) { return !!(A.S.read && A.S.read[rkey(id)]); }
  function markRead(id, on) {
    if (!A.S.read) A.S.read = {};
    if (on) A.S.read[rkey(id)] = Date.now();
    else delete A.S.read[rkey(id)];
    if (on) A.Trip.read();
    A.saveSoon();
  }

  /* ---------- 入口 ---------- */
  function show() {
    st.id = null;
    st.playing = false;
    render();
  }

  function render() {
    const v = $('#view');
    const item = cur();
    let html = '<div class="page rd">' +
      '<div class="page-head"><div><h1>阅读</h1>' +
      '<p>短文和日常会话，每句四层：假名、正文、音译、中译。关掉某一层可以自己先读一遍。</p></div>' +
      '<div class="seg" id="rd-tabs">' +
        '<button data-tab="articles" class="' + (st.tab === 'articles' ? 'on' : '') + '">文章</button>' +
        '<button data-tab="dialogues" class="' + (st.tab === 'dialogues' ? 'on' : '') + '">日常对话</button>' +
      '</div></div>';

    html += item ? detail(item) : index();
    html += '</div>';
    v.innerHTML = html;
    v.scrollTop = 0;
  }

  /* ---------- 列表 ---------- */
  function index() {
    const items = list();
    if (!items.length) return '<p class="empty">还没有内容。</p>';

    /* 按场景分组 */
    const groups = [];
    items.forEach((x) => {
      const s = x.scene || '其他';
      let g = groups.find((y) => y.scene === s);
      if (!g) { g = { scene: s, items: [] }; groups.push(g); }
      g.items.push(x);
    });

    let h = '';
    groups.forEach((g) => {
      h += '<h2 class="rd-group">' + esc(g.scene) + '</h2><div class="rd-grid">';
      g.items.forEach((x) => {
        const read = isRead(x.id);
        h += '<button class="rd-card" data-item="' + esc(x.id) + '">' +
          '<span class="rd-top"><b>' + esc(x.title) + '</b>' +
            '<i class="lv-tag' + (x.level === 'N5' ? ' n5' : ' n4') + '">' + esc(x.level || '') + '</i></span>' +
          '<span class="rd-zh">' + esc(x.titleZh || '') + '</span>' +
          '<span class="rd-foot">' + x.lines.length + ' 句' +
            A.Trip.readCount(x) + (read ? ' · <b class="ok">已读</b>' : '') + '</span>' +
        '</button>';
      });
      h += '</div>';
    });
    return h;
  }

  /* ---------- 详情 ---------- */
  function detail(x) {
    const read = isRead(x.id);
    const isDlg = st.tab === 'dialogues';

    let h = '<div class="rd-detail' + (st.layers.kana ? '' : ' no-kana') + '">' +
      '<button class="ghost" data-act="rd-back">' + ICON.back + '<span>返回列表</span></button>' +
      '<div class="rd-head"><h2>' + esc(x.title) + '</h2>' +
        '<span class="rd-head-zh">' + esc(x.titleZh || '') + '</span>' +
        '<i class="lv-tag' + (x.level === 'N5' ? ' n5' : ' n4') + '">' + esc(x.level || '') + '</i>' +
      '</div>';

    /* 四层开关 */
    h += '<div class="rd-bar">' +
      '<div class="chips" id="rd-layers">' +
        layerChip('kana', '假名') +
        layerChip('romaji', '音译') +
        layerChip('zh', '中译') +
      '</div>' +
      '<div class="rd-actions">' +
        '<button class="btn sm" data-act="rd-play">' + ICON.sound + '<span>连读</span></button>' +
        '<button class="btn sm' + (read ? ' ok' : '') + '" data-act="rd-read">' +
          ICON.check + '<span>' + (read ? '已读' : '标记已读') + '</span></button>' +
      '</div>' +
    '</div>';

    h += A.Trip.readButton(x);
    h += '<div class="rd-lines" id="rd-lines">';
    x.lines.forEach((l, i) => {
      h += '<div class="rd-line" data-i="' + i + '">' +
        '<div class="rd-line-main">' +
          (isDlg && l.speaker ? '<span class="rd-speaker">' + esc(l.speaker) + '</span>' : '') +
          /* 第 1 层：假名（ruby，标在汉字上方）+ 第 2 层：正文 */
          '<div class="rd-ja">' + A.Trip.mark(x.id,i) + A.Furigana.html(l.ja, l.furigana, esc) + '</div>' +
          /* 第 3 层：音译 */
          (st.layers.romaji && l.romaji ? '<div class="rd-romaji">' + esc(l.romaji) + '</div>' : '') +
          /* 第 4 层：中译 */
          (st.layers.zh ? '<div class="rd-zh">' + esc(l.zh) + '</div>' : '') +
        '</div>' +
        '<button class="icon-btn sm rd-say" data-act="rd-say" data-i="' + i + '" title="朗读这一句">' +
          ICON.sound + '</button>' +
      '</div>';
    });
    h += '</div></div>';
    return h;
  }

  function layerChip(key, label) {
    return '<button class="chip' + (st.layers[key] ? ' on' : '') + '" data-layer="' + key + '">' +
      label + '</button>';
  }

  /* ---------- 连读 ---------- */
  let playTimer = null;
  function stopPlay() {
    st.playing = false;
    clearTimeout(playTimer);
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ }
    $$('.rd-line.playing').forEach((n) => n.classList.remove('playing'));
  }

  function playAll() {
    const x = cur();
    if (!x) return;
    if (st.playing) { stopPlay(); render(); return; }
    st.playing = true;
    let i = 0;
    const step = () => {
      if (!st.playing || i >= x.lines.length) { stopPlay(); render(); return; }
      $$('.rd-line').forEach((n) => n.classList.remove('playing'));
      const node = $('.rd-line[data-i="' + i + '"]');
      if (node) {
        node.classList.add('playing');
        node.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      A.Speech.speak(x.lines[i].ja);
      i++;
      playTimer = setTimeout(step, 2600);   // 估算每句时长，够用即可
    };
    step();
  }

  /* ---------- 事件 ---------- */
  function bind() {
    const v = $('#view');

    v.addEventListener('click', (e) => {
      if (!document.querySelector('.rd')) return;

      const tabBtn = e.target.closest('#rd-tabs [data-tab]');
      if (tabBtn) {
        stopPlay();
        st.tab = tabBtn.dataset.tab;
        st.id = null;
        render();
        return;
      }

      const back = e.target.closest('[data-act="rd-back"]');
      if (back) { stopPlay(); st.id = null; render(); return; }

      const card = e.target.closest('[data-item]');
      if (card) { st.id = card.dataset.item; render(); return; }

      const chip = e.target.closest('[data-layer]');
      if (chip) {
        const k = chip.dataset.layer;
        st.layers[k] = !st.layers[k];
        render();
        return;
      }

      const say = e.target.closest('[data-act="rd-say"]');
      if (say) {
        const x = cur();
        if (!x) return;
        const l = x.lines[+say.dataset.i];
        if (l) A.Speech.speak(l.ja);
        return;
      }

      if (e.target.closest('[data-act="rd-play"]')) { playAll(); return; }

      if (e.target.closest('[data-act="rd-read"]')) {
        const x = cur();
        if (!x) return;
        const now = isRead(x.id);
        markRead(x.id, !now);
        toast(now ? '已取消已读标记' : '已标记为已读');
        render();
        return;
      }
    });
  }

  A.Reading = { show, bind, stopPlay, openItem(id){st.tab=R().articles.some(x=>x.id===id)?'articles':'dialogues';st.id=id;render();}, state: () => st };
})();
