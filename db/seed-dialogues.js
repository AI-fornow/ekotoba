/* ============================================================
 * 阅读模块种子数据 —— 日常对话
 * ------------------------------------------------------------
 * 每行四层：furigana（汉字词假名）/ ja（日语正文）/ romaji（音译）/ zh（中译）
 * speaker 是说话人，界面上显示在行首。
 *
 * 用法：node tools/db-seed-reading.mjs
 * 这是「一次性灌数据」用的，内容进了库之后以库为准。
 * ============================================================ */

module.exports = [
  {
    id: 'd-greeting',
    title: '朝のあいさつ',
    titleZh: '早上打招呼',
    level: 'N5',
    scene: '寒暄',
    lines: [
      {
        speaker: 'A',
        ja: 'おはようございます。',
        furigana: [],
        romaji: 'ohayō gozaimasu.',
        zh: '早上好。'
      },
      {
        speaker: 'B',
        ja: 'おはようございます。いい天気ですね。',
        furigana: [{ b: '天気', k: 'てんき' }],
        romaji: 'ohayō gozaimasu. ii tenki desu ne.',
        zh: '早上好。天气真好啊。'
      },
      {
        speaker: 'A',
        ja: 'ええ、昨日の雨がやみました。',
        furigana: [{ b: '昨日', k: 'きのう' }, { b: '雨', k: 'あめ' }],
        romaji: 'ee, kinō no ame ga yamimashita.',
        zh: '是啊，昨天的雨停了。'
      },
      {
        speaker: 'B',
        ja: '今日もいい一日になりそうです。',
        furigana: [{ b: '今日', k: 'きょう' }, { b: '一日', k: 'いちにち' }],
        romaji: 'kyō mo ii ichinichi ni narisō desu.',
        zh: '今天也会是美好的一天。'
      }
    ]
  },
  {
    id: 'd-restaurant',
    title: 'レストランで',
    titleZh: '在餐厅',
    level: 'N5',
    scene: '餐厅',
    lines: [
      {
        speaker: '店員',
        ja: 'いらっしゃいませ。何名様ですか。',
        furigana: [{ b: '何名', k: 'なんめい' }, { b: '様', k: 'さま' }],
        romaji: 'irasshaimase. nanmei-sama desu ka.',
        zh: '欢迎光临。请问几位？'
      },
      {
        speaker: 'A',
        ja: '二人です。窓の近くの席はありますか。',
        furigana: [{ b: '二人', k: 'ふたり' }, { b: '窓', k: 'まど' }, { b: '近', k: 'ちか' }, { b: '席', k: 'せき' }],
        romaji: 'futari desu. mado no chikaku no seki wa arimasu ka.',
        zh: '两位。有靠窗的座位吗？'
      },
      {
        speaker: '店員',
        ja: 'はい、こちらへどうぞ。',
        furigana: [],
        romaji: 'hai, kochira e dōzo.',
        zh: '有的，这边请。'
      },
      {
        speaker: 'A',
        ja: 'すみません、メニューをください。',
        furigana: [],
        romaji: 'sumimasen, menyū o kudasai.',
        zh: '不好意思，请给我菜单。'
      },
      {
        speaker: '店員',
        ja: 'かしこまりました。お水をお持ちします。',
        furigana: [{ b: '水', k: 'みず' }, { b: '持', k: 'も' }],
        romaji: 'kashikomarimashita. omizu o omochi shimasu.',
        zh: '好的。给您拿水来。'
      },
      {
        speaker: 'A',
        ja: 'ありがとうございます。',
        furigana: [],
        romaji: 'arigatō gozaimasu.',
        zh: '谢谢。'
      }
    ]
  },
  {
    id: 'd-shopping',
    title: '買い物',
    titleZh: '购物',
    level: 'N5',
    scene: '购物',
    lines: [
      {
        speaker: 'A',
        ja: 'すみません、これはいくらですか。',
        furigana: [],
        romaji: 'sumimasen, kore wa ikura desu ka.',
        zh: '不好意思，这个多少钱？'
      },
      {
        speaker: '店員',
        ja: 'それは三千円です。',
        furigana: [{ b: '三千円', k: 'さんぜんえん' }],
        romaji: 'sore wa sanzen-en desu.',
        zh: '那个是三千日元。'
      },
      {
        speaker: 'A',
        ja: '少し安くなりますか。',
        furigana: [{ b: '少', k: 'すこ' }, { b: '安', k: 'やす' }],
        romaji: 'sukoshi yasuku narimasu ka.',
        zh: '能便宜一点吗？'
      },
      {
        speaker: '店員',
        ja: '申し訳ありませんが、定価です。',
        furigana: [{ b: '申', k: 'もう' }, { b: '訳', k: 'わけ' }, { b: '定価', k: 'ていか' }],
        romaji: 'mōshiwake arimasen ga, teika desu.',
        zh: '不好意思，是定价。'
      },
      {
        speaker: 'A',
        ja: 'わかりました。じゃ、これにします。',
        furigana: [],
        romaji: 'wakarimashita. ja, kore ni shimasu.',
        zh: '明白了。那就要这个。'
      }
    ]
  },
  {
    id: 'd-direction',
    title: '道を聞く',
    titleZh: '问路',
    level: 'N5',
    scene: '出行',
    lines: [
      {
        speaker: 'A',
        ja: 'すみません、駅はどこですか。',
        furigana: [{ b: '駅', k: 'えき' }],
        romaji: 'sumimasen, eki wa doko desu ka.',
        zh: '不好意思，车站在哪里？'
      },
      {
        speaker: 'B',
        ja: 'この道をまっすぐ行ってください。',
        furigana: [{ b: '道', k: 'みち' }, { b: '行', k: 'い' }],
        romaji: 'kono michi o massugu itte kudasai.',
        zh: '请沿着这条路一直走。'
      },
      {
        speaker: 'B',
        ja: '二つ目の角を右に曲がります。',
        furigana: [{ b: '二つ目', k: 'ふたつめ' }, { b: '角', k: 'かど' }, { b: '右', k: 'みぎ' }, { b: '曲', k: 'ま' }],
        romaji: 'futatsume no kado o migi ni magarimasu.',
        zh: '在第二个路口向右拐。'
      },
      {
        speaker: 'A',
        ja: '歩いてどのくらいかかりますか。',
        furigana: [{ b: '歩', k: 'ある' }],
        romaji: 'aruite dono kurai kakarimasu ka.',
        zh: '走路要多久？'
      },
      {
        speaker: 'B',
        ja: '五分くらいです。',
        furigana: [{ b: '五分', k: 'ごふん' }],
        romaji: 'gofun kurai desu.',
        zh: '大概五分钟。'
      },
      {
        speaker: 'A',
        ja: 'ありがとうございます。助かりました。',
        furigana: [{ b: '助', k: 'たす' }],
        romaji: 'arigatō gozaimasu. tasukarimashita.',
        zh: '谢谢您，帮了大忙。'
      }
    ]
  },
  {
    id: 'd-work',
    title: '仕事の相談',
    titleZh: '工作上的商量',
    level: 'N4',
    scene: '工作',
    lines: [
      {
        speaker: 'A',
        ja: 'ちょっとよろしいですか。',
        furigana: [],
        romaji: 'chotto yoroshii desu ka.',
        zh: '现在方便吗？'
      },
      {
        speaker: 'B',
        ja: 'はい、何でしょうか。',
        furigana: [{ b: '何', k: 'なん' }],
        romaji: 'hai, nan deshō ka.',
        zh: '可以，什么事？'
      },
      {
        speaker: 'A',
        ja: 'この資料の確認をお願いしたいのですが。',
        furigana: [{ b: '資料', k: 'しりょう' }, { b: '確認', k: 'かくにん' }, { b: '願', k: 'ねが' }],
        romaji: 'kono shiryō no kakunin o onegai shitai no desu ga.',
        zh: '想请您确认一下这份资料。'
      },
      {
        speaker: 'B',
        ja: 'わかりました。明日までに見ておきます。',
        furigana: [{ b: '明日', k: 'あした' }, { b: '見', k: 'み' }],
        romaji: 'wakarimashita. ashita made ni mite okimasu.',
        zh: '明白了。明天之前我会看完。'
      },
      {
        speaker: 'A',
        ja: 'ありがとうございます。よろしくお願いします。',
        furigana: [{ b: '願', k: 'ねが' }],
        romaji: 'arigatō gozaimasu. yoroshiku onegai shimasu.',
        zh: '谢谢您，拜托了。'
      }
    ]
  },
  {
    id: 'd-smalltalk',
    title: '雑談',
    titleZh: '闲聊',
    level: 'N4',
    scene: '闲聊',
    lines: [
      {
        speaker: 'A',
        ja: '最近、いかがですか。',
        furigana: [{ b: '最近', k: 'さいきん' }],
        romaji: 'saikin, ikaga desu ka.',
        zh: '最近怎么样？'
      },
      {
        speaker: 'B',
        ja: '最近は少し忙しくて、毎日残業です。',
        furigana: [{ b: '最近', k: 'さいきん' }, { b: '少', k: 'すこ' }, { b: '忙', k: 'いそが' }, { b: '毎日', k: 'まいにち' }, { b: '残業', k: 'ざんぎょう' }],
        romaji: 'saikin wa sukoshi isogashikute, mainichi zangyō desu.',
        zh: '最近有点忙，每天都加班。'
      },
      {
        speaker: 'A',
        ja: 'それは大変ですね。体は大丈夫ですか。',
        furigana: [{ b: '大変', k: 'たいへん' }, { b: '体', k: 'からだ' }, { b: '大丈夫', k: 'だいじょうぶ' }],
        romaji: 'sore wa taihen desu ne. karada wa daijōbu desu ka.',
        zh: '那真辛苦。身体还好吗？'
      },
      {
        speaker: 'B',
        ja: '大丈夫です。来週から少し楽になります。',
        furigana: [{ b: '大丈夫', k: 'だいじょうぶ' }, { b: '来週', k: 'らいしゅう' }, { b: '少', k: 'すこ' }, { b: '楽', k: 'らく' }],
        romaji: 'daijōbu desu. raishū kara sukoshi raku ni narimasu.',
        zh: '没事。从下周开始会轻松一点。'
      },
      {
        speaker: 'A',
        ja: 'よかったです。無理しないでくださいね。',
        furigana: [{ b: '無理', k: 'むり' }],
        romaji: 'yokatta desu. muri shinai de kudasai ne.',
        zh: '那就好。别太勉强自己。'
      }
    ]
  }
];

module.exports.push(
  {
    "id":"d-library","title":"図書館で","titleZh":"在图书馆借书","level":"N5","scene":"学习",
    "lines": [
      {"speaker":"A","ja":"この本を借りたいです。","furigana":[{"b":"本","k":"ほん"},{"b":"借","k":"か"}],"romaji":"kono hon o karitai desu.","zh":"我想借这本书。"},
      {"speaker":"B","ja":"カードはありますか。","furigana":[],"romaji":"kādo wa arimasu ka.","zh":"有借书证吗？"},
      {"speaker":"A","ja":"はい、どうぞ。","furigana":[],"romaji":"hai, dōzo.","zh":"有，给您。"},
      {"speaker":"B","ja":"二週間借りられますよ。","furigana":[{"b":"二週間","k":"にしゅうかん"},{"b":"借","k":"か"}],"romaji":"nishūkan kariraremasu yo.","zh":"可以借两周。"},
      {"speaker":"A","ja":"では、再来週の金曜日までですね。","furigana":[{"b":"再来週","k":"さらいしゅう"},{"b":"金曜日","k":"きんようび"}],"romaji":"dewa, saraishū no kin'yōbi made desu ne.","zh":"那就是到下下周五，对吧？"},
      {"speaker":"B","ja":"はい、そうです。","furigana":[],"romaji":"hai, sō desu.","zh":"是的。"}
    ]
  },
  {
    "id":"d-picnic","title":"公園で会おう","titleZh":"公园见吧","level":"N5","scene":"邀约",
    "lines": [
      {"speaker":"A","ja":"明日、公園に行きませんか。","furigana":[{"b":"明日","k":"あした"},{"b":"公園","k":"こうえん"},{"b":"行","k":"い"}],"romaji":"ashita, kōen ni ikimasen ka.","zh":"明天一起去公园吗？"},
      {"speaker":"B","ja":"いいですね。何時に会いますか。","furigana":[{"b":"何時","k":"なんじ"},{"b":"会","k":"あ"}],"romaji":"ii desu ne. nanji ni aimasu ka.","zh":"好啊，几点见？"},
      {"speaker":"A","ja":"十時はどうですか。","furigana":[{"b":"十時","k":"じゅうじ"}],"romaji":"jūji wa dō desu ka.","zh":"十点怎么样？"},
      {"speaker":"B","ja":"十時はちょっと早いです。","furigana":[{"b":"十時","k":"じゅうじ"},{"b":"早","k":"はや"}],"romaji":"jūji wa chotto hayai desu.","zh":"十点有点早。"},
      {"speaker":"A","ja":"じゃあ、十一時に公園の入り口で。","furigana":[{"b":"十一時","k":"じゅういちじ"},{"b":"公園","k":"こうえん"},{"b":"入","k":"い"},{"b":"口","k":"ぐち"}],"romaji":"jā, jūichiji ni kōen no iriguchi de.","zh":"那就十一点在公园门口见。"},
      {"speaker":"B","ja":"はい、おにぎりを持っていきますね。","furigana":[{"b":"持","k":"も"}],"romaji":"hai, onigiri o motte ikimasu ne.","zh":"好，我带饭团去。"}
    ]
  },
  {
    "id":"d-train","title":"海までの切符","titleZh":"买票去海边","level":"N5","scene":"出行",
    "lines": [
      {"speaker":"A","ja":"海までいくらですか。","furigana":[{"b":"海","k":"うみ"}],"romaji":"umi made ikura desu ka.","zh":"到海边多少钱？"},
      {"speaker":"B","ja":"大人は五百円です。","furigana":[{"b":"大人","k":"おとな"},{"b":"五百円","k":"ごひゃくえん"}],"romaji":"otona wa gohyakuen desu.","zh":"成人五百日元。"},
      {"speaker":"A","ja":"子供はいくらですか。","furigana":[{"b":"子供","k":"こども"}],"romaji":"kodomo wa ikura desu ka.","zh":"儿童多少钱？"},
      {"speaker":"B","ja":"二百五十円です。","furigana":[{"b":"二百五十円","k":"にひゃくごじゅうえん"}],"romaji":"nihyaku gojūen desu.","zh":"二百五十日元。"},
      {"speaker":"A","ja":"大人一枚と子供二枚をください。","furigana":[{"b":"大人","k":"おとな"},{"b":"一枚","k":"いちまい"},{"b":"子供","k":"こども"},{"b":"二枚","k":"にまい"}],"romaji":"otona ichimai to kodomo nimai o kudasai.","zh":"请给我一张成人票和两张儿童票。"},
      {"speaker":"B","ja":"全部で千円です。","furigana":[{"b":"全部","k":"ぜんぶ"},{"b":"千円","k":"せんえん"}],"romaji":"zenbu de sen'en desu.","zh":"一共一千日元。"}
    ]
  },
  {
    "id":"d-class","title":"教室はどこ？","titleZh":"教室在哪儿？","level":"N5","scene":"校园",
    "lines": [
      {"speaker":"A","ja":"日本語の授業はこの部屋ですか。","furigana":[{"b":"日本語","k":"にほんご"},{"b":"授業","k":"じゅぎょう"},{"b":"部屋","k":"へや"}],"romaji":"nihongo no jugyō wa kono heya desu ka.","zh":"日语课在这间教室上吗？"},
      {"speaker":"B","ja":"いいえ、ここは英語の教室です。","furigana":[{"b":"英語","k":"えいご"},{"b":"教室","k":"きょうしつ"}],"romaji":"iie, koko wa eigo no kyōshitsu desu.","zh":"不是，这里是英语教室。"},
      {"speaker":"A","ja":"日本語の教室は何階ですか。","furigana":[{"b":"日本語","k":"にほんご"},{"b":"教室","k":"きょうしつ"},{"b":"何階","k":"なんがい"}],"romaji":"nihongo no kyōshitsu wa nangai desu ka.","zh":"日语教室在几楼？"},
      {"speaker":"B","ja":"三階です。階段の右ですよ。","furigana":[{"b":"三階","k":"さんがい"},{"b":"階段","k":"かいだん"},{"b":"右","k":"みぎ"}],"romaji":"sangai desu. kaidan no migi desu yo.","zh":"三楼，就在楼梯右边。"},
      {"speaker":"A","ja":"ありがとうございます。","furigana":[],"romaji":"arigatō gozaimasu.","zh":"谢谢。"},
      {"speaker":"B","ja":"私も三階に行きます。一緒に行きましょう。","furigana":[{"b":"私","k":"わたし"},{"b":"三階","k":"さんがい"},{"b":"行","k":"い"},{"b":"一緒","k":"いっしょ"}],"romaji":"watashi mo sangai ni ikimasu. issho ni ikimashō.","zh":"我也去三楼，一起走吧。"}
    ]
  },
  {
    "id":"d-kitchen","title":"カレーを作ろう","titleZh":"一起做咖喱","level":"N5","scene":"饮食",
    "lines": [
      {"speaker":"A","ja":"晩ごはんは何がいい?","furigana":[{"b":"晩","k":"ばん"},{"b":"何","k":"なに"}],"romaji":"bangohan wa nani ga ii?","zh":"晚饭想吃什么？"},
      {"speaker":"B","ja":"カレーがいいな。","furigana":[],"romaji":"karē ga ii na.","zh":"想吃咖喱。"},
      {"speaker":"A","ja":"冷蔵庫に肉はある?","furigana":[{"b":"冷蔵庫","k":"れいぞうこ"},{"b":"肉","k":"にく"}],"romaji":"reizōko ni niku wa aru?","zh":"冰箱里有肉吗？"},
      {"speaker":"B","ja":"うん、鶏肉が少しあるよ。","furigana":[{"b":"鶏肉","k":"とりにく"},{"b":"少","k":"すこ"}],"romaji":"un, toriniku ga sukoshi aru yo.","zh":"嗯，有一点鸡肉。"},
      {"speaker":"A","ja":"じゃあ、野菜を買ってくるね。","furigana":[{"b":"野菜","k":"やさい"},{"b":"買","k":"か"}],"romaji":"jā, yasai o katte kuru ne.","zh":"那我去买菜，一会儿回来。"},
      {"speaker":"B","ja":"お米は私が洗うね。","furigana":[{"b":"米","k":"こめ"},{"b":"私","k":"わたし"},{"b":"洗","k":"あら"}],"romaji":"okome wa watashi ga arau ne.","zh":"那我来淘米。"}
    ]
  },
  {
    "id":"d-hotel","title":"チェックインの前に","titleZh":"入住之前","level":"N4","scene":"旅行",
    "lines": [
      {"speaker":"A","ja":"今夜予約している林です。","furigana":[{"b":"今夜","k":"こんや"},{"b":"予約","k":"よやく"},{"b":"林","k":"はやし"}],"romaji":"kon'ya yoyaku shite iru Hayashi desu.","zh":"我姓林，订了今晚的房间。"},
      {"speaker":"B","ja":"林様ですね。お部屋は三時からご利用いただけます。","furigana":[{"b":"林様","k":"はやしさま"},{"b":"部屋","k":"へや"},{"b":"三時","k":"さんじ"},{"b":"利用","k":"りよう"}],"romaji":"Hayashi-sama desu ne. oheya wa sanji kara goriyō itadakemasu.","zh":"林先生，您下午三点起可以入住房间。"},
      {"speaker":"A","ja":"それまで荷物を預かっていただけますか。","furigana":[{"b":"荷物","k":"にもつ"},{"b":"預","k":"あず"}],"romaji":"sore made nimotsu o azukatte itadakemasu ka.","zh":"在那之前，能帮我保管行李吗？"},
      {"speaker":"B","ja":"はい、そちらのバッグもですか。","furigana":[],"romaji":"hai, sochira no baggu mo desu ka.","zh":"可以，那个包也要寄存吗？"},
      {"speaker":"A","ja":"いえ、このスーツケースだけお願いします。","furigana":[{"b":"願","k":"ねが"}],"romaji":"ie, kono sūtsukēsu dake onegai shimasu.","zh":"不用，只寄存这个行李箱。"},
      {"speaker":"B","ja":"では、お戻りの際にこの札をお見せください。","furigana":[{"b":"戻","k":"もど"},{"b":"際","k":"さい"},{"b":"札","k":"ふだ"},{"b":"見","k":"み"}],"romaji":"dewa, omodori no sai ni kono fuda o omise kudasai.","zh":"那您回来时请出示这张牌子。"}
    ]
  },
  {
    "id":"d-parcel","title":"荷物の受け取り","titleZh":"收快递","level":"N4","scene":"居家",
    "lines": [
      {"speaker":"A","ja":"今、玄関の前にいるんですが。","furigana":[{"b":"今","k":"いま"},{"b":"玄関","k":"げんかん"},{"b":"前","k":"まえ"}],"romaji":"ima, genkan no mae ni iru n desu ga.","zh":"我现在就在您家门口。"},
      {"speaker":"B","ja":"すみません、まだ会社にいるんです。","furigana":[{"b":"会社","k":"かいしゃ"}],"romaji":"sumimasen, mada kaisha ni iru n desu.","zh":"不好意思，我还在公司。"},
      {"speaker":"A","ja":"何時ごろお帰りですか。","furigana":[{"b":"何時","k":"なんじ"},{"b":"帰","k":"かえ"}],"romaji":"nanji goro okaeri desu ka.","zh":"您大约几点回家？"},
      {"speaker":"B","ja":"七時までには帰れると思います。","furigana":[{"b":"七時","k":"しちじ"},{"b":"帰","k":"かえ"},{"b":"思","k":"おも"}],"romaji":"shichiji made ni wa kaereru to omoimasu.","zh":"我想七点前能到家。"},
      {"speaker":"A","ja":"では、七時を過ぎてからもう一度伺います。","furigana":[{"b":"七時","k":"しちじ"},{"b":"過","k":"す"},{"b":"一度","k":"いちど"},{"b":"伺","k":"うかが"}],"romaji":"dewa, shichiji o sugite kara mō ichido ukagaimasu.","zh":"那我七点过后再来一趟。"},
      {"speaker":"B","ja":"お手数をおかけします。","furigana":[{"b":"手数","k":"てすう"}],"romaji":"otesū o okake shimasu.","zh":"给您添麻烦了。"}
    ]
  },
  {
    "id":"d-movie","title":"映画に間に合う？","titleZh":"赶得上电影吗？","level":"N4","scene":"休闲",
    "lines": [
      {"speaker":"A","ja":"ごめん、乗る電車を間違えちゃった。","furigana":[{"b":"乗","k":"の"},{"b":"電車","k":"でんしゃ"},{"b":"間違","k":"まちが"}],"romaji":"gomen, noru densha o machigaechatta.","zh":"抱歉，我坐错电车了。"},
      {"speaker":"B","ja":"えっ、今どこにいるの?","furigana":[{"b":"今","k":"いま"}],"romaji":"e, ima doko ni iru no?","zh":"啊，你现在在哪儿？"},
      {"speaker":"A","ja":"隣の駅。あと十分くらいで着くよ。","furigana":[{"b":"隣","k":"となり"},{"b":"駅","k":"えき"},{"b":"十分","k":"じゅっぷん"},{"b":"着","k":"つ"}],"romaji":"tonari no eki. ato juppun kurai de tsuku yo.","zh":"在隔壁站，大概再过十分钟就到。"},
      {"speaker":"B","ja":"映画が始まるまで、まだ二十分あるよ。","furigana":[{"b":"映画","k":"えいが"},{"b":"始","k":"はじ"},{"b":"二十分","k":"にじゅっぷん"}],"romaji":"eiga ga hajimaru made, mada nijuppun aru yo.","zh":"离电影开场还有二十分钟呢。"},
      {"speaker":"A","ja":"よかった。先にチケットを買っておいてくれる?","furigana":[{"b":"先","k":"さき"},{"b":"買","k":"か"}],"romaji":"yokatta. saki ni chiketto o katte oite kureru?","zh":"太好了。能先帮忙把票买好吗？"},
      {"speaker":"B","ja":"もう買ったよ。入口で待ってるね。","furigana":[{"b":"買","k":"か"},{"b":"入口","k":"いりぐち"},{"b":"待","k":"ま"}],"romaji":"mō katta yo. iriguchi de matteru ne.","zh":"已经买好了。我在入口等你。"}
    ]
  },
  {
    "id":"d-lost","title":"青い財布","titleZh":"蓝色钱包","level":"N4","scene":"出行",
    "lines": [
      {"speaker":"A","ja":"バスに財布を忘れたかもしれません。","furigana":[{"b":"財布","k":"さいふ"},{"b":"忘","k":"わす"}],"romaji":"basu ni saifu o wasureta kamo shiremasen.","zh":"我可能把钱包落在公交车上了。"},
      {"speaker":"B","ja":"どんな財布ですか。","furigana":[{"b":"財布","k":"さいふ"}],"romaji":"donna saifu desu ka.","zh":"是什么样的钱包？"},
      {"speaker":"A","ja":"青くて、白い犬の絵がついています。","furigana":[{"b":"青","k":"あお"},{"b":"白","k":"しろ"},{"b":"犬","k":"いぬ"},{"b":"絵","k":"え"}],"romaji":"aokute, shiroi inu no e ga tsuite imasu.","zh":"蓝色的，上面有一只白狗的图案。"},
      {"speaker":"B","ja":"どの辺に座っていましたか。","furigana":[{"b":"辺","k":"へん"},{"b":"座","k":"すわ"}],"romaji":"dono hen ni suwatte imashita ka.","zh":"您当时坐在哪个位置？"},
      {"speaker":"A","ja":"一番後ろの窓側です。","furigana":[{"b":"一番","k":"いちばん"},{"b":"後","k":"うし"},{"b":"窓側","k":"まどがわ"}],"romaji":"ichiban ushiro no madogawa desu.","zh":"最后一排靠窗的位置。"},
      {"speaker":"B","ja":"調べてみますので、少しお待ちください。","furigana":[{"b":"調","k":"しら"},{"b":"少","k":"すこ"},{"b":"待","k":"ま"}],"romaji":"shirabete mimasu node, sukoshi omachi kudasai.","zh":"我帮您查一下，请稍等。"}
    ]
  },
  {
    "id":"d-bike","title":"自転車の修理","titleZh":"修自行车","level":"N4","scene":"生活",
    "lines": [
      {"speaker":"A","ja":"昨日から変な音がするんです。","furigana":[{"b":"昨日","k":"きのう"},{"b":"変","k":"へん"},{"b":"音","k":"おと"}],"romaji":"kinō kara hen na oto ga suru n desu.","zh":"从昨天开始就有怪声。"},
      {"speaker":"B","ja":"ブレーキをかけたときですか。","furigana":[],"romaji":"burēki o kaketa toki desu ka.","zh":"是刹车的时候吗？"},
      {"speaker":"A","ja":"いいえ、ペダルを踏むたびに音がします。","furigana":[{"b":"踏","k":"ふ"},{"b":"音","k":"おと"}],"romaji":"iie, pedaru o fumu tabi ni oto ga shimasu.","zh":"不是，每踩一下脚踏板都会响。"},
      {"speaker":"B","ja":"ちょっと見てみましょう。チェーンが緩んでいますね。","furigana":[{"b":"見","k":"み"},{"b":"緩","k":"ゆる"}],"romaji":"chotto mite mimashō. chēn ga yurunde imasu ne.","zh":"我看看。链条松了。"},
      {"speaker":"A","ja":"今日中に直りますか。","furigana":[{"b":"今日中","k":"きょうじゅう"},{"b":"直","k":"なお"}],"romaji":"kyōjū ni naorimasu ka.","zh":"今天能修好吗？"},
      {"speaker":"B","ja":"ええ、十五分ほどで終わりますよ。","furigana":[{"b":"十五分","k":"じゅうごふん"},{"b":"終","k":"お"}],"romaji":"ē, jūgofun hodo de owarimasu yo.","zh":"能，十五分钟左右就好。"}
    ]
  }
);
