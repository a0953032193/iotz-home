'use strict';

const channelTheme = {wind:'slate', light:'amber', heat:'clay', sound:'slate', water:'blue', power:'amber'};
let selectedDial = 'primary';
let forecastHour = 19;

function moduleMetric(id,label) {
  return {...moduleSample(id), label, note:systems[id][4], source:'Simulated module report'};
}
function controllerMetric(id,label) {
  const state=aux[id];
  const source=state.online?'Confirmed setting':'Last report · offline';
  return reading(label,state.value,'%',100,state.report,
    id==='light'?'Dining light output confirmed by the dimmer.':'Playback volume confirmed by the media-wall speaker controller.',source);
}
function soundMetric(inside) {
  const sample=channelSamples[st.index];
  return reading(inside?'Indoor sound':'Outdoor sound',inside?sample.inDb:sample.outDb,'dBA',100,latest().minute,
    'Equivalent continuous A-weighted sound level over one minute '+(inside?'in the living area.':'outside the facade.'),
    st.delayed?'Last acoustic sample · delayed':'Acoustic sensor replay');
}
function photovoltaicKW() { return moduleSample('01').value / 1000; }
function gridImportKW() { return Math.max(0,channelSamples[st.index].demand-photovoltaicKW()).toFixed(2); }
function channelReadings(id) {
  switch(id) {
    case 'wind': return [contextReading('wind'),contextReading('indoorWind'),moduleMetric('10','Roof vent opening')];
    case 'light': return [contextReading('sun'),contextReading('tableLux'),controllerMetric('light','Dimmer setting')];
    case 'heat': return [contextReading('air'),contextReading('roomTemp'),moduleMetric('03','Hot-water tank')];
    case 'sound': return [soundMetric(false),soundMetric(true),controllerMetric('sound','Speaker volume')];
    case 'water': return [moduleMetric('04','Rainwater tank'),contextReading('flow'),moduleMetric('05','Greywater buffer')];
    case 'power': return [
      reading('Solar generation',photovoltaicKW().toFixed(2),'kW',2,moduleSample('01').minute,'Output reported by the rooftop PV inverter.'),
      contextReading('demand'),
      reading('Grid import',gridImportKW(),'kW',2,latest().minute,'Estimated from household demand minus rooftop generation, down to zero. The exhibition model has no battery.',
        st.delayed?'Estimate · delayed demand':'Calculated estimate')];
  }
}
function roomMetric(id) {
  const info=meta[id], room=latest();
  return reading(info.name,num(id,room[id]),info.unit,ranges[id][1],room.minute,
    info.name+' reported by the independent living-area sensor.',st.delayed?'Last room sample · delayed':'Room sensor replay');
}
function sensorReadings(id) {
  const sample=roomMetric(id), rows=fixture.slice(0,st.index+1);
  function extreme(high) {
    const row=rows.reduce((best,r)=>(high?r[id]>=best[id]:r[id]<=best[id])?r:best);
    return {...sample,label:high?'Replay high':'Replay low',value:num(id,row[id]),minute:row.minute,
      note:(high?'Highest':'Lowest')+' '+meta[id].name.toLowerCase()+' in the available room samples. Time shown is the last occurrence.',source:'Replay statistic'};
  }
  return [sample,extreme(false),extreme(true)];
}
function deviceReadings(id) {
  const device=st.devices[id];
  function target(unit,limit) {
    return reading(id==='air'?'Cooling target':'Humidity target',device.config.target,unit,limit,device.lastReport,
      'Setpoint from the last appliance confirmation.',device.online?'Appliance report':'Last report · offline');
  }
  switch(id) {
    case 'air': return [roomMetric('temp'),canSet(id,'target',device.config)?target('°C',40):contextReading('air'),roomMetric('rh')];
    case 'dry': return [roomMetric('rh'),canSet(id,'target',device.config)?target('%',100):contextReading('humidity'),roomMetric('temp')];
    case 'purify': return [roomMetric('pm'),roomMetric('rh'),roomMetric('people')];
    case 'vent': return [contextReading('indoorWind'),moduleMetric('10','Roof vent opening'),roomMetric('people')];
  }
}
function sceneReadings(id) {
  if(id==='work')return [contextReading('tableLux'),soundMetric(true),roomMetric('temp')];
  if(id==='party')return [roomMetric('people'),soundMetric(true),contextReading('flow')];
  return [contextReading('tableLux'),roomMetric('temp'),roomMetric('people')];
}
function weatherReadings() {
  const data=window.weatherSnapshot.hourly;
  const forecast=(label,field,unit,max)=>reading(label,data[field][forecastHour],unit,max,forecastHour*60,
    'Venue forecast for Taichung on 04 Dec 2026, saved on 26 Nov 2026.','Saved forecast');
  return [forecast('Air temperature','temperature_2m','°C',50),forecast('Humidity','relative_humidity_2m','% RH',100),forecast('Rainfall','precipitation','mm',10)];
}
function activityReadings() {
  const events=st.events, windowStart=st.minute-10;
  const recent=events.filter(entry=>entry.minute>windowStart).length;
  const minutes=events.length?st.minute-events[events.length-1].minute:0;
  return [reading('Recorded events',events.length,'events',50,st.minute,'Entries retained in the exhibition activity log.','Activity log'),
    reading('Last 10 minutes',recent,'events',50,st.minute,'Logged events during the last ten minutes of replay time.','Activity log'),
    reading('Log time span',minutes,'min',Math.max(60,minutes),st.minute,'Time between the oldest retained event and the current replay time.','Activity log')];
}
function operatorReadings() {
  const connected=devices=>Object.values(devices).filter(device=>device.online).length;
  return [reading('Available samples',st.index+1,'samples',fixture.length,latest().minute,'Room samples released so far in this exhibition replay.','Replay state'),
    reading('Linked appliances',connected(st.devices),'devices',Object.keys(st.devices).length,st.minute,'Indoor appliances currently connected to the exhibition controller.','Controller state'),
    reading('Linked controls',connected(aux),'controls',Object.keys(aux).length,st.minute,'Connected lighting, speaker, irrigation and demand-notification controls.','Controller state')];
}
function currentInstruments() {
  switch(page) {
    case 'lighting': return lightMetrics();
    case 'system': return channelReadings(channel);
    case 'outdoor': return systemReadings(site.selected);
    case 'device': return deviceReadings(key);
    case 'overview': return sensorReadings(dashboardSensor);
    case 'history': return sensorReadings(sensor);
    case 'scenes': return sceneReadings(previewScene);
    case 'weather': return weatherReadings();
    case 'activity': return activityReadings();
    case 'operator': return operatorReadings();
  }
}
function instrumentGroup(metrics,selectedKey) {
  const index=Math.max(0,ringKeys.indexOf(selectedKey));
  return '<div class="ring-row" role="group" aria-label="Dashboard instruments">'+metrics.map((metric,i)=>dialButton(metric,ringKeys[i],i===index)).join('')+'</div>'+
    liveStrip()+'<div id="dial-detail" class="dial-detail" aria-live="polite">'+readingDetail(metrics[index])+'</div>';
}
function itemDashboard(theme,title) {
  return '<section class="site-console item-console theme-'+theme+'" aria-label="'+title+'">'+instrumentGroup(currentInstruments(),selectedDial)+'</section>';
}
