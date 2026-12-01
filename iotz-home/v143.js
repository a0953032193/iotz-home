'use strict';
/* I.O.T.Z. HOME SMART UI v15.2 · Josephine layer
   Tablet-only shell: unified left navigation, status dashboard home, flattened system tabs,
   plan + AI suggestion tab, redesigned AI risk notices, light source plan, animated system icons.
   Loaded after smart.js; overrides render-time view functions only. Data and simulation are unchanged. */

const T=(zh,en)=>prefs.lang==='en'?en:prefs.lang==='dual'?zh+' / '+en:zh;
const D=s=>displayText(String(s));
const vEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Animated system icons (inline SVG + CSS keyframes, offline) ---------- */
const vSysNames={wind:['風','Wind'],light:['光','Light'],heat:['熱','Heat'],sound:['音','Sound'],water:['水','Water'],power:['電','Power']};
const vSysSub={wind:['通風 · 空氣','Air & ventilation'],light:['照明 · 光源計畫','Lighting plan'],heat:['冷暖 · 熱水','Cooling & hot water'],sound:['聲環境','Acoustics'],water:['用水 · 雨水','Water & rain'],power:['能源','Energy']};
const vGlyph={
 wind:'<path class="a-flow" pathLength="40" d="M3 8.5h10.5a3 3 0 1 0-3-3"/><path class="a-flow f2" pathLength="40" d="M3 12.5h15a3 3 0 1 1-3 3"/><path class="a-flow f3" pathLength="40" d="M3 16.5h6.5"/>',
 light:'<circle class="a-core" cx="12" cy="12" r="3.6"/><g class="a-rays"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g>',
 heat:'<g class="a-rise"><path class="w1" d="M7.5 18c-1.6-1.8 1.6-3.4 0-5.2s1.6-3.4 0-5.2"/><path class="w2" d="M12 18c-1.6-1.8 1.6-3.4 0-5.2s1.6-3.4 0-5.2"/><path class="w3" d="M16.5 18c-1.6-1.8 1.6-3.4 0-5.2s1.6-3.4 0-5.2"/></g><path d="M4 21h16"/>',
 sound:'<path class="a-bar b1" d="M5 9.5v5"/><path class="a-bar b2" d="M9.7 6v12"/><path class="a-bar b3" d="M14.3 4v16"/><path class="a-bar b4" d="M19 8v8"/>',
 water:'<path class="a-drop" d="M12 3.2c-1.7 2.7-3.5 4.4-3.5 6.6a3.5 3.5 0 0 0 7 0c0-2.2-1.8-3.9-3.5-6.6z"/><ellipse class="a-ripple" cx="12" cy="19.6" rx="5.6" ry="1.4"/><path d="M6.4 19.6h-2M19.6 19.6h-2" class="a-still"/>',
 power:'<path class="a-bolt" d="M13.2 2.5 5.5 13.2h5.6l-1 8.3 7.9-10.9h-5.6z"/><path class="a-current" pathLength="60" d="M13.2 2.5 5.5 13.2h5.6l-1 8.3 7.9-10.9h-5.6z"/>'
};
function vSysOn(k){
 try{
  if(k==='wind')return site.vent>0||st.devices.vent.on;
  if(k==='light')return aux.light.value>0;
  if(k==='heat')return st.devices.air.on||site.sun>0||+moduleSample('03').value>=40;
  if(k==='sound')return aux.sound.value>0;
  if(k==='water')return aux.water.value==='Open'||channelSamples[st.index].flow>0;
  if(k==='power')return photovoltaicKW()>0||channelSamples[st.index].demand>0;
 }catch{return true;}
 return true;
}
function sysIcon(k,on=vSysOn(k),cls=''){
 return '<svg class="ic ic-'+k+' '+(on?'is-on':'is-off')+' '+cls+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+vGlyph[k]+'</svg>';
}
const vLine={
 home:'<path d="M3.5 11 12 4l8.5 7M6 9.6V20h4.4v-5.6h3.2V20H18V9.6"/>',
 plan:'<path d="M3.5 4.5h17v15h-17z M3.5 11h6.5 M10 4.5v9 M14 19.5v-5.5h6.5"/>',
 catalogue:'<path d="M4.5 8h15l-1.3 11.5H5.8z M9 8V6.5a3 3 0 0 1 6 0V8"/>',
 ai:'<path d="M12 3.2 21 19H3z M12 9.5v4.6 M12 16.8v.2"/>',
 records:'<path d="M4 4v16h16 M7 15l3.6-4 3 2.4L19.5 7"/>',
 outdoor:'<path d="M3 20h18 M5.5 20V11L12 6l6.5 5v9 M9.5 20v-5h5v5 M17.5 3.5v2.2 M20.8 6.6l-1.6 1"/>',
 demo:'<path d="M3.5 5h17v11h-17z M8.5 20h7 M12 16v4 M10.3 8.3v4.4l3.9-2.2z"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>'
};
const lineIcon=n=>'<svg class="ic ic-line" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+vLine[n]+'</svg>';

/* ---------- Unified left navigation ---------- */
function vNavCurrent(){
 if(page==='system')return 'sys-'+channel;
 if(page==='lighting')return 'sys-light';
 if(page==='device')return key==='air'?'sys-heat':'sys-wind';
 if(page==='weather')return 'outdoor';
 if(page==='activity')return 'history';
 return page;
}
function vNav(){
 const cur=vNavCurrent();
 const item=(id,icon,label,attrs,sub='')=>'<button class="vn-item '+(cur===id?'current':'')+'" '+(cur===id?'aria-current="page"':'')+' '+attrs+'>'+icon+'<span class="vn-label">'+label+'</span>'+(sub?'<small>'+sub+'</small>':'')+'</button>';
 const group=label=>'<div class="vn-group">'+label+'</div>';
 const sys=Object.keys(vSysNames).map(k=>item('sys-'+k,sysIcon(k),T(...vSysNames[k]),'data-a="system" data-k="'+k+'"',k==='light'?T('光源計畫','Plan'):'')).join('');
 return group(T('總覽','Overview'))+item('overview',lineIcon('home'),T('首頁','Home'),'data-a="overview"')+
  group(T('系統','Systems'))+sys+
  group(T('空間','Space'))+item('scenes',lineIcon('plan'),T('平面情境','Plan & scenes'),'data-a="scenes"')+item('catalogue',lineIcon('catalogue'),T('選配目錄','Catalogue'),'data-a="catalogue"')+
  group(T('通報與紀錄','Alerts & records'))+item('insights',lineIcon('ai'),T('AI 風險提示','AI risk alerts'),'data-a="insights"')+item('history',lineIcon('records'),T('紀錄','Records'),'data-a="history"')+item('outdoor',lineIcon('outdoor'),T('室外與屋頂','Outdoor & roof'),'data-a="outdoor"')+
  '<div class="vn-foot">'+item('operator',lineIcon('demo'),T('展示','Demo'),'data-a="operator"')+item('settings',lineIcon('settings'),T('設定','Settings'),'data-settings-open')+'</div>';
}

/* ---------- Shared bits ---------- */
function vSpark(values,cls=''){
 const v=values.filter(Number.isFinite);if(v.length<2)return '';
 const lo=Math.min(...v),hi=Math.max(...v),span=(hi-lo)||1;
 const pts=v.map((x,i)=>(2+i*116/(v.length-1)).toFixed(1)+','+(28-(x-lo)/span*24).toFixed(1)).join(' ');
 const last=pts.split(' ').pop().split(',');
 return '<svg class="v-spark '+cls+'" viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+pts+'"/><circle cx="'+last[0]+'" cy="'+last[1]+'" r="2.2"/></svg>';
}
const vHist=f=>fixture.slice(Math.max(0,st.index-11),st.index+1).map(f);
const vChHist=f=>channelSamples.slice(Math.max(0,st.index-11),st.index+1).map(f);
const vTone={ok:['正常','Normal'],good:['良好','Good'],watch:['留意','Watch'],high:['偏高','High'],low:['偏低','Low'],info:['即時','Live']};
const vPill=(tone,label)=>'<span class="v-pill t-'+tone+'">'+(label||T(...vTone[tone]))+'</span>';
const vNum=(v,u)=>'<span class="v-num">'+v+'</span><span class="v-unit">'+u+'</span>';
const vLevelPair=l=>insightLevels[l]||insightLevels.advice;
const vRanked=()=>[...insightStore.active].filter(r=>!r.waiting).sort((a,b)=>(insightRank[b.level]||0)-(insightRank[a.level]||0)||(b.last||0)-(a.last||0));
function vChannelOf(r){
 if(['wind','light','heat','sound','water','power'].includes(r.channel))return r.channel;
 if(r.channel==='device'&&r.deviceId)return r.deviceId==='air'?'heat':'wind';
 if(r.id==='roof.rain-open')return 'wind';
 if(r.channel==='outdoor')return 'outdoor';
 return r.channel||'overview';
}
function vWhere(r){
 const ch=vChannelOf(r);
 if(r.channel==='scenes')return T('平面情境 · 家具軌道','Plan · furniture rail');
 if(r.id==='roof.rain-open')return T('屋頂通風口','Roof vent');
 if(r.channel==='device')return T('客廳與餐廳','Living & dining')+' · '+D(profiles[r.deviceId]?.name||'');
 if(channels[ch])return D(channels[ch].zone);
 if(ch==='outdoor')return T('室外與屋頂','Outdoor & roof');
 return T('客廳與餐廳','Living & dining');
}
/* One-tap fixes reuse the app's existing command paths (request / setAux / moveRoof). */
function vFix(r){
 const d=st.devices;
 switch(r.id){
  case 'room.humidity.above-target':return !d.dry.on&&d.dry.online&&!d.dry.full?[T('開啟除濕機','Start dehumidifier'),()=>request('dry',{on:true})]:null;
  case 'wind.paths.closed':return !d.vent.on&&d.vent.online?[T('開啟全熱交換器','Start ventilator'),()=>request('vent',{on:true})]:null;
  case 'heat.above-cooling-target':return !d.air.on&&d.air.online?[T('開啟冷氣','Start cooling'),()=>request('air',{on:true})]:null;
  case 'light.occupied-off':return aux.light.online&&aux.light.value===0?[T('開啟餐桌燈 50%','Dining light to 50%'),()=>{aux.light.draft=50;setAux('light');}]:null;
  case 'sound.indoor-over-outdoor':return aux.sound.online&&aux.sound.value>20?[T('音量降至 20%','Lower volume to 20%'),()=>{aux.sound.draft=20;setAux('sound');}]:null;
  case 'roof.rain-open':return site.vent>0&&site.pending===null?[T('關閉屋頂通風口','Close roof vent'),()=>moveRoof()]:null;
  case 'device.dry.full':return [T('已清空水箱','Tank emptied'),()=>fault('dry','serviced')];
 }
 return null;
}
let vFixes={};
function vAlertCard(r,compact=false){
 const fix=vFix(r);if(fix)vFixes[r.episode]=fix[1];
 const state=r.ack?T('已確認','Acknowledged'):T('新提示','New');
 const ch=vChannelOf(r);
 const sys=vSysNames[ch]?T(...vSysNames[ch]):r.channel==='scenes'?T('家具','Furniture'):T('住宅','Home');
 if(compact)return '<article class="v-alert lv-'+r.level+'"><div class="v-alert-top"><span class="v-sev">'+insightWords(vLevelPair(r.level))+'</span><span class="v-where">'+vWhere(r)+'</span></div><h4>'+insightWords(r.title)+'</h4><div class="v-alert-actions">'+(fix?'<button class="v-btn primary" data-v-fix="'+r.episode+'">'+fix[0]+'</button>':'')+'<button class="v-btn ghost" data-v-go="'+r.episode+'">'+T('查看','View')+' ›</button></div></article>';
 return '<article class="v-acard lv-'+r.level+'" data-ai-card="'+r.episode+'" tabindex="-1">'+
  '<div class="v-acard-meta"><span class="v-sev">'+insightWords(vLevelPair(r.level))+'</span><span class="v-chip">'+sys+'</span><span class="v-state '+(r.ack?'is-ack':'is-new')+'">'+state+'</span><time>'+insightTime(r.last)+'</time></div>'+
  '<div class="v-acard-grid"><div class="v-q"><small>'+T('發生什麼','What')+'</small><h3>'+insightWords(r.title)+'</h3><p>'+insightWords(r.evidence)+'</p></div>'+
  '<div class="v-q"><small>'+T('在哪裡','Where')+'</small><button class="v-loc" data-v-go="'+r.episode+'">'+lineIcon('plan')+vWhere(r)+'</button></div>'+
  '<div class="v-q v-q-wide"><small>'+T('建議動作','Recommended action')+'</small><p class="v-advice">'+insightWords(r.advice)+'</p></div></div>'+
  '<div class="v-acard-actions">'+(fix?'<button class="v-btn primary" data-v-fix="'+r.episode+'">'+fix[0]+'</button>':'')+'<button class="v-btn secondary" data-v-go="'+r.episode+'">'+T('前往控制','Open control')+'</button>'+(r.ack?'':'<button class="v-btn ghost" data-v-ack="'+r.episode+'">'+T('確認已讀','Acknowledge')+'</button>')+'</div></article>';
}

/* ---------- Home: current status dashboard ---------- */
function vStatus(kind,v){
 if(kind==='temp')return v>27?'high':v<23?'low':'ok';
 if(kind==='rh'){const t=+st.devices.dry.config.target;return v>t+5?'high':v>t?'watch':'ok';}
 if(kind==='pm')return v<=15?'good':v<=35?'watch':'high';
 if(kind==='demand')return v>aux.power.value?'high':'ok';
 if(kind==='flow')return v>0&&latest().people===0?'watch':'info';
 return 'info';
}
function vKpi(id,label,value,unit,tone,spark,target,sub=''){
 return '<button class="v-kpi" '+target+'><span class="v-kpi-head"><span class="v-kpi-label">'+label+'</span>'+vPill(tone)+'</span><span class="v-kpi-value">'+vNum(value,unit)+'</span><span class="v-kpi-foot"><small>'+sub+'</small>'+spark+'</span></button>';
}
function vHome(){
 vFixes={};
 const n=latest(),cs=channelSamples[st.index],pv=photovoltaicKW(),dem=+meter('power',st.index),flow=+meter('water',st.index),lux=+meter('light',st.index);
 const sample=(st.delayed?T('樣本延遲','Sample delayed'):T('模擬樣本','Simulated sample'))+' · '+timestamp(n.minute);
 const kpis=[
  vKpi('temp',T('室溫','Room temperature'),num('temp',n.temp),'°C',vStatus('temp',n.temp),vSpark(vHist(r=>r.temp)),'data-a="system" data-k="heat"',T('冷氣 ','AC ')+D(status('air'))),
  vKpi('rh',T('濕度','Humidity'),n.rh,'%',vStatus('rh',n.rh),vSpark(vHist(r=>r.rh)),'data-a="system" data-k="wind"',T('目標 ','Target ')+st.devices.dry.config.target+'%'),
  vKpi('pm','PM2.5',n.pm,'µg/m³',vStatus('pm',n.pm),vSpark(vHist(r=>r.pm)),'data-a="system" data-k="wind"',T('清淨機 ','Purifier ')+D(status('purify'))),
  vKpi('people',T('室內人數','Occupancy'),n.people,T('人','ppl'),'info',vSpark(vHist(r=>r.people)),'data-a="scenes"',T('情境 ','Scene ')+D(scenes[activeScene].name)),
  vKpi('demand',T('即時用電','Home demand'),dem.toFixed(2),'kW',vStatus('demand',dem),vSpark(vChHist(r=>r.demand)),'data-a="system" data-k="power"',T('太陽能發電 ','Solar ')+pv.toFixed(2)+' kW'),
  vKpi('flow',T('即時用水','Water use'),flow.toFixed(1),'L/min',vStatus('flow',flow),vSpark(vChHist(r=>r.flow)),'data-a="system" data-k="water"',T('雨水閥 ','Valve ')+D(aux.water.value)),
  vKpi('lux',T('餐桌照度','Table illuminance'),lux,'lx','info',vSpark(vChHist(r=>r.lux)),'data-a="system" data-k="light"',T('調光 ','Dimmer ')+aux.light.value+'%'),
  vKpi('db',T('室內聲級','Indoor sound'),cs.inDb,'dBA','info',vSpark(vChHist(r=>r.inDb)),'data-a="system" data-k="sound"',T('室外 ','Outdoor ')+cs.outDb+' dBA')
 ].join('');
 const running=Object.keys(profiles).filter(k=>st.devices[k].online&&st.devices[k].on).length;
 const apps=Object.keys(profiles).map(k=>vDevRow(k)).join('');
 const sys=Object.keys(vSysNames).map(k=>{const m=vSysReading(k);return '<button class="v-sys" data-a="system" data-k="'+k+'">'+sysIcon(k)+'<span class="v-sys-name">'+T(...vSysNames[k])+'</span><span class="v-sys-val">'+vNum(m.value,D(m.unit))+'</span><small>'+D(m.label)+'</small></button>';}).join('');
 const alerts=vRanked();
 const alertHtml=alerts.length?alerts.slice(0,2).map(r=>vAlertCard(r,true)).join(''):'<div class="v-allgood">'+lineIcon('ai')+'<div><b>'+T('目前一切正常','All clear')+'</b><small>'+T('AI 持續監測中','AI monitoring is on')+' · '+timestamp(n.minute)+'</small></div></div>';
 const w=window.weatherSnapshot.hourly;
 const wx='<button class="v-wx" data-a="weather"><span class="v-wx-place"><small>'+T('室外預報','Outdoor forecast')+'</small><b>'+T('臺中','Taichung')+'</b></span>'+[17,18,19].map(h=>'<span class="v-wx-h '+(h===19?'now':'')+'"><time>'+h+':00</time><b>'+w.temperature_2m[h].toFixed(1)+'°</b><small>'+w.precipitation[h]+' mm</small></span>').join('')+'</button>';
 const last=!prefs.live&&st.index>=fixture.length-1;
 return '<div class="vh" data-literal>'+
  '<div class="v-pagehead"><div><span class="v-eyebrow">'+T('客廳與餐廳','Living & dining')+' · '+sample+'</span><h2>'+T('現況總覽','Home status')+'</h2></div><div class="v-pagehead-actions"><button class="v-btn ghost" data-a="next" '+(last?'disabled':'')+'>'+T('下一筆樣本','Next sample')+' →</button></div></div>'+
  '<section class="v-kpis" aria-label="'+T('即時數值','Live readings')+'">'+kpis+'</section>'+
  '<div class="vh-grid">'+
   '<section class="v-card"><div class="v-card-head"><h3>'+T('家電設備','Appliances')+'</h3><span class="v-meta">'+running+' / 4 '+T('運轉中','running')+'</span></div><div class="v-devlist">'+apps+'</div>'+vAdvice()+'</section>'+
   '<section class="v-card"><div class="v-card-head"><h3>'+T('六大系統','Six systems')+'</h3><span class="v-meta">'+T('點選進入控制','Tap to control')+'</span></div><div class="v-sysgrid">'+sys+'</div></section>'+
   '<section class="v-card v-card-ai"><div class="v-card-head"><h3>'+T('AI 風險提示','AI risk alerts')+'</h3><button class="v-link" data-a="insights">'+T('全部','All')+' ›</button></div><div class="v-alerts">'+alertHtml+'</div>'+wx+
    '<button class="v-planthumb" data-a="scenes"><img src="assets/'+scenes[activeScene].image+'.webp" alt=""><span><small>'+T('目前情境','Current scene')+'</small><b>'+D(scenes[activeScene].name)+'</b><em>'+T('前往平面情境','Open plan & scenes')+' ›</em></span></button></section>'+
  '</div></div>';
}
function vAdvice(){
 const a=humidAdvice(),n=latest(),d=st.devices.dry;
 const on=a.title==='Dehumidifier already on';
 const text=on?'Room humidity is '+n.rh+'% RH. The dehumidifier is on with a '+d.config.target+'% target.':a.text;
 const act=a.start?'<button class="v-btn primary" data-a="startdry">'+D(a.action)+'</button>':'<button class="v-btn ghost" data-a="history" data-k="rh">'+T('查看濕度趨勢','Humidity trend')+' ›</button>';
 return '<div class="v-advice-mini">'+picture('rh')+'<div><small>'+T('濕度建議','Humidity advice')+'</small><b>'+D(on?'Humidity above target':a.title)+'</b></div>'+act+'</div>';
}
function vSysReading(k){
 const r=channelReadings(k);
 return ({wind:r[2],light:r[1],heat:r[2],sound:r[1],water:r[0],power:r[0]})[k];
}
function vDevRow(k){
 const d=st.devices[k],s=status(k),on=s==='On',issue=!d.online||d.full;
 return '<div class="v-dev '+(on?'is-on':'')+(issue?' is-issue':'')+'"><button class="v-dev-main" data-a="device" data-k="'+k+'">'+picture(k)+'<span><b>'+D(profiles[k].name)+'</b><small>'+D(summary(k))+'</small></span></button>'+
  '<button class="v-switch" role="switch" aria-checked="'+d.on+'" aria-label="'+D(profiles[k].name)+'" data-a="power" data-k="'+k+'" '+(!d.online||d.full||d.pending?'disabled':'')+'><i></i><span>'+(d.pending?T('傳送中','Sending'):D(s))+'</span></button></div>';
}

/* ---------- System tabs: everything in-tab ---------- */
const vFieldName={mode:['運轉模式','Mode'],target:['目標','Target'],fan:['風量','Fan']};
function vDevCard(k){
 const d=st.devices[k],p=profiles[k],enabled=d.online&&!d.full&&!d.pending&&d.on;
 const fields=Object.entries(p.fields).filter(([f])=>canSet(k,f,d.config)).map(([f,choices])=>{
  const suffix=f==='target'?(k==='dry'?'%':'°C'):'';
  return '<div class="v-field"><span>'+T(...vFieldName[f])+(f==='target'?(k==='dry'?T('濕度',' RH'):T('溫度',' temp')):'')+'</span><div class="v-seg">'+choices.map(v=>'<button data-v-dev="'+k+'" data-f="'+f+'" data-val="'+vEsc(v)+'" aria-pressed="'+(d.config[f]===v)+'" '+(enabled?'':'disabled')+'>'+D(v)+suffix+'</button>').join('')+'</div></div>';
 }).join('');
 return '<article class="v-ctl">'+'<div class="v-ctl-head">'+picture(k)+'<div><h4>'+D(p.name)+'</h4><small>'+D(summary(k))+'</small></div>'+vDevRow(k).match(/<button class="v-switch"[\s\S]*<\/button>/)[0]+'</div>'+(d.on?fields:'<p class="v-hint">'+T('開啟後可調整模式與設定。','Turn on to adjust settings.')+'</p>')+(d.message?'<p class="v-msg">'+D(d.message)+'</p>':'')+'</article>';
}
function vAuxCard(k,choices){
 const a=aux[k],p=auxProfiles[k];
 const label={light:['餐桌燈調光','Dining light dimmer'],sound:['媒體牆喇叭音量','Media-wall volume'],water:['花園雨水閥','Garden rainwater valve'],power:['用電提醒門檻','Demand alert level']}[k];
 const fmt=v=>k==='water'?D(v):v+p.unit;
 const blocked=v=>k==='water'&&valveBlock(v);
 const busy=a.pending!==null||!a.online;
 return '<article class="v-ctl"><div class="v-ctl-head">'+sysIcon(k)+'<div><h4>'+T(...label)+'</h4><small>'+(a.online?T('控制器回報','Controller report'):T('離線 · 最後回報','Offline · last report'))+' · '+fmt(a.value)+' · '+timestamp(a.report)+'</small></div><span class="v-big">'+(a.pending!==null?T('傳送中…','Sending…'):fmt(a.value))+'</span></div>'+
  '<div class="v-seg v-seg-wide">'+(choices||p.choices).map(v=>'<button data-v-aux="'+k+'" data-val="'+vEsc(v)+'" aria-pressed="'+(a.value===v)+'" '+(busy||blocked(v)?'disabled':'')+'>'+fmt(v)+'</button>').join('')+'</div>'+
  (k==='water'&&valveBlock('Open')?'<p class="v-hint">'+T('降雨或水箱低水位時，為保護花園會鎖定開啟。','Opening is locked during rain or low reserve.')+'</p>':'')+(a.note?'<p class="v-msg">'+D(a.note)+'</p>':'')+'</article>';
}
function vRoofCard(){
 const label=site.pending!==null?T('傳送中…','Sending…'):site.vent?T('關閉通風口','Close vent'):T('開啟至 20%','Open to 20%');
 return '<article class="v-ctl"><div class="v-ctl-head">'+sysIcon('wind',site.vent>0)+'<div><h4>'+T('屋頂通風口','Roof vent')+'</h4><small>'+T('雨滴感測 ','Rain contact ')+(site.wet?T('潮濕','Wet'):T('乾燥','Dry'))+' · '+timestamp(site.contactTime)+'</small></div><span class="v-big">'+site.vent+'%</span></div>'+
  '<div class="v-row"><button class="v-btn primary" data-a="roofmove" '+(site.pending!==null||(!site.vent&&site.wet)?'disabled':'')+'>'+label+'</button>'+(site.wet?'<span class="v-pill t-high">'+T('降雨中不建議開啟','Rain: keep closed')+'</span>':'')+'</div></article>';
}
function vReadCard(icon,title,value,note){
 return '<article class="v-ctl v-ctl-read"><div class="v-ctl-head">'+icon+'<div><h4>'+title+'</h4><small>'+note+'</small></div><span class="v-big">'+value+'</span></div></article>';
}
function vControls(k){
 if(k==='wind')return vRoofCard()+vDevCard('vent')+vDevCard('purify')+vDevCard('dry');
 if(k==='heat')return vDevCard('air')+vReadCard(sysIcon('heat'),T('太陽能熱水儲槽','Solar hot-water tank'),roofReading('03'),T('屋頂集熱器 · 模擬模組回報','Roof collector · simulated module'));
 if(k==='sound')return vAuxCard('sound',[0,10,20,30,40,50,60,70,80,90,100]);
 if(k==='water'){const tank=moduleMetric('04','Rainwater tank');return vAuxCard('water')+vReadCard(sysIcon('water'),T('雨水儲槽','Rainwater tank'),tank.value+D(tank.unit),(reserveLow?T('低於保留水位','Below reserve'):T('水位正常','Level normal'))+' · '+timestamp(tank.minute));}
 if(k==='power')return vAuxCard('power')+vReadCard(sysIcon('power'),T('市電取用（估算）','Grid import (est.)'),gridImportKW()+' kW',T('用電 − 太陽能發電，無儲能','Demand minus PV, no battery'));
 return '';
}
function vRelated(k){
 const list=vRanked().filter(r=>vChannelOf(r)===k);
 if(!list.length)return '<div class="v-related none">'+lineIcon('ai')+T('此系統目前沒有 AI 風險提示','No AI alerts for this system')+'</div>';
 vFixes={};return '<div class="v-related">'+list.map(r=>vAlertCard(r,true)).join('')+'</div>';
}
function vMetricTiles(list){
 return '<div class="v-tiles">'+list.map((m,i)=>'<div class="v-tile '+(i===0?'primary':'')+'"><small>'+D(m.label)+'</small><span class="v-tile-val">'+vNum(m.value,D(m.unit))+'</span><em>'+D(m.source||'')+' · '+timestamp(m.minute)+'</em></div>').join('')+'</div>';
}
function vSystemHead(k,extra=''){
 return '<div class="v-syshead">'+sysIcon(k,vSysOn(k),'ic-xl')+'<div><span class="v-eyebrow">'+D(channels[k].zone)+'</span><h2>'+T(...vSysNames[k])+'<span> · '+T(...vSysSub[k])+'</span></h2></div><time>'+(st.delayed?T('樣本延遲','Delayed'):T('展示回放','Replay'))+' · '+timestamp(latest().minute)+'</time>'+extra+'</div>';
}
function vSystemPanel(){
 const k=channel,c=channels[k];
 const recent=fixture.slice(Math.max(0,st.index-4),st.index+1).map((s,j,arr)=>[s.minute,meter(k,st.index-arr.length+j+1)]).reverse();
 return '<div class="vs" data-literal>'+vSystemHead(k)+vMetricTiles(channelReadings(k))+
  '<h3 class="v-h3">'+T('控制','Controls')+'</h3><div class="v-ctls">'+vControls(k)+'</div>'+
  '<h3 class="v-h3">'+T('相關 AI 提示','Related AI alerts')+'</h3>'+vRelated(k)+
  '<details class="v-more"><summary>'+T('最近讀數與系統說明','Recent readings & about')+'</summary><div class="v-recent">'+recent.map(([t,v])=>'<div><time>'+timestamp(t)+'</time><b>'+v+' '+D(c.unit)+'</b></div>').join('')+'</div><p>'+D(c.copy)+'</p></details></div>';
}

/* ---------- 光 · light source plan (merged with the former 光源計畫 page) ---------- */
// "model" rows are transcribed from the model notes (光源設計_投光與場景.png / 調整與驗證.md);
// "proposed" fields are design proposals and are labelled as such in the UI.
const vLightSpec=[
 {code:'T1 / T2',type:['洗牆燈與懸櫃底光（間接光）','Wall-wash & cabinet underlight (indirect)'],cct:'2700 K',lux:'—',src:'model',fit:['LED 線性間接燈條','Linear LED indirect strip']},
 {code:'P1',type:['雙吊點作業線燈 · 離桌 793 mm','Twin-suspension task linear · 793 mm above desk'],cct:'3000 K',lux:'508 lx',src:'model',fit:['LED 吊線燈（直射）','Suspended linear LED (direct)']},
 {code:'P2',type:['雙吊點作業線燈 · 離島檯 797 mm','Twin-suspension task linear · 797 mm above island'],cct:'3000 K',lux:'482 lx',src:'model',fit:['LED 吊線燈（直射）','Suspended linear LED (direct)'],check:true},
 {code:'—',type:['建議：窄角 LED 嵌燈＋低位導引燈','Proposed: narrow LED downlight + low guide light'],cct:'3000 K',lux:'—',src:'proposed',fit:['LED 嵌燈 36°','LED downlight 36°']},
 {code:'K1 / K2',type:['吊櫃下補手部光（櫃下燈）','Under-cabinet task light'],cct:'3000 K',lux:'372 / 249 lx',src:'model',fit:['LED 櫃下線燈','Under-cabinet linear LED']},
 {code:'H1 · B1 / B2',type:['床頭燈打背牆（反射）＋床邊燈','Headboard wall-wash (reflected) + bedside'],cct:'2700 K',lux:'—',src:'model',fit:['LED 線燈＋床邊閱讀燈','Linear LED + bedside reading light']},
 {code:'V1 + V2',type:['鏡面兩側補臉光','Mirror side lights'],cct:'3000 K',lux:'174 lx',src:'model',fit:['LED 鏡側線燈','Mirror-side linear LED']}
];
const vZoneZh=['沙發閱讀區','工作桌','餐桌','玄關','廚房','臥室','浴室'];
function vLighting(){
 const [x,y,l,k]=lightValues()[lightZone],s=vLightSpec[lightZone];
 const badge=src=>src==='model'?'<span class="v-src model">'+T('模型文件','Model notes')+'</span>':'<span class="v-src proposed">'+T('建議規格','Proposed')+'</span>';
 const rows=vLightSpec.map((r,i)=>'<div class="v-lrow '+(i===lightZone?'on':'')+'"><span class="v-lz"><b>'+(i+1)+'</b>'+T(vZoneZh[i],zones[i])+'</span><span class="v-lt"><em>'+r.code+'</em>'+T(...r.type)+'</span><span class="v-lv"><b>'+r.cct+'</b><small>'+r.lux+'</small></span><span class="v-ls">'+badge(r.src)+(r.check?'<span class="v-src check">'+T('對應待確認','To verify')+'</span>':'')+'</span></div>').join('');
 return '<div class="vs vl" data-literal>'+vSystemHead('light')+vMetricTiles(channelReadings('light'))+
  '<div class="v-ctls">'+vAuxCard('light')+'</div>'+
  '<h3 class="v-h3">'+T('照明情境','Lighting scenes')+'<button class="v-link" data-light-replay>'+T('重播光線移動','Replay light movement')+'</button></h3><div class="v-scenes">'+Object.entries(scenes).map(([id,sc])=>'<button class="v-scene '+(lightScene===id?'on':'')+'" data-light-scene="'+id+'" aria-pressed="'+(lightScene===id)+'">'+lightThumbnail(id)+'<span>'+D(sc.name)+'</span></button>').join('')+'</div>'+
  '<h3 class="v-h3">'+T('光區','Lighting zones')+'</h3><div class="v-seg v-zones">'+zones.map((z,i)=>'<button data-zone="'+i+'" aria-pressed="'+(lightZone===i)+'"><b>'+(i+1)+'</b>'+T(vZoneZh[i],z)+'</button>').join('')+'</div>'+
  '<article class="v-ctl v-lightzone"><div class="v-lz-grid"><div><span class="v-eyebrow">'+T('光區 ','Zone ')+(lightZone+1)+' · '+s.code+'</span><h4>'+T(vZoneZh[lightZone],zones[lightZone])+'</h4><p>'+T(...s.type)+'</p><dl><div><dt>'+T('光源','Source')+'</dt><dd>'+T(...s.fit)+'</dd></div><div><dt>'+T('設計色溫','Design CCT')+'</dt><dd>'+s.cct+'</dd></div><div><dt>'+T('設計照度','Design lux')+'</dt><dd>'+s.lux+'</dd></div></dl>'+badge(s.src)+'</div>'+
   '<div class="v-lz-ctl"><label class="v-range"><span>'+T('亮度','Brightness')+'</span><input id="light-level" type="range" min="0" max="100" step="1" value="'+l+'"><output>'+l+'%</output></label><label class="v-range"><span>'+T('情境色溫','Scene CCT')+'</span><select id="light-k">'+[2700,3000,3500,4000,4500,5000].map(v=>'<option value="'+v+'" '+(k===v?'selected':'')+'>'+v+' K</option>').join('')+'</select></label></div></div></article>'+
  '<h3 class="v-h3">'+T('光源計畫 · 使用光源','Light source schedule')+'</h3><div class="v-lsched"><div class="v-lrow v-lhead"><span>'+T('光區','Zone')+'</span><span>'+T('燈號 · 型式與位置','Code · type & position')+'</span><span>'+T('色溫 · 照度','CCT · lux')+'</span><span>'+T('來源','Source')+'</span></div>'+rows+'</div>'+
  '<div class="v-specnote"><p><b>'+T('燈具共通（模型文件）','Common (model notes)')+'</b>'+T('黑色陽極鋁殼 LED 燈具、獨立端蓋、退入式霧面光學面與散熱載板；主模型 21 組燈具。照度為設計光通量估算之直射分量，未含 IES、遮擋與反射。','Black anodised aluminium LED luminaires, separate end caps, recessed matte optic and heat-sink carrier; 21 luminaires in the main model. Lux is the estimated direct component only.')+'</p>'+
  '<p><b>'+T('建議規格（非模型資料，待確認）','Proposed spec (not from the model, to confirm)')+'</b>'+T('LED,演色性 Ra ≥ 90(R9 > 50);光效 ≥ 100 lm/W;線燈約 10–14 W/m(約 1,000–1,400 lm/m);DALI-2 或 0–10 V 調光 1–100%;作業區 UGR < 19。APP 情境色溫 3500–5000 K 為預覽值,模型設計僅用 2700 / 3000 K。','LED, CRI Ra ≥ 90 (R9 > 50); efficacy ≥ 100 lm/W; linear 10–14 W/m (≈1,000–1,400 lm/m); DALI-2 or 0–10 V dimming 1–100%; task UGR < 19. App scene CCTs of 3500–5000 K are previews; the model uses 2700 / 3000 K only.')+'</p></div></div>';
}

/* ---------- 平面情境 + AI 建議 ---------- */
function vSuggestScene(){const p=latest().people;return p>=3?'party':p===2?'family':'work';}
const vScenesView=scenesView;
function vScenes(){
 const want=vSuggestScene(),p=latest().people,list=vRanked().filter(r=>r.channel==='scenes');vFixes={};
 const rule=want===activeScene?'<article class="v-alert lv-ok"><div class="v-alert-top"><span class="v-sev">'+T('符合','Matched')+'</span><span class="v-where">'+T('室內 ','Indoor ')+p+T(' 人',' people')+'</span></div><h4>'+T('目前配置「','Current layout “')+D(scenes[activeScene].name)+T('」符合室內人數','” matches occupancy')+'</h4></article>':
  '<article class="v-alert lv-advice"><div class="v-alert-top"><span class="v-sev">'+T('建議','Advice')+'</span><span class="v-where">'+T('室內 ','Indoor ')+p+T(' 人',' people')+'</span></div><h4>'+T('建議切換為「','Switch to “')+D(scenes[want].name)+T('」','”')+'</h4><div class="v-alert-actions"><button class="v-btn primary" data-v-scene="'+want+'">'+T('套用建議','Apply')+'</button><button class="v-btn ghost" data-a="pickscene" data-k="'+want+'">'+T('先預覽','Preview')+'</button></div></article>';
 const orig=vScenesView().replace(/<h2 class="section-title">Scenes<\/h2>/,'');
 return '<div class="vsc"><div data-literal><div class="v-syshead">'+'<svg class="ic ic-xl ic-line" viewBox="0 0 24 24" aria-hidden="true">'+vLine.plan+'</svg><div><span class="v-eyebrow">'+T('客廳與餐廳 · 可動家具','Living & dining · movable furniture')+'</span><h2>'+T('平面情境','Plan & scenes')+'<span> · '+T('AI 建議','AI suggestions')+'</span></h2></div></div>'+
  '<h3 class="v-h3">'+T('AI 空間建議','AI space suggestions')+'<small>'+T('展示用規則：依室內人數建議情境','Demo rule: scene by occupancy')+'</small></h3><div class="v-alerts">'+rule+list.map(r=>vAlertCard(r,true)).join('')+'</div><h3 class="v-h3">'+T('情境與家具','Scenes & furniture')+'</h3></div>'+orig+'</div>';
}

/* ---------- AI 風險提示 ---------- */
let vAiLevel='all',vAiSys='all';
function vInsights(){
 vFixes={};
 const all=vRanked(),counts={alert:0,watch:0,advice:0};all.forEach(r=>counts[r.level]++);
 const shown=all.filter(r=>(vAiLevel==='all'||r.level===vAiLevel)&&(vAiSys==='all'||vChannelOf(r)===vAiSys));
 const sev=[['alert','▲'],['watch','●'],['advice','◆']].map(([l,g])=>'<button class="v-sevbtn lv-'+l+'" data-v-level="'+l+'" aria-pressed="'+(vAiLevel===l)+'"><i>'+g+'</i><span>'+insightWords(insightLevels[l])+'</span><b>'+counts[l]+'</b></button>').join('');
 const sysF=[['all',T('全部','All')],...Object.keys(vSysNames).map(k=>[k,T(...vSysNames[k])]),['scenes',T('家具','Furniture')],['outdoor',T('室外','Outdoor')]].map(([k,l])=>'<button data-v-sys="'+k+'" aria-pressed="'+(vAiSys===k)+'">'+l+'</button>').join('');
 const watched=[T('濕度','Humidity'),'PM2.5',T('室溫','Temperature'),T('雨滴','Rain contact'),T('屋頂通風口','Roof vent'),T('用電','Demand'),T('用水','Water'),T('聲級','Sound'),T('家具軌道','Furniture rails')].map(x=>'<span class="v-chip">'+x+'</span>').join('');
 const body=insightView==='history'?insightHistory():(shown.length?'<div class="v-acards">'+shown.map(r=>vAlertCard(r)).join('')+'</div>':'<div class="v-empty">'+lineIcon('ai')+'<h3>'+(all.length?T('此篩選沒有提示','No alerts for this filter'):T('目前一切正常','Everything looks normal'))+'</h3><p>'+T('上次檢查 ','Last check ')+insightTime(insightStore.minute)+' · '+T('監測項目持續運作中','Monitoring continues')+'</p></div>');
 return '<div class="vai" data-literal>'+
  '<div class="v-pagehead"><div><span class="v-eyebrow">'+T('上次檢查 ','Last check ')+insightTime(insightStore.minute)+'</span><h2>'+T('AI 風險提示','AI risk alerts')+'</h2><p class="v-lede">'+T('AI 持續比對室內外感測、家電狀態與家具軌道；發現風險時，告訴你發生什麼、在哪裡，並提供一鍵處理。','AI compares indoor and outdoor sensors, appliance states and furniture rails, then tells you what happened, where, and offers a one-tap fix.')+'</p></div>'+
  '<div class="v-toggle"><button class="ai-filter" data-ai-view="current" aria-pressed="'+(insightView!=='history')+'">'+T('目前狀況','Current')+'</button><button class="ai-filter" data-ai-view="history" aria-pressed="'+(insightView==='history')+'">'+T('通知紀錄','History')+'</button></div></div>'+
  '<div class="v-sevrow"><button class="v-sevbtn lv-all" data-v-level="all" aria-pressed="'+(vAiLevel==='all')+'"><i>∑</i><span>'+T('全部','All')+'</span><b>'+all.length+'</b></button>'+sev+'</div>'+
  '<div class="v-filter"><span>'+T('系統','System')+'</span><div class="v-seg">'+sysF+'</div></div>'+body+
  '<details class="v-more"><summary>'+T('判讀依據（進階）','How alerts are assessed (advanced)')+'</summary><div class="v-adv">'+insightModelView()+insightTrend()+'<div class="v-watch"><small>'+T('監測項目','Monitored')+'</small>'+watched+'</div></div></details></div>';
}

/* ---------- Records: one tab, two views ---------- */
const vReadings=readings,vActivity=activity;
const vRecTabs=()=>'<div class="v-toggle v-rec" data-literal><button class="ai-filter" data-a="history" aria-pressed="'+(page==='history')+'">'+T('感測紀錄','Sensor readings')+'</button><button class="ai-filter" data-a="activity" aria-pressed="'+(page==='activity')+'">'+T('活動紀錄','Activity')+'</button></div>';

/* ---------- Wire overrides ---------- */
dashboard=vHome;home=()=>'';systemPanel=vSystemPanel;lighting=vLighting;scenesView=vScenes;insightsPanel=vInsights;
readings=()=>vRecTabs()+vReadings();activity=()=>vRecTabs()+vActivity();
const vChoose=chooseChannel;
chooseChannel=function(id){if(id==='light'){channel='light';sampleHistory=false;show('lighting');return;}vChoose(id);};
const vRender=render;
render=function(){
 if(page==='system'&&channel==='light')page='lighting';
 if(page==='lighting')channel='light';
 vRender();
 liveHTML($('v-nav'),vNav());
 refreshInsightCenter();
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.vDev){const k=b.dataset.vDev,d=st.devices[k],f=b.dataset.f,v=b.dataset.val;if(d.config[f]!==v)request(k,{config:{...d.config,[f]:v}});return;}
 if(b.dataset.vAux){const k=b.dataset.vAux,p=auxProfiles[k];const v=p.choices.find(x=>String(x)===b.dataset.val);if(v!==undefined&&v!==aux[k].value){aux[k].draft=v;setAux(k);}return;}
 if(b.dataset.vFix){const ep=Number(b.dataset.vFix),fn=vFixes[ep],r=insightStore.active.find(x=>x.episode===ep);if(fn){fn();if(r&&!r.ack)acknowledgeInsight(ep);notice(T('已執行建議動作','Action sent'));}return;}
 if(b.dataset.vGo){const r=insightStore.active.find(x=>String(x.episode)===b.dataset.vGo);if(r)openInsightControl(r);return;}
 if(b.dataset.vAck){acknowledgeInsight(Number(b.dataset.vAck));return;}
 if(b.dataset.vScene){const k=b.dataset.vScene;if(scenes[k]){previewScene=k;activeScene=k;railSettings.activeScene=k;railSave();event('Resident selected the '+scenes[k].name+' layout plan.');sceneTake++;render();notice(T('已套用情境','Scene applied'));}return;}
 if(b.dataset.vLevel){vAiLevel=b.dataset.vLevel;render();return;}
 if(b.dataset.vSys){vAiSys=b.dataset.vSys;render();return;}
});
// Opening sequence uses the same animated icon set.
document.querySelectorAll('.opening-systems span').forEach((s,i)=>{const k=Object.keys(vSysNames)[i];const img=s.querySelector('img');if(img&&k)img.outerHTML=sysIcon(k,true,'ic-open');});
const vSettings=settingsContent;
settingsContent=()=>vSettings()+'<div class="pref-row" data-literal><span>'+T('版本','Version')+'</span><b>I.O.T.Z. HOME SMART UI v15.2 · Josephine</b></div>';
render();
