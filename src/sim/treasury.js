// Hazine rublesi: tahmin edilen fazla harcanmaz; ayrılan fon yalnız bir kez ödenir.
(function(){
  'use strict';
  var E=CW.Economy;
  E.treasuryInfo=function(s){
    var copy=CW.deep(s),B=E.computeBudget(copy),cash=Math.max(0,s.econ.treasury||0);
    var due=(B.principalDue||0)/12,deficit=Math.max(0,-B.bal/12),reserved=due+deficit;
    return {annual:B.bal,monthly:B.bal/12,cash:cash,principal:due,deficit:deficit,reserved:reserved,available:Math.max(0,cash-reserved),interest:B.exp.interest,escrow:CW.sum((s.econ.treasuryUse||{}).projects||[],function(p){return p.remaining;})};
  };
  E.treasuryServiceCapacity=function(s){var e=s.econ;return Math.max(0,(e.sec.social.out*e.P-e.policy.social*e.gdp*e.P*(1+0.15*s.laws.rights))/12);};
  E.treasuryQuote=function(s,spec){
    if(!spec||typeof spec.amount!=='number'||!isFinite(spec.amount)||spec.amount<=0)return CW.fail('Tutar pozitif ve sonlu bir milyar ruble değeri olmalı');
    var amount=spec.amount,info=E.treasuryInfo(s),kind=spec.kind,target=spec.target,conf=CW.TUNE.treasury,months=0,payments=[];
    if(['invest','welfare','reform','repay'].indexOf(kind)<0)return CW.fail('Geçerli hazine kullanımı seçin');
    if(kind==='invest'){
      if(CW.SECTORS.indexOf(target)<0)return CW.fail('Oyunda mevcut üretim alanı gerekli');
      months=conf.investMonths[target];
    }
    if(kind==='welfare'){
      if(['consumer','housing','services','distribution'].indexOf(target)<0)return CW.fail('Geçerli tüketim ve refah kanalı gerekli');
      months=target==='services'?conf.supportMonths:conf.investMonths[target==='distribution'?'infra':target];
    }
    var waiting=false;
    if(kind==='reform'){
      waiting=s.pendingLaws.some(function(p){return p.law==='prices'&&p.to>s.laws.prices;});
      var recent=s.flags.priceReformT!==undefined&&s.t-s.flags.priceReformT<=conf.supportMonths;
      if(!waiting&&!recent&&!(s.laws.prices>0&&(s.econ.costPush||0)>conf.oldTransitionFloor))return CW.fail('Kabul edilmiş bir fiyat reformu veya halen süren fiyat geçişi gerekli; hazine siyasi onay yerine geçmez');
      months=conf.supportMonths;target='services';
    }
    if(amount>info.cash)return CW.fail('Hazinede bu kadar gerçekleşmiş ruble yok; gelecekteki fazla harcanamaz');
    if(kind==='repay'){
      var debts=s.econ.debt.filter(function(d){return d.kind==='dom'&&d.principal>0&&(!spec.debt||d.id===spec.debt);}).slice().sort(function(a,b){return b.rate-a.rate||String(a.id).localeCompare(String(b.id));});
      if(amount>CW.sum(debts,function(d){return d.principal;}))return CW.fail('Seçili iç borç anaparası bu tutarı karşılamıyor; dış borç dövizle ödenir');
      var left=amount;debts.forEach(function(d){var paid=Math.min(left,d.principal);if(paid>0){payments.push({id:d.id,amount:paid,interest:paid*d.rate});left-=paid;}});
      if(left>1e-8)return CW.fail('Seçili iç borç anaparası bu tutarı karşılamıyor; dış borç dövizle ödenir');
      amount=CW.sum(payments,function(p){return p.amount;});
      if(amount>info.cash)return CW.fail('Planlanan borç ödemesi mevcut hazineyi aşıyor');
      var after=CW.deep(s);payments.forEach(function(p){E.repay(after,p.id,p.amount);});
      if(E.treasuryInfo(after).cash<E.treasuryInfo(after).reserved)return CW.fail('Bu ödeme diğer yaklaşan yükümlülükler için gereken hazineyi tüketiyor');
    }else if(amount>info.available)return CW.fail('Yaklaşan anapara ve aylık açık için ayrılan kaynak sonrası kullanılabilir hazine yetersiz');
    var realTarget=kind==='invest'?target:target==='distribution'?'infra':target==='services'?null:target;
    return CW.ok('Hazine önizlemesi',{kind:kind,target:target,sector:realTarget,amount:amount,remainingTreasury:info.cash-amount,available:info.available,months:months,waitingForLaw:waiting,payments:payments,
      immediateMoney:kind==='repay'?amount:0,interestSaving:CW.sum(payments,function(p){return p.interest;}),serviceCapacity:target==='services'?E.treasuryServiceCapacity(s):null,
      effect:kind==='repay'?'İç borç anaparası ve sonraki faiz azalır; ödeme alacaklıların para arzına döner.':realTarget?'Fon uygulandıkça mevcut yatırım verimliliğiyle '+CW.SECTOR_NAMES[realTarget]+' sermayesine dönüşür. Üretim iş gücü ve teknolojiye bağlıdır; anlık GSYH veya mal verilmez.':'Fon yalnız mevcut ek eğitim/sağlık hizmet kapasitesi kullanıldıkça ödenir; geçici hizmet desteği sağlar, fiziksel mal üretmez.',
      risk:kind==='repay'?'Hazine tamponu azalır; alacaklıya dönen para talebi artırabilir.':waiting?'Fon reform yürürlüğe girene kadar bekler; siyasi tepkiler ve geçiş şoku korunur.':'Kapasite yükü uygulamayı yavaşlatabilir. Ödenen ruble dolaşıma döner; mal arzı yetişmezse enflasyon ve kıtlık baskısı artabilir.'});
  };
  E.useTreasury=function(s,spec){
    var q=E.treasuryQuote(s,spec);if(!q.ok)return q;
    var e=s.econ,L=e.treasuryUse||(e.treasuryUse={committed:0,spent:0,refunded:0,projects:[],log:[]});
    L.committed+=q.amount;
    if(q.kind==='repay'){q.payments.forEach(function(p){E.repay(s,p.id,p.amount);});L.spent+=q.amount;}
    else{
      e.treasury-=q.amount;
      var existing=L.projects.filter(function(p){return p.kind===q.kind&&p.target===q.target&&p.start===s.t&&p.months===q.months&&p.waitingForLaw===q.waitingForLaw;})[0];
      if(existing){existing.remaining+=q.amount;existing.total+=q.amount;existing.rate+=q.amount/q.months;}
      else L.projects.push({id:CW.uid(s,'treasury'),kind:q.kind,target:q.target,sector:q.sector,start:s.t,months:q.months,total:q.amount,remaining:q.amount,rate:q.amount/q.months,waitingForLaw:q.waitingForLaw,lawTo:s.pendingLaws.filter(function(p){return p.law==='prices';}).map(function(p){return p.to;})[0]||s.laws.prices});
    }
    L.log.unshift({t:s.t,kind:q.kind,target:q.target,amount:q.amount,before:q.remainingTreasury+q.amount,after:e.treasury});if(L.log.length>24)L.log.length=24;
    CW.note(s,'economy','Hazine kararı: '+E.TREASURY_NAMES[q.kind],CW.fmt(q.amount,2)+' milyar ₽; kalan hazine '+CW.fmt(e.treasury,2)+'. '+q.effect,'economy');
    return CW.ok('Hazine kaynağı '+(q.kind==='repay'?'iç borca ödendi.':'uygulama için ayrıldı; tekrar bütçe gideri yazılmaz.'));
  };
  E.TREASURY_NAMES={invest:'Ek yatırım',welfare:'Tüketim ve refah desteği',reform:'Fiyat reformu geçiş desteği',repay:'İç borç ödeme'};
  E.treasuryMonth=function(s){
    var e=s.econ,L=e.treasuryUse;if(!L)return null;
    if(L.lastT===s.t)return null;L.lastT=s.t;L.socialPaid=0;L.lastPaid=0;
    var investment={},speed=CW.Cap.speed(s),serviceLeft=E.treasuryServiceCapacity(s);
    L.projects.forEach(function(p){
      if(p.waitingForLaw){if(s.laws.prices<p.lawTo)return;p.waitingForLaw=false;}
      var paid=Math.min(p.remaining,p.rate*speed);
      if(p.target==='services'){paid=Math.min(paid,serviceLeft);serviceLeft-=paid;L.socialPaid+=paid;}
      if(!(paid>0))return;
      p.remaining=Math.max(0,p.remaining-paid);L.spent+=paid;L.lastPaid+=paid;e.M+=paid;
      if(p.sector)investment[p.sector]=(investment[p.sector]||0)+paid/Math.max(1e-9,e.P)*12;
    });
    L.projects=L.projects.filter(function(p){return p.remaining>1e-9;});
    return investment;
  };
  E.cancelTreasury=function(s,id){
    var L=s.econ.treasuryUse,p=L&&L.projects.filter(function(p){return p.id===id;})[0];if(!p)return CW.fail('Ayrılmış fon bulunamadı');
    s.econ.treasury+=p.remaining;L.refunded+=p.remaining;L.projects=L.projects.filter(function(x){return x!==p;});return CW.ok('Yalnız uygulanmamış fon hazineye döndü; dolaşımdaki para ve yapılmış yatırım değişmedi.');
  };
  E.treasurySocial=function(s){var L=s.econ.treasuryUse;return L&&L.lastT===s.t?(L.socialPaid||0)*12/Math.max(1e-9,s.econ.gdp*s.econ.P)*CW.TUNE.treasury.serviceSatSlope:0;};
})();
