'use strict';
/* ===== v15.1 · 30 × 30 cm floor grid: every rail module moves freely; only columns and the bathroom are fixed ===== */
const VG={x0:192,y0:215,p:29.4,cols:34,rows:23};
const VG_OBS=[
 {k:'col',r:[672,135,727,221]},{k:'col',r:[1166,821,1262,921]},{k:'col',r:[301,848,379,1021]},
 {k:'col',r:[110,121,190,303]},{k:'col',r:[1203,127,1290,290]},{k:'col',r:[113,752,190,921]},
 {k:'bath',r:[725,180,905,500]}
];
const vgOrigPose=railPose;
let vgLast=null;
function vgStore(scene){railSettings.grid??={};return railSettings.grid[scene]??={};}
function vgCells(w,h){return [Math.max(1,Math.ceil(w/VG.p-.2)),Math.max(1,Math.ceil(h/VG.p-.2))];}
function vgRect(c,r,cw,ch){return [VG.x0+c*VG.p,VG.y0+r*VG.p,VG.x0+(c+cw)*VG.p,VG.y0+(r+ch)*VG.p];}
function vgHit(a,b){return a[0]<b[2]-1&&a[2]>b[0]+1&&a[1]<b[3]-1&&a[3]>b[1]+1;}
function vgFree(c,r,cw,ch,others=[]){
 if(c<0||r<0||c+cw>VG.cols||r+ch>VG.rows)return false;
 const R=vgRect(c,r,cw,ch);return !VG_OBS.some(o=>vgHit(R,o.r))&&!others.some(o=>vgHit(R,o));
}
function vgNearest(x,y,cw,ch,others=[]){
 let best=null,bd=Infinity;
 for(let r=0;r+ch<=VG.rows;r++)for(let c=0;c+cw<=VG.cols;c++){
  const cx=VG.x0+(c+cw/2)*VG.p,cy=VG.y0+(r+ch/2)*VG.p,d=(cx-x)**2+(cy-y)**2;
  if(d<bd&&vgFree(c,r,cw,ch,others)){bd=d;best={c,r,cw,ch};}
 }
 return best||{c:0,r:0,cw,ch};
}
function vgRailSize(id,scene){const p=vgOrigPose(id,scene,railDefault(id,scene));return [p.w,p.h];}
function vgRowOf(uid,scene){return (typeof placedFurniture==='function'?placedFurniture(scene):[]).find(r=>r.uid===uid);}
function vgSize(key,scene){
 if(key.startsWith('u:')){const row=vgRowOf(key.slice(2),scene);if(!row)return [60,60];const m=purchaseMeasures(row);return [m.width,m.height];}
 return vgRailSize(key,scene);
}
function vgPlace(key,scene){
 const [w,h]=vgSize(key,scene),[cw,ch]=vgCells(w,h),saved=vgStore(scene)[key];
 if(Array.isArray(saved)&&vgFree(saved[0],saved[1],cw,ch))return {c:saved[0],r:saved[1],cw,ch,w,h};
 let p;
 if(key.startsWith('u:')){const row=vgRowOf(key.slice(2),scene);p=row?vgOrigPose(row.track,scene,row.t):{x:700,y:600};}
 else p=vgOrigPose(key,scene,railValue(key,scene));
 return {...vgNearest(p.x,p.y,cw,ch),w,h};
}
function vgKeysIn(scene){return railIds.concat((typeof placedFurniture==='function'?placedFurniture(scene):[]).map(r=>'u:'+r.uid));}
function vgOthers(scene,except){
 return vgKeysIn(scene).filter(k=>k!==except).map(k=>{const q=vgPlace(k,scene);return vgRect(q.c,q.r,q.cw,q.ch);});
}
function vgCenter(q){return {x:VG.x0+(q.c+q.cw/2)*VG.p,y:VG.y0+(q.r+q.ch/2)*VG.p};}
function vgCurrent(key,scene){
 const g=railGrip;
 if(g&&g.cell&&g.key===key&&g.scene===scene){const [w,h]=vgSize(key,scene);return {...g.cell,w,h};}
 return vgPlace(key,scene);
}
railPose=function(id,scene,t){const q=vgCurrent(id,scene),c=vgCenter(q);return {x:c.x,y:c.y,w:q.w,h:q.h};};
purchaseBox=function(row,scene){const q=vgCurrent('u:'+row.uid,scene),c=vgCenter(q),m=purchaseMeasures(row);return {x:c.x,y:c.y,w:m.width,h:m.height};};
railProject=function(id,scene,x,y,prior){
 const g=railGrip,key=g?.row?'u:'+g.row.uid:id,[w,h]=vgSize(key,scene),[cw,ch]=vgCells(w,h);
 const cell=vgNearest(x,y,cw,ch,vgOthers(scene,key));
 if(g){g.key=key;g.cell=cell;}
 vgLast={key,scene,cell};vgGhost(cell);
 return 2+cell.c+cell.r*VG.cols;
};
railCommit=function(id,scene){
 if(!vgLast||vgLast.key!==id||vgLast.scene!==scene)return false;
 vgStore(scene)[id]=[vgLast.cell.c,vgLast.cell.r];
 railSettings.updated??={};railSettings.updated[scene]??={};railSettings.updated[scene][id]=st.minute;vgLast=null;
 return railSave();
};
finishPurchasedDrag=function(commit){
 const g=railGrip;railGrip=null;
 if(commit&&g.cell&&!railBlocked(g.row.track)){vgStore(g.scene)['u:'+g.row.uid]=[g.cell.c,g.cell.r];railSave();}
 if(g.svg?.hasPointerCapture(g.pointer))g.svg.releasePointerCapture(g.pointer);render();
};
function vgGhost(cell){
 document.querySelectorAll('.vg-ghost').forEach(el=>{
  if(!cell){el.setAttribute('opacity','0');return;}
  const R=vgRect(cell.c,cell.r,cell.cw,cell.ch);el.setAttribute('x',R[0]);el.setAttribute('y',R[1]);el.setAttribute('width',R[2]-R[0]);el.setAttribute('height',R[3]-R[1]);el.setAttribute('opacity','1');
 });
}
function vgLayer(){
 const W=VG.cols*VG.p,H=VG.rows*VG.p;let d='';
 for(let c=0;c<=VG.cols;c++)d+='M'+(VG.x0+c*VG.p).toFixed(1)+' '+VG.y0+'v'+H.toFixed(1);
 for(let r=0;r<=VG.rows;r++)d+='M'+VG.x0+' '+(VG.y0+r*VG.p).toFixed(1)+'h'+W.toFixed(1);
 const obs=VG_OBS.map(o=>{const [a,b,c,e]=o.r;return '<g class="vg-obs vg-'+o.k+'"><rect x="'+a+'" y="'+b+'" width="'+(c-a)+'" height="'+(e-b)+'" fill="url(#vg-hatch)"/><rect class="vg-obs-edge" x="'+a+'" y="'+b+'" width="'+(c-a)+'" height="'+(e-b)+'"/>'+(o.k==='bath'?'<text x="'+(a+c)/2+'" y="'+(b+e)/2+'" text-anchor="middle">'+railWords('衛浴 · 固定','Bath · fixed')+'</text>':'')+'</g>';}).join('');
 return '<defs><pattern id="vg-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="rgba(160,50,40,.10)"/><path d="M0 0v10" stroke="rgba(160,50,40,.55)" stroke-width="2.4"/></pattern></defs>'+
  '<g class="vg-grid" aria-hidden="true"><rect class="vg-area" x="'+VG.x0+'" y="'+VG.y0+'" width="'+W.toFixed(1)+'" height="'+H.toFixed(1)+'"/><path class="vg-lines" d="'+d+'"/>'+obs+'<rect class="vg-ghost" opacity="0" rx="4"/></g>';
}
function vgDecorate(svgHtml){
 return svgHtml.replace(/<polyline[^>]*class="rail-track"[^>]*\/>/g,'').replace(/<polyline[^>]*data-(?:rail-track|purchase-rail)[^>]*\/>/g,'').replace('height="1114"/>','height="1114"/>'+vgLayer());
}
const vgRailPlan=railPlan;
railPlan=function(scene,editable){const s=vgRailPlan(scene,editable);return editable?vgDecorate(s):s;};
const vgPurchaseSvg=purchaseSvg;
purchaseSvg=function(scene,editable){const s=vgPurchaseSvg(scene,editable);return editable?vgDecorate(s):s;};
function vgSelectedKey(){if(purchasedMode){const it=purchaseSelection().item;return it?'u:'+it.uid:null;}return railSelected;}
function vgReadout(key){
 if(!key)return '';const q=vgCurrent(key,previewScene);
 return railWords('X '+q.c*30+' cm · Y '+q.r*30+' cm · 占 '+q.cw+'×'+q.ch+' 格','X '+q.c*30+' cm · Y '+q.r*30+' cm · '+q.cw+'×'+q.ch+' cells');
}
function vgPad(){
 const key=vgSelectedKey(),blocked=purchasedMode?(key&&railBlocked(purchaseSelection().item.track)):railBlocked(railSelected);
 const b=(dx,dy,g,l)=>'<button class="vg-n" data-vg-nudge="'+dx+','+dy+'" aria-label="'+l+'" '+(blocked||!key?'disabled':'')+'>'+g+'</button>';
 return '<div class="vg-pad"><div class="vg-keys">'+b(0,-1,'↑',railWords('上移 30 cm','Up 30 cm'))+b(-1,0,'←',railWords('左移 30 cm','Left 30 cm'))+b(1,0,'→',railWords('右移 30 cm','Right 30 cm'))+b(0,1,'↓',railWords('下移 30 cm','Down 30 cm'))+'</div><div class="vg-info"><b data-vg-readout>'+vgReadout(key)+'</b><small>'+railWords('每按一次移動一格 30 cm；柱子與衛浴區不可放置。','Each tap moves one 30 cm cell; columns and the bathroom are fixed.')+'</small><button class="vg-reset" data-vg-reset>'+railWords('依 AI 建議重新排列 · 對齊網格','Re-arrange by AI suggestion · grid-snapped')+'</button></div></div>';
}
const vgRailPanel=railPanel;
railPanel=function(){
 let s=vgRailPanel();
 s=s.replace(/<label class="rail-range">[\s\S]*?<\/label>/,vgPad()).replace(/軌道位置|Track position/,railWords('網格位置','Grid position'));
 s=s.replace(/<label>[^<]*(?:家具所在軌道|Assigned track)[^<]*<select data-purchase-track>[\s\S]*?<\/select><\/label>/,'').replace(/放置軌道|Placement track/,railWords('初始區域','Start area'));
 return s.replace(/標記軌道受阻/g,'標記受阻').replace(/解除受阻標記/g,'解除受阻');
};
const vgManual=manualRailFigure;
manualRailFigure=function(){
 return vgManual().replace(/拖曳家具，沿實線調整位置。|Drag the furniture along its track\./,railWords('30 × 30 cm 軌道網格遍布整個使用空間 · 自由拖曳，放開即對齊','30 × 30 cm rail grid across the floor · drag freely, snaps on release'))
  .replace(/<output data-(?:rail-position|purchase-percent)>[\s\S]*?<\/output>/,m=>m.replace(/>[\s\S]*?</,'>'+vgReadout(vgSelectedKey())+'<'));
};
const vgRailUpdate=railUpdate;
railUpdate=function(svg){vgRailUpdate(svg);vgSyncText();};
const vgPDU=purchaseDragUpdate;
purchaseDragUpdate=function(g){vgPDU(g);vgSyncText();};
function vgSyncText(){
 const t=vgReadout(vgSelectedKey());
 document.querySelectorAll('[data-rail-position],[data-purchase-percent],[data-vg-readout]').forEach(e=>e.textContent=t);
}
document.addEventListener('pointerup',()=>setTimeout(()=>vgGhost(null),0),true);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-vg-nudge],[data-vg-reset]');if(!b||b.disabled)return;
 const scene=previewScene;
 if(b.hasAttribute('data-vg-reset')){railSettings.grid&&delete railSettings.grid[scene];railSave();render();notice(railWords('已依 AI 建議重新排列，全部對齊 30 cm 網格','Re-arranged by AI suggestion, snapped to the 30 cm grid'));return;}
 const key=vgSelectedKey();if(!key)return;
 const [dx,dy]=b.dataset.vgNudge.split(',').map(Number),q=vgPlace(key,scene),others=vgOthers(scene,key);
 let c=q.c+dx,r=q.r+dy;
 if(!vgFree(c,r,q.cw,q.ch,others)){notice(railWords('此方向有柱子、衛浴或其他家具','Blocked by a column, the bathroom or another piece'));vfxShake(b);return;}
 vgStore(scene)[key]=[c,r];railSave();render();
});
function vfxShake(el){el?.animate?.([{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:260});}
// AI layout advice now talks about grid positions instead of track percentages.
furnitureAdjustmentAdvice=function(){return [];};
'use strict';
/* ===== v15.1 · Live illustration motion in the language of the 室外與屋頂 overlays:
   a faint medium "bed" line + travelling bright traces + particles, colour-coded per medium.
   Speed / glow / amplitude follow the live control values. ===== */
const VFX_C={air:'#34859c',warm:'#c26738',cool:'#317f9b',light:'#d68c24',water:'#277f9b',energy:'#cf7b24',sound:'#b8463a',leaf:'#618044'};
let vfxLast={},vfxLightOverride=null;
function vfxClamp(v,a,b){return Math.max(a,Math.min(b,v));}
function vfxRun(d,medium,spd,delay=0,cls=''){
 return '<g class="vfx-run '+cls+'" style="--c:'+VFX_C[medium]+';--spd:'+spd.toFixed(2)+'s;--d:'+delay.toFixed(2)+'s"><path class="bed" d="'+d+'" pathLength="100"/><path class="glow" d="'+d+'" pathLength="100"/><path class="trace" d="'+d+'" pathLength="100"/></g>';
}
function vfxDots(d,medium,spd,n=3,r=.7,cls='pt'){
 let s='';for(let i=0;i<n;i++){const b=(-spd*i/n).toFixed(2);
  s+='<circle class="'+cls+'" r="'+r+'" fill="'+VFX_C[medium]+'"><animateMotion dur="'+spd.toFixed(2)+'s" begin="'+b+'s" repeatCount="indefinite" path="'+d+'" rotate="auto"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.78;1" dur="'+spd.toFixed(2)+'s" begin="'+b+'s" repeatCount="indefinite"/></circle>';}
 return '<g class="vfx-pts">'+s+'</g>';
}
function vfxBurst(x,y,medium,r=9){return '<circle class="vfx-burst" cx="'+x+'" cy="'+y+'" r="'+r+'" style="--c:'+VFX_C[medium]+'"/>';}
function vfxState(k){
 const s=visualReport(k),d=st.devices;
 if(k==='wind'){const vent=site.vent,v=d.vent,fan=v.on?(v.config.fan==='High'?1:.55):0;return {on:vent>0||v.on,vent,fan,wind:+site.wind||0,sig:[vent,fan,v.on].join()};}
 if(k==='heat'){const a=d.air,f={Auto:.7,Low:.45,High:1}[a.config.fan]||.6;return {on:a.on&&a.online,mode:a.config.mode,fan:f,sig:[a.on,a.config.mode,a.config.fan,a.config.target].join()};}
 if(k==='light'){const o=vfxLightOverride,l=o?o.l:aux.light.value,kk=o?o.k:3000;return {on:l>0&&!s.unknown,l,k:kk,sig:[l,kk].join()};}
 if(k==='sound')return {on:aux.sound.value>0&&!s.unknown,v:aux.sound.value,sig:String(aux.sound.value)};
 if(k==='water')return {on:aux.water.value==='Open'&&!s.unknown,sig:aux.water.value};
 if(k==='power'){const dem=+channelSamples[st.index].demand||0;return {on:dem>0&&!s.unknown,over:s.on,dem,sig:[s.on,aux.power.value].join()};}
 return {on:false,sig:''};
}
function vfxCct(k){return k<=2700?'#ffb54d':k<=3000?'#ffc56a':k<=3500?'#ffd98f':k<=4000?'#fff0c4':k<=4500?'#f2f5ff':'#e3ecff';}
function vfxArt(k,s){
 if(k==='wind'){
  const spd=vfxClamp(4.4-s.vent/100*2.6-s.wind*.25,1.1,4.4),out=['M18 46 C14 36 16 26 11 9','M30 44 C27 34 30 22 26 6','M50 41 C49 32 52 22 50 4','M68 43 C71 33 69 22 74 6','M80 46 C84 36 82 26 87 9'];
  let g=s.vent>0?out.map((d,i)=>vfxRun(d,'warm',spd,i*spd/5)).join('')+out.map(d=>vfxDots(d,'warm',spd*1.15,2,.55)).join('')+'<rect class="vfx-heatgap" x="18" y="40" width="64" height="8" rx="3"/>':'';
  if(s.fan){const fs=vfxClamp(3.2-s.fan*1.6,1.2,3);const inn=['M2 70 C10 68 14 64 20 63','M98 66 C90 66 86 62 80 61','M4 80 C12 78 18 74 26 72'];g+=inn.map((d,i)=>vfxRun(d,'air',fs,i*.4,'thin')).join('')+inn.map(d=>vfxDots(d,'air',fs,3,.5)).join('');}
  return g+vfxBurst(50,44,s.vent>0?'warm':'air',14);
 }
 if(k==='heat'){
  const m=s.mode==='Cool'?'cool':s.mode==='Heat'?'warm':'air',spd=vfxClamp(3.6-s.fan*1.8,1.2,3.4);
  const fl=['M22 58 C18 66 28 72 22 84','M34 57 C30 65 40 71 34 83','M46 55 C42 63 52 69 46 81','M57 53 C53 61 63 67 57 79'];
  return fl.map((d,i)=>vfxRun(d,m,spd,i*spd/4)).join('')+fl.map(d=>vfxDots(d,m,spd,3,.45,m==='cool'?'pt flake':'pt')).join('')+
   '<rect class="vfx-louvre" x="15" y="51" width="49" height="5" rx="2.5" style="--c:'+VFX_C[m]+'"/><circle class="vfx-led" cx="55.5" cy="42.6" r=".9"/><rect class="vfx-mercury" x="80.3" y="49" width="1.4" height="12" rx=".7" style="--c:'+VFX_C[m==='cool'?'cool':'warm']+'"/>'+vfxBurst(40,55,m,12);
 }
 if(k==='light'){
  const lv=s.l/100,col=vfxCct(s.k);
  let sp='';for(let i=0;i<7;i++){const x=(28+i*6.3).toFixed(1);sp+='<circle class="vfx-mote" cx="'+x+'" cy="'+(56+(i%3)*6)+'" r="'+(.35+(i%2)*.25)+'" style="--i:'+i+'"/>';}
  return '<defs><radialGradient id="vfx-bulb"><stop stop-color="'+col+'" stop-opacity=".95"/><stop offset=".35" stop-color="'+col+'" stop-opacity=".45"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></radialGradient><linearGradient id="vfx-cone" x2="0" y2="1"><stop stop-color="'+col+'" stop-opacity=".55"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'+
   '<g class="vfx-light" style="--lv:'+lv.toFixed(2)+'"><path class="vfx-cone" d="M31 49 L61 49 L74 80 L18 80Z" fill="url(#vfx-cone)"/><ellipse class="vfx-pool" cx="45" cy="77" rx="'+(14+lv*10).toFixed(1)+'" ry="'+(2.2+lv*1.6).toFixed(1)+'" fill="'+col+'"/><circle class="vfx-bulb" cx="46" cy="41.5" r="'+(7+lv*9).toFixed(1)+'" fill="url(#vfx-bulb)"/><g class="vfx-motes" fill="'+col+'">'+sp+'</g>'+
   '<circle class="vfx-knob" cx="79.6" cy="52.3" r="5.6" pathLength="100" style="--lvp:'+(lv*75).toFixed(1)+'"/></g>'+vfxBurst(46,42,'light',10);
 }
 if(k==='sound'){
  const a=.35+.65*s.v/100,spd=vfxClamp(1.6-s.v/100*.7,.8,1.6);
  const arcs=[0,1,2,3].map(i=>'<path class="vfx-arc" d="M60 '+(48-i*0)+' a10 12 0 0 1 0 16" style="--i:'+i+'"/>').join('');
  const notes=[0,1,2].map(i=>'<g class="vfx-note" style="--i:'+i+'"><path d="M'+(30+i*11)+' 40 v-6 l4 -1.2 v6" /><circle cx="'+(29+i*11)+'" cy="40" r="1.2"/><circle cx="'+(33+i*11)+'" cy="38.8" r="1.2"/></g>').join('');
  return '<g class="vfx-sound" style="--amp:'+a.toFixed(2)+';--spd:'+spd.toFixed(2)+'s;--c:'+VFX_C.sound+'"><circle class="vfx-cone-s" cx="27.8" cy="62" r="7.5"/><circle class="vfx-cone-s" cx="50.3" cy="62" r="7.5"/>'+arcs+'<g class="vfx-notes">'+notes+'</g><rect class="vfx-vu" x="85.5" y="51" width="'+(1+a*4.4).toFixed(1)+'" height="3" rx=".6"/></g>'+vfxBurst(50,62,'sound',12);
 }
 if(k==='water'){
  const main='M34.5 64.5 L41 67.5 L47.4 69.2 L50.3 70.4 Q51.9 71.3 51.9 73.8 V86.7 Q51.9 89.9 54.3 89.4 L93.6 81.6',stubs=[[60.5,88.2],[73.5,85.6],[86.5,83.1]];
  const up=stubs.map(([x,y])=>'M'+x+' '+y+' V'+(y-11));
  return vfxRun(main,'water',2.4,0)+vfxRun(main,'water',2.4,1.2)+vfxDots(main,'water',2.6,5,.75)+up.map((d,i)=>vfxRun(d,'water',1.6,.5+i*.25,'thin')).join('')+
   stubs.map(([x,y],i)=>'<ellipse class="vfx-ripple" cx="'+x+'" cy="'+(y-11.5)+'" rx="3.4" ry="1" style="--i:'+i+'"/><circle class="vfx-bubble" cx="'+(x+1)+'" cy="'+(y-16)+'" r=".7" style="--i:'+i+'"/>').join('')+
   '<circle class="vfx-valve" cx="44.3" cy="70.8" r="3.2" pathLength="100"/><rect class="vfx-level" x="20.5" y="44" width="7" height="1" rx=".5"/>'+vfxBurst(44,71,'water',10);
 }
 if(k==='power'){
  const cables=['M43 99 V86 Q43 80 43 74','M48 99 V88 Q48 80 48 74','M53.5 99 V86 Q53.5 80 53.5 74'],spd=vfxClamp(2.6-s.dem*.5,.9,2.6);
  return cables.map((d,i)=>vfxRun(d,'energy',spd,i*spd/3)).join('')+cables.map(d=>vfxDots(d,'energy',spd,2,.45)).join('')+
   '<defs><clipPath id="vfx-screen"><rect x="31" y="33" width="34" height="24" rx="1"/></clipPath></defs><g clip-path="url(#vfx-screen)"><rect class="vfx-scan" x="22" y="33" width="8" height="24"/></g>'+
   '<path class="vfx-thresh" d="M34 46.5 L59 39.5"/>'+(s.over?'<g class="vfx-bell"><path d="M88 38 a8 8 0 0 1 0 14"/><path d="M76 38 a8 8 0 0 0 0 14"/></g>':'')+[0,1,2,3].map(i=>'<circle class="vfx-chase" cx="'+(37.5+i*7)+'" cy="64.5" r=".8" style="--i:'+i+'"/>').join('')+vfxBurst(48,74,'energy',10);
 }
 return '';
}
function vfxSvg(k){
 const s=vfxState(k);if(!s.on)return '';
 return '<svg class="vfx" data-vfx="'+k+'" data-sig="'+vEsc(s.sig)+'" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">'+vfxArt(k,s)+'</svg>';
}
const vfxCI=controlIllustration;
controlIllustration=function(system,image){
 const html=vfxCI(system,image),k=system;
 const s=vfxState(k);if(!s.on)return html;
 return html.replace(/<\/div><\/div>$/,vfxSvg(k)+'</div></div>');
};
/* System pages: no floor plan any more — only the live control illustration and the project module. */
const vfxSF=systemFigure;
systemFigure=function(){
 if(systemArt==='model')systemArt='control';
 return vfxSF().replace(/<button data-a="systemart" data-k="model"[^>]*>[\s\S]*?<\/button>/,'');
};
/* 光: the residence plan is replaced by the live light illustration driven by the chosen zone. */
lightingFigure=function(){
 const [x,y,l,k]=lightValues()[lightZone];vfxLightOverride={l,k};
 const on=l>0,img='<img class="operation-art" src="assets/visuals/control-light'+(on?'':'-idle')+'.webp" alt="">';
 const fig=controlIllustration('light',img);vfxLightOverride=null;
 const zh=(typeof vZoneZh!=='undefined'?vZoneZh[lightZone]:zones[lightZone]);
 return '<div class="system-figure vfx-lightfig"><div class="figure-head"><span class="eyebrow">'+T('光區 ','Zone ')+(lightZone+1)+' · '+k+' K</span><h2>'+T(zh,zones[lightZone])+'</h2></div>'+fig.replace('<svg class="vfx','<svg data-lv-live class="vfx')+'<div class="figure-caption">'+T('亮度 ','Brightness ')+'<b data-lv-cap>'+l+'%</b> · '+T('拖曳右側亮度即時預覽光暈','Drag brightness to preview the glow live')+'</div></div>';
};
/* Lighting scene chips: no plan thumbnails — seven zone dots show each scene's balance. */
lightThumbnail=function(id){
 return '<span class="vfx-lchip" aria-hidden="true">'+lightValues(id).map(([x,y,l,k])=>'<i style="--l:'+(l/100).toFixed(2)+';--c:'+vfxCct(k)+'"></i>').join('')+'</span>';
};
/* Live dimmer preview while dragging (no re-render). */
document.addEventListener('input',e=>{
 if(e.target.id!=='light-level')return;
 const v=+e.target.value,lv=v/100,g=document.querySelector('.vfx-lightfig .vfx-light');
 const cap=document.querySelector('[data-lv-cap]');if(cap)cap.textContent=v+'%';
 if(!g)return;g.style.setProperty('--lv',lv.toFixed(2));
 const b=g.querySelector('.vfx-bulb');if(b)b.setAttribute('r',(7+lv*9).toFixed(1));
 const p=g.querySelector('.vfx-pool');if(p){p.setAttribute('rx',(14+lv*10).toFixed(1));p.setAttribute('ry',(2.2+lv*1.6).toFixed(1));}
 const kn=g.querySelector('.vfx-knob');if(kn)kn.style.setProperty('--lvp',(lv*75).toFixed(1));
},true);
/* Tap the illustration: a ripple + spark burst at the touch point. */
document.addEventListener('pointerdown',e=>{
 const stage=e.target.closest('.operation-stage,.mechanism-art,.site-drawing,.catalog-cycle-stage');if(!stage||!motionEnabled())return;
 const r=stage.getBoundingClientRect(),dot=document.createElement('span');dot.className='vfx-tap';
 dot.style.left=(e.clientX-r.left)+'px';dot.style.top=(e.clientY-r.top)+'px';
 for(let i=0;i<8;i++){const p=document.createElement('i');p.style.setProperty('--a',(i*45)+'deg');dot.append(p);}
 if(getComputedStyle(stage).position==='static')stage.style.position='relative';
 stage.append(dot);setTimeout(()=>dot.remove(),900);
});
/* Button & nav tap ripple. */
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('.v-btn,.vn-item,.v-seg button,.v-kpi,.v-sys,.vc-chip');if(!b||!motionEnabled()||b.disabled)return;
 const r=b.getBoundingClientRect(),s=document.createElement('span');s.className='v-ripple';
 const d=Math.max(r.width,r.height)*2;s.style.width=s.style.height=d+'px';s.style.left=(e.clientX-r.left-d/2)+'px';s.style.top=(e.clientY-r.top-d/2)+'px';
 b.classList.add('v-rip-host');b.append(s);setTimeout(()=>s.remove(),650);
});
/* Outdoor & roof overlays: glow twin on every trace, speed follows the live module value. */
function vfxEnhanceSite(){
 document.querySelectorAll('.catalog-cycle-overlay').forEach(svg=>{
  if(svg.dataset.vfx)return;svg.dataset.vfx='1';
  svg.querySelectorAll('.cc-trace').forEach(p=>{const g=p.cloneNode();g.setAttribute('class','cc-trace cc-glow');p.before(g);});
 });
 if(page==='outdoor'){
  const k=vfxClamp(1.25-site.vent/100*.6-(+site.wind||0)*.04,.55,1.25);
  document.querySelectorAll('.catalog-cycle-overlay').forEach(svg=>svg.style.setProperty('--cc-k',k.toFixed(2)));
 }
}
/* Home dashboard: numbers count up to their new value. */
const vfxNums=new Map();
function vfxCount(){
 if(!motionEnabled())return;
 document.querySelectorAll('.v-kpi .v-kpi-value, .v-sys .v-sys-val, .v-tile-val').forEach((el,i)=>{
  const key=(el.closest('[data-k]')?.dataset.k||'')+(el.closest('.v-kpi')?.textContent.slice(0,6)||'')+i;
  const node=[...el.childNodes].find(n=>n.nodeType===3&&/[-\d.]/.test(n.textContent))||el.querySelector('b,strong,span');
  if(!node)return;const txt=node.textContent,m=txt.match(/-?\d+(?:\.\d+)?/);if(!m)return;
  const to=parseFloat(m[0]),dec=(m[0].split('.')[1]||'').length,from=vfxNums.has(key)?vfxNums.get(key):to*.6;vfxNums.set(key,to);
  if(from===to)return;const t0=performance.now(),dur=700;
  const step=t=>{const p=Math.min(1,(t-t0)/dur),e2=1-Math.pow(1-p,3),v=from+(to-from)*e2;node.textContent=txt.replace(m[0],v.toFixed(dec));if(p<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);
 });
}
function vfxAfterRender(){
 vfxEnhanceSite();
 const paused=!motionEnabled();
 document.querySelectorAll('svg.vfx').forEach(s=>{try{paused?s.pauseAnimations():s.unpauseAnimations();}catch{}
  const k=s.dataset.vfx,sig=s.dataset.sig;
  if(vfxLast[k]!==undefined&&vfxLast[k]!==sig&&!paused){s.classList.remove('kick');void s.getBoundingClientRect();s.classList.add('kick');setTimeout(()=>s.classList.remove('kick'),950);}
  vfxLast[k]=sig;});
 if(page==='overview')vfxCount();
}
'use strict';
/* ===== v15.1 · 問 AI — on-device demo assistant (展示模式). No network, no key:
   answers are composed from the live simulation, alert rules and the app's own one-tap commands. ===== */
const vc={log:[],busy:false,open:true,seq:0};
const vcN=(v,d=1)=>Number(v).toFixed(d).replace(/\.0+$/,'');
function vcData(){
 const n=latest(),w=window.weatherSnapshot.hourly,h=typeof forecastHour==='number'?forecastHour:19;
 const dem=+meter('power',st.index),pv=photovoltaicKW(),grid=+gridImportKW(),alerts=vRanked();
 const rainTonight=w.precipitation.slice(h,24),rainSum=rainTonight.reduce((a,b)=>a+b,0),rainMax=Math.max(0,...rainTonight);
 const rainHour=rainTonight.findIndex(v=>v>0);
 return {n,w,h,dem,pv,grid,alerts,rainSum,rainMax,rainAt:rainHour<0?null:h+rainHour,d:st.devices,
  lux:+meter('light',st.index),flow:+meter('water',st.index),cs:channelSamples[st.index]};
}
function vcAct(label,fn,ok){return {label,fn,ok};}
function vcSceneApply(k){previewScene=k;activeScene=k;railSettings.activeScene=k;railSave();event('Resident selected the '+scenes[k].name+' layout plan.');sceneTake++;render();}
const VC_GROUPS=[
 ['risk','風險','Risk'],['save','節能','Energy'],['comfort','舒適','Comfort'],['space','空間配置','Layout'],['weather','天氣','Weather']
];
const VC_PRESETS={
 why:{g:'risk',q:['為什麼有這個警示？','Why is this alert on?']},
 risks:{g:'risk',q:['現在有哪些風險？','What risks are there now?']},
 roofrain:{g:'risk',q:['下雨時屋頂通風口會怎樣？','What happens to the roof vent in rain?']},
 power:{g:'save',q:['幫我降低用電','Help me cut power use']},
 solar:{g:'save',q:['太陽能現在發多少電？','How much solar right now?']},
 threshold:{g:'save',q:['用電提醒門檻怎麼設？','How should I set the demand alert?']},
 humid:{g:'comfort',q:['室內濕度要怎麼調？','How should I handle humidity?']},
 temp:{g:'comfort',q:['現在溫度舒適嗎？','Is the temperature comfortable?']},
 air:{g:'comfort',q:['空氣品質如何？','How is the air quality?']},
 layout:{g:'space',q:['推薦客廳配置','Suggest a living-room layout']},
 move:{g:'space',q:['家具可以怎麼移動？','How can the furniture move?']},
 rain:{g:'weather',q:['今晚會下雨嗎？','Will it rain tonight?']},
 venting:{g:'weather',q:['適合開窗通風嗎？','Is it a good time to air out?']},
 outdoor:{g:'weather',q:['現在室外天氣如何？','What is the weather outside?']}
};
function vcAnswer(id,ctx){
 const x=vcData(),n=x.n,d=x.d,top=x.alerts[0];
 const steps=[T('讀取室內感測（溫度、濕度、PM2.5、人數）','Reading indoor sensors'),T('比對家電與控制器回報','Checking appliance reports'),T('套用 AI 風險規則','Applying alert rules')];
 let text='',acts=[],follow=[];
 switch(id){
  case 'alert':{
   const r=ctx,fix=vFix(r),lv=insightWords(vLevelPair(r.level));
   text=T('這則「'+lv+'」提示是「'+insightWords(r.title)+'」。\n依據：'+insightWords(r.evidence)+'\n位置在'+vWhere(r).replace(/<[^>]+>/g,'')+'。\n建議：'+insightWords(r.advice)+(fix?'\n我可以直接幫你執行「'+fix[0]+'」。':''),
    'This '+lv+' alert is “'+insightWords(r.title)+'”.\nEvidence: '+insightWords(r.evidence)+'\nAdvice: '+insightWords(r.advice));
   if(fix)acts.push(vcAct(fix[0],()=>{fix[1]();if(!r.ack)acknowledgeInsight(r.episode);},T('已送出「'+fix[0]+'」，控制器回報後提示會自動更新。','Sent. The alert will update after the controller reports.')));
   if(!r.ack)acts.push(vcAct(T('標示為已讀','Acknowledge'),()=>acknowledgeInsight(r.episode),T('已標示為已讀。','Acknowledged.')));
   follow=['risks','humid','power'];break;}
  case 'why':
   if(!top){text=T('目前沒有任何 AI 風險提示 👍\n室溫 '+num('temp',n.temp)+'°C、濕度 '+n.rh+'%、PM2.5 '+n.pm+' µg/m³，都在設定範圍內。我會持續每分鐘比對一次。','No alerts right now. All readings are within range.');follow=['air','power','rain'];break;}
   return vcAnswer('alert',top);
  case 'risks':{
   const c={alert:0,watch:0,advice:0};x.alerts.forEach(r=>c[r.level]++);
   text=x.alerts.length?T('目前共有 '+x.alerts.length+' 則提示：警示 '+c.alert+'、留意 '+c.watch+'、建議 '+c.advice+'。\n'+x.alerts.slice(0,3).map((r,i)=>(i+1)+'. '+insightWords(r.title)+'（'+insightWords(vLevelPair(r.level))+'）').join('\n')+'\n最優先處理的是第 1 則。','There are '+x.alerts.length+' alerts.\n'+x.alerts.slice(0,3).map((r,i)=>(i+1)+'. '+insightWords(r.title)).join('\n')):T('目前沒有風險提示。所有監測項目（濕度、PM2.5、室溫、雨滴、屋頂通風口、用電、用水、聲級、家具軌道）都正常。','No risks right now; every monitored item is normal.');
   if(top)follow=['why','roofrain','humid'];else follow=['rain','power','layout'];break;}
  case 'roofrain':
   text=T('屋頂通風口有雨滴感測器，目前回報「'+(site.wet?'潮濕':'乾燥')+'」，開度 '+site.vent+'%。\n只要偵測到雨滴，系統會建議立即關閉，並在降雨時鎖住「開啟」避免雨水進入；同一時間花園雨水閥也會鎖定，保護植栽。'+(site.vent>0&&site.wet?'\n⚠️ 現在正在下雨而通風口仍開著，建議馬上關閉。':''),
    'The roof vent has a rain contact (now '+(site.wet?'wet':'dry')+', opening '+site.vent+'%). In rain it is advised closed and opening is locked.');
   if(site.vent>0&&site.pending===null)acts.push(vcAct(T('關閉屋頂通風口','Close roof vent'),()=>moveRoof(),T('已送出關閉指令，通風口回報後更新。','Close command sent.')));
   follow=['rain','venting'];break;
  case 'power':{
   const over=x.dem>aux.power.value;
   text=T('即時用電 '+vcN(x.dem,2)+' kW，太陽能發電 '+vcN(x.pv,2)+' kW，市電取用約 '+vcN(x.grid,2)+' kW'+(over?'，已超過你設定的提醒門檻 '+aux.power.value+' kW。':'，在提醒門檻 '+aux.power.value+' kW 以內。')+'\n最有效的三個做法：\n1. 冷氣設定每調高 1°C，約可省 6–8% 冷氣用電'+(d.air.on?'（目前 '+d.air.config.target+'°C）':'（冷氣目前關閉）')+'。\n2. 餐桌燈目前 '+aux.light.value+'%，降到 25% 仍有足夠氛圍光。\n3. 把洗衣、充電等可延後的用電移到中午太陽能高峰。',
    'Demand '+vcN(x.dem,2)+' kW, solar '+vcN(x.pv,2)+' kW, grid ≈ '+vcN(x.grid,2)+' kW.');
   if(d.air.on&&d.air.online&&+d.air.config.target<28){const t=String(+d.air.config.target+1);acts.push(vcAct(T('冷氣調高至 '+t+'°C','AC to '+t+'°C'),()=>request('air',{config:{...d.air.config,target:t}}),T('已將冷氣目標調為 '+t+'°C。','AC target set to '+t+'°C.')));}
   if(aux.light.online&&aux.light.value>25)acts.push(vcAct(T('餐桌燈調至 25%','Dining light to 25%'),()=>{aux.light.draft=25;setAux('light');},T('餐桌燈調光已送出 25%。','Dimmer set to 25%.')));
   follow=['solar','threshold','temp'];break;}
  case 'solar':
   text=T('屋頂太陽能目前發電 '+vcN(x.pv,2)+' kW，日射強度 '+site.sun+' W/m²。'+(site.sun<50?'\n現在日照很弱（傍晚或陰天），發電接近 0，建議把可延後的用電排到明天中午。':'\n日照充足，這段時間用電最划算。')+'\n這套系統沒有儲能電池，太陽能只能即發即用。',
    'Solar now '+vcN(x.pv,2)+' kW at '+site.sun+' W/m². There is no battery storage.');
   follow=['power','threshold'];break;
  case 'threshold':{
   const sug=[0.5,0.75,1,1.5,2].find(v=>v>=x.dem*1.15)||2;
   text=T('提醒門檻目前是 '+aux.power.value+' kW，最近的用電是 '+vcN(x.dem,2)+' kW。\n建議設在平常用電再多 15% 左右：'+sug+' kW。太低會一直通知，太高就錯過尖峰。','The alert is at '+aux.power.value+' kW. I suggest '+sug+' kW.');
   if(sug!==aux.power.value&&aux.power.online)acts.push(vcAct(T('門檻設為 '+sug+' kW','Set to '+sug+' kW'),()=>{aux.power.draft=sug;setAux('power');},T('提醒門檻已設為 '+sug+' kW。','Alert level set.')));
   follow=['power','solar'];break;}
  case 'humid':{
   const t=+d.dry.config.target,hi=n.rh>t;
   text=T('室內濕度 '+n.rh+'%，除濕機目標 '+t+'%，室外 '+site.rh+'%。'+(hi?'\n目前比目標高 '+(n.rh-t)+'%。'+(d.dry.on?'除濕機已在運轉，約 20–40 分鐘可降回目標。':'建議開啟除濕機，並暫時關閉屋頂通風口避免潮濕空氣進入。'):'\n濕度在目標內，維持目前設定即可。')+'\n舒適建議範圍是 45–60%，長期高於 65% 容易發霉。',
    'Indoor '+n.rh+'%, target '+t+'%, outdoor '+site.rh+'%.');
   if(hi&&!d.dry.on&&d.dry.online&&!d.dry.full)acts.push(vcAct(T('開啟除濕機','Start dehumidifier'),()=>request('dry',{on:true}),T('除濕機已開啟。','Dehumidifier started.')));
   if(d.dry.on&&t>50&&d.dry.online){const nt=String(t-5);acts.push(vcAct(T('目標降至 '+nt+'%','Target '+nt+'%'),()=>request('dry',{config:{...d.dry.config,target:nt}}),T('除濕目標已設為 '+nt+'%。','Target set.')));}
   follow=['venting','temp','air'];break;}
  case 'temp':{
   const tt=+num('temp',n.temp),ok=tt>=23&&tt<=27;
   text=T('室溫 '+tt+'°C，室外 '+site.air+'°C。'+(ok?'\n在舒適範圍（23–27°C）內 👌':tt>27?'\n偏熱，建議開冷氣設 26°C，搭配全熱交換器帶走熱氣。':'\n偏涼，可關閉冷氣或改送風。')+'\n冷氣目前'+(d.air.on?d.air.config.mode==='Cool'?'冷氣模式 '+d.air.config.target+'°C、風量 '+d.air.config.fan:'送風模式':'關閉')+'。',
    'Room '+tt+'°C, outdoor '+site.air+'°C.');
   if(tt>27&&!d.air.on&&d.air.online)acts.push(vcAct(T('開啟冷氣','Start cooling'),()=>request('air',{on:true}),T('冷氣已開啟。','Cooling started.')));
   follow=['humid','power'];break;}
  case 'air':{
   const pm=n.pm,lv=pm<=15?'良好':pm<=35?'普通':'不佳';
   text=T('PM2.5 為 '+pm+' µg/m³，屬於「'+lv+'」。清淨機'+(d.purify.on?'運轉中（'+d.purify.config.fan+'）':'目前關閉')+'，全熱交換器'+(d.vent.on?'運轉中':'關閉')+'。'+(pm>15?'\n建議開啟清淨機並把風量設為自動。':'\n空氣品質不錯，可以維持。'),'PM2.5 '+pm+' µg/m³.');
   if(pm>15&&!d.purify.on&&d.purify.online)acts.push(vcAct(T('開啟清淨機','Start purifier'),()=>request('purify',{on:true}),T('清淨機已開啟。','Purifier started.')));
   if(!d.vent.on&&d.vent.online)acts.push(vcAct(T('開啟全熱交換器','Start ventilator'),()=>request('vent',{on:true}),T('全熱交換器已開啟。','Ventilator started.')));
   follow=['venting','humid'];break;}
  case 'layout':{
   const want=vSuggestScene(),p=n.people;
   text=T('室內偵測到 '+p+' 人。'+(want===activeScene?'目前的「'+D(scenes[activeScene].name)+'」配置剛好符合。':'建議切換為「'+D(scenes[want].name)+'」。')+'\n'+D(scenes[want].layout)+'\n所有家具都在 30 × 30 cm 軌道網格上，套用後會自動對齊網格並避開柱子與衛浴。',
    p+' people indoors. Suggested: '+D(scenes[want].name)+'.');
   if(want!==activeScene)acts.push(vcAct(T('套用「'+D(scenes[want].name)+'」','Apply '+D(scenes[want].name)),()=>vcSceneApply(want),T('已套用情境配置。','Scene applied.')));
   acts.push(vcAct(T('打開平面情境','Open plan'),()=>show('scenes'),T('已打開平面情境。','Opened.')));
   follow=['move','risks'];break;}
  case 'move':
   text=T('客餐廳整個使用空間都鋪了 30 × 30 cm 的軌道網格。\n書牆、工作桌、折疊餐桌和你選配的家具，都可以在網格上自由拖曳，放開時自動對齊最近的格子；也能用方向鍵每次移動 30 cm。\n只有結構柱與衛浴區是固定的，家具不會被放進去。','The whole floor has a 30 × 30 cm rail grid; only columns and the bathroom are fixed.');
   acts.push(vcAct(T('開始移動家具','Move furniture'),()=>{railMode='manual';show('scenes');},T('已打開平面情境。','Opened.')));
   follow=['layout'];break;
  case 'rain':
   text=x.rainSum>0?T('今晚（'+x.h+':00 之後）預報會下雨 🌧️ 約從 '+x.rainAt+':00 開始，累積約 '+vcN(x.rainSum,1)+' mm，最大時雨量 '+vcN(x.rainMax,1)+' mm。\n建議睡前關閉屋頂通風口；雨水回收儲槽會自動收集。','Rain expected from '+x.rainAt+':00, about '+vcN(x.rainSum,1)+' mm.'):
    T('今晚（'+x.h+':00 之後）預報沒有降雨 ☀️ 臺中目前 '+site.air+'°C、濕度 '+site.rh+'%。\n屋頂雨滴感測器回報「'+(site.wet?'潮濕':'乾燥')+'」。如果天氣變化，我會立刻提示你關閉通風口。','No rain forecast tonight.');
   if(x.rainSum>0&&site.vent>0&&site.pending===null)acts.push(vcAct(T('先關閉屋頂通風口','Close roof vent'),()=>moveRoof(),T('已送出關閉指令。','Close command sent.')));
   follow=['venting','roofrain','outdoor'];break;
  case 'venting':{
   const good=!site.wet&&site.rh<80&&site.air<n.temp+1;
   text=T('室外 '+site.air+'°C／'+site.rh+'%，室內 '+num('temp',n.temp)+'°C／'+n.rh+'%，風速 '+vcN(site.wind,1)+' m/s。'+(good?'\n現在很適合打開屋頂通風口，利用浮力換氣把熱氣排出。':site.wet?'\n目前有降雨，不建議開啟。':'\n室外比較潮濕或悶熱，建議改用全熱交換器換氣。'),'Outdoor '+site.air+'°C / '+site.rh+'%.');
   if(good&&site.vent===0&&site.pending===null)acts.push(vcAct(T('開啟通風口至 20%','Open vent to 20%'),()=>moveRoof(),T('通風口開啟指令已送出。','Vent opening sent.')));
   if(!good&&!d.vent.on&&d.vent.online)acts.push(vcAct(T('開啟全熱交換器','Start ventilator'),()=>request('vent',{on:true}),T('全熱交換器已開啟。','Ventilator started.')));
   follow=['rain','humid'];break;}
  case 'outdoor':
   text=T('臺中 · 現在 '+site.air+'°C、濕度 '+site.rh+'%、風速 '+vcN(site.wind,1)+' m/s、日射 '+site.sun+' W/m²，近一小時雨量 '+site.rain+' mm。\n接下來：'+[1,2,3].map(i=>x.h+i<24?(x.h+i)+':00 '+vcN(x.w.temperature_2m[x.h+i],1)+'°C':'').filter(Boolean).join('、')+'。','Taichung now '+site.air+'°C.');
   acts.push(vcAct(T('查看室外與屋頂','Open outdoor'),()=>show('outdoor'),T('已打開室外與屋頂。','Opened.')));
   follow=['rain','venting'];break;
  default:
   text=T('這個問題我在展示模式下還答不好 🙏 你可以試試下面這些問題，或問我濕度、用電、天氣、家具配置。','I can’t answer that in demo mode yet. Try one of these.');
   follow=['why','power','rain','layout'];
 }
 return {steps,text,acts,follow};
}
const VC_KEYS=[
 [/警示|提示|為什麼|alert|why/i,'why'],[/風險|危險|risk/i,'risks'],[/通風口|屋頂|roof|vent/i,'roofrain'],
 [/門檻|提醒|threshold/i,'threshold'],[/太陽|光電|solar|pv/i,'solar'],[/電|省|節能|power|energy|bill/i,'power'],
 [/濕|除濕|潮|發霉|humid/i,'humid'],[/溫度|熱|冷|冷氣|temp|hot|cold/i,'temp'],[/空氣|pm|清淨|air/i,'air'],
 [/配置|客廳|情境|layout|scene/i,'layout'],[/家具|移動|軌道|書牆|餐桌|furniture|move/i,'move'],
 [/雨|rain/i,'rain'],[/開窗|換氣|通風|ventil/i,'venting'],[/天氣|室外|氣溫|weather|outside/i,'outdoor']
];
function vcMatch(q){const hit=VC_KEYS.find(([re])=>re.test(q));return hit?hit[1]:'unknown';}
function vcEl(){
 let el=document.getElementById('vchat');
 if(!el){
  el=document.createElement('aside');el.id='vchat';el.setAttribute('aria-label',T('問 AI','Ask AI'));el.setAttribute('data-literal','');
  el.innerHTML='<header class="vc-head"><span class="vc-avatar">'+vcOrb()+'</span><div><h3>'+T('問 AI','Ask AI')+'</h3><small><i class="vc-live"></i>'+T('已連接住宅感測 · 即時','Linked to home sensors')+'</small></div><span class="vc-demo">'+T('展示模式','Demo mode')+'</span><button class="vc-clear" data-vc-clear aria-label="'+T('清除對話','Clear chat')+'">↺</button></header>'+
   '<div class="vc-log" role="log" aria-live="polite"></div><div class="vc-chips"></div>'+
   '<form class="vc-input" autocomplete="off"><input type="text" maxlength="120" placeholder="'+T('輸入問題，例如：濕度太高怎麼辦？','Ask something, e.g. humidity too high?')+'" aria-label="'+T('輸入問題','Type a question')+'"><button class="vc-send" aria-label="'+T('送出','Send')+'"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button></form>';
  document.body.append(el);
  el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input'),q=i.value.trim();if(!q||vc.busy)return;i.value='';vcAsk(vcMatch(q),q);});
  vcWelcome();
 }
 return el;
}
function vcOrb(){return '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="vc-orb" cx=".35" cy=".3"><stop stop-color="#fff6ea"/><stop offset=".45" stop-color="#e29a6b"/><stop offset="1" stop-color="#9b3a2e"/></radialGradient></defs><circle cx="20" cy="20" r="17" fill="url(#vc-orb)"/><path class="vc-orb-wave" d="M9 21c3-5 5 5 8 0s5 5 8 0 4 3 6 1" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>';}
function vcWelcome(){
 const x=vcData();
 vcPush('ai',T('嗨，我是 IOTZ 住宅 AI。我會根據家裡的即時感測回答問題。\n現在室溫 '+num('temp',x.n.temp)+'°C、濕度 '+x.n.rh+'%、用電 '+vcN(x.dem,2)+' kW，有 '+x.alerts.length+' 則提示。想先了解什麼？','Hi, I am the IOTZ home AI. Ask me anything about the home.'),[],true);
 vcChips(null);
}
function vcChips(follow){
 const box=vcEl().querySelector('.vc-chips');
 if(follow&&follow.length){box.innerHTML='<div class="vc-follow">'+follow.map(id=>'<button class="vc-chip" data-vc-q="'+id+'">'+T(...VC_PRESETS[id].q)+'</button>').join('')+'<button class="vc-chip vc-more" data-vc-all>'+T('更多問題','More')+' ⋯</button></div>';return;}
 box.innerHTML='<div class="vc-groups">'+VC_GROUPS.map(([g,zh,en])=>'<div class="vc-group"><span>'+T(zh,en)+'</span>'+Object.entries(VC_PRESETS).filter(([,p])=>p.g===g).map(([id,p])=>'<button class="vc-chip" data-vc-q="'+id+'">'+T(...p.q)+'</button>').join('')+'</div>').join('')+'</div>';
}
function vcPush(who,text,acts=[],instant=false){
 const log=vcEl().querySelector('.vc-log'),m=document.createElement('div');m.className='vc-msg vc-'+who;
 const b=document.createElement('div');b.className='vc-bubble';m.append(b);log.append(m);
 if(who==='me'||instant||!motionEnabled()){b.textContent=text;vcActs(m,acts);log.scrollTop=log.scrollHeight;return Promise.resolve();}
 return new Promise(res=>{let i=0;const step=()=>{i=Math.min(text.length,i+2+Math.floor(Math.random()*3));b.textContent=text.slice(0,i);b.classList.add('vc-typing-caret');log.scrollTop=log.scrollHeight;
  if(i<text.length)setTimeout(step,16+Math.random()*22);else{b.classList.remove('vc-typing-caret');vcActs(m,acts);log.scrollTop=log.scrollHeight;res();}};step();});
}
function vcActs(m,acts){
 if(!acts.length)return;const row=document.createElement('div');row.className='vc-acts';
 acts.forEach(a=>{const btn=document.createElement('button');btn.className='v-btn primary vc-act';btn.textContent=a.label;
  btn.addEventListener('click',()=>{if(btn.disabled)return;row.querySelectorAll('button').forEach(x=>x.disabled=true);btn.classList.add('done');btn.textContent='✓ '+a.label;try{a.fn();}catch(err){console.warn(err);}const say=()=>{if(vc.busy){setTimeout(say,250);return;}vc.busy=true;vcPush('ai',a.ok,[],false).then(()=>{vc.busy=false;});};say();});
  row.append(btn);});
 m.append(row);
}
async function vcAsk(id,q,ctx){
 if(vc.busy)return;vc.busy=true;const el=vcEl(),log=el.querySelector('.vc-log');
 el.querySelector('.vc-chips').innerHTML='';
 await vcPush('me',q||T(...VC_PRESETS[id].q));
 const ans=vcAnswer(id,ctx),think=document.createElement('div');think.className='vc-msg vc-ai vc-think';
 think.innerHTML='<div class="vc-steps">'+ans.steps.map(s=>'<div class="vc-step"><i></i>'+vEsc(s)+'</div>').join('')+'</div><div class="vc-dots"><span></span><span></span><span></span></div>';
 log.append(think);log.scrollTop=log.scrollHeight;
 const fast=!motionEnabled(),wait=ms=>new Promise(r=>setTimeout(r,fast?0:ms));
 const rows=think.querySelectorAll('.vc-step');
 for(const r of rows){r.classList.add('on');await wait(380+Math.random()*260);r.classList.add('ok');}
 await wait(350);think.remove();
 await vcPush('ai',ans.text,ans.acts);vcChips(ans.follow);vc.busy=false;
}
function vcAskAlert(ep){
 const r=insightStore.active.find(x=>String(x.episode)===String(ep));if(!r)return;
 if(page!=='insights')show('insights');
 setTimeout(()=>vcAsk('alert',T('為什麼有「'+insightWords(r.title)+'」這個提示？','Why “'+insightWords(r.title)+'”?'),r),60);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-vc-q],[data-vc-all],[data-vc-clear],[data-ask-ai]');if(!b)return;
 if(b.dataset.askAi){vcAskAlert(b.dataset.askAi);return;}
 if(b.hasAttribute('data-vc-all')){vcChips(null);return;}
 if(b.hasAttribute('data-vc-clear')){if(vc.busy)return;vcEl().querySelector('.vc-log').innerHTML='';vcWelcome();return;}
 if(!vc.busy)vcAsk(b.dataset.vcQ);
});
function vcSync(){const el=vcEl();const on=page==='insights'&&insightView!=='history';el.hidden=!on;document.documentElement.classList.toggle('vc-on',on);}
/* Alert cards get a 問 AI button. */
const vcAlertCard=vAlertCard;
vAlertCard=function(r,compact=false){
 const s=vcAlertCard(r,compact),btn='<button class="v-btn ask" data-ask-ai="'+r.episode+'">'+T('問 AI','Ask AI')+'</button>';
 return compact?s.replace(/<\/div><\/article>$/,btn+'</div></article>'):s.replace(/<\/div><\/article>$/,btn+'</div></article>');
};
/* ===== v15.1 wiring ===== */
const v151Render=render;
render=function(){
 v151Render();
 document.documentElement.dataset.vpage=page;
 try{vfxAfterRender();}catch(err){console.warn(err);}
 try{vcSync();}catch(err){console.warn(err);}
};
render();
