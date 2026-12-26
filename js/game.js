/* ============================================================
 * えことば — 练习模式：配对 / 看图选词 / 看词选图 / 闪卡
 * ============================================================ */
(function () {
  'use strict';
  const A = APP;
  const { $, $$, esc, shuffle, clamp, fmtTime, ICON, toast } = A;

  let sess = null;      // 本次练习
  let round = null;     // 当前这一题 / 这一轮
  let active = false;   // 是否处于练习界面
  let timerId = null;

  /* 图片加载失败：换成占位块 */
  A.imgFail = function (img) {
    const box = img.parentElement;
    if (box) box.classList.add('noimg');
    img.remove();
  };

  /* ---------- 通用 ---------- */
  function poolOf(deckIds, needImg) {
    let ws = A.WORDS;
    if (deckIds && deckIds !== 'all' && deckIds.length) {
      const set = new Set(deckIds);
      ws = ws.filter((w) => set.has(w.deck));
    }
    if (needImg) ws = ws.filter(A.hasImg);
    return ws;
  }

  function deckName(deckIds) {
    if (!deckIds || deckIds === 'all') return '全部词库';
    const names = A.DECKS.filter((d) => deckIds.indexOf(d.id) >= 0).map((d) => d.nameZh || d.name);
    return names.length > 3 ? names.slice(0, 3).join('、') + ' 等' : names.join('、');
  }

  function stopTimer() { clearInterval(timerId); timerId = null; }

  function startTimer() {
    stopTimer();
    timerId = setInterval(() => {
      const t = $('#pill-time');
      if (t && sess) t.textContent = fmtTime(Date.now() - sess.t0);
    }, 500);
  }

  function quit() {
    stopTimer();
    active = false;
    A.go('home');
  }

  function topHtml(title, sub, barPct) {
    return '' +
      '<div class="stage-top">' +
        '<button class="ghost" data-act="quit">' + ICON.back + '<span>返回</span></button>' +
        '<div class="stage-title"><b>' + esc(title) + '</b><span>' + esc(sub || '') + '</span></div>' +
        '<div class="pills">' +
          '<span class="pill" id="pill-prog"></span>' +
          '<span class="pill hotable" id="pill-combo"></span>' +
          '<span class="pill" id="pill-time">0:00</span>' +
        '</div>' +
      '</div>' +
      '<div class="bar"><i id="bar" style="width:' + clamp(barPct || 0, 0, 100) + '%"></i></div>';
  }

  function setPills(prog, combo) {
    const p = $('#pill-prog'), c = $('#pill-combo');
    if (p) p.textContent = prog;
    if (c) {
      c.textContent = combo > 1 ? '连击 ' + combo : '';
      c.classList.toggle('hot', combo >= 3);
    }
  }

  function setBar(pct) {
    const b = $('#bar');
    if (b) b.style.width = clamp(pct, 0, 100) + '%';
  }

  function imgTag(w, cls) {
    const src = A.imgUrl(w);
    return '<img class="' + (cls || '') + '" src="' + esc(src) + '" alt="" draggable="false" loading="lazy" onerror="APP.imgFail(this)">';
  }

  function speak(w) {
    if (A.S.settings.autoSpeak) A.Speech.speak(w.ja);
  }

  function exHtml(w) {
    if (!w.ex) return '';
    return '<div class="fb-ex"><b>' + esc(w.ex[0]) + '</b>' +
      '<span>' + esc(w.ex[1] || '') + '</span>' +
      '<em>' + esc(w.ex[2] || '') + '</em></div>';
  }

  function newSession(mode, deckIds, pool) {
    sess = {
      mode: mode, deckIds: deckIds, pool: pool,
      ok: 0, bad: 0, combo: 0, best: 0,
      xp0: A.Trip.xp(), t0: Date.now(), mistakes: []
    };
    active = true;
  }

  /* ---------- 结算 ---------- */
  function finish() {
    stopTimer();
    const total = sess.ok + sess.bad;
    const acc = total ? Math.round((sess.ok / total) * 100) : 0;
    const ms = Date.now() - sess.t0;
    const learned = sess.pool.filter(A.isMastered).length;
    const miss = sess.mistakes.filter((w, i, a) => a.indexOf(w) === i);

    let html = '<div class="summary">' +
      '<div class="sum-card">' +
        '<div class="sum-acc"><b>' + acc + '<small>%</small></b><span>正确率</span></div>' +
        '<div class="sum-grid">' +
          '<div><b>' + sess.ok + '</b><span>答对</span></div>' +
          '<div><b>' + sess.bad + '</b><span>答错</span></div>' +
          '<div><b>' + fmtTime(ms) + '</b><span>用时</span></div>' +
          '<div><b>' + learned + '</b><span>已掌握</span></div>' +
        '</div>' +
      '</div>';

    html += A.Trip.receipt(sess.xp0);
    if (miss.length) {
      html += '<h3 class="sum-h">需要加强（' + miss.length + '）</h3><div class="word-list">';
      miss.forEach((w) => {
        html += '<div class="wl-item">' +
          '<div class="wl-img">' + imgTag(w) + '</div>' +
          '<div class="wl-text">' + A.wordHtml(w, { zh: true }) + '</div>' +
          '<button class="icon-btn sm" data-speak="' + esc(w.key) + '" title="朗读">' + ICON.sound + '</button>' +
        '</div>';
      });
      html += '</div>';
    } else {
      html += '<p class="sum-perfect">全对，这一组没有错题。</p>';
    }

    html += '<div class="sum-actions">' +
      '<button class="btn" data-act="again">' + ICON.refresh + '再来一组</button>' +
      '<button class="btn primary" data-act="quit">完成</button>' +
    '</div></div>';

    const v = $('#view');
    v.innerHTML = html;
    v.scrollTop = 0;
  }

  /* ============================================================
   * 模式一：配对（文字 ↔ 图片）
   * ============================================================ */
  function startMatch(deckIds) {
    const pool = poolOf(deckIds, true);
    if (pool.length < 4) { toast('这个词包里有图的单词不足 4 个'); return; }
    const n = clamp(A.S.settings.pairCount, 4, 8);
    newSession('match', deckIds, pool);
    sess.round = 0;
    sess.rounds = clamp(Math.ceil(pool.length / n), 1, 5);
    sess.n = n;
    startTimer();
    matchRound();
  }

  function matchRound() {
    sess.round++;
    const n = Math.min(sess.n, sess.pool.length);
    const words = A.pickWords(sess.pool, n);
    round = {
      words: words,
      imgs: shuffle(words),
      chips: shuffle(words),
      done: new Set(),
      selImg: null, selWord: null, hint: null
    };
    renderMatch();
  }

  function renderMatch() {
    const cols = round.words.length <= 4 ? 2 : (round.words.length <= 6 ? 3 : 4);
    let html = '<div class="stage">' +
      topHtml('配对练习', deckName(sess.deckIds), (sess.round - 1) / sess.rounds * 100);

    html += '<p class="stage-tip">先点一张图片，再点它对应的日语词（顺序随意）。' +
      '<button class="link" data-act="hint">' + ICON.hint + '提示</button></p>';

    html += '<div class="match-imgs" style="--cols:' + cols + '">';
    round.imgs.forEach((w) => {
      html += '<button class="mimg" data-k="' + esc(w.key) + '" data-role="img" aria-label="图片选项">' +
        imgTag(w) + '</button>';
    });
    html += '</div>';

    html += '<div class="match-words">';
    round.chips.forEach((w) => {
      html += '<button class="mword" data-k="' + esc(w.key) + '" data-role="word">' +
        A.wordHtml(w, {}) + '<span class="zh-slot"></span></button>';
    });
    html += '</div>';

    html += '<div class="round-done" id="round-done" hidden>' +
      '<div><b>第 ' + sess.round + ' 轮完成</b><span id="round-info"></span></div>' +
      '<button class="btn primary" data-act="next-round">' +
        (sess.round >= sess.rounds ? '查看结果' : '下一轮') + '</button>' +
    '</div></div>';

    const v = $('#view');
    v.innerHTML = html;
    v.scrollTop = 0;
    paintMatch();
  }

  function paintMatch() {
    $$('.mimg').forEach((b) => {
      const k = b.dataset.k;
      b.classList.toggle('sel', round.selImg === k);
      b.classList.toggle('done', round.done.has(k));
      b.disabled = round.done.has(k);
    });
    $$('.mword').forEach((b) => {
      const k = b.dataset.k;
      const w = round.words.find((x) => x.key === k);
      b.classList.toggle('sel', round.selWord === k);
      b.classList.toggle('done', round.done.has(k));
      b.classList.toggle('hinted', round.hint === k);
      b.disabled = round.done.has(k);
      const slot = b.querySelector('.zh-slot');
      if (slot) slot.textContent = round.hint === k && w ? w.zh : '';
    });
    setPills('第 ' + sess.round + '/' + sess.rounds + ' 轮', sess.combo);
    setBar(((sess.round - 1) + round.done.size / round.words.length) / sess.rounds * 100);
  }

  function shake(node) {
    if (!node) return;
    node.classList.remove('wrong');
    void node.offsetWidth;      // 强制重排，让动画能重播
    node.classList.add('wrong');
  }

  function matchPick(role, key) {
    if (round.done.has(key)) return;
    if (role === 'img') round.selImg = round.selImg === key ? null : key;
    else round.selWord = round.selWord === key ? null : key;

    if (!round.selImg || !round.selWord) { paintMatch(); return; }

    const a = round.selImg, b = round.selWord;
    const w = round.words.find((x) => x.key === a);
    if (a === b) {
      round.done.add(a);
      sess.ok++; sess.combo++; sess.best = Math.max(sess.best, sess.combo);
      A.record(w, true);
      speak(w);
      round.selImg = round.selWord = null;
      round.hint = null;
      paintMatch();
      if (round.done.size === round.words.length) roundDone();
    } else {
      sess.bad++; sess.combo = 0;
      A.record(w, false);
      sess.mistakes.push(w);
      shake($('.mimg[data-k="' + a + '"]'));
      shake($('.mword[data-k="' + b + '"]'));
      round.selImg = round.selWord = null;
      paintMatch();
    }
  }

  function roundDone() {
    const box = $('#round-done');
    if (!box) return;
    const info = $('#round-info');
    if (info) info.textContent = '本轮 ' + round.words.length + ' 个 · 累计答对 ' + sess.ok + ' / 答错 ' + sess.bad;
    box.hidden = false;
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function matchHint() {
    const key = round.selWord || round.selImg;
    const w = round.words.find((x) => x.key === key) ||
              round.words.find((x) => !round.done.has(x.key));
    if (!w) return;
    round.hint = w.key;
    if (!A.S.settings.zh) { toast('「' + w.ja + '」的意思是「' + w.zh + '」'); return; }
    paintMatch();
  }

  /* ============================================================
   * 模式二 / 三：看图选词、看词选图
   * ============================================================ */
  function startQuiz(mode, deckIds) {
    const pool = poolOf(deckIds, true);
    if (pool.length < 4) { toast('这个词包里有图的单词不足 4 个'); return; }
    newSession(mode, deckIds, pool);
    sess.q = 0;
    sess.total = clamp(Math.min(10, pool.length), 4, 10);
    sess.queue = A.pickWords(pool, sess.total);
    startTimer();
    nextQ();
  }

  function nextQ() {
    const target = sess.queue[sess.q];
    round = { target: target, opts: shuffle([target].concat(A.distractors(target, 3, sess.pool))), answered: false };
    renderQuiz();
  }

  function renderQuiz() {
    const isImgQ = sess.mode === 'img2word';
    const w = round.target;
    let html = '<div class="stage">' +
      topHtml(isImgQ ? '看图选词' : '看词选图', deckName(sess.deckIds), sess.q / sess.total * 100);

    html += '<div class="q-wrap">';
    if (isImgQ) {
      html += '<div class="q-figure">' + imgTag(w) + '</div>';
    } else {
      html += '<div class="q-word">' +
        '<div class="q-word-main">' + A.wordHtml(w, {}) + '</div>' +
        '<button class="icon-btn" data-act="say" title="朗读">' + ICON.sound + '</button>' +
      '</div>';
    }

    html += '<div class="q-opts' + (isImgQ ? '' : ' imgs') + '">';
    round.opts.forEach((o, i) => {
      const inner = isImgQ ? A.wordHtml(o, {}) : imgTag(o);
      html += '<button class="opt" data-k="' + esc(o.key) + '">' +
        '<span class="opt-num">' + (i + 1) + '</span>' + inner + '</button>';
    });
    html += '</div>';

    html += '<div class="q-feedback" id="q-fb" hidden></div>';
    html += '</div></div>';

    const v = $('#view');
    v.innerHTML = html;
    v.scrollTop = 0;
    setPills((sess.q + 1) + '/' + sess.total, sess.combo);
    if (!isImgQ && A.S.settings.autoSpeak) A.Speech.speak(w.ja);
  }

  function answerQuiz(key) {
    if (round.answered) return;
    round.answered = true;
    const w = round.target;
    const ok = key === w.key;
    if (ok) { sess.ok++; sess.combo++; sess.best = Math.max(sess.best, sess.combo); }
    else { sess.bad++; sess.combo = 0; sess.mistakes.push(w); }
    A.record(w, ok);
    speak(w);

    $$('.opt').forEach((b) => {
      b.disabled = true;
      if (b.dataset.k === w.key) b.classList.add('right');
      else if (b.dataset.k === key && !ok) b.classList.add('wrong');
    });

    const fb = $('#q-fb');
    if (fb) {
      fb.hidden = false;
      fb.className = 'q-feedback ' + (ok ? 'ok' : 'bad');
      fb.innerHTML =
        '<div class="fb-main">' + A.wordHtml(w, { zh: true }) + '</div>' +
        exHtml(w) +
        '<button class="btn primary sm" data-act="next-q">' +
          (sess.q + 1 >= sess.total ? '查看结果' : '下一题') + '</button>';
    }
    setPills((sess.q + 1) + '/' + sess.total, sess.combo);
    setBar((sess.q + 1) / sess.total * 100);
  }

  /* ============================================================
   * 模式四：闪卡
   * ============================================================ */
  function startFlash(deckIds) {
    const pool = poolOf(deckIds, false);
    if (!pool.length) { toast('这个词包是空的'); return; }
    newSession('flash', deckIds, pool);
    sess.i = 0;
    sess.total = clamp(Math.min(12, pool.length), 1, 12);
    sess.queue = A.pickWords(pool, sess.total);
    startTimer();
    renderFlash();
  }

  function renderFlash() {
    const w = sess.queue[sess.i];
    round = { w: w, flipped: false, answered: false };
    const src = A.imgUrl(w);
    let html = '<div class="stage">' +
      topHtml('闪卡', deckName(sess.deckIds), sess.i / sess.total * 100);

    html += '<div class="flash-wrap">' +
      '<div class="flash" data-act="flip" role="button" tabindex="0">' +
        '<div class="flash-face front">' +
          (src ? imgTag(w) : '<div class="flash-q">？</div>') +
          '<span class="flash-tip">点一下翻面</span>' +
        '</div>' +
        '<div class="flash-face back">' +
          '<div class="fb-main">' + A.wordHtml(w, { zh: true }) + '</div>' +
          exHtml(w) +
        '</div>' +
      '</div>' +
      '<div class="flash-actions">' +
        '<button class="btn bad" data-act="flash-no">' + ICON.x + '不认识</button>' +
        '<button class="icon-btn lg" data-act="say" title="朗读">' + ICON.sound + '</button>' +
        '<button class="btn ok" data-act="flash-yes">' + ICON.check + '认识</button>' +
      '</div>' +
      '<p class="flash-note">空格翻面 · ← 不认识 · → 认识</p>' +
    '</div></div>';

    const v = $('#view');
    v.innerHTML = html;
    v.scrollTop = 0;
    setPills((sess.i + 1) + '/' + sess.total, sess.combo);
  }

  function flipFlash() {
    round.flipped = !round.flipped;
    const c = $('.flash');
    if (c) c.classList.toggle('flipped', round.flipped);
    if (round.flipped) A.Speech.speak(round.w.ja);
  }

  function gradeFlash(ok) {
    if (round.answered) return;
    round.answered = true;
    const w = round.w;
    A.record(w, ok);
    if (ok) { sess.ok++; sess.combo++; sess.best = Math.max(sess.best, sess.combo); }
    else { sess.bad++; sess.combo = 0; sess.mistakes.push(w); }
    sess.i++;
    setBar(sess.i / sess.total * 100);
    if (sess.i >= sess.total) finish();
    else renderFlash();
  }

  /* ---------- 事件（只绑一次，用委托） ---------- */
  function bind() {
    const v = $('#view');

    v.addEventListener('click', (e) => {
      if (!active || !sess) return;

      const sp = e.target.closest('[data-speak]');
      if (sp) {
        const w = A.WORDS.find((x) => x.key === sp.dataset.speak);
        if (w) A.Speech.speak(w.ja);
        return;
      }

      const actEl = e.target.closest('[data-act]');
      if (actEl) {
        const act = actEl.dataset.act;
        if (act === 'quit') { quit(); return; }
        if (act === 'again') { const s = sess; A.Game.start(s.mode, s.deckIds); return; }
        if (act === 'hint') { matchHint(); return; }
        if (act === 'next-round') {
          if (sess.round >= sess.rounds) finish(); else matchRound();
          return;
        }
        if (act === 'say') { A.Speech.speak((sess.mode === 'flash' ? round.w : round.target).ja); return; }
        if (act === 'next-q') {
          sess.q++;
          if (sess.q >= sess.total) finish(); else nextQ();
          return;
        }
        if (act === 'flip') { flipFlash(); return; }
        if (act === 'flash-yes') { gradeFlash(true); return; }
        if (act === 'flash-no') { gradeFlash(false); return; }
        return;
      }

      if (sess.mode === 'match') {
        const b = e.target.closest('[data-role]');
        if (b) matchPick(b.dataset.role, b.dataset.k);
      } else if (sess.mode === 'img2word' || sess.mode === 'word2img') {
        const b = e.target.closest('.opt');
        if (b && !b.disabled) answerQuiz(b.dataset.k);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!active || !sess || !round) return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (sess.mode === 'img2word' || sess.mode === 'word2img') {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= 4) {
          const b = $$('.opt')[n - 1];
          if (b && !b.disabled) answerQuiz(b.dataset.k);
        } else if ((e.key === 'Enter' || e.key === ' ') && round.answered) {
          e.preventDefault();
          sess.q++;
          if (sess.q >= sess.total) finish(); else nextQ();
        }
      } else if (sess.mode === 'flash') {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipFlash(); }
        else if (e.key === 'ArrowLeft') gradeFlash(false);
        else if (e.key === 'ArrowRight') gradeFlash(true);
      }
    });
  }

  /* ---------- 对外 ---------- */
  A.Game = {
    start(mode, deckIds) {
      stopTimer();
      if (mode === 'match') startMatch(deckIds);
      else if (mode === 'img2word' || mode === 'word2img') startQuiz(mode, deckIds);
      else if (mode === 'flash') startFlash(deckIds);
    },
    stop() { stopTimer(); active = false; },
    poolOf
  };

  A.bindGameOnce = bind;
})();
