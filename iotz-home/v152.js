'use strict';
/* ===== v15.3 · iPad home-screen web app layer ===== */
(function(){
 // Keep the page still while a piece is dragged on the 30 cm grid (iOS Safari otherwise scrolls/bounces).
 const dragging=()=>typeof railGrip!=='undefined'&&railGrip;
 document.addEventListener('touchmove',e=>{if(dragging()||e.target.closest?.('[data-rail-plan],[data-purchase-plan]'))e.preventDefault();},{passive:false});
 document.addEventListener('pointerdown',e=>{if(e.target.closest?.('[data-rail-piece],[data-purchase-uid]'))document.documentElement.classList.add('vg-dragging');},true);
 const end=()=>document.documentElement.classList.remove('vg-dragging');
 ['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,end,true));
 // No pinch / double-tap zoom on the kiosk UI (Safari ignores user-scalable=no in tabs).
 ['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
 let lastTap=0;
 document.addEventListener('touchend',e=>{const now=Date.now();if(now-lastTap<320&&!e.target.closest('input,textarea,select'))e.preventDefault();lastTap=now;},{passive:false});
 document.addEventListener('contextmenu',e=>{if(!e.target.closest('input,textarea'))e.preventDefault();});
 // Standalone flag for styling / diagnostics.
 const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 document.documentElement.classList.toggle('pwa-standalone',standalone);
 // Offline precache.
 if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(r=>{window.__iotzSW=r;}).catch(err=>console.warn('SW',err));});
 }
})();
