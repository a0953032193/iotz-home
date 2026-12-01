'use strict';
function readSaved(name,fallback){try{return JSON.parse(localStorage.getItem(name))??fallback;}catch{return fallback;}}
function saveLocal(name,value){try{localStorage.setItem(name,JSON.stringify(value));}catch{}}
const prefsKey='iotz-tablet-prefs';
const stored=readSaved(prefsKey,{})||{};
const prefs={lang:['zh','dual','en'].includes(stored.lang)?stored.lang:'zh',live:stored.live!==false,speed:[2,5,10].includes(stored.speed)?stored.speed:5,intro:stored.intro!==false};
const englishNodes=new WeakMap(), englishAttributes=new WeakMap();
const lowerWords=new Map(Object.entries(zhHant).map(([k,v])=>[k.toLowerCase(),v]));
for(const i of catalogItems){zhHant[i.en]=i.zh;}
function chinese(s){
 if(zhHant[s])return zhHant[s];
 if(s.includes(' · '))return s.split(' · ').map(chinese).join(' · ');
 if(lowerWords.has(s.toLowerCase()))return lowerWords.get(s.toLowerCase());
 let m;
 if((m=s.match(/^(.+?) (dashboard|history|on|off|fan|proposed layout|room readings)$/i)))return chinese(m[1])+({dashboard:'儀表板',history:'紀錄',on:'已開啟',off:'已關閉',fan:'風量','proposed layout':'配置','room readings':'環境讀數'}[m[2].toLowerCase()]);
 if((m=s.match(/^(\d+) running$/)))return m[1]+' 台運轉中';
 if((m=s.match(/^(\d+)% open$/)))return '開度 '+m[1]+'%';
 if((m=s.match(/^([\d–.,\s]+) (people|devices|controls|events|samples|min|items)$/)))return m[1]+' '+chinese(m[2]);
 if((m=s.match(/^Forecast at (.+)$/)))return m[1]+' 預報';
 if((m=s.match(/^Humidity target (.+)$/)))return '目標濕度 '+m[1];
 if((m=s.match(/^Room humidity is (.+?)% RH. The dehumidifier is on with a (.+?)% target\.$/)))return '室內濕度為 '+m[1]+'% RH。除濕機已開啟，目標濕度為 '+m[2]+'%。';
 if((m=s.match(/^(Reconnect|Disconnect|Open) (.+)$/)))return ({Reconnect:'重新連線：',Disconnect:'中斷連線：',Open:'開啟'}[m[1]])+chinese(m[2]);
 if((m=s.match(/^(?:Simulated appliance|Home hub|Simulated controller) confirmed at ([\d:]+)\.$/)))return '控制器已於 '+m[1]+' 確認。';
 if((m=s.match(/^sample ([\d:]+) received\.$/)))return '已收到 '+m[1]+' 的樣本。';
 if((m=s.match(/^Resident selected the (.+?) layout plan\.$/)))return '已選擇「'+chinese(m[1])+'」配置。';
 if((m=s.match(/^Last room sample at ([\d:]+)\. A newer sample is needed to assess humidity\.$/)))return '上次室內取樣為 '+m[1]+'，取得新樣本後可重新評估濕度。';
 if((m=s.match(/^The room is (.+?)% RH, at or below the (.+?)% target\.$/)))return '室內濕度為 '+m[1]+'% RH，已達到目標 '+m[2]+'%。';
 if((m=s.match(/^Room humidity is (.+?)% RH\. The dehumidifier is off with a (.+?)% target\.$/)))return '室內濕度為 '+m[1]+'% RH，除濕機關閉中，目標為 '+m[2]+'%。';
 if((m=s.match(/^(requested|confirmed) (.*?)[.]$/)))return (m[1]==='requested'?'已要求：':'已確認：')+chinese(m[2])+ '。';
 if((m=s.match(/^The room sensor reports (.+?)% RH\. Device target (.+?)%\.$/)))return '室內濕度為 '+m[1]+'% RH，設備目標為 '+m[2]+'%。';
 if((m=s.match(/^The living area is (.+?)% RH\. The dehumidifier is off with a (.+?)% target\.$/)))return '客廳濕度為 '+m[1]+'% RH，除濕機關閉中，目標為 '+m[2]+'%。';
 if((m=s.match(/^(on|off), (.+)$/)))return chinese(m[1])+'，'+chinese(m[2]);
 if((m=s.match(/^(?:·\s*)(.+)$/)))return '· '+chinese(m[1]);
 return s;
}
function displayText(raw){
 const s=raw.trim();if(!s||prefs.lang==='en')return raw;
 const z=chinese(s);return z===s?raw:raw.replace(s,prefs.lang==='dual'?z+' / '+s:z);
}
function localize(root=document.body){
 document.documentElement.lang=prefs.lang==='en'?'en':'zh-Hant';
 document.documentElement.dataset.language=prefs.lang;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const n=walker.currentNode;
  if(n.parentElement.closest('script,style,svg,[data-literal],.ring-number'))continue;
  const old=englishNodes.get(n),src=old&&n.data===old.out?old.src:n.data,out=displayText(src);
  if(n.data!==out)n.data=out;englishNodes.set(n,{src,out});
 }
 for(const el of root.querySelectorAll('[aria-label],[placeholder],[alt]')){
  const cache=englishAttributes.get(el)||{};
  for(const key of ['aria-label','placeholder','alt']){
   if(!el.hasAttribute(key))continue;
   const value=el.getAttribute(key),old=cache[key],src=old&&value===old.out?old.src:value,out=displayText(src);
   if(value!==out)el.setAttribute(key,out);cache[key]={src,out};
  }englishAttributes.set(el,cache);
 }
}
function settingsContent(){
 const options=(prop,values,current)=>'<select data-pref="'+prop+'">'+values.map(([value,label])=>'<option value="'+value+'" '+(String(value)===String(current)?'selected':'')+'>'+label+'</option>').join('')+'</select>';
 const row=(title,input)=>'<label class="pref-row"><span>'+title+'</span>'+input+'</label>';
 return '<div class="pref-head"><h2>Settings</h2><button class="secondary" data-settings-close>Close</button></div>'+
 row('Language',options('lang',[['zh','繁體中文'],['dual','中英對照 / Bilingual'],['en','English']],prefs.lang))+
 row('Live readings',options('live',[['true','Enabled'],['false','Disabled']],prefs.live))+
 row('Refresh interval',options('speed',[[2,'Every 2 seconds'],[5,'Every 5 seconds'],[10,'Every 10 seconds']],prefs.speed))+
 row('Interface motion',options('motion',[['','Follow system'],['play','Enabled'],['pause','Disabled']],motionChoice))+
 row('Opening sequence',options('intro',[['true','Enabled'],['false','Disabled']],prefs.intro))+notificationSettings();
}
function openSettings(){const dialog=$('settings');dialog.innerHTML=settingsContent();localize(dialog);dialog.showModal();}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-settings-open]'))openSettings();
 if(e.target.closest('[data-settings-close]'))$('settings').close();
});
document.addEventListener('change',e=>{
 const prop=e.target.dataset.pref;if(!prop)return;const value=e.target.value;
 if(prop==='motion'){motionChoice=value;try{localStorage.setItem('iotz-motion-mode',value)}catch{}syncMotion();}
 else{prefs[prop]=prop==='speed'?Number(value):prop==='lang'?value:value==='true';saveLocal(prefsKey,prefs);}
 scheduleLive();render();localize($('settings'));
});
