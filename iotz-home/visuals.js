const operationArt = {
 wind:{title:'Roof vent',caption:'Opening the roof cap provides a path for warm air to escape.',outer:'anemometer',inner:'system-wind',actuator:'vent'},
 light:{title:'Dining lights & dimmer',caption:'The dimmer controls the pendant above the dining table.',outer:'irradiance',inner:'luxmeter',actuator:'system-light'},
 heat:{title:'Room air conditioner',caption:'The wall unit supplies air. A separate sensor measures room temperature.',outer:'system-heat',inner:'system-heat',actuator:'air'},
 sound:{title:'Speakers & sound level meter',caption:'The volume setting controls speaker output. The meter samples room sound independently.',outer:'soundlevel',inner:'soundlevel',actuator:'system-sound'},
 water:{title:'Rainwater irrigation',caption:'The valve controls stored rainwater feeding the garden drip line.',outer:'tanklevel',inner:'flowmeter',actuator:'system-water'},
 power:{title:'Demand notification',caption:'The home hub sends an alert when demand exceeds the saved threshold.',outer:'solar',inner:'demand',actuator:'bell'}
};
const sensorPicture={temp:'system-heat',rh:'rh',pm:'pm',people:'people'};
const railPicture={overview:'nav-home',outdoor:'nav-outdoor',scenes:'nav-scenes',history:'nav-readings',activity:'nav-activity',operator:'nav-demo'};
const applianceDescription={
 air:'Wall-mounted unit with an adjustable air outlet.',
 dry:'Dehumidifier with a removable water tank.',
 purify:'Air purifier with a particle filter and air intake.',
 vent:'Ducted ventilator with separate supply and exhaust paths.'
};
function picture(name,cls='ui-picture'){
 return '<img class="'+cls+'" src="assets/visuals/'+name+'.webp" alt="" aria-hidden="true">';
}
function indoorMeterButtons(){return dashboardCards();}
function visualReport(k){
 if(k==='wind')return {on:site.vent>0,text:'Reported roof opening · '+site.vent+'%'};
 if(k==='heat'){const d=st.devices.air;return {on:d.on,unknown:!d.online,text:(!d.online?'Last report':'Air conditioner')+' · '+(d.on?d.config.mode:'Off')};}
 const a=aux[k];
 if(k==='power'){const unknown=st.delayed||!a.online;const over=channelSamples[st.index].demand>a.value;return {on:over,unknown,text:unknown?'Demand status unavailable':over?'Demand above saved threshold':'Demand within saved threshold'};}
 const prefix=a.online?'Confirmed':'Last report';
 if(k==='water')return {on:a.value==='Open',unknown:!a.online,text:prefix+' valve position · '+a.value};
 const name=k==='light'?'dimmer':'volume';
 return {on:a.value>0,unknown:!a.online,text:prefix+' '+name+' · '+a.value+'%'};
}
function controlAsset(k){
 const state=visualReport(k);
 if(state.unknown)return 'visuals/'+operationArt[k].actuator+'.webp';
 return 'visuals/control-'+k+(state.on?'':'-idle')+'.webp';
}
