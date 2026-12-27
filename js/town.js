/* 潮见町 · 用每日答对记录结算收入，城镇建设独立存档 */
(function(){
'use strict';
const A=APP,{esc:e,ICON:I,$}=A;
const shops=[
 ['面包房','パン屋','#de6447','パン',[
 ['食パンを二枚ください。','两片吐司','两个面包圈','两盒牛奶','枚（まい）用来数薄而平的东西。'],
 ['温めなくてもいいです。','不用加热','加热一下','切成两半','なくてもいい 表示不做也可以。'],
 ['パンは別々の袋に入れてください。','分开装袋','放在一起','不用袋子','別々（べつべつ）是分开的意思。']]],
 ['花店','花屋','#c36388','花',[
 ['白い花を三本お願いします。','三枝白花','三枝红花','两枝白花','三本读作 さんぼん。'],
 ['母にあげる花を探しています。','送给母亲','母亲送我','送给老师','に 标明礼物的接收者。'],
 ['明日の朝までに届けてください。','最晚明早送到','明晚再送','今天不配送','までに 表示截止时间。']]],
 ['茶屋','お茶屋','#238770','茶',[
 ['冷たいお茶をください。','一杯凉茶水','一杯热茶','一杯咖啡','冷たい（つめたい）形容触感凉。'],
 ['砂糖を入れないでください。','不加糖','多加糖','另加冰','ないでください 表示请不要做。'],
 ['雨がやむまで、ここで待ちます。','在店里等雨停','雨停后再来','冒雨回去','やむ 表示雨停，まで 表示持续到该时刻。']]],
 ['书屋','本屋','#49649b','本',[
 ['日本語の辞書はどこですか。','找日语词典','找漫画','找报纸','辞書（じしょ）是词典。'],
 ['この本を取り寄せてもらえますか。','帮忙订这本书','退货','包成礼物','取り寄せる 表示从其他地方订来。'],
 ['この雑誌はもう売り切れました。','已经售罄','尚未发售','今天打折','売り切れる 表示卖完。']]],
 ['旅馆','旅館','#9b6553','宿',[
 ['一泊二日でお願いします。','住一晚','住两晚','只吃午饭','一泊二日（いっぱくふつか）是两天一夜。'],
 ['海が見える部屋がいいです。','安排海景房','安排山景房','安排无窗房','見える 表示能看见。'],
 ['荷物を預かっていただけませんか。','寄存行李','寄出包裹','取回行李','預かる 是替人保管。']]],
 ['渡船站','船着き場','#277f9f','船',[
 ['島までの切符を一枚ください。','一张去岛上的票','两张返程票','一张火车票','まで 指出目的地。'],
 ['次の船は何時に出ますか。','问下一班开船时间','问票价','问到达时间','出る 在这里指发船。'],
 ['風が強いので、今日は欠航です。','大风停航','提前出发','晚点一小时','欠航（けっこう）表示取消航班或船班。']]]
];
const spoken=[
 ['しょくパンをにまいください。','あたためなくてもいいです。','パンはべつべつのふくろにいれてください。'],
 ['しろいはなをさんぼんおねがいします。','ははにあげるはなをさがしています。','あしたのあさまでにとどけてください。'],
 ['つめたいおちゃをください。','さとうをいれないでください。','あめがやむまで、ここでまちます。'],
 ['にほんごのじしょはどこですか。','このほんをとりよせてもらえますか。','このざっしはもううりきれました。'],
 ['いっぱくふつかでおねがいします。','うみがみえるへやがいいです。','にもつをあずかっていただけませんか。'],
 ['しままでのきっぷをいちまいください。','つぎのふねはなんじにでますか。','かぜがつよいので、きょうはけっこうです。']
];
const prices=[10,30,65],fmt=n=>String(n).padStart(2,'0');
const get=()=>A.S.trip.town||={levels:[1,0,0,0,0,0],paid:{},stamps:[],spent:0};
function valid(t){
 if(t===undefined)return true;
 return t&&Array.isArray(t.levels)&&t.levels.length===6&&t.levels.every(l=>Number.isInteger(l)&&l>=0&&l<=3)&&
 Array.isArray(t.stamps)&&t.stamps.every(k=>/^[0-5]-[0-2]$/.test(k))&&t.paid&&typeof t.paid==='object'&&
 Object.entries(t.paid).every(([k,v])=>/^\d{4}-\d\d-\d\d:[0-5]$/.test(k)&&v===true)&&Number.isSafeInteger(t.spent)&&t.spent>=0;
}
const coins=()=>Math.floor(A.Trip.xp()/5)+Object.keys(get().paid).length*4-get().spent;
const stars=()=>get().levels.reduce((s,l)=>s+l,0);
const money=()=>'<span class="tm-cash"><i>¥</i>'+coins()+' 金币</span>';
const shortcut=()=>`<button class="tm-link" data-town="enter"><span>${I.grid} 潮见町</span><small>${get().levels.filter(Boolean).length}/6 店铺营业</small>${money()}${I.next}</button>`;
const key=i=>A.todayKey()+':'+i;
const open=i=>get().levels[i]>0;
let selected=0,view='',order=0,choices=[],msg='';
const btn=(act,v,s,c='btn',more='')=>`<button class="${c}" data-town="${act}" data-id="${v}" ${more}>${s}</button>`;
function art(i){
 const [name,ja,color,sign]=shops[i],lv=get().levels[i];
 return `<svg viewBox="0 0 150 116" aria-hidden="true">
 <ellipse cx="75" cy="102" rx="66" ry="10" fill="#468362" opacity=".26"/>
 <g fill="#478e5b"><circle cx="19" cy="84" r="13"/><circle cx="129" cy="80" r="17"/></g>
 ${!lv?'<path d="M15 94L74 63 139 93 75 111Z" fill="#f0d7a0"/><path d="M75 49V95" stroke="#865843" stroke-width="8"/><rect x="48" y="38" width="54" height="36" rx="6" fill="#ab7348"/><path d="M75 46v20M65 56h20" stroke="#fff8df" stroke-width="5"/>':`
 ${lv>=2?'<path d="M45 46V15H106V46" fill="#f5daac"/><path d="M36 22L54 3H98L116 22Z" fill="'+color+'"/><path stroke="#805847" stroke-width="9" d="M63 26v13M89 26v13"/>':''}
 <rect x="26" y="49" width="99" height="53" rx="3" fill="#ffecc2"/>
 <path d="M26 100H125M26 59H125" stroke="#935937" stroke-width="6"/>
 <rect x="38" y="64" width="36" height="26" rx="2" fill="#6faaa7" stroke="#975941" stroke-width="4"/>
 <path d="M56 64V90M38 77H74" stroke="#fff0c9" stroke-width="3"/>
 <path fill="#82533f" d="M85 62h29v40H85z"/><path fill="#ffe2a2" d="M90 67h19v16H90z"/>
 <path fill="${color}" d="M12 52L36 23H114L138 52v6H12Z"/>
 <path d="M12 55H138" stroke="#653d38" stroke-width="5"/>
 <path d="M22 54H130" stroke="#fff4d2" stroke-width="9" stroke-dasharray="9 9"/>
 <rect x="46" y="28" width="58" height="22" rx="5" fill="#fff8df"/><text x="75" y="44" text-anchor="middle" font-size="15" font-weight="bold" fill="#563932">${sign}</text>
 ${lv===3?'<path stroke="#663c32" stroke-width="3" d="M18 53V92M131 53V92"/><g fill="#ffb431" stroke="#d85132" stroke-width="3"><ellipse cx="18" cy="73" rx="9" ry="12"/><ellipse cx="131" cy="73" rx="9" ry="12"/></g>':''}`}
 </svg>`;
}
function landscape(){
 return `<div class="tm-map"><svg class="tm-bg" viewBox="0 0 600 400" preserveAspectRatio="none" aria-hidden="true">
 <rect width="600" height="400" fill="#a1dfec"/><circle cx="491" cy="48" r="29" fill="#fff1a4"/>
 <path fill="#67ac97" d="M0 93L74 29 133 76 210 18 308 85 378 49 460 90 550 49 600 84V200H0"/>
 <path fill="#acd782" d="M0 98Q101 58 270 101T600 94V400H0Z"/>
 <path fill="none" stroke="#f7e3b6" stroke-width="27" d="M0 191H600M108 175V318M300 175V360M492 175V318M0 328H600"/>
 <path fill="#5dc4c9" stroke="#fff3ce" stroke-width="8" d="M-10 350Q120 385 290 356T620 354V420H-10Z"/>
 ${[0,1,2,3,4,5,6,7,8].map((n)=>'<path d="M'+(n*70)+' 382h28" stroke="#dffff9" stroke-width="3" stroke-linecap="round"/>').join('')}
 ${open(5)?'<path fill="#9c5944" d="M414 366h92l-14 14h-62Z"/><path fill="white" d="M458 323v40h-36Z"/><path fill="#f96951" d="M463 320v43h27Z"/>':''}
 </svg><div class="tm-places">${shops.map(([name],i)=>btn('pick',i,art(i)+'<b>'+name+' '+(open(i)?'★'.repeat(get().levels[i]):'＋')+'</b>','tm-lot '+(selected===i?'chosen':''))).join('')}</div></div>`;
}
function show(){
 selected=get().levels.findIndex((v,i)=>v&&!get().paid[key(i)]);
 selected=Math.max(0,selected);view=msg='';paint();
}
function paint(){
 const t=get(),i=selected,l=t.levels[i],price=prices[l],paid=t.paid[key(i)],[name,ja,,,orders]=shops[i],q=orders[order];
 const next=l===0?'开店':l===1?'加盖二楼':'挂起灯笼';
 const orderBox=view==='ask'||view==='done';
 $('#view').innerHTML=`<div class="trip tm">
 <div class="tm-head"><div><h1>潮见町</h1><small>繁荣度 ${stars()} / 18　·　${stars()===18?'灯火满街':stars()>=10?'繁华商街':stars()>=5?'海边集市':'初晴小港'}</small></div>${money()}</div>
 ${landscape()}
 <section class="t-panel tm-shop"><h2>${name}　<small lang="ja">${ja}</small><small>${l?'★'.repeat(l):'空地'}</small></h2>
 ${orderBox?`<div class="tm-q"><b lang="ja">${view==='ask'?spoken[i][order]:q[0]}</b>${btn('speak',i,I.sound,'icon-btn','aria-label="朗读"')}</div>
 ${view==='ask'?choices.map(j=>btn('answer',j,q[j],'btn wide')).join(''):'<p>'+q[1]+'　·　'+q[4]+'</p>'+btn('close',i,'回到店铺','btn primary')}`:
 `<p>${l?paid?'今天的订单已完成，可以继续练习。':'听懂顾客的请求，完成今天的订单可得 4 金币。':'开店后，每天会有新的日语订单。'}</p>
 <div class="tm-actions">${l?btn('order',i,paid?'重练订单':'接单 +4','btn primary'):''}
 ${l<3?btn('build',i,next+' · '+price+' 金币','btn '+(l?'':'primary'),price>coins()?'disabled':''):'<b>已满级</b>'}
 ${l<3&&coins()<price?btn('study',0,'还差 '+(price-coins())+' 枚，去闯关'+I.next,'t-link'):''}</div>`}
 ${msg?'<div class="t-notice" role="status">'+e(msg)+'</div>':''}
 </section><section class="t-panel"><h2>小镇手账 <small>已听懂 ${t.stamps.length} / 18 条</small></h2>
 <p>每累计 5 XP 自动换得 1 金币，等级和经验保留。每店每天首单额外奖励 4 金币。每家店有 3 条轮换对话，升到满级可点亮灯笼。</p>
 ${t.stamps.map(k=>{const [a,b]=k.split('-'),o=shops[a][4][b];return '<details><summary>'+o[0]+'</summary><p>'+o[1]+' · '+o[4]+'</p></details>'}).join('')}
 ${btn('study',0,'继续词汇闯关','btn')}${btn('grade',0,'分级学习','btn')}</section></div>`;
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-town]');if(!b||b.disabled)return;
 const act=b.dataset.town,n=+b.dataset.id;
 if(act==='enter')return A.go('town');
 if(act==='study'){A.go('trip');$('.t-copy [data-trip="go"]')?.click();return;}
 if(act==='grade')return A.go('library');
 const t=get(),i=selected,l=t.levels[i];
 if(act==='speak'){if(!A.Speech.speak(shops[i][4][order][0]))A.toast('请检查设备日语语音');return;}
 msg='';
 if(act==='pick'){selected=n;view='';}
 if(act==='close')view='';
 if(act==='build'&&l<3&&coins()>=prices[l]){
   t.spent+=prices[l];t.levels[i]++;msg=['开张了！现在可以接单。','二楼建好了！','灯笼亮了，店铺已满级！'][l];
 }
 if(act==='order'&&l){
   const date=new Date();order=(Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)+i)%3;
   choices=A.shuffle([1,2,3]);view='ask';
 }
 if(act==='answer'&&view==='ask'){
   const id=i+'-'+order,ok=n===1;
   A.record({key:'town::'+id},ok);
   if(ok){
     if(!t.stamps.includes(id))t.stamps.push(id);
     msg=t.paid[key(i)]?'回答正确，今日订单奖励已领取。':'交付成功！订单奖励 +4 金币';
     t.paid[key(i)]=true;view='done';
   }else msg='再想想。'+shops[i][4][order][4];
 }
 A.saveNow();paint();
 if(!A.storageOK)A.toast('无法保存，请及时导出存档');
});
A.Town={show,shortcut,valid};
})();
