/* N5 / N4 分级学习。数据独立，答题、经验与存档沿用 APP 接口。 */
(function(){
  'use strict';
  const A=APP,{esc:e,$,ICON:I,shuffle}=A,D=JP_LIBRARY;
  const labels={vocab:'词典',grammar:'语法',examples:'例句'};
  const wordById=new Map(D.vocab.map(w=>[w.id,w]));
  const contexts=new Map(D.examples.map(x=>[x.word_id,x]));
  const content={
    vocab:D.vocab.map(w=>({...w,key:'lib::v:'+w.id,ex:contexts.get(w.id)})),
    grammar:D.grammar.map(g=>({...g,key:'g::open:'+g.id})),
    examples:[...D.grammar.map(g=>({...g,key:'lib::s:g:'+g.id})),...D.examples.map(x=>({...x,key:'lib::s:t:'+x.id}))]
  };
  let mode='vocab',level='N5',search='',page=0,run=null,filter='all',showRuby=true;
  const rows=()=>content[mode].filter(x=>x.level===level);
  const best=id=>A.S.trip.best[id];
  const wrong=x=>A.S.trip.last[x.key]===false;
  const due=x=>wrong(x)||A.prog(x)?.due<=Date.now();
  const button=(act,label,v='',cls='t-link',attr='')=>`<button type="button" class="${cls}" data-lib="${act}" data-value="${e(v)}" ${attr}>${label}</button>`;
  const link=(url,txt)=>`<a target="_blank" rel="noopener noreferrer" href="${e(url)}">${e(txt)}</a>`;
  const repo='https://github.com/evanclan/OpenJLPT';
  function credit(){
    return `<details class="lib-credit"><summary>数据来源与授权 · OpenJLPT / JMdict / Tatoeba</summary>
    <p>词典、语法和示例取自 ${link(repo+'/tree/'+D.commit,'OpenJLPT 贡献者，版本 '+D.commit.slice(0,8))}。分级参考 ${link('https://www.tanos.co.uk/jlpt/','Jonathan Waller 的 JLPT 词表')}（CC BY），只作学习参考。语法由 OpenJLPT 贡献者编写。</p>
    <p>词条读音、词性及编号经 OpenJLPT 引自 ${link('https://www.edrdg.org/jmdict/j_jmdict.html','JMdict')}。版权归 James William Breen 与 Electronic Dictionary Research and Development Group 所有，按 ${link('https://www.edrdg.org/edrdg/licence.html','EDRDG 授权条款')} 使用。</p>
    <p>语料库例句来自 ${link('https://tatoeba.org/','Tatoeba')}，日文原句保留作者和编号，采用 ${link('https://creativecommons.org/licenses/by/2.0/fr/','CC BY 2.0 FR')}。朗读使用设备语音。</p>
    <p>本版筛选、去重、调整接续说明，并新增中文释义和译句。分级衍生数据按 ${link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')} 共享。详细署名见 ${link(repo+'/blob/'+D.commit+'/NOTICE.md','上游说明')} 和源码包的 library 文件夹。</p></details>`;
  }
  const groups=(items)=>{
    const len=Math.ceil(items.length/6);
    return Array.from({length:len},(_,i)=>{
      const list=items.slice(Math.floor(items.length*i/len),Math.floor(items.length*(i+1)/len));
      return {list,i,id:'library:'+list.map(x=>x.key).join('|')};
    });
  };
  const allGroups=Object.values(content).flatMap(a=>['N5','N4'].flatMap(l=>groups(a.filter(x=>x.level===l))));
  function banner(report=false){
    const passed=allGroups.filter(g=>best(g.id)?.pass).length;
    return `<section class="lib-banner"><div><b>分级学习　N5 / N4</b><small>${report?'已通过 '+passed+' / '+allGroups.length+' 组 · 各项已掌握':'每组 4–6 题 · 已通过 '+passed+' / '+allGroups.length+' 组'}</small></div>
      ${Object.keys(labels).map(k=>button('jump',labels[k]+' <b>'+(report?content[k].filter(A.isMastered).length+' / ':'')+content[k].length+'</b>'+I.next,k,'lib-jump')).join('')}</section>`;
  }
  function ruby(x){
    if(!x.ruby||!showRuby)return e(x.ja);
    return e(x.ruby).replace(/\{([^{}|]+)\|([^{}|]+)\}/g,'<ruby>$1<rt>$2</rt></ruby>');
  }
  function source(x){
    return x.author?link('https://tatoeba.org/sentences/show/'+x.id,'Tatoeba #'+x.id+' · '+x.author):'OpenJLPT · '+e(x.pattern);
  }
  const sound=x=>button('say',I.sound,x.key,'icon-btn sm','aria-label="朗读日语"');
  function inside(x,kind=mode){
    if(kind==='vocab')return `<b lang="ja">${e(x.word)}</b>　${(showRuby?e(x.reading):'')} <small>${showRuby?e(x.romaji)+' · ':''}JMdict #${x.jmdict_id}</small><div>${e(x.zh)}</div>
      ${x.ex?`<details><summary>查看例句</summary><div lang="ja">${ruby(x.ex)}</div>${e(x.ex.zh)}<small>${source(x.ex)}</small></details>`:''}`;
    return `${kind==='grammar'?'<b lang="ja">'+e(x.pattern)+'</b>　'+e(x.note)+'<div class="lib-form">'+e(x.formation)+'</div>':''}
      <div class="lib-ja" lang="ja">${ruby(x)}</div><div>${e(x.zh)}</div>
      <small>${source(x)}${x.word_id?'　·　'+e(wordById.get(x.word_id).word):''}</small>`;
  }
  function card(x){
    const tag=wrong(x)?'需再练':A.isMastered(x)?'已掌握':A.prog(x)?'学习中':'未练';
    return `<article class="lib-card"><div>${inside(x)}</div><aside>${sound(x)}<small>${tag}</small></aside></article>`;
  }
  const status=(n,m)=>n+' / '+m;
  const mark=(value,selected)=>value===selected?'on':'';
  function show(){
    run=null;
    const a=rows(), sets=groups(a), index=sets.findIndex(g=>!best(g.id)?.pass), count=sets.filter(g=>best(g.id)?.pass).length;
    const pending=a.filter(due).length;
    $('#view').innerHTML=`<div class="trip lib">
    <div class="lib-title"><div><h1>分级学习</h1><small>等级为社区估计，随时可以换组或复测。</small></div>
    <div class="seg">${['N5','N4'].map(l=>button('level',l,l,mark(l,level))).join('')}</div></div>
    <div class="lib-tabs">${Object.entries(content).map(([k,items])=>button('mode',labels[k]+'　'+items.filter(x=>x.level===level).length,k,mark(k,mode))).join('')}</div>
    <section class="t-panel lib-plan"><div><h2>${level} · ${labels[mode]} <small>${status(count,sets.length)} 组通过</small></h2>
      <div class="t-bar"><i style="width:${100*count/sets.length}%"></i></div>
      <small>已掌握 ${status(a.filter(A.isMastered).length,a.length)}　·　最近答错 ${a.filter(wrong).length} 题</small></div>
      <div class="lib-actions">${button('review','错题与到期 '+pending,'','btn sm',pending?'':'disabled')}${button('learn',index<0?'从头复测':'学习第 '+(index+1)+' 组',Math.max(0,index),'t-cta')}</div>
    </section>
    <details class="lib-picker"><summary>选择任意一组 · 已通过的可以再次挑战</summary>
    <div>${sets.map(g=>button('learn',(g.i+1)+(best(g.id)?.pass?' ✓':''),g.i,'btn sm '+(best(g.id)?.pass?'checked':''))).join('')}</div></details>
    <section class="t-panel lib-list"><div class="lib-find">
      <input id="lib-search" type="search" placeholder="${mode==='vocab'?'查日语、中文、假名或罗马音':'查日语、中文或语法用法'}" aria-label="在当前级别搜索" value="${e(search)}">
      <select id="lib-filter" aria-label="筛选学习状态">${[['all','全部'],['bad','需再练'],['new','未练过'],['ok','已掌握']].map(([k,t])=>'<option value="'+k+'" '+(k===filter?'selected':'')+'>'+t+'</option>').join('')}</select>
      ${button('ruby',showRuby?'隐藏注音':'显示注音')}</div>
      <div id="lib-results"></div></section>${credit()}</div>`;
    results();window.scrollTo(0,0);
  }
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
  function results(){
    const needle=norm(search.trim());
    const a=rows().filter(x=>filter==='bad'?wrong(x):filter==='new'?!A.prog(x):filter==='ok'?A.isMastered(x):true)
      .filter(x=>!needle||norm([x.word,x.reading,x.romaji,x.zh,x.pattern,x.note,x.ja,x.formation,x.ruby,x.author].join(' ')).includes(needle));
    page=Math.max(0,Math.min(page,Math.ceil(a.length/12)-1));
    const pager=`<div class="lib-pages"><small>共 ${a.length} 条</small>${button('prev','上一页','','btn sm',page?'':'disabled')}<span>${page+1} / ${Math.max(1,Math.ceil(a.length/12))}</span>${button('nextpage','下一页','','btn sm',(page+1)*12>=a.length?'disabled':'')}</div>`;
    $('#lib-results').innerHTML=a.length?pager+'<div class="lib-cards">'+a.slice(page*12,page*12+12).map(card).join('')+'</div>'+pager:'<p>当前级别没有匹配项，可以切换级别或更换关键词。</p>';
  }
  function frame(body){
    $('#view').innerHTML=`<div class="trip narrow lib"><div class="t-head">${button('list',I.back+'返回')}<strong>${level} · ${labels[mode]} · ${run.title}</strong><b>+${A.Trip.xp()-run.start} XP</b></div>${body}${credit()}</div>`;
    window.scrollTo(0,0);
  }
  function learn(i,skip=false){
    const a=rows(),g=i<0?null:groups(a)[i];
    const items=g?g.list:a.filter(due).sort((a,b)=>Number(wrong(b))-Number(wrong(a))||A.prog(a).due-A.prog(b).due).slice(0,6);
    if(!items.length)return show();
    run={idx:i,items:shuffle(items),i:0,id:g?.id,old:g?best(g.id):null,review:!g,ok:[],wrong:[],start:A.Trip.xp(),course:mode,title:g?'第 '+(i+1)+' 组':'到期复习'};
    if(!g||skip||run.old)return ask();
    run.preview=true;
    frame(`<section class="t-panel"><h2>本组 ${items.length} 题 <small>答对 ${Math.ceil(items.length*.75)} 题通过</small></h2>
      <p>${run.old?'上次 '+run.old.last+' 题答对，最好成绩 '+run.old.high+' 题。':'先熟悉本组内容，点喇叭听读音。'}</p>
      ${button('quiz','开始挑战'+I.next,'','t-cta wide')}${items.map(card).join('')}${button('quiz','开始挑战'+I.next,'','t-cta wide')}</section>`);
  }
  const readings={'の方が':'のほうが','の中で':'のなかで','一番':'いちばん','前に':'まえに','後で':'あとで','行く':'いく','好き':'すき','嫌い':'きらい','上手':'じょうず','下手':'へた','全然':'ぜんぜん','何':'なに','誰':'だれ','間':'あいだ','方':'かた','中':'ちゅう','予定':'よてい','思う':'おもう','言う':'いう','始める':'はじめる','終わる':'おわる','続ける':'つづける','出す':'だす','尊敬語':'そんけいご','謙譲語':'けんじょうご','構わない':'かまわない','目':'め'};
  const patternReading=s=>Object.entries(readings).reduce((a,[b,k])=>a.split(b).join(k),s);
  const value=x=>mode==='vocab'?x.reading:mode==='grammar'?x.note:x.zh;
  const prompt=x=>mode==='vocab'?x.zh:mode==='grammar'?x.pattern+'　'+A.Furigana.reading(x):A.Furigana.reading(x);
  function ask(){
    const r=run,x=r.items[r.i],choices=new Set([value(x)]);
    r.lock=false;
    for(const q of shuffle(rows())){
      if(mode==='vocab' ? q.word!==x.word && q.zh!==x.zh : prompt(q)!==prompt(x) && q.ja!==x.ja)choices.add(value(q));
      if(choices.size>=4)break;
    }
    const opts=shuffle([...choices]); r.correct=opts.indexOf(value(x));
    frame(`<div class="t-status"><b>第 ${r.i+1} / ${r.items.length} 题</b><span>已答对 ${r.ok.length}</span></div>
      <div class="t-bar"><i style="width:${100*r.i/r.items.length}%"></i></div>
      <section class="t-panel t-question"><small>${mode==='vocab'?'选择对应的日语读音':mode==='grammar'?'这个句型在例句中起什么作用？':'选出最贴切的中文意思'}</small>
      <h2>${mode==='vocab'?e(x.zh):'<span lang="ja">'+(mode==='grammar'?e(patternReading(x.pattern))+'<br>':'')+e(A.Furigana.reading(x))+'</span>'}</h2>
      ${mode==='vocab'?'':sound(x)+(x.author?'<small>'+source(x)+'</small>':'')}
      <div class="t-choices">${opts.map((o,i)=>button('answer','<i>'+(i+1)+'</i>'+e(o),i,'t-choice')).join('')}</div>
      <div id="lib-feedback" aria-live="polite"></div></section>`);
  }
  function answer(i){
    const r=run;
    if(!r||r.lock||r.finished)return;
    r.lock=true;
    const x=r.items[r.i],ok=i===r.correct;
    (ok?r.ok:r.wrong).push(x);
    if(mode==='vocab')A.Trip.remember(x,ok,{old:!r.preview&&r.old,review:r.review});
    A.record(x,ok);
    if(A.S.settings.autoSpeak)A.Speech.speak(x.reading||x.ja);
    A.$$('.lib .t-choice').forEach((b,j)=>{b.disabled=true;if(j===r.correct)b.classList.add('right');else if(j===i)b.classList.add('wrong');});
    const last=r.i===r.items.length-1;
    if(last)A.Trip.settle(r);
    $('.lib .t-head b').textContent='+'+(A.Trip.xp()-r.start)+' XP';
    $('.lib .t-status span').textContent='已答对 '+r.ok.length;
    $('.lib .t-bar i').style.width=100*(r.i+1)/r.items.length+'%';
    $('#lib-feedback').innerHTML=`<div class="t-answer ${ok?'right':'wrong'}"><div><strong>${ok?'答对了':'再看一遍'}</strong><br>${inside(x)}</div>${sound(x)}</div>${button('next',last?'查看结果':'下一题','','t-cta wide')}`;
    $('#lib-feedback').scrollIntoView({block:'nearest'});
  }
  function finish(){
    const r=run,n=r.ok.length;r.finished=true;
    const fixed=r.ok.filter(x=>r.old?.missed.includes(x.key));
    const next=groups(rows()).find(g=>!best(g.id)?.pass);
    frame(`<section class="t-panel t-result"><h1>${r.review?'复习完成':r.passed?'顺利过关！':'再来一次'}　${status(n,r.items.length)}</h1>
      <p>${r.old?'上次答对 '+r.old.last+' 题，本次答对 '+n+' 题。':'本轮获得 '+(A.Trip.xp()-r.start)+' XP。'}</p>
      ${A.Town.shortcut()}
      ${fixed.length?'<div class="t-notice">这次答对了　'+fixed.map(x=>e(x.word||x.ja)).join('、')+'</div>':''}
      ${r.wrong.length?'<h2>再练一遍</h2>'+r.wrong.map(card).join(''):''}
      <div class="t-controls">${button('retry','复测本组','','btn')}${next&&r.passed&&!r.review?button('learn','学习第 '+(next.i+1)+' 组',next.i,'t-cta'):button('list','回到列表','','t-cta')}</div></section>`);
  }
  const reset=()=>{search='';page=0;filter='all';};
  document.addEventListener('input',ev=>{if(ev.target.id==='lib-search'){search=ev.target.value;page=0;results();}});
  document.addEventListener('change',ev=>{if(ev.target.id==='lib-filter'){filter=ev.target.value;page=0;results();}});
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-lib]');if(!b||b.disabled)return;
    const act=b.dataset.lib,v=b.dataset.value;
    if(act==='jump'){mode=v;reset();return A.go('library');}
    if(act==='level'){level=v;reset();return show();}
    if(act==='mode'){mode=v;reset();return show();}
    if(act==='list')return show();
    if(act==='ruby'){showRuby=!showRuby;b.textContent=showRuby?'隐藏注音':'显示注音';return results();}
    if(act==='prev'||act==='nextpage'){page+=act==='prev'?-1:1;results();$('.lib-find').scrollIntoView({block:'start'});return;}
    if(act==='say'){
      const x=content[mode].find(w=>w.key===v);
      if(x&&!A.Speech.speak(x.reading||x.ja))A.toast('请检查朗读设置和设备语音');
    }
    if(act==='learn')return learn(+v);
    if(act==='review')return learn(-1);
    if(!run)return;
    if(act==='quiz')ask();
    if(act==='answer')answer(+v);
    if(act==='next'&&run.lock&&!run.finished){if(++run.i===run.items.length)finish();else ask();}
    if(act==='retry'){
      if(!run.review)return learn(run.idx,true);
      run={...run,i:0,start:A.Trip.xp(),ok:[],wrong:[],finished:false,items:shuffle(run.items)};ask();
    }
  });
  document.addEventListener('keydown',ev=>{
    if(!run||ev.repeat||ev.ctrlKey||ev.altKey||ev.metaKey||$('.modal')||!$('.lib .t-question'))return;
    if(/^[1-4]$/.test(ev.key))A.$$('.lib .t-choice')[+ev.key-1]?.click();
    if(ev.key==='Enter'&&run.lock&&!ev.target.closest('button')){ev.preventDefault();$('[data-lib="next"]')?.click();}
  });
  A.Library={show,stop(){run=null;},banner,credit};
})();
