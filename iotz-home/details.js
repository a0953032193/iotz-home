function formFor(k,d){
 const labels={mode:'Operating mode',target:k==='dry'?'Target humidity':'Target temperature',fan:'Fan speed'};
 const enabled=d.online&&!d.full&&!d.pending&&d.on;
 const controls=Object.entries(profiles[k].fields).map(([f,choices])=>{
  if(!canSet(k,f,draft))return '';
  const suffix=f==='target'?(k==='dry'?'% RH':'°C'):'';
  return '<label class="rowline">'+labels[f]+'<select data-field="'+f+'" '+(enabled?'':'disabled')+'>'+choices.map(v=>'<option value="'+v+'" '+(v===draft[f]?'selected':'')+'>'+v+(suffix?' '+suffix:'')+'</option>').join('')+'</select></label>';
 }).join('');
 const changed=Object.keys(profiles[k].fields).some(f=>d.config[f]!==draft[f]);
 return controls+'<div class="commands">'+btn('apply','Apply settings',k,'primary',!enabled||!changed)+btn('power',d.on?'Turn off':'Turn on',k,'secondary',!d.online||d.full||!!d.pending)+'</div>';
}
function device(){
 const d=st.devices[key],p=profiles[key],k=p.sensor;
 if(!draft)draft={...d.config};
 return btn('overview','‹ Room controls','','btn-link')+'<div class="dv-top">'+picture(key)+'<div><div class="eyebrow">LIVING &amp; DINING</div><h2 class="section-title">'+p.name+'</h2></div></div>'+
 itemDashboard(({air:'clay',dry:'blue',purify:'sage',vent:'slate'})[key],p.name+' dashboard')+'<div class="read-strip"><div><small>DEVICE REPORT</small><span>'+(!d.online?'Last known · '+(d.on?'On':'Off'):d.full?'Stopped · tank full':d.on?'Powered on':'Powered off')+'</span></div><div><small>CONNECTION</small><span>'+(!d.online?'Offline':'Simulated · online')+'</span></div></div>'+
 (d.full?'<div class="explain issue"><b>Empty and refit the water tank</b>The unit stopped. Remote controls are locked until the appliance reports that it is ready.</div>':'')+
 (!d.online?'<div class="explain issue"><b>Appliance offline</b>Settings below show the last report. Check its connection before sending a command.</div>':'')+
 formFor(key,d)+'<p class="device-message" role="status">'+(d.message||(!d.on?'Turn the appliance on to change its settings.':'Changes take effect after the simulated appliance confirms.'))+'</p>'+
 (k?btn('history','Room sensor history ›',k,'btn-link'):'<p class="quiettext">Ventilation mode and fan speed are independently controlled. Occupancy alone does not measure air freshness.</p>');
}

function history(){
 const a=meta[sensor],rows=fixture.slice(0,st.index+1),n=latest();return '<div class="eyebrow">LIVING &amp; DINING · ROOM SENSOR</div><h2 class="section-title">'+a.name+' history</h2>'+itemDashboard('slate',a.name+' history')+'<p class="quiettext">'+(st.delayed?'Reading delayed. Last available sample':'Latest scripted sample')+' · '+timestamp(n.minute)+'</p><canvas id="plot" class="chart" aria-label="Scripted trend for '+a.name+'"></canvas><div class="chart-label"><span>'+timestamp(rows[0].minute)+'</span><span>'+timestamp(n.minute)+'</span></div>'+
 rows.slice(-4).reverse().map(r=>'<div class="event"><time>'+timestamp(r.minute)+'</time><span>'+num(sensor,r[sensor])+' '+a.unit+'</span></div>').join('')+
 '<div class="commands">'+(a.device?btn('device','Open '+profiles[a.device].name.toLowerCase(),a.device):btn('overview','Room overview'))+'</div>';
}
function chart(){const el=$('plot');if(!el)return;const rows=fixture.slice(0,st.index+1),rect=el.getBoundingClientRect(),scale=window.devicePixelRatio||1;
 el.width=Math.max(1,rect.width*scale);el.height=Math.max(1,rect.height*scale);const ctx=el.getContext('2d');ctx.scale(scale,scale);const vals=rows.map(r=>r[sensor]),lo=Math.min(...vals)-1,hi=Math.max(...vals)+1;
 const pts=vals.map((v,i)=>[12+i*(rect.width-24)/(rows.length-1),rect.height-10-(v-lo)*(rect.height-20)/(hi-lo)]);
 ctx.lineWidth=2;ctx.strokeStyle='#aa3534';ctx.fillStyle='#aa3534';ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();pts.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();});}

function operator(){const d=st.devices[operatorDevice];return '<h2 class="section-title">Exhibition controls</h2>'+itemDashboard('sage','Exhibition diagnostics')+'<h3 class="sub">Independent room samples</h3><p class="quiettext">These are scripted inputs. The next reading is independent of commands sent to an appliance.</p><div class="operator-choices">'+btn('next','Next scripted sample','','secondary',(!prefs.live&&st.index>=fixture.length-1))+btn('delay','Delay room sensor','','secondary',st.delayed)+'</div><h3 class="sub">Simulate an appliance report</h3><label class="rowline">Device<select id="operator-device">'+Object.entries(profiles).map(([k,p])=>'<option '+(k===operatorDevice?'selected':'')+' value="'+k+'">'+p.name+'</option>').join('')+'</select></label><div class="operator-choices">'+
 btn('connection',d.online?'Disconnect device':'Restore connection',operatorDevice)+btn('timeout','Drop next reply',operatorDevice,'secondary',!d.online||d.full||!!d.pending)+
 (operatorDevice==='dry'?btn('tank',d.full?'Tank emptied on site':'Tank full',operatorDevice):'')+'</div><p class="quiettext">'+status(operatorDevice)+' · '+(d.reply==='timeout'?'Next request will time out.':'Simulated device reports enabled.')+'</p><h3 class="sub">Design references</h3><p class="hint">'+Object.entries(profiles).map(([k,p])=>'<a href="https://pstw.panasonic.com.tw/HomeIoT/'+p.guide+'/" target="_blank" rel="noopener">'+p.name+'</a>').join(' · ')+'</p><div class="commands">'+btn('overview','Return to home','','primary')+btn('reset','Restart review')+'</div>';}
