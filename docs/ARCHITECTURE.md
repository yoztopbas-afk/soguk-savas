# Mimari (V0.4)

## Dosya ve modül yapısı (yükleme sırası)

```
src/
  core/util.js        CW ad alanı, deterministik RNG (mulberry32, s.rng kayıtta), tarih/biçim yardımcıları (dateStr, dayStr)
  data/tuning.js      V0.8.3: CW.TUNE — denge katsayıları (şimdilik V0.8.1–V0.8.3 katsayıları; eskiler modüllerde)
  data/mapdata.js     OTOMATİK: SVG bölge geometrisi, komşuluklar, başkentler, okyanus etiketleri, paralel/meridyen ağı
  data/countries.js   1953 ülkeleri, sömürgeler, Sovyet cumhuriyetleri ve RSFSR bölgeleri (Kırım=KRM, R_SOU'ya bağlı), ilişki tohumları, hafıza tohumları
  data/politics.js    Karakterler, hizipler, yasalar, reform paketleri, kurumlar, lider seçenekleri
  data/world.js       Bilim alanları, devlet projeleri, 1953 kuruluşları, potansiyel kuruluşlar
  sim/state.js        CW.newGame(), ortak yardımcılar (hist, note, news, remember, inBloc, orient, neighbors)
  sim/capacity.js     CW.Cap — devlet aygıtının uygulama kapasitesi ve yükü (eski siyasi yetki puanının yerine)
  sim/economy.js      CW.Economy — sektörler, para, bütçe, borç, döviz, programlar; brief/options/applyOption (karar katmanı)
  sim/politics.js     CW.Politics — hizipler, yasalar (tartışma etkisi), rejim, liderler, kurumlar, cumhuriyetler; bakan görüşleri (stance, cabinet)
  sim/leaders.js      CW.Leaders — V0.4 yabancı liderler: yaşlanma, ölüm, darbe, tarihsel halef tablosu (HIST), ABD kaydının eşitlenmesi
  sim/influence.js    CW.Influence — V0.4 (events2'den sonra yüklenir): komünist partiler (c.cp), bağımlılık (c.dep), dış tehdit, statü ekleri (statusExtra), ortaklık kaybı (lost), blok payı ve dövizi (s.bloc), Sovyet askerî gücü (milCore+milExtra), kırmızı hat (hotline), iç muhalefet (s.dissent), bilim kurumu; olaylar rival_offer, fx_surplus
  sim/empire.js       CW.Empire — V0.5 (influence'dan sonra): cumhuriyet profilleri (PROF), cumhuriyetler arası anlaşmazlıklar (s.disputes), temsil (r.voice), genişleme yorgunluğu, yönetim gideri, ABD çevrelemesi (s.us.contain, cocomPlus); rep_dispute, rep_voice ve rep_insurgency karar dosyaları; V0.5.1 silahlı direniş (r.resist). Military: US_PACT/usProtects, guaranteed, RES/resist (V0.5.1)
  sim/rivals.js       CW.Rivals — V0.6: ABD doktrini (DOCTRINES, pickDoctrine, armRebels, sdiFactor) ve Çin stratejisi (s.china); oil_price_collapse, us_sdi, us_china_opening, helsinki, china_* karar dosyaları
  sim/powers.js       CW.Powers — V0.7: uydu ülkeler (s.sats: lt/mood/wdebt, sat_crisis), büyük aktör gündemi (AGENDA, s.powers.done), ülkeler arası anlaşmalar (monthDeals), ittifak uyum kayması (org.cohOff → Diplomacy.monthOrgs); extCost (bütçe/allies), grainMult
  sim/uspolitics.js   CW.USPol — V0.7: ABD iç siyaseti (s.uspol: Kongre, hareketler, sendrom, skandal), Sovyet eylemleri (OPS, act, risk), electionTilt (US.election); bilgi akışı (s.info, flow, jamCost → bütçe, infoDissent → Influence.dissent, infoNat → Politics cumhuriyet ulusal hareketi)
  sim/nuclear.js      CW.Nuke — V0.7: stratejik başlıklar (s.nuke), parite, öncelik (convMult → Influence), resolveAdj/escMult (Military kriz), Senato onayı, gizli ihlal
  sim/realism.js      CW.Real — V0.7: rapor disiplini (policy.pad, padIdx), petrol eğrisi (econ.oilCurve → enerji sektörü), Batı tahmini (s.westEst, burdenScore → Rivals), demografi (s.demo, demoNat)
  sim/advisor.js      CW.Advisor — V0.8: yalnızca okur: priorities, breakdown/trend, history (REAL, EVENTS), markMonth/changes (Turn.review → R.changes), preview (durum kopyasında Events.choose; hafıza boşaltılarak güven izi ölçülür), risk, STOPS/stopCheck, GUIDE (s.guide), GLOSS
  sim/lategame.js     CW.Late — V0.6: bilgi devrimi açığı (infoGap → Economy.ceilParts), gerontokrasi (geroLoad → Capacity), durgunluk, 1991 sonrası olaylar. Military: crisisOdds/DEALS/usOfferFor/accidentRisk/crisisAdvice; Diplomacy.preview; Politics.dipAdvice; WarPlan.advice
  sim/union.js        CW.Union — V0.3.1 sonradan katılan cumhuriyetlerin bölgesel ekonomisi (r.econ), Birliğe akışlar (Economy.month içinde), bütçe kalemleri (rev.republics, exp.repTransfer/repSec), memnuniyet kalemleri, katılım önizlemesi
  sim/world.js        CW.Memory (devlet hafızası), CW.World (ilişki açıklamaları, ülke modelleri, sömürgeler), CW.US (ABD modeli)
  sim/actors.js       Ülke çıkar profilleri (interests, weigh), ülke dosyası verisi (profile), üçüncü ülkeler (thirdParties), Çin kutbu, ABD ek davranışları
  sim/diplomacy.js    CW.Diplomacy — madde değerlemesi (çıkar ağırlıklı), çok taraflı değerlendirme, karşı teklif, imza/uygulama/ihlal, talepler, eylemler, statüler, kuruluşlar
  sim/warplan.js      CW.WarPlan — V0.3 savaş kararı süreci: Genelkurmay tahmini (staff), Prezidyum üyelerinin tutumu (member/assess), zemin hazırlama (doPrep: mob/lobby/pretext; s.warPrep), oylama (propose) ve başlatma (launch)
  sim/military.js     CW.Military — savaşlar (bölge kontrolü ctrl), destek düzeyleri, Genelkurmay seçenekleri, müdahale, nükleer kriz merdiveni
  sim/science.js      CW.Science, CW.Intel, CW.Culture
  sim/events.js       CW.Events — olay motoru (fire/queue/plan), 52 olay tanımı, karar dosyaları
  sim/events2.js      V0.2 ek olay zincirleri (Kırım 1954, Vietnam, ABD dışlama krizi, Orta Doğu, Irak, Küba, Polonya, Çin reformu, Afrika, petrol, Orta Asya, enerji, bilgisayar açığı, Gottwald)
  ui/portrait-assets.js V0.8.5: Portre Paketi V2.0 gömülü görselleri (paket dosyası, değiştirilmedi)
  ui/portrait-pack.js V0.8.5: portre eşleştirme (karakter kimliği, ABD başkanı, lider adı, dondurulmuş kurgusal havuz, olay kişileri); SVG yedek
  sim/warn.js         V0.8.4: CW.Warn — erken uyarı: dedektörler, eğilim ve tahmin (Forecast.step) tabanlı süre/güven, dosya yaşam döngüsü (s.warn), öneri beyaz listesi (W.exec). Simülasyonu değiştirmez.
  sim/legacy.js       V0.8.6: CW.Legacy — tarihin hükmü: 6 ölçütlü karne (score), on yıl kapanışları (s.legacy.decades), dönem karnesi (onTermEnd), dönem başlıkları, tarihten ayrılış noktaları (turns), gönüllü son (retire), eski kayıtlar için yaklaşık doldurma (backfill). Yalnızca kayıt tutar.
  sim/plan.js         V0.8.7: CW.Plan — beş yıllık planlar: Gosplan tahmini (rates, Forecast 36 ay + fcBias), taslak (Temmuz) ve onay (adopt), Ocak'ta başlangıç (start, yatırım yönelimi), gerçekleşme (progress, 12 aylık ortalama), seferberlik/acele üretim, revizyon, değerlendirme (finish: itibar → hizipler, vaatler → memnuniyet); plan_draft ve plan_behind karar dosyaları
  sim/playlog.js      V0.8.8: CW.PlayLog — oynanış günlüğü (yalnızca kayıt): eylemler, yıl özetleri, metin ve yıl belgesi
  sim/ambition.js     V0.8.8: CW.Ambition — Prezidyum'da kişisel hedefler (liderlik, kurum, rakip, emeklilik, kariyer), destek ve sadakat, meydan okuma/ihbar/emeklilik dosyaları
  sim/post91.js       V0.8.8: CW.Post91 — 1991 sonrası olaylar (Balkanlar, uzay istasyonu, Asya krizi, iklim, teknoloji borsası)
  sim/chinaai.js      V0.8.8: CW.ChinaAI — Çin'in kendi savaş ve ittifak kararları (Hindistan, Vietnam, Pakistan, atom bombası)
  sim/turn.js         CW.Turn — zaman (advance/closeMonth/advanceMonth), aylık değerlendirme, raporlar, çöküş/zafer, dönem özetleri; CW.Save (sürüm 2, migrate)
  sim/forecast.js     CW.Forecast — V0.3 karar önizlemesi: durumun JSON kopyası üzerinde 36 ay yalnızca Economy.month + Politics.tickLaws + expectStep + cumhuriyet memnuniyeti işletilir; temel senaryo önbelleklenir (baseline), compare/policy/option/program, lines, factions
  ui/icons.js         SVG çizgi ikonları (CW.ICON)
  ui/mapcolor.js      CW.MapColor — saf renk fonksiyonları (modlar, nüfuz kategorisi); testlerde de kullanılır
  ui/map.js           CW.Map — SVG harita: katmanlar, etiket yerleşimi, başkentler, savaş kontrol kaplaması ve cephe hatları, işaretler, lejant
  ui/app.js           CW.UI — yerleşim, üst çubuk, sol menü, sağ panel (side), alt şerit, çekmece (open), zaman, kararlar, aylık kart, kayıt
  ui/panels.js        Çekmece ekranları: ekonomi (karar katmanı), iç siyaset (+devlet aygıtı), cumhuriyetler, kurumlar, dosyalar, genel bakış, haberler, güç dengesi, kayıt
  ui/panels2.js       Diplomasi ve anlaşma masası, savaş, savunma, bilim, istihbarat, kültür
  ui/preview.js       Ekonomi taslakları (U.ecoDraft) ve canlı önizleme, tahmin gösterimi (fcBlock/fcShort), Halk ve memnuniyet ekranı (P.people), yasa önizlemesi
  ui/warroom.js       Savaş odası (P.warplan) ve eylem öncesi deneme (U.dryRun)
  ui/dossier.js       Sağ panel: SSCB özeti, ülke dosyası (özet/müzakere/eylemler/istihbarat), sömürge, cumhuriyet
  ui/panels3.js       V0.7 blokları: büyük aktörler, uydu durumu, ABD iç siyaseti, bilgi akışı, nükleer denge, rapor disiplini, Batı tahmini, demografi
  ui/manual.js        V0.8.2 oyun kılavuzu (U.MANUAL bölümleri, #manual katmanı; başlangıç ekranı, sol menü, rehber, kayıt ekranı ve ilk iki yılın karar dosyalarından erişim)
  ui/book.js          V0.8.6: alternatif tarih kitabı (#book katmanı; kapak ve hüküm, lider bölümleri, on yıl karneleri, ayrılış noktaları, sonsöz, kronoloji), tek dosya HTML olarak indirme, Genel bakış karnesi, gönüllü son düğmesi
  ui/planui.js        V0.8.7: Ekonomi → Beş yıllık plan sekmesi (yürürlükteki plan, taslak seçimi ve hedef önizlemesi, geçmiş planlar), Genel bakış özeti, kitap eki
  ui/playlogui.js     V0.8.8: oynanış günlüğü ayarları, veri deposuna gönderme, kopyala/indir
  ui/helper.js        V0.8 yardımcıları: öncelik kartı, üst çubuk eğilimi ve 'neden?' penceresi (#whypop), tarih kıyası, eğilim grafikleri, rehber, karar önizlemesi (U.decision sarmalayıcısı), Riskler harita modu, durma kuralları (U.advance sarmalayıcısı, localStorage), haber filtresi/gruplama, kavram ipuçları (U.gloss)
```

## Zaman ve simülasyon sırası

`CW.Turn.advance(s)`:
1. Kritik karar bekliyorsa `blocked` döner.
2. **Ay içi olaylar:** `s.events.timed` içinde bu aya ait olaylar gün sırasıyla `Events.queue` ile tetiklenir. Olay kritik karar dosyası açarsa `s.day` o güne ayarlanır ve `{partial:true}` döner. Oyuncu karar verip yeniden ilerletince aynı günden devam edilir.
3. **Aylık kapanış (`closeMonth`, ay başına tam bir kez, `s.closing` korumalı):** `beginReview` → `s.t++`, `s.day = 1` → Dünya ekonomisi → Sovyet ekonomisi → İç siyaset → Bilim → ABD → Ülkeler → Üçüncü ülkeler → Liderler → Nüfuz (`World.thirdParties`: sınır gerginlikleri, seçimler, Çin kutbu, ABD ek davranışları) → Sömürgeler → Savaşlar → Anlaşmalar → Kuruluşlar → Ülke kararları → İlişkiler → Talepler → İstihbarat → Kültür → Kapasite → Olaylar (`Events.month` koşullu ve zamanlanmış olayları **yeni ayın günlerine planlar**) → bütçe, istatistik, rapor, manşet, oyun sonu kontrolü → `review` (aylık değerlendirme).

`CW.Turn.advanceMonth(s, decideFn)` testler ve otomatik oynatma içindir: kararları verir ve bir sonraki aya geçene kadar ilerler.

## Karar önizlemesi (V0.3)

- `Politics.satCtx / repSatParts / repSatTarget / satBreakdown`: memnuniyet hedefi bileşenlerine ayrılmıştır; aylık hesap, döküm ekranı ve tahmin **aynı fonksiyonu** kullanır. Bütçeden halka doğrudan yansıyan kalemler: sosyal harcama (150 × (pay − 0,06)), gıda fiyat desteği (−4/0/+3), ücret politikası (−3/0/+2); başlangıç politikasında sıfırdır.
- `Forecast.compare(s, apply)`: `apply` kopyaya uygulanır; hemen etkiler (bütçe, döviz, memnuniyet, hizip şoku) ve 1/12/24/36. ay görüntüleri karşılaştırılır. Hasat, savaşlar, dünya ve olaylar sabit; RNG kullanılmaz. Gerçek durum değişmez (testli).
- Hizip tepkisi: 12. aydaki `Politics.factionTarget` farkı; Merkez Komitesi desteği ≈ Σ güç × fark.

## Savaş kararı (V0.3)

`WarPlan.assess(s, hedef, amaç)` → Genelkurmay (`Military.strength` ile aynı güç modeli, aylık kontrol katsayısı 0,07), üyelerin puanı (hizip eğilimi, lidere bağlılık, başarı olasılığı, NATO/ABD riski, savaş yorgunluğu −10, kışkırtma yoksa −8, hedefle ilişki, sosyalist kardeş ülke, bütçe açığı, hırslı üyeler, hazırlıklar), koşul listesi. `propose` çoğunluk yoksa oylamayı kaybettirir (güç −5); güç ≥ 70 ise `force` ile dayatılabilir (güç −8). `Military.declareWar(s, t, g, {approved:true})` eski doğrudan kontrolü atlar.

## Sistemler arası ilişkiler

- **Ekonomi ↔ siyaset:** yaşam standardı/beklenti, kıtlık ve gıda → cumhuriyet memnuniyeti → protesto (kontrolle bastırılır ama memnuniyete eşitlenmez). Yasalar ekonomik modeli ve verimliliği değiştirir (geçiş şoku). Ekonomi seçenekleri hiziplere `Politics.OPT_FAC` ile etki eder; bakanlar `Politics.stance` ile görüş bildirir.
- **Kapasite:** `Cap.items` bekleyen yasalar, programlar, projeler, savaş taahhütleri, yardımlar, yönetilen kuruluşlar, bölgesel yatırımlar, yeni cumhuriyet entegrasyonu ve krizden yük toplar. `Cap.speed` yasa, program ve proje ilerlemesine çarpan olarak uygulanır.
- **Diplomasi:** `Diplomacy.value(cl, x)` ham madde değeri → Batı bloğu tepkisi → `World.weigh` (ülkenin çıkar ağırlığı) → `globalMod` (güven, ihlal hafızası, dışişleri bakanı). Karşı teklif ülkenin en önemli çıkarına göre seçilir. İmzalanan anlaşmalar bütçeye, dövize, büyümeye ve hafızaya etki eder.
- **Olaylar:** `cond(s)` ve `p(s)` ile planlanır; günü gelince `pre(s)` yeniden kontrol edilir (null → olay olmaz). Seçenekler gerçek durum değişkenlerini değiştirir; `ok(s)` uygulanamazlık gerekçesi döndürür.
- **Savaş ↔ harita:** her savaş bölgesinin `ctrl` değeri (A tarafının kontrol oranı) aylık savaş modelinden gelir. Harita bu oranı bölgenin sınırlayıcı kutusunda A'nın merkezinden B'ye doğru bir yarı-düzlemle boyar; kesim doğrusu cephe hattıdır, ok son ayın değişim yönüdür.

## Dünya durumu veri modeli (özet)

```
s = { v:2, seed, rng, t (ay; 0 = Mart 1953), day, phase, over,
  econ{ sec{k:{K,A0,out,tech}}, lab, inv, policy{...}, budget{rev,exp,bal}, debt[], reserves, gold, trade{}, programs[], ... },
  laws{}, pendingLaws[{law,to,left(kesirli),total,forced}], factions{f:{str,app,shock}}, chars{}, presidium[], inst{k:{head,autonomy,auto,name}},
  power, partySupport, control, satisfaction, unrest, leaders[], reps{id:{terr,terrs[],pop,sat,trust,nat,wealth,...}},
  countries{id:{terr[],gov,ideo,gdp,pop,mil,stab,suStatus,leader,flags{}}}, terr{bölge:ülke}, colonies{bölge:{owner,pr}},
  rel{id:{SU:{trust,econ,mil,threat}, USA:{...}}}, pairs{"A|B": düşmanlık}, memory[{t,a,b,type,mag,text,lc}],
  treaties[], orgs{}, wars[{a,b,terr[{id,ctrl}],suSide,suLevel,...}], crisis, tension, sci{}, us{}, intel{}, culture{},
  decisions[{id,t,day,critical,deadline,...}], events{fired, sched[{id,at,day}], timed[{t,day,id,ctx}]},
  notes[], news[], history[], stats[], reports[], review, reviews[], flags{} }
```

## Kayıt sistemi

`CW.Save.serialize` → `{app:'soguk-savas', v:2, state}`. `deserialize` v1 ve v2'yi kabul eder; v1 için `migrate`: `pc` silinir, `day`, `events.timed` ve `reps[*].terrs` eklenir. Tarayıcı yuvaları `localStorage` (`sogukSavas.slotN`), ayrıca JSON dışa/içe aktarım.

Yükleme sırası (V0.8.3): `migrate` (şema v1→v2) → `validate` (çekirdek yapı denetimi, geçici listelerin onarımı) → `runMigrations` (`CW.Save.MIGRATIONS`, sürüm sürüm onarımlar; son adım `s.mig`) → deneme ayı (kopyada bir ay).

## Harita veri yapısı

`CW.MAPDATA = { w:2000, h:1000, t:[{id, d (SVG path), c (etiket noktası), a (alan), n (komşular)}], cap{id:[x,y,ad]}, seas{}, grat, sphere }`. Bölge kimlikleri ISO-3 benzeri; özel bölgeler: `R_*` (RSFSR bölgeleri), `KRM` (Kırım), `DDR/BRD`, `VNN/VNS`. Üretici: `tools/build-map.cjs` (Natural Earth 1:110m → world-atlas, d3-geo, polygon-clipping). **Not:** `CRI` Kosta Rika'dır; yeni bölge kodu eklerken ISO kodlarıyla çakışmamasına dikkat et.

## UI ile simülasyon bağlantısı

- Arayüz durumu: `CW.UI.s` (aktif oyun), `U.cur` (çekmece), `U.sideCur` (sağ panel), `U.tab`, `U.midMonth`.
- Tüm tıklamalar `data-a` öznitelikleriyle `U.H[eylem]` işleyicilerine gider; değişiklikler `data-c` ile. Bir eylem sonrası `U.res(r)` haritayı yeniden boyar, üst çubuğu, alt şeridi, çekmeceyi ve sağ paneli yeniler.
- V0.8.4: `ui/warnui.js` Dosyalar → Erken uyarı sekmesini çizer; `warn:<anahtar>` bağlantıları `U.openWarn` ile açılır. Aylık kapanışta `Warn.month` değerlendirmeden sonra çalışır.
- V0.8.3 kancaları: yardımcı modüller `U.hook(ad, fn)` ile kaydolur; çekirdek `U.runHooks`/`U.filter` çağırır (init, start, setState, top, render, side, open, decision, review, preAdvance, postAdvance, legend; süzgeç: mapInfo).
- Paneller saf fonksiyondur: `U.P[id](s, args) → {title, html}` (çekmece), `U.S[id](s, args)` (sağ panel). Kapalı paneller yeniden çizilmez.
