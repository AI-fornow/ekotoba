/* 在样式表加载前确定配色，切换时不重新渲染练习。 */
(function(){
  'use strict';
  const key='ekotoba:appearance', modes=['auto','light','dark'];
  const root=document.documentElement, media=matchMedia('(prefers-color-scheme: dark)');
  let mode='auto';
  try{const value=localStorage.getItem(key);if(modes.includes(value))mode=value;}catch{}
  function apply(){
    const night=mode==='dark'||(mode==='auto'&&(window.IslandApp?.night?.()??media.matches));
    root.dataset.theme=night?'dark':'light';
    root.style.colorScheme=root.dataset.theme;
    document.querySelector('meta[name=theme-color]').content=night?'#121f31':'#ffffff';
    window.IslandApp?.bars?.(night);
  }
  window.EkoTheme={
    apply,
    choose(value){
      if(!modes.includes(value))return;
      mode=value;apply();
      try{localStorage.setItem(key,mode);}catch{window.APP?.toast('外观仅在本次打开时生效');}
    },
    panel(){
      return '<fieldset class="appearance"><legend>外观</legend><div>'+modes.map((v,i)=>
        '<label><input type="radio" name="appearance" value="'+v+'" '+(v===mode?'checked':'')+'><span><i class="swatch '+v+'"></i>'+['跟随系统','浅色','深色'][i]+'</span></label>'
      ).join('')+'</div></fieldset>';
    }
  };
  if(media.addEventListener)media.addEventListener('change',apply);else media.addListener(apply);
  window.addEventListener('pageshow',apply);
  apply();
})();
