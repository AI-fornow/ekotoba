/* ============================================================
 * えことば — 语法模块
 *   句型：骨架 + 换词生成，同一个骨架换一个词就是一句新话（触类旁通）
 *   直译陷阱：中文直译过去会闹笑话的说法，按场景分类
 *   练习：举一反三题 + 直译改错题，混合出题
 * ============================================================ */
(function () {
  'use strict';
  const A = APP;
  const { $, $$, esc, shuffle, clamp, ICON, toast } = A;

  let st = { tab: 'patterns', pid: null, sel: {}, scene: '全部', hide: false, quiz: null };

  const G = () => window.JP_GRAMMAR || { patterns: [], literal: [] };
  const pat = (id) => G().patterns.find((p) => p.id === id) || null;

  /* ---------- 进度 ---------- */
  const gkey = (id) => 'g::' + id;
  function gprog(id) { return A.S.progress[gkey(id)] || null; }
  function gmastered(id) { const p = gprog(id); return !!p && p.lvl >= A.MASTER_LVL; }
  function grec(id, ok) { A.record({ key: gkey(id) }, ok); }

  /* ---------- 骨架生成 ---------- */
  function build(p, sel) {
    let ja = p.tpl, kana = p.tplKana || '', zh = p.tplZh || '';
    Object.keys(p.slots || {}).forEach((name) => {
      const opts = p.slots[name].opts;
      const o = opts[sel[name] == null ? 0 : sel[name]] || opts[0];
      ja = ja.split('{' + name + '}').join(o.v);
      kana = kana.split('{' + name + 'K}').join(o.k);
      zh = zh.split('{' + name + 'Zh}').join(o.zh);
    });
    return { ja: ja, kana: kana, zh: zh };
  }

  /* ---------- 入口 ---------- */
  function list() {
    st.pid = null;
    render();
  }

  function render() {
    const v = $('#view');
    let html = '<div class="page gram">' +
      '<div class="page-head"><div><h1>语法</h1><button class="t-link" data-lib="jump" data-value="grammar">打开 N5 / N4 分级语法 →</button>' +
      '<p>句型给骨架，换个词就能造新句；直译陷阱告诉你哪些话中文能说、日语不能这么说。</p></div>' +
      '<div class="seg" id="g-tabs">' +
        '<button data-tab="patterns" class="' + (st.tab === 'patterns' ? 'on' : '') + '">句型</button>' +
        '<button data-tab="literal" class="' + (st.tab === 'literal' ? 'on' : '') + '">直译陷阱</button>' +
        '<button data-tab="quiz" class="' + (st.tab === 'quiz' ? 'on' : '') + '">练习</button>' +
      '</div></div>';

    if (st.tab === 'patterns') html += st.pid ? patternDetail() : patternList();
    else if (st.tab === 'literal') html += literalView();
    else html += quizView();

    html += '</div>';
    v.innerHTML = html;
    v.scrollTop = 0;
  }

  /* ============================================================
   * 句型
   * ============================================================ */
  function patternList() {
    const ps = G().patterns;
    if (!ps.length) return '<p class="empty">还没有语法数据。</p>';
    let h = '<div class="pat-grid">';
    ps.forEach((p) => {
      const done = gmastered(p.id);
      const lv = (p.drills || []).length;
      h += '<button class="pat-card" data-pat="' + esc(p.id) + '">' +
        '<span class="pat-top"><b>' + esc(p.title) + '</b>' +
          '<i class="lv-tag' + (p.level === 'N5' ? ' n5' : ' n4') + '">' + esc(p.level || '') + '</i></span>' +
        '<span class="pat-zh">' + esc(p.zh) + '</span>' +
        '<span class="pat-foot">' + Object.keys(p.slots || {}).length + ' 个槽位 · ' + lv + ' 道练习' +
          (done ? ' · <b class="ok">已掌握</b>' : '') + '</span>' +
      '</button>';
    });
    h += '</div>';
    return h;
  }

  function patternDetail() {
    const p = pat(st.pid);
    if (!p) return '<p class="empty">找不到这个句型。</p>';
    if (!st.sel || !st.sel.__p || st.sel.__p !== p.id) st.sel = { __p: p.id };
    const s = build(p, st.sel);

    let h = '<div class="pat-detail">' +
      '<button class="ghost" data-act="g-back">' + ICON.back + '<span>返回句型列表</span></button>' +
      '<div class="pat-head"><h2>' + esc(p.title) + '</h2>' +
        '<span class="pat-head-zh">' + esc(p.zh) + '</span>' +
        (p.level ? '<i class="lv-tag' + (p.level === 'N5' ? ' n5' : ' n4') + '">' + esc(p.level) + '</i>' : '') +
      '</div>';

    h += '<div class="g-block"><h3>怎么变</h3><p class="g-howto">' + esc(p.howto || '') + '</p></div>';

    /* 换词生成 */
    h += '<div class="g-block"><h3>换词试试</h3>' +
      '<p class="g-tip">点下面的词换掉，句子会跟着变——同一个骨架，意思可以千变万化。</p>' +
      '<div class="gen">';
    Object.keys(p.slots || {}).forEach((name) => {
      const def = p.slots[name];
      h += '<div class="gen-slot"><span class="gen-label">' + esc(def.label) + '</span><div class="gen-chips">';
      def.opts.forEach((o, i) => {
        const on = (st.sel[name] == null ? 0 : st.sel[name]) === i;
        h += '<button class="chip' + (on ? ' on' : '') + '" data-slot="' + esc(name) + '" data-i="' + i + '">' +
          esc(o.v) + '<small>' + esc(o.zh) + '</small></button>';
      });
      h += '</div></div>';
    });
    h += '<div class="gen-out" id="gen-out">' +
      '<div class="gen-ja">' + esc(s.ja) + '</div>' +
      (s.kana && s.kana !== s.ja ? '<div class="gen-kana">' + esc(s.kana) + '</div>' : '') +
      (s.zh ? '<div class="gen-zh">' + esc(s.zh) + '</div>' : '') +
      '<button class="icon-btn" data-act="g-say" data-text="' + esc(s.ja) + '" title="朗读">' + ICON.sound + '</button>' +
    '</div></div></div>';

    if (p.caution) {
      h += '<div class="g-block warn"><h3>注意</h3><p class="g-caution">' + esc(p.caution) + '</p></div>';
    }

    /* 举一反三 */
    if (p.drills && p.drills.length) {
      h += '<div class="g-block"><h3>举一反三</h3>';
      p.drills.forEach((d, i) => {
        h += '<div class="drill" data-d="' + i + '">' +
          '<p class="drill-q"><span class="qn">' + (i + 1) + '</span>' + esc(d.q) + '</p>' +
          '<div class="drill-opts">';
        d.opts.forEach((o, j) => {
          h += '<button class="opt" data-j="' + j + '"><span class="opt-num">' + (j + 1) + '</span>' +
            '<span class="opt-txt">' + esc(o) + '</span></button>';
        });
        h += '</div><div class="drill-fb" hidden></div></div>';
      });
      h += '</div>';
    }

    h += '</div>';
    return h;
  }

  function answerDrill(box, j) {
    const p = pat(st.pid);
    if (!p) return;
    const di = +box.dataset.d;
    const d = (p.drills || [])[di];
    if (!d) return;
    const ok = j === d.ans;
    $$('.opt', box).forEach((b) => {
      b.disabled = true;
      const bj = +b.dataset.j;
      if (bj === d.ans) b.classList.add('right');
      else if (bj === j && !ok) b.classList.add('wrong');
    });
    const fb = box.querySelector('.drill-fb');
    if (fb) {
      fb.hidden = false;
      fb.className = 'drill-fb ' + (ok ? 'ok' : 'bad');
      fb.innerHTML = '<b>' + (ok ? '对了' : '再看看') + '</b>' + esc(d.why || '');
    }
    grec(p.id + ':' + di, ok);
    if (ok && A.S.settings.autoSpeak) A.Speech.speak(d.opts[d.ans]);
  }

  /* ============================================================
   * 直译陷阱
   * ============================================================ */
  function scenes() {
    const set = [];
    G().literal.forEach((l) => { if (set.indexOf(l.scene) < 0) set.push(l.scene); });
    return set;
  }

  function literalView() {
    const all = G().literal;
    if (!all.length) return '<p class="empty">还没有数据。</p>';
    const sc = scenes();
    const list = st.scene === '全部' ? all : all.filter((l) => l.scene === st.scene);

    let h = '<div class="lit-bar">' +
      '<div class="chips" id="lit-scenes">' +
        ['全部'].concat(sc).map((s) =>
          '<button class="chip' + (st.scene === s ? ' on' : '') + '" data-scene="' + esc(s) + '">' + esc(s) + '</button>'
        ).join('') +
      '</div>' +
      '<label class="check"><input id="lit-hide" type="checkbox"' + (st.hide ? ' checked' : '') + '>' +
      '<span>先只看中文，自己说一遍</span></label>' +
    '</div>';

    h += '<div class="lit-list">';
    list.forEach((l) => {
      const done = gmastered(l.id);
      h += '<div class="lit' + (st.hide ? ' masked' : '') + '" data-lit="' + esc(l.id) + '">' +
        '<div class="lit-head"><span class="lit-zh">' + esc(l.zh) + '</span>' +
          '<i class="lit-scene">' + esc(l.scene) + '</i>' +
          (done ? '<i class="lit-done">已掌握</i>' : '') + '</div>' +
        '<div class="lit-body">' +
          '<div class="lit-bad"><b>直译</b><span>' + esc(l.bad) + '</span></div>' +
          '<div class="lit-good"><b>自然</b><span class="lit-good-txt">' + esc(l.good) + '</span>' +
            (l.kana ? '<em>' + esc(l.kana) + '</em>' : '') +
            (l.kana ? '<button class="icon-btn sm" data-act="g-say" data-text="' + esc(l.good) + '" title="朗读">' + ICON.sound + '</button>' : '') +
          '</div>' +
          (l.alt && l.alt.length
            ? '<div class="lit-alt"><b>也可以说</b>' + l.alt.map((a) => '<span>' + esc(a) + '</span>').join('') + '</div>'
            : '') +
          '<p class="lit-why">' + esc(l.why || '') + '</p>' +
        '</div>' +
        '<button class="lit-reveal" data-act="lit-reveal">说出答案</button>' +
      '</div>';
    });
    h += '</div>';
    return h;
  }

  /* ============================================================
   * 练习
   * ============================================================ */
  function quizPool() {
    const items = [];
    G().patterns.forEach((p) => {
      (p.drills || []).forEach((d, i) => {
        items.push({ type: 'drill', id: p.id + ':' + i, tag: p.title, q: d.q, opts: d.opts, ans: d.ans, why: d.why });
      });
    });
    /* 直译改错：只取「自然说法」确实是句日语的条目 */
    const lits = G().literal.filter((l) => l.good && l.good.charAt(0) !== '（' && l.kana);
    lits.forEach((l) => {
      const same = lits.filter((x) => x.scene === l.scene && x.id !== l.id);
      const others = shuffle(same.length >= 2 ? same : lits.filter((x) => x.id !== l.id));
      const wrong = [l.bad].concat(others.slice(0, 2).map((x) => x.bad));
      while (wrong.length < 3) wrong.push('すみません');
      const opts = shuffle([l.good].concat(wrong.slice(0, 3)));
      items.push({
        type: 'literal', id: l.id, tag: '直译陷阱 · ' + l.scene,
        q: '「' + l.zh + '」最自然的说法是？',
        opts: opts, ans: opts.indexOf(l.good),
        why: '直译「' + l.bad + '」听起来生硬。' + (l.why || '')
      });
    });
    return items;
  }

  function startQuiz() {
    const pool = quizPool();
    if (pool.length < 4) { toast('语法数据太少，出不了题'); return; }
    const now = Date.now();
    pool.sort((a, b) => {
      const pa = A.S.progress[gkey(a.id)], pb = A.S.progress[gkey(b.id)];
      const sa = !pa || !pa.n ? Math.random() : (pa.due <= now ? 1 + Math.random() : 2 + Math.random());
      const sb = !pb || !pb.n ? Math.random() : (pb.due <= now ? 1 + Math.random() : 2 + Math.random());
      return sa - sb;
    });
    const n = clamp(Math.min(10, pool.length), 4, 10);
    st.quiz = { items: pool.slice(0, n), i: 0, ok: 0, bad: 0, missed: [], answered: false };
    st.tab = 'quiz';
    render();
  }

  function quizView() {
    const q = st.quiz;
    if (!q) {
      return '<div class="quiz-start">' +
        '<div class="quiz-intro"><b>混合练习</b>' +
        '<p>举一反三题（给句型，造新句）+ 直译改错题（给中文，选最自然的日语）。' +
        '答错和到期的会优先再出。</p></div>' +
        '<button class="btn primary lg" data-act="g-quiz-start">' + ICON.play + '开始 10 题</button>' +
      '</div>';
    }
    if (q.i >= q.items.length) return quizDone();

    const it = q.items[q.i];
    let h = '<div class="quiz">' +
      '<div class="bar"><i style="width:' + (q.i / q.items.length * 100) + '%"></i></div>' +
      '<div class="quiz-meta"><span class="pill">' + (q.i + 1) + ' / ' + q.items.length + '</span>' +
        '<span class="pill">' + esc(it.tag) + '</span>' +
        '<span class="pill">答对 ' + q.ok + '</span></div>' +
      '<p class="quiz-q">' + esc(it.q) + '</p>' +
      '<div class="drill-opts quiz-opts">';
    it.opts.forEach((o, j) => {
      h += '<button class="opt" data-j="' + j + '"><span class="opt-num">' + (j + 1) + '</span>' +
        '<span class="opt-txt">' + esc(o) + '</span></button>';
    });
    h += '</div><div class="drill-fb" id="quiz-fb" hidden></div></div>';
    return h;
  }

  function quizDone() {
    const q = st.quiz;
    const total = q.items.length;
    const acc = total ? Math.round(q.ok / total * 100) : 0;
    let h = '<div class="summary"><div class="sum-card">' +
      '<div class="sum-acc"><b>' + acc + '<small>%</small></b><span>正确率</span></div>' +
      '<div class="sum-grid">' +
        '<div><b>' + q.ok + '</b><span>答对</span></div>' +
        '<div><b>' + q.bad + '</b><span>答错</span></div>' +
      '</div></div>';
    if (q.missed.length) {
      h += '<h3 class="sum-h">需要再看一遍</h3><div class="word-list">';
      q.missed.forEach((it) => {
        h += '<div class="wl-item"><div class="wl-text"><b>' + esc(it.tag) + '</b>' +
          '<span>' + esc(it.q) + '</span><span class="ok">' + esc(it.opts[it.ans]) + '</span></div></div>';
      });
      h += '</div>';
    } else {
      h += '<p class="sum-perfect">全对。</p>';
    }
    h += '<div class="sum-actions">' +
      '<button class="btn" data-act="g-quiz-start">' + ICON.refresh + '再来一组</button>' +
      '<button class="btn primary" data-act="g-quiz-exit">完成</button>' +
    '</div></div>';
    return h;
  }

  function answerQuiz(j) {
    const q = st.quiz;
    if (!q || q.answered) return;
    const it = q.items[q.i];
    const ok = j === it.ans;
    q.answered = true;
    if (ok) q.ok++; else { q.bad++; q.missed.push(it); }
    grec(it.id, ok);

    $$('.quiz-opts .opt').forEach((b) => {
      b.disabled = true;
      const bj = +b.dataset.j;
      if (bj === it.ans) b.classList.add('right');
      else if (bj === j && !ok) b.classList.add('wrong');
    });
    const fb = $('#quiz-fb');
    if (fb) {
      fb.hidden = false;
      fb.className = 'drill-fb ' + (ok ? 'ok' : 'bad');
      fb.innerHTML = '<b>' + (ok ? '对了' : '再看看') + '</b>' + esc(it.why || '') +
        '<button class="btn primary sm" data-act="g-quiz-next">' +
        (q.i + 1 >= q.items.length ? '看结果' : '下一题') + '</button>';
    }
    if (ok && A.S.settings.autoSpeak) A.Speech.speak(it.opts[it.ans]);
  }

  /* ---------- 事件 ---------- */
  function bind() {
    const v = $('#view');

    v.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('#g-tabs [data-tab]');
      if (tabBtn) {
        st.tab = tabBtn.dataset.tab;
        st.pid = null;
        if (st.tab === 'quiz' && st.quiz && st.quiz.i < st.quiz.items.length) st.quiz = null;
        render();
        return;
      }

      const say = e.target.closest('[data-act="g-say"]');
      if (say) { A.Speech.speak(say.dataset.text); return; }

      const back = e.target.closest('[data-act="g-back"]');
      if (back) { st.pid = null; render(); return; }

      const patCard = e.target.closest('[data-pat]');
      if (patCard) { st.pid = patCard.dataset.pat; st.sel = { __p: st.pid }; render(); return; }

      const chip = e.target.closest('[data-slot]');
      if (chip) {
        st.sel[chip.dataset.slot] = +chip.dataset.i;
        render();
        return;
      }

      const sc = e.target.closest('[data-scene]');
      if (sc) { st.scene = sc.dataset.scene; render(); return; }

      const reveal = e.target.closest('[data-act="lit-reveal"]');
      if (reveal) {
        const card = reveal.closest('.lit');
        if (card) card.classList.remove('masked');
        return;
      }

      if (e.target.closest('[data-act="g-quiz-start"]')) { startQuiz(); return; }
      if (e.target.closest('[data-act="g-quiz-exit"]')) { st.quiz = null; st.tab = 'patterns'; render(); return; }
      if (e.target.closest('[data-act="g-quiz-next"]')) {
        if (st.quiz) { st.quiz.i++; st.quiz.answered = false; render(); }
        return;
      }

      const opt = e.target.closest('.opt');
      if (opt && !opt.disabled) {
        const box = opt.closest('.drill');
        if (box) answerDrill(box, +opt.dataset.j);
        else answerQuiz(+opt.dataset.j);
      }
    });

    v.addEventListener('change', (e) => {
      if (e.target.id === 'lit-hide') { st.hide = e.target.checked; render(); }
    });

    document.addEventListener('keydown', (e) => {
      if (!document.querySelector('.gram')) return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 4) {
        const box = document.querySelector('.quiz-opts');
        if (!box) return;
        const b = $$('.opt', box)[n - 1];
        if (b && !b.disabled) answerQuiz(n - 1);
      } else if (e.key === 'Enter' && st.quiz && st.quiz.answered) {
        st.quiz.i++; st.quiz.answered = false; render();
      }
    });
  }

  A.Grammar = {
    list, bind, quizPool,
    currentPatternId: () => st.pid
  };
})();
