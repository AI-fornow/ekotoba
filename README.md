# えことば · 日语小旅行

[安卓 APK](https://github.com/AI-fornow/ekotoba/releases/download/v9/ekotoba-v9.apk) · [离线 HTML](https://github.com/AI-fornow/ekotoba/releases/download/v9/ekotoba-standalone.html) · [发布说明](https://github.com/AI-fornow/ekotoba/releases/tag/v9)

双击 `dist/ekotoba-standalone.html` 就能离线使用。从首页的「出发探险」进入星渡群岛，在「学习」选择分级、图词与自由练习，在「游乐场」进入小游戏和小镇。

## 快速启动

可直接使用上面的离线文件，也可以用 Node.js 24 运行 `node tools/serve.mjs`，再打开 [本机页面](http://127.0.0.1:5173/)。浏览器端无需 npm 依赖。

原创代码采用 [MIT](LICENSE)。230 张 [OpenMoji 插画](assets/img/CREDITS.md) 适用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，在单文件版的设置页也能看到署名。

## v9 · 星渡小狐与每日一句

顶栏每天轮换一句日语谚语或口语，共 36 条，附中文释义。轻点可查看假名、用法和朗读。朗读依赖设备日语语音。

探险中遇到汉字选项时，先看假名，答完再核对汉字、读音和中文。阅读挑战、分级例句和小镇订单也改用假名提示，翻牌改为配对汉字和读音。保留中文翻译练习的中文指令。

新图标为戴着「あ」徽章的星渡小狐。安卓可先从「成长」备份进度，再用 ekotoba-v9.apk 覆盖安装。离线网页版请下载 ekotoba-standalone.html。

每日一句在 js/daily.js，运行 node tools/test-daily.mjs 验证。图标由 tools/make-icons.mjs 生成。

## v8 · 月夜模式

在右上角「设置 → 外观」选择跟随系统、浅色或深色。默认跟随系统，选择会保存在当前设备上。切换时保留当前题目和战斗进度。深色主题配有月夜场景、深蓝卡片和薄荷绿高亮。

安卓用户可以先在「成长」导出备份，再下载 ekotoba-v9.apk 覆盖安装。网页版请下载 ekotoba-standalone.html。

外观设置见 js/theme.js 和 css/theme.css，运行 node tools/test-theme.mjs 检查。

## v7 · 游乐场

首页聚焦探险和今日任务，手机底部设首页、学习、游乐场、成长四个入口。图词、分级、阅读、语法、场景和词库管理集中在学习中心，潮见町从游乐场进入。

新增假名接星、记忆翻牌和读音拼词，都能离线玩。每种游戏每天首次达到 60 分可得 10 XP，成绩和失误随学习进度备份，独立于正式复习排程。成长页新增四条探险路线的通关数与总星数。

安卓请先在「成长」导出备份，再用 ekotoba-v9.apk 覆盖安装。网页版请下载 ekotoba-standalone.html。

玩法参考 [Kotoba Quest](https://github.com/DarrenJvanR/kotoba-quest) 和 [Kiiboodo](https://github.com/paniszcze/kiiboodo)。小游戏独立实现，题目来自本项目的假名课程和分级词库。相关入口为 js/island.js、css/island.css、tools/test-island.mjs。单局中途退出会结束本局，探险对战仍可续玩。

## v6 · 星渡群岛

从首页的「出发探险」进入。平假名、片假名、N5、N4 可以独立起步。先预习再对战，守卫考认读，首领考反向回忆。错题回流，三连击获得护盾，首通奖励 30 XP。进度随旅程备份。关卡逻辑在 js/quest.js，美术与样式在 js/quest.js 和 css/quest.css，运行 node tools/test-quest.mjs 检查。分级数据沿用 library/ 所列来源及协议。

## v5 · 潮见町

从「游乐场」的小镇入口进入海边街区。面包房开局营业，另外五处可选址开店，每家最多三级。每 5 XP 折算一枚金币，保留原经验和等级。三档建设价格为 10、30、65 枚。每家店有三条轮换订单，按设备当地日期切换，每天每店首次完成额外奖励 4 枚。答错会显示提示，可以重试。重置学习进度会同时重置小镇。

安卓 8.0 及以上可以安装 ekotoba-v9.apk。内置网页，无需联网。朗读需要系统日语语音。旧网页用「成长 → 导出进度」保存 JSON，传到手机后打开应用用「成长 → 导入进度」恢复。导入替换当前进度，已有进度请先备份。自定义图片和自定义词库需单独管理。不要在未备份时卸载。

开发入口为 js/town.js、css/town.css、tools/test-town.mjs。Android 原生外壳在 android/，使用本地 WebView、系统文件选择器和系统语音。构建前在项目根目录运行 node tools/build-single.mjs，再用 python android/build.py 输出路径.apk 私有签名目录。构建脚本使用 Windows 的 Android SDK 36.0.0 构建工具、android-37.0 平台和 JDK 23。首次构建会生成本地签名，覆盖安装需要沿用同一个签名目录。请勿把私钥和密码打包分发。

## v4 · 分级学习

点首页「分级学习」或顶部「分级」，切换 N5 / N4，再选词典、语法或例句。可以按推荐顺序学，也可直接点开一组。第一次学习先看卡片，再答题。再次选同一组会直接复测。每组答对至少 75% 通过，首次通过加 15 XP。各栏都有独立的「错题与到期」和掌握记录。顶部「图词掌握」仅计算原有图词，分级进度在成长页另列。

| 分级 | 词条 | 语法用法 | 中日对照例句 | 组数 |
|---|---:|---:|---:|---:|
| N5 | 674 | 81 | 178 | 157 |
| N4 | 630 | 98 | 195 | 155 |
| 合计 | 1304 | 179 | 373 | 312 |

例句含语法用例 179 句和 Tatoeba 194 句。原图词中有 128 项与分级词典的日文表记和读音同时一致。分级为社区估计。中文由 AI 编写并抽查，未由日语教师逐条审校。

分级数据改编自 [OpenJLPT](https://github.com/evanclan/OpenJLPT)，使用 Jonathan Waller 的分级、EDRDG 的 [JMdict](https://www.edrdg.org/edrdg/licence.html)、OpenJLPT 贡献者的语法资料及 Tatoeba 贡献者的日文原句。分级衍生数据按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。详见 [来源、署名、校订和更新流程](library/README.md)。原图词及文章仍从 SQLite 导出，新增分级内容以 library/entries.json 和 library/ruby.json 为准。

## 怎样看出进步

- 12 站共 43 关，覆盖原有 230 词。每关答对至少 75% 即可通过。通过后可点击站点或在「成长」中复测，题目顺序会重新打乱。
- 结算页显示上次和本次得分，列出从答错变为答对的词。隔天再测，成长页会统计没看预习卡时第一次就能答对的词。当日重复练习不会改写首次复测结果。
- 在「阅读」打开任意短文或对话，点「挑战这篇」。按日语原句选择中文意思，回看原文时会出现逐句答题标记。已读和答对分开统计。
- 每天同一道题首次答对 +5 XP，每项每日任务 +10 XP，每关首次通过 +15 XP。每 100 XP 升一级。累计经验和错题订正记录保留，漏学一天不会丢失等级。
- 词汇沿用原有熟悉度和复习间隔。错词与到期词从旅程页底部进入，每轮最多 6 个。成长页可查看 10 枚徽章的达成条件。
- 键盘可用数字 1–4 选择答案。日语朗读依赖系统语音。

## 进度保存在本机

继续用原来的浏览器打开原来的文件或网址，可以沿用浏览器中保留的旧进度。已有熟悉度、已读标记和练习统计保留，新旅程从第一关开始。更换浏览器、路径或端口前，在「成长 → 导出进度」下载 JSON，再到新位置导入。导入需要确认，会替换该处的学习进度。学习存档不包含自定义词库、图片或设置。

## 项目维护

旅程逻辑和插图在 `js/trip.js`，主题在 `css/trip.css`。进行修改后执行 `node tools/build-single.mjs` 重新构建离线版。浏览器回归测试为 `node tools/test-trip.mjs` 和 `node tools/smoke.mjs`。内容数据仍由原有数据库管理。

---

## 原有练习与内容维护说明

## 怎么用

双击 `index.html` 就能用。浏览器（Chrome / Edge / Firefox / Safari）打开即可。

想更接近线上行为，可以起一个本地服务：

```bash
node tools/serve.mjs          # 然后打开 http://127.0.0.1:5173/
node tools/serve.mjs --lan    # 同一 WiFi 下的手机也能访问（会打印手机用的地址）
```

## 装到手机上

三条路，按情况挑。

### 方式一：单文件版（推荐）

`dist/ekotoba-standalone.html` —— 一个文件，CSS、脚本、12 个词包、230 张插画全都内联在里面，约 1 MB。

把它发到手机上（微信文件传输 / AirDrop / 邮件 / 网盘都行），用浏览器打开就能完整使用，**不需要服务器，也不需要联网**。

- **Android**：用 Chrome 打开文件 → 菜单里「添加到主屏幕」，之后像 App 一样从桌面进。
- **iPhone**：系统自带浏览器打不开本地 HTML 的完整功能。稳妥做法是走方式二或方式三。

改过词库或样式之后，重新打包一次：

```bash
node tools/build-single.mjs
```

### 方式二：局域网（不用发布）

电脑起服务，手机连同一个 WiFi：

```bash
node tools/serve.mjs --lan
```

终端会打印出手机该访问的地址（一般选 `192.168.x.x` 那一个，标了「虚拟网卡」的是 WSL / 虚拟机用的，连不上）。

注意局域网是 `http`，**装不了完整的离线 PWA**（浏览器只允许 https 装）。iPhone 的 Safari 仍然可以「分享 → 添加到主屏幕」，但每次打开都得连着 WiFi。

### 方式三：发布成 https 链接后装 PWA

项目已经是标准 PWA（有 `manifest.webmanifest` 和 `sw.js`）。只要放到一个 https 站点上，手机打开就能真正安装：独立图标、全屏运行、首次联网后自动把 230 张插画缓存到本地，之后断网也能用。

- **Android（Chrome / Edge）**：打开链接 → 右上角「⋮」→ 「安装应用」。应用首页顶部也会出现「装到手机上」的卡片，点「安装」即可。
- **iPhone / iPad（必须用 Safari）**：打开链接 → 底部中间的「分享」按钮 → 往上滑找「添加到主屏幕」→ 右上角「添加」。

改了词库或样式之后，把 `sw.js` 顶部的 `VERSION` 加一（`v1` → `v2`），手机上重新打开才会拿到新版本。

### 进度不会同步

学习进度、自定义词库、上传的图片都存在手机本地（localStorage + IndexedDB）。换手机、换浏览器、清浏览器数据都会丢。重要的自定义内容记得在应用里「导出 custom.js」。

## 有哪些功能

| 模式 | 说明 |
|---|---|
| **配对练习** | 一屏几张图 + 几个日语词，点图再点词，一一配上 |
| **看图选词** | 给一张图，四选一选它的日语 |
| **看词选图** | 给一个词，四选一选它的图 |
| **闪卡** | 先看图猜，翻面看答案，标记「认识 / 不认识」 |
| **场景识词** | 一张大图上摆着物品。**探索**：点物品看它叫什么；**挑战**：给一个词，在图里找出来 |
| **语法** | 句型给骨架、换个词造新句（触类旁通）；直译陷阱按场景讲；混合练习 |

其他：

- 12 个词包、230 个单词，**每个词都带图片、假名、罗马音、中文、例句**
- 间隔重复：答错和到期的词优先出现；熟练度 5 级，第 3 级算「已掌握」
- 浏览器自带日语语音朗读（键盘：`1-4` 选项、空格翻面、`←/→` 标记）
- 浅色 / 深色主题自动跟随系统
- 进度存在浏览器本地，换设备不会同步

## 图片从哪来

### 1. 内置素材库（已经下好了，离线可用）

`assets/img/` 里有 230 张插画，来自开源插画库 **OpenMoji**（CC BY-SA 4.0），通过 jsDelivr 下载。

想要更多：OpenMoji 一共 4000 多张，`assets/img/` 里的文件名就是它的编码。补下载：

```bash
# 在词库里写上 img:'assets/img/1F984.svg' 之类，然后
node tools/fetch-images.mjs
```

脚本会自动扫词库、把缺的图下下来，并检查 id 重复、字段缺失、图片路径不存在等问题。

### 2. 换成自己的图（三种写法，任选）

每个词的 `img` 字段都接受这几种写法：

```js
img: 'assets/img/1F431.svg'        // 内置插画
img: 'assets/custom/我的猫.jpg'      // 你放进 assets/custom/ 目录的文件
img: 'https://example.com/cat.jpg'  // 任意网络图片链接
img: 'custom:abc123'                // 在应用里上传的图片（编辑器自动生成，不用手写）
```

`img` 留空，这个词会显示「缺图」，并且不会出现在需要图片的练习里（配对 / 看图选词 / 看词选图），但闪卡和词表里还在。

### 3. 不想碰代码：直接在应用里改

打开应用 → **词库** 标签页：

- 点单词右侧的铅笔 → 改日语 / 假名 / 罗马音 / 中文 / 例句 / 图片
- 图片那一栏可以直接**上传图片**，或者填路径 / 链接
- 「加单词」「新建词包」都在右上角
- 改完点 **导出 custom.js**，把下载的文件覆盖到 `data/custom.js`，下次打开就是改后的样子

> 应用里的修改先存在浏览器本地（localStorage + IndexedDB）。想让它变成「永久的」、能同步给别人的，就导出覆盖 `data/custom.js`。

## 数据库（唯一数据源）

`db/ekotoba.db`（SQLite）是**唯一的数据源**。`data/decks/*.js`、`data/scenes.js`、
`data/grammar/*.js` 全是从它导出来的**生成物**，不要手改——下次导出会被覆盖。

数据库只负责「内容」，不管「运行」：应用仍然是纯静态网页，手机照样拿一个 HTML 离线跑。

### 改内容的流程

```bash
# 1) 改库（三选一）
node tools/db.mjs exec "UPDATE words SET zh='猫咪' WHERE id='neko'"
node tools/db.mjs sql  "SELECT * FROM words WHERE deck_id='animals'"
#    或者用任何 SQLite 客户端打开 db/ekotoba.db 图形界面改

# 2) 导出成应用能读的 data/*.js（同时更新 index.html 和 sw.js 的文件清单）
node tools/db-export.mjs

# 3) 要发手机就重新打包
node tools/build-single.mjs
```

第 2 步是必须的——应用运行时读的是 `data/*.js`，不是数据库。

### 查询工具

```bash
node tools/db.mjs stats              # 各表行数 + 有多少词没配图
node tools/db.mjs decks              # 列出词包和单词数
node tools/db.mjs words 猫           # 按日语/假名/中文/罗马音搜单词
node tools/db.mjs scene nature       # 看某个场景摆了哪些词、坐标多少
node tools/db.mjs noimg              # 找出没配图的词
node tools/db.mjs orphans            # 找出没进任何场景的词
node tools/db.mjs sql "SELECT ..."   # 跑任意只读 SQL
node tools/db.mjs exec "UPDATE ..."  # 跑会改库的 SQL
```

### 表结构

完整定义在 `db/schema.sql`。11 张表：

| 表 | 装什么 |
|---|---|
| `decks` | 词包 |
| `words` | 单词（**id 全局唯一**，不是词包内唯一） |
| `word_examples` | 例句（每词一条，拆成 日语/假名/中文 三列） |
| `scenes` | 场景 |
| `scene_items` | 场景里的物品摆位，外键指向 `words` |
| `patterns` | 句型骨架 |
| `pattern_slots` | 句型的可替换槽位 |
| `pattern_slot_opts` | 槽位的每个选项 |
| `pattern_drills` | 举一反三题（4 个选项 + 答案下标） |
| `literals` | 直译陷阱 |
| `literal_alts` | 「也可以说」的备选说法 |

### 约束会替你抓错

以前手写 JS 时拼错字段、id 撞车都只在运行时才炸。现在数据库直接拦住：

| 想做的错事 | 谁拦住 |
|---|---|
| 两个单词用同一个 id | `words.id` 主键 |
| 场景引用了一个不存在的词 | 外键 `scene_items.word_id` |
| 删掉一个正被场景用的词 | 外键（默认拒绝删除） |
| 坐标写成 150（超出 0-100） | `CHECK (x BETWEEN 0 AND 100)` |
| 练习题答案下标写成 7 | `CHECK (ans BETWEEN 0 AND 3)` |
| 句型等级写成 `N9` | `CHECK (level IN ('N5','N4','N3'))` |
| 同一个句型里两个同名槽位 | `UNIQUE (pattern_id, name)` |

导出时还会检查「模板里的 `{占位符}` 是否有对应槽位」这类跨表一致性。

### 加一个词包

```bash
node tools/db.mjs exec "INSERT INTO decks (id,name,kana,name_zh,icon,sort)
  VALUES ('travel','旅行','りょこう','旅行','assets/img/1F30D.svg',99)"
node tools/db.mjs exec "INSERT INTO words (id,deck_id,ja,kana,romaji,zh,img,sort)
  VALUES ('eki','travel','駅','えき','eki','车站','assets/img/1F686.svg',0)"
node tools/db.mjs exec "INSERT INTO word_examples (word_id,ja,kana,zh)
  VALUES ('eki','駅まで行きます。','えきまでいきます。','去车站。')"
node tools/db-export.mjs      # 自动生成 data/decks/13-travel.js 并登记到 index.html
```

不用再手动改 `index.html` 和 `sw.js`——导出脚本会同步那两个文件里的自动生成区
（`AUTO-DATA` / `AUTO-SHELL` 标记之间）。

### 图片

数据库里 `words.img` 只存**路径**，图片文件仍在 `assets/img/`。加新图：

```bash
node tools/db.mjs exec "UPDATE words SET img='assets/img/1F680.svg' WHERE id='roketto'"
node tools/fetch-images.mjs   # 按数据库里的引用补下载缺的插画
```

`img` 的四种写法：`assets/img/<编码>.svg`（内置 OpenMoji）、`assets/custom/你的图.jpg`、
`https://...`、`custom:abc123`（应用内上传）。留空会显示「待填充」占位。

### 迁移

`tools/db-import.mjs` 是**一次性**的：把旧的 `data/*.js` 灌进库。它是全有或全无——
任何一条违反约束就整体回滚。加 `--check` 只预检不写库。导入了数据之后正常用
`db-export.mjs` 就行，不用再跑它。

## 词库接口（应用内自定义层）

不想动数据库的话，应用里改的东西走 `data/custom.js` 这个**叠加层**——它不会被导出覆盖。

### 覆盖内置词（只改个别词）

```js
window.JP_CUSTOM = {
  decks: [],
  overrides: {
    animals: [
      { id: 'neko', img: 'assets/custom/我的猫.jpg' },     // 只改图
      { id: 'neko2', ja: '子猫', kana: 'こねこ', romaji:'koneko', zh: '小猫', img: 'assets/img/1F431.svg' }  // 新增
    ]
  },
  scenes: [],
  removed: { animals: ['kumo_spider'] }    // 想隐藏某个内置词
};
```

## 场景接口

`data/scenes.js` 里每个场景长这样：

```js
window.JP_SCENES.push({
  id: 'room',
  name: '部屋', kana: 'へや', nameZh: '房间',
  bg: 'room',              // 内置背景：room / table / town / nature
                           // 或者 'assets/custom/我的照片.jpg'、'https://...'
  hotspot: false,          // true = 只显示热点圈（用真实照片时打开）
  items: [
    { w: 'mado', x: 17, y: 24, s: 15 }   // w=单词 id，x/y=中心点百分比，s=大小（占宽度的百分比）
  ]
});
```

**不想手写坐标**：打开应用 → 场景 → 选一个场景 → **编辑**。

1. 左边搜单词，点一下选中
2. 在图上点一下，就放到那儿
3. 拖动物品挪位置，滑块调大小
4. 「上传背景图」换成你自己的照片，打开「只显示热点圈」
5. 「保存到本机」立即生效；「导出 scenes.js」可以写回文件

## 语法数据

语法内容也在数据库里（`patterns` / `pattern_slots` / `pattern_slot_opts` /
`pattern_drills` / `literals` / `literal_alts`），导出成 `data/grammar/patterns.js`
和 `data/grammar/literal.js`。下面是对应的表字段，改内容请改库。

### 句型（`patterns` + 三个子表）

每个句型都有「骨架 + 可替换的词」，界面上点一下词就重新生成一句完整的话（带假名和中文）——这是「触类旁通」的核心。

| 表.字段 | 说明 |
|---|---|
| `patterns.id` | 唯一标识 |
| `patterns.title` | 句型写法，如 `〜たいです` |
| `patterns.zh` | 中文意思 |
| `patterns.level` | `N5` / `N4` / `N3`（库里有 CHECK 约束） |
| `patterns.howto` | 怎么变形（规则） |
| `patterns.caution` | 容易踩的坑 |
| `patterns.tpl` | 骨架，用 `{槽位名}` 占位 |
| `patterns.tpl_kana` | 骨架的假名版，用 `{槽位名K}` |
| `patterns.tpl_zh` | 骨架的中文版，用 `{槽位名Zh}` |
| `pattern_slots.name` | 槽位名，必须和 `tpl` 里的占位符对应（导出时会检查） |
| `pattern_slots.label` | 界面上显示的名字，如「动词（去掉ます）」 |
| `pattern_slot_opts.v/k/zh` | 槽位的每个选项：日语写法 / 假名 / 中文 |
| `pattern_drills.q` | 举一反三题的题干 |
| `pattern_drills.opt0`~`opt3` | 四个选项 |
| `pattern_drills.ans` | 正确选项的下标 0-3（CHECK 约束） |
| `pattern_drills.why` | 解析 |

### 直译陷阱（`literals` + `literal_alts`）

| 表.字段 | 说明 |
|---|---|
| `literals.id` | 唯一标识 |
| `literals.scene` | 寒暄 / 餐厅 / 购物 / 出行 / 工作 / 闲聊 / 表达 |
| `literals.zh` | 你想说的中文 |
| `literals.bad` | 按中文直译过去的结果 |
| `literals.good` | 自然的说法 |
| `literals.kana` | `good` 的假名 |
| `literals.why` | 为什么 |
| `literal_alts.text` | 其他也可以的说法，一条一行（可空） |

加新条目的 SQL 示例：

```bash
node tools/db.mjs exec "INSERT INTO literals (id,scene,zh,bad,good,kana,why,sort)
  VALUES ('l56','寒暄','慢走','ゆっくり歩いてください','お気をつけて','お気をつけて','送别时的固定说法。',55)"
node tools/db-export.mjs
```

## 阅读模块（文章 + 日常对话）

顶栏「阅读」标签页，两个子页：**文章**（短文）和**日常对话**（带说话人的会话）。
适合碎片时间：每篇 4~6 句，读完标记已读。

### 四层结构

每一行严格四层，从上到下：

| 层 | 内容 | 实现 |
|---|---|---|
| 1 | **假名** —— 正文里汉字词的假名 | `<ruby>` 注音，贴在汉字正上方 |
| 2 | **日语正文** | 汉字 + 假名混排 |
| 3 | **音译** —— 整句罗马音 | 斜体小字 |
| 4 | **中译** | 中文 |

假名、音译、中译三层都能单独关掉（点「假名 / 音译 / 中译」三个开关），
关掉后可以自己先读一遍再打开对答案。点行尾的喇叭朗读单句，「连读」念整篇。

### 表结构

| 表 | 装什么 |
|---|---|
| `articles` | 文章（标题、中文标题、等级、场景分类） |
| `article_lines` | 文章的每一行：`ja` / `furigana` / `romaji` / `zh` |
| `dialogues` | 对话（同上） |
| `dialogue_lines` | 对话的每一行，多一个 `speaker` 说话人 |

`furigana` 存成 JSON 数组 `[{"b":"毎朝","k":"まいあさ"}, ...]`——
`b` 是正文里的原文片段，`k` 是它的假名。

### 假名标注怎么工作

`js/furigana.js` 负责把标注对到正文上，规则：

- 只标**汉字词**，假名本身不标
- 同一个词在句中出现多次，**全部都标**
- 标注片段重叠时**长词优先**（「日本語」不会被「日本」抢走位置）
- 标注的词不在正文里就丢掉，不报错

最后一条和「长词优先」都有单元测试覆盖：`node tools/test-furigana.mjs`。

### 加内容

```bash
node tools/db.mjs exec "INSERT INTO articles (id,title,title_zh,level,scene,sort)
  VALUES ('a-my','私の日記','我的日记','N5','生活',99)"
node tools/db.mjs exec "INSERT INTO article_lines (article_id,ja,furigana,romaji,zh,sort)
  VALUES ('a-my','今日は忙しかったです。','[{\"b\":\"今日\",\"k\":\"きょう\"},{\"b\":\"忙\",\"k\":\"いそが\"}]','kyō wa isogashikatta desu.','今天很忙。',0)"
node tools/db-export.mjs
```

### 批量灌内容

`tools/db-seed-reading.mjs` 从 `db/seed-articles.js` / `db/seed-dialogues.js`
读取并灌库（会先清空这两组表）。它比单条 SQL 严格得多，会检查：
四层字段齐不齐、假名标注的词是否真的在正文里、假名里有没有混进汉字、
正文有没有混进简体字或中文标点。

```bash
node tools/db-seed-reading.mjs --check   # 只校验
node tools/db-seed-reading.mjs           # 校验 + 写入
```

这是**一次性灌数据**用的，内容进了库之后以库为准，改内容直接改库。

## 目录结构

```
index.html            入口（数据脚本清单在 AUTO-DATA 标记之间，自动生成）
manifest.webmanifest  PWA 清单（应用名、图标、独立窗口）
sw.js                 Service Worker（离线缓存，清单在 AUTO-SHELL 标记之间）
css/app.css           样式
js/core.js            状态、存储、词库合并、间隔重复、朗读
js/game.js            配对 / 看图选词 / 看词选图 / 闪卡
js/grammar.js         语法模块（句型换词生成、直译陷阱、混合练习）
js/scene.js           场景识词 + 场景编辑器
js/manage.js          词库管理、图片上传、导入导出
js/furigana.js        假名标注渲染（阅读模块第一层）
js/reading.js         阅读模块（文章 + 日常对话，四层渲染）
js/main.js            首页、导航、设置、安装引导
db/schema.sql         表结构定义（15 张业务表 + meta，共 16 张）
db/ekotoba.db         数据库，唯一数据源
db/seed-articles.js   文章种子数据（db-seed-reading.mjs 用）
db/seed-dialogues.js  对话种子数据
data/decks/*.js       12 个内置词包（由 db-export.mjs 生成，勿手改）
data/scenes.js        4 个内置场景（生成物）
data/grammar/*.js     22 个句型 + 55 条直译陷阱（生成物）
data/reading.js       5 篇文章 + 6 组对话（生成物）
data/custom.js        你的自定义层（不会被导出覆盖）
assets/img/           230 张 OpenMoji 插画 + CREDITS + index.json（离线预热用）
assets/icons/         PWA 图标（由 tools/make-icons.mjs 生成）
assets/custom/        放你自己的图片
tools/db.mjs          数据库查询/修改工具（stats / words / scene / sql / exec）
tools/db-export.mjs   库 → data/*.js（同时同步 index.html 和 sw.js 的清单）
tools/db-import.mjs   一次性迁移：旧的 data/*.js → 库
tools/db-seed-reading.mjs  灌文章/对话内容（带四层校验）
tools/test-furigana.mjs    假名标注渲染的单元测试
tools/test-voice.mjs       朗读模块测试
tools/fetch-images.mjs  按数据库里的引用补下载插画 + 生成 assets/img/index.json
tools/make-icons.mjs  重新生成 PWA 图标
tools/build-single.mjs 打包成 dist/ekotoba-standalone.html（单文件版）
tools/serve.mjs       本地静态服务器（加 --lan 供手机访问）
tools/smoke.mjs       冒烟测试（无头浏览器跑一遍全流程 + 截图，含离线与单文件检查）
tools/shots/          冒烟测试的截图输出，可删
dist/ekotoba-standalone.html  单文件版（可直接发到手机）
```

## 素材与许可

- 插画：**OpenMoji 15.1.0**，CC BY-SA 4.0，© OpenMoji project / HfG Schwäbisch Gmünd，<https://openmoji.org/>
- 字体：使用系统自带日文字体（Yu Gothic / Hiragino / Meiryo 等），没有内嵌字体文件

CC BY-SA 要求：如果你分发这个工具，保留这份署名，并且对插画部分的改动同样以 CC BY-SA 分享。详见 `assets/img/CREDITS.md`。

## 已知限制

- 朗读依赖系统的日语语音包。Windows 10/11 一般自带；没声音的话在「设置 → 时间和语言 → 语音」里加日语。
- 进度和自定义内容存在浏览器本地，清浏览器数据会丢。重要的自定义内容记得导出 `custom.js`。
- OpenMoji 是扁平插画，不是真实照片。想用照片做「场景识词」，用场景编辑器上传自己的图。
- 数据库只在**构建时**用。手机上跑的应用不连数据库，所以改了库必须重新导出 + 重新打包，手机上才会变。
- 学习进度不会跨设备同步（存在各设备本地）。想让多台手机共享进度，需要另加后端。
