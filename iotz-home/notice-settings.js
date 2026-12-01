'use strict';
Object.assign(zhHant,{'AI notices':'AI 風險提示','Home insights':'AI 風險提示','Integrated home monitoring':'居家狀態整合','Android alerts':'Android 裝置警示','Allow alerts':'啟用通知','Turn off alerts':'關閉通知','Device settings':'系統設定','Request pending':'等待授權','System notifications blocked':'系統已封鎖通知','In-app alerts only':'App 內通報','Foreground notifications on':'前景通知已開啟','Notifications off':'裝置通知已關閉','Disable alert preference':'停用通知偏好'});
function nativeNoticeState(){
 try{return window.IotzNotices?.status()||'unavailable';}catch{return 'unavailable';}
}
function notificationSettings(){
 const status=nativeNoticeState();
 const labels={enabled:'Foreground notifications on',blocked:'System notifications blocked',requesting:'Request pending',off:'Notifications off',unavailable:'In-app alerts only'};
 const button=(action,label)=>'<button type="button" data-native-notice="'+action+'">'+label+'</button>';
 const buttons=status==='enabled'?button('disable','Turn off alerts'):status==='blocked'?button('openSettings','Device settings')+button('disable','Disable alert preference'):status==='off'?button('request','Allow alerts'):'';
 return '<div class="pref-row" data-notice-row><span>Android alerts</span><div class="ai-pref-controls"><small class="ai-pref-status">'+(labels[status]||labels.unavailable)+'</small>'+buttons+'</div></div>';
}
function updateNativeNoticeRow(){
 const row=document.querySelector('#settings [data-notice-row]');
 if(!row)return;
 row.outerHTML=notificationSettings();localize(document.querySelector('#settings [data-notice-row]'));
}
window.addEventListener('iotz-notice-status',updateNativeNoticeRow);
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-native-notice]');if(!button)return;
 const method=button.dataset.nativeNotice;
 if(['request','disable','openSettings'].includes(method)){try{window.IotzNotices?.[method]();}finally{updateNativeNoticeRow();}}
});