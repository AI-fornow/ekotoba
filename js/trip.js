/* 旅程 · 用原有词库、阅读和答题记录生成关卡。所有日期按设备当地时间。 */
(function () {
  'use strict';
  const A = APP, { $, esc: e, ICON: I, shuffle, todayKey, toast } = A;
  const readings = () => [...JP_READING.articles,...JP_READING.dialogues];
  const mastered = () => A.WORDS.filter(A.isMastered).length;
  const titles = ['动物公园','美食小街','饮品小屋','电车总站','山间步道','身体课堂','我的小家','街角散步','日常动作','色彩工坊','岁时花园','身边的人'];
  const names = ['初行旅人','见习向导','街区探索家','城际旅人','山海向导','环岛达人'];
  const fmt = n => String(n).padStart(2,'0');
  let run = null;
  function state() {
    if (!A.S.trip) {
      A.S.trip = { xp:0, days:{}, best:{}, badges:{}, last:{}, fixes:{}, lines:{}, base:mastered(), memory:{} };
    }
    return A.S.trip;
  }
  function daily() {
    const s=state(), key=todayKey();
    return s.days[key] ||= {keys:[], rounds:0, stories:0, xp:0, end:mastered(), active:false};
  }
  const xp = () => state().xp;
  const level = () => 1 + Math.floor(xp()/100);
  const earned = (n) => { state().xp += n; daily().xp += n; };
  const tasks = () => [
    ['答对 5 道不同题',daily().keys.length,5,'quest','target'],
    ['图词闯关 1 次',daily().rounds,1,'go','spark'],
    ['阅读挑战 1 次',daily().stories,1,'story','book']
  ];
  const streak = () => {
    const d = new Date(); let count = 0;
    for(let i=0; i<5000; i++,d.setDate(d.getDate()-1)){
      const k=todayKey(d);
      if(A.S.stats.days[k]?.n || state().days[k]?.active) count++;
      else if(i) break;
    }
    return count;
  };
  // 固定题组用于复测。词库编辑改变组内成员后，生成新关卡，避免错用原来的分数。
  function route() {
    const parts = [];
    A.DECKS.forEach(d => {
      const words=d.words.filter(w=>w.ja && w.zh);
      if(!words.length) return;
      const num=parts.length, size=Math.ceil(words.length/6), sets=[];
      const station = { num, d, title:titles[JP_DECKS.findIndex(o=>o.id===d.id)]||d.nameZh||d.name, sets };
      for(let i=0;i<size;i++){
        const items=words.slice(Math.floor(i*words.length/size),Math.floor((i+1)*words.length/size));
        const id=JSON.stringify(items.map(w=>w.key));
        sets.push({id,items,station,i,pass:!!state().best[id]?.pass});
      }
      station.done=sets.filter(t=>t.pass).length;
      parts.push(station);
    });
    const all=parts.flatMap(p=>p.sets);
    const next=all.find(t=>!t.pass);
    return {parts,all,next,done:all.filter(t=>t.pass).length};
  }
  const readKey = (id,i) => 's::'+id+'::'+i;
  const lineScore = x => x.lines.filter((_,i)=>state().lines[readKey(x.id,i)]===true).length;
  const corrected = () => Object.keys(state().fixes).length;
  function badges() {
    const r=route(), s=state();
    return [
      ['start','初次启程','通过第一关',r.done,1,'spark'],
      ['fix','扳回一题','把错题答对',corrected(),1,'refresh'],
      ['perfect','满分车票','一关全部答对',r.all.some(t=>s.best[t.id]?.high===t.items.length)?1:0,1,'target'],
      ['read','读懂一篇','一篇阅读挑战全对',readings().some(x=>s.best['read:'+x.id]?.high===x.lines.length)?1:0,1,'book'],
      ['word','小小词典','掌握 20 个词',mastered(),20,'cards'],
      ['streak','三日同行','连续学习 3 天',streak(),3,'check'],
      ['station','一站通关','完成一站所有关卡',r.parts.filter(p=>p.done===p.sets.length).length,1,'grid'],
      ['grammar','句型练习生','答对 5 道不同语法题',Object.keys(A.S.progress).filter(k=>k.startsWith('g::')&&A.S.progress[k].ok>0).length,5,'pencil'],
      ['long','百词旅人','掌握 100 个词',mastered(),100,'book'],
      ['all','全线贯通','完成全部车站',r.done,Math.max(1,r.all.length),'spark']
    ];
  }
  function checkBadges() {
    const fresh=[];
    for(const [key,name,,n,target] of badges()) if(n>=target&&!state().badges[key]){
      state().badges[key]=todayKey(); fresh.push(name);
    }
    return fresh;
  }
  function announce(before,extra='') {
    const fresh=checkBadges(), note=[extra,level()>before?'升级到 Lv.'+level():'',fresh.length?'解锁「'+fresh.join('」「')+'」':''].filter(Boolean);
    if(note.length) toast(note.join(' · '));
    A.saveNow();
    if(!A.storageOK) toast('浏览器无法保存，请及时备份进度');
  }
  function answer(key,ok) {
    const s=state(), d=daily(), lv=level();
    let note='';
    if(ok && !d.keys.includes(key)){
      d.keys.push(key); earned(5);
      if(d.keys.length===5){ earned(10); note='完成今日答题任务 +10 XP'; }
    }
    if(ok && s.last[key]===false) s.fixes[key]=todayKey();
    s.last[key]=ok;
    d.active=true; d.end=mastered();
    announce(lv,note);
  }
  function read(){daily().active=true;announce(level());}
  function readCount(x){ return !x.lines.some((_,i)=>readKey(x.id,i) in state().lines)?'':' · 最近答对 '+lineScore(x)+' 句'; }
  function readButton(x) {
    return '<div class="t-read"><span>选出每句的中文意思'+readCount(x)+'</span>'+btn('挑战这篇','read',x.id,'btn primary sm')+'</div>';
  }
  function mark(id,i){
    const ok=state().lines[readKey(id,i)];
    return ok==null?'':'<span class="t-mark '+(ok?'yes':'no')+'">'+(ok?'答对':'再练')+'</span>';
  }
  function reviewPool(){
    const s=state();
    return A.WORDS.filter(w=>w.ja&&w.zh&&(s.last[w.key]===false||A.prog(w)?.due<=Date.now()))
      .sort((a,b)=>Number(s.last[b.key]===false)-Number(s.last[a.key]===false)||A.prog(a).due-A.prog(b).due);
  }
  const btn=(label,act,val='',cls='t-link',more='')=>`<button class="${cls}" data-trip="${act}" data-v="${e(val)}" ${more}>${label}</button>`;
  const bar=(n,total)=>`<div class="t-bar"><i style="width:${Math.min(100,100*n/(total||1))}%"></i></div>`;
  const pic=(w)=> A.imgUrl(w)?`<img src="${e(A.imgUrl(w))}" alt="" onerror="APP.imgFail(this)">`:'';
  const top=(title,back='trip',val='')=>`<div class="t-head">${btn(I.back+'返回',back,val)}<strong>${e(title)}</strong><b>Lv.${level()}</b></div>`;
  function paint(body,cls=''){
    $('#view').innerHTML='<div class="trip '+cls+'">'+(!A.storageOK?'<div class="banner warn">浏览器无法存档，请在离开前导出学习进度。</div>':'')+body+'</div>';
    window.scrollTo(0,0);
  }
  const stat=(n,t)=>`<div><strong>${n}</strong><small>${t}</small></div>`;
  function profile(){
    const st=A.todayStats(), n=level();
    return `<div class="t-profile">
      <div class="t-portrait">${pic({img:JP_DECKS[0].icon})}</div>
      <div class="t-level"><div><b>Lv.${n}　${names[Math.min(5,Math.floor((n-1)/3))]}</b><small>${xp()%100} / 100 XP</small></div>${bar(xp()%100,100)}</div>
      ${stat(st.n,'今日答题')}${stat(st.n?Math.round(100*st.ok/st.n)+'%':'—','今日正确率')}${stat(mastered()+'<em> / '+A.WORDS.length+'</em>','图词掌握')}${stat(streak()+'<em> 天</em>','连续学习')}
      ${btn('成长记录'+I.next,'growth','','t-link profile-link')}</div>`;
  }
  function home(){
    const todo=tasks(),n=todo.filter(([,v,max])=>v>=max).length;
    const day=A.todayStats();
    paint('<div class="is-summary"><b>Lv.'+level()+'　'+names[Math.min(5,Math.floor((level()-1)/3))]+'</b><span>今日答对 '+day.ok+' 题 · 连续 '+streak()+' 天</span></div>'+
      '<div class="is-main">'+A.Quest.banner()+'<section class="t-panel t-daily"><h2>今日任务 <small>'+n+' / 3 完成</small></h2>'+
      todo.map(([label,v,max,act,icon])=>btn('<i>'+(v>=max?I.check:I[icon])+'</i><span>'+label+'<small>'+Math.min(v,max)+' / '+max+'　·　+10 XP</small></span>'+I.next,act,'','t-task '+(v>=max?'done':''))).join('')+'</section></div>'+A.Island.teaser(),'is-home');
  }
  function study(){
    const {done,all}=route(),pool=reviewPool();
    const item=(act,icon,label,note)=>btn(I[icon]+'<span><b>'+label+'</b><small>'+note+'</small></span>'+I.next,act,'','t-panel t-quick');
    paint('<h2>学习中心</h2>'+A.Library.banner()+'<div class="t-pair">'+
      item('rail','target','图词闯关','已通过 '+done+' / '+all.length+' 关')+
      item(pool.length?'review':'home','refresh','错词与到期复习',pool.length?pool.length+' 个图词待复习':'暂无待复习图词 · 去练习')+
      item('home','cards','自由练习','选词包、看图、配对')+
      item('grammar','pencil','语法练习','句型拆解与测验')+
      item('reading','book','阅读挑战','短文和对话 · 逐句理解')+
      item('scene','image','场景探索','看图找词')+
      item('manage','grid','词库管理','词包、自定义图片与导入')+'</div>');
  }
  function rail(){
    const {parts,all,next,done}=route(),t=next||all[0],p=t?.station;
    paint(top('图词闯关','study')+`<section class="t-scenery">${landscape()}
      <div class="t-copy"><h1>${e(p?.title||'日语小旅行')}</h1><p>${p?'第 '+(t.i+1)+' 关 · '+t.items.length+' 个单词':'添加带中文释义的词，开启旅程'}</p>
      ${btn((!t?'管理词库':!next?'再走一遍':done?'继续闯关':'开始闯关')+I.next,t?'go':'manage','','t-cta')}</div></section>
      <section class="t-panel t-map"><h2>旅行路线 <small>${done} / ${all.length} 关已通过</small></h2>
      <div class="t-stations">${parts.map(q=>{
        const open=!next||q.num<=p.num,current=q===p&&next,complete=q.done===q.sets.length;
        return btn('<span class="t-disc">'+pic({img:q.d.icon||q.d.words[0]?.img})+'<i>'+(complete?I.check:fmt(q.num+1))+'</i></span><b>'+e(q.title)+'</b><small>'+(current?'当前站 · ':'')+(open?q.done+' / '+q.sets.length+' 关':'待解锁')+'</small>','station',q.num,'t-station '+(current?'current':complete?'complete':open?'':'later'));
      }).join('')}</div></section>`);
  }
  function station(index){
    const {parts,next}=route(), p=parts[index];
    if(!p)return home();
    const locked=next&&p.num>next.station.num;
    paint(top('第 '+fmt(p.num+1)+' 站','rail')+`<section class="t-panel"><div class="t-title">${pic({img:p.d.icon})}<div><h1>${e(p.title)}</h1><small>${e(p.d.kana)} · ${p.done} / ${p.sets.length} 关</small></div></div>
      <p>${locked?'通过前面的关卡后解锁本站。也可以从「练习」自由选词包。':'每关答对至少 75% 即可过关。通过后可随时复测。'}</p>
      ${p.sets.map(t=>{
        const b=state().best[t.id], open=t.pass||next?.id===t.id;
        return btn(`<b>${fmt(t.i+1)}</b><span>${e(t.items.map(w=>w.ja).join('　'))}<small>${b?'上次 '+b.last+'/'+t.items.length+' · 最佳 '+b.high+'/'+t.items.length:'共 '+t.items.length+' 词'}</small></span><strong>${!open?'待解锁':t.pass?'复测':b?'再试':'开始'}</strong>`,'part',t.i,'t-row',open?'':'disabled');
      }).join('')}${locked?btn('去当前关卡','go','','btn primary'):''}</section>`,'narrow');
    currentStation=p.num;
  }
  let currentStation=0;
  function receipt(start) {
    return `<div class="t-read"><b>本轮 +${xp()-start} XP　·　Lv.${level()}</b>${btn('查看成长'+I.next,'growth')}</div>`;
  }

  // 新关可以先学再测；复测直接进入答题。为每篇阅读固定同一组句子。
  function begin(t,x,review,preview=true) {
    A.Game.stop(); A.Reading.stopPlay();
    const words=t?.items||review;
    const items=x?x.lines.map((l,i)=>({...l,key:readKey(x.id,i),index:i})):words;
    if(!items?.length)return home();
    const id=t?.id||(x?'read:'+x.id:null);
    run={t,x,review,id,items:x?items:shuffle(items),i:0,ok:[],wrong:[],saved:[],start:xp(),level:level(),
      old:id?state().best[id]:null, owned:new Set(Object.keys(state().badges)),combo:0,
      name:x?x.titleZh:t?t.station.title+' · 第 '+(t.i+1)+' 关':'错词与到期复习'};
    if(!t||!preview||run.old)return question();
    paint(top(run.name,'station',t.station.num)+`<section class="t-panel"><h1>先认识这 ${items.length} 个词</h1><p>点词卡听读音，答对 ${Math.ceil(items.length*.75)} 题就能过关。</p>
      <div class="t-learn">${items.map((w,i)=>btn(pic(w)+'<span><b lang="ja">'+e(w.ja)+'</b><small>'+e(w.kana)+' · '+e(w.zh)+'</small></span>'+I.sound,'say',i,'t-word')).join('')}</div>
      ${btn('开始挑战'+I.next,'start','','t-cta wide')}</section>`,'narrow');
  }
  // 只统计跨自然日后第一次无预习作答；当日重试不改变当天首答结果。
  function remember(w,ok,r){
    const memo=state().memory, k=w.key, day=todayKey(), prev=memo[k];
    if(prev?.day===day){prev.last=ok;return;}
    const tested=!!(prev?.last&&(r.old||r.review));
    memo[k]={day,last:ok,checked:tested,kept:tested&&ok};
  }
  function retention(){
    const checked=Object.values(state().memory).filter(m=>m.day===todayKey()&&m.checked);
    return '<div class="t-memory"><b>隔天还记得　'+(checked.length?checked.filter(m=>m.kept).length+' / '+checked.length+' 词':'等待复测')+'</b><small>'+
      (checked.length?'此前答对的词，今天第一次复测就答对的数量。':'改天复测答对过的关卡，看看第一次就能想起几个。')+'</small></div>';
  }
  function question() {
    const r=run, w=r.items[r.i], size=r.items.length;
    const label=o=>r.x?o.zh:(o.kana||o.ja);
    const pool=r.x?r.items:(r.t?.station.d.words||A.WORDS);
    const other=shuffle(pool.filter(o=>o.zh!==w.zh&&o.ja!==w.ja));
    const opts=new Set([label(w)]);
    for(const o of [...other,...(r.x?[]:shuffle(A.WORDS))]){
      if(opts.size>=4) break;
      if(o.zh!==w.zh&&o.ja!==w.ja&&label(o))opts.add(label(o));
    }
    if(opts.size<2){toast('题目选项不足，请补充词库');return A.go('trip');}
    const choices=shuffle([...opts]);
    r.answer=choices.indexOf(label(w)); r.answered=false;
    paint(top(r.name,r.x?'reading':r.t?'station':'trip',r.t?.station.num)+`
      <div class="t-status"><b>第 ${r.i+1} / ${size} 题</b><span>连对 ${r.combo}　·　+${xp()-r.start} XP</span></div>${bar(r.i,size)}
      <section class="t-panel t-question"><small>${r.x?'这句话是什么意思？':'选出对应的日语读音'}</small>
        ${r.x?'<h2 lang="ja">'+e(A.Furigana.reading(w))+'</h2>':pic(w)+'<h2>'+e(w.zh)+'</h2>'}
        <div class="t-choices">${choices.map((v,i)=>btn('<i>'+(i+1)+'</i>'+e(v),'pick',i,'t-choice')).join('')}</div>
        <div id="t-fb" aria-live="polite"></div>
      </section>`,'narrow');
  }
  function pick(index) {
    const r=run;
    if(!r||r.answered||r.finished)return;
    r.answered=true;
    const w=r.items[r.i], ok=index===r.answer, prev=state().last[w.key], before=xp();
    if(ok&&prev===false) r.saved.push(w);
    (ok?r.ok:r.wrong).push(w);
    r.combo=ok?r.combo+1:0;
    if(r.x) state().lines[w.key]=ok;
    if(!r.x)remember(w,ok,r);
    A.record(w,ok);
    const gain=xp()-before;
    if(A.S.settings.autoSpeak) A.Speech.speak(w.ja);
    A.$$('.t-choice').forEach((b,i)=>{
      b.disabled=true;
      if(i===r.answer)b.classList.add('right');
      else if(i===index)b.classList.add('wrong');
    });
    const last=r.i===r.items.length-1;
    if(last) settle(r);
    $('.t-status span').textContent='连对 '+r.combo+'　·　+'+(xp()-r.start)+' XP';
    $('.trip .t-bar i').style.width=(100*(r.i+1)/r.items.length)+'%';
    $('#t-fb').innerHTML=`<div class="t-answer ${ok?'right':'wrong'}"><div><b>${ok?(prev===false?'上次答错，这次答对了！':'答对了！'):'再看一遍'}${gain?'　+'+gain+' XP':''}</b>
      <div>${e(w.ja)}${w.kana&&w.kana!==w.ja?'（'+e(w.kana)+'）':''} · ${e(w.zh)}</div>
      ${w.ex?'<small>'+e(w.ex[0])+'　'+e(w.ex[2])+'</small>':''}</div>${btn(I.sound,'listen','','icon-btn','aria-label="朗读"')}</div>
      ${btn(last?'查看结果':'下一题'+I.next,'next','','t-cta wide')}`;
    $('#t-fb').scrollIntoView({block:'nearest'});
  }
  function settle(r){
    const s=state(), d=daily(), n=r.ok.length, lv=level();
    r.passed=n>=Math.ceil(.75*r.items.length);
    if(r.id) {
      const b=r.old;
      s.best[r.id]={last:n,high:Math.max(b?.high||0,n),pass:!!(b?.pass||r.passed),tries:(b?.tries||0)+1,
        missed:r.wrong.map(w=>w.key),date:todayKey()};
      if((r.t||r.course)&&r.passed&&!b?.pass)earned(15);
      if((r.t||r.course==="vocab")&&++d.rounds===1)earned(10);
      if(r.x&&++d.stories===1)earned(10);
    }
    announce(lv);
  }
  function results() {
    const r=run, total=r.items.length, n=r.ok.length, delta=n-(r.old?.last||0);
    r.finished=true;
    const fresh=badges().filter(([k])=>state().badges[k]&&!r.owned.has(k)).map(b=>b[1]);
    const {next}=route();
    const title=r.x?'阅读挑战完成':!r.t?'复习完成':!r.passed?'再试一次':!next?'全线通关！':r.t.i===r.t.station.sets.length-1?'本站通关！':'顺利过关！';
    const fixed=r.old?r.ok.filter(w=>r.old.missed.includes(w.key)):r.saved;
    const summary=r.old?'上次 '+r.old.last+' / '+total+'，这次'+(delta===0?'持平':delta>0?'多答对 '+delta+' 题':'少答对 '+(-delta)+' 题'):r.id?'已保存首次成绩，下次复测就能对比。':'本轮有 '+r.saved.length+' 个上次答错的词答对了。';
    paint(top(r.name,r.x?'reading':'trip')+`<section class="t-panel t-result">
      <div class="t-stars">${[1,2,3].map(i=>'<i class="'+(i<= (n===total?3:r.passed?2:n?1:0)?'lit':'')+'">'+I.spark+'</i>').join('')}</div>
      <h1>${title}</h1><p>${summary}</p>
      <div class="t-metrics">${stat(n+' / '+total,'答对')}${stat('+'+(xp()-r.start),'获得 XP')}${stat('Lv.'+level(),level()>r.level?'升级了！':'当前等级')}</div>
      ${!r.x&&Object.values(state().memory).some(m=>m.day===todayKey()&&m.checked)?retention():''}
      ${A.Town.shortcut()}
      ${fresh.length?'<div class="t-notice">新徽章　'+fresh.join(' · ')+'</div>':''}
      ${fixed.length?'<h2>这次答对了 · '+fixed.length+'</h2>'+list(fixed,'yes'):''}
      ${r.wrong.length?'<h2>再看一遍 · '+r.wrong.length+'</h2>'+list(r.wrong,'no'):''}
      ${r.t&&!r.passed?'<p>答对 '+Math.ceil(total*.75)+' 题即可过关。'+(r.old?.pass?'已取得的通关记录会保留。':'')+'</p>':''}
      <div class="t-controls">${btn('复测本组','retry','','btn')}${r.t&&r.passed&&next?btn('下一关'+I.next,'go','','t-cta'):r.x?btn('回看原文','backRead',r.x.id,'t-cta'):btn('查看成长','growth','','t-cta')}</div>
      ${r.t?btn('查看本站关卡','station',r.t.station.num):''}</section>`,'narrow');
  }
  function list(items,cls){
    return items.map(w=>`<div class="t-miss ${cls}"><b>${e(w.ja)}</b><span>${e(w.kana)}　${e(w.zh)}</span></div>`).join('');
  }
  function growth(){
    const s=state(), ds=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return todayKey(d);});
    const pool=reviewPool(), high=Math.max(1,...ds.map(k=>A.S.stats.days[k]?.ok||0)), change=mastered()-s.base;
    const lines=Object.values(s.lines), all=badges(), fixed=A.WORDS.filter(w=>s.fixes[w.key]&&s.last[w.key]);
    const stages=[0,0,0,0]; A.WORDS.forEach(w=>stages[A.level(w)>=5?3:A.isMastered(w)?2:A.prog(w)?1:0]++);
    const history=route().all.filter(t=>s.best[t.id]).sort((a,b)=>s.best[b.id].date.localeCompare(s.best[a.id].date));
    paint(profile()+A.Island.report()+`<div class="t-pair"><section class="t-panel"><h2>近 7 天答对题数 <small>含复习题</small></h2>
      <div class="t-chart">${ds.map((k,i)=>{const day=A.S.stats.days[k];return `<div class="${i===6?'today':''}"><b>${day?.ok||0}</b><i style="height:${Math.max(3,84*(day?.ok||0)/high)}px"></i><small>${i===6?'今天':k.slice(5).replace('-','/')}</small></div>`;}).join('')}</div>
      <p>启程时掌握 ${s.base} 词，目前 ${mastered()} 词（${change>0?'+':''}${change}）。</p>${retention()}</section>
      <section class="t-panel"><h2>我的进步 <small>累计 ${xp()} XP</small></h2>
      <div class="t-metrics">${stat(corrected(),'纠正过的题')}${stat(lines.filter(Boolean).length+' / '+lines.length,'阅读答对 / 已测')}${stat(Object.keys(A.S.read).length,'标记已读')}</div>
      <div class="t-stage">${['未练','学习中','已掌握','熟练'].map((v,i)=>'<span>'+v+' '+stages[i]+'</span>').join('')}</div>
      ${btn(pool.length?'复习错词与到期词（'+pool.length+'）':'继续闯关',pool.length?'review':'go','','btn primary wide')}</section></div>
      ${A.Town.shortcut()}
      ${A.Library.banner(true)}
      <section class="t-panel"><h2>旅行徽章 <small>${all.filter(([k])=>s.badges[k]).length} / ${all.length} 已解锁</small></h2>
      <div class="t-badges">${all.map(([k,name,desc,n,max,icon])=>`<div class="${s.badges[k]?'won':''}"><i>${I[icon]}</i><b>${name}</b><small>${desc}</small><small>${s.badges[k]||Math.min(n,max)+' / '+max}</small></div>`).join('')}</div></section>
      ${fixed.length?'<section class="t-panel"><h2>曾经答错，最近答对的词</h2>'+list(fixed.slice(-8),'yes')+'</section>':''}
      <section class="t-panel"><h2>词汇复测 <small>同一组词，随机顺序</small></h2>
      ${history.length?history.map(t=>{const b=s.best[t.id];return btn('<span>'+e(t.station.title)+' · 第 '+(t.i+1)+' 关<small>最近 '+b.last+'/'+t.items.length+'　最佳 '+b.high+'/'+t.items.length+'　共 '+b.tries+' 次</small></span>复测'+I.next,'again',t.station.num+','+t.i,'t-row');}).join(''):'<p>完成第一关后，这里就会出现你的分数和复测入口。</p>'+btn('开始第一关'+I.next,'go')}</section>
      <details class="t-panel"><summary>如何计算进度与经验？</summary>
      <p>图词和分级练习分开统计，同一词可能在两条路线出现。每天每道题首次答对 +5 XP，完成每项今日任务 +10 XP，首次通过每关 +15 XP。每 100 XP 升一级。旧版答题记录保留，升级前的练习不补发经验。</p>
      <p>词汇沿用原有 0–5 级熟悉度，答对加一级、答错减一级。3–4 级为已掌握，5 级为熟练，顶部掌握数包含两者。闪卡自评也计入统计。阅读按每句最近一次选择计分，已读标记单独记录。</p>
      <p>「隔天还记得」统计图词和分级词典中的词汇关卡及复习。上一个练习日最后答对、今天首次无预习复测的词进入分母。当天重试不改写这个结果。</p>
      <p>复习优先安排最近答错的词，其次为已到期的词，每轮最多 6 个。词汇复测对比的是同一组的成绩，不代表 JLPT 等级。</p></details>
      ${backupPanel()}`,'report');
  }

  function backupPanel(){
    return `<section class="t-backup"><b>学习存档</b><p>备份探险、游乐场、小镇、答题、已读、关卡与成就。自定义词库和图片请在「词库」单独管理。</p>
      ${btn(I.download+'导出进度','export','','btn sm')} ${btn(I.upload+'导入进度','import','','btn sm')}</section>`;
  }
  function backup(){
    const {progress,read,stats,trip}=A.S;
    return JSON.stringify({format:'ekotoba-trip-1',progress,read,stats,trip});
  }
  function restore(text){
    const obj=JSON.parse(text,(k,v)=>{
      if(['__proto__','constructor','prototype'].includes(k))throw Error();
      return v;
    });
    const map=x=>x&&typeof x==='object'&&!Array.isArray(x);
    const num=v=>Number.isSafeInteger(v)&&v>=0, date=v=>/^\d{4}-\d\d-\d\d$/.test(v);
    const valid=(x,fn)=>map(x)&&Object.entries(x).every(([k,v])=>fn(v,k));
    const strList=v=>Array.isArray(v)&&v.every(a=>typeof a==='string');
    const bool=v=>typeof v==='boolean';
    const {progress,read,stats,trip:t}=obj;
    if(obj.format!=='ekotoba-trip-1'||!valid(progress,p=>map(p)&&['n','ok','bad','lvl','last','due'].every(k=>num(p[k]))&&p.lvl<=5)||
      !valid(read,num)||!map(stats)||!num(stats.total)||!num(stats.correct)||!valid(stats.days,(d,k)=>date(k)&&num(d.n)&&num(d.ok))||
      !map(t)||!A.Island.valid(t.arcade)||!A.Quest.valid(t.quest)||!A.Town.valid(t.town)||!valid(t.memory,m=>date(m.day)&&bool(m.last)&&bool(m.checked)&&bool(m.kept))||!num(t.xp)||!num(t.base)||!valid(t.last,bool)||!valid(t.lines,bool)||!valid(t.fixes,date)||!valid(t.badges,date)||
      !valid(t.days,(d,k)=>date(k)&&strList(d.keys)&&num(d.rounds)&&num(d.stories)&&bool(d.active)&&num(d.xp)&&num(d.end))||
      !valid(t.best,b=>num(b.last)&&num(b.high)&&num(b.tries)&&bool(b.pass)&&strList(b.missed)&&date(b.date))) throw Error();
    if(!window.confirm('用备份中的 '+stats.total+' 次答题、'+t.xp+' XP 覆盖当前学习进度？词库和设置会保留。'))return;
    const combined={...A.S,progress,read,stats,trip:t};
    localStorage.setItem('ekotoba:v1',JSON.stringify(combined));
    Object.assign(A.S,combined); A.closeModal(); A.go('growth'); toast('学习进度已恢复');
  }
  function chooseFile(){
    const f=document.createElement('input');
    f.type='file'; f.accept='.json';
    f.onchange=async()=>{
      if(!f.files[0])return;
      try{restore(await f.files[0].text());}catch{toast('未能导入，请检查备份文件或浏览器存储空间');}
    };
    f.click();
  }
  function init(){
    state().memory ||= {};checkBadges();A.saveNow();
    document.addEventListener('click',event=>{
      const b=event.target.closest('[data-trip]');
      if(!b||b.disabled)return;
      const act=b.dataset.trip, v=b.dataset.v, r=run;
      if(['home','trip','growth','reading','manage','study','rail','scene','grammar','arcade','quest'].includes(act))return A.go(act);
      if(act==='export')return A.downloadText('ekotoba-'+todayKey()+'.json',backup());
      if(act==='import')return chooseFile();
      if(act==='station'){run=null;return station(+v);}
      if(act==='go'){
        const {next,all}=route();
        return all.length?begin(next||all[0]):A.go('home');
      }
      if(act==='part'||act==='again'){
        const [a,j]=act==='part'?[currentStation,+v]:v.split(',').map(Number);
        const {parts,next}=route(), t=parts[a]?.sets[j];
        if(t&&(t.pass||t.id===next?.id))begin(t);
        return;
      }
      if(act==='review')return begin(null,null,reviewPool().slice(0,6));
      if(act==='read'||act==='story'){
        const x=act==='read'?readings().find(o=>o.id===v):readings().find(o=>lineScore(o)<o.lines.length)||readings()[0];
        return begin(null,x);
      }
      if(act==='backRead'){A.go('reading');A.Reading.openItem(v);return;}
      if(!r)return;
      if(act==='start')question();
      if(act==='say'||act==='listen'){
        const w=act==='say'?r.t.items[+v]:r.items[r.i];
        if(!A.S.settings.sound) toast('请在设置中打开朗读声音');
        else if(!A.Speech.speak(w.ja))toast('设备暂不支持朗读');
      }
      if(act==='pick')pick(+v);
      if(act==='next'&&r.answered&&!r.finished){if(++r.i>=r.items.length)results();else question();}
      if(act==='retry')begin(r.t,r.x,r.review,false);
    });
    document.addEventListener('keydown',event=>{
      if(!run||!$('.t-question')||$('.modal')||event.repeat||event.altKey||event.ctrlKey||event.metaKey)return;
      if(/^[1-4]$/.test(event.key))A.$$('.t-choice')[Number(event.key)-1]?.click();
      if(event.key==='Enter'&&run.answered&&!event.target.closest('button')){event.preventDefault();$('[data-trip="next"]')?.click();}
    });
    window.addEventListener('pagehide',A.saveNow);
  }
  A.Trip={activity(){daily().active=true;},reward:earned,study,rail,home,growth,init,settle,remember,answer,read,mark,readCount,readButton,receipt,xp,backupPanel,stop(){run=null;}};

  // 原创车窗风景，所有图形随离线版内联。
  function landscape(){
    const pine=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path fill="#237770" d="M0 0L-12 26H-7L-17 44H17L7 26H12Z"/><path fill="#145f5e" d="M0 0V44H17L7 26H12Z"/></g>`;
    const bush=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle r="23"/><circle cx="22" cy="2" r="17"/><circle cx="-24" cy="4" r="13"/><circle cx="6" cy="-13" r="14"/></g>`;
    const car=(x)=>`<g transform="translate(${x} 0)">
      <rect x="3" y="178" width="153" height="14" rx="7" fill="#42565d"/>
      <rect y="184" width="161" height="55" rx="9" fill="#ed6048"/>
      <rect y="194" width="161" height="29" fill="#fff2ce"/>
      ${[8,35,61,99,125].map(a=>`<rect x="${a}" y="197" width="21" height="20" rx="3" fill="#24465a"/><path d="M${a+2} 199h16l-16 12z" fill="#42748a"/>`).join('')}
      <rect x="86" y="194" width="9" height="39" rx="2" fill="#c74837"/><rect x="88" y="197" width="5" height="19" fill="#395865"/>
      <path d="M0 228h161" stroke="#ffbd73" stroke-width="2"/><rect x="6" y="236" width="144" height="6" rx="2" fill="#343f4b"/>
      <circle cx="23" cy="242" r="6" fill="#243845"/><circle cx="133" cy="242" r="6" fill="#243845"/>
    </g>`;
    return `<svg class="t-art" viewBox="0 0 700 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="tsky" x2="0" y2="1"><stop stop-color="#95d9e9"/><stop offset=".64" stop-color="#fef1ce"/></linearGradient>
      <linearGradient id="tmist"><stop stop-color="#e2f5ed"/><stop offset=".25" stop-color="#e2f5ed" stop-opacity=".98"/><stop offset=".54" stop-color="#e2f5ed" stop-opacity="0"/></linearGradient>
    </defs>
    <path fill="url(#tsky)" d="M0 0h700v300H0z"/>
    <circle cx="565" cy="78" r="43" fill="#ff9874"/>
    <g fill="#fffdf2"><path d="M272 71q2-12 22-11a22 22 0 0 1 41-3q23-1 26 14Z"/><path d="M532 103q3-9 22-9q14-24 34-4q20-8 28 6q18-1 27 7Z"/><path d="M376 37h82q-5-6-22-6q-11-11-21-3q-15-1-18 5Z"/></g>
    <path fill="#72a4bd" d="M190 188Q367 152 429 69L464 69Q524 144 675 186Z"/>
    <path fill="#548aa8" d="M451 72Q475 132 528 164L598 166Q506 131 464 69Z"/>
    <path fill="#fffcf3" d="M377 118Q411 94 429 69l35 0q21 27 50 47l-29-11 3 12-28-20-8 29-11-24-9 10-3-14-28 24 4-14Z"/>
    <g fill="none" stroke="#345e73" stroke-width="2" stroke-linecap="round"><path d="M363 48q7 0 10 6q1-6 9-8m-38 13q5-1 8 4q1-4 6-6m140-24q5-1 9 5q3-7 9-7"/></g>
    <path fill="#84b8aa" d="M185 192V145Q270 117 385 153T570 149Q638 106 715 112V210Z"/>
    <path fill="#42968b" d="M225 193Q321 134 413 174T612 151Q684 128 710 137V196Z"/>
    <path fill="#77cacc" d="M0 187h700v113H0Z"/>
    <path d="M294 197h115m-88 7h50m-99 17h79m-24 9h85m-100 29h114m-32-47h36" stroke="#dff5df" stroke-width="3" stroke-linecap="round"/>
    ${[581,600,620,636,654,677,693].map((x,i)=>pine(x,151-i*5,1.35)).join('')}
    <path fill="#589e6d" d="M0 267Q140 221 245 250T463 278L700 226V320H0Z"/>
    <path d="M316 249H716" stroke="#365566" stroke-width="8"/>
    <path d="M311 256H710" stroke="#e9ca95" stroke-width="6"/>
    <path d="M360 259L430 304L499 259L569 304L640 259L710 304M430 259V310M569 259V310" stroke="#35576a" stroke-width="6" fill="none"/>
    <path fill="#384450" d="M504 209h200v20H504z"/>${car(554)}${car(386)}
    <path d="M590 177l15-14-16-12h38l-17 12 19 14m-27-14h9" fill="none" stroke="#364e5b" stroke-width="3"/>
    <rect x="379" y="182" width="60" height="59" rx="11" fill="#ce4539"/>
    <rect x="383" y="193" width="52" height="29" rx="5" fill="#263e50"/>
    <path d="M396 221Q390 214 394 199L403 204Q409 202 414 204L424 199Q428 214 422 221Z" fill="#ffc466"/>
    <path d="M399 205q12-7 20 0l3 3h-26Z" fill="#487386"/><path d="M397 208h25" stroke="#203444" stroke-width="3"/>
    <path d="M404 214v1m10-1v1" stroke="#353742" stroke-width="3" stroke-linecap="round"/><circle cx="409" cy="218" r="1.4" fill="#924430"/>
    <rect x="384" y="225" width="50" height="7" rx="3" fill="#ffe4b1"/><circle cx="390" cy="228" r="4" fill="#ffffce"/><circle cx="428" cy="228" r="4" fill="#ffffce"/>
    <rect x="399" y="185" width="20" height="6" rx="2" fill="#fff1b2"/>
    <path d="M0 0h700v300H0z" fill="url(#tmist)"/>
    ${bush(303,286,1.1,'#67ad7c')}${bush(339,293,.9,'#42957b')}${bush(258,309,1.3,'#92cb89')}
    ${bush(662,286,1.5,'#217969')}${bush(612,309,1.5,'#489974')}${bush(531,308,.9,'#71b981')}
    <path d="M714 6Q663 43 593 28M687 22L653 69M716 23L697 121" stroke="#725459" stroke-width="8" fill="none"/>
    ${bush(592,2,1.2,'#eb8994')}${bush(654,47,1.1,'#ef98a0')}${bush(633,11,1.45,'#ffb1b6')}${bush(686,2,1.6,'#ffd1c9')}${bush(705,74,1.26,'#ffb1b6')}
    <g fill="#fff1da">${[575,616,650,681,693,321,284,642,591].map((x,i)=>`<circle cx="${x}" cy="${[4,16,45,19,75,278,273,261,288][i]}" r="3.3"/>`).join('')}</g>
    <g fill="#fd9396">${[[618,71],[646,97],[591,121],[558,143],[325,111],[358,147],[661,120]].map(([x,y])=>`<ellipse transform="translate(${x} ${y}) rotate(-40)" rx="5" ry="2.6"/>`).join('')}</g>
    </svg>`;
  }
})();
