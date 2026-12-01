'use strict';
const channels = {
 wind:{label:'Wind',icon:'wind',zone:'Roof opening & living area',component:'Stack ventilation',art:'cycle-10',detail:'Mechanical ventilation',model:'Stack ventilation assembly',copy:'Compare wind at the roof with air movement in the room. Check the rain contact before opening the roof.',unit:'m/s',signal:'Indoor air speed'},
 light:{label:'Light',icon:'sun',zone:'Dining & task lighting',component:'Adjustable PV shade',art:'cycle-16',detail:'Dining wall',inside:'dining-wall',model:'L1 / L9 luminaires, living rooflight & media-wall lighting',copy:'Read illuminance at the dining table and adjust the dining lights for the activity.',unit:'lx',signal:'Table illuminance'},
 heat:{label:'Heat',icon:'heat',zone:'Solar thermal & room cooling',component:'Solar hot water',art:'cycle-03',detail:'Air conditioner',model:'Solar thermal collector, pipes & tank',copy:'The roof collector serves hot water. Room cooling has its own air conditioner and temperature sensor.',unit:'°C',signal:'Room temperature'},
 sound:{label:'Sound',icon:'sound',zone:'Facade & media wall',component:'Media wall',art:'media-wall',detail:'Display niche',model:'Media wall, display niche & floating console',copy:'Compare sound levels outside and inside over one minute. Speaker volume is adjustable independently of either meter.',unit:'dBA',signal:'Indoor LAeq · 1 min'},
 water:{label:'Water',icon:'water',zone:'Rainwater tank & wet core',component:'Rainwater recovery',art:'cycle-04',detail:'Sink wall',inside:'wash-wall',model:'Rainwater recovery, cistern & shower drainage',copy:'Monitor indoor water use and stored rainwater. The garden valve uses the separate non-potable branch.',unit:'L/min',signal:'Indoor water flow'},
 power:{label:'Power',icon:'power',zone:'PV roof & electrical service',component:'Solar PV',art:'cycle-01',detail:'24 V supply',model:'PV roof modules & 24 V supply enclosure',copy:'Compare solar generation, purchased power and total demand. Set a notification level for household demand.',unit:'kW',signal:'Home demand'}
};
const channelIcons={
 wind:'M2 8 H15 C20 8 19 3 16 4 M3 12 H20 M5 16 H14 C19 16 18 22 15 20',
 heat:'M8 14 V6 A3 3 0 0 1 14 6 V14 A5 5 0 1 1 8 14 Z M11 9 V17',
 sound:'M3 9 H7 L12 5 V19 L7 15 H3 Z M15 8 Q20 12 15 16 M18 5 Q25 12 18 19',
 water:'M12 2 C9 7 4 12 4 16 A8 8 0 0 0 20 16 C20 12 15 6 12 2 Z',
 power:'M14 2 L5 14 H11 L10 22 L20 9 H14 Z'
};
const channelSamples=[
 {speed:0.12,lux:240,inDb:42,outDb:53,flow:0.0,demand:0.68},
 {speed:0.14,lux:250,inDb:43,outDb:54,flow:1.8,demand:0.72},
 {speed:0.15,lux:265,inDb:46,outDb:56,flow:2.1,demand:0.81},
 {speed:0.16,lux:260,inDb:45,outDb:55,flow:1.6,demand:0.76},
 {speed:0.16,lux:257,inDb:46,outDb:54,flow:0.9,demand:0.79},
 {speed:0.18,lux:262,inDb:44,outDb:57,flow:0.0,demand:0.71},
 {speed:0.15,lux:255,inDb:45,outDb:55,flow:1.2,demand:0.75}
];
const meter=(id,i)=>{const r=channelSamples[i];return {wind:r.speed.toFixed(2),light:r.lux,heat:fixture[i].temp.toFixed(1),sound:r.inDb,water:r.flow.toFixed(1),power:r.demand.toFixed(2)}[id];};
const auxProfiles={
 light:{label:'Dining lights',field:'Dimmer level',choices:[0,25,50,75,100],unit:'%',initial:50},
 sound:{label:'Media-wall speakers',field:'Volume',choices:[0,10,20,30,40,50,60,70,80,90,100],unit:'%',initial:30},
 water:{label:'Garden irrigation',field:'Rainwater valve',choices:['Closed','Open'],unit:'',initial:'Closed'},
 power:{label:'Demand notification',field:'Notify above',choices:[0.5,0.75,1,1.5,2],unit:' kW',initial:1}
};
function newAux(){
 return Object.fromEntries(Object.entries(auxProfiles).map(([k,p])=>[k,{value:p.initial,draft:p.initial,pending:null,token:0,report:1140,online:true,note:''}]));
}
let aux=newAux(),channel='wind',systemArt='control',sampleHistory=false;
let homeMapMode='auto';
let reserveLow=false,reserveTime=1140;
function highDensityPlan(){return homeMapMode!=='art';}
function mapView(){return highDensityPlan()?homeBoard():readingsOnMap();}
function channelBar(){
 return Object.entries(channels).map(([k,c])=>'<button class="channel-tab '+(page==='system'&&channel===k?'chosen':'')+'" aria-pressed="'+(page==='system'&&channel===k)+'" data-a="system" data-k="'+k+'">'+picture('system-'+k)+'<span>'+c.label+'</span></button>').join('');
}
function chooseChannel(id){
 if(!keyOf(id,channels))return;
 channel=id;sampleHistory=false;systemArt='control';show('system');
}
function systemFigure(){
 const c=channels[channel],art=operationArt[channel];
 const model=systemArt==='model',module=systemArt==='module';
 const title=model?'Family open':module?c.component:art.title;
 const asset=model?'boards/family-plan.webp':module?c.art+'.webp':controlAsset(channel);
 const type=model?'Residence plan':module?'Project module':'Control illustration';
 const caption=model?contextNotes[channel]:module?c.component:visualReport(channel).text+' · '+art.caption;
 const choices=[['control','Control illustration'],['model','Residence plan'],['module','Project module']];
 const img='<img class="'+(model?'model-vector board-reference':module?'catalog-art':'operation-art')+'" src="assets/'+asset+'" alt="'+(model?'Family open residence plan':title)+'">';
 const figure=model?img:module?mechanismDrawing(channel==='sound'?'media':c.art.slice(-2),img):controlIllustration(channel,img);
 return '<div class="system-figure"><div class="figure-head"><div class="figure-actions"><button class="inspect" data-a="inspect">Enlarge drawing ↗</button></div><span class="eyebrow">'+type+'</span><h2>'+title+'</h2></div>'+figure+'<div class="figure-caption">'+(model?'<span class="swatch"></span>':'')+caption+'</div><div class="art-tabs">'+choices.map(([id,label])=>'<button data-a="systemart" data-k="'+id+'" aria-pressed="'+(id===systemArt)+'" class="'+(id===systemArt?'chosen':'')+'">'+label+'</button>').join('')+'</div></div>';
}
function valveBlock(val){
 return val==='Open'&&(site.wet||reserveLow||st.minute-site.contactTime>20);
}
function setAux(k){
 const a=aux[k],p=auxProfiles[k];if(!a||!a.online||a.pending!==null||a.draft===a.value||!p.choices.includes(a.draft))return;
 const next=a.draft;
 if(k==='water'&&valveBlock(next))return;
 const token=++a.token;a.pending=next;a.note='Waiting for confirmation.';event(p.label+' · requested '+next+p.unit+'.');render();
 setTimeout(()=>{
  if(aux[k]!==a||a.token!==token||a.pending!==next)return;
  a.pending=null;
  if(!a.online||(k==='water'&&valveBlock(next))){a.note='Request declined. Last confirmed setting retained.';event(p.label+' · request declined.');}
  else {a.value=next;a.report=st.minute;a.note=(k==='power'?'Home hub':'Simulated controller')+' confirmed at '+timestamp(a.report)+'.';event(p.label+' · confirmed '+next+p.unit+'.');}
  render();
 },850);
}
function channelControls(){
 if(channel==='wind')return '<h3>'+picture('vent')+'Air path</h3><p class="equipment-note">Rain contact <b>'+(site.wet?'Wet':'Dry')+'</b> · Roof opening <b>'+site.vent+'%</b> · Indoor ventilator <b>'+status('vent')+'</b></p><div class="commands">'+btn('rooflink','Roof vent controls','','primary')+btn('device','Indoor ventilator','vent','secondary')+'</div>';
 if(channel==='heat')return '<h3>'+picture('air')+'Thermal equipment</h3><p class="equipment-note">Hot-water tank <b>'+roofReading('03')+'</b> · Air conditioner <b>'+status('air')+'</b></p><div class="commands">'+btn('device','Air conditioner','air','primary')+btn('syscycle','Solar hot water','03','secondary')+'</div>';
 const a=aux[channel],p=auxProfiles[channel],blocked=channel==='water'&&valveBlock(a.draft);
 const opts=p.choices.map(v=>'<option value="'+v+'" '+(v===a.draft?'selected':'')+'>'+v+p.unit+'</option>').join('');
 const feedback=channel==='power'?'<p class="equipment-note">Grid import <b>'+gridImportKW()+' kW</b> · '+(st.delayed?'Demand reading delayed':channelSamples[st.index].demand>a.value?'Above notification level':'Within notification level')+'</p>':'';
 return '<h3>'+picture(operationArt[channel].actuator)+p.label+'</h3>'+feedback+'<div class="confirmed"><span>'+(channel==='power'?'Saved level':'Controller report')+'</span><b>'+a.value+p.unit+'</b><time>'+timestamp(a.report)+'</time></div><label class="rowline">'+p.field+'<select id="system-setting" '+(a.pending!==null||!a.online?'disabled':'')+'>'+opts+'</select></label><div class="commands">'+btn('setaux',a.pending!==null?'Sending…':channel==='power'?'Save notification level':'Apply setting',channel,'primary',a.pending!==null||!a.online||a.draft===a.value||blocked)+'</div><p class="equipment-note" role="status">'+(!a.online?'Controller offline. Last confirmed value shown.':blocked?'Opening requires a current dry rain contact and water above the tank reserve.':a.note)+'</p>';
}
function systemPanel(){
 const c=channels[channel];const recent=fixture.slice(Math.max(0,st.index-2),st.index+1).map((s,j,arr)=>[s.minute,meter(channel,st.index-arr.length+j+1)]).reverse();
 return '<div class="system-kicker">Outdoor / Indoor</div><h2 class="section-title">'+c.label+' dashboard</h2>'+(channel==='light'?btn('lighting','Lighting plan','','secondary'):'')+itemDashboard(channelTheme[channel],c.label+' dashboard')+
 (st.delayed?'<p class="delay-note">Room sample delayed · last reading '+timestamp(latest().minute)+'</p>':'')+'<div class="system-controls">'+channelControls()+'</div><div class="sample-tools">'+btn('systemlog',sampleHistory?'Hide readings':'Recent readings','','secondary')+btn('systemnext','Next replay sample','','secondary',(!prefs.live&&st.index>=fixture.length-1))+'<details class="system-guide"><summary>About this system</summary><p class="system-copy">'+c.copy+'</p></details></div>'+(sampleHistory?'<div class="system-recent">'+recent.map(([t,v])=>'<div><time>'+timestamp(t)+'</time><span>'+v+' '+c.unit+'</span></div>').join('')+'</div>':'');
}

function protectGarden(){
 const a=aux.water;
 if((site.wet||reserveLow)&&a.value==='Open'&&a.pending===null&&a.online){
  a.draft='Closed';event('Garden protection requested closure of the non-potable valve.');setAux('water');
 }
}
function extraDemo(){
 return '<h3 class="sub">Environmental controllers</h3><p class="quiettext">Independent exhibition samples drive the six systems. The media-wall sound meter reports levels only.</p>'+btn('lowreserve',reserveLow?'Restore tank level':'Simulate tank below reserve','','secondary')+'<div class="operator-choices">'+Object.keys(auxProfiles).map(k=>btn('auxlink',(aux[k].online?'Disconnect ':'Reconnect ')+auxProfiles[k].label.toLowerCase(),k,'secondary')).join('')+'</div>';
}

function openDrawing(trigger){
 const source=document.querySelector('#space-image .catalog-cycle-stage, #space-image .system-figure img, #space-image .board-art, #space-image .scene-art, #space-image .house-art');
 if(!source)return;
 const isCycle=source.matches('svg.catalog-cycle-stage');
 const title=isCycle?source.getAttribute('aria-label'):source.alt;
 const overlay=document.createElement('div');
 overlay.className='drawing-modal';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',title);
 overlay.innerHTML='<div class="drawing-toolbar"><b></b><button class="secondary" data-zoom="minus" aria-label="Zoom out">−</button><button class="secondary" data-zoom="plus" aria-label="Zoom in">+</button><button class="primary" data-zoom="close">Close</button></div><div class="drawing-scroll"><div></div></div>';
 overlay.querySelector('b').textContent=title;
 const img=isCycle?source.cloneNode(true):new Image();
 if(!isCycle)img.alt=title;
 const area=overlay.querySelector('.drawing-scroll'),inner=area.firstElementChild;
 inner.append(img);
 let level=1;
 function size(){
  const width=isCycle?img.viewBox.baseVal.width:img.naturalWidth;
  const height=isCycle?img.viewBox.baseVal.height:img.naturalHeight;
  const naturalRatio=width/height||1.35;
  const fitted=Math.max(1,Math.min(area.clientWidth-22,(area.clientHeight-22)*naturalRatio));
  const max=isCycle?Math.max(2,width/fitted):Math.max(0.2,width/((devicePixelRatio||1)*fitted));
  level=Math.min(level,max);img.style.width=Math.round(fitted*level)+'px';
  inner.style.minWidth=(fitted*level+14)+'px';
  overlay.querySelector('[data-zoom=plus]').disabled=level>=max-.01;
  overlay.querySelector('[data-zoom=minus]').disabled=level<=Math.min(1,max)+.01;
 }
 function close(){overlay.remove();document.removeEventListener('keydown',keys,true);window.removeEventListener('resize',size);trigger.focus();}
 function keys(e){if(e.key==='Escape'){e.stopImmediatePropagation();close();}if(e.key==='Tab'){const list=[...overlay.querySelectorAll('button:not(:disabled)')];let i=list.indexOf(document.activeElement);e.preventDefault();list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus();}}
 overlay.addEventListener('click',e=>{const a=e.target.closest('[data-zoom]')?.dataset.zoom;if(a==='close'){close();return;}if(a==='plus')level*=1.5;if(a==='minus')level=Math.max(1,level/1.5);size();});
 document.body.append(overlay);localize(overlay);document.addEventListener('keydown',keys,true);window.addEventListener('resize',size);if(isCycle)size();else{img.onload=size;img.src=source.currentSrc||source.src;}overlay.querySelector('[data-zoom=close]').focus();
}
