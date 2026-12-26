/* ============================================================
 * えことば — 场景识词（仿 HelloTalk「图片识单词」）
 *   探索：点图上的东西，看它叫什么
 *   挑战：给出日语词，在图里把它找出来
 *   编辑：换成自己的照片，自己摆物品位置
 * ============================================================ */
(function () {
  'use strict';
  const A = APP;
  const { $, $$, esc, shuffle, clamp, ICON, toast } = A;

  /* 内置背景（纯 SVG，随窗口自适应） */
  const BG = {
    room: '<svg viewBox="0 0 160 100" preserveAspectRatio="none">' +
      '<rect width="160" height="100" fill="#efe6d9"/>' +
      '<rect y="68" width="160" height="32" fill="#d8c2a4"/>' +
      '<rect y="68" width="160" height="1.6" fill="#bfa685"/>' +
      '<ellipse cx="80" cy="85" rx="48" ry="9" fill="#ead9c2" opacity=".75"/>' +
      '</svg>',
    table: '<svg viewBox="0 0 160 100" preserveAspectRatio="none">' +
      '<rect width="160" height="100" fill="#f4efe8"/>' +
      '<rect y="82" width="160" height="18" fill="#e2d5c5"/>' +
      '<rect x="5" y="16" width="150" height="70" rx="8" fill="#cfa97e"/>' +
      '<rect x="9" y="20" width="142" height="62" rx="6" fill="#ecdcc4" opacity=".6"/>' +
      '</svg>',
    town: '<svg viewBox="0 0 160 100" preserveAspectRatio="none">' +
      '<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#cbe4f6"/><stop offset="1" stop-color="#eef6fb"/></linearGradient></defs>' +
      '<rect width="160" height="100" fill="url(#sk)"/>' +
      '<rect y="34" width="160" height="36" fill="#e3e9ee" opacity=".7"/>' +
      '<rect y="70" width="160" height="30" fill="#9ba2aa"/>' +
      '<rect y="70" width="160" height="2" fill="#7f868e"/>' +
      '<rect y="86" width="160" height="1.2" fill="#f7f7f7" opacity=".85"/>' +
      '</svg>',
    nature: '<svg viewBox="0 0 160 100" preserveAspectRatio="none">' +
      '<defs><linearGradient id="ns" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#cde8f8"/><stop offset="1" stop-color="#eef8f0"/></linearGradient></defs>' +
      '<rect width="160" height="100" fill="url(#ns)"/>' +
      '<ellipse cx="141" cy="18" rx="24" ry="24" fill="#fff2c2" opacity=".75"/>' +
      '<path d="M0 58 Q40 42 80 56 T160 52 L160 100 L0 100 Z" fill="#aad6a2"/>' +
      '<path d="M0 74 Q50 63 100 73 T160 69 L160 100 L0 100 Z" fill="#86c27f"/>' +
      '<rect x="116" y="50" width="44" height="15" rx="5" fill="#7fc4e8" opacity=".85"/>' +
      '</svg>'
  };

  let cur = null;

  /* ---------- 场景列表 ---------- */
  function list() {
    const v = $('#view');
    let html = '<div class="page">' +
      '<div class="page-head"><div><h1>场景识词</h1>' +
      '<p>点图里的东西学单词，或者反过来——给你一个词，在图里找出来。</p></div>' +
      '<button class="btn" data-act="new-scene">' + ICON.plus + '新建场景</button></div>';

    html += '<div class="scene-grid">';
    A.SCENES.forEach((s) => {
      const n = (s.items || []).filter((it) => A.wordById(it.w)).length;
      html += '<button class="scene-card" data-open="' + esc(s.id) + '">' +
        '<div class="scene-thumb">' + bgHtml(s, true) + '</div>' +
        '<div class="scene-meta"><b>' + esc(s.name) + '</b><span>' + esc(s.nameZh || '') +
        ' · ' + n + ' 个物品</span></div>' +
      '</button>';
    });
    html += '</div></div>';
    v.innerHTML = html;
    v.scrollTop = 0;
  }

  function bgHtml(scene, thumb) {
    const src = scene.bg || '';
    if (BG[src]) return '<div class="sc-bg' + (thumb ? ' thumb' : '') + '">' + BG[src] + '</div>';
    const url = A.imgUrl({ img: src });
    if (url) return '<img class="sc-bg-img" src="' + esc(url) + '" alt="" onerror="APP.imgFail(this)">';
    return '<div class="sc-bg"><svg viewBox="0 0 160 100" preserveAspectRatio="none">' +
      '<rect width="160" height="100" fill="#e9e6e0"/></svg></div>';
  }

  function itemStyle(it) {
    const s = it.s || 12;
    return 'left:' + (it.x - s / 2) + '%;top:' + (it.y - s * 0.8) + '%;width:' + s + '%;';
  }

  function sceneHtml(scene, opts) {
    const hotspot = !!scene.hotspot;
    let h = '<div class="sc-stage" id="sc-stage">' + bgHtml(scene);
    (scene.items || []).forEach((it, i) => {
      const w = A.wordById(it.w);
      if (!w) return;
      const url = A.imgUrl(w);
      h += '<button class="sc-item' + (hotspot || !url ? ' ring' : '') + '" data-i="' + i + '" data-w="' + esc(it.w) + '" ' +
        'style="' + itemStyle(it) + '" aria-label="' + esc(w.ja) + '">' +
        (hotspot || !url ? '<span class="sc-ring"></span>' : '<img src="' + esc(url) + '" alt="" draggable="false" onerror="APP.imgFail(this)">') +
        '</button>';
    });
    h += '</div>';
    return h;
  }

  /* ---------- 打开场景 ---------- */
  function open(id, mode) {
    const scene = A.SCENES.find((s) => s.id === id);
    if (!scene) { toast('找不到这个场景'); return; }
    cur = { scene: scene, mode: mode || 'explore', score: 0, bad: 0, q: 0, total: 0, queue: null, locked: false };
    render();
  }

  function render() {
    const sc = cur.scene;
    const items = (sc.items || []).filter((it) => A.wordById(it.w));
    if (cur.mode === 'explore' && !items.length) { toast('这个场景里还没有物品'); cur.mode = 'edit'; }

    let html = '<div class="stage sc-page' + (cur.mode === 'edit' ? ' editing' : '') + '">' +
      '<div class="stage-top">' +
        '<button class="ghost" data-act="quit">' + ICON.back + '<span>返回</span></button>' +
        '<div class="stage-title"><b>' + esc(sc.name) + '</b><span>' + esc(sc.nameZh || '') + '</span></div>' +
        '<div class="seg" id="sc-mode">' +
          '<button data-mode="explore" class="' + (cur.mode === 'explore' ? 'on' : '') + '">探索</button>' +
          '<button data-mode="challenge" class="' + (cur.mode === 'challenge' ? 'on' : '') + '">挑战</button>' +
          '<button data-mode="edit" class="' + (cur.mode === 'edit' ? 'on' : '') + '">编辑</button>' +
        '</div>' +
      '</div>';

    if (cur.mode === 'challenge') {
      html += '<div class="sc-prompt" id="sc-prompt"></div>';
    } else if (cur.mode === 'explore') {
      html += '<p class="stage-tip">点图上的东西，看它日语怎么说。' + items.length + ' 个物品。</p>';
    }

    html += sceneHtml(sc);

    if (cur.mode === 'explore') html += '<div class="sc-card" id="sc-card"><span class="sc-card-empty">点图上的物品试试</span></div>';
    if (cur.mode === 'challenge') html += '<div class="sc-card" id="sc-card"></div>';
    if (cur.mode === 'edit') html += editorHtml(sc);

    html += '</div>';
    const v = $('#view');
    v.innerHTML = html;
    v.scrollTop = 0;

    if (cur.mode === 'edit') { renderEdList(); renderEdSel(); }
    if (cur.mode === 'challenge') startChallenge();
  }

  /* ---------- 探索 ---------- */
  function showCard(w) {
    const box = $('#sc-card');
    if (!box) return;
    const url = A.imgUrl(w);
    box.classList.add('on');
    box.innerHTML =
      (url ? '<div class="sc-card-img"><img src="' + esc(url) + '" alt="" onerror="APP.imgFail(this)"></div>' : '') +
      '<div class="sc-card-body">' +
        '<div class="fb-main">' + A.wordHtml(w, { zh: true }) + '</div>' +
        (w.ex ? '<div class="fb-ex"><b>' + esc(w.ex[0]) + '</b><span>' + esc(w.ex[1] || '') + '</span><em>' + esc(w.ex[2] || '') + '</em></div>' : '') +
      '</div>' +
      '<button class="icon-btn" data-speak="' + esc(w.key) + '" title="朗读">' + ICON.sound + '</button>';
    A.Speech.speak(w.ja);
  }

  /* ---------- 挑战 ---------- */
  function startChallenge() {
    const items = (cur.scene.items || []).filter((it) => A.wordById(it.w));
    if (items.length < 3) { toast('至少需要 3 个物品才能挑战'); cur.mode = 'explore'; render(); return; }
    const words = items.map((it) => A.wordById(it.w));
    cur.queue = A.pickWords(words, Math.min(8, words.length));
    cur.total = cur.queue.length;
    cur.q = 0; cur.score = 0; cur.bad = 0;
    nextChallenge();
  }

  function nextChallenge() {
    cur.locked = false;
    const w = cur.queue[cur.q];
    const p = $('#sc-prompt');
    if (!p) return;
    p.innerHTML = '<span class="sc-q">找出</span>' +
      '<b class="sc-q-word">' + esc(w.ja) + '</b>' +
      (A.S.settings.kana && w.kana !== w.ja ? '<span class="sc-q-kana">' + esc(w.kana) + '</span>' : '') +
      '<button class="icon-btn sm" data-speak="' + esc(w.key) + '" title="朗读">' + ICON.sound + '</button>' +
      '<span class="sc-q-prog">' + (cur.q + 1) + '/' + cur.total + ' · 答对 ' + cur.score + '</span>';
    $$('.sc-item').forEach((b) => { b.classList.remove('right', 'wrong'); });
    if (A.S.settings.autoSpeak) A.Speech.speak(w.ja);
  }

  function challengePick(btn) {
    if (cur.locked) return;
    const w = cur.queue[cur.q];
    const picked = A.wordById(btn.dataset.w);
    const ok = picked && picked.key === w.key;
    A.record(w, ok);
    const box = $('#sc-card');
    if (ok) {
      cur.score++;
      btn.classList.add('right');
      cur.locked = true;
      if (box) {
        box.classList.add('on');
        box.innerHTML = '<div class="sc-card-body"><div class="fb-main">' + A.wordHtml(w, { zh: true }) + '</div></div>' +
          '<span class="sc-ok">' + ICON.check + '答对了</span>';
      }
      A.Speech.speak(w.ja);
      setTimeout(() => {
        cur.q++;
        if (cur.q >= cur.total) challengeDone(); else nextChallenge();
      }, 750);
    } else {
      cur.bad++;
      btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
      if (box) {
        box.classList.add('on');
        box.innerHTML = '<div class="sc-card-body"><span class="sc-hint">' +
          esc(btn.dataset.w ? (A.wordById(btn.dataset.w) || {}).ja || '' : '') +
          ' 是「' + esc((A.wordById(btn.dataset.w) || {}).zh || '') + '」，再找找</span></div>';
      }
    }
  }

  function challengeDone() {
    const p = $('#sc-prompt');
    if (p) {
      p.innerHTML = '<b class="sc-q-word">挑战完成</b>' +
        '<span class="sc-q-prog">答对 ' + cur.score + ' / ' + cur.total + ' · 点错 ' + cur.bad + ' 次</span>' +
        '<button class="btn sm" data-act="sc-again">' + ICON.refresh + '再来一次</button>';
    }
    $$('.sc-item').forEach((b) => b.classList.remove('right', 'wrong'));
    const box = $('#sc-card');
    if (box) { box.classList.remove('on'); box.innerHTML = ''; }
  }

  /* ---------- 编辑器 ---------- */
  function editorHtml(sc) {
    const cur0 = cur.edit || (cur.edit = { sel: -1, word: null });
    let h = '<div class="ed">' +
      '<div class="ed-bar">' +
        '<label class="field"><span>场景名</span>' +
          '<input id="ed-name" type="text" value="' + esc(sc.name) + '" placeholder="部屋">' +
        '</label>' +
        '<label class="field"><span>中文名</span>' +
          '<input id="ed-zh" type="text" value="' + esc(sc.nameZh || '') + '" placeholder="房间">' +
        '</label>' +
        '<label class="field"><span>背景</span><select id="ed-bg">' +
          '<option value="">— 选择 —</option>' +
          ['room', 'table', 'town', 'nature'].map((k) =>
            '<option value="' + k + '"' + (sc.bg === k ? ' selected' : '') + '>内置：' +
            ({ room: '房间', table: '餐桌', town: '街道', nature: '自然' }[k]) + '</option>').join('') +
          (sc.bg && !BG[sc.bg] ? '<option value="' + esc(sc.bg) + '" selected>自定义图片</option>' : '') +
        '</select></label>' +
        '<button class="btn sm" data-act="ed-upload">' + ICON.upload + '上传背景图</button>' +
        '<label class="check"><input id="ed-hotspot" type="checkbox"' + (sc.hotspot ? ' checked' : '') + '>' +
          '<span>只显示热点圈（适合用照片）</span></label>' +
      '</div>' +

      '<div class="ed-main">' +
        '<div class="ed-pick">' +
          '<div class="ed-search">' + ICON.search +
            '<input id="ed-q" type="text" placeholder="搜单词，点一下选中，然后在图上点位置">' +
          '</div>' +
          '<div class="ed-list" id="ed-list"></div>' +
        '</div>' +
        '<div class="ed-side">' +
          '<div class="ed-sel" id="ed-sel"></div>' +
          '<div class="ed-help">' +
            '<b>怎么摆</b>' +
            '<ol><li>左边搜单词，点一下选中</li><li>在图上点一下，就放到那儿</li><li>拖动物品可以挪位置</li><li>选中物品后用滑块调大小</li></ol>' +
          '</div>' +
          '<div class="ed-actions">' +
            '<button class="btn primary" data-act="ed-save">' + ICON.check + '保存到本机</button>' +
            '<button class="btn" data-act="ed-export">' + ICON.download + '导出 scenes.js</button>' +
            '<button class="btn danger" data-act="ed-delete">' + ICON.trash + '删除场景</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
    return h;
  }

  function renderEdList() {
    const box = $('#ed-list');
    if (!box || !cur) return;
    const q = ($('#ed-q') && $('#ed-q').value || '').trim().toLowerCase();
    const used = new Set((cur.scene.items || []).map((it) => it.w));
    let list = A.WORDS;
    if (q) list = list.filter((w) =>
      (w.ja + w.kana + w.romaji + w.zh + w.id).toLowerCase().indexOf(q) >= 0);
    list = list.slice(0, 200);
    let h = '';
    list.forEach((w) => {
      h += '<button class="ed-w' + (used.has(w.id) ? ' used' : '') + '" data-pick="' + esc(w.id) + '">' +
        '<span class="ja">' + esc(w.ja) + '</span><span class="kana">' + esc(w.kana) + '</span>' +
        '<span class="zh">' + esc(w.zh) + '</span></button>';
    });
    box.innerHTML = h || '<p class="ed-empty">没有匹配的单词</p>';
  }

  function renderEdSel() {
    const box = $('#ed-sel');
    if (!box || !cur) return;
    const e = cur.edit;
    const it = (cur.scene.items || [])[e.sel];
    if (!it) {
      box.innerHTML = '<span class="ed-none">没有选中物品</span>';
      return;
    }
    const w = A.wordById(it.w);
    box.innerHTML = '<div class="ed-sel-head"><b>' + esc(w ? w.ja : it.w) + '</b>' +
      '<span>' + esc(w ? w.zh : '') + '</span>' +
      '<button class="icon-btn sm" data-act="ed-del" title="移除">' + ICON.trash + '</button></div>' +
      '<label class="field"><span>大小 <i id="ed-s-val">' + it.s + '</i>%</span>' +
      '<input id="ed-s" type="range" min="5" max="40" step="1" value="' + it.s + '"></label>';
  }

  function markSel() {
    $$('.sc-item').forEach((b) => b.classList.toggle('sel', +b.dataset.i === (cur.edit ? cur.edit.sel : -1)));
  }

  function placeAt(pctX, pctY) {
    const e = cur.edit;
    if (!e.word) { toast('先在左边选一个单词'); return; }
    const items = cur.scene.items || (cur.scene.items = []);
    const exist = items.findIndex((it) => it.w === e.word);
    let idx;
    if (exist >= 0) { items[exist].x = Math.round(pctX * 10) / 10; items[exist].y = Math.round(pctY * 10) / 10; idx = exist; }
    else { items.push({ w: e.word, x: Math.round(pctX * 10) / 10, y: Math.round(pctY * 10) / 10, s: 13 }); idx = items.length - 1; }
    e.sel = idx;
    refreshStage();
    renderEdList();
    renderEdSel();
    markSel();
  }

  function refreshStage() {
    const old = $('#sc-stage');
    if (!old) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = sceneHtml(cur.scene);
    old.replaceWith(tmp.firstChild);
  }

  function edSave() {
    const sc = cur.scene;
    sc.name = ($('#ed-name') && $('#ed-name').value || '').trim() || sc.id;
    sc.nameZh = ($('#ed-zh') && $('#ed-zh').value || '').trim();
    sc.bg = ($('#ed-bg') && $('#ed-bg').value) || sc.bg;
    sc.hotspot = !!($('#ed-hotspot') && $('#ed-hotspot').checked);
    const arr = A.S.custom.scenes || (A.S.custom.scenes = []);
    const i = arr.findIndex((x) => x.id === sc.id);
    const clean = { id: sc.id, name: sc.name, kana: sc.kana || '', nameZh: sc.nameZh, bg: sc.bg, hotspot: !!sc.hotspot, items: sc.items || [] };
    if (i >= 0) arr[i] = clean; else arr.push(clean);
    A.saveNow();
    A.rebuild();
    cur.scene = A.SCENES.find((s) => s.id === clean.id) || cur.scene;
    toast('已保存到本机（导出 scenes.js 可以写进文件）');
  }

  function edExport() {
    edSave();
    const s = cur.scene;
    const body = 'window.JP_SCENES.push(' + JSON.stringify({
      id: s.id, name: s.name, kana: s.kana || '', nameZh: s.nameZh || '', bg: s.bg, hotspot: !!s.hotspot, items: s.items || []
    }, null, 2) + ');';
    A.downloadText('scene-' + s.id + '.js', body);
  }

  function newScene() {
    const id = 'local-' + Date.now().toString(36);
    const sc = { id: id, name: '新しい場面', kana: '', nameZh: '新场景', bg: 'room', hotspot: false, items: [] };
    const arr = A.S.custom.scenes || (A.S.custom.scenes = []);
    arr.push(sc);
    A.saveNow();
    A.rebuild();
    open(id, 'edit');
  }

  function edDelete() {
    const sc = cur.scene;
    const arr = A.S.custom.scenes || (A.S.custom.scenes = []);
    const i = arr.findIndex((x) => x.id === sc.id);
    if (i < 0) { toast('内置场景不能删除，可以在 data/scenes.js 里改'); return; }
    if (!window.confirm('删除场景「' + sc.name + '」？')) return;
    arr.splice(i, 1);
    A.saveNow();
    A.rebuild();
    A.go('scene');
  }

  /* ---------- 事件 ---------- */
  function bind() {
    const v = $('#view');
    let drag = null;

    v.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open]');
      if (openBtn) { open(openBtn.dataset.open, 'explore'); return; }
      if (e.target.closest('[data-act="new-scene"]')) { newScene(); return; }
      if (!cur || !cur.scene || !$('#sc-stage')) return;

      const modeBtn = e.target.closest('#sc-mode [data-mode]');
      if (modeBtn) { cur.mode = modeBtn.dataset.mode; cur.edit = null; render(); return; }

      const sp = e.target.closest('[data-speak]');
      if (sp) {
        const w = A.WORDS.find((x) => x.key === sp.dataset.speak);
        if (w) A.Speech.speak(w.ja);
        return;
      }

      if (e.target.closest('[data-act="quit"]')) { A.go('scene'); return; }
      if (e.target.closest('[data-act="sc-again"]')) { startChallenge(); return; }

      const pick = e.target.closest('[data-pick]');
      if (pick) {
        cur.edit.word = pick.dataset.pick;
        $$('.ed-w').forEach((b) => b.classList.toggle('on', b === pick));
        toast('已选中「' + (A.wordById(pick.dataset.pick) || {}).ja + '」，在图上点一下放置');
        return;
      }

      const item = e.target.closest('.sc-item');
      if (item) {
        if (cur.mode === 'explore') {
          const w = A.wordById(item.dataset.w);
          $$('.sc-item').forEach((b) => b.classList.toggle('sel', b === item));
          if (w) showCard(w);
          return;
        }
        if (cur.mode === 'challenge') { challengePick(item); return; }
        if (cur.mode === 'edit' && !drag) {
          cur.edit.sel = +item.dataset.i;
          markSel(); renderEdSel();
          return;
        }
      }

      const act = e.target.closest('[data-act]');
      if (act && cur.mode === 'edit') {
        const a = act.dataset.act;
        if (a === 'ed-save') edSave();
        else if (a === 'ed-export') edExport();
        else if (a === 'ed-delete') edDelete();
        else if (a === 'ed-del') {
          cur.scene.items.splice(cur.edit.sel, 1);
          cur.edit.sel = -1;
          refreshStage(); renderEdList(); renderEdSel(); markSel();
        } else if (a === 'ed-upload') {
          A.pickImageFile((dataUrl, name) => {
            const id = 'bg' + Date.now().toString(36);
            A.ImgStore.put(id, dataUrl, name).then(() => {
              cur.scene.bg = 'custom:' + id;
              const sel = $('#ed-bg');
              if (sel) {
                const o = document.createElement('option');
                o.value = 'custom:' + id; o.textContent = '自定义图片'; o.selected = true;
                sel.appendChild(o);
              }
              refreshStage();
              toast('背景已换成你的图片');
            });
          });
        }
        return;
      }

      // 编辑模式下：在空白处点一下 = 放置物品
      if (cur.mode === 'edit' && e.target.closest('#sc-stage') && !e.target.closest('.sc-item')) {
        const st = $('#sc-stage');
        const r = st.getBoundingClientRect();
        placeAt((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
      }
    });

    v.addEventListener('input', (e) => {
      if (!cur || cur.mode !== 'edit') return;
      if (e.target.id === 'ed-q') renderEdList();
      if (e.target.id === 'ed-s') {
        const it = (cur.scene.items || [])[cur.edit.sel];
        if (!it) return;
        it.s = +e.target.value;
        const lab = $('#ed-s-val');
        if (lab) lab.textContent = it.s;
        const node = $('.sc-item[data-i="' + cur.edit.sel + '"]');
        if (node) node.setAttribute('style', itemStyle(it));
      }
    });

    v.addEventListener('change', (e) => {
      if (!cur || cur.mode !== 'edit') return;
      if (e.target.id === 'ed-bg') { cur.scene.bg = e.target.value; refreshStage(); }
      if (e.target.id === 'ed-hotspot') { cur.scene.hotspot = e.target.checked; refreshStage(); }
    });

    /* 拖拽移动物品 */
    v.addEventListener('pointerdown', (e) => {
      if (!cur || cur.mode !== 'edit') return;
      const item = e.target.closest('.sc-item');
      if (!item) return;
      const st = $('#sc-stage');
      if (!st) return;
      drag = { i: +item.dataset.i, moved: false, st: st };
      item.setPointerCapture(e.pointerId);
    });
    v.addEventListener('pointermove', (e) => {
      if (!drag || !cur) return;
      const it = (cur.scene.items || [])[drag.i];
      if (!it) return;
      const r = drag.st.getBoundingClientRect();
      const x = clamp((e.clientX - r.left) / r.width * 100, 0, 100);
      const y = clamp((e.clientY - r.top) / r.height * 100, 0, 100);
      if (Math.abs(x - it.x) > 0.4 || Math.abs(y - it.y) > 0.4) drag.moved = true;
      it.x = Math.round(x * 10) / 10;
      it.y = Math.round(y * 10) / 10;
      const node = $('.sc-item[data-i="' + drag.i + '"]');
      if (node) node.setAttribute('style', itemStyle(it));
    });
    v.addEventListener('pointerup', () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (moved && cur && cur.edit) { cur.edit.sel = -1; markSel(); renderEdSel(); }
    });
  }

  A.Scene = {
    list, open,
    renderEdList, renderEdSel,
    bind
  };
  A.bindSceneOnce = function () {
    bind();
  };
})();
