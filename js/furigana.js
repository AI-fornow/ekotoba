/* ============================================================
 * えことば — 假名标注（阅读模块第一层）
 * ------------------------------------------------------------
 * 输入：正文 + [{b:原文片段, k:假名}, ...]
 * 输出：把正文切成若干段，命中标注的段带上假名，其余原样。
 *
 * 难点有三个：
 *   1. 同一个词在句子里出现多次，标注只给了一个词面 —— 全部都要标
 *   2. 标注片段可能互相重叠（比如「日本語」和「日本」），要先定谁优先
 *   3. 标注的词必须真的在正文里，否则会标到错位置
 *
 * 这里用「长的优先 + 逐字符占位」：避免短词抢走长词的位置。
 * ============================================================ */
(function () {
  'use strict';
  const APP = (window.APP = window.APP || {});

  function renderFurigana(ja, furigana) {
    const src = String(ja == null ? '' : ja);
    const list = Array.isArray(furigana) ? furigana : [];
    if (!list.length || !src) return [{ t: src, k: '' }];

    /* 去重 + 只留真正出现在正文里的 */
    const seen = new Set();
    const valid = [];
    list.forEach((f) => {
      if (!f || !f.b || !f.k) return;
      const b = String(f.b);
      if (seen.has(b)) return;
      if (src.indexOf(b) < 0) return;          // 不在正文里，丢掉
      seen.add(b);
      valid.push({ b: b, k: String(f.k) });
    });
    if (!valid.length) return [{ t: src, k: '' }];

    /* 长的优先，避免「日本」抢走「日本語」的位置 */
    valid.sort((a, b) => b.b.length - a.b.length);

    /* 逐字符标记：owner[i] 记录该位置属于哪个标注 */
    const owner = new Array(src.length).fill(null);
    valid.forEach((f) => {
      let from = 0;
      for (;;) {
        const at = src.indexOf(f.b, from);
        if (at < 0) break;
        /* 只占还没被更长标注占走的空位 */
        let free = true;
        for (let i = at; i < at + f.b.length; i++) if (owner[i]) { free = false; break; }
        if (free) for (let i = at; i < at + f.b.length; i++) owner[i] = f;
        from = at + 1;                          // 继续找同一个词的下一次出现
      }
    });

    /* 合并成段 */
    const out = [];
    let i = 0;
    while (i < src.length) {
      const o = owner[i];
      if (!o) {
        let j = i;
        while (j < src.length && !owner[j]) j++;
        out.push({ t: src.slice(i, j), k: '' });
        i = j;
      } else {
        let j = i;
        while (j < src.length && owner[j] === o) j++;
        out.push({ t: src.slice(i, j), k: o.k });
        i = j;
      }
    }
    return out;
  }

  /* 渲染成 HTML：带假名的段用 <ruby>，其余直接输出 */
  function furiganaHtml(ja, furigana, esc) {
    return renderFurigana(ja, furigana).map((seg) => {
      const t = esc(seg.t);
      return seg.k ? '<ruby>' + t + '<rt>' + esc(seg.k) + '</rt></ruby>' : t;
    }).join('');
  }

  function reading(x){
    if(x.furigana)return renderFurigana(x.ja,x.furigana).map(s=>s.k||s.t).join('');
    return (x.ruby||x.ja).replace(/\{[^{}|]+\|([^{}|]+)\}/g,(_,kana)=>kana);
  }
  APP.Furigana = { reading, render: renderFurigana, html: furiganaHtml };
})();
