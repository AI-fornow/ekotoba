/* 星渡群岛 · 独立的闯关课程，共用分级词库、复习时钟和旅程进度 */
(function(){
'use strict';
const A=APP,{esc:e,shuffle}=A,D=JP_LIBRARY;
const lands=['风铃岛','月光港','青岚岭','暮雪城'],tracks=['平假名','片假名','N5','N4'];
const rows='あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも やゆよ らりるれろ わをん がぎぐげご ざじずぜぞ だぢづでど ばびぶべぼ ぱぴぷぺぽ きゃきゅきょ しゃしゅしょ ちゃちゅちょ にゃにゅにょ ひゃひゅひょ みゃみゅみょ りゃりゅりょ ぎゃぎゅぎょ じゃじゅじょ びゃびゅびょ ぴゃぴゅぴょ'.split(' ');
const sounds='a i u e o|ka ki ku ke ko|sa shi su se so|ta chi tsu te to|na ni nu ne no|ha hi fu he ho|ma mi mu me mo|ya yu yo|ra ri ru re ro|wa wo n|ga gi gu ge go|za ji zu ze zo|da ji/di zu/du de do|ba bi bu be bo|pa pi pu pe po|kya kyu kyo|sha shu sho|cha chu cho|nya nyu nyo|hya hyu hyo|mya myu myo|rya ryu ryo|gya gyu gyo|ja ju jo|bya byu byo|pya pyu pyo'.split('|');
const word=w=>({key:'lib::v:'+w.id,j:w.word,r:w.reading,z:w.zh});
const courses=[0,1].map(t=>{
  let known='',used=new Set();
  return rows.map((row,i)=>{
    const chars=Array.from(row,c=>String.fromCharCode(c.charCodeAt(0)+96*t)).join('').match(/.[ゃゅょャュョ]?/gu);
    known+=chars.join('');
    const cards=chars.map((j,k)=>({key:'kana::'+j,j,z:sounds[i].split(' ')[k].replace('/',' / '),kana:true}));
    const extra=D.vocab.filter(w=>w.level==='N5'&&w.reading.length>=2&&!used.has(w.id)&&[...w.reading].every(c=>known.includes(c))&&(!used.size||chars.some(c=>w.reading.includes(c))))
      .sort((a,b)=>a.reading.length-b.reading.length).slice(0,i?(used.size?2:3):0);
    if(!used.size&&extra.length<3)extra.length=0;
    for(const w of extra){used.add(w.id);cards.push({...word(w),j:w.reading,kanji:w.word});}
    return {title:chars.join(' · '),cards};
  });
});
for(const level of tracks.slice(2)){
  const intro=(level==='N5'?
    '一 二 三 四 五 六 七 八 九 十 百 千 私 人 友達 先生 学生 学校 父 母 兄 姉 弟 妹 朝 昼 夜 今日 明日 昨日 水 お茶 牛乳 パン 肉 魚 食べる 飲む 見る 聞く 行く 来る':
    '予定 約束 用事 時間 場所 都合 準備 支度 連絡 相談 説明 案内 駅前 近所 道具 地図 旅行 旅館 空港 飛行場 出発 到着 乗り換える 運転').split(' ');
  const priority=w=>intro.includes(w.word)?intro.indexOf(w.word):100+w.reading.length;
  const words=D.vocab.filter(w=>w.level===level).sort((a,b)=>priority(a)-priority(b));
  const lines=D.grammar.filter(g=>g.level===level);
  const list=[];
  for(let i=0;i<words.length;i+=6){
    const cards=words.slice(i,i+6).map(word),n=list.length,total=Math.ceil(words.length/6);
    for(const g of lines.slice(Math.floor(n*lines.length/total),Math.floor((n+1)*lines.length/total)))
      cards.push({key:'lib::s:g:'+g.id,j:g.ja,sound:A.Furigana.reading(g),z:g.zh,note:g.pattern+' · '+g.note});
    list.push({title:cards.slice(0,3).map(c=>c.j).join(' · '),cards});
  }
  courses.push(list);
}
const pools=courses.map(l=>l.flatMap(x=>x.cards));
const state=()=>A.S.trip.quest||={t:0,stars:[[],[],[],[]],run:null};
const stage=q=>Math.min(q.stars[q.t].length,courses[q.t].length-1);
const num=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
function valid(q){
  if(q===undefined)return true;
  if(!q||!num(q.t,3)||!Array.isArray(q.stars)||q.stars.length!==4||
    !q.stars.every((a,t)=>Array.isArray(a)&&a.length<=courses[t].length&&a.every(v=>num(v,3)&&v)))return false;
  const r=q.run;if(r===null)return true;
  return !!r&&num(r.n,stage(q))&&num(r.hp,5)&&num(r.chain,100)&&num(r.errors,99999)&&num(r.wave,1)&&
    Array.isArray(r.queue)&&r.queue.length<=40&&r.queue.every(i=>num(i,pools[q.t].length-1))&&
    Array.isArray(r.opts)&&r.opts.length>=2&&r.opts.length<=4&&r.opts.every(x=>typeof x==='string')&&
    (r.queue.length>0||r.pick!==null)&&typeof r.preview==='boolean'&&typeof r.shield==='boolean'&&
    (r.pick===null||num(r.pick,r.opts.length-1))&&num(r.bonus,30)&&num(r.total,40)&&num(r.current,pools[q.t].length-1);
}
const btn=(a,label,v='',cls='',off=false)=>'<button data-q="'+a+'" data-i="'+v+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>';
const hasKanji=s=>/[一-鿿々]/.test(s);
const target=(c,back)=>back?c.j:c.z;
const reading=c=>c.r||c.sound||c.j;
function face(c,back){
  if(!back)return reading(c);
  return hasKanji(c.j)?reading(c):c.z;
}
const clue=(c,back)=>back?(hasKanji(c.j)?'按读音选日语写法':'选对应的日语'):c.kana?'选罗马音':'选中文意思';
function prepare(q){
  const r=q.run,p=pools[q.t],c=p[r.current=r.queue[0]],back=!!r.wave;
  r.pick=null;
  const options=new Set([target(c,back)]);
  const near=courses[q.t][r.n].cards;
  for(const d of [...shuffle(near.slice()),...shuffle(p.slice(0,p.indexOf(near[near.length-1])+1)),...p]){
    if(q.t<2&&!c.kana&&p.indexOf(d)>p.indexOf(near[near.length-1]))continue;
    if(back&&(hasKanji(c.j)!==hasKanji(d.j)||reading(c)===reading(d)))continue;
    if(!back&&reading(c)===reading(d))continue;
    if(!!d.kana!==!!c.kana||!!d.note!==!!c.note||d.j===c.j||d.z.split(' / ')[0]===c.z.split(' / ')[0]||d.r&&d.r===c.r)continue;
    options.add(target(d,back));if(options.size>=(q.t<2&&(r.n<3||!c.kana)?3:4))break;
  }
  r.opts=shuffle([...options]);
}
function start(q,n){
  const p=pools[q.t],cards=courses[q.t][n].cards,idx=p.indexOf(cards[0]);
  const due=p.slice(0,idx).filter(c=>A.S.progress[c.key]?.due<=Date.now())
    .sort((a,b)=>A.S.progress[a.key].due-A.S.progress[b.key].due).slice(0,2);
  const queue=[...due,...shuffle(cards.filter(c=>c.kana)),...shuffle(cards.filter(c=>!c.kana))].map(c=>p.indexOf(c));
  q.run={n,hp:5,chain:0,errors:0,wave:0,queue,total:queue.length,preview:true,shield:false,bonus:0};
  prepare(q);
}
function answer(q,i){
  const r=q.run,c=pools[q.t][r.current],ok=r.opts[i]===target(c,r.wave);
  r.pick=i;r.queue.shift();
  if(ok){r.chain++;if(r.chain%3===0)r.shield=true;}
  else{
    r.errors++;r.chain=0;
    if(r.shield)r.shield=false;else r.hp--;
    r.queue.splice(2,0,r.current);
  }
  A.record(c,ok);
  if(!r.queue.length&&r.wave){
    const a=q.stars[q.t];
    if(!a[r.n]){r.bonus=30;A.Trip.reward(30);}
    a[r.n]=Math.max(a[r.n]||0,stars(r));
  }
  if(A.S.settings.autoSpeak)A.Speech.speak(c.r||c.j);
}
const stars=r=>r.errors===0?3:r.errors<=2?2:1;
const marks=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const palette={x:'#182844',b:'#24769e',c:'#64efe7',w:'#fff4d9',s:'#f5bf87',r:'#ef5552',y:'#ffd351',v:'#9765cf',g:'#3bb791'};
const sprites=[
'....xxxxx......../...xbbccbx......./..xbbbbccbx....../..xbxxxxxxx...x../..xxsssxwsx..xwx./..xbsssxssx..xwx./xx..xxxxxx...xwx./xrrxrrrrrx..xcx../.xxxbbcbxssxyyyx./..xbwcbbxxx.xyx../.xbbbyybbx......./.xxxbbxbbxx....../..xssxxxssx....../.xxxx..xxxx......',
'.......xx......../....xxxggx......./...xgggcgx......./....xxxgx......../.....xxxxx......./...xxccgggxx...../..xcwcggggggx..../.xcwcggggggggx.../.xcggxxggxxggx.../xcgggwxggwxgggx../xggggggxxgggggx../.xgggggggggggx.../..xxxxxxxxxxx....',
'..xx.........xx../..xyx..xxx..xyx../..xryxxryrxxyryx./...xrryyyyyrrrx../.xx.xrrrrrrrxx.xx/xvxxrrxxxxxxrrxxv/xvvxrxwyxxywxrxvv/.xvxrxxyyyxxxrxv./..xxrrxwwwxxrrxx./..xvxxrrrrrrxxvx./.xvx.xvyyyyvx.xvx/..x.xvvvrrvvvx.x./...xvvxxvvxxvvx../...xxx..xx..xxx..',
'...xx.....xx...../..xwwxxxxxwwx..../..xwcccccwcwx..../..xccbbbbbbcx..../.xccwxxxxwxbcx.../.xbxxyxxxyxxbx.../..xbbxxwxxbbx..../...xxbbbbxx....../..xcwxcccxwcx..../.xcwxxbbbxxwcx.../.xxx.xcbcx.xxx.../....xcx.xcx....../....xx...xx......'
];
function sprite(n){
  let s='<svg viewBox="0 0 17 14" shape-rendering="crispEdges" aria-hidden="true">';
  sprites[n].split('/').forEach((row,y)=>[...row].forEach((k,x)=>{if(palette[k])s+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+palette[k]+'"/>';}));
  return s+'</svg>';
}
function scene(t,n,r){
  const boss=r?.wave,foe=boss?2:n%2?3:1;
  const hit=r&&r.pick!==null?(r.opts[r.pick]===target(pools[t][r.current],boss)?' win':' hurt'):'';
  let trees='';
  for(const x of [0,17,31,106,122,249,265,287,309,327,353,375]){
    trees+='<path transform="translate('+x+' 126) scale('+(x%4+3)/5+')" d="M-3 0v-17h-13l9-14h-6l9-14h-5L0-62l10 17H5l9 14H8l9 14H3V0" fill="#18405d"/>';
  }
  return '<div class="qscene land'+t+hit+'"><svg class="qsky" viewBox="0 0 380 165" preserveAspectRatio="none" aria-hidden="true">'+
  '<path fill="#ffeed9" opacity=".75" d="M10 56h38v-6h21v-5h37v6h17v5h19v4H10zM235 45h19v-6h44v-6h20v6h29v9H235z"/>'+
  '<path fill="#6f87ac" d="M0 98l69-34 50 31 45-19 22 9 56-31 67 35 71-21v90H0"/><path fill="#fce8cc" d="M213 70l29-16 32 17-22-5-6 5-9-6z"/>'+
  '<path fill="#386686" d="M0 73l78 20 90 20 76-17 52-18 84-16v83H0"/><path fill="#7dc9ce" d="M0 113h380v52H0"/><path stroke="#ffe6b7" stroke-width="2" d="M179 115h44m-31 6h35m-54 5h35m-19 8h25m-35 10h34"/>'+trees+
  '<path stroke="#152d48" stroke-width="35" d="M0 148h141l15 18m224-18H243l-17 18"/><path stroke="#55c7a3" stroke-width="7" d="M0 130h148m232 0H236"/><path stroke="#a8eb9a" stroke-width="3" d="M0 126h148m232 0H236"/></svg>'+
  '<div class="qhero">'+sprite(0)+'</div><div class="qfoe '+(boss?'boss':'')+'">'+sprite(foe)+'</div>'+
  '<div class="qhud"><b>'+(r?'♥ '+r.hp+'/5 '+(r.shield?'◆ 护盾':'连击 '+r.chain):lands[t]+' · '+tracks[t])+'</b><b>'+(r?['','青芽团','赤羽王','霜灵'][foe]+' '+r.queue.length+'/'+r.total:'第 '+(n+1)+' 关')+'</b></div></div>';
}
function banner(){
  const q=state(),n=q.run?.n??stage(q);
  return '<section class="qbanner">'+scene(q.t,n)+'<div><small>星渡群岛　/　探险对战</small><h2>'+e(courses[q.t][n].title)+'</h2><div class="is-path">已通过 '+q.stars[q.t].length+' / '+courses[q.t].length+' 关　 ·　★ '+q.stars[q.t].reduce((a,b)=>a+b,0)+'</div>'+btn('map',q.run?'继续探险 →':'出发探险 →','','qgo')+'</div></section>';
}
function map(q){
  const t=q.t,n=stage(q),list=courses[t],a=q.stars[t],cleared=a.length===list.length;
  return '<div class="qtabs">'+tracks.map((l,i)=>btn('track',l,i,i===t?'qon':'')).join('')+'</div>'+scene(t,n)+
    '<section class="qbox"><div class="qrow"><b>'+lands[t]+'　'+a.length+' / '+list.length+' 关</b><strong>★ '+a.reduce((v,x)=>v+x,0)+'</strong></div>'+
    '<progress value="'+a.length+'" max="'+list.length+'"></progress><h2>'+e(list[n].title)+'</h2><p>先看新卡，再认读出招，最后反向挑战首领。每关首次通关 +30 XP。</p>'+
    btn('start',cleared?'全岛通关 · 再战首领':'进入第 '+(n+1)+' 关 →',n,'qgo')+'</section>'+
    '<section class="qbox"><b>航线图 · 通关后可重玩</b>'+list.slice(0,n+4).map((l,i)=>btn('start','<span>'+String(i+1).padStart(2,'0')+'　'+e(l.title)+'</span><strong>'+(a[i]?marks(a[i]):i===n?'出发':'未解锁')+'</strong>',i,'qrow',i>n)).join('')+'</section>';
}
function play(q){
  const r=q.run,t=q.t,p=pools[t],c=p[r.current],list=courses[t],done=!r.queue.length;
  const title='<div class="qrow">'+btn('leave','‹ 航线')+'<b>'+tracks[t]+' · 第 '+(r.n+1)+' 关</b><span>'+(r.preview?'准备':r.wave?'首领战':'遭遇战')+'</span></div>';
  if(r.preview)return title+'<section class="qbox"><h2>出发前 · 读一读</h2><p>点卡片听读音。开战时会先复习最多两张到期卡。</p>'+
    list[r.n].cards.map(x=>btn('say','<b>'+e(x.j)+'</b><span>'+e([x.r!==x.j&&x.r,x.z].filter(Boolean).join(' · '))+' ♪</span>',p.indexOf(x),'qrow')).join('')+'</section>'+btn('fight','准备好了 · 开战 →','','qgo');
  const picked=r.pick!==null,ans=target(c,r.wave),ok=r.opts[r.pick]===ans;
  const next=!r.hp?'恢复体力 · 重试本关':!done?'下一回合 →':!r.wave?'挑战赤羽王 →':r.n+1<list.length?'前往下一关 →':'返回航线';
  const msg=!r.hp?'体力耗尽 · 错题已记录':done&&r.wave?'通关 '+marks(stars(r))+(r.bonus?'　+30 XP':''):done?'击败守卫！':ok?'命中！'+(r.chain%3===0?'获得护盾':'连击 ×'+r.chain):'再记一次 · 本场会重考';
  return title+scene(t,r.n,r)+'<section class="qbox qcard"><small>'+clue(c,r.wave)+'　·　三连击抵挡一次失误</small>'+
    '<h2>'+e(face(c,r.wave))+(!r.wave||hasKanji(c.j)||picked?btn('say','♪',r.current):'')+'</h2><div class="qopts">'+r.opts.map((v,i)=>btn('answer',e(v),i,picked?v===ans?'right':r.pick===i?'wrong':'':'',picked)).join('')+'</div>'+
    (picked?'<div class="qresult" role="status"><b>'+msg+'</b><p>'+e([c.j,c.kanji!==c.j&&c.kanji,reading(c)!==c.j&&reading(c),c.z,c.note].filter(Boolean).join(' · '))+'</p>'+btn('next',next,'','qgo')+'</div>':'')+'</section>';
}
function show(){
  const q=state();
  // 旧存档可能混有假名和汉字选项。只刷新未作答且会泄题的选项。
  if(q.run?.wave&&q.run.pick===null){
    const c=pools[q.t][q.run.current];
    if(q.run.opts.some(o=>hasKanji(o)!==hasKanji(c.j))){prepare(q);A.saveNow();}
  }
  A.$('#view').innerHTML='<div class="trip narrow quest">'+(q.run?play(q):map(q))+'</div>';
  window.scrollTo(0,0);
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-q]');if(!b||b.disabled)return;
  const q=state(),r=q.run,i=Number(b.dataset.i);
  switch(b.dataset.q){
    case 'map':return A.go('quest');
    case 'track':q.t=i;break;
    case 'leave':
      if(!r.preview&&r.hp&&(!r.wave||r.queue.length)&&!confirm('退出会重置本关战斗，已获得的学习记录保留。继续吗？'))return;
      q.run=null;break;
    case 'start':start(q,i);break;
    case 'say':{const c=pools[q.t][i];if(!A.Speech.speak(c.r||c.j))A.toast('请检查日语语音设置');return;}
    case 'fight':r.preview=false;break;
    case 'answer':if(r.pick!==null)return;answer(q,i);break;
    case 'next':
      if(!r.hp)start(q,r.n);
      else if(r.queue.length)prepare(q);
      else if(!r.wave){
        r.wave=1;r.queue=shuffle(courses[q.t][r.n].cards.map(c=>pools[q.t].indexOf(c)));r.total=r.queue.length;prepare(q);
      }else if(r.n+1<courses[q.t].length)start(q,r.n+1);
      else q.run=null;
      break;
  }
  A.saveNow();show();
});
A.Quest={show,banner,valid,tracks,courses,stage,state};
})();
