'use strict';

// The nine module readouts share the source used by the illustration and the control pages.
function moduleSample(id) {
  const [label, initial, limit, unit] = siteMeters[id];
  let value=initial, minute=1140;
  if(site.moduleReadings && id in site.moduleReadings){value=site.moduleReadings[id];minute=site.sample;}
  if(id==='04'){value=reserveLow?8:initial;minute=reserveTime;}
  if(id==='10'){value=site.vent;minute=site.positionTime;}
  return {label,value,unit,limit,minute};
}

const ringKeys = ['primary', 'related', 'context'];
const ringModules = {
  '01': ['amber', 'Inverter output', 'sun', 'demand'],
  '03': ['clay', 'Tank temperature', 'air', 'sun'],
  '04': ['blue', 'Stored rainwater', 'rain', 'free'],
  '05': ['teal', 'Buffer level', 'free', 'flow'],
  '08': ['sage', 'Substrate moisture', 'humidity', 'rain'],
  '10': ['slate', 'Vent opening', 'wind', 'indoorWind'],
  '16': ['amber', 'Louvre angle', 'sun', 'tableLux'],
  '21': ['blue', 'Recovered volume', 'roomRh', 'roomTemp'],
  '30': ['sage', 'Root-zone moisture', 'rain', 'sun']
};
function reading(label,value,unit,limit,minute,note,source='Simulated report'){
  return {label,value,unit,limit,minute,note,source};
}
function contextReading(metric,primary) {
  const room=latest();
  const roomSource=st.delayed?'Last room sample · delayed':'Room sensor replay';
  switch(metric) {
    case 'sun': return reading('Roof irradiance',site.sun,'W/m²',1000,site.sample,'Solar radiation at the roof.');
    case 'air': return reading('Outdoor air',site.air,'°C',50,site.sample,'Air temperature at the site.');
    case 'rain': return reading('Rain · last hour',site.rain,'mm',10,site.sample,'Rainfall over the preceding hour.');
    case 'free': return reading('Available space',100-primary.value,'%',100,primary.minute,'Available tank space is 100% minus the reported level.','Calculated');
    case 'flow': return reading('Indoor water use',meter('water',st.index),'L/min',10,room.minute,'The indoor supply meter measures household water use separately from greywater entering the tank.',roomSource);
    case 'demand': return reading('Home demand',meter('power',st.index),'kW',2,room.minute,'Electricity drawn by the home during this sample.',roomSource);
    case 'humidity': return reading('Outdoor humidity',site.rh,'% RH',100,site.sample,'Relative humidity in the outdoor air.');
    case 'wind': return reading('Roof wind',site.wind.toFixed(1),'m/s',10,site.sample,'Wind speed at the roof.');
    case 'indoorWind': return reading('Indoor air speed',meter('wind',st.index),'m/s',1,room.minute,'Air movement measured inside the living area.',roomSource);
    case 'tableLux': return reading('Table illuminance',meter('light',st.index),'lx',1000,room.minute,'Illuminance at the dining table from the independent room sample.',roomSource);
    case 'roomRh': return reading('Room humidity',room.rh,'% RH',100,room.minute,'Relative humidity measured in the living area.',roomSource);
    case 'roomTemp': return reading('Room temperature',num('temp',room.temp),'°C',40,room.minute,'Air temperature measured in the living area.',roomSource);
  }
}
function systemReadings(id) {
  const [theme,label,second,third]=ringModules[id];
  const sample=moduleSample(id);
  const primary={...sample,label,note:systems[id][4],source:'Simulated report'};
  return [primary,contextReading(second,primary),contextReading(third,primary)];
}
function dialButton(metric,key,selected) {
  const amount=Math.min(100,Math.max(0,Number(metric.value)/metric.limit*100));
  const base='<circle class="dial-ticks" cx="50" cy="50" r="47" pathLength="120" stroke-dasharray=".27 1.73"/><circle class="dial-track" cx="50" cy="50" r="40.5"/>';
  const arc='<circle class="dial-arc" cx="50" cy="50" r="40.5" pathLength="100" transform="rotate(-90 50 50)" stroke-dasharray="'+amount+' 100" opacity="'+(amount===0?0:1)+'"/>';
  return '<button type="button" class="gauge-button" data-a="instrumentview" data-k="'+key+'" aria-pressed="'+selected+'" aria-controls="dial-detail">'+
    '<span class="ring-wheel"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+base+arc+'</svg><strong class="ring-number"><span>'+metric.value+'</span></strong><span class="ring-unit">'+metric.unit+'</span></span>'+
    '<span class="ring-label">'+metric.label+'</span></button>';
}
function readingDetail(metric) {
  return '<div class="dial-detail-head"><b>'+metric.label+'</b><span>'+timestamp(metric.minute)+' · '+metric.source+'</span></div>'+
    '<p class="console-note">'+metric.note+'</p><span class="dial-scale">Display scale · 0–'+metric.limit+' '+metric.unit+'</span>';
}
function equipmentNote(id) {
  if(id==='10')return '<div class="ring-status"><span>Roof rain contact</span><b>'+(site.wet?'Wet':'Dry')+'</b></div>';
  if(id==='21'){const d=st.devices.air;return '<div class="ring-status"><span>Air conditioner</span><b>'+(!d.online?'Offline':d.on?'On':'Off')+'</b></div>';}
  return '';
}
function consoleDashboard(id) {
  return '<section class="site-console theme-'+ringModules[id][0]+'" data-console="'+id+'" aria-labelledby="console-title">'+
    '<div class="console-header"><h3 id="console-title">'+systems[id][0]+'</h3><button class="console-back" data-a="systemlist" aria-label="Return to building systems">Systems ↑</button></div>'+
    instrumentGroup(systemReadings(id),site.detailView)+equipmentNote(id)+'</section>';
}
function selectRing(key) {
  const index=ringKeys.indexOf(key);
  if(index<0)return;
  if(page==='outdoor')site.detailView=key;
  else selectedDial=key;
  for(const button of document.querySelectorAll('.gauge-button')){
    const selected=button.dataset.k===key;
    button.setAttribute('aria-pressed',String(selected));
    if(selected)button.focus({preventScroll:true});
  }
  document.getElementById('dial-detail').innerHTML=readingDetail(currentInstruments()[index]);refreshTrace();localize();
}

function navigateInstrument(action,key) {
  if(action==='cycle'){
    if(!keyOf(key,systems))return;
    site.selected=key;site.detailView='primary';render();
    const panel=$('panel'),consoleEl=document.querySelector('.site-console');
    const viewportBottom=Math.min(innerHeight,panel.getBoundingClientRect().bottom);
    if(consoleEl.getBoundingClientRect().top+140>viewportBottom)consoleEl.scrollIntoView({block:'start',behavior:'instant'});
    const showConsole=consoleEl.getBoundingClientRect().top<=panel.getBoundingClientRect().top+12;
    document.querySelector(showConsole?'.ring-row [aria-pressed=true]':'.cycle-tile.chosen')?.focus({preventScroll:true});
  }else if(action==='instrumentview'){
    selectRing(key);
  }else{
    const active=document.querySelector('.cycle-tile.chosen');
    document.querySelector('.cycle-grid')?.scrollIntoView({block:'nearest',behavior:'instant'});
    active?.focus({preventScroll:true});
  }
}
