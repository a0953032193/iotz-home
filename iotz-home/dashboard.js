'use strict';

let dashboardSensor = 'rh';
let previousScene = 'work';
let sceneTake = 0;
let lastRoute = '';
let lastSample = -1;
const ranges = {temp:[0,40],rh:[0,100],pm:[0,60],people:[0,8]};
const svg = (content,box,cls) => '<svg aria-hidden="true" focusable="false" class="'+cls+'" viewBox="'+box+'">'+content+'</svg>';

function trendLine(id) {
  const values=fixture.slice(0,st.index+1).map(row=>row[id]);
  const min=Math.min(...values)-1, max=Math.max(...values)+1;
  const points=values.map((v,i)=>(3+i*124/(values.length-1)).toFixed(1)+','+(35-(v-min)/(max-min)*30).toFixed(1)).join(' ');
  return svg('<polyline pathLength="100" points="'+points+'"/>','0 0 130 40','trend-spark');
}

function dashboardCards() {
  return '<div class="indoor-strip"><div class="indoor-label">Indoor sensors</div><div class="home-meters">'+Object.entries(meta).map(([id,info])=>
    '<button class="meter-card" data-a="meter" data-k="'+id+'" aria-pressed="'+(dashboardSensor===id)+'">'+picture(sensorPicture[id])+'<span><small>'+info.name+'</small><b>'+num(id,latest()[id])+' <em>'+info.unit+'</em></b></span></button>'
  ).join('')+'</div></div>';
}

function dashboard() {
  const id=dashboardSensor, info=meta[id];
  return '<section class="dashboard" aria-label="Interactive room dashboard"><div class="dash-heading"><h2>Room dashboard</h2><span>'+timestamp(latest().minute)+' · '+(st.delayed?'delayed':'replay')+'</span></div>'+
    itemDashboard('clay',info.name+' dashboard')+
    '<div class="dash-trend"><span class="ring-label">'+info.name+'</span>'+trendLine(id)+'<button class="btn-link" data-a="history" data-k="'+id+'">See history ›</button></div>'+
    '<button class="dash-next" data-a="next" '+((!prefs.live&&st.index>=fixture.length-1)?'disabled':'')+'>'+((!prefs.live&&st.index>=fixture.length-1)?'Last sample':'Next sensor sample →')+'</button></section>';
}

function boardImage() {
  return activeScene==='family'?'boards/family-plan.webp':scenes[activeScene].image+'.webp';
}

function homeBoard() {
  if(railSettings.designViews?.[activeScene]==='purchased'&&placedFurniture(activeScene).length)return '<div class="home-plan board-home"><div class="board-stage">'+purchaseSvg(activeScene,false)+'<button class="enlarge-plan" data-a="scenes">Adjust furniture</button></div>'+dashboardCards()+'</div>';
  if(railSettings.layouts?.[activeScene])return '<div class="home-plan board-home"><div class="board-stage">'+railPlan(activeScene,false)+'<button class="enlarge-plan" data-a="scenes">Adjust furniture</button></div>'+dashboardCards()+'</div>';
  return '<div class="home-plan board-home"><div class="board-stage"><img class="board-art" src="assets/'+boardImage()+'" alt="'+scenes[activeScene].name+' floor plan, Adaptability of the space"><button class="enlarge-plan" data-a="inspect">Enlarge plan ↗</button></div>'+dashboardCards()+'</div>';
}

// The destination drawings and these furniture pieces are taken from Board 02.
// Positions are expressed in its 1412 by 1114 source-image coordinates.
const furnitureLayouts={
 work:[[488,410,45,235],[668,392,71,177],[1197,592,30,120]],
 family:[[225,624,45,235],[673,318,71,177],[580,645,115,162]],
 party:[[225,624,45,235],[673,318,71,177],[1175,616,38,129]]
};
function sceneAnimation() {
  const from=furnitureLayouts[previousScene],to=furnitureLayouts[previewScene];
  const sprites=['bookwall','desk','table'].map((name,i)=>{
    const [x,y,w,h]=to[i], [px,py,pw,ph]=from[i];
    const style='--dx:'+(px-x)+'px;--dy:'+(py-y)+'px;--sx:'+(pw/w)+';--sy:'+(ph/h)
      +';--shelf-lane:'+(652-y)+'px;--table-lane:'+(557-y)+'px;--fold-x:'+(106/w)+';--fold-y:'+(32/h);
    const travel=(x===px && y===py)?'stationary':name;
    return '<g transform="translate('+x+' '+y+')"><g class="furniture-travel '+travel+'" style="'+style+'"><image x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" href="assets/boards/'+name+'.webp"/></g></g>';
  }).join('');
  const movie=svg('<image width="1412" height="1114" href="assets/boards/transition-floor.webp"/>'+sprites,'0 0 1412 1114','scene-transition');
  return '<div class="scene-drawing" data-take="'+sceneTake+'"><img class="scene-art" src="assets/'+scenes[previewScene].image+'.webp" alt="'+scenes[previewScene].name+' proposed layout">'+movie+'<div class="scene-tools"><button data-a="replaylayout">Replay layout ↻</button><button data-a="inspect">Enlarge plan ↗</button></div></div>';
}
function setPreview(id) {
  if (!keyOf(id,scenes)) return;
  if (previewScene!==id) { selectedDial='primary';previousScene=previewScene;previewScene=id;sceneTake++; }
  render();
}

const siteMeters={
 '01':['Solar PV output',0,1000,'W','power'],
 '03':['Hot-water storage',43,80,'°C','heat'],
 '04':['Rainwater level',58,100,'%','water'],
 '05':['Greywater buffer',42,100,'%','water'],
 '08':['Substrate moisture',32,100,'% VWC','moisture'],
 '10':['Roof vent opening',20,100,'%','wind'],
 '16':['Louvre angle',35,90,'°','angle'],
 '21':['Condensate stored',6.4,10,'L','water'],
 '30':['Root-zone moisture',29,100,'% VWC','moisture']
};
function siteInstrument(id) {
  const {label,value,limit,unit}=moduleSample(id);
  const kind=siteMeters[id][4];
  const t=value/limit;
  let shape='';
  if(kind==='angle'||kind==='wind'){
    const degrees=kind==='angle'?-value:-(value*0.45);
    shape='<path class="meter-base" d="M10 43 H78"/><g class="pivot" style="--turn:'+degrees+'deg"><path d="M17 38 L70 38"/></g>';
  } else if(kind==='water'||kind==='moisture'){
    const level=35*t;
    shape='<path class="meter-base" d="M16 9 V46 H67 V9"/><rect class="meter-fill '+kind+'" x="19" y="'+(44-level)+'" width="45" height="'+level+'"/>';
  } else if(kind==='heat'){
    shape='<path class="meter-base" d="M31 40 V9 A5 5 0 0 1 41 9 V40"/><path class="temp-column" d="M36 41 V'+(40-36*t)+'"/><circle cx="36" cy="42" r="7" fill="#a84936"/>';
  } else {
    shape='<path class="meter-base" d="M10 40 H74"/><path class="sample-sweep" d="M12 39 H73"/>';
  }
  return '<div class="site-meter" data-instrument="'+id+'">'+svg(shape,'0 0 84 52','site-symbol')+'<span><small>'+label+'</small><b>'+value+' '+unit+'</b></span></div>';
}

const deviceDiagrams={
 air:'<path d="M25 22 Q36 26 25 32 T25 44 M44 22 Q55 26 44 32 T44 44 M63 22 Q74 26 63 32 T63 44"/>',
 dry:'<path d="M17 14 H48 Q55 14 55 21 V36"/><path d="M49 35 Q55 49 62 35"/>',
 purify:'<path d="M9 18 H35 M9 27 H35 M9 36 H35 M49 18 H76 M49 27 H76 M49 36 H76"/><path class="fixed-duct" d="M40 12 V42 M44 12 V42"/>',
 vent:'<path d="M6 15 H29 Q38 15 48 31 T80 38 M6 38 H28 Q38 38 48 22 T80 15"/>'
};
function applianceImage() {
  const d=st.devices[key],running=d.online&&d.on&&!d.full, statusText=!d.online?'Offline · last report':d.full?'Stopped · tank full':d.on?'On':'Off';
  const name={air:'Supply air',dry:'Moisture collection',purify:'Filter airflow',vent:'Supply & extract air'}[key];
  return '<div class="portrait"><span class="eyebrow">Appliance illustration</span><div class="portrait-art">'+picture('unit-'+key,'unit-art')+'</div><div class="appliance-flow '+(running?'is-running':'')+'" data-flow="'+key+'">'+svg('<g>'+deviceDiagrams[key]+'</g>','0 0 86 52','flow-symbol')+'<div><b>'+name+'</b><small>'+statusText+(d.pending?' · awaiting reply':'')+'</small></div></div><p>'+applianceDescription[key]+'</p></div>';
}

const contextNotes={
 wind:'Residence below the roof vent. See Project module for the roof assembly.',
 light:'Dining lights serve the table in the shared living area.',
 heat:'Room temperature is sampled indoors. The solar collector is shown in Project module.',
 sound:'The media wall faces the sofa along the left side of the living area.',
 water:'The kitchen and bathroom are visible in plan. The garden valve belongs to the outdoor branch.',
 power:'Household demand covers the residence. See Project module for the roof array.'
};

function updateScreenMotion() {
  const route=[page,page==='system'?[channel,systemArt].join('-'):page==='device'?key:page==='outdoor'?site.selected:page==='history'?sensor:page==='scenes'?previewScene:''].join('/');
  const changed=route!==lastRoute;
  const allows=!document.documentElement.classList.contains('motion-paused');
  if(allows && changed) {
    [$('detail'),$('space-image')].forEach(el=>{if(el.animate)el.animate([{opacity:.72,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});});
  }
  if(allows&&st.index!==lastSample&&lastSample>=0) {
    document.querySelectorAll('.meter-card b,.reading-card strong,.figure-value strong').forEach(el=>{if(el.animate)el.animate([{color:'#ad3a27',transform:'translateY(2px)'},{color:'inherit',transform:'none'}],{duration:450});});
  }
  if(!allows) document.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel());
  lastRoute=route;lastSample=st.index;
}

// Explanatory paths describe the module design independently of the current sensor sample.
const moduleMechanisms={
  '01':'Daylight to inverter',
  '03':'Collector to storage',
  '04':'Rain capture to tank',
  '05':'Treatment stages',
  '08':'Substrate to drain',
  '10':'Air path through raised cap',
  '16':'Sunlight across the louvres',
  '21':'Condensate to storage',
  '30':'Irrigation to planter',
  media:'Speaker output'
};
function mechanismDrawing(id,image){
 const moduleItem = catalogItems.find(p => p.id === 'CYC-'+id);
 if (moduleItem) {
   return '<div class="mechanism-plate" data-mechanism="'+id+'"><div class="mechanism-art">'+
     '<svg class="catalog-cycle-stage" role="img" aria-label="'+moduleItem.en+'" viewBox="0 0 1040 1075" data-cycle-id="'+moduleItem.id+'">'+
     '<image href="assets/cycle-'+id+'.webp" width="1040" height="1075"/><g transform="translate(-110 -75) scale(1.254)">'+
     registeredCycleOverlay(moduleItem.id)+'</g></svg></div><small>Mechanism preview · '+moduleMechanisms[id]+'</small></div>';
 }

 const label=moduleMechanisms[id];
 const overlay=moduleOverlay(id);
 return '<div class="mechanism-plate" data-mechanism="'+id+'"><div class="mechanism-art">'+image+overlay+'</div><small>Mechanism preview · '+label+'</small></div>';
}
