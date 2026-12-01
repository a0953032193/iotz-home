'use strict';
const systems = {
 '01':['Solar PV','Energy','Inverter output','0 W','Output reported by the rooftop PV inverter.'],
 '03':['Solar hot water','Energy','Storage temperature','43 °C','A temperature probe reads the solar hot-water storage tank.'],
 '04':['Rainwater collection','Water','Storage level','58%','A tank-level probe reports stored rainwater separately from current rainfall.'],
 '05':['Greywater treatment','Water','Buffer tank level','42%','This is the treatment tank level. Water-quality testing would require a separate sensor.'],
 '08':['Green roof','Planting','Substrate moisture','32% VWC','A roof probe samples volumetric water content in the planted substrate.'],
 '10':['Stack ventilation','Air','Roof vent position','','The roof opening belongs to the building. Indoor heat recovery ventilation has a separate controller.'],
 '16':['Adjustable PV shade','Solar control','Louvre angle','35°','The position sensor reports the angle of the tilting photovoltaic shade.'],
 '21':['AC condensate recovery','Water','Collection tank','6.4 L','The tank retains collected condensate while the indoor air conditioner is off.'],
 '30':['Planted shade','Planting','Root-zone moisture','29% VWC','The probe samples the planter substrate. Transpiration is not measured directly.']
};
const systemOrder=['01','03','04','05','08','10','16','21','30'];
const siteSeed=window.weatherSnapshot.hourly;
function initialSite(){return {selected:'10',detailView:'primary',air:siteSeed.temperature_2m[19],rh:siteSeed.relative_humidity_2m[19],wind:siteSeed.wind_speed_10m[19],rain:siteSeed.precipitation[19],sun:siteSeed.shortwave_radiation[19],wet:false,contactTime:1140,vent:20,pending:null,sample:1140,positionTime:1140};}
let site=initialSite();
function roofReading(id){const m=moduleSample(id);if(id==='10')return m.value+'% open';return m.value+(m.unit.startsWith('%')||m.unit==='°'?'':' ')+m.unit;}
function siteFigure(){
 const id=site.selected,s=systems[id];
 return '<div class="site-figure"><div class="figure-title"><button class="inspect" data-a="inspect">Enlarge drawing ↗</button><span class="eyebrow">'+s[1]+'</span><h2>'+s[0]+'</h2></div><div class="site-graphic">'+mechanismDrawing(id,'<img src="assets/cycle-'+id+'.webp" alt="'+s[0]+' diagram from the competition board">')+siteInstrument(id)+'</div><div class="figure-value"><span class="eyebrow">'+s[2]+'</span><strong>'+roofReading(id)+'</strong><small>Simulated sensor · '+timestamp(moduleSample(id).minute)+'</small></div></div>';
}
function outsideView(){
 const id=site.selected,s=systems[id],cols=[['Air temp.',site.air+'°C'],['Humidity',site.rh+'% RH'],['Wind',site.wind.toFixed(1)+' m/s'],['Rain · last hour',site.rain+' mm'],['Irradiance',site.sun+' W/m²'],['Rain contact · '+timestamp(site.contactTime),site.wet?'Wet':'Dry']];
 const condition='<div class="site-fields">'+cols.map(([name,val])=>'<div><small>'+name+'</small><b>'+val+'</b></div>').join('')+'</div>';
 const cycleButtons=systemOrder.map(k=>'<button class="cycle-tile '+(k===id?'chosen':'')+'" data-a="cycle" data-k="'+k+'" aria-pressed="'+(k===id)+'">'+systems[k][0]+'</button>').join('');
 let commands='';
 if(id==='10'){
  const action=site.wet?'Rain at the roof':site.vent===0?'Roof vent closed':'Roof vent partly open';
  const note=site.wet?'Check the roof opening and review mechanical ventilation indoors.':'Adjust the roof opening manually or inspect the indoor ventilation mode.';
  commands='<div class="roof-advice"><b>'+action+'</b><p>'+note+'</p><div class="commands">'+btn('roofmove',site.pending!==null?'Sending…':site.vent?'Close roof vent':'Open to 20%','','primary',site.pending!==null||(!site.vent&&site.wet))+btn('device','Indoor ventilation','vent','secondary')+'</div>'+btn('history','Recheck indoor readings ›','rh','btn-link')+'</div>';
 }
 return '<div class="header-row"><h2 class="section-title">Outdoor sensors</h2><small class="scene-note">'+timestamp(site.sample)+' · replay</small></div>'+condition+'<div class="sub">Building systems</div><div class="cycle-grid">'+cycleButtons+'</div>'+consoleDashboard(id)+commands;
}
function setRain(){
 site.wet=!site.wet;site.contactTime=st.minute;
 event('Roof contact sensor reported '+(site.wet?'wet':'dry')+' in the outdoor replay.');render();
}
function moveRoof(){
 if(site.pending!==null||(!site.vent&&site.wet))return;
 const ref=site,target=site.vent?0:20;
 site.pending=target;event('Resident requested a roof vent position of '+target+'%.');render();
 setTimeout(()=>{
  if(ref!==site||ref.pending!==target)return;
  site.pending=null;
  if(site.wet&&target>0){event('Roof controller declined opening after a wet contact report.');render();return;}
  site.vent=target;site.positionTime=st.minute;event('Simulated roof actuator reported '+target+'% open.');render();
 },850);
}
