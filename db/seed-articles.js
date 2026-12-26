/* ============================================================
 * 阅读模块种子数据 —— 文章
 * ------------------------------------------------------------
 * 每行四层：furigana（汉字词假名）/ ja（日语正文）/ romaji（音译）/ zh（中译）
 *
 * 每个主题写三个版本（topic 相同，person 不同）：
 *   first  第一人称（私）    —— 讲自己的事，主语常省略
 *   second 第二人称（あなた）  —— 对读者说，多用建议和疑问
 *   third  第三人称（田中さん）—— 讲别人的事，动词和形容词要变形
 *
 * 人称差异要落在句型上，不能只换主语：
 *   一人称：私は〜ます／〜たいです／自分の気持ちを言う
 *   二人称：あなたは〜ますか／〜てみてください／〜ましょう
 *   三人称：田中さんは〜ます／〜と言っていました／〜そうです
 *
 * 用法：node tools/db-seed-reading.mjs
 * 这是「一次性灌数据」用的，内容进了库之后以库为准。
 * ============================================================ */

module.exports = [
  /* ================= 早晨 ================= */
  {
    id: 'a-morning',
    topic: 'morning',
    person: 'first',
    title: '朝のコーヒー',
    titleZh: '早晨的咖啡（我）',
    level: 'N5',
    scene: '生活',
    lines: [
      {
        ja: '毎朝、六時に起きます。',
        furigana: [{ b: '毎朝', k: 'まいあさ' }, { b: '六時', k: 'ろくじ' }, { b: '起', k: 'お' }],
        romaji: 'maiasa, rokuji ni okimasu.',
        zh: '每天早上六点起床。'
      },
      {
        ja: 'まず、コーヒーを一杯飲みます。',
        furigana: [{ b: '一杯', k: 'いっぱい' }, { b: '飲', k: 'の' }],
        romaji: 'mazu, kōhī o ippai nomimasu.',
        zh: '先喝一杯咖啡。'
      },
      {
        ja: '窓を開けて、朝の空気を吸います。',
        furigana: [{ b: '窓', k: 'まど' }, { b: '開', k: 'あ' }, { b: '朝', k: 'あさ' }, { b: '空気', k: 'くうき' }, { b: '吸', k: 'す' }],
        romaji: 'mado o akete, asa no kūki o suimasu.',
        zh: '打开窗户，呼吸早晨的空气。'
      },
      {
        ja: '鳥の声を聞きながら、新聞を読みます。',
        furigana: [{ b: '鳥', k: 'とり' }, { b: '声', k: 'こえ' }, { b: '聞', k: 'き' }, { b: '新聞', k: 'しんぶん' }, { b: '読', k: 'よ' }],
        romaji: 'tori no koe o kikinagara, shinbun o yomimasu.',
        zh: '一边听鸟叫一边看报纸。'
      },
      {
        ja: '今日もいい天気ですね。',
        furigana: [{ b: '今日', k: 'きょう' }, { b: '天気', k: 'てんき' }],
        romaji: 'kyō mo ii tenki desu ne.',
        zh: '今天也是好天气呢。'
      },
      {
        ja: '朝ごはんは、パンと卵です。',
        furigana: [{ b: '朝', k: 'あさ' }, { b: '卵', k: 'たまご' }],
        romaji: 'asagohan wa, pan to tamago desu.',
        zh: '早饭是面包和鸡蛋。'
      },
      {
        ja: '食べ終わったら、歯を磨きます。',
        furigana: [{ b: '食', k: 'た' }, { b: '終', k: 'お' }, { b: '歯', k: 'は' }, { b: '磨', k: 'み' }],
        romaji: 'tabeowattara, ha o migakimasu.',
        zh: '吃完以后刷牙。'
      },
      {
        ja: '八時までに家を出ます。',
        furigana: [{ b: '八時', k: 'はちじ' }, { b: '家', k: 'いえ' }, { b: '出', k: 'で' }],
        romaji: 'hachiji made ni ie o demasu.',
        zh: '八点之前出门。'
      },
      {
        ja: 'この時間が一日で一番好きです。',
        furigana: [{ b: '時間', k: 'じかん' }, { b: '一日', k: 'いちにち' }, { b: '一番', k: 'いちばん' }, { b: '好', k: 'す' }],
        romaji: 'kono jikan ga ichinichi de ichiban suki desu.',
        zh: '这段时间是一天里我最喜欢的。'
      },
      {
        ja: '明日も早く起きたいです。',
        furigana: [{ b: '明日', k: 'あした' }, { b: '早', k: 'はや' }, { b: '起', k: 'お' }],
        romaji: 'ashita mo hayaku okitai desu.',
        zh: '明天也想早点起床。'
      }
    ]
  },
  {
    id: 'a-morning-2',
    topic: 'morning',
    person: 'second',
    title: 'あなたの朝',
    titleZh: '你的早晨（你）',
    level: 'N5',
    scene: '生活',
    lines: [
      {
        ja: 'あなたは毎朝、何時に起きますか。',
        furigana: [{ b: '毎朝', k: 'まいあさ' }, { b: '何時', k: 'なんじ' }, { b: '起', k: 'お' }],
        romaji: 'anata wa maiasa, nanji ni okimasu ka.',
        zh: '你每天早上几点起床？'
      },
      {
        ja: '早起きは気持ちいいですよ。',
        furigana: [{ b: '早起', k: 'はやお' }, { b: '気持', k: 'きも' }],
        romaji: 'hayaoki wa kimochi ii desu yo.',
        zh: '早起很舒服哦。'
      },
      {
        ja: 'まずは窓を開けてみてください。',
        furigana: [{ b: '窓', k: 'まど' }, { b: '開', k: 'あ' }],
        romaji: 'mazu wa mado o akete mite kudasai.',
        zh: '先试着打开窗户看看。'
      },
      {
        ja: '朝の空気はとても新鮮です。',
        furigana: [{ b: '朝', k: 'あさ' }, { b: '空気', k: 'くうき' }, { b: '新鮮', k: 'しんせん' }],
        romaji: 'asa no kūki wa totemo shinsen desu.',
        zh: '早晨的空气非常新鲜。'
      },
      {
        ja: 'コーヒーを一杯飲むと、目が覚めます。',
        furigana: [{ b: '一杯', k: 'いっぱい' }, { b: '飲', k: 'の' }, { b: '目', k: 'め' }, { b: '覚', k: 'さ' }],
        romaji: 'kōhī o ippai nomu to, me ga samemasu.',
        zh: '喝一杯咖啡，眼睛就醒了。'
      },
      {
        ja: '朝ごはんはしっかり食べましょう。',
        furigana: [{ b: '朝', k: 'あさ' }, { b: '食', k: 'た' }],
        romaji: 'asagohan wa shikkari tabemashō.',
        zh: '早饭要好好吃。'
      },
      {
        ja: '食べない日は、昼にお腹が空きます。',
        furigana: [{ b: '食', k: 'た' }, { b: '日', k: 'ひ' }, { b: '昼', k: 'ひる' }, { b: '腹', k: 'なか' }, { b: '空', k: 'す' }],
        romaji: 'tabenai hi wa, hiru ni onaka ga sukimasu.',
        zh: '不吃早饭的日子，中午会饿。'
      },
      {
        ja: '出かける前に、天気を確認しましょう。',
        furigana: [{ b: '出', k: 'で' }, { b: '前', k: 'まえ' }, { b: '天気', k: 'てんき' }, { b: '確認', k: 'かくにん' }],
        romaji: 'dekakeru mae ni, tenki o kakunin shimashō.',
        zh: '出门前确认一下天气吧。'
      },
      {
        ja: 'あなたの朝は、どんな朝ですか。',
        furigana: [{ b: '朝', k: 'あさ' }],
        romaji: 'anata no asa wa, donna asa desu ka.',
        zh: '你的早晨，是怎样的早晨呢？'
      }
    ]
  },
  {
    id: 'a-morning-3',
    topic: 'morning',
    person: 'third',
    title: '田中さんの朝',
    titleZh: '田中的早晨（他）',
    level: 'N5',
    scene: '生活',
    lines: [
      {
        ja: '田中さんは毎朝、六時に起きます。',
        furigana: [{ b: '田中', k: 'たなか' }, { b: '毎朝', k: 'まいあさ' }, { b: '六時', k: 'ろくじ' }, { b: '起', k: 'お' }],
        romaji: 'Tanaka-san wa maiasa, rokuji ni okimasu.',
        zh: '田中每天早上六点起床。'
      },
      {
        ja: '彼はまず、コーヒーを一杯飲みます。',
        furigana: [{ b: '彼', k: 'かれ' }, { b: '一杯', k: 'いっぱい' }, { b: '飲', k: 'の' }],
        romaji: 'kare wa mazu, kōhī o ippai nomimasu.',
        zh: '他先喝一杯咖啡。'
      },
      {
        ja: 'それから、窓を開けて空気を吸います。',
        furigana: [{ b: '窓', k: 'まど' }, { b: '開', k: 'あ' }, { b: '空気', k: 'くうき' }, { b: '吸', k: 'す' }],
        romaji: 'sorekara, mado o akete kūki o suimasu.',
        zh: '然后打开窗户呼吸空气。'
      },
      {
        ja: '田中さんは新聞を読みません。',
        furigana: [{ b: '田中', k: 'たなか' }, { b: '新聞', k: 'しんぶん' }, { b: '読', k: 'よ' }],
        romaji: 'Tanaka-san wa shinbun o yomimasen.',
        zh: '田中不看报纸。'
      },
      {
        ja: '代わりに、スマートフォンでニュースを見ます。',
        furigana: [{ b: '代', k: 'か' }, { b: '見', k: 'み' }],
        romaji: 'kawari ni, sumātofon de nyūsu o mimasu.',
        zh: '而是用智能手机看新闻。'
      },
      {
        ja: '朝ごはんは、いつもパンと卵です。',
        furigana: [{ b: '朝', k: 'あさ' }, { b: '卵', k: 'たまご' }],
        romaji: 'asagohan wa, itsumo pan to tamago desu.',
        zh: '早饭总是面包和鸡蛋。'
      },
      {
        ja: '彼は朝が苦手だと言っていました。',
        furigana: [{ b: '彼', k: 'かれ' }, { b: '朝', k: 'あさ' }, { b: '苦手', k: 'にがて' }, { b: '言', k: 'い' }],
        romaji: 'kare wa asa ga nigate da to itte imashita.',
        zh: '他说过自己早上起不来。'
      },
      {
        ja: 'でも、毎日早起きしています。',
        furigana: [{ b: '毎日', k: 'まいにち' }, { b: '早起', k: 'はやお' }],
        romaji: 'demo, mainichi hayaoki shite imasu.',
        zh: '但是每天都早起。'
      },
      {
        ja: '八時までに家を出て、会社へ行きます。',
        furigana: [{ b: '八時', k: 'はちじ' }, { b: '家', k: 'いえ' }, { b: '出', k: 'で' }, { b: '会社', k: 'かいしゃ' }, { b: '行', k: 'い' }],
        romaji: 'hachiji made ni ie o dete, kaisha e ikimasu.',
        zh: '八点前出门去公司。'
      },
      {
        ja: '田中さんの朝は、とても規則正しいです。',
        furigana: [{ b: '田中', k: 'たなか' }, { b: '朝', k: 'あさ' }, { b: '規則正', k: 'きそくただ' }],
        romaji: 'Tanaka-san no asa wa, totemo kisoku tadashii desu.',
        zh: '田中的早晨非常规律。'
      }
    ]
  },

  /* ================= 电车 ================= */
  {
    id: 'a-train',
    topic: 'train',
    person: 'first',
    title: '電車の中',
    titleZh: '电车上（我）',
    level: 'N5',
    scene: '出行',
    lines: [
      {
        ja: '毎朝、電車で会社へ行きます。',
        furigana: [{ b: '毎朝', k: 'まいあさ' }, { b: '電車', k: 'でんしゃ' }, { b: '会社', k: 'かいしゃ' }, { b: '行', k: 'い' }],
        romaji: 'maiasa, densha de kaisha e ikimasu.',
        zh: '每天早上坐电车去公司。'
      },
      {
        ja: '駅はいつも混んでいます。',
        furigana: [{ b: '駅', k: 'えき' }, { b: '混', k: 'こ' }],
        romaji: 'eki wa itsumo konde imasu.',
        zh: '车站总是很挤。'
      },
      {
        ja: '今日は少し早く出ました。',
        furigana: [{ b: '今日', k: 'きょう' }, { b: '少', k: 'すこ' }, { b: '早', k: 'はや' }, { b: '出', k: 'で' }],
        romaji: 'kyō wa sukoshi hayaku demashita.',
        zh: '今天稍微早一点出门了。'
      },
      {
        ja: 'それで、座れました。',
        furigana: [{ b: '座', k: 'すわ' }],
        romaji: 'sorede, suwaremashita.',
        zh: '所以坐到了座位。'
      },
      {
        ja: '車内は静かでした。',
        furigana: [{ b: '車内', k: 'しゃない' }, { b: '静', k: 'しず' }],
        romaji: 'shanai wa shizuka deshita.',
        zh: '车厢里很安静。'
      },
      {
        ja: '隣の人が本を読んでいます。',
        furigana: [{ b: '隣', k: 'となり' }, { b: '人', k: 'ひと' }, { b: '本', k: 'ほん' }, { b: '読', k: 'よ' }],
        romaji: 'tonari no hito ga hon o yonde imasu.',
        zh: '旁边的人在看书。'
      },
      {
        ja: '私は音楽を聞きながら、窓の外を見ます。',
        furigana: [{ b: '私', k: 'わたし' }, { b: '音楽', k: 'おんがく' }, { b: '聞', k: 'き' }, { b: '窓', k: 'まど' }, { b: '外', k: 'そと' }, { b: '見', k: 'み' }],
        romaji: 'watashi wa ongaku o kikinagara, mado no soto o mimasu.',
        zh: '我一边听音乐一边看窗外。'
      },
      {
        ja: '窓の外に、町が見えます。',
        furigana: [{ b: '窓', k: 'まど' }, { b: '外', k: 'そと' }, { b: '町', k: 'まち' }, { b: '見', k: 'み' }],
        romaji: 'mado no soto ni, machi ga miemasu.',
        zh: '窗外能看见城镇。'
      },
      {
        ja: 'あと二十分で会社につきます。',
        furigana: [{ b: '二十分', k: 'にじっぷん' }, { b: '会社', k: 'かいしゃ' }],
        romaji: 'ato nijuppun de kaisha ni tsukimasu.',
        zh: '再过二十分钟就到公司。'
      },
      {
        ja: 'この時間が少し好きです。',
        furigana: [{ b: '時間', k: 'じかん' }, { b: '少', k: 'すこ' }, { b: '好', k: 'す' }],
        romaji: 'kono jikan ga sukoshi suki desu.',
        zh: '我有点喜欢这段时间。'
      }
    ]
  },
  {
    id: 'a-train-2',
    topic: 'train',
    person: 'second',
    title: '電車に乗る前に',
    titleZh: '坐电车之前（你）',
    level: 'N5',
    scene: '出行',
    lines: [
      {
        ja: 'あなたは電車で通勤していますか。',
        furigana: [{ b: '電車', k: 'でんしゃ' }, { b: '通勤', k: 'つうきん' }],
        romaji: 'anata wa densha de tsūkin shite imasu ka.',
        zh: '你坐电车通勤吗？'
      },
      {
        ja: '朝の電車はとても混みます。',
        furigana: [{ b: '朝', k: 'あさ' }, { b: '電車', k: 'でんしゃ' }, { b: '混', k: 'こ' }],
        romaji: 'asa no densha wa totemo komimasu.',
        zh: '早上的电车非常挤。'
      },
      {
        ja: '少し早く家を出てみてください。',
        furigana: [{ b: '少', k: 'すこ' }, { b: '早', k: 'はや' }, { b: '家', k: 'いえ' }, { b: '出', k: 'で' }],
        romaji: 'sukoshi hayaku ie o dete mite kudasai.',
        zh: '试着早一点出门看看。'
      },
      {
        ja: '早ければ、座れるかもしれません。',
        furigana: [{ b: '早', k: 'はや' }, { b: '座', k: 'すわ' }],
        romaji: 'hayakereba, suwareru kamoshiremasen.',
        zh: '早的话，也许能坐到座位。'
      },
      {
        ja: 'ホームでは、黄色い線の内側に並びます。',
        furigana: [{ b: '黄色', k: 'きいろ' }, { b: '線', k: 'せん' }, { b: '内側', k: 'うちがわ' }, { b: '並', k: 'なら' }],
        romaji: 'hōmu de wa, kiiroi sen no uchigawa ni narabimasu.',
        zh: '在站台上，要排在黄线内侧。'
      },
      {
        ja: '降りる人が先です。',
        furigana: [{ b: '降', k: 'お' }, { b: '人', k: 'ひと' }, { b: '先', k: 'さき' }],
        romaji: 'oriru hito ga saki desu.',
        zh: '下车的人优先。'
      },
      {
        ja: '車内では静かにしましょう。',
        furigana: [{ b: '車内', k: 'しゃない' }, { b: '静', k: 'しず' }],
        romaji: 'shanai de wa shizuka ni shimashō.',
        zh: '在车厢里要保持安静。'
      },
      {
        ja: '電話はマナーモードにしてください。',
        furigana: [{ b: '電話', k: 'でんわ' }],
        romaji: 'denwa wa manā mōdo ni shite kudasai.',
        zh: '请把手机调成静音模式。'
      },
      {
        ja: 'あなたの通勤は、いかがですか。',
        furigana: [{ b: '通勤', k: 'つうきん' }],
        romaji: 'anata no tsūkin wa, ikaga desu ka.',
        zh: '你的通勤怎么样？'
      }
    ]
  },
  {
    id: 'a-train-3',
    topic: 'train',
    person: 'third',
    title: '佐藤さんの通勤',
    titleZh: '佐藤的通勤（她）',
    level: 'N4',
    scene: '出行',
    lines: [
      {
        ja: '佐藤さんは、電車で会社へ通勤しています。',
        furigana: [{ b: '佐藤', k: 'さとう' }, { b: '電車', k: 'でんしゃ' }, { b: '会社', k: 'かいしゃ' }, { b: '通勤', k: 'つうきん' }],
        romaji: 'Satō-san wa, densha de kaisha e tsūkin shite imasu.',
        zh: '佐藤坐电车去公司上班。'
      },
      {
        ja: '彼女は毎朝、七時半の電車に乗ります。',
        furigana: [{ b: '彼女', k: 'かのじょ' }, { b: '毎朝', k: 'まいあさ' }, { b: '七時半', k: 'しちじはん' }, { b: '電車', k: 'でんしゃ' }, { b: '乗', k: 'の' }],
        romaji: 'kanojo wa maiasa, shichijihan no densha ni norimasu.',
        zh: '她每天早上坐七点半的电车。'
      },
      {
        ja: 'その電車は、いつも混んでいます。',
        furigana: [{ b: '電車', k: 'でんしゃ' }, { b: '混', k: 'こ' }],
        romaji: 'sono densha wa, itsumo konde imasu.',
        zh: '那趟电车总是很挤。'
      },
      {
        ja: '佐藤さんは、毎日、車内で本を読みます。',
        furigana: [{ b: '佐藤', k: 'さとう' }, { b: '毎日', k: 'まいにち' }, { b: '車内', k: 'しゃない' }, { b: '本', k: 'ほん' }, { b: '読', k: 'よ' }],
        romaji: 'Satō-san wa, mainichi, shanai de hon o yomimasu.',
        zh: '佐藤每天在车厢里看书。'
      },
      {
        ja: '一か月に三冊くらい読みます。',
        furigana: [{ b: '一', k: 'いっ' }, { b: '月', k: 'かげつ' }, { b: '三冊', k: 'さんさつ' }, { b: '読', k: 'よ' }],
        romaji: 'ikkagetsu ni sansatsu kurai yomimasu.',
        zh: '一个月读三本左右。'
      },
      {
        ja: '彼女は本が大好きだと言っています。',
        furigana: [{ b: '彼女', k: 'かのじょ' }, { b: '本', k: 'ほん' }, { b: '大好', k: 'だいす' }, { b: '言', k: 'い' }],
        romaji: 'kanojo wa hon ga daisuki da to itte imasu.',
        zh: '她说自己非常喜欢书。'
      },
      {
        ja: '電車の中は、佐藤さんにとって読書タイムです。',
        furigana: [{ b: '電車', k: 'でんしゃ' }, { b: '中', k: 'なか' }, { b: '佐藤', k: 'さとう' }, { b: '読書', k: 'どくしょ' }],
        romaji: 'densha no naka wa, Satō-san ni totte dokusho taimu desu.',
        zh: '电车里，对佐藤来说就是读书时间。'
      },
      {
        ja: '会社まで、あと四十分かかります。',
        furigana: [{ b: '会社', k: 'かいしゃ' }, { b: '四十分', k: 'よんじっぷん' }],
        romaji: 'kaisha made, ato yonjuppun kakarimasu.',
        zh: '到公司还要四十分钟。'
      },
      {
        ja: '彼女は、この時間を大切にしています。',
        furigana: [{ b: '彼女', k: 'かのじょ' }, { b: '時間', k: 'じかん' }, { b: '大切', k: 'たいせつ' }],
        romaji: 'kanojo wa, kono jikan o taisetsu ni shite imasu.',
        zh: '她很珍惜这段时间。'
      }
    ]
  },

  /* ================= 便利店 ================= */
  {
    id: 'a-convenience',
    topic: 'convenience',
    person: 'first',
    title: 'コンビニで',
    titleZh: '在便利店（我）',
    level: 'N5',
    scene: '饮食',
    lines: [
      {
        ja: '昼休みにコンビニへ行きます。',
        furigana: [{ b: '昼休', k: 'ひるやす' }, { b: '行', k: 'い' }],
        romaji: 'hiruyasumi ni konbini e ikimasu.',
        zh: '午休时去便利店。'
      },
      {
        ja: 'おにぎりとお茶を買います。',
        furigana: [{ b: '茶', k: 'ちゃ' }, { b: '買', k: 'か' }],
        romaji: 'onigiri to ocha o kaimasu.',
        zh: '买饭团和茶。'
      },
      {
        ja: '店員さんが「いらっしゃいませ」と言いました。',
        furigana: [{ b: '店員', k: 'てんいん' }, { b: '言', k: 'い' }],
        romaji: 'ten\'in-san ga "irasshaimase" to iimashita.',
        zh: '店员说了「欢迎光临」。'
      },
      {
        ja: '「袋はいりますか」と聞かれました。',
        furigana: [{ b: '袋', k: 'ふくろ' }, { b: '聞', k: 'き' }],
        romaji: '"fukuro wa irimasu ka" to kikaremashita.',
        zh: '被问到「要袋子吗」。'
      },
      {
        ja: '「いいえ、大丈夫です」と答えました。',
        furigana: [{ b: '大丈夫', k: 'だいじょうぶ' }, { b: '答', k: 'こた' }],
        romaji: '"iie, daijōbu desu" to kotaemashita.',
        zh: '我回答「不用了，没关系」。'
      },
      {
        ja: 'コンビニには、いろいろな食べ物があります。',
        furigana: [{ b: '食', k: 'た' }, { b: '物', k: 'もの' }],
        romaji: 'konbini ni wa, iroirona tabemono ga arimasu.',
        zh: '便利店里有各种各样的食物。'
      },
      {
        ja: '私はいつも同じものを選びます。',
        furigana: [{ b: '私', k: 'わたし' }, { b: '同', k: 'おな' }, { b: '選', k: 'えら' }],
        romaji: 'watashi wa itsumo onaji mono o erabimasu.',
        zh: '我总是选同样的东西。'
      },
      {
        ja: 'でも、新しい商品も時々買います。',
        furigana: [{ b: '新', k: 'あたら' }, { b: '商品', k: 'しょうひん' }, { b: '時々', k: 'ときどき' }, { b: '買', k: 'か' }],
        romaji: 'demo, atarashii shōhin mo tokidoki kaimasu.',
        zh: '不过偶尔也买新商品。'
      },
      {
        ja: '店員さんは「ありがとうございました」と言いました。',
        furigana: [{ b: '店員', k: 'てんいん' }, { b: '言', k: 'い' }],
        romaji: 'ten\'in-san wa "arigatō gozaimashita" to iimashita.',
        zh: '店员说了「谢谢惠顾」。'
      },
      {
        ja: 'コンビニは、私にとって小さな宝箱です。',
        furigana: [{ b: '私', k: 'わたし' }, { b: '小', k: 'ちい' }, { b: '宝箱', k: 'たからばこ' }],
        romaji: 'konbini wa, watashi ni totte chiisana takarabako desu.',
        zh: '便利店对我来说是个小宝箱。'
      }
    ]
  },

  /* ================= 周末 ================= */
  {
    id: 'a-weekend',
    topic: 'weekend',
    person: 'first',
    title: '週末の予定',
    titleZh: '周末的安排（我）',
    level: 'N4',
    scene: '生活',
    lines: [
      {
        ja: '今週末は友達と映画を見に行きます。',
        furigana: [{ b: '今週末', k: 'こんしゅうまつ' }, { b: '友達', k: 'ともだち' }, { b: '映画', k: 'えいが' }, { b: '見', k: 'み' }, { b: '行', k: 'い' }],
        romaji: 'konshūmatsu wa tomodachi to eiga o mi ni ikimasu.',
        zh: '这周末和朋友去看电影。'
      },
      {
        ja: '映画の後で、近くのカフェでお茶をします。',
        furigana: [{ b: '映画', k: 'えいが' }, { b: '後', k: 'あと' }, { b: '近', k: 'ちか' }, { b: '茶', k: 'ちゃ' }],
        romaji: 'eiga no ato de, chikaku no kafe de ocha o shimasu.',
        zh: '看完电影，在附近的咖啡馆喝茶。'
      },
      {
        ja: '天気が悪かったら、家で本を読みます。',
        furigana: [{ b: '天気', k: 'てんき' }, { b: '悪', k: 'わる' }, { b: '家', k: 'いえ' }, { b: '本', k: 'ほん' }, { b: '読', k: 'よ' }],
        romaji: 'tenki ga warukattara, ie de hon o yomimasu.',
        zh: '天气不好的话，就在家看书。'
      },
      {
        ja: 'どちらでも、ゆっくり休めれば嬉しいです。',
        furigana: [{ b: '休', k: 'やす' }, { b: '嬉', k: 'うれ' }],
        romaji: 'dochira demo, yukkuri yasumereba ureshii desu.',
        zh: '不管哪种，只要能好好休息就很开心。'
      },
      {
        ja: '土曜日の朝は、ゆっくり寝ます。',
        furigana: [{ b: '土曜日', k: 'どようび' }, { b: '朝', k: 'あさ' }, { b: '寝', k: 'ね' }],
        romaji: 'doyōbi no asa wa, yukkuri nemasu.',
        zh: '周六早上要睡个懒觉。'
      },
      {
        ja: '平日は毎日六時に起きていますから。',
        furigana: [{ b: '平日', k: 'へいじつ' }, { b: '毎日', k: 'まいにち' }, { b: '六時', k: 'ろくじ' }, { b: '起', k: 'お' }],
        romaji: 'heijitsu wa mainichi rokuji ni okite imasu kara.',
        zh: '因为工作日每天都是六点起床。'
      },
      {
        ja: '日曜日は、掃除と洗濯をします。',
        furigana: [{ b: '日曜日', k: 'にちようび' }, { b: '掃除', k: 'そうじ' }, { b: '洗濯', k: 'せんたく' }],
        romaji: 'nichiyōbi wa, sōji to sentaku o shimasu.',
        zh: '周日要打扫和洗衣服。'
      },
      {
        ja: '夜は家族と晩ごはんを食べます。',
        furigana: [{ b: '夜', k: 'よる' }, { b: '家族', k: 'かぞく' }, { b: '晩', k: 'ばん' }, { b: '食', k: 'た' }],
        romaji: 'yoru wa kazoku to bangohan o tabemasu.',
        zh: '晚上和家人吃晚饭。'
      },
      {
        ja: '週末は短いですが、とても大切です。',
        furigana: [{ b: '週末', k: 'しゅうまつ' }, { b: '短', k: 'みじか' }, { b: '大切', k: 'たいせつ' }],
        romaji: 'shūmatsu wa mijikai desu ga, totemo taisetsu desu.',
        zh: '周末虽然短，但非常重要。'
      },
      {
        ja: '来週も、楽しみにしています。',
        furigana: [{ b: '来週', k: 'らいしゅう' }, { b: '楽', k: 'たの' }],
        romaji: 'raishū mo, tanoshimi ni shite imasu.',
        zh: '下周也很期待。'
      }
    ]
  },
  {
    id: 'a-weekend-2',
    topic: 'weekend',
    person: 'second',
    title: 'あなたの週末',
    titleZh: '你的周末（你）',
    level: 'N4',
    scene: '生活',
    lines: [
      {
        ja: 'あなたは週末、何をしますか。',
        furigana: [{ b: '週末', k: 'しゅうまつ' }, { b: '何', k: 'なん' }],
        romaji: 'anata wa shūmatsu, nani o shimasu ka.',
        zh: '你周末做什么？'
      },
      {
        ja: '金曜日の夜は、ゆっくりしてください。',
        furigana: [{ b: '金曜日', k: 'きんようび' }, { b: '夜', k: 'よる' }],
        romaji: 'kin\'yōbi no yoru wa, yukkuri shite kudasai.',
        zh: '周五晚上请好好休息。'
      },
      {
        ja: '一週間の疲れを取るのは、大事なことです。',
        furigana: [{ b: '一週間', k: 'いっしゅうかん' }, { b: '疲', k: 'つか' }, { b: '取', k: 'と' }, { b: '大事', k: 'だいじ' }],
        romaji: 'isshūkan no tsukare o toru no wa, daiji na koto desu.',
        zh: '消除一周的疲劳很重要。'
      },
      {
        ja: '土曜日は、どこかへ出かけてみませんか。',
        furigana: [{ b: '土曜日', k: 'どようび' }, { b: '出', k: 'で' }],
        romaji: 'doyōbi wa, dokoka e dekakete mimasen ka.',
        zh: '周六要不要去哪里走走？'
      },
      {
        ja: '新しい場所を歩くと、いい刺激になります。',
        furigana: [{ b: '新', k: 'あたら' }, { b: '場所', k: 'ばしょ' }, { b: '歩', k: 'ある' }, { b: '刺激', k: 'しげき' }],
        romaji: 'atarashii basho o aruku to, ii shigeki ni narimasu.',
        zh: '去新的地方走走，是个很好的刺激。'
      },
      {
        ja: '天気が悪かったら、家でゆっくりしましょう。',
        furigana: [{ b: '天気', k: 'てんき' }, { b: '悪', k: 'わる' }, { b: '家', k: 'いえ' }],
        romaji: 'tenki ga warukattara, ie de yukkuri shimashō.',
        zh: '天气不好的话，就在家好好休息。'
      },
      {
        ja: '映画を見るのも、いいですね。',
        furigana: [{ b: '映画', k: 'えいが' }, { b: '見', k: 'み' }],
        romaji: 'eiga o miru no mo, ii desu ne.',
        zh: '看电影也不错呢。'
      },
      {
        ja: 'あなたは、どんな週末が好きですか。',
        furigana: [{ b: '週末', k: 'しゅうまつ' }, { b: '好', k: 'す' }],
        romaji: 'anata wa, donna shūmatsu ga suki desu ka.',
        zh: '你喜欢什么样的周末？'
      }
    ]
  },

  /* ================= 季节 ================= */
  {
    id: 'a-seasons',
    topic: 'seasons',
    person: 'first',
    title: '日本の季節',
    titleZh: '日本的季节（我）',
    level: 'N4',
    scene: '文化',
    lines: [
      {
        ja: '日本には四つの季節があります。',
        furigana: [{ b: '日本', k: 'にほん' }, { b: '四', k: 'よっ' }, { b: '季節', k: 'きせつ' }],
        romaji: 'nihon ni wa yottsu no kisetsu ga arimasu.',
        zh: '日本有四个季节。'
      },
      {
        ja: '春は桜が咲いて、とてもきれいです。',
        furigana: [{ b: '春', k: 'はる' }, { b: '桜', k: 'さくら' }, { b: '咲', k: 'さ' }],
        romaji: 'haru wa sakura ga saite, totemo kirei desu.',
        zh: '春天樱花开了，非常漂亮。'
      },
      {
        ja: '夏は暑くて、海へ行きたくなります。',
        furigana: [{ b: '夏', k: 'なつ' }, { b: '暑', k: 'あつ' }, { b: '海', k: 'うみ' }, { b: '行', k: 'い' }],
        romaji: 'natsu wa atsukute, umi e ikitaku narimasu.',
        zh: '夏天很热，会想去海边。'
      },
      {
        ja: '秋は紅葉がきれいで、食べ物も美味しいです。',
        furigana: [{ b: '秋', k: 'あき' }, { b: '紅葉', k: 'こうよう' }, { b: '食べ物', k: 'たべもの' }, { b: '美味', k: 'おい' }],
        romaji: 'aki wa kōyō ga kirei de, tabemono mo oishii desu.',
        zh: '秋天红叶很美，食物也好吃。'
      },
      {
        ja: '冬は雪が降って、静かになります。',
        furigana: [{ b: '冬', k: 'ふゆ' }, { b: '雪', k: 'ゆき' }, { b: '降', k: 'ふ' }, { b: '静', k: 'しず' }],
        romaji: 'fuyu wa yuki ga futte, shizuka ni narimasu.',
        zh: '冬天下雪，变得很安静。'
      },
      {
        ja: '私は春が一番好きです。',
        furigana: [{ b: '私', k: 'わたし' }, { b: '春', k: 'はる' }, { b: '一番', k: 'いちばん' }, { b: '好', k: 'す' }],
        romaji: 'watashi wa haru ga ichiban suki desu.',
        zh: '我最喜欢春天。'
      },
      {
        ja: '桜の花見は、日本の大切な行事です。',
        furigana: [{ b: '桜', k: 'さくら' }, { b: '花見', k: 'はなみ' }, { b: '日本', k: 'にほん' }, { b: '大切', k: 'たいせつ' }, { b: '行事', k: 'ぎょうじ' }],
        romaji: 'sakura no hanami wa, nihon no taisetsu na gyōji desu.',
        zh: '赏樱是日本重要的活动。'
      },
      {
        ja: '夏は花火大会に行きます。',
        furigana: [{ b: '夏', k: 'なつ' }, { b: '花火', k: 'はなび' }, { b: '大会', k: 'たいかい' }, { b: '行', k: 'い' }],
        romaji: 'natsu wa hanabi taikai ni ikimasu.',
        zh: '夏天去看烟花大会。'
      },
      {
        ja: '秋は新しい本を読み始めます。',
        furigana: [{ b: '秋', k: 'あき' }, { b: '新', k: 'あたら' }, { b: '本', k: 'ほん' }, { b: '読', k: 'よ' }, { b: '始', k: 'はじ' }],
        romaji: 'aki wa atarashii hon o yomihajimemasu.',
        zh: '秋天开始读新书。'
      },
      {
        ja: '冬は温泉に行きたいです。',
        furigana: [{ b: '冬', k: 'ふゆ' }, { b: '温泉', k: 'おんせん' }, { b: '行', k: 'い' }],
        romaji: 'fuyu wa onsen ni ikitai desu.',
        zh: '冬天想去泡温泉。'
      },
      {
        ja: '季節が変わると、気持ちも変わります。',
        furigana: [{ b: '季節', k: 'きせつ' }, { b: '変', k: 'か' }, { b: '気持', k: 'きも' }],
        romaji: 'kisetsu ga kawaru to, kimochi mo kawarimasu.',
        zh: '季节一变，心情也跟着变。'
      }
    ]
  }
];

module.exports.push(
  {
    "id":"a-cat","title":"白い猫","titleZh":"白猫","level":"N5","scene":"生活","person":"first","topic":"cat",
    "lines": [
      {"ja":"家の前に白い猫がいます。","furigana":[{"b":"家","k":"いえ"},{"b":"前","k":"まえ"},{"b":"白","k":"しろ"},{"b":"猫","k":"ねこ"}],"romaji":"ie no mae ni shiroi neko ga imasu.","zh":"家门前有一只白猫。"},
      {"ja":"耳だけ黒いです。","furigana":[{"b":"耳","k":"みみ"},{"b":"黒","k":"くろ"}],"romaji":"mimi dake kuroi desu.","zh":"只有耳朵是黑的。"},
      {"ja":"私は「クロ」と呼びます。","furigana":[{"b":"私","k":"わたし"},{"b":"呼","k":"よ"}],"romaji":"watashi wa Kuro to yobimasu.","zh":"我叫它“小黑”。"},
      {"ja":"でも、猫はこちらを見ません。","furigana":[{"b":"猫","k":"ねこ"},{"b":"見","k":"み"}],"romaji":"demo, neko wa kochira o mimasen.","zh":"可是猫不往我这边看。"},
      {"ja":"「シロ」と呼ぶと、すぐに来ます。","furigana":[{"b":"呼","k":"よ"},{"b":"来","k":"き"}],"romaji":"Shiro to yobu to, sugu ni kimasu.","zh":"一叫“小白”，它就马上跑过来。"}
    ]
  },
  {
    "id":"a-lunch","title":"二つのお弁当","titleZh":"两份便当","level":"N5","scene":"饮食","person":"first","topic":"lunch",
    "lines": [
      {"ja":"今朝、お弁当を二つ作りました。","furigana":[{"b":"今朝","k":"けさ"},{"b":"弁当","k":"べんとう"},{"b":"二","k":"ふた"},{"b":"作","k":"つく"}],"romaji":"kesa, obentō o futatsu tsukurimashita.","zh":"今天早上我做了两份便当。"},
      {"ja":"赤い箱は妹のです。","furigana":[{"b":"赤","k":"あか"},{"b":"箱","k":"はこ"},{"b":"妹","k":"いもうと"}],"romaji":"akai hako wa imōto no desu.","zh":"红盒子是妹妹的。"},
      {"ja":"青い箱は私のです。","furigana":[{"b":"青","k":"あお"},{"b":"箱","k":"はこ"},{"b":"私","k":"わたし"}],"romaji":"aoi hako wa watashi no desu.","zh":"蓝盒子是我的。"},
      {"ja":"昼にかばんを開けました。","furigana":[{"b":"昼","k":"ひる"},{"b":"開","k":"あ"}],"romaji":"hiru ni kaban o akemashita.","zh":"中午我打开了包。"},
      {"ja":"中には赤い箱がありました。","furigana":[{"b":"中","k":"なか"},{"b":"赤","k":"あか"},{"b":"箱","k":"はこ"}],"romaji":"naka ni wa akai hako ga arimashita.","zh":"里面装的是红盒子。"}
    ]
  },
  {
    "id":"a-postcard","title":"海の絵はがき","titleZh":"海景明信片","level":"N5","scene":"旅行","person":"first","topic":"postcard",
    "lines": [
      {"ja":"今、海の近くにいます。","furigana":[{"b":"今","k":"いま"},{"b":"海","k":"うみ"},{"b":"近","k":"ちか"}],"romaji":"ima, umi no chikaku ni imasu.","zh":"我现在在海边。"},
      {"ja":"駅で絵はがきを買いました。","furigana":[{"b":"駅","k":"えき"},{"b":"絵","k":"え"},{"b":"買","k":"か"}],"romaji":"eki de ehagaki o kaimashita.","zh":"我在车站买了张明信片。"},
      {"ja":"青い海と小さな船の絵です。","furigana":[{"b":"青","k":"あお"},{"b":"海","k":"うみ"},{"b":"小","k":"ちい"},{"b":"船","k":"ふね"},{"b":"絵","k":"え"}],"romaji":"aoi umi to chiisana fune no e desu.","zh":"上面画着蓝色的大海和一艘小船。"},
      {"ja":"祖母に短い手紙を書きました。","furigana":[{"b":"祖母","k":"そぼ"},{"b":"短","k":"みじか"},{"b":"手紙","k":"てがみ"},{"b":"書","k":"か"}],"romaji":"sobo ni mijikai tegami o kakimashita.","zh":"我给奶奶写了封简短的信。"},
      {"ja":"「今度は一緒に来ましょう。」","furigana":[{"b":"今度","k":"こんど"},{"b":"一緒","k":"いっしょ"},{"b":"来","k":"き"}],"romaji":"kondo wa issho ni kimashō.","zh":"“下次我们一起来吧。”"}
    ]
  },
  {
    "id":"a-room","title":"私の机","titleZh":"我的书桌","level":"N5","scene":"居家","person":"first","topic":"room",
    "lines": [
      {"ja":"部屋の窓のそばに机があります。","furigana":[{"b":"部屋","k":"へや"},{"b":"窓","k":"まど"},{"b":"机","k":"つくえ"}],"romaji":"heya no mado no soba ni tsukue ga arimasu.","zh":"房间的窗边有张书桌。"},
      {"ja":"机の上に本が三冊あります。","furigana":[{"b":"机","k":"つくえ"},{"b":"上","k":"うえ"},{"b":"本","k":"ほん"},{"b":"三冊","k":"さんさつ"}],"romaji":"tsukue no ue ni hon ga sansatsu arimasu.","zh":"桌上有三本书。"},
      {"ja":"一冊は日本語の本です。","furigana":[{"b":"一冊","k":"いっさつ"},{"b":"日本語","k":"にほんご"},{"b":"本","k":"ほん"}],"romaji":"issatsu wa nihongo no hon desu.","zh":"其中一本是日语书。"},
      {"ja":"あとの二冊は漫画です。","furigana":[{"b":"二冊","k":"にさつ"},{"b":"漫画","k":"まんが"}],"romaji":"ato no nisatsu wa manga desu.","zh":"另外两本是漫画。"},
      {"ja":"今日はどれから読みましょうか。","furigana":[{"b":"今日","k":"きょう"},{"b":"読","k":"よ"}],"romaji":"kyō wa dore kara yomimashō ka.","zh":"今天先读哪一本呢？"}
    ]
  },
  {
    "id":"a-birthday","title":"父の誕生日","titleZh":"爸爸的生日","level":"N5","scene":"家庭","person":"first","topic":"birthday",
    "lines": [
      {"ja":"今日は父の誕生日です。","furigana":[{"b":"今日","k":"きょう"},{"b":"父","k":"ちち"},{"b":"誕生日","k":"たんじょうび"}],"romaji":"kyō wa chichi no tanjōbi desu.","zh":"今天是爸爸的生日。"},
      {"ja":"父は甘いものが好きではありません。","furigana":[{"b":"父","k":"ちち"},{"b":"甘","k":"あま"},{"b":"好","k":"す"}],"romaji":"chichi wa amai mono ga suki dewa arimasen.","zh":"爸爸不喜欢甜食。"},
      {"ja":"だから、ケーキは買いませんでした。","furigana":[{"b":"買","k":"か"}],"romaji":"dakara, kēki wa kaimasen deshita.","zh":"所以我没买蛋糕。"},
      {"ja":"弟と大きなピザを作りました。","furigana":[{"b":"弟","k":"おとうと"},{"b":"大","k":"おお"},{"b":"作","k":"つく"}],"romaji":"otōto to ōkina piza o tsukurimashita.","zh":"我和弟弟做了个大披萨。"},
      {"ja":"父は一人で半分食べました。","furigana":[{"b":"父","k":"ちち"},{"b":"一人","k":"ひとり"},{"b":"半分","k":"はんぶん"},{"b":"食","k":"た"}],"romaji":"chichi wa hitori de hanbun tabemashita.","zh":"爸爸一个人就吃了一半。"}
    ]
  },
  {
    "id":"a-snow","title":"初めての雪","titleZh":"第一次见到雪","level":"N4","scene":"校园","person":"first","topic":"snow",
    "lines": [
      {"ja":"朝、目が覚めると、外は真っ白でした。","furigana":[{"b":"朝","k":"あさ"},{"b":"目","k":"め"},{"b":"覚","k":"さ"},{"b":"外","k":"そと"},{"b":"真","k":"ま"},{"b":"白","k":"しろ"}],"romaji":"asa, me ga sameru to, soto wa masshiro deshita.","zh":"早上醒来时，外面一片雪白。"},
      {"ja":"雪を見るのは初めてです。","furigana":[{"b":"雪","k":"ゆき"},{"b":"見","k":"み"},{"b":"初","k":"はじ"}],"romaji":"yuki o miru no wa hajimete desu.","zh":"这是我第一次见到雪。"},
      {"ja":"早く外に出たくて、朝ごはんも食べませんでした。","furigana":[{"b":"早","k":"はや"},{"b":"外","k":"そと"},{"b":"出","k":"で"},{"b":"朝","k":"あさ"},{"b":"食","k":"た"}],"romaji":"hayaku soto ni detakute, asagohan mo tabemasen deshita.","zh":"我急着出门，连早饭都没吃。"},
      {"ja":"学校の庭で友達と雪だるまを作りました。","furigana":[{"b":"学校","k":"がっこう"},{"b":"庭","k":"にわ"},{"b":"友達","k":"ともだち"},{"b":"雪","k":"ゆき"},{"b":"作","k":"つく"}],"romaji":"gakkō no niwa de tomodachi to yukidaruma o tsukurimashita.","zh":"我和朋友在校园里堆了个雪人。"},
      {"ja":"帽子がなかったので、私のをかぶせました。","furigana":[{"b":"帽子","k":"ぼうし"},{"b":"私","k":"わたし"}],"romaji":"bōshi ga nakatta node, watashi no o kabusemashita.","zh":"雪人没有帽子，我就把自己的给它戴上了。"},
      {"ja":"帰りは耳がとても冷たかったです。","furigana":[{"b":"帰","k":"かえ"},{"b":"耳","k":"みみ"},{"b":"冷","k":"つめ"}],"romaji":"kaeri wa mimi ga totemo tsumetakatta desu.","zh":"回去的路上，我的耳朵冻得冰凉。"}
    ]
  },
  {
    "id":"a-bread","title":"パン屋の時計","titleZh":"面包店的钟","level":"N4","scene":"街区","person":"first","topic":"bread",
    "lines": [
      {"ja":"角のパン屋には古い時計があります。","furigana":[{"b":"角","k":"かど"},{"b":"屋","k":"や"},{"b":"古","k":"ふる"},{"b":"時計","k":"とけい"}],"romaji":"kado no pan'ya ni wa furui tokei ga arimasu.","zh":"街角的面包店里有一座旧钟。"},
      {"ja":"いつ見ても、八時を指しています。","furigana":[{"b":"見","k":"み"},{"b":"八時","k":"はちじ"},{"b":"指","k":"さ"}],"romaji":"itsu mite mo, hachiji o sashite imasu.","zh":"无论什么时候看，指针都指着八点。"},
      {"ja":"壊れていると思っていました。","furigana":[{"b":"壊","k":"こわ"},{"b":"思","k":"おも"}],"romaji":"kowarete iru to omotte imashita.","zh":"我一直以为它坏了。"},
      {"ja":"ある日、店の人に聞いてみました。","furigana":[{"b":"日","k":"ひ"},{"b":"店","k":"みせ"},{"b":"人","k":"ひと"},{"b":"聞","k":"き"}],"romaji":"aru hi, mise no hito ni kiite mimashita.","zh":"有一天，我问了问店员。"},
      {"ja":"「パンが焼ける時間ですよ。」","furigana":[{"b":"焼","k":"や"},{"b":"時間","k":"じかん"}],"romaji":"pan ga yakeru jikan desu yo.","zh":"“那是面包出炉的时间呀。”"},
      {"ja":"次の朝は八時に行ってみました。","furigana":[{"b":"次","k":"つぎ"},{"b":"朝","k":"あさ"},{"b":"八時","k":"はちじ"},{"b":"行","k":"い"}],"romaji":"tsugi no asa wa hachiji ni itte mimashita.","zh":"第二天早上，我特意八点去了一趟。"}
    ]
  },
  {
    "id":"a-radio","title":"三分間のラジオ","titleZh":"三分钟广播","level":"N4","scene":"学习","person":"first","topic":"radio",
    "lines": [
      {"ja":"去年から日本語のラジオを聞いています。","furigana":[{"b":"去年","k":"きょねん"},{"b":"日本語","k":"にほんご"},{"b":"聞","k":"き"}],"romaji":"kyonen kara nihongo no rajio o kiite imasu.","zh":"从去年开始，我一直在听日语广播。"},
      {"ja":"最初は速すぎて、何も分かりませんでした。","furigana":[{"b":"最初","k":"さいしょ"},{"b":"速","k":"はや"},{"b":"何","k":"なに"},{"b":"分","k":"わ"}],"romaji":"saisho wa hayasugite, nani mo wakarimasen deshita.","zh":"一开始语速太快，我什么也听不懂。"},
      {"ja":"そこで、三分だけ録音することにしました。","furigana":[{"b":"三分","k":"さんぷん"},{"b":"録音","k":"ろくおん"}],"romaji":"soko de, sanpun dake rokuon suru koto ni shimashita.","zh":"于是我决定每次只录三分钟。"},
      {"ja":"同じ話を何度も聞きます。","furigana":[{"b":"同","k":"おな"},{"b":"話","k":"はなし"},{"b":"何度","k":"なんど"},{"b":"聞","k":"き"}],"romaji":"onaji hanashi o nando mo kikimasu.","zh":"同一段内容我会反复听。"},
      {"ja":"昨日は初めて、冗談を聞いて笑いました。","furigana":[{"b":"昨日","k":"きのう"},{"b":"初","k":"はじ"},{"b":"冗談","k":"じょうだん"},{"b":"聞","k":"き"},{"b":"笑","k":"わら"}],"romaji":"kinō wa hajimete, jōdan o kiite waraimashita.","zh":"昨天，我第一次听懂了笑话，笑了出来。"},
      {"ja":"三分が少し短く感じられました。","furigana":[{"b":"三分","k":"さんぷん"},{"b":"少","k":"すこ"},{"b":"短","k":"みじか"},{"b":"感","k":"かん"}],"romaji":"sanpun ga sukoshi mijikaku kanjiraremashita.","zh":"我觉得三分钟好像有点短了。"}
    ]
  },
  {
    "id":"a-umbrella","title":"傘の目印","titleZh":"雨伞上的记号","level":"N4","scene":"生活","person":"first","topic":"umbrella",
    "lines": [
      {"ja":"図書館を出ようとしたら、私の傘がありませんでした。","furigana":[{"b":"図書館","k":"としょかん"},{"b":"出","k":"で"},{"b":"私","k":"わたし"},{"b":"傘","k":"かさ"}],"romaji":"toshokan o deyō to shitara, watashi no kasa ga arimasen deshita.","zh":"正准备离开图书馆时，我发现伞不见了。"},
      {"ja":"よく似た黒い傘が一本だけ残っていました。","furigana":[{"b":"似","k":"に"},{"b":"黒","k":"くろ"},{"b":"傘","k":"かさ"},{"b":"一本","k":"いっぽん"},{"b":"残","k":"のこ"}],"romaji":"yoku nita kuroi kasa ga ippon dake nokotte imashita.","zh":"只剩下一把和我的很像的黑伞。"},
      {"ja":"しばらく待っていると、男の人が走ってきました。","furigana":[{"b":"待","k":"ま"},{"b":"男","k":"おとこ"},{"b":"人","k":"ひと"},{"b":"走","k":"はし"}],"romaji":"shibaraku matte iru to, otoko no hito ga hashitte kimashita.","zh":"等了一会儿，一位男士跑了过来。"},
      {"ja":"「すみません、間違えてしまいました。」","furigana":[{"b":"間違","k":"まちが"}],"romaji":"sumimasen, machigaete shimaimashita.","zh":"“对不起，我拿错了。”"},
      {"ja":"家に帰ってから、傘に赤いリボンを結びました。","furigana":[{"b":"家","k":"いえ"},{"b":"帰","k":"かえ"},{"b":"傘","k":"かさ"},{"b":"赤","k":"あか"},{"b":"結","k":"むす"}],"romaji":"ie ni kaette kara, kasa ni akai ribon o musubimashita.","zh":"回家后，我在伞上系了条红丝带。"}
    ]
  },
  {
    "id":"a-garden","title":"ベランダのトマト","titleZh":"阳台上的番茄","level":"N4","scene":"居家","person":"first","topic":"garden",
    "lines": [
      {"ja":"春に小さなトマトの苗を買いました。","furigana":[{"b":"春","k":"はる"},{"b":"小","k":"ちい"},{"b":"苗","k":"なえ"},{"b":"買","k":"か"}],"romaji":"haru ni chiisana tomato no nae o kaimashita.","zh":"春天我买了一棵小番茄苗。"},
      {"ja":"毎朝、仕事に行く前に水をやりました。","furigana":[{"b":"毎朝","k":"まいあさ"},{"b":"仕事","k":"しごと"},{"b":"行","k":"い"},{"b":"前","k":"まえ"},{"b":"水","k":"みず"}],"romaji":"maiasa, shigoto ni iku mae ni mizu o yarimashita.","zh":"每天早上上班前，我都会给它浇水。"},
      {"ja":"黄色い花が咲いても、なかなか実がなりません。","furigana":[{"b":"黄色","k":"きいろ"},{"b":"花","k":"はな"},{"b":"咲","k":"さ"},{"b":"実","k":"み"}],"romaji":"kiiroi hana ga saite mo, nakanaka mi ga narimasen.","zh":"虽然开了黄花，却迟迟不结果。"},
      {"ja":"旅行の間は、隣の人に水やりを頼みました。","furigana":[{"b":"旅行","k":"りょこう"},{"b":"間","k":"あいだ"},{"b":"隣","k":"となり"},{"b":"人","k":"ひと"},{"b":"水","k":"みず"},{"b":"頼","k":"たの"}],"romaji":"ryokō no aida wa, tonari no hito ni mizuyari o tanomimashita.","zh":"旅行期间，我拜托邻居帮忙浇水。"},
      {"ja":"戻ると、緑の実が三つもありました。","furigana":[{"b":"戻","k":"もど"},{"b":"緑","k":"みどり"},{"b":"実","k":"み"},{"b":"三","k":"みっ"}],"romaji":"modoru to, midori no mi ga mittsu mo arimashita.","zh":"回来时，竟然结了三颗绿番茄。"},
      {"ja":"赤くなったら、隣の人と一緒に食べたいです。","furigana":[{"b":"赤","k":"あか"},{"b":"隣","k":"となり"},{"b":"人","k":"ひと"},{"b":"一緒","k":"いっしょ"},{"b":"食","k":"た"}],"romaji":"akaku nattara, tonari no hito to issho ni tabetai desu.","zh":"等它们红了，我想和邻居一起吃。"}
    ]
  },
  {
    "id":"a-photo","title":"写真の裏","titleZh":"照片背后","level":"N4","scene":"家庭","person":"first","topic":"photo",
    "lines": [
      {"ja":"引っ越しの準備をしていたら、古い写真が出てきました。","furigana":[{"b":"引","k":"ひ"},{"b":"越","k":"こ"},{"b":"準備","k":"じゅんび"},{"b":"古","k":"ふる"},{"b":"写真","k":"しゃしん"},{"b":"出","k":"で"}],"romaji":"hikkoshi no junbi o shite itara, furui shashin ga dete kimashita.","zh":"收拾东西准备搬家时，我翻出了一张老照片。"},
      {"ja":"海で女の子が笑っています。","furigana":[{"b":"海","k":"うみ"},{"b":"女","k":"おんな"},{"b":"子","k":"こ"},{"b":"笑","k":"わら"}],"romaji":"umi de onna no ko ga waratte imasu.","zh":"照片里，一个女孩在海边笑着。"},
      {"ja":"私だと思って、母に見せました。","furigana":[{"b":"私","k":"わたし"},{"b":"思","k":"おも"},{"b":"母","k":"はは"},{"b":"見","k":"み"}],"romaji":"watashi da to omotte, haha ni misemashita.","zh":"我以为那是我，就拿给妈妈看。"},
      {"ja":"母は「裏を見て」と言いました。","furigana":[{"b":"母","k":"はは"},{"b":"裏","k":"うら"},{"b":"見","k":"み"},{"b":"言","k":"い"}],"romaji":"haha wa ura o mite to iimashita.","zh":"妈妈说：“看看背面。”"},
      {"ja":"そこには母の名前と「五歳」という字が書いてありました。","furigana":[{"b":"母","k":"はは"},{"b":"名前","k":"なまえ"},{"b":"五歳","k":"ごさい"},{"b":"字","k":"じ"},{"b":"書","k":"か"}],"romaji":"soko ni wa haha no namae to gosai to iu ji ga kaite arimashita.","zh":"上面写着妈妈的名字和“五岁”两个字。"}
    ]
  }
);
