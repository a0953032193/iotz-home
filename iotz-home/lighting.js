'use strict';
const zones=['Reading area','Work desk','Dining table','Entry','Kitchen','Bedroom','Bathroom'];
// Coordinates use the same 1000 × 750 plan for every scene. Only light centres move.
const lightDesign={
 work:[[233,238,68,3500],[470,158,100,4500],[390,400,36,3500],[140,550,30,3000],[740,514,65,4000],[790,195,24,3000],[582,200,35,3500]],
 family:[[205,281,46,3000],[443,175,20,3000],[403,450,95,2700],[145,544,38,3000],[788,498,78,3500],[800,215,36,2700],[591,212,48,3000]],
 party:[[248,322,86,3000],[434,205,35,2700],[410,413,76,3000],[163,525,78,3000],[690,503,60,3500],[768,204,18,2700],[576,205,57,3500]]
};
let lightScene='family',lightZone=2,lastLightPlan=null;
const lampSettings=readSaved('iotz-light-presets',{})||{};
function lightValues(scene=lightScene){return lightDesign[scene].map(([x,y,l,k],i)=>{
 const saved=lampSettings[scene+'-'+i]||{};return [x,y,Number.isFinite(saved.level)?Math.max(0,Math.min(100,saved.level)):l,[2700,3000,3500,4000,4500,5000].includes(saved.k)?saved.k:k];
});}
function lightMetrics(){const [x,y,level,k]=lightValues()[lightZone];return [
 reading('Planned output',level,'%',100,st.minute,'Scene light level, saved separately from the appliance dimmer.','Design preview'),
 reading('Planned colour',k,'K',6500,st.minute,'Colour temperature chosen for this zone.','Design preview'),
 {...contextReading('tableLux'),label:'Dining sensor'}];}
function lightingFigure(){
 const fades=['#ffe8ad','#fff2c7','#fff8d8','#f5f6e9','#ecf3ff','#e5f0ff'];
 const lights=lightValues().map(([x,y,l,k],i)=>{
 const c=fades[[2700,3000,3500,4000,4500,5000].indexOf(k)];
 return '<g class="plan-light" data-zone="'+i+'" transform="translate('+x+' '+y+')"><circle class="light-pool" fill="url(#pool-'+i+')" r="'+(48+l*.84)+'" opacity="'+(.08+l*.009)+'"/><defs><radialGradient id="pool-'+i+'"><stop stop-color="'+c+'"/><stop offset=".43" stop-color="'+c+'" stop-opacity=".68"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></radialGradient></defs><circle r="'+(i===lightZone?18:12)+'" class="light-pin"/><text y="4" text-anchor="middle">'+(i+1)+'</text><circle r="28" fill="transparent" style="cursor:pointer"/></g>';}).join('');
 return '<div class="lighting-stage"><svg viewBox="0 0 1000 750" role="img" aria-label="'+displayText('Light distribution across the home')+'"><image href="assets/boards/family-plan.webp" width="1000" height="750" preserveAspectRatio="none"/><rect width="1000" height="750" fill="#302b2a" opacity=".46"/>'+lights+'</svg></div>';
}
function animateLightPlan(replay=false){
 if(page!=='lighting')return;
 const to=lightValues(),from=lastLightPlan||lightValues(lightScene==='family'?'work':'family');
 if((replay||from.some((r,i)=>r[0]!==to[i][0]||r[1]!==to[i][1]))&&motionEnabled()){
  document.querySelectorAll('.plan-light').forEach((g,i)=>{
   const [x,y,l]=from[i],[tx,ty,n]=to[i];const opts={duration:1550,easing:'cubic-bezier(.35,0,.2,1)'};
   g.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+tx+'px,'+ty+'px)'}],opts);
   g.querySelector('.light-pool').animate([{opacity:.08+l*.009},{opacity:.08+n*.009}],opts);
  });
 }lastLightPlan=to;
}
function lightThumbnail(id){
 const dots=lightValues(id).map(([x,y,level])=>'<circle cx="'+x+'" cy="'+y+'" r="'+(20+level*.52)+'" fill="#ffe39f" opacity="'+(.22+level*.006)+'"/>').join('');
 return '<svg class="light-thumb" aria-hidden="true" viewBox="0 0 1000 750"><image width="1000" height="750" preserveAspectRatio="none" href="assets/boards/family-plan.webp"/><rect width="1000" height="750" fill="#302b2a" opacity=".52"/>'+dots+'</svg>';
}
function lighting(){
 const [x,y,l,k]=lightValues()[lightZone];
 return '<h2 class="section-title">Lighting scenes</h2><div class="scene-list light-scenes">'+Object.entries(scenes).map(([id,s])=>'<button class="scene-choice '+(lightScene===id?'selected':'')+'" data-light-scene="'+id+'" aria-pressed="'+(lightScene===id)+'">'+lightThumbnail(id)+'<span>'+s.name+'</span></button>').join('')+'</div>'+
 '<div class="light-tools"><button class="secondary" data-light-replay>Replay light movement</button></div><h3 class="sub">Lighting zones</h3><div class="zone-list">'+zones.map((z,i)=>'<button data-zone="'+i+'" class="pick" aria-pressed="'+(lightZone===i)+'"><small>'+(i+1)+'</small> <span>'+z+'</span></button>').join('')+'</div>'+
 '<label class="rowline"><span>Brightness</span><input id="light-level" type="range" min="0" max="100" step="1" value="'+l+'"><output>'+l+'%</output></label><label class="rowline"><span>Colour temperature</span><select id="light-k">'+[2700,3000,3500,4000,4500,5000].map(v=>'<option value="'+v+'" '+(k===v?'selected':'')+'>'+v+' K</option>').join('')+'</select></label>'+
 itemDashboard('amber','Lighting plan')+'<p class="quiettext">Design preview</p>';
}
document.addEventListener('click',e=>{
 if(page!=='lighting')return;
 const zone=e.target.closest('[data-zone]'),scene=e.target.closest('[data-light-scene]');
 if(zone){lightZone=Number(zone.dataset.zone);selectedDial='primary';render();}
 if(scene){lightScene=scene.dataset.lightScene;render();}
 if(e.target.closest('[data-light-replay]')){lastLightPlan=lightValues(lightScene==='party'?'family':lightScene==='family'?'work':'party');animateLightPlan(true);}
});
document.addEventListener('input',e=>{if(e.target.id==='light-level')e.target.nextElementSibling.value=e.target.value+'%';});
document.addEventListener('change',e=>{if(!['light-level','light-k'].includes(e.target.id))return;
 const key=lightScene+'-'+lightZone;lampSettings[key]={...lampSettings[key],[e.target.id==='light-k'?'k':'level']:Number(e.target.value)};saveLocal('iotz-light-presets',lampSettings);render();
});
