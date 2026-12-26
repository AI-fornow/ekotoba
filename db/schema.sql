/* ============================================================
 * えことば — 数据库表结构
 * ------------------------------------------------------------
 * 这个文件是「唯一数据源」的定义。改内容请改数据库（见 README「数据库」一节），
 * 然后跑 node tools/db-export.mjs 重新生成 data/*.js。
 *
 * 设计要点：
 *   - 单词 id 全局唯一（不是词包内唯一）。应用靠 id 查词，撞车会串。
 *   - 场景物品用外键指向 words，删词时数据库会拦住你。
 *   - 例句 / 备选说法拆成子表，字段固定，查起来方便。
 *   - 图片只存路径，文件仍在 assets/ 下，单文件版打包时内联。
 * ============================================================ */

PRAGMA foreign_keys = ON;

/* ---------- 词包 ---------- */
CREATE TABLE IF NOT EXISTS decks (
  id       TEXT PRIMARY KEY,
  name     TEXT NOT NULL,              -- 日语名
  kana     TEXT NOT NULL DEFAULT '',
  name_zh  TEXT NOT NULL,              -- 中文名
  icon     TEXT NOT NULL DEFAULT '',
  sort     INTEGER NOT NULL DEFAULT 0  -- 导出顺序，越小越靠前
);

/* ---------- 单词 ---------- */
CREATE TABLE IF NOT EXISTS words (
  id       TEXT PRIMARY KEY,           -- 全局唯一
  deck_id  TEXT NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
  ja       TEXT NOT NULL,
  kana     TEXT NOT NULL,
  romaji   TEXT NOT NULL DEFAULT '',
  zh       TEXT NOT NULL,
  img      TEXT NOT NULL DEFAULT '',   -- 空 = 显示「待填充」占位
  sort     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_words_deck ON words(deck_id, sort);

/* 例句：每词最多一条，拆成三列方便单独改 */
CREATE TABLE IF NOT EXISTS word_examples (
  word_id  TEXT PRIMARY KEY REFERENCES words(id) ON DELETE CASCADE,
  ja       TEXT NOT NULL,
  kana     TEXT NOT NULL DEFAULT '',
  zh       TEXT NOT NULL DEFAULT ''
);

/* ---------- 场景 ---------- */
CREATE TABLE IF NOT EXISTS scenes (
  id       TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  kana     TEXT NOT NULL DEFAULT '',
  name_zh  TEXT NOT NULL,
  bg       TEXT NOT NULL,              -- 预设名 room/table/town/nature，或图片路径
  sort     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS scene_items (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  scene_id  TEXT NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
  word_id   TEXT NOT NULL REFERENCES words(id),   -- 指向不存在的词会被拦下
  x         REAL NOT NULL,             -- 中心点 %，0-100
  y         REAL NOT NULL,
  s         REAL NOT NULL,             -- 大小 %（占场景宽度）
  sort      INTEGER NOT NULL DEFAULT 0,
  CHECK (x >= 0 AND x <= 100),
  CHECK (y >= 0 AND y <= 100),
  CHECK (s > 0 AND s <= 100)
);
CREATE INDEX IF NOT EXISTS idx_scene_items_scene ON scene_items(scene_id, sort);

/* ---------- 语法：句型 ---------- */
CREATE TABLE IF NOT EXISTS patterns (
  id        TEXT PRIMARY KEY,
  title     TEXT NOT NULL,             -- 句型写法，如 〜たいです
  zh        TEXT NOT NULL,
  level     TEXT NOT NULL DEFAULT 'N5' CHECK (level IN ('N5', 'N4', 'N3')),
  howto     TEXT NOT NULL DEFAULT '',  -- 怎么变形
  caution   TEXT NOT NULL DEFAULT '',  -- 容易踩的坑
  tpl       TEXT NOT NULL,             -- 骨架，{槽位名} 占位
  tpl_kana  TEXT NOT NULL DEFAULT '',
  tpl_zh    TEXT NOT NULL DEFAULT '',
  sort      INTEGER NOT NULL DEFAULT 0
);

/* 槽位。name 要和 tpl 里的 {占位符} 对应，导出时会检查 */
CREATE TABLE IF NOT EXISTS pattern_slots (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  pattern_id  TEXT NOT NULL REFERENCES patterns(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,           -- 槽位名（对应 tpl 里的 {name}）
  label       TEXT NOT NULL,           -- 界面上显示的名字，如「动词（去掉ます）」
  sort        INTEGER NOT NULL DEFAULT 0,
  UNIQUE (pattern_id, name)
);
CREATE INDEX IF NOT EXISTS idx_slots_pattern ON pattern_slots(pattern_id, sort);

/* 槽位的可选项 */
CREATE TABLE IF NOT EXISTS pattern_slot_opts (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  slot_id  INTEGER NOT NULL REFERENCES pattern_slots(id) ON DELETE CASCADE,
  v        TEXT NOT NULL,              -- 日语写法
  k        TEXT NOT NULL DEFAULT '',   -- 假名
  zh       TEXT NOT NULL DEFAULT '',   -- 中文
  sort     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_slot_opts ON pattern_slot_opts(slot_id, sort);

/* 举一反三题。选项固定 4 个，所以直接开 4 列 + 答案下标 */
CREATE TABLE IF NOT EXISTS pattern_drills (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  pattern_id  TEXT NOT NULL REFERENCES patterns(id) ON DELETE CASCADE,
  q           TEXT NOT NULL,
  opt0        TEXT NOT NULL,
  opt1        TEXT NOT NULL,
  opt2        TEXT NOT NULL,
  opt3        TEXT NOT NULL,
  ans         INTEGER NOT NULL CHECK (ans BETWEEN 0 AND 3),
  why         TEXT NOT NULL DEFAULT '',
  sort        INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_drills_pattern ON pattern_drills(pattern_id, sort);

/* ---------- 语法：直译陷阱 ---------- */
CREATE TABLE IF NOT EXISTS literals (
  id      TEXT PRIMARY KEY,
  scene   TEXT NOT NULL,               -- 寒暄 / 餐厅 / 购物 / 出行 / 工作 / 闲聊 / 表达
  zh      TEXT NOT NULL,               -- 你想说的中文
  bad     TEXT NOT NULL,               -- 直译过去的结果
  good    TEXT NOT NULL,               -- 自然说法
  kana    TEXT NOT NULL DEFAULT '',
  why     TEXT NOT NULL DEFAULT '',
  sort    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_literals_scene ON literals(scene, sort);

/* 其他也可以的说法，一条一行 */
CREATE TABLE IF NOT EXISTS literal_alts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  literal_id  TEXT NOT NULL REFERENCES literals(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  sort        INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_literal_alts ON literal_alts(literal_id, sort);

/* ---------- 元信息 ---------- */
CREATE TABLE IF NOT EXISTS meta (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);

/* ============================================================
 * 阅读模块：文章 + 日常对话
 * ------------------------------------------------------------
 * 每一行都是「四层」，从上到下：
 *   1. furigana  正文中汉字词的假名（只标汉字词，假名本身不标）
 *   2. ja        日语正文
 *   3. romaji    音译（整句罗马音）
 *   4. zh        中译
 *
 * furigana 存成 JSON 数组 [{"b":"今日","k":"きょう"}, ...]，
 * b 是正文里的原文片段，k 是它的假名。导出时会检查 b 确实出现在正文里。
 * ============================================================ */

/* ---------- 文章 ---------- */
CREATE TABLE IF NOT EXISTS articles (
  id       TEXT PRIMARY KEY,
  title    TEXT NOT NULL,              -- 日语标题
  title_zh TEXT NOT NULL DEFAULT '',   -- 中文标题
  level    TEXT NOT NULL DEFAULT 'N5' CHECK (level IN ('N5', 'N4', 'N3')),
  scene    TEXT NOT NULL DEFAULT '',   -- 场景分类：生活 / 出行 / 饮食 / 校园 …
  person   TEXT NOT NULL DEFAULT 'first' CHECK (person IN ('first', 'second', 'third')),
                                      -- 叙述人称：一 / 二 / 三人称
  topic    TEXT NOT NULL DEFAULT '',   -- 同一主题的不同人称版本共用，如 morning / train
  sort     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_articles_topic ON articles(topic, person);

CREATE TABLE IF NOT EXISTS article_lines (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id  TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  ja          TEXT NOT NULL,           -- 第 2 层：日语正文
  furigana    TEXT NOT NULL DEFAULT '[]',  -- 第 1 层：汉字词假名（JSON）
  romaji      TEXT NOT NULL DEFAULT '',    -- 第 3 层：音译
  zh          TEXT NOT NULL,           -- 第 4 层：中译
  sort        INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_article_lines ON article_lines(article_id, sort);

/* ---------- 日常对话 ---------- */
CREATE TABLE IF NOT EXISTS dialogues (
  id       TEXT PRIMARY KEY,
  title    TEXT NOT NULL,              -- 日语标题
  title_zh TEXT NOT NULL DEFAULT '',
  level    TEXT NOT NULL DEFAULT 'N5' CHECK (level IN ('N5', 'N4', 'N3')),
  scene    TEXT NOT NULL DEFAULT '',   -- 寒暄 / 餐厅 / 购物 / 出行 / 工作 / 闲聊
  sort     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dialogue_lines (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  dialogue_id  TEXT NOT NULL REFERENCES dialogues(id) ON DELETE CASCADE,
  speaker      TEXT NOT NULL DEFAULT '',   -- 说话人：A / B / 店员 …
  ja           TEXT NOT NULL,
  furigana     TEXT NOT NULL DEFAULT '[]',
  romaji       TEXT NOT NULL DEFAULT '',
  zh           TEXT NOT NULL,
  sort         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_dialogue_lines ON dialogue_lines(dialogue_id, sort);
