'use strict';
const scenes = {
 work:{name:'Independent work',image:'work',layout:'Move the book wall behind the sofa and bring the desk forward to separate the two work areas.',equipment:['vent']},
 family:{name:'Dinner for two',image:'family',layout:'Park the divider at the side and open the dining table for two.',equipment:['vent']},
 party:{name:'Gathering',image:'party',layout:'Retract the dining table and park the movable modules at the perimeter to clear the centre.',equipment:['vent','purify']}
};
const destinations=[['overview','Home','home'],['outdoor','Outdoor','sun'],['scenes','Scenes','layers'],['history','Readings','trend'],['activity','Activity','clock']];
const paths={...channelIcons,
 sun:'M12 5 A7 7 0 1 1 11.99 5 M12 1 V3 M12 21 V23 M1 12 H3 M21 12 H23 M4 4 L5.5 5.5 M18.5 18.5 L20 20 M4 20 L5.5 18.5 M18.5 5.5 L20 4',
 home:'M3 11 L12 4 L21 11 M5 10 V20 H10 V14 H14 V20 H19 V10',
 layers:'M2.5 8 L12 3 L21.5 8 L12 13 Z M3 12 L12 17 L21 12 M3 16 L12 21 L21 16',
 trend:'M3 4 V20 H21 M5 15 L10 11 L13 13 L20 6',
 clock:'M12 3 A9 9 0 1 1 11.99 3 M12 7 V12 L16 14',
 sliders:'M4 6 H10 M14 6 H20 M4 12 H14 M18 12 H20 M4 18 H7 M11 18 H20 M10 3 V9 M15 9 V15 M8 15 V21',
 pin:'M12 22 C8 17 4 13 4 9 A8 8 0 1 1 20 9 C20 13 16 17 12 22 Z M12 6 A3 3 0 1 0 12.01 6',
 pulse:'M2 13 H6 L9 6 L13 18 L16 10 L18 13 H22'
};
let page='overview',key='dry',sensor='rh',draft=null,operatorDevice='dry';
let activeScene=Object.hasOwn(scenes,railSettings.activeScene)?railSettings.activeScene:'family',previewScene=activeScene;
function icon(name){return '<i aria-hidden="true" data-icon="'+name+'"></i>';}
function drawIcons(){
 document.querySelectorAll('i[data-icon]:not([data-drawn])').forEach(node=>{
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.scale(64/24,64/24);ctx.lineWidth=1.8;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=getComputedStyle(node).color;
  ctx.stroke(new Path2D(paths[node.dataset.icon]));node.replaceChildren(canvas);node.dataset.drawn='true';
 });
}
function show(next,k){
 if(next!==page){railExpanded=false;railGrip=null;}
 page=next;
 selectedDial='primary';
 if(next==='device'){key=k;draft={...st.devices[k].config};}
 if(next==='history'&&k)sensor=k;
 if(next==='scenes'){previousScene=activeScene==='work'?'family':'work';previewScene=activeScene;sceneTake++;}
 render();$('panel').scrollTop=0;
}
function readingsOnMap(){
 return '<div class="room-illustration"><img class="house-art" src="assets/visuals/house.webp" alt="I.O.T.Z. living and dining cutaway illustration">'+indoorMeterButtons()+'</div>';
}
function climate(){
 const w=window.weatherSnapshot.hourly;
 return '<button class="climate-btn" data-a="weather" aria-label="View the outdoor forecast and venue"><span class="wx-title"><small>Outdoor forecast</small><span class="place">Taichung</span></span>'+[17,18,19].map(h=>'<span class="wx-cell '+(h===19?'final':'')+'"><time>'+h+':00</time><b>'+w.temperature_2m[h].toFixed(1)+'°C</b></span>').join('')+'<span class="chev">›</span></button>';
}
function home(){
 const running=Object.keys(profiles).filter(k=>st.devices[k].online&&st.devices[k].on).length;
 const rows=Object.entries(profiles).map(([k,p])=>{
  const d=st.devices[k],state=status(k);
  return '<button class="overview-row" data-a="device" data-k="'+k+'">'+picture(k)+'<span class="devname"><b>'+p.name+'</b><small>'+summary(k)+'</small></span><span class="state '+(state==='On'?'on':!d.online||d.full?'issue':'')+'">'+state+'</span><span class="chev">›</span></button>';
 }).join('');
 const advice=humidAdvice();
 const quiet=st.deferred===st.index&&advice.start;
 const action=quiet?btn('device','Open dehumidifier','dry','primary'):advice.start?btn('startdry',advice.action,'','primary')+btn('later','Later','','btn-link'):advice.read?btn('history',advice.action,'rh','primary'):btn('device',advice.action,'dry','primary');
 const defaultState=advice.title==='Dehumidifier already on';
 const bridge='<div class="bridge"><div class="foot-label">Roof &amp; room</div><div class="bridge-core"><span><small>Rain contact</small><b>'+ (site.wet?'Wet':'Dry')+'</b></span><i>→</i><span><small>Roof opening</small><b>'+site.vent+'%</b></span><i>·</i><span><small>Indoor ventilation</small><b>'+status('vent')+'</b></span></div><button class="btn-link" data-a="rooflink">'+(site.wet&&site.vent>0?'Review open vent in rain':'View ventilation controls')+' ›</button></div>';
 const text=defaultState?'Room humidity is '+latest().rh+'% RH. The dehumidifier is on with a '+st.devices.dry.config.target+'% target.':advice.text;
 return '<div class="header-row"><h2 class="section-title">Appliances</h2><span class="count">'+running+' running</span></div><div class="device-list">'+rows+'</div><div class="advisory"><div class="advisory-label">'+picture('rh')+'Humidity advice</div><h3>'+(quiet?'Suggestion postponed':defaultState?'Humidity above target':advice.title)+'</h3><p>'+(quiet?'You can review the appliance when you are ready.':text)+'</p>'+action+'</div>'+bridge;
}
function scenesView(){
 const scene=scenes[previewScene];
 const list=Object.entries(scenes).map(([k,s])=>'<button class="scene-choice '+(k===previewScene?'selected':'')+'" aria-pressed="'+(k===previewScene)+'" data-a="pickscene" data-k="'+k+'"><img src="assets/'+s.image+'.webp" alt=""><span>'+s.name+'</span>'+(k===activeScene?'<small>Selected</small>':'')+'<b>›</b></button>').join('');
 const needed=scene.equipment.filter(k=>status(k)!=='On');
 const blocked=needed.some(k=>!st.devices[k].online||st.devices[k].full||!!st.devices[k].pending);
 return '<h2 class="section-title">Scenes</h2>'+railPanel()+'<div class="scene-list">'+list+'</div>'+itemDashboard('sage',scene.name+' room readings')+'<div class="scene-info"><div class="foot-label">Layout plan</div><p>'+scene.layout+'</p><div class="foot-label">Appliance settings</div><p>'+scene.equipment.map(k=>profiles[k].name+' on').join(' · ')+'</p></div><div class="commands">'+(previewScene===activeScene?'':btn('usescene','Select scene','','primary'))+'</div>'+(previewScene===activeScene?'<div class="commands">'+(needed.length?btn('sceneequipment','Apply appliance settings','','secondary',blocked):btn('overview','View room controls','','secondary'))+'</div>':'')+'<p class="scene-note">Board 02 · Proposed furniture movement. Occupancy is reported independently by the room sensor replay.</p>';
}
function readings(){
 return '<div class="picks" aria-label="Choose a sensor">'+Object.entries(meta).map(([k,m])=>'<button class="pick '+(k===sensor?'selected':'')+'" data-a="history" data-k="'+k+'">'+m.name+'</button>').join('')+'</div>'+history();
}
function activity(){
 return '<h2 class="section-title">Activity</h2>'+itemDashboard('slate','Activity dashboard')+'<p class="paneltext">Room samples, scene choices and appliance reports.</p>'+st.events.map(e=>'<div class="event"><time>'+timestamp(e.minute)+'</time><span>'+e.text+'</span></div>').join('');
}
function weather(){
 const w=window.weatherSnapshot.hourly;
 return btn('overview','‹ Home','','btn-link')+'<div class="eyebrow">Outdoor forecast</div><h2 class="section-title">Taichung</h2>'+itemDashboard('blue','Forecast at '+timestamp(forecastHour*60))+'<p class="address">B03 Arts Exhibition Hall</p><p class="quiettext">No. 362, Sec. 3, Fuxing Rd., South District, Taichung City</p><table class="wx-table"><thead><tr><th>04 Dec</th><th>Air temp.</th><th>Humidity</th><th>Rain</th></tr></thead><tbody>'+[12,15,17,18,19,20].map(h=>'<tr><td><button class="forecast-time" aria-pressed="'+(h===forecastHour)+'" data-a="forecasthour" data-k="'+h+'">'+h+':00</button></td><td>'+w.temperature_2m[h].toFixed(1)+'°C</td><td>'+w.relative_humidity_2m[h]+'% RH</td><td>'+w.precipitation[h]+' mm</td></tr>').join('')+'</tbody></table><p class="quiettext">Open-Meteo forecast for the venue area, saved 26 Nov 2026. Times are local. Indoor readings come from the exhibition replay.</p>';
}
let lastFigure = '';
function render(){
 if(railGrip&&page==='scenes')return;
 syncInsightCenter(analyzeResidence());
 liveHTML($('channelbar'),channelBar());
 const navPage=page==='device'||page==='weather'?'overview':page;
 liveHTML($('navigation'),destinations.map(([p,label,i])=>'<button class="rail-link '+(p===navPage?'current':'')+'" '+(p===navPage?'aria-current="page"':'')+' data-a="'+p+'">'+picture(railPicture[p])+'<span>'+label+'</span></button>').join('')+'<button class="rail-link ai-nav-launch '+(page==='insights'?'current':'')+'" data-a="insights" '+(page==='insights'?'aria-current="page"':'')+'>'+icon('pulse')+'<span>AI notices</span><b data-ai-count aria-hidden="true"></b></button>');
 const demo=document.querySelector('.demo-link');demo.classList.toggle('current',page==='operator');
 document.querySelectorAll('.quick-pages button').forEach(b=>b.setAttribute('aria-pressed',String(page===b.dataset.a)));
 const scene=scenes[page==='scenes'?previewScene:activeScene];
 $('scene-title').textContent=page==='insights'?'Home insights':page==='lighting'?scenes[lightScene].name:page==='catalogue'?'Catalogue':page==='device'?profiles[key].name:page==='system'?channels[channel].label:page==='outdoor'?'Roof & site':scene.name;
 document.querySelector('.location').innerHTML=icon('pin')+(page==='insights'?'Integrated home monitoring':page==='lighting'?'Lighting plan':page==='catalogue'?'Project options':page==='system'?channels[channel].zone:page==='outdoor'?'Building envelope':'Living &amp; dining');
 const sceneButton=document.querySelector('.scene-btn');sceneButton.hidden=page==='insights'||page==='lighting'||page==='catalogue'||page==='device'||page==='outdoor'||page==='system';
 const mapButton=$('map-mode');mapButton.hidden=!['overview','history','activity','operator','weather'].includes(page);mapButton.textContent=highDensityPlan()?'House illustration':'Floor plan';sceneButton.dataset.a=page==='scenes'?'overview':'scenes';sceneButton.innerHTML=page==='scenes'?'Room overview <span>↗</span>':'View layouts <span>↗</span>';
 const figure=page==='insights'?insightsFigure():page==='lighting'?lightingFigure():page==='catalogue'?productFigure():page==='device'?applianceImage():page==='system'?systemFigure():page==='outdoor'?siteFigure():page==='scenes'?(railMode==='manual'?manualRailFigure():sceneAnimation()):mapView();
 if(figure!==lastFigure){liveHTML($('space-image'),figure);lastFigure=figure;}
 $('sample-line').textContent=(page==='system'?'Exhibition replay · '+timestamp(latest().minute):page==='outdoor'?'Simulated site · '+timestamp(site.sample):page==='scenes'?'Proposed layout':(st.delayed?'Sample delayed':'Simulated sample')+' · '+timestamp(latest().minute));
 liveHTML($('climate'),climate());$('clock').textContent=timestamp(st.minute);
 const day=Math.floor(st.minute/1440),date=new Date(Date.UTC(2026,11,4+day));
 $('exhibit-date').textContent=prefs.lang==='en'?date.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}):date.toLocaleDateString('zh-TW',{timeZone:'UTC'});
 const renderers={insights:insightsPanel,lighting,catalogue,system:systemPanel,overview:()=>dashboard()+home(),outdoor:outsideView,scenes:scenesView,history:readings,activity,device,operator:()=>operator()+extraDemo()+'<h3 class="sub">Outdoor site replay</h3>'+btn('rain',site.wet?'Clear rain contact':'Simulate rain contact')+'<p class="quiettext">Indoor advice uses exhibition rules. Site weather samples are seeded from the saved forecast. Module readings are scripted sensor examples.</p>',weather};
 liveHTML($('detail'),renderers[page]());if(page==='catalogue'&&$('cat-search'))$('cat-search').value=catalogQuery;if(page==='history')chart();
 document.body.dataset.screen=page;
 liveHTML($('global-motion'),motionButton());
 drawIcons();updateScreenMotion();animateLightPlan();
 document.documentElement.classList.toggle('auto-frame',autoRendering);
 syncRailPortal();refreshTrace();localize();refreshInsightCenter();
 if(page==='scenes'&&railMode==='manual'){const plan=document.querySelector('[data-rail-plan]');if(plan)railUpdate(plan);}
}
function notice(message){
 const n=$('notice');n.textContent=displayText(message);n.classList.add('show');clearTimeout(notice.timer);notice.timer=setTimeout(()=>n.classList.remove('show'),1800);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
 const a=b.dataset.a,k=b.dataset.k;
 if(['overview','outdoor','scenes','activity','operator','weather','catalogue','lighting','insights'].includes(a)){show(a);return;}
 if(a==='history'){show('history',keyOf(k,meta)?k:sensor);return;}
 if(a==='device'&&keyOf(k,profiles)){show('device',k);return;}
 switch(a){
  case 'forecasthour':
   if(page==='weather'&&[12,15,17,18,19,20].includes(Number(k))){
    forecastHour=Number(k);render();document.querySelector('.forecast-time[aria-pressed=true]').focus({preventScroll:true});
   }
   break;
  case 'motion':changeMotion();break;
  case 'inspect':openDrawing(b);break;
  case 'system':chooseChannel(k);break;
  case 'mapmode':homeMapMode=highDensityPlan()?'art':'plan';render();break;
  case 'systemart':if(['control','model','module'].includes(k)){systemArt=k;render();}break;
  case 'systemlog':sampleHistory=!sampleHistory;render();break;
  case 'systemnext':nextSample();break;
  case 'setaux':if(keyOf(k,auxProfiles))setAux(k);break;
  case 'syscycle':if(keyOf(k,systems)){site.selected=k;site.detailView='primary';show('outdoor');}break;
  case 'lowreserve':reserveLow=!reserveLow;reserveTime=st.minute;event('Rainwater tank reported '+(reserveLow?'below reserve.':'normal level.'));protectGarden();render();break;
  case 'auxlink':if(keyOf(k,auxProfiles)){const a=aux[k];++a.token;a.online=!a.online;a.pending=null;a.note=a.online?'Controller reconnected.':'Controller disconnected.';event(auxProfiles[k].label+' · '+a.note);protectGarden();render();}break;
  case 'rooflink':site.selected='10';site.detailView='primary';show('outdoor');break;
  case 'rain':setRain();protectGarden();break;
  case 'cycle':case 'instrumentview':case 'systemlist':navigateInstrument(a,k);break;
  case 'roofmove':moveRoof();break;
  case 'pickscene':setPreview(k);break;
  case 'replaylayout':previousScene=previewScene===previousScene?(previewScene==='work'?'family':'work'):previousScene;sceneTake++;render();break;
  case 'meter':if(keyOf(k,meta)){dashboardSensor=k;selectedDial='primary';if(page!=='overview')show('overview');else render();document.querySelector('.meter-card[aria-pressed=true]')?.focus({preventScroll:true});}break;
  case 'usescene':activeScene=previewScene;railSettings.activeScene=activeScene;railSave();event('Resident selected the '+scenes[activeScene].name+' layout plan.');render();notice('Scene selected');break;
  case 'sceneequipment':{
   if(previewScene!==activeScene)break;
   const need=scenes[activeScene].equipment.filter(k=>status(k)!=='On');
   if(need.some(k=>!st.devices[k].online||st.devices[k].full||st.devices[k].pending))break;
   need.forEach(k=>request(k,{on:true}));break;
  }
  case 'apply':request(k,{config:{...draft}});break;
  case 'power':request(k,{on:!st.devices[k].on});break;
  case 'startdry':if(humidAdvice().start)request('dry',{on:true});break;
  case 'later':st.deferred=st.index;event('Resident postponed the humidity suggestion.');render();break;
  case 'next':nextSample();break;
  case 'delay':st.delayed=true;event('Room sensor delayed. Last sample retained.');render();break;
  case 'timeout':st.devices[k].reply='timeout';st.devices[k].message='';render();notice('Next simulated reply will be dropped.');break;
  case 'connection':fault(k,st.devices[k].online?'offline':'online');break;
  case 'tank':fault('dry',st.devices.dry.full?'serviced':'full');break;
  case 'reset':resetLive();forecastHour=19;dashboardSensor='rh';previousScene='work';aux=newAux();reserveLow=false;reserveTime=1140;channel='wind';sampleHistory=false;systemArt='control';homeMapMode='auto';st=initial();site=initialSite();activeScene='family';previewScene=activeScene;sensor='rh';operatorDevice='dry';event('Exhibition replay restarted.');show('overview');break;
 }
});
document.addEventListener('change',e=>{
 if(e.target.id==='system-setting'&&keyOf(channel,auxProfiles)){const p=auxProfiles[channel],val=p.choices.find(v=>String(v)===e.target.value);if(val!==undefined){aux[channel].draft=val;render();}return;}
 if(e.target.id==='operator-device'){operatorDevice=e.target.value;render();return;}
 if(e.target.dataset.field&&draft){draft[e.target.dataset.field]=e.target.value;render();}
});
window.iotzOpenInsights=()=>{if($('settings').open)$('settings').close();if($('opening').open)$('opening').close();document.querySelector('.drawing-modal [data-zoom=close]')?.click();show('insights');};
window.iotzBack=()=>{if(railExpanded){railExpanded=false;render();return true;}if($('settings').open){$('settings').close();return true;}const opening=document.getElementById('opening');if(opening.open){opening.close();return true;}const modal=document.querySelector('.drawing-modal [data-zoom=close]');if(modal){modal.click();return true;}if(page==='overview')return false;show('overview');return true;};
document.addEventListener('keydown',e=>{if(e.key==='Escape')window.iotzBack();});
window.addEventListener('resize',()=>{if(homeMapMode==='auto'&&page!=='system')render();else chart();});
event('Room sensor replay started. Latest indoor sample at 19:00.');if(location.hash==='#catalogue')page='catalogue';if(location.hash==='#insights')page='insights';render();scheduleLive();
