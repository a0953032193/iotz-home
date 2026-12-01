'use strict';

const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
let motionChoice = '';
try { motionChoice = localStorage.getItem('iotz-motion-mode') || ''; } catch {}
function motionEnabled() {
  return motionChoice === 'play' || (motionChoice !== 'pause' && !motionMedia.matches);
}
function motionButton() {
  return '<button class="motion-switch" data-a="motion" aria-label="Animate interface" aria-pressed="'+motionEnabled()+'">'+(motionEnabled()?'Pause motion':'Play motion')+'</button>';
}
function syncMotion() {
  document.documentElement.classList.toggle('motion-paused', !motionEnabled());
}
function changeMotion() {
  motionChoice = motionEnabled() ? 'pause' : (motionMedia.matches ? 'play' : '');
  try { localStorage.setItem('iotz-motion-mode',motionChoice); } catch {}
  syncMotion();render();document.querySelector('[data-a="motion"]')?.focus();
}
syncMotion();
motionMedia.addListener(() => { syncMotion(); render(); });
function controlIllustration(system, image) {
  const state = visualReport(system);
  let effect = '';
  if (state.on && !state.unknown) {
    let style = '';
    if (system === 'light') style = '--level:' + (aux.light.value / 100);
    if (system === 'sound') style = '--volume:' + (0.35 + 0.65 * aux.sound.value / 100);
    effect = '<svg class="operation-motion" viewBox="0 0 100 100" data-effect="' + system + '" style="' + style + '" aria-hidden="true" focusable="false">' + alignedInk(system) + '</svg>';
  }
  // Crop only the empty paper margin. Image and illustrated motion share one coordinate system.
  const crop = {
    wind:state.on&&!state.unknown?[1,.96,49,53]:[.95,.69,51,60], light:[1,1,50,50],
    heat:[1,.92,50,55], sound:state.on&&!state.unknown?[.93,.62,48,60]:[.96,.77,47,52],
    water:[1,1,50,50], power:[1,1,50,50]
  }[system];
  const frame='--crop-w:'+crop[0]+';--crop-h:'+crop[1]+';--cx:-'+crop[2]+'%;--cy:-'+crop[3]+'%';
  return '<div class="operation-stage"><div class="operation-frame" style="'+frame+'">' + image + effect + '</div></div>';
}
