/* ============================================================
 * 自定义层（可选）
 * ------------------------------------------------------------
 * 这个文件不会被 db-export.mjs 覆盖，是你自己的地方。
 * 这里的内容会「叠加」到内置词库上，适合不想动数据库的情况。
 * 与内置词包同 id 的词包会被这里的版本覆盖（可整包替换）。
 *
 * 结构：
 *   window.JP_CUSTOM = {
 *     decks: [ { id, name, kana, nameZh, icon, words:[...] } ],
 *     // 只想改某几个词，就写 overrides：
 *     overrides: { 'animals': [ { id:'neko', img:'assets/custom/mycat.jpg' } ] },
 *     scenes: [],
 *     removed: { animals: ['kumo_spider'] }   // 想隐藏某个内置词
 *   };
 *
 * 不想手写？直接用应用里的「词库管理」界面改，然后点「导出 custom.js」，
 * 把导出的内容覆盖到本文件即可。
 * ============================================================ */
window.JP_CUSTOM = window.JP_CUSTOM || { decks: [], overrides: {} };
