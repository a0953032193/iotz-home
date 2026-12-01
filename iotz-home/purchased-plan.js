'use strict';
let purchasedMode=railSettings.designViews?.[railSettings.activeScene||'family']==='purchased',purchaseSource='cart',purchaseLine='',purchaseUid='',purchaseTrack='bookwall';
const planPixelsPerCm=.98; // Original plan shell is approximately 1,174 px across its dimensioned 11.975 m width.
function rememberDesignView(scene,mode){
 railSettings.designViews??={};
 if(railSettings.designViews[scene]===mode)return;
 railSettings.designViews[scene]=mode;railSave();
}
function purchaseText(value){return shopEscape(value);}
function purchaseProduct(line){return catalogItems.find(p=>p.id===(line.itemId||line.id));}
function purchaseLabel(row){const p=purchaseProduct(row);return p?railWords(p.zh,p.en):'';}
function purchaseMeasures(row){
 const p=purchaseProduct(row),info=furnitureModuleInfo(p,row.option)||{kind:'unclassified',fraction:null,layoutWidthCm:120,depthCm:null};
 const width=info.widthCm||info.layoutWidthCm||120,depth=info.depthCm||45;
 return {width:Math.max(12,depth*planPixelsPerCm),height:Math.max(16,width*planPixelsPerCm),info};
}
function purchaseFraction(row){const {info}=purchaseMeasures(row);return info.fraction|| (info.kind==='cabinet'?railWords('矮櫃','Cabinet'):railWords('原圖','Original'));}
function purchaseBox(row,scene,t=row.t){
 const p=railPose(row.track,scene,t),m=purchaseMeasures(row);return {x:p.x,y:p.y,w:m.width,h:m.height};
}
function purchaseSelection(scene=previewScene){
 const rows=placedFurniture(scene);
 let item=rows.find(r=>r.uid===purchaseUid);
 if(!item&&rows.length){item=rows[0];purchaseUid=item.uid;purchaseTrack=item.track;}
 return {rows,item};
}
function purchaseFlag(id){return railBlocked(id);}
function purchaseCurrentLine(){
 const lines=purchasedLines(purchaseSource);
 if(!lines.some(row=>row.key===purchaseLine))purchaseLine=lines[0]?.key||'';
 return lines.find(row=>row.key===purchaseLine);
}
function purchaseTrackChoice(t){return railWords(...{bookwall:['書牆軌道','Book-wall track'],desk:['書桌軌道','Desk track'],table:['餐桌軌道','Table track']}[t]);}
function openPurchasedFurniture(sourceKey='cart',key){
 purchasedMode=true;railMode='manual';rememberDesignView(activeScene,'purchased');purchaseSource=sourceKey;purchaseLine=key||'';
 purchaseCurrentLine();
 const existing=placedFurniture(activeScene).find(r=>r.sourceKey===sourceKey&&r.lineKey===purchaseLine);
 purchaseUid=existing?.uid||'';if(existing)purchaseTrack=existing.track;
 show('scenes');
}
function purchaseSvg(scene,editable){
 const rows=placedFurniture(scene),chosen=editable?purchaseSelection(scene).item:null;
 const active=chosen?.track||purchaseTrack;
 const tracks=editable?railIds.map(id=>'<polyline class="rail-track" data-purchase-rail="'+id+'" data-active="'+(id===active)+'" points="'+railStops(id,scene).map(p=>p.join(',')).join(' ')+'"/>').join(''):'';
 const ordered=rows.filter(r=>r.uid!==chosen?.uid).concat(chosen?[chosen]:[]);
 const pieces=ordered.map(r=>{
  const {x,y,w,h}=purchaseBox(r,scene),m=purchaseMeasures(r),name=purchaseText(purchaseLabel(r));
  const asset=typeof purchasePlanAsset==='function'?purchasePlanAsset(r.itemId,r.option):'';
  const fill=asset?'<image href="'+purchaseText(asset)+'" x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none"/>':'<rect class="purchase-top" x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="4"/><path class="purchase-edge" d="M'+(-w/2+4)+' '+(-h/2+4)+'v'+Math.max(0,h-8)+'"/>';
  const bw=Math.max(86,w+16),bh=Math.max(86,h+16);
  return '<g class="purchase-piece" data-purchase-uid="'+purchaseText(r.uid)+'" data-active="'+(r.uid===chosen?.uid)+'" transform="translate('+x+' '+y+')"><title>'+name+'</title>'+ (editable?'<rect class="rail-hit" x="'+(-bw/2)+'" y="'+(-bh/2)+'" width="'+bw+'" height="'+bh+'"/>':'')+fill+'<rect class="purchase-outline" x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="3"/><text text-anchor="middle" dominant-baseline="middle" class="purchase-mark">'+purchaseText(m.info.fraction||String(r.copy))+'</text></g>';
 }).join('');
 return '<svg class="rail-plan" '+(editable?'data-purchase-plan':'data-purchase-home')+' viewBox="0 0 1412 1114" role="img" aria-label="'+railWords('選配家具配置圖','Selected furniture plan')+'"><image href="assets/boards/transition-floor.webp" width="1412" height="1114"/>'+tracks+pieces+'</svg>';
}
function purchaseFigure(){
 const {rows,item}=purchaseSelection(),name=item?purchaseText(purchaseLabel(item))+' · '+purchaseText(purchaseFraction(item)):'';
 const chooser=rows.length?'<select data-purchase-instance aria-label="'+railWords('目前選取的家具','Selected furniture')+'">'+rows.map(r=>'<option value="'+purchaseText(r.uid)+'" '+(r.uid===purchaseUid?'selected':'')+'>'+purchaseText(purchaseLabel(r))+' · '+purchaseText(purchaseFraction(r))+' #'+r.copy+'</option>').join('')+'</select>':'<span>'+railWords('選配家具','Selected furniture')+'</span>';
 return '<div class="manual-rails'+(railExpanded?' is-expanded':'')+'" data-literal><div class="rail-controls">'+chooser+'<button data-rail-expand>'+ (railExpanded?railWords('收回','Close'):railWords('放大操作','Expand plan'))+'</button></div>'+purchaseSvg(previewScene,true)+'<div class="rail-caption"><span>'+(name||railWords('加入家具後即可拖曳','Add a piece to drag it on the plan'))+'</span><output data-purchase-percent>'+(item?Math.round(item.t*100)+'%':'')+'</output></div></div>';
}
function purchaseSourceSwitch(){
 return '<div class="purchase-switch" data-literal>'+[['base',railWords('情境家具','Scene furniture')],['purchased',railWords('選配家具','Selected furniture')]].map(([v,label])=>'<button data-rail-source="'+v+'" aria-pressed="'+((v==='purchased')===purchasedMode)+'">'+label+'</button>').join('')+'</div>';
}
function purchasePanel(){
 const sources=purchasedSources();
 if(!sources.some(s=>s.key===purchaseSource))purchaseSource='cart';
 const lines=purchasedLines(purchaseSource),line=purchaseCurrentLine(),{rows,item}=purchaseSelection();
 const trackOptions=cur=>railIds.map(id=>'<option value="'+id+'" '+(id===cur?'selected':'')+'>'+purchaseTrackChoice(id)+'</option>').join('');
 const sourceSelect='<select data-purchase-source aria-label="'+railWords('家具來源','Furniture source')+'">'+sources.map(v=>'<option value="'+purchaseText(v.key)+'" '+(v.key===purchaseSource?'selected':'')+'>'+purchaseText(v.label)+'</option>').join('')+'</select>';
 const offered=lines.map(r=>'<option value="'+purchaseText(r.key)+'" '+(r.key===purchaseLine?'selected':'')+'>'+purchaseText(purchaseLabel(r))+' · '+purchaseText(purchaseFraction(r))+' × '+r.quantity+'</option>').join('');
 const used=line?rows.filter(r=>r.sourceKey===purchaseSource&&r.lineKey===line.key).length:0;
 const add=line?'<label>'+railWords('選擇家具','Choose furniture')+'<select data-purchase-line>'+offered+'</select></label><label>'+railWords('放置軌道','Placement track')+'<select data-purchase-add-track>'+trackOptions(purchaseTrack)+'</select></label><button class="primary" data-purchase-place '+(used>=line.quantity||purchaseFlag(purchaseTrack)?'disabled':'')+'>'+railWords('放到平面圖','Place on plan')+' · '+used+'/'+line.quantity+'</button>':'<p>'+railWords('這份清單還沒有機能家具。','There is no furniture in this selection.')+'</p><button class="secondary" data-a="catalogue">'+railWords('選購家具','Browse furniture')+'</button>';
 const dimensions=item?purchaseMeasures(item).info:null;
 const sizeText=dimensions && dimensions.widthCm && dimensions.heightCm
  ?'<p class="purchase-note">'+railWords('寬 × 高 × 深','W × H × D')+' · '+dimensions.widthCm+' × '+dimensions.heightCm+' × '+(dimensions.depthCm||'≈45')+' cm</p>':'';
 const edit=item?'<section class="purchase-edit"><h3>'+purchaseText(purchaseLabel(item))+' · '+purchaseText(purchaseFraction(item))+' #'+item.copy+'</h3>'+sizeText+'<label>'+railWords('家具所在軌道','Assigned track')+'<select data-purchase-track>'+trackOptions(item.track)+'</select></label><label class="rail-range"><input data-purchase-range type="range" min="0" max="1000" value="'+Math.round(item.t*1000)+'" '+(purchaseFlag(item.track)?'disabled':'')+' aria-label="'+railWords('微調家具位置','Fine-tune position')+'"><span data-purchase-value>'+Math.round(item.t*100)+'%</span></label><div class="rail-actions"><button data-purchase-block>'+(purchaseFlag(item.track)?railWords('解除受阻標記','Clear obstruction flag'):railWords('標記軌道受阻','Flag an obstruction'))+'</button><button data-purchase-remove>'+railWords('從平面移除','Remove from plan')+'</button></div></section>':'';
 return '<div class="purchase-panel" data-literal>'+sourceSelect+add+edit+'<p class="purchase-note">'+railWords('有俯視原圖的規格使用原圖，其餘依尺寸顯示佔位。','Available plan views are shown; other sizes use dimensioned footprints.')+'</p></div>';
}
function purchaseDragUpdate(grip){
 const row=grip.row,pos=purchaseBox(row,grip.scene,grip.t);
 const el=grip.svg?.querySelector('[data-purchase-uid="'+CSS.escape(row.uid)+'"]');
 if(el)el.setAttribute('transform','translate('+pos.x+' '+pos.y+')');
 const pct=Math.round(grip.t*100)+'%';document.querySelectorAll('[data-purchase-value],[data-purchase-percent]').forEach(e=>e.textContent=pct);
 const r=document.querySelector('[data-purchase-range]');if(r)r.value=Math.round(grip.t*1000);
}
function finishPurchasedDrag(commit){
 const g=railGrip;railGrip=null;
 if(commit&&g.original!==g.t&&!railBlocked(g.row.track))updatePlaced(g.scene,g.row.uid,{t:g.t});
 if(g.svg?.hasPointerCapture(g.pointer))g.svg.releasePointerCapture(g.pointer); render();
}
document.addEventListener('pointerdown',e=>{
 const art=e.target.closest('[data-purchase-plan] [data-purchase-uid]');
 if(!art||railGrip||e.button!==0||!e.isPrimary)return;
 const row=placedFurniture(previewScene).find(r=>r.uid===art.dataset.purchaseUid);
 if(!row)return;purchaseUid=row.uid;
 if(railBlocked(row.track)){render();notice('Track marked obstructed');return;}
 const svg=art.ownerSVGElement,p=railCoordinate(svg,e),b=purchaseBox(row,previewScene);if(!p)return;
 railGrip={row,id:row.track,scene:previewScene,svg,pointer:e.pointerId,offsetX:b.x-p.x,offsetY:b.y-p.y,t:row.t,original:row.t};
 svg.querySelectorAll('[data-purchase-uid]').forEach(g=>g.dataset.active=String(g===art));
 svg.setPointerCapture(e.pointerId);e.preventDefault();
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.matches('[data-purchase-source]')){purchaseSource=el.value;purchaseLine='';}
 else if(el.matches('[data-purchase-line]'))purchaseLine=el.value;
 else if(el.matches('[data-purchase-add-track]'))purchaseTrack=el.value;
 else if(el.matches('[data-purchase-track]')){const row=purchaseSelection().item;if(row&&!railBlocked(el.value)&&!railBlocked(row.track))updatePlaced(previewScene,row.uid,{track:el.value});}
 else if(el.matches('[data-purchase-instance]'))purchaseUid=el.value;
 else if(el.matches('[data-purchase-range]')){if(railGrip?.row)finishPurchasedDrag(true);return;}
 else return;
 render();
});
document.addEventListener('input',e=>{
 if(!e.target.matches('[data-purchase-range]'))return;
 const row=purchaseSelection().item;if(!row||railBlocked(row.track))return;
 if(!railGrip)railGrip={row,id:row.track,scene:previewScene,t:row.t,original:row.t};
 railGrip.t=Number(e.target.value)/1000;
 const svg=document.querySelector('[data-purchase-plan]');purchaseDragUpdate({...railGrip,svg});
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.railSource){purchasedMode=b.dataset.railSource==='purchased';rememberDesignView(previewScene,purchasedMode?'purchased':'base');railMode='manual';}
 else if(b.hasAttribute('data-purchase-place')){
  const line=purchaseCurrentLine();if(!line||railBlocked(purchaseTrack))return;
  const instance=placePurchased(previewScene,purchaseSource,line.key,purchaseTrack);if(instance){purchaseUid=instance.uid;rememberDesignView(previewScene,'purchased');}
 }else if(b.hasAttribute('data-purchase-remove')){if(purchaseUid)removePlaced(previewScene,purchaseUid);purchaseUid='';}
 else if(b.hasAttribute('data-purchase-block')){const row=purchaseSelection().item;if(!row)return;
  railSettings.blocked??={};if(railBlocked(row.track))delete railSettings.blocked[row.track];else railSettings.blocked[row.track]=st.minute;railSave();
 }else return;
 render();
});

// Report drawing intersections in the saved plan. The evidence describes plan footprints, never physical sensing.
function purchasedLayoutAdvice(scene){
 const rows=placedFurniture(scene),found=[];
 for(let i=0;i<rows.length&&found.length<3;i++){
  const a=rows[i],first=purchaseBox(a,scene);
  for(let j=i+1;j<rows.length&&found.length<3;j++){
   const b=rows[j],second=purchaseBox(b,scene);
   const overlapX=(first.w+second.w)/2-Math.abs(first.x-second.x);
   const overlapY=(first.h+second.h)/2-Math.abs(first.y-second.y);
   if(overlapX<3||overlapY<3)continue;
   const ap=purchaseProduct(a),bp=purchaseProduct(b),names=[a.uid,b.uid].sort();
   found.push({id:'placement-overlap-'+scene+'-'+names.join('-'),source:'rule',level:'watch',channel:'scenes',furnitureId:'placed:'+a.uid,
    title:['配置圖上有兩件家具重疊','Two furniture footprints overlap'],
    evidence:[ap.zh+' #'+a.copy+' 與 '+bp.zh+' #'+b.copy+' 的俯視佔位相交。',ap.en+' #'+a.copy+' and '+bp.en+' #'+b.copy+' intersect on the tablet plan.'],
    advice:['沿軌道移開其中一件，或替它選擇另一條配置軌道。','Slide one piece apart or assign it to a different track.'],minute:st.minute});
  }
 }
 return found;
}
