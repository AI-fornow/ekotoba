/* ============================================================
 * えことば — 核心：状态、存储、词库合并、间隔重复、朗读
 * ============================================================ */
(function () {
  'use strict';

  const APP = (window.APP = {});
  const LS_KEY = 'ekotoba:v1';

  /* ---------- 小工具 ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  const pad2 = (n) => String(n).padStart(2, '0');
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + pad2(s % 60);
  }

  /* ---------- 图标（内联 SVG，避免依赖外部字体） ---------- */
  const P = (d, extra) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + (extra || '') + '</svg>';
  const ICON = {
    gear: P('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
    sound: P('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    mute: P('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
    check: P('<path d="M4.5 12.5l5 5 10-11"/>'),
    x: P('<path d="M6 6l12 12M18 6L6 18"/>'),
    plus: P('<path d="M12 5v14M5 12h14"/>'),
    trash: P('<path d="M4 7h16M10 7V4.5h4V7M6.5 7l1 12.5h9l1-12.5"/>'),
    pencil: P('<path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5 4 20z"/>'),
    download: P('<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4.5 19.5h15"/>'),
    upload: P('<path d="M12 15.5V4.5M7.5 8.5L12 4l4.5 4.5M4.5 19.5h15"/>'),
    image: P('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l4.5-4.5 4 4 3-3 4.5 4.5"/>'),
    search: P('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    back: P('<path d="M15 5l-7 7 7 7"/>'),
    next: P('<path d="M9 5l7 7-7 7"/>'),
    play: P('<path d="M8 5.5v13l11-6.5-11-6.5z"/>'),
    refresh: P('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.5V9h-4.5"/>'),
    book: P('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20"/>'),
    target: P('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>'),
    spark: P('<path d="M12 3.5l2.3 5.6 5.7.5-4.3 3.8 1.4 5.6L12 16.2 7 19l1.4-5.6L4 9.6l5.7-.5L12 3.5z"/>'),
    cards: P('<rect x="3" y="6.5" width="13" height="14.5" rx="2.5"/><path d="M7 3.5h9A2.5 2.5 0 0 1 18.5 6v11"/>'),
    grid: P('<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>'),
    hint: P('<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>'),
    close: P('<path d="M6 6l12 12M18 6L6 18"/>')
  };

  /* ---------- 状态 ---------- */
  const DEFAULTS = {
    settings: {
      kana: true,        // 显示假名
      romaji: false,     // 显示罗马音
      zh: true,          // 显示中文释义
      sound: true,       // 朗读
      autoSpeak: true,   // 答对自动朗读
      pairCount: 6,      // 配对模式每轮几对
      hard: false,       // 干扰项来自同词包
      installDismissed: false  // 「装到手机上」提示是否已关掉
    },
    progress: {},        // key -> {n, ok, bad, lvl, due, last}
    stats: { total: 0, correct: 0, days: {} },
    read: {},            // 阅读模块的已读标记：'r::' + id -> 时间戳
    custom: { decks: [], overrides: {}, scenes: [], removed: {} }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function mergeDeep(base, over) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    if (!over || typeof over !== 'object') return out;
    for (const k of Object.keys(over)) {
      if (['__proto__','prototype','constructor'].includes(k)) continue;
      const b = out[k], v = over[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && b && typeof b === 'object' && !Array.isArray(b)) {
        out[k] = mergeDeep(b, v);
      } else {
        out[k] = v;
      }
    }
    return out;
  }

  let storageOK = true;
  let S = clone(DEFAULTS);
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) S = mergeDeep(clone(DEFAULTS), JSON.parse(raw));
  } catch (e) {
    storageOK = false;
  }

  let saveTimer = null;
  function saveSoon() {
    if (!storageOK) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { storageOK = false; }
    }, 120);
  }
  function saveNow() {
    if (!storageOK) return;
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { storageOK = false; }
  }

  /* ---------- 自定义图片（IndexedDB，存 dataURL） ---------- */
  const ImgStore = (function () {
    const DB = 'ekotoba-images';
    const STORE = 'img';
    let dbp = null;
    const mem = new Map(); // IndexedDB 不可用时的兜底

    function open() {
      if (dbp) return dbp;
      dbp = new Promise((resolve) => {
        if (!window.indexedDB) return resolve(null);
        let req;
        try { req = indexedDB.open(DB, 1); } catch (e) { return resolve(null); }
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      });
      return dbp;
    }

    function tx(mode, fn) {
      return open().then((db) => {
        if (!db) return null;
        return new Promise((resolve) => {
          let t;
          try { t = db.transaction(STORE, mode); } catch (e) { return resolve(null); }
          const req = fn(t.objectStore(STORE));
          t.oncomplete = () => resolve(req ? req.result : null);
          t.onerror = () => resolve(null);
          t.onabort = () => resolve(null);
        });
      });
    }

    return {
      async all() {
        const rows = await tx('readonly', (s) => s.getAll());
        const list = rows || [];
        mem.clear();
        list.forEach((r) => mem.set(r.id, r));
        return list;
      },
      async put(id, dataUrl, name) {
        const rec = { id, dataUrl, name: name || '', ts: Date.now() };
        mem.set(id, rec);
        await tx('readwrite', (s) => s.put(rec));
        return rec;
      },
      async del(id) {
        mem.delete(id);
        await tx('readwrite', (s) => s.delete(id));
      },
      get(id) { const r = mem.get(id); return r ? r.dataUrl : null; },
      count() { return mem.size; }
    };
  })();

  /* ---------- 词库合并 ---------- */
  function normWord(w, deckId) {
    return Object.assign({}, w, {
      key: deckId + '::' + w.id,
      deck: deckId,
      ex: Array.isArray(w.ex) ? w.ex : null
    });
  }

  let DECKS = [];
  let WORDS = [];
  let WORD_BY_ID = new Map();
  let SCENES = [];

  function rebuild() {
    const base = window.JP_DECKS || [];
    const fileCustom = window.JP_CUSTOM || { decks: [], overrides: {}, scenes: [] };
    const lsCustom = S.custom || { decks: [], overrides: {}, scenes: [] };

    const byId = new Map();
    base.forEach((d) => {
      byId.set(d.id, Object.assign({}, d, { isCustom: false, words: d.words.map((w) => normWord(w, d.id)) }));
    });

    // 被隐藏的单词
    const removed = new Set();
    [fileCustom.removed || {}, lsCustom.removed || {}].forEach((rm) => {
      Object.keys(rm).forEach((deckId) => (rm[deckId] || []).forEach((id) => removed.add(deckId + '::' + id)));
    });
    byId.forEach((d) => { d.words = d.words.filter((w) => !removed.has(w.key)); });

    // 覆盖层：文件里的 + 本地存储里的，本地优先
    const overrides = [fileCustom.overrides || {}, lsCustom.overrides || {}];
    overrides.forEach((ov) => {
      Object.keys(ov).forEach((deckId) => {
        const d = byId.get(deckId);
        if (!d) return;
        (ov[deckId] || []).forEach((o) => {
          const i = d.words.findIndex((w) => w.id === o.id);
          if (i >= 0) d.words[i] = normWord(Object.assign({}, d.words[i], o), deckId);
          else d.words.push(normWord(o, deckId));
        });
      });
    });

    // 自定义词包：同 id 整包替换
    [fileCustom.decks || [], lsCustom.decks || []].forEach((list) => {
      list.forEach((d) => {
        if (!d || !d.id || !Array.isArray(d.words)) return;
        byId.set(d.id, Object.assign({}, d, { isCustom: true, words: d.words.map((w) => normWord(w, d.id)) }));
      });
    });

    DECKS = Array.from(byId.values());
    WORDS = [];
    WORD_BY_ID = new Map();
    DECKS.forEach((d) => {
      d.words.forEach((w) => {
        WORDS.push(w);
        if (!WORD_BY_ID.has(w.id)) WORD_BY_ID.set(w.id, w);
      });
    });
    const baseScenes = window.JP_SCENES || [];
    const scById = new Map();
    baseScenes.forEach((s) => scById.set(s.id, s));
    (fileCustom.scenes || []).forEach((s) => scById.set(s.id, s));
    (lsCustom.scenes || []).forEach((s) => scById.set(s.id, s));
    SCENES = Array.from(scById.values());
  }

  /* ---------- 图片解析 ---------- */
  function imgUrl(w) {
    const src = (w && w.img) || '';
    if (!src) return null;
    if (src.indexOf('custom:') === 0) return ImgStore.get(src.slice(7));
    return src;
  }
  function hasImg(w) { return !!imgUrl(w); }

  /* ---------- 间隔重复 ---------- */
  // lvl 0..5；到 3 视为「已掌握」
  const INTERVALS = [0, 5 * 60e3, 6 * 3600e3, 24 * 3600e3, 3 * 24 * 3600e3, 7 * 24 * 3600e3];
  const MASTER_LVL = 3;

  function prog(w) {
    return S.progress[w.key] || null;
  }
  function level(w) {
    const p = prog(w);
    return p ? p.lvl : 0;
  }
  function isMastered(w) { return level(w) >= MASTER_LVL; }

  function record(w, correct) {
    const p = S.progress[w.key] || (S.progress[w.key] = { n: 0, ok: 0, bad: 0, lvl: 0, due: 0, last: 0 });
    p.n++;
    p.last = Date.now();
    if (correct) { p.ok++; p.lvl = clamp(p.lvl + 1, 0, 5); }
    else { p.bad++; p.lvl = clamp(p.lvl - 1, 0, 5); }
    p.due = Date.now() + INTERVALS[p.lvl];

    S.stats.total++;
    if (correct) S.stats.correct++;
    const dk = todayKey();
    const d = S.stats.days[dk] || (S.stats.days[dk] = { n: 0, ok: 0 });
    d.n++;
    if (correct) d.ok++;
    APP.Trip?.answer(w.key, !!correct);
    saveSoon();
  }

  function pickWords(pool, n) {
    const now = Date.now();
    const scored = pool.map((w) => {
      const p = prog(w);
      let s;
      if (!p || p.n === 0) s = Math.random();                 // 没见过的优先
      else if (p.due <= now) s = 1 + Math.random();           // 到期复习
      else s = 2 + Math.random() + p.lvl * 0.02;              // 没到期，排后面
      return { w: w, s: s };
    });
    scored.sort((a, b) => a.s - b.s);
    return scored.slice(0, n).map((x) => x.w);
  }

  function distractors(target, n, pool) {
    const same = pool.filter((w) => w.deck === target.deck && w.key !== target.key);
    const other = pool.filter((w) => w.deck !== target.deck && w.key !== target.key);
    let list;
    if (S.settings.hard) list = shuffle(same).concat(shuffle(other));
    else list = shuffle(other).concat(shuffle(same));
    const out = [];
    const seen = new Set([target.key]);
    for (const w of list) {
      if (out.length >= n) break;
      if (seen.has(w.key)) continue;
      seen.add(w.key);
      out.push(w);
    }
    return out;
  }

  /* ---------- 统计 ---------- */
  function streak() {
    let n = 0;
    const d = new Date();
    for (let i = 0; i < 400; i++) {
      const k = todayKey(d);
      if (S.stats.days[k] && S.stats.days[k].n > 0) n++;
      else if (i > 0) break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function todayStats() {
    const d = S.stats.days[todayKey()];
    return d ? { n: d.n, ok: d.ok } : { n: 0, ok: 0 };
  }

  /* ---------- 朗读 ----------
   * 手机上用的是系统自带 TTS 引擎（iOS 叫「朗读内容」，安卓是文字转语音引擎），
   * 不是桌面那种「语音包」。移动端有两个坑：
   *   1) getVoices() 首次常常返回空数组，voiceschanged 事件在部分浏览器上不触发；
   *      所以不能只在启动时扫一次，每次朗读前都要重新挑。
   *   2) iOS 要求 speak() 必须由用户手势触发，且同一时刻只能有一个 utterance。
   */
  const Speech = {
    ok: typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined',
    voice: null,
    voices: [],          // 全部语音
    jaVoices: [],        // 日语语音
    picked: false,       // 是否成功选到日语语音

    /* 扫一遍可用语音并挑出日语的。随时可以重试。 */
    scan() {
      if (!this.ok) return;
      let vs = [];
      try { vs = speechSynthesis.getVoices() || []; } catch (e) { return; }
      this.voices = vs;
      const ja = vs.filter((v) => /^ja([-_]|$)/i.test(v.lang));
      this.jaVoices = ja;
      /* 优先挑质量好的；iOS 的日语音色叫 Kyoko / Otoya，安卓多为「日本語」或 Google */
      this.voice =
        ja.find((v) => /Natural|Online|Google|Premium|Enhanced|Kyoko|Otoya|Haruka|Ayumi|Ichiro|Nanami/i.test(v.name)) ||
        ja.find((v) => v.localService) ||
        ja[0] || null;
      this.picked = !!this.voice;
    },

    init() {
      if(window.IslandApp){this.ok=true;this.scan=()=>{this.picked=IslandApp.ready();this.voice=this.picked?{name:'系统日语语音'}:null;this.voices=[{}];};this.scan();this.speak=(text,rate)=>{if(!S.settings.sound)return false;IslandApp.say(String(text));return true;};return;}
      if (!this.ok) return;
      this.scan();
      if (speechSynthesis.addEventListener) {
        speechSynthesis.addEventListener('voiceschanged', () => this.scan());
      } else {
        speechSynthesis.onvoiceschanged = () => this.scan();
      }
      /* 手机上语音列表可能晚几秒才就绪，补几次 */
      [300, 1000, 2500].forEach((ms) => setTimeout(() => this.scan(), ms));
    },

    /* 朗读。返回是否真的发出了朗读请求。 */
    speak(text, rate) {
      if (!this.ok || !S.settings.sound || !text) return false;
      try {
        /* 每次都重新挑：手机上语音可能刚加载完 */
        if (!this.picked) this.scan();

        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ja-JP';
        if (this.voice) u.voice = this.voice;
        u.rate = rate || 0.9;
        speechSynthesis.speak(u);
        return true;
      } catch (e) { return false; }
    },

    /* 给设置界面用的状态说明 */
    status() {
      if (!this.ok) return { level: 'bad', text: '这个浏览器不支持朗读' };
      if (!this.voices.length) {
        return { level: 'bad', text: '没读到任何语音', hint: 'voices' };
      }
      if (!this.picked) {
        return {
          level: 'bad',
          text: '有 ' + this.voices.length + ' 个语音，但没有日语的',
          hint: 'noja'
        };
      }
      return { level: 'ok', text: '正在用：' + this.voice.name };
    }
  };

  /* ---------- 提示条 ---------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
  }

  /* ---------- 单词渲染片段 ---------- */
  function wordHtml(w, opt) {
    opt = opt || {};
    const st = S.settings;
    let h = '<span class="ja">' + esc(w.ja) + '</span>';
    if (st.kana && w.kana && w.kana !== w.ja) h += '<span class="kana">' + esc(w.kana) + '</span>';
    if (st.romaji && w.romaji) h += '<span class="romaji">' + esc(w.romaji) + '</span>';
    if (st.zh && opt.zh && w.zh) h += '<span class="zh">' + esc(w.zh) + '</span>';
    return h;
  }

  /* ---------- 对外接口 ---------- */
  Object.assign(APP, {
    $, $$, el, esc, shuffle, clamp, fmtTime, todayKey, ICON, toast,
    saveSoon, saveNow,
    ImgStore, Speech,
    wordById: (id) => WORD_BY_ID.get(id) || null,
    rebuild, imgUrl, hasImg,
    prog, level, isMastered, record, pickWords, distractors,
    MASTER_LVL, streak, todayStats, wordHtml,
    setSetting(k, v) { S.settings[k] = v; saveSoon(); }
  });

  /* 这几个是「活的」引用，rebuild 之后会整个换掉，必须用 getter 转发 */
  const live = {
    S: () => S,
    storageOK: () => storageOK,
    DECKS: () => DECKS,
    WORDS: () => WORDS,
    SCENES: () => SCENES
  };
  Object.keys(live).forEach((k) => {
    Object.defineProperty(APP, k, { get: live[k], enumerable: true, configurable: true });
  });
})();
