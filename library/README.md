# えことば · 分级资料与复用说明

## 数据授权

本目录分级内容及其构建产物 `data/library.js` 是 [OpenJLPT](https://github.com/evanclan/OpenJLPT/tree/cc55e75f14e911fa2ad6eb4d6fdfdf93e8779c40) 的筛选、重排和中文改编版本。分级衍生数据按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供。分发本版数据或其改编版，请保留来源、署名、修改说明和授权，并按相同许可共享改编数据。本说明只覆盖分级数据。原程序、已有课程和 OpenMoji 图片各自的权利归属不变。

- OpenJLPT 贡献者提供语法、日文例句、校订与数据整理。原版声明见 [NOTICE](licenses/NOTICE.md)、[许可证全文](licenses/LICENSE) 及 [数据版本](licenses/meta.json)。本版无上游机构背书。
- 词汇分级来自 [Jonathan Waller 的 JLPT 资料](https://www.tanos.co.uk/jlpt/)（据上游 NOTICE，CC BY）。所有 N5 / N4 标签用于安排学习顺序，均为社区估计。词汇例句按目标词所属级别归类，整句可能含更难的表达。
- 本词表使用经 OpenJLPT 校订、关联的 [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) 数据。版权归 James William Breen 与 Electronic Dictionary Research and Development Group（EDRDG）所有，依 [EDRDG 授权条款](https://www.edrdg.org/edrdg/licence.html) 使用。附 [项目说明](licenses/jmdict.html) 和 [授权文件](licenses/edrdg.html)。未引入 KANJIDIC2 或 KanjiVG 数据表。
- 194 条日文原句来自 [Tatoeba](https://tatoeba.org/)，经 OpenJLPT 选取，原句采用 [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/)。作者与编号在 entries.json 的 examples 中逐条保留，应用中亦可点击署名回到原句。已通过官方 [日语明细](https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences_detailed.tsv.bz2) 按日文原文和编号比对贡献者，排除无署名、语境不合或原文变动的候选。未收录 Tatoeba 英文译文或录音。
- 本次新增中文词义、用法提示、日文例句的中文译文、接续说明本地化、19 条注音补全与 1 条订正。中文为 AI 编写并抽查，尚未经日语教师逐条审校。词义优先展示常见义，不能代替完整多义词典。

## 本地构建

分级内容与原 SQLite 图词库分开维护。只需 Python 3.10+ 及 Node.js，无需安装包。进入 jp-word-match 后运行以下两条命令。

```sh
python tools/library.py
node tools/build-single.mjs
```

entries.json 按稳定 ID 存储中日对照数据，ruby.json 按 Tatoeba ID 存储注音调整。接续用中文转换规则在 tools/library.py。词汇采用汉字表记和读音联合去重，允许同形不同读。373 条例句中有 179 条来自本版语法卡，同一句在不同活动中分开记录。按本版分组，词汇 218 组，语法 31 组，例句 63 组。更改词序或增删内容可能改变组号和组成绩，单题学习记录按 ID 对应。

## 更新上游

维护期间建议每月核对一次。只有下面的候选更新命令需要联网。默认取主分支最新提交，加 `--ref` 和 40 位提交号可指定快照。使用尚不存在的输出目录。

```sh
python tools/library.py --stage ../candidate-review
```

脚本将上游授权文件与存档逐字节核对，授权有变化会中止。对比词条、语法用例及 Tatoeba 作者，结果存入 review.json。检查候选差异，特别是读音、义项、接续和例句变化。审核并补齐变更后，用 candidate.json 更新 entries.json，更新 licenses 中的元数据及署名。按需更新 README 中提交链接，复查 ruby.json，递增 sw.js 缓存版本，再运行离线构建和浏览器测试。脚本不会自行替换当前版本或上传用户数据。

```sh
node tools/test-library.mjs
node tools/test-trip.mjs
node tools/smoke.mjs
```

用固定提交重取数据时，Tatoeba 当前贡献者和原文可能已变动，这时 review.json 需要复核。原有数据库导出流程保留独立的 data/library.js。
