/* ============================================================
 * えことば — 入口：首页、导航、设置
 * ============================================================ */
(function () {
  'use strict';
  const A = APP;
  const { $, $$, esc, ICON, toast } = A;

  const MODES = [
    { id: 'match', icon: 'grid', name: '配对练习', desc: '图片和日语词一一对上' },
    { id: 'img2word', icon: 'image', name: '看图选词', desc: '给一张图，选它的日语' },
    { id: 'word2img', icon: 'target', name: '看词选图', desc: '给一个词，选它的图' },
    { id: 'flash', icon: 'cards', name: '闪卡', desc: '先猜图，翻面看答案' }
  ];

  let route = 'trip';
  let selDecks = null;   // null = 全部词包
  let deferredPrompt = null;   // 浏览器给出的「安装应用」事件

  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  /* ---------- 装到手机上 ---------- */
  function installCardHtml() {
    if (isStandalone() || A.S.settings.installDismissed) return '';
    const canPrompt = !!deferredPrompt;
    return '<div class="install">' +
      '<span class="install-icon">' + ICON.download + '</span>' +
      '<div class="install-body"><b>装到手机上</b>' +
      '<span>加到主屏幕，断网也能背单词</span></div>' +
      '<button class="btn primary sm" data-act="install">' + (canPrompt ? '安装' : '怎么装') + '</button>' +
      '<button class="icon-btn sm" data-act="install-close" title="不再提示">' + ICON.close + '</button>' +
    '</div>';
  }

  function installHowto() {
    A.openModal(
      '<div class="modal-head"><b>装到手机主屏幕</b>' +
      '<button class="icon-btn sm" data-close="1">' + ICON.close + '</button></div>' +
      '<div class="form"><div class="howto">' +
        '<h4>iPhone / iPad（用 Safari 打开）</h4>' +
        '<ol><li>点屏幕底部中间的「分享」按钮</li><li>往上滑，找到「添加到主屏幕」</li><li>点右上角的「添加」</li></ol>' +
        '<h4>Android（用 Chrome / Edge 打开）</h4>' +
        '<ol><li>点右上角的「⋮」菜单</li><li>点「安装应用」或「添加到主屏幕」</li></ol>' +
        '<p class="hint">装好之后第一次联网打开，会自动把 230 张插画缓存到手机上，之后断网也能玩。' +
        '学习进度存在手机本地，不会同步到别的设备。</p>' +
      '</div></div>' +
      '<div class="modal-foot"><button class="btn primary" data-close="1">知道了</button></div>'
    );
  }

  async function doInstall() {
    if (!deferredPrompt) { installHowto(); return; }
    try {
      deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (res && res.outcome === 'accepted') { toast('正在安装…'); return; }
      renderHome();
    } catch (e) {
      installHowto();
    }
  }

  /* ---------- 首页 ---------- */
  function renderHome() {
    const st = A.S;
    const today = A.todayStats();
    const acc = today.n ? Math.round(today.ok / today.n * 100) + '%' : '—';
    const mastered = A.WORDS.filter(A.isMastered).length;
    const total = A.WORDS.length;

    let html = '<div class="page home">';

    if (!A.storageOK) {
      html += '<div class="banner warn">浏览器不让本地存储，学习进度和自定义内容这次不会被保存。</div>';
    }
    if (!window.IslandApp && location.protocol !== 'file:') html += installCardHtml();

    html += '<section class="hero">' +
      '<div class="hero-main">' +
        '<h1>看图学日语</h1>' +
        '<p>把单词和画面对上，记住的是场景，不是死背的假名。</p>' +
      '</div>' +
      '<div class="hero-stats">' +
        '<div><b>' + today.n + '</b><span>今日答题</span></div>' +
        '<div><b>' + acc + '</b><span>今日正确率</span></div>' +
        '<div><b>' + A.streak() + '</b><span>连续天数</span></div>' +
        '<div><b>' + mastered + '<small>/' + total + '</small></b><span>已掌握</span></div>' +
      '</div>' +
    '</section>';

    html += '<section class="block">' +
      '<div class="block-head"><h2>选词包</h2>' +
        '<div class="seg">' +
          '<button data-sel="all" class="' + (selDecks === null ? 'on' : '') + '">全部</button>' +
          '<button data-sel="none">清空</button>' +
        '</div>' +
      '</div>' +
      '<div class="deck-grid">';

    A.DECKS.forEach((d) => {
      const on = selDecks === null || selDecks.has(d.id);
      const done = d.words.filter(A.isMastered).length;
      const pct = d.words.length ? Math.round(done / d.words.length * 100) : 0;
      const icon = A.imgUrl({ img: d.icon });
      html += '<button class="deck-card' + (on ? ' on' : '') + '" data-d="' + esc(d.id) + '">' +
        '<span class="deck-icon">' + (icon ? '<img src="' + esc(icon) + '" alt="" onerror="APP.imgFail(this)">' : '') + '</span>' +
        '<span class="deck-info">' +
          '<b>' + esc(d.nameZh || d.name) + '</b>' +
          '<span class="deck-sub">' + esc(d.kana || '') + ' · ' + d.words.length + ' 词</span>' +
          '<span class="pbar"><i style="width:' + pct + '%"></i></span>' +
          '<span class="deck-pct">' + done + '/' + d.words.length + ' 已掌握</span>' +
        '</span>' +
      '</button>';
    });
    html += '</div></section>';

    const scope = selDecks === null ? '全部词包' :
      (selDecks.size ? Array.from(selDecks).map((id) => {
        const d = A.DECKS.find((x) => x.id === id);
        return d ? (d.nameZh || d.name) : id;
      }).join('、') : '还没选词包');

    html += '<section class="block">' +
      '<div class="block-head"><h2>开始练习</h2><span class="scope">范围：' + esc(scope) + '</span></div>' +
      '<div class="mode-grid">';
    MODES.forEach((m) => {
      html += '<button class="mode-card" data-mode="' + m.id + '">' +
        '<span class="mode-icon">' + ICON[m.icon] + '</span>' +
        '<b>' + m.name + '</b><span>' + m.desc + '</span>' +
      '</button>';
    });
    html += '</div></section></div>';

    const v = $('#view');
    v.innerHTML = html;
    v.scrollTop = 0;
  }

  function currentDecks() {
    if (selDecks === null) return 'all';
    const ids = Array.from(selDecks).filter((id) => A.DECKS.some((d) => d.id === id));
    return ids.length ? ids : 'all';
  }

  /* ---------- 设置 ---------- */
  /* 朗读诊断面板：手机上「读出来是中文腔」几乎都是设备没装日语语音，
     光说「装语音包」没意义，得给出对应机型的操作路径。 */
  function voicePanel() {
    A.Speech.scan();
    const st = A.Speech.status();
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);

    let how = '';
    if (st.hint === 'noja') {
      if (isIOS) {
        how = '<ol class="v-steps">' +
          '<li>打开手机<b>设置</b> → <b>辅助功能</b></li>' +
          '<li>进 <b>朗读内容</b>（旧系统叫「语音」）</li>' +
          '<li>点 <b>语音</b> → 找到 <b>日本語</b></li>' +
          '<li>下载一个音色（推荐 <b>Kyoko</b> 或 <b>Otoya</b>）</li>' +
          '<li>回到这里点「试听」</li>' +
        '</ol>';
      } else if (isAndroid) {
        how = '<ol class="v-steps">' +
          '<li>打开手机<b>设置</b> → <b>系统</b>（或「更多设置」）→ <b>语言和输入法</b></li>' +
          '<li>进 <b>文字转语音（TTS）输出</b></li>' +
          '<li>确认引擎是 <b>Google 文字转语音</b>（小米/华为自带引擎常常没有日语）</li>' +
          '<li>点 <b>安装语音数据</b> → 选 <b>日语</b>下载</li>' +
          '<li>回到这里点「试听」</li>' +
        '</ol>' +
        '<p class="hint">安卓各家菜单名字不一样，找「文字转语音」或「TTS」就对了。</p>';
      } else {
        how = '<ol class="v-steps">' +
          '<li><b>Windows</b>：设置 → 时间和语言 → 语音 → 添加日语语音</li>' +
          '<li><b>Mac</b>：系统设置 → 辅助功能 → 朗读内容 → 系统声音 → 管理声音 → 下载日语</li>' +
        '</ol>';
      }
    }

    return '<div class="v-panel ' + st.level + '">' +
      '<div class="v-head"><b>朗读诊断</b>' +
        '<button class="btn sm" data-act="voice-test">' + ICON.sound + '试听</button>' +
        '<button class="btn sm ghost" data-act="voice-rescan">重新检测</button>' +
      '</div>' +
      '<p class="v-status">' + esc(st.text) + '</p>' +
      (st.level === 'ok'
        ? '<p class="hint">日语语音已就绪，朗读正常。</p>'
        : how) +
    '</div>';
  }

  function openSettings() {
    const s = A.S.settings;
    const sw = (k, label) =>
      '<label class="switch"><input type="checkbox" data-set="' + k + '"' + (s[k] ? ' checked' : '') + '>' +
      '<i></i><span>' + label + '</span></label>';
    A.openModal(
      '<div class="modal-head"><b>设置</b>' +
      '<button class="icon-btn sm" data-close="1">' + ICON.close + '</button></div>' +
      '<div class="form">' +
        EkoTheme.panel() + '<div class="set-list">' +
          sw('kana', '显示假名（ふりがな）') +
          sw('romaji', '显示罗马音') +
          sw('zh', '显示中文释义') +
          sw('sound', '朗读声音') +
          sw('autoSpeak', '答对后自动朗读') +
        '</div>' +
        '<div class="form-row">' +
          '<label class="field"><span>配对模式每轮几对</span><select id="set-pair">' +
            [4, 6, 8].map((n) => '<option value="' + n + '"' + (s.pairCount === n ? ' selected' : '') + '>' + n + ' 对</option>').join('') +
          '</select></label>' +
          '<label class="field"><span>选项干扰项</span><select id="set-hard">' +
            '<option value="0"' + (s.hard ? '' : ' selected') + '>简单（跨词包）</option>' +
            '<option value="1"' + (s.hard ? ' selected' : '') + '>困难（同词包）</option>' +
          '</select></label>' +
        '</div>' +
        '<p class="hint">朗读用的是手机/电脑自带的日语语音。如果读出来是中文腔，说明设备没装日语语音。</p>' +
        A.Library.credit() + A.Trip.backupPanel() + voicePanel() +
        '<p class="hint">插画 © <a href="https://openmoji.org/" target="_blank" rel="noopener noreferrer">OpenMoji</a> / HfG Schwäbisch Gmünd · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></p>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<button class="btn danger" data-act="reset">' + ICON.trash + '重置学习进度</button>' +
        '<button class="btn primary" data-close="1">完成</button>' +
      '</div>'
    );
  }

  /* ---------- 路由 ---------- */
  A.go = function (r) {
    if (!['study','arcade','rail'].includes(r) && r !== 'quest' && r !== 'town' && r !== 'library' && r !== 'trip' && r !== 'growth' && r !== 'home' && r !== 'grammar' && r !== 'reading' && r !== 'scene' && r !== 'manage') r = 'home';
    A.Island.stop();
    A.Game.stop();
    A.Reading.stopPlay();
    A.Trip.stop();
    A.Library.stop();
    window.scrollTo(0,0);
    route = r;
    const section=['trip','quest'].includes(r)?'trip':['town','arcade'].includes(r)?'arcade':r==='growth'?'growth':'study';
    $$('#nav button').forEach(b=>{
      const on=b.dataset.nav===section;
      b.classList.toggle('on',on);
      if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    });
    if (r === 'home') renderHome();
    else if (r === 'study') A.Trip.study();
    else if (r === 'rail') A.Trip.rail();
    else if (r === 'arcade') A.Island.lobby();
    else if (r === 'quest') A.Quest.show();
    else if (r === 'town') A.Town.show();
    else if (r === 'library') A.Library.show();
    else if (r === 'trip') A.Trip.home();
    else if (r === 'growth') A.Trip.growth();
    else if (r === 'grammar') A.Grammar.list();
    else if (r === 'reading') A.Reading.show();
    else if (r === 'scene') A.Scene.list();
    else A.Manage.render();
  };

  /* ---------- 事件 ---------- */
  function bind() {
    $$('#nav button').forEach((b,i)=>b.insertAdjacentHTML('afterbegin',[ICON.target,ICON.book,ICON.grid,ICON.spark][i]));
    $('#nav').addEventListener('click', (e) => {
      const b = e.target.closest('[data-nav]');
      if (b) A.go(b.dataset.nav);
    });
    $('.brand').addEventListener('click', () => A.go('trip'));
    $('.brand').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); A.go('trip'); }
    });
    $('#btn-settings').innerHTML = ICON.gear;
    $('#btn-settings').addEventListener('click', openSettings);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (route === 'home' && $('.home')) renderHome();
    });
    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      A.setSetting('installDismissed', true);
      if (route === 'home' && $('.home')) renderHome();
      toast('已装到主屏幕');
    });

    const v = $('#view');
    v.addEventListener('click', (e) => {
      if (route !== 'home') return;

      // 只认「装到手机上」那张卡片上的按钮，别抢练习界面的 data-act
      const inst = e.target.closest('.install [data-act]');
      if (inst) {
        if (inst.dataset.act === 'install') doInstall();
        else { A.setSetting('installDismissed', true); renderHome(); }
        return;
      }

      const sel = e.target.closest('[data-sel]');
      if (sel) {
        if (sel.dataset.sel === 'all') selDecks = null;
        else selDecks = new Set();
        renderHome();
        return;
      }

      const d = e.target.closest('[data-d]');
      if (d) {
        const id = d.dataset.d;
        if (selDecks === null) {
          selDecks = new Set(A.DECKS.map((x) => x.id));
          selDecks.delete(id);
        } else if (selDecks.has(id)) selDecks.delete(id);
        else selDecks.add(id);
        if (selDecks.size === A.DECKS.length) selDecks = null;
        renderHome();
        return;
      }

      const m = e.target.closest('[data-mode]');
      if (m) {
        if (selDecks && selDecks.size === 0) { toast('先选一个词包'); return; }
        A.Game.start(m.dataset.mode, currentDecks());
      }
    });

    const root = $('#modal-root');
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'appearance') { EkoTheme.choose(t.value); return; }
      if (t.dataset.set) { A.setSetting(t.dataset.set, t.checked); return; }
      if (t.id === 'set-pair') { A.setSetting('pairCount', +t.value); return; }
      if (t.id === 'set-hard') { A.setSetting('hard', t.value === '1'); return; }
    });
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]') || e.target.classList.contains('modal-back')) {
        A.closeModal(); return;
      }
      const act = e.target.closest('[data-act]');
      if (act && act.dataset.act === 'reset') {
        if (!window.confirm('清空词汇、语法、已读标记、旅程和成长记录？自定义词库和图片不受影响。')) return;
        A.S.progress = {};
        A.S.read = {};
        delete A.S.trip;
        A.S.stats = { total: 0, correct: 0, days: {} };
        A.saveNow();
        A.closeModal();
        A.go(route);
        toast('学习进度已清空');
        return;
      }
      if (act && act.dataset.act === 'voice-test') {
        /* 试听：临时不管「朗读声音」开关，直接念一句 */
        const keep = A.S.settings.sound;
        A.S.settings.sound = true;
        const ok = A.Speech.speak('こんにちは。日本語を勉強しています。');
        A.S.settings.sound = keep;
        const st = A.Speech.status();
        if (!ok) toast('这个浏览器不支持朗读');
        else if (st.level !== 'ok') toast('没有日语语音，读出来会是中文腔');
        else toast('正在用：' + A.Speech.voice.name);
        return;
      }
      if (act && act.dataset.act === 'voice-rescan') {
        A.Speech.scan();
        A.closeModal();
        openSettings();
        toast('已重新检测');
        return;
      }
    });
  }

  /* ---------- 启动 ---------- */
  async function boot() {
    A.Speech.init();
    bind();
    A.bindGameOnce();
    A.Grammar.bind();
    A.bindSceneOnce();
    A.Reading.bind();
    A.Manage.bind();
    try { await A.ImgStore.all(); } catch (e) { /* 图片库读不到就只用文件里的图 */ }
    A.rebuild();
    A.Trip.init();
    A.go('trip');
    document.body.classList.add('ready');

    /* 离线缓存：Service Worker 只在安全上下文（https 或 localhost）里可用 */
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* 装不上也不影响正常使用 */ });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
