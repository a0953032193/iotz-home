'use strict';
const railIds=['bookwall','desk','table'];
const railNames={bookwall:['移動書牆','Book wall'],desk:['工作桌','Desk'],table:['折疊餐桌','Folding table']};
const railStore='iotz-furniture-rails-v1';
let railMode='manual',railSelected='bookwall',railExpanded=false,railGrip=null;
let railSettings=readSaved(railStore,{})||{};
if(typeof railSettings!=='object'||Array.isArray(railSettings))railSettings={};
function railWords(zh,en){return prefs.lang==='en'?en:prefs.lang==='dual'?zh+' / '+en:zh;}
function railName(id){return railWords(...railNames[id]);}
function railStops(id,scene){
 const i=railIds.indexOf(id),start=furnitureLayouts.family[i],end=furnitureLayouts[id==='table'&&scene!=='work'?'party':'work'][i];
 if(id==='desk')return [[start[0],start[1]],[end[0],end[1]]];
 const lane=id==='bookwall'?652:557;
 return [[start[0],start[1]],[start[0],lane],[end[0],lane],[end[0],end[1]]];
}
function railSegments(id,scene){
 const points=railStops(id,scene);let length=0;
 const edges=points.slice(1).map(([x,y],i)=>{
  const [a,b]=points[i],dx=x-a,dy=y-b,len=Math.hypot(dx,dy),at=length;
  length+=len;return {a,b,dx,dy,len,at};
 });
 return {edges,length};
}
function railDefault(id,scene){return scene==='work'||(id==='table'&&scene==='party')?1:0;}
function railValue(id,scene=previewScene){
 const saved=railSettings.layouts?.[scene]?.[id];
 return Number.isFinite(saved)?Math.max(0,Math.min(1,saved)):railDefault(id,scene);
}
function railBlocked(id){return Number.isFinite(railSettings.blocked?.[id]);}
function railPose(id,scene,t){
 const {edges,length}=railSegments(id,scene),dist=Math.max(0,Math.min(1,t))*length;
 const edge=edges.find(e=>e.at+e.len>=dist)||edges[edges.length-1];
 const frac=(dist-edge.at)/edge.len;
 let w=furnitureLayouts.family[railIds.indexOf(id)][2],h=furnitureLayouts.family[railIds.indexOf(id)][3];
 if(id==='table'){
  const end=furnitureLayouts[scene==='work'?'work':'party'][2];
  const open=Math.min(1,dist/56),park=Math.min(1,(length-dist)/40);
  w=dist<56?w+(106-w)*open:end[2]+(106-end[2])*park;
  h=dist<56?h+(32-h)*open:end[3]+(32-end[3])*park;
 }
 return {x:edge.a+edge.dx*frac,y:edge.b+edge.dy*frac,w,h};
}
function railProject(id,scene,x,y,prior){
 const {edges,length}=railSegments(id,scene);let nearest=prior,best=Infinity;
 for(const e of edges){
  const q=Math.max(0,Math.min(1,((x-e.a)*e.dx+(y-e.b)*e.dy)/(e.len*e.len)));
  const d=(e.a+e.dx*q-x)**2+(e.b+e.dy*q-y)**2, t=(e.at+q*e.len)/length;
  if(d<best-.001||(Math.abs(d-best)<.001&&Math.abs(prior-t)<Math.abs(prior-nearest))){best=d;nearest=t;}
 }
 return nearest;
}
function railSave(){
 try{localStorage.setItem(railStore,JSON.stringify(railSettings));return true;}
 catch{notice('Layout is available for this session only.');return false;}
}
function railCommit(id,scene,t){
 railSettings.layouts??={};railSettings.layouts[scene]??={};
 railSettings.layouts[scene][id]=Math.round(t*100000)/100000;
 railSettings.updated??={};railSettings.updated[scene]??={};railSettings.updated[scene][id]=st.minute;
 return railSave();
}
function railPlan(scene,editable){
 const tracks=editable?railIds.map(id=>'<polyline data-rail-track="'+id+'" class="rail-track" points="'+railStops(id,scene).map(p=>p.join(',')).join(' ')+'" data-active="'+(id===railSelected)+'"/>').join(''):'';
 const sprites=railIds.map(id=>{
  const p=railPose(id,scene,railValue(id,scene)),bboxW=Math.max(110,p.w+18),bboxH=Math.max(110,p.h+18);
  const body='<image x="'+(-p.w/2)+'" y="'+(-p.h/2)+'" width="'+p.w+'" height="'+p.h+'" preserveAspectRatio="none" href="assets/boards/'+id+'.webp"/>';
  if(!editable)return '<g transform="translate('+p.x+' '+p.y+')">'+body+'</g>';
  return '<g class="rail-piece" data-rail-piece="'+id+'" data-active="'+(id===railSelected)+'" data-blocked="'+railBlocked(id)+'" transform="translate('+p.x+' '+p.y+')"><rect class="rail-hit" x="'+(-bboxW/2)+'" y="'+(-bboxH/2)+'" width="'+bboxW+'" height="'+bboxH+'"/>'+body+'<rect class="rail-outline" x="'+(-p.w/2-5)+'" y="'+(-p.h/2-5)+'" width="'+(p.w+10)+'" height="'+(p.h+10)+'" rx="5"/></g>';
 }).join('');
 return '<svg class="rail-plan" '+(editable?'data-rail-plan':'data-rail-home')+' viewBox="0 0 1412 1114" role="img" aria-label="'+railWords('家具軌道平面圖','Furniture rail plan')+'"><image href="assets/boards/transition-floor.webp" width="1412" height="1114"/>'+tracks+sprites+'</svg>';
}
function railToolbar(){
 return '<div class="rail-controls" data-literal>'+railIds.map(id=>'<button data-rail-select="'+id+'" aria-pressed="'+(railSelected===id)+'">'+railName(id)+'</button>').join('')+'<button data-rail-expand aria-pressed="'+railExpanded+'">'+(railExpanded?railWords('收回','Close'):railWords('放大操作','Expand plan'))+'</button></div>';
}
function manualRailFigure(){
 if(purchasedMode)return purchaseFigure();
 return '<div class="manual-rails'+(railExpanded?' is-expanded':'')+'" data-literal>'+railToolbar()+railPlan(previewScene,true)+'<div class="rail-caption"><span>'+railWords('拖曳家具，沿實線調整位置。','Drag the furniture along its track.')+'</span><output data-rail-position></output></div></div>';
}
function railPanel(){
 const blocked=railBlocked(railSelected),pct=Math.round(railValue(railSelected)*100);
 const mode='<div class="rail-switch" data-literal>'+['manual','preview'].map((m,i)=>'<button data-rail-mode="'+m+'" aria-pressed="'+(railMode===m)+'">'+(i?railWords('情境動畫','Scene animation'):railWords('手動調整','Manual adjustment'))+'</button>').join('')+'</div>';
 if(railMode!=='manual')return mode;
 const sourceSwitch=purchaseSourceSwitch();
 if(purchasedMode)return mode+sourceSwitch+purchasePanel();
 return mode+sourceSwitch+'<section class="rail-status" data-literal><div><h3>'+railName(railSelected)+'</h3><span>'+railWords('軌道位置','Track position')+'</span></div><label class="rail-range"><input data-rail-range type="range" min="0" max="1000" step="1" value="'+Math.round(railValue(railSelected)*1000)+'" aria-label="'+railWords('微調家具位置','Fine-tune position')+'" '+(blocked?'disabled':'')+'><span data-rail-val>'+pct+'%</span></label><p>'+ (blocked?railWords('這件家具的軌道已由使用者標記受阻。確認清空後可解除。','This track was marked obstructed. Clear the route before removing the flag.'):railWords('放手後，位置會儲存在此情境的平板配置。','Release to save this position in the scene on this tablet.'))+'</p><div class="rail-actions"><button data-rail-block aria-pressed="'+blocked+'">'+(blocked?railWords('解除受阻標記','Clear obstruction flag'):railWords('標記軌道受阻','Flag an obstruction'))+'</button><button data-ai-open>'+railWords('查看 AI 風險提示','View AI risk alerts')+'</button></div></section>';
}
function railUpdate(svg){
 const scene=previewScene;
 svg.querySelectorAll('[data-rail-track]').forEach(el=>el.dataset.active=String(el.dataset.railTrack===railSelected));
 svg.querySelectorAll('[data-rail-piece]').forEach(g=>{
  const id=g.dataset.railPiece,t=railGrip&&railGrip.id===id?railGrip.t:railValue(id,scene);
  const {x,y,w,h}=railPose(id,scene,t);g.setAttribute('transform','translate('+x+' '+y+')');g.dataset.active=String(id===railSelected);
  const rect=(node,w,h)=>{node.setAttribute('x',-w/2);node.setAttribute('y',-h/2);node.setAttribute('width',w);node.setAttribute('height',h);};
  rect(g.querySelector('image'),w,h);rect(g.querySelector('.rail-outline'),w+10,h+10);rect(g.querySelector('.rail-hit'),Math.max(110,w+18),Math.max(110,h+18));
 });
 const t=railGrip?.t??railValue(railSelected,scene),pct=Math.round(t*100)+'%';
 document.querySelectorAll('[data-rail-select]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.railSelect===railSelected)));
 const pos=document.querySelector('[data-rail-position]');if(pos)pos.textContent=railName(railSelected)+' · '+pct;
 const val=document.querySelector('[data-rail-val]');if(val)val.textContent=pct;
 const range=document.querySelector('[data-rail-range]');if(range)range.value=Math.round(t*1000);
}
function railCoordinate(svg,e){
 const matrix=svg.getScreenCTM();if(!matrix)return null;
 const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(matrix.inverse());
}
function openFurnitureRail(id){
 if(typeof id==='string'&&id.startsWith('placed:')){
  const row=placedFurniture(activeScene).find(x=>x.uid===id.slice(7));if(!row)return;
  openPurchasedFurniture(row.sourceKey,row.lineKey);purchaseUid=row.uid;purchaseTrack=row.track;render();return;
 }
 if(!railIds.includes(id))return;
 purchasedMode=false;railMode='manual';railSelected=id;
 if(page!=='scenes')show('scenes');else render();
}
function finishRail(commit){
 const drag=railGrip;if(!drag)return;
 if(drag.row){finishPurchasedDrag(commit);return;}
 railGrip=null;
 if(commit&&drag.t!==drag.original&&!railBlocked(drag.id))railCommit(drag.id,drag.scene,drag.t);
 if(drag.svg?.hasPointerCapture(drag.pointer))drag.svg.releasePointerCapture(drag.pointer);
 render();
}
document.addEventListener('pointerdown',e=>{
 const piece=e.target.closest('[data-rail-piece]');if(!piece||railGrip||e.button!==0||!e.isPrimary)return;
 const svg=piece.ownerSVGElement,id=piece.dataset.railPiece;railSelected=id;
 if(railBlocked(id)){render();notice('Track marked obstructed');return;}
 const t=railValue(id),p=railPose(id,previewScene,t),cursor=railCoordinate(svg,e);if(!cursor)return;
 railGrip={id,scene:previewScene,svg,pointer:e.pointerId,offsetX:p.x-cursor.x,offsetY:p.y-cursor.y,t,original:t};
 svg.setPointerCapture(e.pointerId);e.preventDefault();railUpdate(svg);
});
document.addEventListener('pointermove',e=>{
 const d=railGrip;if(!d||d.pointer!==e.pointerId||!d.svg)return;
 const pt=railCoordinate(d.svg,e);if(!pt)return;
 d.t=railProject(d.id,d.scene,pt.x+d.offsetX,pt.y+d.offsetY,d.t);if(d.row)purchaseDragUpdate(d);else railUpdate(d.svg);
});
document.addEventListener('pointerup',e=>{if(railGrip?.pointer===e.pointerId)finishRail(true);});
document.addEventListener('pointercancel',e=>{if(railGrip?.pointer===e.pointerId)finishRail(false);});
document.addEventListener('lostpointercapture',e=>{if(railGrip?.pointer===e.pointerId)finishRail(false);});
document.addEventListener('input',e=>{
 if(!e.target.matches('[data-rail-range]')||railBlocked(railSelected))return;
 const t=Number(e.target.value)/1000;
 if(!railGrip)railGrip={id:railSelected,scene:previewScene,t,original:railValue(railSelected)};
 if(!railGrip.svg){railGrip.t=t;const svg=document.querySelector('[data-rail-plan]');if(svg)railUpdate(svg);}
});
document.addEventListener('change',e=>{if(e.target.matches('[data-rail-range]')&&railGrip&&!railGrip.svg)finishRail(true);});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.railSelect){openFurnitureRail(b.dataset.railSelect);return;}
 if(b.dataset.railMode){railMode=b.dataset.railMode;railExpanded=false;render();return;}
 if(b.hasAttribute('data-rail-expand')){railExpanded=!railExpanded;render();document.querySelector('[data-rail-expand]')?.focus({preventScroll:true});return;}
 if(!b.hasAttribute('data-rail-block'))return;
 railSettings.blocked??={};
 if(railBlocked(railSelected))delete railSettings.blocked[railSelected];else railSettings.blocked[railSelected]=st.minute;
 railSave();render();
});
function furnitureAdjustmentAdvice(scene){
 const plans=railSettings.layouts?.[scene];
 if(!plans)return [];
 const tips={
  table:[['餐桌停在收折滑移段','The table is between its docks'],['若要用餐，可將桌面拖回用餐端展開；若要清出中央空間，可繼續滑向停放端。','For dining, slide to the dining end to open the table. To clear the centre, continue to its parking end.']],
  bookwall:[['書牆停在兩區之間','The book wall is between the two zones'],['若要分隔工作與客廳，可沿軌道移到沙發後方；想讓兩區連通，可滑回側牆。','For separate work and living areas, follow the track behind the sofa. For an open layout, return it to the side wall.']],
  desk:[['工作桌停在中間位置','The desk is between its two positions'],['獨立工作時可繼續將桌面移向工作端，收回時會騰出走道。','Move toward the work end for independent work, or return the desk to free the aisle.']]
 };
 return railIds.flatMap(id=>{
  const t=railValue(id,scene);
  if(railBlocked(id)||!Object.hasOwn(plans,id)||t<.04||t>.96)return [];
  const percent=Math.round(t*100),[title,advice]=tips[id];
  return [{id:'track-position-'+scene+'-'+id,level:'advice',source:'rule',channel:'scenes',furnitureId:id,title,advice,
   evidence:['平板配置記錄的軌道位置是 '+percent+'%。','The saved tablet layout is at '+percent+'% of the track.'],
   minute:railSettings.updated?.[scene]?.[id]??st.minute}];
 });
}
function analyzeResidence(){
 const result=analyzeHome();
 const layoutAdvice=railSettings.designViews?.[activeScene]==='purchased'
  ?purchasedLayoutAdvice(activeScene):furnitureAdjustmentAdvice(activeScene);
 result.insights.push(...layoutAdvice);
 for(const id of railIds){
  if(!railBlocked(id))continue;
  const [zh,en]=railNames[id];
  result.insights.unshift({id:'track-block-'+id,level:'alert',source:'rule',channel:'scenes',furnitureId:id,
   title:[zh+'軌道受阻',en+' track obstructed'],evidence:['使用者已在配置圖上標記，此家具的手動調整已暫停。','A user flagged the track in the plan. Adjustment of this item is paused.'],
   advice:['先確認'+zh+'沿線的物品與人員，再解除標記。','Check the route for people and objects before clearing the flag.'],minute:railSettings.blocked[id]});
 }
 return result;
}
Object.assign(zhHant,{'Layout is available for this session only.':'這次的配置僅保留到本次使用結束。','Track marked obstructed':'軌道已標記受阻','Adjust furniture':'調整家具'});

function syncRailPortal(){
 let dialog=document.getElementById('rail-fullscreen');
 if(!railExpanded||page!=='scenes'||railMode!=='manual'){
  if(dialog){if(dialog.open)dialog.close();dialog.remove();}
  return;
 }
 const fresh=document.querySelector('#space-image .manual-rails.is-expanded');
 if(!dialog){
  dialog=document.createElement('dialog');dialog.id='rail-fullscreen';
  dialog.setAttribute('aria-label',railWords('放大家具配置圖','Expanded furniture plan'));
  dialog.addEventListener('cancel',e=>{e.preventDefault();railExpanded=false;render();});
  document.body.append(dialog);
 }
 if(fresh)dialog.replaceChildren(fresh);
 if(!dialog.open)dialog.showModal();
}
