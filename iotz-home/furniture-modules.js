'use strict';
// Original width / height / depth in cm, from S03_55套機能清單.csv and generation-log-L.json.
const originalFurnitureDimensions={
  "A-S03-01":[240, 270, 30],
  "A-S03-02":[240, 270, 60],
  "A-S03-03":[240, 270, 45],
  "A-S03-04":[240, 270, 45],
  "A-S03-05":[240, 270, 60],
  "B-S03-01":[240, 270, 75],
  "B-S03-02":[240, 270, 45],
  "B-S03-03":[240, 270, 35],
  "B-S03-04":[240, 270, 45],
  "B-S03-05":[240, 270, 65],
  "C-S03-01":[240, 270, 45],
  "C-S03-02":[240, 270, 45],
  "C-S03-03":[240, 270, 60],
  "C-S03-04":[240, 270, 60],
  "C-S03-05":[240, 270, 60],
  "D-S03-01":[240, 270, 75],
  "D-S03-02":[240, 270, 65],
  "D-S03-03":[240, 270, 65],
  "D-S03-04":[240, 270, 65],
  "D-S03-05":[240, 270, 60],
  "E-S03-01":[240, 270, 60],
  "E-S03-02":[240, 270, 30],
  "E-S03-03":[240, 270, 30],
  "E-S03-04":[240, 270, 45],
  "E-S03-05":[240, 270, 30],
  "F-S03-01":[240, 270, 65],
  "F-S03-02":[240, 270, 65],
  "F-S03-03":[240, 270, 35],
  "F-S03-04":[240, 270, 30],
  "F-S03-05":[240, 270, 65],
  "G-S03-01":[240, 270, 45],
  "G-S03-02":[240, 270, 60],
  "G-S03-03":[240, 270, 30],
  "G-S03-04":[240, 270, 45],
  "G-S03-05":[240, 270, 45],
  "H-S03-01":[240, 270, 75],
  "H-S03-02":[240, 270, 60],
  "H-S03-03":[240, 270, 45],
  "H-S03-04":[240, 270, 60],
  "H-S03-05":[240, 270, 45],
  "I-S03-01":[240, 270, 75],
  "I-S03-02":[240, 270, 60],
  "I-S03-03":[240, 270, 45],
  "I-S03-04":[240, 270, 45],
  "I-S03-05":[240, 270, 75],
  "J-S03-01":[240, 270, 65],
  "J-S03-02":[240, 270, 60],
  "J-S03-03":[240, 270, 35],
  "J-S03-04":[240, 270, 60],
  "J-S03-05":[240, 270, 60],
  "K-S03-01":[240, 270, 45],
  "K-S03-02":[240, 270, 65],
  "K-S03-03":[240, 270, 60],
  "K-S03-04":[240, 270, 65],
  "K-S03-05":[240, 270, 65],
  "L-S03-01":[240, 180, 65],
  "L-S03-02":[240, 120, 60],
  "L-S03-03":[240, 180, 60],
  "L-S03-04":[240, 120, 60],
  "L-S03-05":[240, 150, 60],
  "L-S03-06":[240, 120, 90],
  "L-S03-07":[240, 180, 60],
  "L-S03-08":[240, 180, 60],
  "L-S03-09":[240, 90, 60],
  "L-S03-10":[240, 150, 60]
};
const furnitureFractions=['1/1','1/2','1/4','1/8'];
const furnitureDims={'1/1':[240,270],'1/2':[120,270],'1/4':[60,270],'1/8':[30,120]};
function furnitureModuleOptions(item){
 if(!item || item.cat!=='Functional modules')return [];
 if(item.id.startsWith('CAB-')){
  const [nativeLabel]=item.views[0];
  return [{kind:'cabinet',fraction:null,widthCm:30,heightCm:180,depthCm:item.id==='CAB-02'?60:45,
   layoutWidthCm:30,nativeLabel,viewIndex:0,assumed:false}];
 }
 const [widthCm,heightCm,depthCm]=originalFurnitureDimensions[item.id];
 const full=widthCm===240 && heightCm===270;
 const declaredFull=item.views.findIndex(([name])=>/^240\s*[×x]\s*270\s*cm$/i.test(name));
 const original={kind:full?'module':'original',fraction:full?'1/1':null,widthCm,heightCm,depthCm,layoutWidthCm:widthCm,
  nativeLabel:declaredFull>=0?item.views[declaredFull][0]:'base',viewIndex:0,assumed:false};
 const sizes=[original];
 for(const fraction of furnitureFractions.slice(1)){
  const [width,height]=furnitureDims[fraction];
  const viewIndex=item.views.findIndex(([label])=>new RegExp('^'+width+'\\s*[×x]\\s*'+height+'\\s*cm$','i').test(label));
  if(viewIndex<0)continue;
  sizes.push({kind:'module',fraction,widthCm:width,heightCm:height,depthCm,layoutWidthCm:width,
   nativeLabel:item.views[viewIndex][0],viewIndex,assumed:fraction==='1/8',depthFromBase:true});
 }
 return sizes;
}
function furnitureModuleInfo(item,option='base'){
 const options=furnitureModuleOptions(item);
 if(!options.length)return null;
 if(!option || option==='base' || (!/^\d/.test(option) && !option.startsWith('module:') && option!=='cabinet'))return options[0];
 if(option==='cabinet')return options.find(x=>x.kind==='cabinet')||null;
 if(option.startsWith('module:'))return options.find(x=>x.fraction===option.slice(7))||null;
 if(furnitureFractions.includes(option))return options.find(x=>x.fraction===option)||null;
 return options.find(x=>x.nativeLabel===option)||null;
}
function furnitureOptionKey(info){return info?.fraction?'module:'+info.fraction:info?.kind==='cabinet'?'cabinet':'base';}
function furnitureOptionLabel(info){
 if(!info)return '';
 const dimensions=info.widthCm+' × '+info.heightCm+(info.depthCm?' × '+info.depthCm:'')+' cm';
 return (info.fraction?info.fraction+' · ':'')+dimensions;
}
function furnitureFitsFilter(item,filter){
 if(!filter)return true;
 return furnitureModuleOptions(item).some(o=>o.fraction===filter || o.kind===filter);
}
