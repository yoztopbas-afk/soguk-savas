// Dört stratejik hazine kullanımı; taslak ve tahmin yalnız arayüz belleğinde tutulur.
(function(){
  'use strict';
  var U=CW.UI,H=U.H,E=CW.esc,Ec=CW.Economy;
  function draft(){return U.treasuryDraft||(U.treasuryDraft={kind:'invest',target:'consumer',amount:1,debt:''});}
  function spec(){var d=draft();return {kind:d.kind,target:d.target,amount:d.amount,debt:d.debt||undefined};}
  function clear(){U.treasuryForecast=null;U.treasuryReviewed=null;}
  function money(v){return CW.fmt(v,2)+' mlr ₽';}
  U.treasuryPanel=function(s){
    var info=Ec.treasuryInfo(s),d=draft(),q=Ec.treasuryQuote(s,spec()),review=U.treasuryReviewed;
    var h='<h3>Hazine ve Bütçe Fazlası</h3><p class="small muted">Bütçe dengesi bir akıştır; yalnız birikmiş ve yükümlülüklerden sonra kullanılabilir ruble harcanır. Döviz ayrı kaynaktır.</p>';
    h+='<div class="grid3">'+U.kpi('Yıllık bütçe dengesi',money(info.annual))+U.kpi('Aylık tahmini denge',money(info.monthly))+U.kpi('Birikmiş hazine',money(info.cash))+U.kpi('Yaklaşan anapara / ay',money(info.principal))+U.kpi('Anapara ve açık için ayrılan',money(info.reserved))+U.kpi('Şimdi kullanılabilir',money(info.available))+'</div>';
    h+='<label class="f">Hazineyi kullan</label><select id="treasuryKind" data-c="treasuryField" data-k="kind">'+Object.keys(Ec.TREASURY_NAMES).map(function(k){return '<option value="'+k+'"'+(d.kind===k?' selected':'')+'>'+E(Ec.TREASURY_NAMES[k])+'</option>';}).join('')+'</select>';
    if(d.kind==='invest'||d.kind==='welfare'){
      var targets=d.kind==='invest'?CW.SECTOR_NAMES:{consumer:'Tüketim malları kapasitesi',housing:'Konut kapasitesi',distribution:'Gıda ve mal dağıtım altyapısı',services:'Geçici eğitim/sağlık hizmet desteği'};
      h+='<label class="f">Gerçek uygulama kanalı</label><select id="treasuryTarget" data-c="treasuryField" data-k="target">'+Object.keys(targets).map(function(k){return '<option value="'+k+'"'+(d.target===k?' selected':'')+'>'+E(targets[k])+'</option>';}).join('')+'</select>';
    }
    if(d.kind==='repay')h+='<label class="f">İç borç kalemi</label><select id="treasuryDebt" data-c="treasuryField" data-k="debt"><option value="">Yüksek faizli borçlardan başlayarak</option>'+s.econ.debt.filter(function(x){return x.kind==='dom';}).map(function(x){return '<option value="'+E(x.id)+'"'+(d.debt===x.id?' selected':'')+'>'+E(x.lender||'İç tahvil')+' · '+money(x.principal)+' · '+CW.pct(x.rate)+'</option>';}).join('')+'</select><p class="small muted">Dış borç burada ödenmez; Borç ve döviz ekranındaki döviz kaynağı kullanılır.</p>';
    if(d.kind==='reform')h+='<p class="small">Mevcut fiyat reformunun geçiş dönemine ayrılmış, kapasiteyle sınırlı geçici hizmet desteği. Reformun siyasi onayı ve geçiş şoku korunur.</p>';
    h+='<div class="row"><label>Tutar (milyar ₽) <input id="treasuryAmount" type="number" min="0.01" step="0.1" value="'+(isFinite(d.amount)?d.amount:'')+'" data-c="treasuryField" data-k="amount" style="width:110px"></label>'+U.btn('Etkileri önizle','treasuryPreview',{},q.ok?null:q.msg,'sm sec')+'</div>';
    if(!q.ok)h+='<p class="neg small" id="treasuryReason">'+E(q.msg)+'</p>';
    if(review){
      var x=review.quote;
      h+='<div class="card" id="treasuryPreview"><b>Uygulamadan önce</b><dl><dt>Ayrılacak / ödenecek</dt><dd>'+money(x.amount)+'</dd><dt>Kalan hazine</dt><dd>'+money(x.remainingTreasury)+'</dd><dt>Ekonomik etki</dt><dd>'+E(x.effect)+'</dd><dt>Süre</dt><dd>'+(x.months?x.months+' nominal uygulama ayı; bugünkü kapasiteyle yaklaşık '+Math.ceil(x.months/CW.Cap.speed(s))+' ay'+(x.waitingForLaw?' · önce fiyat yasası beklenir':''):'Anapara ödemesi şimdi; faiz tasarrufu sonraki aylarda')+'</dd><dt>Para arzı</dt><dd>'+(x.immediateMoney?'Şimdi +'+money(x.immediateMoney):'Şimdi değişmez; yalnız gerçek uygulama ödemeleri dolaşıma döner.')+'</dd><dt>Yıllık faiz gideri değişimi</dt><dd>−'+money(x.interestSaving)+'</dd><dt>Risk</dt><dd>'+E(x.risk)+'</dd></dl>';
      if(x.serviceCapacity!==null)h+='<p class="small">Mevcut ek hizmet kapasitesi: '+money(x.serviceCapacity)+'/ay. Kapasite yoksa ayrılmış fon harcanmaz; kalan fon iade edilebilir.</p>';
      h+=U.fcBlock(U.treasuryForecast)+U.fcNote+U.btn('Bu önizlemeyi uygula','treasuryExecute',{},U.treasuryForecast&&U.treasuryForecast.fail||null,'sm')+'</div>';
    }
    var L=s.econ.treasuryUse;
    if(L){h+='<h3>Ayrılmış fonlar</h3><p class="small">Taahhüt '+money(L.committed)+' · uygulanmış '+money(L.spent)+' · iade '+money(L.refunded)+' · bekleyen '+money(info.escrow)+'. Bir defalık fonlar yıllık bütçeye yeniden gider yazılmaz.</p>';
      h+=L.projects.map(function(p){return '<div class="row small"><span>'+E(Ec.TREASURY_NAMES[p.kind])+' · '+E(CW.SECTOR_NAMES[p.sector]||'Hizmet desteği')+' · kalan '+money(p.remaining)+(p.waitingForLaw?' · yasa bekleniyor':'')+'</span><span class="sp"></span>'+U.btn('Kalan fonu iade et','treasuryCancel',{v:p.id},null,'sm sec')+'</div>';}).join('');}
    return h;
  };
  H.treasuryField=function(el){var d=draft(),key=el.dataset.k;d[key]=key==='amount'?+el.value:el.value;if(key==='kind'){d.target='consumer';d.debt='';}clear();U.render();};
  H.treasuryPreview=function(){var input=document.getElementById('treasuryAmount');if(input)draft().amount=+input.value;var q=Ec.treasuryQuote(U.s,spec());if(!q.ok){clear();U.toast(q.msg,'bad');return U.render();}U.treasuryForecast=CW.Forecast.treasury(U.s,spec());U.treasuryReviewed={quote:q,hash:CW.Save.hash(U.s),spec:JSON.stringify(spec())};U.render();};
  H.treasuryExecute=function(){var r=U.treasuryReviewed;if(!r||r.hash!==CW.Save.hash(U.s)||r.spec!==JSON.stringify(spec())){clear();U.toast('Oyun veya tutar değişti; etkileri yeniden önizleyin.','bad');return U.render();}var result=Ec.useTreasury(U.s,spec());clear();CW.Forecast.reset();U.res(result);};
  H.treasuryCancel=function(el){var L=U.s.econ.treasuryUse,p=L&&L.projects.filter(function(x){return x.id===el.dataset.v;})[0];if(!p)return;if(!U.conf(money(p.remaining)+' uygulanmamış fon hazineye dönecek; bakiye '+money(U.s.econ.treasury+p.remaining)+' olacak. Yapılmış yatırım ve para arzı değişmez; gelecekteki ek uygulama durur. İade edilsin mi?'))return;clear();U.res(Ec.cancelTreasury(U.s,p.id));};
  U.hook('setState',function(){U.treasuryDraft=null;clear();});
})();
