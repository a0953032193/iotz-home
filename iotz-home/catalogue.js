'use strict';
const categoryNames=['Functional modules','Environmental systems','Building skins','Panasonic appliances'];
let catalogCategory='Functional modules', catalogQuery='', catalogLimit=16;
let productId=catalogItems[0].id, viewIndex=0;
const product=()=>catalogItems.find(item=>item.id===productId);
// The image and moving geometry share the board's original drawing coordinates.
function registeredCycleOverlay(id) {
 return catalogCycleOverlay(id)
   .replace(/^<svg[^>]*>/, '<g class="catalog-cycle-overlay">').replace(/<\/svg>$/, '</g>');
}
function catalogArt(item, index, placement) {
 const src = item.views[index][1];
 const box = catalogCycleCrops[item.id];
 const detail = placement === 'detail';
 if (!box || index !== 0) {
   return '<img '+(detail?'class="cat-main"':'loading="lazy"')+' src="'+src+'" alt="'+(detail?item.en:'')+'">';
 }
 const [x,y,w,h] = box;
 const svg = registeredCycleOverlay(item.id);
 const label = placement==='card'?'aria-hidden="true"':'role="img" aria-label="'+item.en+'"';
 return '<svg class="catalog-cycle-stage '+(detail?'cat-main':'')+'" '+label+
   ' data-cycle-id="'+item.id+'" viewBox="'+box.join(' ')+'" preserveAspectRatio="xMidYMid meet">'+
   '<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" href="'+src+'" preserveAspectRatio="none"/>'+svg+'</svg>';
}
let moduleFilter='',selectedModule='base';
function activeFurnitureInfo(item){
 return furnitureModuleInfo(item,selectedModule) || furnitureModuleInfo(item);
}
function chooseShopProduct(id,option){
 productId=id;
 const item=product();
 const requested=option || (moduleFilter && furnitureFitsFilter(item,moduleFilter)?moduleFilter:'base');
 const info=furnitureModuleInfo(item,requested) || furnitureModuleInfo(item);
 selectedModule=info?furnitureOptionKey(info):'base';
 viewIndex=info?.viewIndex ?? Math.max(0,item.views.findIndex(([label])=>label===requested));
}
function shopModuleOptions(item,info){
 if(!info)return '';
 const choices=furnitureModuleOptions(item);
 const name=spec=>spec.kind==='cabinet'?'Low cabinet':spec.fraction || 'Original drawing';
 const buttons=choices.map(spec=>'<button data-furniture-spec="'+furnitureOptionKey(spec)+'" aria-pressed="'+(furnitureOptionKey(spec)===selectedModule || (selectedModule==='base'&&info.nativeLabel===spec.nativeLabel))+'">'+name(spec)+'</button>');
 const note=info.assumed?'The 30 × 120 cm layout uses the full-width illustration.':info.depthFromBase?'Planning depth uses the original casework.':'';
 return '<div class="shop-module-options"><div role="group" aria-label="Furniture size"><b>Size</b>'+buttons.join('')+'</div>'+
  '<small><span>W × H × D</span> · '+shopEscape(furnitureOptionLabel(info))+'</small>'+(note?'<small>'+note+'</small>':'')+'</div>';
}
function shopModuleFilters(){
 if(catalogCategory!=='Functional modules')return '';
 const filters=[['','All sizes'],...furnitureFractions.map(f=>[f,f]),['cabinet','Low cabinets'],['original','Other original sizes']];
 return '<div class="shop-module-filter" role="group" aria-label="Filter by furniture size">'+filters.map(([id,title])=>'<button data-module-filter="'+id+'" aria-pressed="'+(id===moduleFilter)+'">'+title+'</button>').join('')+'</div>';
}
function imageTabs(item,info){
 const all=item.views.map(([name],i)=>({name,i}));
 const views=info?all.filter(({name,i})=>!/^\d/.test(name) || (i===info.viewIndex && (i===0 || item.views[i][1]!==item.views[0][1]))):all;
 return views.map(({name,i})=>'<button aria-pressed="'+(viewIndex===i || (i===0 && info && item.views[viewIndex][1]===item.views[0][1]))+'" data-cat-view="'+i+'">'+(info && /^\d/.test(name)?'Size drawing':shopEscape(name))+'</button>').join('');
}

function priceTag(item,view,unit=false) {
 const str='<span class="shop-amount" data-literal>'+moneyTwd(priceFor(item,view))+'</span>';
 if(priceFor(item,view)===null)return str;
 return '<span class="shop-estimate"><span>About</span> '+str+(unit?' <small>'+shopEscape(catalogPriceUnit(item))+'</small>':'')+'</span>';
}
function productFigure(){
 const p=product(),[label]=p.views[viewIndex],info=activeFurnitureInfo(p);
 const ref=typeof catalogPriceSource==='function'?catalogPriceSource(p):null;
 const modelRef=ref?.model?'<small><span>Reference model</span> <span data-literal>'+shopEscape(ref.model)+'</span></small>':'';
 const merchant=ref?.label?'<span data-literal>'+shopEscape(ref.label)+'</span>':'<span>Price reference</span>';
 const priceRef=ref ? modelRef+(/^https:\/\//.test(ref.url)?'<a href="'+shopEscape(ref.url)+'" rel="noopener">'+merchant+'</a>':merchant) : '';
 const actions=['browse','cart'].includes(shopStage)?'<button class="primary" data-add-item>Add to list</button>':'';
 return '<div class="catalog-figure '+(p.application?'with-application':'')+'"><div class="figure-head shop-figure-head"><div><span class="eyebrow">'+shopEscape(p.id)+(p.model?' · '+shopEscape(p.model):'')+'</span><h2>'+shopEscape(p.en)+'</h2></div><div class="shop-figure-price"><small>Estimated price</small>'+priceTag(p,info?info.nativeLabel:label,true)+'</div></div>'+
  catalogArt(p,viewIndex,'detail')+'<div class="shop-art-tools">'+shopModuleOptions(p,info)+'<div class="art-tabs">'+imageTabs(p,info)+'</div></div>'+
  (p.application?'<div class="equipment-note"><span>Project application</span> · <b>'+shopEscape(p.application)+'</b></div>':'')+
  '<div class="shop-actions">'+actions+(p.url?'<a class="secondary" href="'+shopEscape(p.url)+'" rel="noopener">Official product page</a>':'')+
  '<details class="price-basis"><summary>Price basis</summary><div><span>'+shopEscape(catalogPriceNote(p,info))+'</span>'+priceRef+'</div></details></div></div>';
}
function catalogCards(){
 const q=catalogQuery.toLowerCase().trim();
 const list=catalogItems.filter(p=>(catalogCategory==='All options'||p.cat===catalogCategory)&&(!moduleFilter||catalogCategory!=='Functional modules'||furnitureFitsFilter(p,moduleFilter))&&[p.zh,p.en,p.id,p.model].join(' ').toLowerCase().includes(q));
 const cards=list.slice(0,catalogLimit).map(p=>{const spec=furnitureModuleInfo(p,moduleFilter||'base');return '<button class="product-card" data-cat-id="'+p.id+'" aria-pressed="'+(p.id===productId)+'">'+catalogArt(p,spec?.viewIndex||0,'card')+'<small>'+p.id+'</small><b>'+shopEscape(p.en)+'</b>'+(p.model?'<small>'+shopEscape(p.model)+'</small>':'')+priceTag(p,spec?spec.nativeLabel:p.views[0][0],true)+'</button>';});
 return '<div class="catalog-count">'+list.length+' items</div><div class="catalog-grid">'+cards.join('')+'</div>'+(!list.length?'<p>No matching options.</p>':'')+(list.length>catalogLimit?'<button class="secondary" data-cat-more>Show more</button>':'');
}
function catalogue(){
 const names={browse:'Project options',cart:'Selection list',review:'Order review',history:'Saved orders',receipt:'Order details'};
 const button=(attr,title)=>'<button class="secondary" '+attr+'>'+title+'</button>';
 let nav=shopStage==='browse'?button('data-cart-toggle','Review list'):button(shopStage==='cart'?'data-cart-toggle':'data-shop-browse','Back to catalogue');
 if(shopStage==='browse'||shopStage==='cart') nav+=button('data-shop-history','Saved orders');
 const header='<div class="feature-head"><h2 class="section-title">'+names[shopStage]+'</h2><div class="shop-controls">'+nav+'</div></div>';
 if(shopStage==='cart')return header+cartContent();
 if(shopStage==='review')return header+reviewContent();
 if(shopStage==='history')return header+orderHistory();
 if(shopStage==='receipt')return header+orderReceipt();
 const filters=['All options',...categoryNames].map(k=>'<button class="pick" data-cat-group="'+k+'" aria-pressed="'+(catalogCategory===k)+'">'+(k==='Environmental systems'?'Environmental modules':k)+'</button>');
 return header+'<div class="cat-filters">'+filters.join('')+'</div>'+shopModuleFilters()+'<label class="cat-search"><span>Search</span><input id="cat-search" type="search" placeholder="Search options"></label><div id="cat-results">'+catalogCards()+'</div><a class="btn-link" href="https://pstw.panasonic.com.tw/shop" rel="noopener">Official store</a>';
}
document.addEventListener('input',e=>{if(e.target.id==='cat-search'){catalogQuery=e.target.value;catalogLimit=16;$('cat-results').innerHTML=catalogCards();localize($('cat-results'));}});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled||page!=='catalogue')return;const d=b.dataset;
 if('catId' in d || 'cartProduct' in d) {
  const [id,option]=(d.cartProduct||d.catId).split('@');chooseShopProduct(id,option);
  render();return;
 }
 if('shopArrange' in d){arrangeShopFurniture(d.shopArrange,d.furnitureLine);return;}
 if('addItem' in d){
  const current=product(),info=activeFurnitureInfo(current);
  let option=info?info.nativeLabel:current.views[viewIndex][0];
  // Legacy perspective purchases of the documented full-width body used the base key.
  if(info?.fraction==='1/1' && qty(productId,'base') && !qty(productId,option))option='base';
  changeQty(productId,option,1,true);return;
 }
 if('cartKey' in d){const [id,option]=d.cartKey.split('@');changeQty(id,option,Number(d.delta));return;}
 if('shopReview' in d){beginCheckout();return;}
 if('shopConfirm' in d){confirmShopOrder();return;}
 if('furnitureSpec' in d){chooseShopProduct(productId,d.furnitureSpec);}
 else if('moduleFilter' in d){moduleFilter=d.moduleFilter;catalogLimit=16;const first=catalogItems.find(p=>p.cat==='Functional modules' && furnitureFitsFilter(p,moduleFilter));if(first)chooseShopProduct(first.id);}
 else if('catView' in d) viewIndex=Number(d.catView);
 else if('catGroup' in d){catalogCategory=d.catGroup;moduleFilter='';catalogLimit=16;const first=catalogItems.find(p=>catalogCategory==='All options'||p.cat===catalogCategory);if(first)chooseShopProduct(first.id);}
 else if('catMore' in d) catalogLimit+=24;
 else if('shopHistory' in d) shopStage='history';
 else if('shopBrowse' in d){orderReview=null;shopStage='browse';}
 else if('shopEdit' in d){orderReview=null;shopStage='cart';}
 else if('cartToggle' in d){orderReview=null;shopStage=shopStage==='browse'?'cart':'browse';}
 else if('shopOrder' in d){selectedOrderNumber=d.shopOrder;shopStage='receipt';}
 else return;
 render();
});
