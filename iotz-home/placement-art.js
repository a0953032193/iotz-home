const placementArt = {"CAB-01":{"cabinet":"CAB-01--eighth.webp"},"CAB-02":{"cabinet":"CAB-02--eighth.webp"},"CAB-03":{"cabinet":"CAB-03--eighth.webp"},"CAB-04":{"cabinet":"CAB-04--eighth.webp"},"A-S03-02":{"1/2":"A-S03-02--half.webp","1/4":"A-S03-02--quarter.webp"},"A-S03-03":{"1/1":"A-S03-03--full.webp","1/2":"A-S03-03--half.webp","1/4":"A-S03-03--quarter.webp"},"A-S03-05":{"1/1":"A-S03-05--full.webp"},"B-S03-02":{"1/1":"B-S03-02--full.webp"},"D-S03-04":{"1/2":"D-S03-04--half.webp","1/4":"D-S03-04--quarter.webp"},"E-S03-03":{"1/2":"E-S03-03--half.webp","1/4":"E-S03-03--quarter.webp"},"F-S03-04":{"1/1":"F-S03-04--full.webp"},"H-S03-05":{"1/1":"H-S03-05--full.webp","1/2":"H-S03-05--half.webp","1/4":"H-S03-05--quarter.webp"},"I-S03-01":{"1/1":"I-S03-01--full.webp"}};

function purchasePlanAsset(id,option){
 const item=catalogItems.find(p=>p.id===id);
 const spec=item && furnitureModuleInfo(item,option);
 const file=spec && placementArt[id]?.[spec.fraction || spec.kind];
 return file?'assets/placement/'+file:'';
}
