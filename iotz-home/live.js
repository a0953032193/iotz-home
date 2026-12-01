'use strict';
const roomLoop=fixture.map(row=>({...row})), systemLoop=channelSamples.map(row=>({...row}));
let liveTimer,liveTick=0,autoRendering=false,observations=[],lastDashboard='',lastSet=[],previousStamp=null;
function resetLive(){fixture.splice(0,fixture.length,...roomLoop.map(r=>({...r})));channelSamples.splice(0,channelSamples.length,...systemLoop.map(r=>({...r})));liveTick=0;lastDashboard='';observations=[];previousStamp=null;}
function ensureReplaySample(){
 if(st.index<fixture.length-1)return;
 const i=liveTick%roomLoop.length;
 fixture.push({...roomLoop[i],minute:latest().minute+1});channelSamples.push({...systemLoop[i]});
 if(fixture.length>96){fixture.shift();channelSamples.shift();st.index--;if(st.deferred>=0)st.deferred--;}
}
// Small bounded scripted changes use the same module sample for the diagram and the ring.
function updateModules(){
 const idx=liveTick%12;
 site.moduleReadings={
  '01':Math.round(site.sun),
  '03':Number((42.6+.4*Math.cos(idx*Math.PI/6)).toFixed(1)),
  '05':Math.round(42+3*Math.sin(idx*Math.PI/6)),
  '08':Number((32+.4*Math.sin(idx*Math.PI/6)).toFixed(1)),
  '30':Number((29+.3*Math.sin(idx*Math.PI/6)).toFixed(1))
 };
}
function advanceLive(){
 if(!prefs.live||document.hidden||railGrip||document.querySelector('dialog[open],.drawing-modal')||page==='catalogue')return;
 liveTick++;
 if(!st.delayed){
  ensureReplaySample();
  st.index++;st.minute=latest().minute;
  const hour=Math.floor(st.minute/60)%24,following=(hour+1)%24,t=(st.minute%60)/60;
  const blend=name=>siteSeed[name][hour]*(1-t)+siteSeed[name][following]*t;
  site.air=+blend('temperature_2m').toFixed(1);site.rh=Math.round(blend('relative_humidity_2m'));site.wind=blend('wind_speed_10m');site.sun=Math.round(blend('shortwave_radiation'));site.sample=st.minute;updateModules();
  event('Room sensor replay · sample '+timestamp(st.minute)+' received.');
 }
 autoRendering=true;
 try{render();}finally{autoRendering=false;}
}
function scheduleLive(){clearInterval(liveTimer);if(prefs.live)liveTimer=setInterval(advanceLive,prefs.speed*1000);}
function reconcile(el,desired){
 const source=Array.from(desired.childNodes);
 for(let i=0;i<source.length;i++){
  const target=el.childNodes[i],next=source[i];
  if(!target){el.append(next.cloneNode(true));continue;}
  if(target.nodeName!==next.nodeName){target.replaceWith(next.cloneNode(true));continue;}
  if(target.nodeType===3){const memo=englishNodes.get(target);if((memo&&target.data===memo.out?memo.src:target.data)!==next.data)target.data=next.data;continue;}
  if(target.nodeType!==1)continue;
  for(const attr of Array.from(target.attributes)){if(!next.hasAttribute(attr.name)&&!['open','data-drawn'].includes(attr.name))target.removeAttribute(attr.name);}
  for(const attr of next.attributes){if(target.getAttribute(attr.name)!==attr.value)target.setAttribute(attr.name,attr.value);}
  if(target.matches('canvas,i[data-icon],.live-trace'))continue;
  reconcile(target,next);
 }
 while(el.childNodes.length>source.length)el.lastChild.remove();
}
function liveHTML(el,html){
 if(!autoRendering){el.innerHTML=html;return;}
 const t=document.createElement('template');t.innerHTML=html;reconcile(el,t.content);
}
function liveStrip(){return '<div class="live-strip"><div class="live-caption"><i aria-hidden="true"></i><b>'+(prefs.live?'Live demo':'Paused')+'</b><span class="trace-label"></span></div><svg class="live-trace" viewBox="0 0 320 33" preserveAspectRatio="none" aria-hidden="true"></svg></div>';}
function refreshTrace(){
 const graph=document.querySelector('.live-trace');if(!graph)return;
 const metrics=currentInstruments(),idx=ringKeys.indexOf(page==='outdoor'?site.detailView:selectedDial);
 const slot=Math.max(0,idx),m=metrics[slot],signature=[page,page==='lighting'?lightScene:'',...metrics.map(x=>x.label+'~'+x.unit)].join('|');
 const vals=metrics.map(x=>Number(x.value)),changedDashboard=signature!==lastDashboard;
 const previous=changedDashboard?[]:lastSet, lastPoint=observations.at(-1);
 if(changedDashboard){
  const roomKeys={'Temperature':'temp','Room temperature':'temp','Humidity':'rh','Room humidity':'rh','PM2.5':'pm','Occupancy':'people'};
  const channelKeys={'Indoor sound':'inDb','Outdoor sound':'outDb','Indoor air speed':'speed','Table illuminance':'lux','Dining sensor':'lux','Indoor water use':'flow','Home demand':'demand'};
  const past=fixture.map((row,j)=>metrics.map(metric=>{
   if(page==='weather')return null;
   if(roomKeys[metric.label])return row[roomKeys[metric.label]];
   if(channelKeys[metric.label])return channelSamples[j][channelKeys[metric.label]];
   return null;
  })).slice(Math.max(0,st.index-8),st.index);
  observations=past.some(points=>points.some(v=>v!==null))?past:[];previousStamp=null;
 }
 const advanced=previousStamp!==liveTick;
 if(advanced||changedDashboard||!lastPoint)observations.push(vals);
 else if(vals.some((v,i)=>v!==lastPoint[i]))observations[observations.length-1]=vals;
 observations=observations.slice(-25);
 const a=observations.map(x=>x[slot]).filter(Number.isFinite),span=Math.max(Math.max(...a)-Math.min(...a),m.limit*.035,.001),middle=(Math.max(...a)+Math.min(...a))/2;
 const lastX=315,step=306/(Math.max(8,a.length)-1);
 const coords=a.map((v,i)=>[lastX-(a.length-1-i)*step,16-(v-middle)/span*20]);
 const points=coords.map(pt=>pt.join(',')).join(' ');
 graph.innerHTML='<path d="M0 16 H320" stroke="currentColor" opacity=".15"/><g><polyline fill="none" vector-effect="non-scaling-stroke" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="'+points+'"/><circle r="2.5" fill="currentColor" cx="315" cy="'+coords.at(-1)[1]+'"/></g>';
 if(advanced&&!changedDashboard&&motionEnabled()&&prefs.live&&a.length>1)graph.querySelector('g').animate([{transform:'translateX('+step+'px)'},{transform:'translateX(0)'}],{duration:Math.min(900,prefs.speed*240),easing:'ease-out'});
 graph.previousElementSibling.querySelector('.trace-label').textContent=m.label+' · '+timestamp(m.minute);
 const readouts=document.querySelectorAll('.ring-number');
 vals.forEach((v,i)=>{if(previous[i]!==undefined&&previous[i]!==v&&motionEnabled()){
  const n=readouts[i];n.dataset.before=String(previous[i]);n.dataset.roll=v>=previous[i]?'up':'down';
  n.getAnimations({subtree:true}).forEach(a=>a.cancel());
  const number=n.querySelector('span');number.animate([{transform:'translateY('+(v>=previous[i]?95:-95)+'%)',opacity:.25},{transform:'none',opacity:1}],{duration:440,easing:'cubic-bezier(.2,.7,.2,1)'});
  n.animate([{opacity:1},{opacity:0,transform:'translateY('+(v>=previous[i]?-100:100)+'%)'}],{duration:440,pseudoElement:'::before',fill:'forwards'});
 }});
 lastDashboard=signature;lastSet=vals;previousStamp=liveTick;
}
