'use strict';
// Device capabilities are a small demonstration subset of the linked Panasonic Taiwan controls.
const profiles = {
 air:{name:'Air conditioner', sensor:'temp', guide:'air-conditioner', fields:{mode:['Cool','Fan'],target:['24','25','26','27','28'],fan:['Auto','Low','High']}},
 dry:{name:'Dehumidifier', sensor:'rh', guide:'dehumidifier', fields:{mode:['Humidity setting','Continuous'],target:['40','45','50','55','60','65','70']}},
 purify:{name:'Air purifier', sensor:'pm', guide:'air-purifier', fields:{fan:['Auto','Low','Medium','High']}},
 vent:{name:'Heat recovery ventilator', sensor:null, guide:'heat-exchanger-series', fields:{mode:['Heat exchange','Normal ventilation'],fan:['Low','High']}}
};
const meta={
 temp:{name:'Temperature',unit:'°C',device:'air',pos:[39.4,30.1]},
 rh:{name:'Humidity',unit:'%',device:'dry',pos:[62.9,28.4]},
 pm:{name:'PM2.5',unit:'µg/m³',device:'purify',pos:[37.9,56.9]},
 people:{name:'Occupancy',unit:'people',device:null,pos:[62.5,62.9]}
};
// Exhibition fixtures are generated independently of equipment commands.
const fixture=[
 [1110,26.3,65,11,2],[1120,26.2,66,12,2],[1130,26.1,67,12,2],[1140,26,68,12,2],
 [1150,26.1,68,13,2],[1160,26,69,13,2],[1170,25.9,67,12,2]
].map(([minute,temp,rh,pm,people])=>({minute,temp,rh,pm,people}));
const timestamp=n=>String((Math.floor(n/60)%24)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
function makeDevice(on,config){return {on,config,online:true,full:false,pending:null,reply:'ack',message:'',lastReport:1140,token:0};}
function initial(){return {minute:1140,index:3,delayed:false,deferred:-1,events:[],devices:{
 air:makeDevice(false,{mode:'Cool',target:'26',fan:'Auto'}),dry:makeDevice(true,{mode:'Humidity setting',target:'60'}),
 purify:makeDevice(false,{fan:'Auto'}),vent:makeDevice(true,{mode:'Heat exchange',fan:'Low'})}};}
let st=initial();
const latest=()=>fixture[st.index];
function event(text){st.events.unshift({minute:st.minute,text});st.events=st.events.slice(0,50);}
function canSet(k,f,cfg){return f!=='target'||(k==='air'?cfg.mode==='Cool':cfg.mode==='Humidity setting');}
function summary(k){const d=st.devices[k],c=d.config;
 if(!d.online)return 'Connection unavailable';
 if(d.full)return 'Empty the water tank';
 if(k==='air')return [c.mode,c.mode==='Cool'?c.target+'°C':'',c.fan+' fan'].filter(Boolean).join(' · ');
 if(k==='dry')return c.mode==='Humidity setting'?'Humidity target '+c.target+'%':'Continuous mode';
 if(k==='purify')return c.fan+' fan';
 return c.mode+' · '+c.fan+' fan';
}
function status(k){const d=st.devices[k];return !d.online?'Offline':d.full?'Tank full':d.pending?'Sending…':d.on?'On':'Off';}
function request(k,change){
 const d=st.devices[k];if(!d.online||d.full||d.pending)return false;
 const config=change.config;
 if(config&&(!d.on||Object.entries(profiles[k].fields).some(([key,choices])=>!choices.includes(config[key]))))return false;
 if(typeof change.on!=='boolean'&&!config)return false;
 if(typeof change.on==='boolean'&&change.on===d.on&&!config)return false;
 const token=++d.token;d.pending={...change};d.message='Request sent. Waiting for the simulated appliance.';event(profiles[k].name+' · command sent.');render();
 setTimeout(()=>{if(st.devices[k]!==d||d.token!==token||!d.pending)return;
   const ack=d.reply==='ack';d.pending=null;
   if(!ack){d.reply='ack';d.message='No response. Last reported settings retained. Try again.';event(profiles[k].name+' · no acknowledgement.');}
   else {if(typeof change.on==='boolean')d.on=change.on;if(config)d.config={...config};d.lastReport=st.minute;
     d.message='Simulated appliance confirmed at '+timestamp(st.minute)+'.';event(profiles[k].name+' · confirmed '+(d.on?'on':'off')+', '+summary(k)+'.');}
   render();
 },1100);return true;
}
function fault(k,type){const d=st.devices[k];++d.token;d.pending=null;d.reply='ack';
 if(type==='offline'){d.online=false;d.message='Connection lost. Last reported settings retained.';}
 if(type==='online'){d.online=true;d.lastReport=st.minute;d.message='Simulated appliance reconnected.';}
 if(type==='full'&&k==='dry'){d.online=true;d.full=true;d.on=false;d.lastReport=st.minute;d.message='Tank full. The dehumidifier stopped.';}
 if(type==='serviced'&&k==='dry'){d.online=true;d.full=false;d.on=false;d.lastReport=st.minute;d.message='Tank emptied and refitted in the simulation. Ready to start.';}
 event(profiles[k].name+' · '+d.message);render();
}
function nextSample(){if(prefs.live)ensureReplaySample();if(st.index>=fixture.length-1)return;
 st.index++;st.minute=Math.max(st.minute,latest().minute);st.delayed=false;event('Room sensor replay · sample '+timestamp(latest().minute)+' received.');render();}
function humidAdvice(){const d=st.devices.dry,n=latest();
 if(d.full)return {title:'Water tank full',text:'The unit has stopped. Empty and refit its tank before starting it again.',action:'View dehumidifier'};
 if(!d.online)return {title:'Dehumidifier offline',text:'Check the appliance connection. Its last reported power state may have changed.',action:'View last report'};
 if(d.pending)return {title:'Waiting for device',text:'The last confirmed setting stays visible until the simulated appliance responds.',action:'View request'};
 if(st.delayed)return {title:'Room reading delayed',text:'Last room sample at '+timestamp(n.minute)+'. A newer sample is needed to assess humidity.',action:'View readings',read:true};
 if(cMode(d)==='Continuous')return {title:'Continuous dehumidification selected',text:'This mode runs without a humidity target.',action:'Review mode'};
 if(n.rh<=+d.config.target)return {title:'Humidity within target',text:'The room sensor reports '+n.rh+'% RH. Device target '+d.config.target+'%.',action:'View readings',read:true};
 if(d.on)return {title:'Dehumidifier already on',text:'The room is '+n.rh+'% RH and the device target is '+d.config.target+'%. Check the trend as new samples arrive.',action:'View humidity trend',read:true};
 return {title:'Humidity above target',text:'The living area is '+n.rh+'% RH. The dehumidifier is off with a '+d.config.target+'% target.',action:'Start dehumidifier',start:true};
}
function cMode(d){return d.config.mode;}
const $=id=>document.getElementById(id);
const keyOf=(k,o)=>Object.prototype.hasOwnProperty.call(o,k);
const btn=(a,label,k='',cls='secondary',disabled=false)=>'<button class="'+cls+'" data-a="'+a+'" data-k="'+k+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const fact=(label,value,note)=>'<div class="metric"><small>'+label+'</small><strong>'+value+'</strong><span>'+note+'</span></div>';
const num=(k,v)=>k==='temp'?v.toFixed(1):v;
