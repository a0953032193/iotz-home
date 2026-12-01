/* Offline exhibition analysis. Models and rules only read the app's confirmed state. */
(() => {
  'use strict';
  const finite = Number.isFinite;
  const pair = (zh, en) => [zh, en];
  const roomFeatures = [
    ['wind','speed','室內風速','Indoor air speed','m/s',.035],
    ['light','lux','餐桌照度','Dining-table illuminance','lx',18],
    ['heat','temp','室溫','Room temperature','°C',.25],
    ['sound','inDb','室內聲級','Indoor sound level','dBA',1.5],
    ['water','flow','室內用水流量','Indoor water flow','L/min',.6],
    ['power','demand','住宅用電功率','Home demand','kW',.06]
  ];
  const weatherFeatures = [
    ['outdoor','temperature_2m','室外氣溫','Outdoor temperature','°C',.6],
    ['outdoor','relative_humidity_2m','室外濕度','Outdoor humidity','% RH',3],
    ['outdoor','wind_speed_10m','室外風速','Outdoor wind speed','m/s',.12],
    ['outdoor','shortwave_radiation','日射量','Solar irradiance','W/m²',65]
  ];
  const domains = {
    outdoor:{name:pair('室外模式比對','Outdoor pattern matching'),features:weatherFeatures,train:14,cal:3,test:2},
    indoor:{name:pair('室內六項模式比對','Six-channel indoor pattern matching'),features:roomFeatures,train:3,cal:2,test:1}
  };
  const frozen = new Map();
  function quantile(values, p) {
    const ordered = values.slice().sort((a,b)=>a-b), x=(ordered.length-1)*p, i=Math.floor(x);
    return ordered[i]+(ordered[Math.ceil(x)]-ordered[i])*(x-i);
  }
  function compare(values, fit) {
    const neighbors=fit.points.map(point=>{
      const byFeature=values.map((v,i)=>Math.abs(v-point[i])/fit.scales[i]);
      const distance=Math.sqrt(byFeature.reduce((sum,z)=>sum+z*z,0)/values.length);
      return {distance,byFeature};
    }).sort((a,b)=>a.distance-b.distance).slice(0,fit.k);
    const score=neighbors.reduce((sum,n)=>sum+n.distance,0)/neighbors.length;
    const contributions=values.map((_,i)=>neighbors.reduce((sum,n)=>sum+n.byFeature[i],0)/neighbors.length);
    return {score,dominant:contributions.indexOf(Math.max(...contributions))};
  }
  function referenceRows(domain) {
    if(domain==='outdoor'){
      return Array.from({length:19},(_,i)=>({
        minute:i*60,values:weatherFeatures.map(f=>siteSeed[f[1]]?.[i])
      }));
    }
    // The live loop repeats seven fixtures. Each original historical sample can appear only once in the reference.
    return roomLoop.slice(0,6).map((r,i)=>({
      minute:r.minute,values:roomFeatures.map(f=>f[1]==='temp'?r.temp:systemLoop[i]?.[f[1]])
    }));
  }
  function evaluate(domain, stamp, values, fresh) {
    const spec=domains[domain], rows=referenceRows(domain).filter(r=>finite(r.minute) && r.minute<stamp);
    const m={name:spec.name,domain,method:'knn',status:'insufficient',trainedSamples:0,calibrationSamples:0,
      validationSamples:0,featureCount:spec.features.length,trainFrom:null,trainTo:null,validationTo:null,
      validationMeanScore:null,validationExceedances:null,score:null,threshold:null,minute:finite(stamp)?stamp:null};
    const required=spec.train+spec.cal+spec.test;
    const valid=rows.length===required && rows.every(row=>row.values.every(finite));
    if(!valid || !values.every(finite)) {if(!fresh)m.status='stale';return m;}
    let fit=frozen.get(domain);
    if(!fit){
      const train=rows.slice(0,spec.train),cal=rows.slice(spec.train,spec.train+spec.cal),holdout=rows.slice(spec.train+spec.cal);
      const points=train.map(r=>r.values.slice());
      const scales=spec.features.map((f,i)=>{
        const col=points.map(row=>row[i]);
        return Math.max((quantile(col,.75)-quantile(col,.25))/1.349, f[5]);
      });
      fit={points,scales,k:Math.min(3,points.length-1)};
      // Keep calibration and chronological evaluation separate. These scores do not measure predictive accuracy.
      const calibrationScores=cal.map(r=>compare(r.values,fit).score);
      fit.threshold=Math.max(1.5,1.25*Math.max(...calibrationScores));
      const testScores=holdout.map(r=>compare(r.values,fit).score);
      fit.validationMeanScore=testScores.reduce((a,b)=>a+b,0)/testScores.length;
      fit.validationExceedances=testScores.filter(v=>v>fit.threshold).length;
      frozen.set(domain,fit);
    }
    Object.assign(m,{trainedSamples:spec.train,calibrationSamples:spec.cal,validationSamples:spec.test,
      trainFrom:rows[0].minute,trainTo:rows[spec.train-1].minute,validationTo:rows.at(-1).minute,
      validationMeanScore:fit.validationMeanScore,validationExceedances:fit.validationExceedances,threshold:fit.threshold,
      status:fresh?'ready':'stale'});
    if(fresh)Object.assign(m,compare(values,fit));
    return m;
  }
  const label={air:pair('冷氣','Air conditioner'),dry:pair('除濕機','Dehumidifier'),purify:pair('空氣清淨機','Air purifier'),vent:pair('全熱交換器','Ventilator'),
      light:pair('餐桌燈','Dining lights'),sound:pair('影音牆音量控制','Speaker controller'),water:pair('澆灌閥','Irrigation valve'),power:pair('用電提醒設定','Demand notification')};
  const decimal=(v,digits=1)=>Number(v.toFixed(digits)).toString();
  function analyzeHome() {
    const now=st.minute, room=latest()||{}, signals=channelSamples[st.index]||{}, note=[];
    const fresh=(time,limit=20)=>finite(time)&&time<=now&&now-time<=limit;
    const freshRoom=!st.delayed&&fresh(room.minute), freshWeather=!st.delayed&&fresh(site.sample);
    const add=(id,level,channel,minute,title,evidence,advice,extra={})=>note.push({id,level,channel,minute,title,evidence,advice,source:'rule',...extra});
    const when=t=>finite(t)?timestamp(t):'—';
    const weatherValues=[site.air,site.rh,site.wind,site.sun];
    const roomValues=roomFeatures.map(f=>f[1]==='temp'?room.temp:signals[f[1]]);
    const model=evaluate('outdoor',site.sample,weatherValues,freshWeather);
    model.indoor=evaluate('indoor',room.minute,roomValues,freshRoom);
    if(!freshRoom){
      add('room.reading.delayed','watch','overview',room.minute,
        pair('室內讀數待更新','Room readings await an update'),
        pair('最近一次收到室內取樣為 '+when(room.minute)+'。','The last room sample arrived at '+when(room.minute)+'.'),
        pair('查看感測紀錄，取得新一筆取樣後再判讀室內環境。','Check the sensor history and request a new sample before reviewing indoor readings.'));
    }
    for(const [key,d] of Object.entries(st.devices)){
      if(!d.online){
        const n=label[key];if(!n)continue;
        const entry=st.events.find(e=>e.text?.startsWith(profiles[key].name+' · Connection lost.'));
        add('device.offline.'+key,'watch','device',entry?.minute??d.lastReport,
          pair(n[0]+'回報離線',n[1]+' is offline'),
          pair('控制面板顯示離線，最近一次確認回報為 '+when(d.lastReport)+'。','The controller shows offline. Its last confirmed report was at '+when(d.lastReport)+'.'),
          pair('打開設備頁，確認是否已重新連線。','Open the device page and check whether it has reconnected.'),{deviceId:key});
      }
    }
    for(const [key,d] of Object.entries(aux)){
      if(!d.online&&label[key]){
        const n=label[key],prefix=auxProfiles[key].label+' · Controller disconnected.';
        const entry=st.events.find(e=>e.text===prefix);
        add('controller.offline.'+key,'watch',key,entry?.minute??d.report,
          pair(n[0]+'回報離線',n[1]+' is offline'),
          pair('最近一次確認設定為 '+when(d.report)+'，目前控制器顯示離線。','The last confirmed setting was reported at '+when(d.report)+'. The controller is offline.'),
          pair('在對應的控制頁檢查連線狀態。','Check the connection on the corresponding control page.'));
      }
    }
    const dry=st.devices.dry,air=st.devices.air,vent=st.devices.vent;
    if(dry.online&&dry.full){
      add('device.dry.full','alert','device',dry.lastReport,pair('除濕機水箱已滿','Dehumidifier tank is full'),
        pair('設備於 '+when(dry.lastReport)+' 回報滿水，除濕已停止。','At '+when(dry.lastReport)+' the appliance reported a full tank and stopped.'),
        pair('查看除濕機狀態，清空水箱並裝回後再確認。','Check the dehumidifier, empty and refit its tank, then review its status.'),{deviceId:'dry'});
    } else if(freshRoom&&dry.online&&!dry.pending&&dry.config.mode==='Humidity setting'&&finite(room.rh)&&finite(Number(dry.config.target))&&room.rh>Number(dry.config.target)){
      const target=Number(dry.config.target);
      add('room.humidity.above-target',dry.on?'advice':'watch','device',room.minute,pair('室內濕度高於除濕設定','Humidity exceeds the dehumidifier target'),
        pair('室內 '+room.rh+'% RH，設定 '+target+'% RH。除濕機'+(dry.on?'運轉中。':'已關閉。'),
          'Room '+room.rh+'% RH, target '+target+'% RH. The dehumidifier is '+(dry.on?'on.':'off.')),
        pair(dry.on?'查看接下來的濕度趨勢。':'查看除濕機模式與設定。',dry.on?'Review the next humidity samples.':'Review dehumidifier mode and settings.'),{deviceId:'dry',sensor:'rh'});
    }
    if(site.wet&&fresh(site.contactTime)&&finite(site.vent)&&site.vent>0){
      const recent=fresh(site.positionTime);
      add('roof.rain-open',recent?'alert':'watch','outdoor',Math.max(site.contactTime,site.positionTime),
        pair(recent?'雨水接點已濕，屋頂通風口開啟中':'雨水接點已濕，請確認屋頂開度',recent?'Wet rain contact with an open roof vent':'Wet rain contact. Verify the roof opening'),
        pair('雨水接點於 '+when(site.contactTime)+' 回報潮濕；屋頂最近回報開度 '+site.vent+'%（'+when(site.positionTime)+'）。',
          'Wet rain contact at '+when(site.contactTime)+'. Last vent position '+site.vent+'% at '+when(site.positionTime)+'.'),
        pair('前往室外頁核對通風口位置與操作選項。','Open the outdoor controls to review the vent position and available controls.'),{siteId:'10'});
    }
    if(reserveLow){
      const reading=moduleSample('04');
      add('water.reserve.low','watch','water',reading.minute,pair('雨水槽低於保留水位','Rainwater below the reserve'),
        pair('蓄水槽回報水位 '+reading.value+'%，保留水位狀態顯示偏低。','The tank reports '+reading.value+'% storage with the low-reserve flag active.'),
        pair('查看雨水槽與庭園澆灌閥的回報。','Review tank storage and the reported irrigation valve state.'),{siteId:'04'});
    }
    if(freshRoom){
      if(room.people>0&&site.vent===0&&fresh(site.positionTime)&&vent.online&&!vent.on&&!vent.pending&&finite(signals.speed)){
        add('wind.paths.closed','advice','wind',room.minute,pair('有人時兩處通風設備均未開啟','Occupied room with both ventilation controls off'),
          pair('人數 '+room.people+'，室內風速 '+decimal(signals.speed,2)+' m/s；屋頂開度 0%，全熱交換器已關閉。',
            room.people+' occupants, indoor speed '+decimal(signals.speed,2)+' m/s; the roof vent reads 0% and the ventilator is off.'),
          pair('查看雨水接點與換氣機模式，再選擇通風方式。','Review the rain contact and ventilator mode before choosing a ventilation setting.'));
      }
      if(room.people>0&&aux.light.online&&aux.light.pending===null&&aux.light.value===0&&finite(signals.lux)){
        add('light.occupied-off','advice','light',room.minute,pair('有人時，餐桌燈設定為關閉','Dining lights set to off while occupied'),
          pair('室內 '+room.people+' 人，餐桌照度 '+signals.lux+' lx，餐桌燈回報 0%。',room.people+' occupants, '+signals.lux+' lx at the dining table, with a confirmed 0% dimmer setting.'),
          pair('依目前活動查看餐桌照明設定。','Review the dining-light setting for the current activity.'));
      }
      if(air.online&&air.on&&!air.pending&&air.config.mode==='Cool'&&finite(room.temp)&&room.temp>Number(air.config.target)){
        add('heat.above-cooling-target','advice','heat',room.minute,pair('室溫高於冷房設定','Room temperature above the cooling setpoint'),
          pair('室溫 '+decimal(room.temp)+' °C，冷房設定 '+air.config.target+' °C，冷氣回報運轉中。',
            'Room '+decimal(room.temp)+' °C, cooling setpoint '+air.config.target+' °C; the air conditioner is on.'),
          pair('查看溫度趨勢與目前運轉模式。','Review the temperature trend and operating mode.'),{sensor:'temp'});
      }
      if(finite(signals.inDb)&&finite(signals.outDb)&&signals.inDb-signals.outDb>=3){
        add('sound.indoor-over-outdoor','watch','sound',room.minute,pair('室內聲級高於室外','Indoor sound exceeds outdoor sound'),
          pair('一分鐘聲級為室內 '+signals.inDb+' dBA、室外 '+signals.outDb+' dBA；相差 '+decimal(signals.inDb-signals.outDb)+' dB，達到本示範的 3 dB 比對門檻。',
            'One-minute levels: '+signals.inDb+' dBA indoors and '+signals.outDb+' dBA outdoors. The difference meets the demo comparison setting of 3 dB.'),
          pair('查看內外聲級的下一筆回報及影音牆設定。','Review the next indoor and outdoor samples and the media-wall setting.'));
      }
      if(room.people===0&&finite(signals.flow)&&signals.flow>0){
        add('water.flow-unoccupied','watch','water',room.minute,pair('無人計數時仍有用水','Water flow with zero reported occupancy'),
          pair('室內人數為 0，用水流量 '+decimal(signals.flow)+' L/min。','Occupancy reads zero while indoor flow is '+decimal(signals.flow)+' L/min.'),
          pair('確認是否有已排程或正在運轉的用水設備。','Check for a scheduled or running water-using appliance.'));
      }
      if(aux.power.online&&aux.power.pending===null&&finite(aux.power.value)&&finite(signals.demand)&&signals.demand>aux.power.value){
        add('power.demand.high','watch','power',room.minute,pair('用電功率超過已設提醒值','Home demand exceeds the saved notification level'),
          pair('住宅用電 '+signals.demand.toFixed(2)+' kW，提醒設定 '+aux.power.value.toFixed(2)+' kW。','Household demand '+signals.demand.toFixed(2)+' kW; notification level '+aux.power.value.toFixed(2)+' kW.'),
          pair('檢視用電儀表與目前啟用的設備。','Review the power dashboard and active appliances.'));
      }
    }
    for(const [m,values] of [[model,weatherValues],[model.indoor,roomValues]]){
      if(m.status!=='ready'||m.score<=m.threshold)continue;
      const f=domains[m.domain].features[m.dominant],val=decimal(values[m.dominant],2);
      add(m.domain+'.pattern.divergence','watch',f[0],m.minute,
        pair(m.name[0]+'偏離示範基準',m.name[1]+' diverges from the demo reference'),
        pair(f[2]+' '+val+' '+f[4]+' 的標準化差異最大。整體距離 '+m.score.toFixed(2)+'，比對門檻 '+m.threshold.toFixed(2)+'。',
          f[3]+' at '+val+' '+f[4]+' contributes the largest normalized difference. Pattern distance '+m.score.toFixed(2)+'; threshold '+m.threshold.toFixed(2)+'.'),
        pair('對照該時段讀數，查看下一筆取樣是否持續偏離。','Compare the readings and check whether the next sample shows the same departure.'),{source:'model'});
    }
    const order={alert:0,watch:1,advice:2};
    note.sort((a,b)=>order[a.level]-order[b.level]||b.minute-a.minute||a.id.localeCompare(b.id));
    const freshness={room:freshRoom,weather:freshWeather,roofContact:fresh(site.contactTime),roofPosition:fresh(site.positionTime)};
    return {minute:now,insights:note,model,freshness};
  }
  window.analyzeHome=analyzeHome;
})();
