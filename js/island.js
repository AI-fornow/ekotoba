/* 游乐场。游戏表现与复习排程分开，只在结算时记入旅程。 */
(function(){
'use strict';
const A=APP,{esc:e,shuffle,ICON:I}=A,Q=A.Quest;
const names=['假名接星','记忆翻牌','读音拼词'];
const notes=['接住星星里的假名，选出罗马音。','把日语汉字和假名读音配成一对，配对后揭晓中文。','根据单词和中文，把读音拼完整。'];
const themes=['star','pair','build'];
const config=()=>A.S.trip.arcade||={plays:[0,0,0],best:[0,0,0],paid:['','',''],missed:[[],[],[]]};
const valid=x=>x===undefined||!!x&&['plays','best','paid','missed'].every(k=>Array.isArray(x[k])&&x[k].length===3&&x[k].every(v=>
  k==='missed'?Array.isArray(v)&&v.length<=20&&v.every(s=>typeof s==='string'&&s.length<=80):
  k==='paid'?typeof v==='string'&&v.length<=10:Number.isSafeInteger(v)&&v>=0&&(k!=='best'||v<=100)));
const action=(a,body,v='',cls='',off=false)=>'<button class="is-btn '+cls+'" data-is="'+a+'" data-v="'+v+'" '+(off?'disabled':'')+'>'+body+'</button>';
const art=i=>'<i aria-hidden="true" class="is-art '+themes[i]+'">'+['<b>あ</b>','<b>月</b><b>月</b>','<b>ね</b><b>こ</b>'][i]+'</i>';
function tiles(){
  const s=config();
  return '<div class="is-tiles">'+names.map((n,i)=>action('open',art(i)+'<b>'+n+'</b><small>'+(s.plays[i]?'最佳 '+s.best[i]+' 分':['10 题','6 对','5 词'][i])+'</small>',i,'is-tile')).join('')+'</div>';
}
function teaser(){return '<section class="is-teaser"><h2>来玩一局'+action('lobby','游乐场 '+I.next,'','is-link')+'</h2>'+tiles()+'</section>';}
function report(){
  const s=config(),q=Q.state(),total=q.stars.flat().reduce((a,b)=>a+b,0);
  return '<section class="t-panel"><h2>探险足迹<small>★ '+total+'　·　通关 '+q.stars.flat().length+' / 270</small></h2><div class="is-record">'+
    Q.tracks.map((name,i)=>'<span>'+name+'<b>'+q.stars[i].length+' / '+Q.courses[i].length+'</b></span>').join('')+'</div>'+
    action('lobby','游乐场 · '+s.plays.reduce((a,b)=>a+b,0)+' 局　'+I.next,'','is-link')+'</section>';
}
let game=null,timer=0;
function stop(){clearTimeout(timer);game=null;}
function draw(html){A.$('#view').innerHTML='<div class="trip narrow island">'+html+'</div>';}
function lobby(){
  stop();const s=config();
  draw('<h2>游乐场<small>今日奖励 '+s.paid.filter(d=>d===A.todayKey()).length+' / 3</small></h2>'+tiles()+
    '<section class="t-panel"><h2>我的纪录<small>每项每天首次达到 60 分 +10 XP</small></h2>'+
    names.map((n,i)=>action('open','<b>'+n+'</b><span>'+s.plays[i]+' 局　'+(s.plays[i]?'最高 '+s.best[i]+' 分':'未挑战')+' '+I.next+'</span>',i,'is-line')).join('')+
    '<small>优先复练本模式上次失误的内容。游戏成绩不改变正式复习时间。</small></section>'+A.Town.shortcut());
}
const heading=()=>'<div class="qrow">'+action('lobby',I.back+' 游乐场','','is-link')+'<b>'+names[game.id]+'</b><small>'+(game.started&&!game.end?'第 '+(game.id===1?game.found.length:Math.min(game.idx+1,game.list.length))+' / '+game.list.length+(game.id===1?' 对':' 题'):'')+'</small></div>';
function open(id){
  stop();game={id,level:id===0?Math.min(Q.state().t,1):Math.max(2,Q.state().t),timed:true};
  setup();
}
function setup(){
  const g=game,i=g.id,s=config(),base=i?2:0;
  draw(heading()+'<section class="t-panel is-intro">'+art(i)+'<h2>'+names[i]+'</h2><p>'+notes[i]+'</p>'+
    '<div class="is-switch">'+Q.tracks.slice(base,base+2).map((n,k)=>action('level',n,k+base,g.level===k+base?'chosen':'')).join('')+'</div>'+
    (i===0?'<div class="is-switch">'+['不限时','限时接星'].map((n,k)=>action('time',n,k,g.timed===!!k?'chosen':'')).join('')+'</div>':'')+
    '<p>'+(i===0?'随探险进度增加假名。每局 10 题，限时模式从 8 秒逐步加速。':i===1?'6 组配对，每次配错扣 5 分。':'每局 5 个词，点错会提示正确顺序，再拼一次。')+'</p>'+
    action('play','开始挑战 '+I.play,'','is-primary')+'<p>'+(s.paid[i]===A.todayKey()?'今日奖励已领取':'今天首次达到 60 分可得 10 XP')+'</p></section>');
  window.scrollTo(0,0);
}
function pick(g){
  const s=config(),q=Q.state(),track=Q.courses[g.level];
  const pool=track.slice(0,g.id===0?q.stars[g.level].length+1:track.length).flatMap(l=>l.cards)
    .filter(c=>g.id===0?c.kana:!!c.r&&c.j!==c.r&&c.j.length<=5&&c.z.length<=11&&
      (g.id===1||(/^[ぁ-んー]{2,6}$/.test(c.r)&&new Set(c.r).size>=2&&!/[ぁ-ん]/.test(c.j))));
  const rank=c=>s.missed[g.id].includes(c.key)?0:A.S.trip.last[c.key]===false?1:A.S.progress[c.key]?2:3;
  const sorted=shuffle(pool).sort((a,b)=>rank(a)-rank(b));
  const seen=new Set(),list=[];
  for(const c of sorted){
    if(seen.has(c.j)||seen.has(c.z)||g.id===1&&seen.has(c.r))continue;
    list.push(c);seen.add(c.j);seen.add(c.z);if(g.id===1)seen.add(c.r);
    if(list.length===[10,6,5][g.id])break;
  }
  if(!g.id){
    g.pool=list.slice();
    while(list.length<10)list.push(...shuffle(g.pool).slice(0,10-list.length));
  }
  return list;
}
function start(){
  window.scrollTo(0,0);
  const g=game;
  Object.assign(g,{started:true,end:false,idx:0,wrong:0,miss:new Set(),found:[],shown:[],feedback:'',paused:false});
  g.list=pick(g);
  if(g.id===1){
    g.deck=shuffle(g.list.flatMap((c,k)=>[{k,text:c.j},{k,text:c.r}]));
    pairs();
  }else round();
}
function finish(){
  clearTimeout(timer);
  const g=game,s=config(),i=g.id,d=A.todayKey();
  if(g.end)return;
  g.end=true;
  const score=Math.max(0,100-g.wrong*[10,5,20][i]),record=score>s.best[i],bonus=score>=60&&s.paid[i]!==d;
  A.Trip.activity();s.plays[i]++;s.best[i]=Math.max(score,s.best[i]);
  const cards=g.list.filter(c=>g.miss.has(c.key));
  s.missed[i]=[...new Set([...g.miss,...s.missed[i].filter(k=>!g.list.some(c=>c.key===k))])].slice(0,20);
  if(bonus){s.paid[i]=d;A.Trip.reward(10);}
  A.saveNow();
  draw(heading()+'<section class="t-panel is-intro is-finish">'+art(i)+'<h2>'+score+' 分</h2><p>'+
    (record?'新纪录！':'最佳 '+s.best[i]+' 分')+(bonus?'　+10 XP':'')+'　·　共 '+s.plays[i]+' 局</p>'+
    (cards.length?'<b>下局优先复练</b>'+[...new Set(cards)].map(c=>'<div class="is-line"><b>'+e(c.j)+'</b><span>'+e([c.r,c.z].filter(Boolean).join(' · '))+'</span></div>').join(''):'<p>全程零失误！</p>')+
    action('play','再来一局','','is-primary')+action('lobby','返回游乐场','','is-link')+'</section>');
  window.scrollTo(0,0);
}
function pairs(){
  const g=game;
  draw(heading()+'<div class="qrow"><b>翻牌 '+g.moves+' 次</b><small>配错 '+g.wrong+' 次</small></div>'+
    '<div class="is-board">'+g.deck.map(({k,text},j)=>{
      const yes=g.found.includes(k),up=g.shown.includes(j);
      return action('flip',yes||up?e(text):'✦',j,yes?'matched':up?'turned':'covered',yes||up||g.shown.length===2);
    }).join('')+'</div><div class="is-tip" role="status">'+(g.feedback||'翻开一张卡，找它的另一半')+'</div>');
}
function flip(j){
  const g=game,k=g.deck[j].k;
  if(g.shown.includes(j)||g.shown.length===2||g.found.includes(k))return;
  g.shown.push(j);g.moves++;g.feedback='';
  if(g.shown.length===2){
    const first=g.deck[g.shown[0]].k;
    if(first===k){
      g.found.push(k);g.shown=[];
      const c=g.list[k];g.feedback=e(c.j+' · '+c.r+' · '+c.z);
      if(g.found.length===6)timer=setTimeout(finish,720);
    }else{
      g.wrong++;g.miss.add(g.list[first].key);g.miss.add(g.list[k].key);
      g.feedback='再试试，记住这两个位置';
      timer=setTimeout(()=>{g.shown=[];g.feedback='';pairs();},950);
    }
  }
  pairs();
}
function round(){
  const g=game;
  if(g.idx===g.list.length)return finish();
  g.card=g.list[g.idx];g.feedback='';g.chosen=[];g.failed=false;
  if(!g.id){
    const c=g.card,opts=new Map([[c.z.split(' ')[0],c.z]]);
    for(const x of shuffle(g.pool)){
      const key=x.z.split(' ')[0];
      if(!opts.has(key))opts.set(key,x.z);
      if(opts.size===4)break;
    }
    g.opts=shuffle([...opts.values()]);g.ms=8000-g.idx*400;
    rain();
  }else{
    const a=[...g.card.r];g.opts=shuffle(a);
    while(g.opts.join('')===g.card.r)g.opts.push(g.opts.shift());
    spell();
  }
}
function rain(){
  const g=game,c=g.card;
  clearTimeout(timer);
  draw(heading()+'<section class="is-sky"><div class="is-skybar">命中 '+(g.idx-g.wrong+(g.feedback?1:0))+' 次'+
    (g.timed&&!g.feedback?action('pause',g.paused?'继续':'暂停','','is-pause'):'')+'</div>'+
    (g.paused?'<b class="is-star">暂停</b>':'<b class="is-star" style="--speed:'+g.ms+'ms">'+e(c.j)+'</b>')+'</section>'+
    '<div class="is-opts">'+g.opts.map((v,i)=>action('catch',e(v),i,g.feedback&&v===c.z?'matched':'',g.paused||!!g.feedback)).join('')+'</div>'+feedback());
  if(!g.paused&&!g.feedback&&g.timed){
    g.deadline=performance.now()+g.ms;
    A.$('.is-star').classList.add('falling');
    A.$('.is-sky').style.setProperty('--timer',g.ms+'ms');
    A.$('.is-sky').classList.add('running');
    timer=setTimeout(()=>catchStar(-1),g.ms);
  }
}
function catchStar(i){
  const g=game,c=g.card;
  if(g.feedback||g.paused)return;
  const ok=g.opts[i]===c.z;
  if(!ok){g.wrong++;g.miss.add(c.key);}
  g.feedback=(ok?'接住了！':i<0?'星星落下了':'再记一次')+'　'+e(c.j+'  ·  '+c.z);
  rain();
}
function pause(){
  const g=game;
  if(g.id||g.end||!g.started||!g.timed||g.feedback)return;
  if(!g.paused)g.ms=Math.max(250,g.deadline-performance.now());
  g.paused=!g.paused;rain();
}
function feedback(){
  const g=game;
  return g.feedback?'<div class="is-tip" role="status">'+g.feedback+'</div>'+action('next',g.idx===g.list.length-1?'查看成绩':'下一题 →','','is-primary'):'';
}
function spell(){
  const g=game,c=g.card;
  draw(heading()+'<section class="t-panel is-intro"><h2>'+e(c.j)+'</h2><p>'+e(c.z)+'</p>'+
    '<div class="is-slots">'+g.opts.map((_,i)=>'<b>'+e(g.opts[g.chosen[i]]||'　')+'</b>').join('')+'</div>'+
    '<div class="is-letters">'+g.opts.map((v,i)=>action('letter',e(v),i,'',!!g.feedback||g.chosen.includes(i))).join('')+'</div>'+
    (g.feedback?feedback():action('undo','撤回一格','','is-link',!g.chosen.length))+'</section>');
}
function letter(i){
  const g=game,c=g.card;
  if(g.chosen.includes(i)||g.feedback)return;
  g.chosen.push(i);
  if(g.chosen.length===g.opts.length){
    const ok=g.chosen.map(k=>g.opts[k]).join('')===c.r;
    if(!ok&&!g.failed){g.failed=true;g.wrong++;g.miss.add(c.key);}
    g.feedback=(ok?'拼对了！':'正确读音')+'　'+e(c.r);g.retry=!ok;
  }
  spell();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game&&!game.paused)pause();});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-is]');if(!b||b.disabled)return;
  const i=Number(b.dataset.v),g=game;
  switch(b.dataset.is){
    case 'lobby':return A.go('arcade');
    case 'open':if(!A.$('.island'))A.go('arcade');return open(i);
    case 'level':g.level=i;return setup();
    case 'time':g.timed=!!i;return setup();
    case 'play':g.moves=0;g.retry=false;return start();
    case 'flip':return flip(i);
    case 'catch':return catchStar(i);
    case 'pause':return pause();
    case 'letter':return letter(i);
    case 'undo':g.chosen.pop();return spell();
    case 'next':
      if(g.retry){g.chosen=[];g.retry=false;g.feedback='';return spell();}
      g.idx++;return round();
  }
});
A.Island={stop,lobby,valid,teaser,report};
})();
