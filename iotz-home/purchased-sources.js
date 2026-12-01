/* Local placement of selected and previously ordered furniture. Checkout owns the quantities. */
(() => {
  'use strict';
  const storeKey = 'iotz-purchased-furniture-v1';
  const tracks = new Set(['bookwall','desk','table']);
  const scenes = new Set(['family','work','party']);
  const items = new Map(catalogItems.filter(p=>p.cat==='Functional modules').map(p=>[p.id,p]));
  const label = (zh,en) => prefs.lang==='en'?en:prefs.lang==='dual'?zh+' / '+en:zh;
  const generation = value => typeof value==='string'&&value.length?value:'initial';
  const goodNumber = number => typeof number==='string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(number);
  const clamp = n => Math.max(0,Math.min(1,n));
  const position = n => Math.round(clamp(n)*100000)/100000;
  function linesFrom(rows) {
    const result=new Map();
    for(const row of Array.isArray(rows)?rows:[]){
      const item=items.get(row?.id);
      if(!item||!Number.isSafeInteger(row.quantity)||row.quantity<=0)continue;
      const option=row.option;
      if(typeof option!=='string'||row.key!==item.id+'@'+option)continue;
      // Older orders retain the dimension options available when checkout saved them.
      const sizeOption=/^\d{1,3}\s*[x×]\s*\d{1,3}(?:\s*[x×]\s*\d{1,3})?\s*(?:cm)?$/i.test(option);
      const spec=typeof furnitureModuleInfo==='function'?furnitureModuleInfo(item,option):null;
      const namedSpec=spec&&(option==='cabinet'||/^(?:module:)?1\/(1|2|4|8)$/.test(option));
      if(option!=='base'&&!sizeOption&&!namedSpec&&!item.views.some(([v])=>v===option))continue;
      if(result.has(row.key))continue;
      const quantity=Math.min(99,row.quantity);
      result.set(row.key,{key:row.key,id:item.id,option,quantity,en:item.en,zh:item.zh,module:spec?{...spec}:null});
    }
    return result;
  }
  function ownership(shop,cart) {
    const sources=new Map([['cart',linesFrom(shopLines(cart))]]);
    const history=new Map();
    for(const o of shop.orders){
      if(!o||!goodNumber(o.number))continue;
      const key='order:'+o.number;
      if(sources.has(key))continue;
      sources.set(key,linesFrom(o.lines));
      if(typeof o.cartGeneration==='string'&&o.cartGeneration&&!history.has(o.cartGeneration)){
        history.set(o.cartGeneration,key);
      }
    }
    return {sources,history,current:generation(shop.cartGeneration)};
  }
  function purchasedSources() {
    const {sources}=ownership(shopState,selection);
    return Array.from(sources,([key,lines])=>key==='cart'
      ?{key,label:label('目前選配清單','Current selection')}
      :lines.size?{key,label:label('已儲存訂單','Saved order')+' · '+key.slice(6)}:null).filter(Boolean);
  }
  function purchasedLines(sourceKey) {
    return [...(ownership(shopState,selection).sources.get(sourceKey)?.values()||[])];
  }
  function readRows(raw) {
    if(raw===null)return [];
    const state=JSON.parse(raw);
    if(state?.version!==1||!Array.isArray(state.rows))throw Error('Invalid furniture placement data');
    return state.rows;
  }
  function cleanRows(rows,owners) {
    const output=[], usedIds=new Set(), usedCopies=new Map();
    for(const rec of rows){
      if(!rec||!scenes.has(rec.scene)||!tracks.has(rec.track)||!Number.isFinite(rec.t)||
          typeof rec.uid!=='string'||!/^pf-[a-z0-9-]{10,70}$/i.test(rec.uid)||usedIds.has(rec.uid))continue;
      let sourceKey=rec.sourceKey;
      const originalGen=generation(rec.cartGeneration);
      if(sourceKey==='cart'&&originalGen!==owners.current)sourceKey=owners.history.get(originalGen);
      const line=owners.sources.get(sourceKey)?.get(rec.lineKey);
      if(!line)continue;
      const slot=JSON.stringify([rec.scene,sourceKey,line.key]);let taken=usedCopies.get(slot);
      if(!taken){taken=new Set();usedCopies.set(slot,taken);}
      if(taken.size>=line.quantity)continue;
      let copy=rec.copy;
      if(!Number.isInteger(copy)||copy<1||copy>line.quantity||taken.has(copy)){
        for(copy=1;taken.has(copy);copy++){}
      }
      taken.add(copy);usedIds.add(rec.uid);
      output.push({uid:rec.uid,scene:rec.scene,sourceKey,lineKey:line.key,itemId:line.id,option:line.option,
        track:rec.track,t:position(rec.t),copy,cartGeneration:sourceKey==='cart'?originalGen:null});
    }
    return output;
  }
  function expose(row) {
    if(!row)return null;
    const {uid,sourceKey,lineKey,itemId,option,track,t,copy}=row;
    return {uid,sourceKey,lineKey,itemId,option,track,t,copy};
  }
  function placedFurniture(scene) {
    if(!scenes.has(scene))return [];
    try{
      const shop=readShopState(),owners=ownership(shop,shop.cart);
      return cleanRows(readRows(localStorage.getItem(storeKey)),owners).filter(r=>r.scene===scene).map(expose);
    }catch{return [];}
  }
  function transact(change,onFailure) {
    try{
      // Re-read the most recent committed cart and placements for every operation. All scenes and a checkout
      // migration are persisted by one localStorage write. A retry preserves unrelated edits already received.
      for(let attempt=0;attempt<3;attempt++){
        const shop=readShopState(),owners=ownership(shop,shop.cart);
        const raw=localStorage.getItem(storeKey),prior=readRows(raw),rows=cleanRows(prior,owners);
        const result=change(rows,owners);
        if(JSON.stringify(rows)===JSON.stringify(prior))return result;
        if(localStorage.getItem(storeKey)!==raw)continue;
        localStorage.setItem(storeKey,JSON.stringify({version:1,rows}));
        return result;
      }
    }catch{}
    if(typeof notice==='function')notice(label('家具配置未能儲存，請再試一次。','Could not save this furniture placement. Please try again.'));
    return onFailure;
  }
  function nextPosition(rows,scene,track) {
    const stops=[0,1,...rows.filter(r=>r.scene===scene&&r.track===track).map(r=>r.t)];
    if(typeof railValue==='function'){const builtIn=railValue(track,scene);if(Number.isFinite(builtIn))stops.push(clamp(builtIn));}
    stops.sort((a,b)=>a-b);
    let best=-1,mid=.5;
    for(let i=1;i<stops.length;i++){const gap=stops[i]-stops[i-1];if(gap>best){best=gap;mid=(stops[i]+stops[i-1])/2;}}
    return position(mid);
  }
  function newUid() {
    const bytes=new Uint8Array(12);crypto.getRandomValues(bytes);
    return 'pf-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  }
  function placePurchased(scene,sourceKey,lineKey,track) {
    if(!scenes.has(scene)||!tracks.has(track))return null;
    return transact((rows,owners)=>{
      const line=owners.sources.get(sourceKey)?.get(lineKey);
      if(!line)return null;
      const siblings=rows.filter(r=>r.scene===scene&&r.sourceKey===sourceKey&&r.lineKey===lineKey);
      if(siblings.length>=line.quantity)return null;
      const taken=new Set(siblings.map(r=>r.copy));let copy=1;while(taken.has(copy))copy++;
      const row={uid:newUid(),scene,sourceKey,lineKey,itemId:line.id,option:line.option,track,
        t:nextPosition(rows,scene,track),copy,cartGeneration:sourceKey==='cart'?owners.current:null};
      rows.push(row);return expose(row);
    },null);
  }
  function updatePlaced(scene,uid,changes) {
    if(!scenes.has(scene)||!changes||typeof changes!=='object')return null;
    if('track' in changes&&!tracks.has(changes.track))return null;
    if('t' in changes&&!Number.isFinite(changes.t))return null;
    return transact(rows=>{
      const rec=rows.find(r=>r.scene===scene&&r.uid===uid);if(!rec)return null;
      if('track' in changes)rec.track=changes.track;
      if('t' in changes)rec.t=position(changes.t);
      return expose(rec);
    },null);
  }
  function removePlaced(scene,uid) {
    if(!scenes.has(scene))return false;
    return transact(rows=>{const i=rows.findIndex(r=>r.scene===scene&&r.uid===uid);if(i<0)return false;rows.splice(i,1);return true;},false);
  }
  function reconcilePurchasedCart() {
    // An unrelated order/cart edit should not create an empty placement store.
    return transact(()=>true,false);
  }
  function moveFurnitureCartToOrder(number,lines,oldGeneration) {
    if(!goodNumber(number)||!Array.isArray(lines)||typeof oldGeneration!=='string')return false;
    // The record of the purchase, including its prior cart generation, is the authority. A later launch can
    // derive exactly the same migration after a crash between the shop and furniture writes.
    return transact((rows,owners)=>owners.history.get(oldGeneration)==='order:'+number,false);
  }
  Object.assign(window,{purchasedSources,purchasedLines,placedFurniture,placePurchased,updatePlaced,removePlaced,
    moveFurnitureCartToOrder,reconcilePurchasedCart});
})();
