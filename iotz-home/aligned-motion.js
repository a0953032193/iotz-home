'use strict';
// Geometry is expressed as percentages of the uncropped source image. Each pipe run
// follows its visible centreline; breaks leave hidden sections behind the equipment.
const pipeRuns={
 water:['M34.5 64.5 L41 67.5','M47.4 69.2 L50.3 70.4 Q51.9 71.3 51.9 73.8 V86.7 Q51.9 89.9 54.3 89.4 L93.6 81.6'],
 '03':['M79.6 20.8 L80.9 21.3 Q82.1 21.8 82.1 23.5 V43.4','M81.5 62.0 Q81.5 64.2 78.4 65.2 Q76.7 66.9 74.8 66.3 L66.1 62.6','M66.1 76.2 L71.2 78.6 Q72.3 79.1 73.7 78.4 L79.2 75.1 Q82.0 74.6 82.0 71.9 V68.7'],
 '05':['M20.3 37.2 L28.7 41.1 Q30.1 41.9 30.1 44 V50.8','M41.7 59.0 L46.4 61.1 Q48.0 61.8 48 64 V69.8','M70.0 59.0 L90.7 69.3'],
 '08':['M52.2 45.2 L69.0 37.7 Q70.4 37.0 71.3 37.8 Q72.4 38.4 72.4 40.1 V82.5'],
 '21':['M67.0 59.9 V62.4 Q67.1 63.9 68.1 64.3 L70.0 65.3 Q70.8 65.7 70.8 67.0 V67.6','M52.5 69.5 V47.5 Q52.5 45.4 51.4 44.6','M46.8 41.9 L26.3 32.7 Q25.3 32.3 25.3 34.2']
};
const inkKinds=new Set(['wind','light','heat','sound','power','01','04','10','16','30']);
function alignedInk(id){
 if(inkKinds.has(id)){
  const sideways=id==='sound'||id==='power',reverse=['wind','10','30'].includes(id);
  return '<defs><linearGradient id="ink-gradient" x2="'+(sideways?'1':'0')+'" y2="'+(sideways?'0':'1')+'"><stop stop-color="white" stop-opacity="0"/><stop offset=".55" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><mask maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100" id="ink-mask"><rect width="100" height="100" fill="white" opacity=".12"/><rect class="ink-band '+(sideways?'ink-across':reverse?'ink-rise':'ink-fall')+'" width="'+(sideways?55:100)+'" height="'+(sideways?100:55)+'" fill="url(#ink-gradient)"/></mask></defs>'+
    '<image class="original-ink" href="assets/motion/'+id+'.webp" width="100" height="100" preserveAspectRatio="none" mask="url(#ink-mask)"/>';
 }
 if(id==='media')return '<g class="speaker-beats">'+[0,1,2].map(i=>'<circle cx="'+(34+i*2.8)+'" cy="51" r="0.9" style="--i:'+i+'"/>').join('')+'</g>';
 return '<g class="pipe-flow">'+(pipeRuns[id]||[]).map((d,i)=>'<path class="'+(id==='03'&&i<2?'warm-pipe':'')+'" d="'+d+'"/>').join('')+'</g>';
}
function moduleOverlay(id){
 const [width,height]=id==='media'?[1224,1105]:[1040,1075];
 return svg('<g transform="scale('+width/100+' '+height/100+')">'+alignedInk(id)+'</g>','0 0 '+width+' '+height,'mechanism-paths');
}
