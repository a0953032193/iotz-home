'use strict';

function startOpening() {
  const intro=document.getElementById('opening');
  if(!prefs.intro||['#catalogue','#insights'].includes(location.hash)||typeof intro.showModal!=='function')return;
  const skip=intro.querySelector('button');
  const finish=()=>{
    if(intro.open)intro.close();
  };
  const timeout=window.setTimeout(finish,motionEnabled()?3400:1700);
  const reduce=()=>{if(!motionEnabled())finish();};
  intro.addEventListener('close',()=>{
    clearTimeout(timeout);
    motionMedia.removeListener(reduce);
    document.querySelector('.mark').focus({preventScroll:true});
  },{once:true});
  motionMedia.addListener(reduce);
  skip.addEventListener('click',finish,{once:true});
  intro.showModal();
  skip.focus({preventScroll:true});
}
startOpening();
