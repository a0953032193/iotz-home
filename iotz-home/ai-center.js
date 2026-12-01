'use strict';

// One persisted record per condition and a bounded local log of meaningful changes.
const insightStoreKey='iotz-insight-center-v1';
const insightRank={advice:1,watch:2,alert:3};
const insightLevels={
 alert:['警示','Alert'],watch:['留意','Watch'],advice:['建議','Advice']
};
const insightChannels={
 wind:['風','Wind'],light:['光','Light'],heat:['熱','Heat'],sound:['音','Sound'],
 water:['水','Water'],power:['電','Power'],outdoor:['室外','Outdoor'],
 device:['設備','Appliances'],scenes:['情境家具','Scene furniture'],overview:['住宅','Home']
};
const insightChanges={
 new:['新增','Opened'],raised:['等級升高','Escalated'],lowered:['等級下降','De-escalated'],
 seen:['已確認','Acknowledged'],resolved:['已解除','Resolved'],replay:['前次模擬結束','Previous replay ended']
};
function emptyInsightStore(){return {version:1,next:1,minute:null,active:[],events:[],trend:[]};}
function loadInsightStore(){
 try{
  const value=JSON.parse(localStorage.getItem(insightStoreKey)||'null');
  if(value?.version===1 && Number.isSafeInteger(value.next) && Array.isArray(value.active) &&
    Array.isArray(value.events) && Array.isArray(value.trend)) return value;
 }catch{}
 return emptyInsightStore();
}
let insightStore=loadInsightStore(), insightLastSaved=JSON.stringify(insightStore), insightModel=null;
let insightView='current', insightPending=[], insightStorageFailed=false, insightToastTimer, insightFocusMemo=null;
function insightEscape(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function insightPair(value){
 const text=Array.isArray(value)?value:[value,value];
 return [String(text[0]??text[1]??''),String(text[1]??text[0]??'')];
}
function insightText(value){
 const [zh,en]=insightPair(value);
 return prefs.lang==='en'?en:prefs.lang==='dual' && zh!==en?zh+' / '+en:zh;
}
function insightWords(value){
 const [zh,en]=insightPair(value);
 if(prefs.lang==='dual' && zh!==en)return '<span lang="zh-Hant">'+insightEscape(zh)+'</span><small class="ai-en" lang="en">'+insightEscape(en)+'</small>';
 return insightEscape(prefs.lang==='en'?en:zh);
}
function insightTime(m){
 if(!Number.isFinite(m))return '—';
 const day=Math.floor(m/1440),minutes=((m%1440)+1440)%1440;
 return (day>0?'D+'+day+' ':'')+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
function saveInsightStore(){
 const serialized=JSON.stringify(insightStore);
 if(serialized===insightLastSaved && !insightStorageFailed)return;
 try{localStorage.setItem(insightStoreKey,serialized);insightLastSaved=serialized;insightStorageFailed=false;}
 catch{insightStorageFailed=true;}
}
function insightEvent(kind,record,minute){
 insightStore.events.unshift({kind,minute,evidenceMinute:record.last,episode:record.episode,id:record.id,level:record.level,channel:record.channel,
  title:record.title,evidence:record.evidence,advice:record.advice,source:record.source,deviceId:record.deviceId,siteId:record.siteId,furnitureId:record.furnitureId,sensor:record.sensor});
 insightStore.events.length=Math.min(insightStore.events.length,96);
}
// Retain an absent finding only while the source needed to reassess it is unavailable.
function insightNeedsSample(previous,sample,observed){
 const id=previous.id,weather=sample.model,roomModel=weather?.indoor;
 const roomFresh=sample.freshness?.room ?? !(observed.has('room.reading.delayed') || roomModel?.status==='stale');
 if(previous.channel==='scenes' || id==='room.reading.delayed' || id==='water.reserve.low' ||
   id.startsWith('device.offline.') || id.startsWith('controller.offline.'))return false;
 if(id==='device.dry.full')return observed.has('device.offline.dry');
 if(previous.source==='model'){
  const domain=id==='indoor.pattern.divergence'?'indoor':'outdoor';
  const matched=domain==='indoor'?roomModel:weather;
  return !matched || matched.status!=='ready';
 }
 const hasSite=typeof site!=='undefined', now=sample.minute;
 const fresh=t=>Number.isFinite(t) && t<=now && now-t<=20;
 const roofContactFresh=sample.freshness?.roofContact ?? (hasSite && fresh(site.contactTime));
 const roofPositionFresh=sample.freshness?.roofPosition ?? (hasSite && fresh(site.positionTime));
 if(id==='roof.rain-open'){
  if(hasSite && ((roofContactFresh && !site.wet) || (roofPositionFresh && site.vent===0)))return false;
  return !roofContactFresh || !roofPositionFresh || !hasSite || !Number.isFinite(site.vent);
 }
 const room=typeof latest==='function'?latest():null;
 const signals=typeof channelSamples!=='undefined' && typeof st!=='undefined'?channelSamples[st.index]:null;
 const units=typeof st!=='undefined'?st.devices:null;
 const control=typeof aux!=='undefined'?aux:null;
 // A confirmed contrary control setting can clear a compound rule on its own.
 // An offline/pending controller, or a missing sensor value, cannot do so.
 switch(id){
  case 'room.humidity.above-target': {
   const dry=units?.dry;
   if(dry?.online && !dry.pending && dry.config.mode!=='Humidity setting')return false;
   return !roomFresh || !Number.isFinite(room?.rh) || !dry?.online || !!dry.pending || dry.full;
  }
  case 'wind.paths.closed': {
   const vent=units?.vent;
   if((roofPositionFresh && hasSite && site.vent>0) || (vent?.online && !vent.pending && vent.on) || (roomFresh && room?.people===0))return false;
   return !roomFresh || !Number.isFinite(signals?.speed) || !vent?.online || !!vent.pending || !roofPositionFresh;
  }
  case 'light.occupied-off': {
   const light=control?.light;
   if((light?.online && light.pending===null && light.value>0) || (roomFresh && room?.people===0))return false;
   return !roomFresh || !Number.isFinite(signals?.lux) || !light?.online || light.pending!==null;
  }
  case 'heat.above-cooling-target': {
   const air=units?.air;
   if(air?.online && !air.pending && (!air.on || air.config.mode!=='Cool'))return false;
   return !roomFresh || !Number.isFinite(room?.temp) || !air?.online || !!air.pending;
  }
  case 'sound.indoor-over-outdoor':return !roomFresh || !Number.isFinite(signals?.inDb) || !Number.isFinite(signals?.outDb);
  case 'water.flow-unoccupied':
   if(roomFresh && (room?.people>0 || signals?.flow===0))return false;
   return !roomFresh || !Number.isFinite(room?.people) || !Number.isFinite(signals?.flow);
  case 'power.demand.high':return !roomFresh || !control?.power?.online || control.power.pending!==null || !Number.isFinite(signals?.demand);
  default:return false;
 }
}
function syncInsightCenter(analysis){
 const focused=document.activeElement;
 const card=focused?.closest('[data-ai-card]');
 insightFocusMemo=page==='insights' && card?{
  episode:card.dataset.aiCard,element:focused,
  action:focused.hasAttribute('data-ai-ack')?'[data-ai-ack]':focused.hasAttribute('data-ai-control')?'[data-ai-control]':''
 }:null;
 if(!analysis && typeof analyzeResidence!=='function')return;
 const sample=analysis || analyzeResidence();
 if(!sample || !Number.isFinite(sample.minute) || !Array.isArray(sample.insights))return;
 insightModel=sample.model || null;
 const minute=sample.minute,rewound=Number.isFinite(insightStore.minute) && minute<insightStore.minute;
 const prior=new Map(insightStore.active.map(x=>[x.id,x]));
 const active=[],observed=new Set();
 for(const signal of sample.insights){
  if(!signal || !signal.id || !Object.hasOwn(insightRank,signal.level) || observed.has(signal.id))continue;
  observed.add(signal.id);
  const previous=prior.get(signal.id);
  const record={id:signal.id,episode:previous?.episode ?? insightStore.next++,level:signal.level,
   channel:Object.hasOwn(insightChannels,signal.channel)?signal.channel:'overview',
   title:insightPair(signal.title),evidence:insightPair(signal.evidence),advice:insightPair(signal.advice),
   deviceId:signal.deviceId || '',siteId:signal.siteId || '',furnitureId:signal.furnitureId || '',sensor:signal.sensor || '',
   source:signal.source==='model'?'model':'rule',first:previous && !rewound?previous.first:minute,
   last:Number.isFinite(signal.minute)?signal.minute:minute,ack:previous?.ack??false,waiting:false};
  let kind='';
  if(!previous)kind='new';
  else if(insightRank[record.level]>insightRank[previous.level]){kind='raised';record.ack=false;}
  else if(insightRank[record.level]<insightRank[previous.level])kind='lowered';
  if(kind){
   insightEvent(kind,record,minute);
   if((kind==='new'||kind==='raised') && record.level==='alert')insightPending.push(record.episode);
  }
  active.push(record);
 }
 for(const old of prior.values()){
  if(observed.has(old.id))continue;
  // Missing data cannot establish that a previously detected condition recovered.
  const pending=!rewound && insightNeedsSample(old,sample,observed);
  if(pending)active.push({...old,waiting:true});
  else insightEvent(rewound?'replay':'resolved',old,minute);
 }
 active.sort((a,b)=>insightRank[b.level]-insightRank[a.level] || Number(a.ack)-Number(b.ack) || b.episode-a.episode);
 insightStore.active=active;
 if(rewound)insightStore.trend=[];
 const point={minute,total:active.filter(r=>!r.waiting).length};
 if(insightStore.trend.at(-1)?.minute===minute)insightStore.trend[insightStore.trend.length-1]=point;
 else{insightStore.trend.push(point);if(insightStore.trend.length>24)insightStore.trend.shift();}
 insightStore.minute=minute;saveInsightStore();
}
function acknowledgeInsight(episode){
 const record=insightStore.active.find(x=>x.episode===episode);
 if(!record || record.ack)return;
 record.ack=true;
 insightPending=insightPending.filter(x=>x!==episode);
 insightEvent('seen',record,insightStore.minute);
 saveInsightStore();render();
 document.querySelector('[data-ai-card="'+episode+'"]')?.focus({preventScroll:true});
}
function insightDestination(item){
 if(item.channel==='scenes')return ['scenes',item.furnitureId||''];
 if(item.channel==='device'){
  if(item.deviceId && typeof profiles!=='undefined' && profiles[item.deviceId])return ['device',item.deviceId];
  return ['overview',''];
 }
 if(item.channel==='outdoor' || item.siteId)return ['outdoor',item.siteId||''];
 if(['wind','light','heat','sound','water','power'].includes(item.channel))return ['system',item.channel];
 return ['overview',''];
}
function openInsightControl(record){
 const [destination,id]=insightDestination(record);
 if(destination==='system'){chooseChannel(id);return;}
 if(destination==='scenes'){show('scenes');if(id && typeof openFurnitureRail==='function')openFurnitureRail(id);return;}
 if(destination==='outdoor' && id && typeof systems!=='undefined' && systems[id]){site.selected=id;site.detailView='primary';}
 show(destination,id);
}
function insightOpenButton(record){
 const [destination,id]=insightDestination(record);
 const label=destination==='system'?['開啟'+insightChannels[id][0]+'系統','Open '+insightChannels[id][1].toLowerCase()+' controls']:
   destination==='scenes'?['查看家具軌道','View furniture rail']:
   destination==='outdoor'?['查看室外系統','View outdoor systems']:
   destination==='device'?['查看設備','View appliance']:['查看住宅狀態','View home readings'];
 return '<button class="secondary ai-open-control" data-ai-control="'+record.episode+'">'+insightWords(label)+'</button>';
}
function insightCounts(){
 const counts={alert:0,watch:0,advice:0};
 for(const item of insightStore.active){if(!item.waiting)counts[item.level]++;}
 return counts;
}
function insightTrend(){
 const points=insightStore.trend,highest=Math.max(1,...points.map(x=>x.total));
 if(!points.length)return '';
 const boxX=i=>points.length===1?224:5+i*219/(points.length-1);
 const boxY=n=>44-(n/highest)*34;
 const coords=points.map((item,i)=>boxX(i).toFixed(2)+','+boxY(item.total).toFixed(2)).join(' ');
 const last=points[points.length-1];
 return '<div class="ai-trend"><div class="ai-trend-title">'+insightWords(['追蹤中的狀況數','Active conditions over time'])+'</div>'+
  '<div class="ai-plot"><div class="ai-y"><span>'+highest+'</span><span>0</span></div><svg viewBox="0 0 230 49" preserveAspectRatio="none" aria-hidden="true"><path d="M5 10H224 M5 44H224" class="ai-axis"/><polyline points="'+coords+'" class="ai-line"/><circle cx="'+boxX(points.length-1)+'" cy="'+boxY(last.total)+'" r="2.3"/></svg></div>'+
  '<div class="ai-x"><time>'+insightTime(points[0].minute)+'</time><time>'+insightTime(last.minute)+'</time></div></div>';
}
function insightDonut(counts){
 const total=counts.alert+counts.watch+counts.advice;
 let offset=0;
 const arcs=Object.entries(counts).map(([level,value])=>{
  if(!value)return '';
  const portion=value*100/total,at=offset;
  offset+=portion;
  return '<circle class="ai-arc ai-'+level+'" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="'+portion+' '+(100-portion)+'" stroke-dashoffset="'+(-at)+'"/>';
 }).join('');
 return '<div class="ai-donut"><svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-90 60 60)"><circle class="ai-track" cx="60" cy="60" r="50"/>'+arcs+'</g></svg><div><b>'+total+'</b><span>'+insightWords(['持續中','Active'])+'</span></div></div>';
}
function insightModelView(){
 const m=insightModel;
 if(!m)return '';
 const status={ready:['可判讀','Ready'],insufficient:['累積樣本中','Collecting samples'],stale:['等待新讀數','Awaiting fresh readings']}[m.status]||['等待資料','Waiting for data'];
 const ratio=Number.isFinite(m.score)&&Number.isFinite(m.threshold);
 return '<div class="ai-model"><div><strong>'+insightWords(m.name||['環境模型','Environment model'])+'</strong><span>'+insightWords(status)+'</span></div>'+
  '<div class="ai-model-stats"><span>'+insightWords(['訓練樣本','Training samples'])+' <b>'+Number(m.trainedSamples||0)+'</b></span><span>'+insightWords(['驗證樣本','Validation samples'])+' <b>'+Number(m.validationSamples||0)+'</b></span>'+
  (ratio?'<span>'+insightWords(['標準化距離／門檻','Standardized distance / threshold'])+' <b>'+m.score.toFixed(2)+' / '+m.threshold.toFixed(2)+'</b></span>':'')+'</div></div>';
}
function insightsFigure(){
 const counts=insightCounts();
 const legend=Object.entries(counts).map(([k,n])=>'<li><i class="ai-'+k+'"></i><span>'+insightWords(insightLevels[k])+'</span><b>'+n+'</b></li>').join('');
 return '<section class="ai-figure" data-literal><div class="ai-summary-head"><h2>'+insightWords(['環境概況','Environment overview'])+'</h2><time>'+insightTime(insightStore.minute)+'</time></div>'+
  '<div class="ai-composition">'+insightDonut(counts)+'<ul class="ai-legend">'+legend+'</ul></div>'+insightTrend()+insightModelView()+'</section>';
}
function insightCard(record){
 const source=record.source==='model'?['模型判讀','Model finding']:record.channel==='scenes'?['家具狀態','Furniture state']:['感測規則','Sensor rule'];
 const state=record.waiting?['等待新讀數','Awaiting fresh readings']:record.ack?['已確認','Acknowledged']:null;
 return '<article class="ai-card" data-ai-card="'+record.episode+'" data-level="'+record.level+'" tabindex="-1"><div class="ai-card-meta"><span class="ai-severity">'+insightWords(insightLevels[record.level])+'</span><span>'+insightWords(insightChannels[record.channel])+'</span><time>'+insightTime(record.last)+'</time></div>'+
  '<h3>'+insightWords(record.title)+'</h3><p class="ai-evidence">'+insightWords(record.evidence)+'</p><p class="ai-advice">'+insightWords(record.advice)+'</p><div class="ai-card-actions">'+
  insightOpenButton(record)+(record.ack?'':'<button class="ai-ack" data-ai-ack="'+record.episode+'">'+insightWords(['確認已讀','Acknowledge'])+'</button>')+'</div>'+
  '<small class="ai-provenance">'+insightWords(source)+' · '+insightTime(record.first)+(state?' · '+insightWords(state):'')+'</small></article>';
}
let insightHistoryLimit=12;
function insightHistory(){
 const events=insightStore.events;
 if(!events.length)return '<p class="ai-empty">'+insightWords(['目前沒有通知紀錄。','There are no notification events yet.'])+'</p>';
 const html=events.slice(0,insightHistoryLimit).map(event=>{
  const kind=insightChanges[event.kind]||insightChanges.new;
  return '<li class="ai-history-event" data-kind="'+event.kind+'"><time>'+insightTime(event.minute)+'</time><div><span class="ai-event-label">'+insightWords(kind)+'</span><h3>'+insightWords(event.title)+'</h3><p>'+((event.kind==='resolved'||event.kind==='replay')?insightWords(['最後觸發時','Last triggered'])+' '+insightTime(event.evidenceMinute)+' · ':'')+insightWords(event.evidence)+'</p></div></li>';
 }).join('');
 return '<ol class="ai-history">'+html+'</ol>'+(events.length>insightHistoryLimit?'<button class="secondary" data-ai-more>'+insightWords(['較早的紀錄','Earlier events'])+'</button>':'');
}
function insightsPanel(){
 const active=insightStore.active;
 const modeButton=(id,pair)=>'<button class="ai-filter" data-ai-view="'+id+'" aria-pressed="'+(insightView===id)+'">'+insightWords(pair)+'</button>';
 const absent=insightModel?.status==='stale'?['等待新讀數後再次判讀。','Waiting for a fresh reading before reassessment.']:
  ['目前的感測讀數沒有觸發通知。','The current sensor readings have triggered no notices.'];
 return '<section class="ai-panel" data-literal><div class="feature-head"><h2 class="section-title">'+insightWords(['AI 環境通知','AI environment notices'])+'</h2></div>'+
  '<div class="ai-toolbar">'+modeButton('current',['目前狀況','Current'])+modeButton('history',['通知紀錄','History'])+'</div>'+
  (insightView==='history'?insightHistory():'<div class="ai-card-list">'+(active.length?active.map(insightCard).join(''):'<p class="ai-empty">'+insightWords(absent)+'</p>')+'</div>')+
  (insightStorageFailed?'<p class="ai-storage-status">'+insightWords(['本次通知可在此查看，裝置暫時無法儲存紀錄。','Notices remain visible in this session. The device cannot currently save the history.'])+'</p>':'')+'</section>';
}
function dismissInsightBanner(){
 clearTimeout(insightToastTimer);const banner=document.getElementById('ai-notification');
 if(banner)banner.hidden=true;
}
function showInsightBanner(episodes){
 const high=insightStore.active.filter(r=>episodes.includes(r.episode) && r.level==='alert' && !r.ack && !r.waiting);
 if(!high.length)return;
 const first=high[0];
 const title=high.length===1?first.title:[high.length+' 則新警示',high.length+' new alerts'];
 const body=high.length===1?first.evidence:[high.map(r=>r.title[0]).join('、'),high.map(r=>r.title[1]).join(', ')];
 if(window.IotzNotices?.postAlert){
  try{window.IotzNotices.postAlert(first.id,insightText(title),insightText(body));}catch{}
 }
 let banner=document.getElementById('ai-notification');
 if(!banner){
  banner=document.createElement('aside');banner.id='ai-notification';banner.dataset.literal='';
  banner.className='ai-notification';document.body.appendChild(banner);
 }
 const announce=document.getElementById('ai-announcement');
 if(announce)announce.textContent=insightText(title)+'. '+insightText(body);
 const inside=page==='insights';
 banner.classList.toggle('ai-sr-only',inside);banner.hidden=false;banner.dataset.episode=first.episode;
 banner.innerHTML='<div class="ai-notice-copy"><strong>'+insightWords(title)+'</strong><span>'+insightWords(body)+'</span></div>'+
  (inside?'':'<button class="ai-toast-open" data-ai-open>'+insightWords(['查看通知','View notice'])+'</button><button class="ai-toast-close" data-ai-close aria-label="'+insightEscape(insightText(['關閉提示','Dismiss notice']))+'">×</button>');
 clearTimeout(insightToastTimer);insightToastTimer=setTimeout(()=>{if(!banner.contains(document.activeElement))dismissInsightBanner();},9000);
}
function refreshInsightCenter(){
 if(insightFocusMemo && page==='insights'){
  const memo=insightFocusMemo;
  const card=document.querySelector('[data-ai-card="'+memo.episode+'"]');
  const target=(card && memo.action?card.querySelector(memo.action):card) || card || document.querySelector('[data-ai-view="current"]');
  if(target && memo.element!==target)target.focus({preventScroll:true});
 }
 insightFocusMemo=null;
 let announce=document.getElementById('ai-announcement');
 if(!announce){announce=document.createElement('div');announce.id='ai-announcement';announce.className='ai-sr-only';announce.dataset.literal='';announce.setAttribute('role','status');announce.setAttribute('aria-live','polite');announce.setAttribute('aria-atomic','true');document.body.appendChild(announce);}
 const unack=insightStore.active.filter(r=>!r.ack && !r.waiting);
 for(const button of document.querySelectorAll('button[data-ai-open]:not(.ai-toast-open),button[data-a="insights"]')){
  let badge=button.querySelector('[data-ai-count]');
  if(!badge){badge=document.createElement('b');badge.dataset.aiCount='';button.appendChild(badge);}
  badge.dataset.literal='';badge.setAttribute('aria-hidden','true');
  badge.textContent=String(unack.length);badge.hidden=unack.length===0;
  badge.dataset.level=unack[0]?.level||'advice';
  button.setAttribute('aria-label',insightText(['AI 風險提示，'+unack.length+' 則待確認','AI risk alerts, '+unack.length+' unacknowledged']));
 }
 const banner=document.getElementById('ai-notification');
 if(banner && !banner.hidden && !unack.some(r=>String(r.episode)===banner.dataset.episode))dismissInsightBanner();
 if(!insightPending.length || document.hidden || document.querySelector('dialog[open]'))return;
 const batch=insightPending;insightPending=[];showInsightBanner(batch);
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(!button)return;
 if(button.hasAttribute('data-ai-open')){
  dismissInsightBanner();insightView='current';show('insights');return;
 }
 if(button.hasAttribute('data-ai-close')){dismissInsightBanner();return;}
 if(page!=='insights')return;
 if(button.hasAttribute('data-ai-view')){
  insightView=button.dataset.aiView==='history'?'history':'current';render();
  document.querySelector('[data-ai-view="'+insightView+'"]')?.focus({preventScroll:true});
 }else if(button.hasAttribute('data-ai-more')){
  insightHistoryLimit+=12;render();
  document.querySelector('[data-ai-more]')?.focus({preventScroll:true});
 }else if(button.hasAttribute('data-ai-ack')){
  acknowledgeInsight(Number(button.dataset.aiAck));
 }else if(button.hasAttribute('data-ai-control')){
  const episode=Number(button.dataset.aiControl),record=insightStore.active.find(r=>r.episode===episode);
  if(record)openInsightControl(record);
 }
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshInsightCenter();});
document.addEventListener('close',()=>{if(typeof prefs!=='undefined')refreshInsightCenter();},true);
