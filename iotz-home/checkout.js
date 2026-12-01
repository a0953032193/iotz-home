'use strict';

const shopStorageKey = 'iotz-shop-v1';
const legacySelectionKey = 'iotz-selection-list';
let shopState, shopStage = 'browse', orderReview = null, selectedOrderNumber = '', shopBusy = false, pendingShopEdits = 0;

function emptyShop() {
 return {version:1, revision:0, cartGeneration:'initial', cart:{}, orders:[]};
}
function readShopState() {
 const raw = localStorage.getItem(shopStorageKey);
 if (raw === null) {
  const state = emptyShop();
  const old = JSON.parse(localStorage.getItem(legacySelectionKey) || '{}');
  if (old && typeof old === 'object' && !Array.isArray(old)) state.cart = {...old};
  return state;
 }
 const state = JSON.parse(raw);
 if (!state || state.version !== 1 || !Number.isInteger(state.revision) ||
     !state.cart || typeof state.cart !== 'object' || Array.isArray(state.cart) || !Array.isArray(state.orders)) {
  throw new Error('Unreadable local order data');
 }
 if(!state.cartGeneration)state.cartGeneration='initial';
 return state;
}
try { shopState = readShopState(); } catch { shopState = emptyShop(); }
let selection = shopState.cart;
const pendingQuantities = [];
let checkoutAfterSave = false;
function applyDelta(cart,key,delta) {
 const previous=Math.max(0,Math.min(99,Number(cart[key])||0));
 const next=Math.max(0,Math.min(99,previous+delta));
 if (next) cart[key]=next;
 else delete cart[key];
 return next!==previous;
}
function updateVisibleSelection() {
 selection={...shopState.cart};
 for (const {key,delta} of pendingQuantities) applyDelta(selection,key,delta);
}
function adoptShopState(state) { shopState=state;updateVisibleSelection(); }
const selectionKey = (id,view) => id+'@'+(/^\d/.test(view)?view:'base');
const qty = (id,view) => Math.max(0,Math.min(99,Number(selection[selectionKey(id,view)]) || 0));
const moneyTwd = number => number===null?displayText('Quote required'):'NT$'+new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(number);
function shopEscape(value) {
 return String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function priceFor(item, view) {
 const spec=furnitureModuleInfo(item,view);
 const label=spec && spec.nativeLabel!=='base'?spec.nativeLabel:view;
 const n=catalogPrice(item,label==='base'?item.views[0][0]:label);
 if (n===null)return null;
 if (!Number.isSafeInteger(n) || n<0) throw new Error('Invalid catalogue price');
 return n;
}
function recoverPurchasedOrderLayouts(){
 if(typeof window.moveFurnitureCartToOrder!=='function')return;
 // Order and cart generation are committed in the same write. A reload between
 // that write and the layout move can repeat these idempotent handoffs safely.
 for(const order of shopState.orders){
  if(order.cartGeneration && order.lines.some(line=>catalogItems.find(item=>item.id===line.id)?.cat==='Functional modules')){
   window.moveFurnitureCartToOrder(order.number,order.lines,order.cartGeneration);
  }
 }
}
function reconcileShopFurniture(completedOrder){
 try{
  if(completedOrder)window.moveFurnitureCartToOrder?.(completedOrder.number,completedOrder.lines,completedOrder.cartGeneration);
  window.reconcilePurchasedCart?.();
 }catch{
  // The paid snapshot contains the source identity and allows layout recovery
  // on the next open even if local layout storage was temporarily unavailable.
 }
}
function arrangeShopFurniture(sourceKey,lineKey=''){
 if(typeof window.openPurchasedFurniture!=='function')return;
 if(sourceKey.startsWith('order:')){
  const order=shopState.orders.find(x=>x.number===sourceKey.slice(6));
  if(order?.cartGeneration){
   try{window.moveFurnitureCartToOrder?.(order.number,order.lines,order.cartGeneration);}catch{}
  }
 }
 window.openPurchasedFurniture(sourceKey,lineKey || undefined);
}
function shopArrangeButton(sourceKey,line,allLines){
 if(!sourceKey)return '';
 const eligible=line?catalogItems.some(p=>p.id===line.id&&p.cat==='Functional modules'):allLines.some(row=>catalogItems.some(p=>p.id===row.id&&p.cat==='Functional modules'));
 if(!eligible)return '';
 return '<button class="secondary '+(line?'shop-locate':'shop-arrange')+'" data-shop-arrange="'+shopEscape(sourceKey)+'"'+
  (line?' data-furniture-line="'+shopEscape(line.key)+'"':'')+'>'+(line?'Locate furniture':'Arrange furniture')+'</button>';
}

function shopLines(cart) {
 const result=[];
 for (const [key, quantity] of Object.entries(cart)) {
  const [id,option]=key.split('@'), item=catalogItems.find(p=>p.id===id);
  if (!item || !Number.isInteger(quantity) || quantity<=0) continue;
  if (option!=='base' && !item.views.some(([name])=>name===option)) continue;
  const unitPrice=priceFor(item,option);
  const module=furnitureModuleInfo(item,option);
  result.push({key,id,option,en:item.en,zh:item.zh,unit:catalogPriceUnit(item),...(module?{module}:{}),
    quantity,unitPrice,subtotal:unitPrice===null?null:unitPrice*quantity});
 }
 return result;
}
const sumLines = lines => lines.some(line=>line.subtotal===null)?null:lines.reduce((sum,line)=>sum+line.subtotal,0);
function newOrderNumber() {
 const date=new Date();
 const day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('');
 const bytes=new Uint8Array(6);
 crypto.getRandomValues(bytes);
 return 'IOTZ-'+day+'-'+Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function refreshShop() { if (typeof page!=='undefined' && page==='catalogue') render(); }
function shopMessage(msg) { notice(msg); }

// Cart and order history share a single atomic localStorage write. The prior
// version's key stays readable until the new store has been written successfully.
function editShop(mutate,onSuccess,optimisticEdit=null) {
 pendingShopEdits++;
 shopBusy=true;
 const finish=()=>{
  if (optimisticEdit) pendingQuantities.splice(pendingQuantities.indexOf(optimisticEdit),1);
  updateVisibleSelection();
  shopBusy=--pendingShopEdits>0;
  refreshShop();
  if (!shopBusy && checkoutAfterSave) {
   checkoutAfterSave=false;
   if (shopStage==='cart') beginCheckout();
  }
 };
 const run=()=>{
  try {
   const state=readShopState();
   const result=mutate(state);
   if (result.changed) {
    state.revision+=1;
    localStorage.setItem(shopStorageKey,JSON.stringify(state));
   }
   adoptShopState(state);
   if(result.changed)reconcileShopFurniture(result.number?state.orders.find(o=>o.number===result.number):null);
   onSuccess(result);
  } catch {
   checkoutAfterSave=false;
   shopMessage('Could not save on this device. Your selection is still in the list.');
  } finally {
   finish();
  }
 };
 // Web Locks serializes edits between browsing contexts on supporting WebViews.
 if (navigator.locks && navigator.locks.request) {
  navigator.locks.request(shopStorageKey,run).catch(()=>{checkoutAfterSave=false;shopMessage('Local storage is unavailable.');finish();});
 } else run();
}
function changeQty(id,view,delta,adding=false) {
 const key=selectionKey(id,view);
 const pending={key,delta};
 pendingQuantities.push(pending);
 updateVisibleSelection();
 refreshShop();
 editShop(state=>({changed:applyDelta(state.cart,key,delta)}), result=>{
  orderReview=null;
  if (adding) shopMessage(result.changed?'Added to selection':'Maximum quantity reached.');
 },pending);
}
function beginCheckout() {
 if (shopBusy) { checkoutAfterSave=true; return; }
 const lines=shopLines(selection);
 if (!lines.length) return;
 orderReview={number:newOrderNumber(),revision:shopState.revision,lines};
 shopStage='review';refreshShop();
}
function confirmShopOrder() {
 if (shopStage!=='review' || !orderReview || shopBusy) return;
 const review=orderReview;
 editShop(state=>{
  const existing=state.orders.find(order=>order.number===review.number);
  if (existing) return {changed:false,number:existing.number};
  const lines=shopLines(state.cart);
  if (!lines.length || state.revision!==review.revision || JSON.stringify(lines)!==JSON.stringify(review.lines)) {
   return {changed:false,conflict:true};
  }
  state.orders.unshift({number:review.number,created:new Date().toISOString(),currency:'TWD',cartGeneration:state.cartGeneration,lines,total:sumLines(lines)});
  state.cartGeneration='after:'+review.number;
  for (const {key} of lines) delete state.cart[key];
  return {changed:true,number:review.number};
 }, result=>{
  orderReview=null;
  if (result.conflict) {
   shopStage='cart';shopMessage('Your list changed. Please review it again.');
   return;
  }
  selectedOrderNumber=result.number;
  shopStage='receipt';shopMessage('Order saved on this device.');
 });
}
window.addEventListener('storage', event=>{
 if (event.key!==shopStorageKey && event.key!==null) return;
 try { adoptShopState(readShopState()); recoverPurchasedOrderLayouts(); reconcileShopFurniture(); } catch { return; }
 refreshShop();
});
window.addEventListener('DOMContentLoaded',()=>{try{recoverPurchasedOrderLayouts();reconcileShopFurniture();}catch{}});
function dateOfOrder(value) {
 return new Intl.DateTimeFormat(prefs.lang==='en'?'en-GB':'zh-TW',
  {year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(value));
}
function orderLineMarkup(line,editable,sourceKey='') {
 const item=catalogItems.find(x=>x.id===line.id);
 const key=shopEscape(line.key), quantity=Number(line.quantity);
 const parts=editable && item?'<button class="shop-product-link" data-cart-product="'+key+'"><img src="'+shopEscape(item.views[0][1])+'" alt=""><span>'+shopEscape(line.en)+'</span></button>':'<span class="shop-order-product">'+shopEscape(line.en)+'</span>';
 const module=line.module || furnitureModuleInfo(item,line.option);
 const spec=module?furnitureOptionLabel(module):(line.option==='base'?'':line.option);
 const option=spec?'<small class="shop-option">'+shopEscape(spec)+'</small>':'';
 const locate=shopArrangeButton(sourceKey,line);
 const stepper=editable?'<span class="quantity-control"><button class="secondary" data-cart-key="'+key+'" data-delta="-1" aria-label="Remove one">−</button><b>'+quantity+'</b><button class="secondary" data-cart-key="'+key+'" data-delta="1" aria-label="Add one" '+(quantity>=99?'disabled':'')+'>+</button></span>':'<span class="shop-quantity"><span>Quantity</span> '+quantity+'</span>';
 return '<div class="list-item shop-line"><div class="shop-line-name">'+parts+option+locate+'</div>'+
  '<small class="shop-line-price"><span>'+moneyTwd(line.unitPrice)+'</span> <span>'+shopEscape(line.unit)+'</span></small>'+
  stepper+'<span class="shop-subtotal"><small>Subtotal</small><strong>'+moneyTwd(line.subtotal)+'</strong></span></div>';
}
const offlineShopNote = () => '<p class="shop-offline">Exhibition checkout saves the order on this device. No payment or shipment is arranged.</p>';
function orderTotal(total) {
 return '<div class="shop-total"><span>Estimated total</span><strong data-literal>'+moneyTwd(total)+'</strong></div>';
}
function cartContent() {
 const lines=shopLines(selection);
 return (lines.length?lines.map(line=>orderLineMarkup(line,true,'cart')).join(''):'<p class="shop-empty">Your list is empty.</p>')+
  orderTotal(sumLines(lines))+offlineShopNote()+'<div class="shop-controls"><button class="primary" data-shop-review '+(!lines.length?'disabled':'')+'>Review order</button>'+shopArrangeButton('cart',null,lines)+'</div>';
}
function reviewContent() {
 const lines=orderReview?.lines || [];
 return lines.map(line=>orderLineMarkup(line,false)).join('')+orderTotal(sumLines(lines))+offlineShopNote()+
  '<div class="shop-controls"><button class="secondary" data-shop-edit>Edit selection</button><button class="primary" data-shop-confirm '+(!lines.length?'disabled':'')+'>Confirm offline order</button></div>';
}
function orderHistory() {
 if (!shopState.orders.length) return '<p class="shop-empty">No saved orders on this device.</p>';
 return '<div class="shop-orders">'+shopState.orders.map(order=>'<button class="shop-order-row" data-shop-order="'+shopEscape(order.number)+'"><strong data-literal>'+shopEscape(order.number)+'</strong><time data-literal>'+shopEscape(dateOfOrder(order.created))+'</time><b data-literal>'+moneyTwd(order.total)+'</b></button>').join('')+'</div>';
}
function orderReceipt() {
 const order=shopState.orders.find(o=>o.number===selectedOrderNumber);
 if (!order) return '<p>No saved orders on this device.</p>';
 return '<div class="receipt-id"><strong data-literal>'+shopEscape(order.number)+'</strong><time data-literal>'+shopEscape(dateOfOrder(order.created))+'</time></div>'+
  order.lines.map(line=>orderLineMarkup(line,false,'order:'+order.number)).join('')+orderTotal(order.total)+offlineShopNote()+shopArrangeButton('order:'+order.number,null,order.lines)+
  '<button class="secondary" data-shop-history>View saved orders</button>';
}
