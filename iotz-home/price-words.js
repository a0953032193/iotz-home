Object.assign(zhHant, {
  'per m²':'每平方公尺', 'per appliance':'每台', 'per set':'每組','per module':'每組模組',
  'Taiwan retail reference for the listed model. Delivery and service terms follow the retailer.':'所列型號參考台灣通路售價，配送與服務以通路說明為準。',
  'The cited unit includes standard installation. Site extras may apply.':'所列型號的參考售價含標準安裝，特殊施工另計。',
  'Includes basic installation. The decorative door panel is priced separately.':'參考售價含基本安裝，裝飾門板另購。',
  'Equipment price for the listed model. Ductwork is budgeted separately.':'所列型號為設備參考價，風管與現場施工另計。',
  'Exhibition equipment estimate. Confirm the price with the retailer.':'展覽設備概算，實際售價依通路報價。',
  'Economy exterior finish materials per square metre. Frame and installation are separate.':'以每平方公尺的基本外殼面材估算，結構框架與施工另計。',
  'Economy materials and hardware for the selected size. Appliances, delivery and fitting are separate.':'依所選尺寸估算基本板材與五金，家電、運送與安裝另計。'
});
for(const row of Object.values(reviewedModules))zhHant[row.en]=row.zh;
Object.assign(zhHant,{
 'Quote required':'待報價',
 'Selected layout needs a dimensioned component specification before quotation.':'所選尺寸的設備尺度或獨立構件圖待確認，須另行報價。',
 'Budget for the components shown in this size drawing. Appliances, delivery and site works extra.':'依所選尺寸圖另估可配置的櫃體與五金；家電、運輸及現場工程另計。'
});
