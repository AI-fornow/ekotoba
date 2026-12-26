/* ============================================================
 * えことば — 词库管理：改词、换图、导入导出
 * ============================================================ */
(function () {
  'use strict';
  const A = APP;
  const { $, $$, esc, ICON, toast } = A;

  let selDeck = null;
  let query = '';

  /* ---------- 文件 / 图片工具 ---------- */
  A.downloadText = function (name, text) {
    if(window.IslandApp){window.IslandApp.save(name,text);return;}
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  };

  A.readImage = function (file, cb) {
    const r = new FileReader();
    r.onload = () => {
      if (file.type === 'image/svg+xml') { cb(r.result, file.name); return; }
      const img = new Image();
      img.onload = () => {
        const MAX = 720;
        let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (w > MAX || h > MAX) { const k = MAX / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(c.toDataURL('image/png'), file.name);
      };
      img.onerror = () => toast('这张图读不出来');
      img.src = r.result;
    };
    r.readAsDataURL(file);
  };

  A.pickImageFile = function (cb) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (f) A.readImage(f, cb);
    };
    inp.click();
  };

  A.pickTextFile = function (accept, cb) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept;
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => cb(String(r.result), f);
      r.readAsText(f);
    };
    inp.click();
  };

  /* ---------- 弹窗 ---------- */
  function openModal(html) {
    const r = $('#modal-root');
    r.innerHTML = '<div class="modal-back"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    r.classList.add('on');
    const f = r.querySelector('input,select,button');
    if (f) f.focus();
  }
  A.openModal = openModal;
  function closeModal() {
    const r = $('#modal-root');
    r.innerHTML = '';
    r.classList.remove('on');
  }
  A.closeModal = closeModal;

  /* ---------- 读写自定义层 ---------- */
  function baseWord(deckId, id) {
    const d = (window.JP_DECKS || []).find((x) => x.id === deckId);
    return d ? d.words.find((w) => w.id === id) : null;
  }

  function diffWord(base, w) {
    if (!base) return w;
    const out = { id: w.id };
    ['ja', 'kana', 'romaji', 'zh', 'img'].forEach((k) => {
      if ((w[k] || '') !== (base[k] || '')) out[k] = w[k];
    });
    if (JSON.stringify(w.ex || null) !== JSON.stringify(base.ex || null)) out.ex = w.ex;
    return out;
  }

  function saveWord(deckId, w, origId) {
    const c = A.S.custom;
    const deck = A.DECKS.find((d) => d.id === deckId);
    if (deck && deck.isCustom) {
      const cd = (c.decks || []).find((d) => d.id === deckId);
      if (cd) {
        const i = cd.words.findIndex((x) => x.id === (origId || w.id));
        if (i >= 0) cd.words[i] = w; else cd.words.push(w);
      }
    } else {
      const ov = c.overrides[deckId] || (c.overrides[deckId] = []);
      const i = ov.findIndex((x) => x.id === (origId || w.id));
      const patch = diffWord(baseWord(deckId, origId || w.id), w);
      if (i >= 0) ov[i] = Object.assign({}, ov[i], patch); else ov.push(patch);
      // 改过 id 的话，把旧 id 隐藏掉
      if (origId && origId !== w.id) hideWord(deckId, origId, true);
    }
    A.saveNow();
    A.rebuild();
  }

  function hideWord(deckId, id, quiet) {
    const c = A.S.custom;
    const deck = A.DECKS.find((d) => d.id === deckId);
    if (deck && deck.isCustom) {
      const cd = (c.decks || []).find((d) => d.id === deckId);
      if (cd) cd.words = cd.words.filter((w) => w.id !== id);
    } else {
      const rm = c.removed[deckId] || (c.removed[deckId] = []);
      if (rm.indexOf(id) < 0) rm.push(id);
      const ov = c.overrides[deckId];
      if (ov) c.overrides[deckId] = ov.filter((x) => x.id !== id);
    }
    if (!quiet) { A.saveNow(); A.rebuild(); }
  }

  /* ---------- 视图 ---------- */
  function render() {
    if (!selDeck || !A.DECKS.some((d) => d.id === selDeck)) selDeck = A.DECKS.length ? A.DECKS[0].id : null;
    const v = $('#view');

    let html = '<div class="page">' +
      '<div class="page-head"><div><h1>词库管理</h1>' +
      '<p>改词、换图、加自己的词包。改完点「导出 custom.js」就能写回文件。</p></div>' +
      '<div class="head-actions">' +
        '<button class="btn sm" data-act="new-deck">' + ICON.plus + '新建词包</button>' +
        '<button class="btn sm" data-act="import">' + ICON.upload + '导入</button>' +
        '<button class="btn sm" data-act="export">' + ICON.download + '导出 custom.js</button>' +
      '</div></div>';

    html += '<div class="mg">';
    html += '<aside class="mg-side">';
    A.DECKS.forEach((d) => {
      const noimg = d.words.filter((w) => !A.hasImg(w)).length;
      html += '<button class="mg-deck' + (d.id === selDeck ? ' on' : '') + '" data-deck="' + esc(d.id) + '">' +
        '<span class="mg-deck-name">' + esc(d.nameZh || d.name) + (d.isCustom ? '<i>自定义</i>' : '') + '</span>' +
        '<span class="mg-deck-n">' + d.words.length + ' 词' + (noimg ? ' · <b class="warn">' + noimg + ' 缺图</b>' : '') + '</span>' +
      '</button>';
    });
    html += '</aside>';

    const deck = A.DECKS.find((d) => d.id === selDeck);
    html += '<section class="mg-main">';
    if (!deck) {
      html += '<p class="empty">还没有词包。点右上角「新建词包」。</p>';
    } else {
      html += '<div class="mg-top">' +
        '<div class="mg-title"><b>' + esc(deck.name) + '</b><span>' + esc(deck.kana || '') + ' · ' +
          esc(deck.nameZh || '') + ' · id <code>' + esc(deck.id) + '</code></span></div>' +
        '<div class="mg-tools">' +
          '<div class="search">' + ICON.search +
            '<input id="mg-q" type="text" placeholder="搜日语 / 假名 / 中文" value="' + esc(query) + '">' +
          '</div>' +
          '<button class="btn primary sm" data-act="add-word">' + ICON.plus + '加单词</button>' +
        '</div>' +
      '</div>';

      const q = query.trim().toLowerCase();
      const list = q
        ? deck.words.filter((w) => (w.ja + w.kana + w.romaji + w.zh + w.id).toLowerCase().indexOf(q) >= 0)
        : deck.words;

      if (!list.length) {
        html += '<p class="empty">没有匹配的单词。</p>';
      } else {
        html += '<div class="mg-table"><div class="mg-row head">' +
          '<span>图</span><span>日语</span><span>假名</span><span>罗马音</span><span>中文</span><span>熟练</span><span></span>' +
        '</div>';
        list.forEach((w) => {
          const url = A.imgUrl(w);
          const lv = A.level(w);
          html += '<div class="mg-row" data-w="' + esc(w.key) + '">' +
            '<span class="mg-img">' + (url
              ? '<img src="' + esc(url) + '" alt="" loading="lazy" onerror="APP.imgFail(this)">'
              : '<span class="mg-noimg">缺图</span>') + '</span>' +
            '<span class="ja">' + esc(w.ja) + '</span>' +
            '<span class="kana">' + esc(w.kana || '') + '</span>' +
            '<span class="romaji">' + esc(w.romaji || '') + '</span>' +
            '<span class="zh">' + esc(w.zh || '') + '</span>' +
            '<span class="lv"><i class="lv-dots">' +
              [0, 1, 2, 3, 4].map((i) => '<b class="' + (i < lv ? 'on' : '') + '"></b>').join('') +
            '</i></span>' +
            '<span class="mg-ops">' +
              '<button class="icon-btn sm" data-edit="' + esc(w.key) + '" title="编辑">' + ICON.pencil + '</button>' +
              '<button class="icon-btn sm" data-del="' + esc(w.key) + '" title="删除">' + ICON.trash + '</button>' +
            '</span>' +
          '</div>';
        });
        html += '</div>';
      }
    }
    html += '</section></div></div>';

    v.innerHTML = html;
  }

  /* ---------- 单词编辑弹窗 ---------- */
  function wordModal(deckId, word) {
    const deck = A.DECKS.find((d) => d.id === deckId);
    if (!deck) return;
    const isNew = !word;
    const w = word || { id: '', ja: '', kana: '', romaji: '', zh: '', img: '', ex: null };
    const ex = w.ex || ['', '', ''];

    openModal(
      '<div class="modal-head"><b>' + (isNew ? '加单词' : '编辑单词') + '</b>' +
      '<button class="icon-btn sm" data-close="1">' + ICON.close + '</button></div>' +
      '<div class="form">' +
        '<div class="form-row">' +
          '<label class="field"><span>id（唯一，英文小写）</span>' +
            '<input id="f-id" type="text" value="' + esc(w.id) + '"' + (isNew ? '' : ' readonly') + ' placeholder="neko"></label>' +
          '<label class="field"><span>日语</span>' +
            '<input id="f-ja" type="text" value="' + esc(w.ja) + '" placeholder="猫"></label>' +
        '</div>' +
        '<div class="form-row">' +
          '<label class="field"><span>假名读音</span>' +
            '<input id="f-kana" type="text" value="' + esc(w.kana || '') + '" placeholder="ねこ"></label>' +
          '<label class="field"><span>罗马音</span>' +
            '<input id="f-romaji" type="text" value="' + esc(w.romaji || '') + '" placeholder="neko"></label>' +
          '<label class="field"><span>中文</span>' +
            '<input id="f-zh" type="text" value="' + esc(w.zh || '') + '" placeholder="猫"></label>' +
        '</div>' +
        '<div class="form-row">' +
          '<label class="field"><span>例句（日语）</span>' +
            '<input id="f-ex0" type="text" value="' + esc(ex[0] || '') + '" placeholder="猫が好きです。"></label>' +
        '</div>' +
        '<div class="form-row">' +
          '<label class="field"><span>例句（假名）</span>' +
            '<input id="f-ex1" type="text" value="' + esc(ex[1] || '') + '" placeholder="ねこがすきです。"></label>' +
          '<label class="field"><span>例句（中文）</span>' +
            '<input id="f-ex2" type="text" value="' + esc(ex[2] || '') + '" placeholder="我喜欢猫。"></label>' +
        '</div>' +
        '<div class="img-edit">' +
          '<div class="img-prev" id="f-prev"></div>' +
          '<div class="img-ops">' +
            '<label class="field"><span>图片路径</span>' +
              '<input id="f-img" type="text" value="' + esc(w.img || '') + '" placeholder="assets/img/1F431.svg 或 https://..."></label>' +
            '<div class="row">' +
              '<button class="btn sm" data-act="f-upload">' + ICON.upload + '上传图片</button>' +
              '<button class="btn sm" data-act="f-clear">' + ICON.x + '清空</button>' +
            '</div>' +
            '<p class="hint">内置插画：<code>assets/img/&lt;编码&gt;.svg</code>（共 230 张，列表见 assets/img/）。' +
            '自己的图可以放进 <code>assets/custom/</code> 后写路径，或者直接点「上传图片」。</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn primary" data-act="f-save" data-deck="' + esc(deckId) + '" data-orig="' + esc(w.id) + '">保存</button>' +
      '</div>'
    );
    paintPrev();
  }

  function paintPrev() {
    const box = $('#f-prev');
    const inp = $('#f-img');
    if (!box || !inp) return;
    const src = inp.value.trim();
    const url = src ? A.imgUrl({ img: src }) : null;
    box.innerHTML = url
      ? '<img src="' + esc(url) + '" alt="" onerror="APP.imgFail(this)">'
      : '<span>没有图片</span>';
  }

  function saveFromModal(btn) {
    const deckId = btn.dataset.deck;
    const orig = btn.dataset.orig;
    const val = (id) => { const n = $('#' + id); return n ? n.value.trim() : ''; };
    const id = val('f-id');
    const ja = val('f-ja');
    if (!id) { toast('id 不能为空'); return; }
    if (!ja) { toast('日语不能为空'); return; }
    const deck = A.DECKS.find((d) => d.id === deckId);
    if (orig !== id && deck && deck.words.some((w) => w.id === id)) { toast('这个 id 已经被用过了'); return; }

    const ex = [val('f-ex0'), val('f-ex1'), val('f-ex2')];
    const w = {
      id: id, ja: ja, kana: val('f-kana'), romaji: val('f-romaji'),
      zh: val('f-zh'), img: val('f-img'),
      ex: ex[0] ? ex : null
    };
    saveWord(deckId, w, orig || null);
    closeModal();
    render();
    toast('已保存');
  }

  function deckModal() {
    openModal(
      '<div class="modal-head"><b>新建词包</b>' +
      '<button class="icon-btn sm" data-close="1">' + ICON.close + '</button></div>' +
      '<div class="form">' +
        '<div class="form-row">' +
          '<label class="field"><span>id（唯一，英文小写）</span><input id="d-id" type="text" placeholder="my-travel"></label>' +
          '<label class="field"><span>日语名</span><input id="d-name" type="text" placeholder="旅行"></label>' +
        '</div>' +
        '<div class="form-row">' +
          '<label class="field"><span>假名</span><input id="d-kana" type="text" placeholder="りょこう"></label>' +
          '<label class="field"><span>中文名</span><input id="d-zh" type="text" placeholder="旅行"></label>' +
          '<label class="field"><span>封面图</span><input id="d-icon" type="text" value="assets/img/1F4D5.svg"></label>' +
        '</div>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn primary" data-act="d-save">创建</button>' +
      '</div>'
    );
  }

  function exportCustom() {
    const c = A.S.custom;
    const txt = '/* 由「えことば」词库管理导出 —— 覆盖 data/custom.js 即可生效 */\n' +
      'window.JP_CUSTOM = ' + JSON.stringify({
        decks: c.decks || [], overrides: c.overrides || {},
        scenes: c.scenes || [], removed: c.removed || {}
      }, null, 2) + ';\n';
    A.downloadText('custom.js', txt);
  }

  function importCustom(text, file) {
    let data;
    try {
      if (/\.json$/i.test(file.name)) data = JSON.parse(text);
      else { const shim = {}; new Function('window', text)(shim); data = shim.JP_CUSTOM || shim; }
    } catch (e) {
      toast('文件解析失败：' + e.message);
      return;
    }
    A.S.custom = Object.assign({ decks: [], overrides: {}, scenes: [], removed: {} }, data);
    A.saveNow();
    A.rebuild();
    selDeck = null;
    render();
    toast('已导入');
  }

  /* ---------- 事件 ---------- */
  function bind() {
    const v = $('#view');
    v.addEventListener('click', (e) => {
      const deckBtn = e.target.closest('[data-deck]');
      if (deckBtn && deckBtn.classList.contains('mg-deck')) { selDeck = deckBtn.dataset.deck; query = ''; render(); return; }

      const ed = e.target.closest('[data-edit]');
      if (ed) {
        const w = A.WORDS.find((x) => x.key === ed.dataset.edit);
        if (w) wordModal(w.deck, w);
        return;
      }
      const del = e.target.closest('[data-del]');
      if (del) {
        const w = A.WORDS.find((x) => x.key === del.dataset.del);
        if (!w) return;
        if (!window.confirm('删除「' + w.ja + '」？')) return;
        hideWord(w.deck, w.id);
        render();
        toast('已删除（导出 custom.js 可永久写回文件）');
        return;
      }

      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      if (a === 'add-word') wordModal(selDeck, null);
      else if (a === 'new-deck') deckModal();
      else if (a === 'export') exportCustom();
      else if (a === 'import') A.pickTextFile('.js,.json', importCustom);
    });

    v.addEventListener('input', (e) => {
      if (e.target.id === 'mg-q') {
        const pos = e.target.selectionStart;
        query = e.target.value;
        render();
        const n = $('#mg-q');
        if (n) { n.focus(); n.setSelectionRange(pos, pos); }
      }
    });

    /* 弹窗里的事件挂在 #modal-root */
    const root = $('#modal-root');
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]') || e.target.classList.contains('modal-back')) { closeModal(); return; }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      if (a === 'f-save') saveFromModal(act);
      else if (a === 'f-upload') {
        A.pickImageFile((dataUrl, name) => {
          const id = 'img' + Date.now().toString(36);
          A.ImgStore.put(id, dataUrl, name).then(() => {
            const inp = $('#f-img');
            if (inp) inp.value = 'custom:' + id;
            paintPrev();
          });
        });
      } else if (a === 'f-clear') {
        const inp = $('#f-img');
        if (inp) inp.value = '';
        paintPrev();
      } else if (a === 'd-save') {
        const val = (id) => { const n = $('#' + id); return n ? n.value.trim() : ''; };
        const id = val('d-id');
        if (!id) { toast('id 不能为空'); return; }
        if (A.DECKS.some((d) => d.id === id)) { toast('这个 id 已经存在'); return; }
        const c = A.S.custom;
        c.decks = c.decks || [];
        c.decks.push({
          id: id, name: val('d-name') || id, kana: val('d-kana'), nameZh: val('d-zh'),
          icon: val('d-icon') || 'assets/img/1F4D5.svg', words: []
        });
        A.saveNow();
        A.rebuild();
        selDeck = id;
        closeModal();
        render();
        toast('词包已创建，现在可以加单词了');
      }
    });

    root.addEventListener('input', (e) => {
      if (e.target.id === 'f-img') paintPrev();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('#modal-root').classList.contains('on')) closeModal();
    });
  }

  A.Manage = { render, bind, openModal, closeModal };
})();
