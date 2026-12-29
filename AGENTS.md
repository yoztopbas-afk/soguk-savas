# AGENTS.md — Soğuk Savaş geliştirme kuralları

Bu dosya, projeye katkı veren kodlama asistanları (Codex vb.) ve insan geliştiriciler içindir. Kaldığın yeri anlamak için önce `docs/STATUS.md`, sonra `docs/ARCHITECTURE.md` ve `docs/ROADMAP.md` dosyalarını oku.

## Teknik yapı (değiştirme)

- Saf JavaScript (ES5 tarzı IIFE modülleri), global ad alanı `CW`. Framework, TypeScript, paketleyici yok. Sırf teknoloji değiştirmek için geçiş yapma.
- Simülasyon (`src/sim/`) arayüzden bağımsızdır ve Node'da `tests/load.cjs` ile yüklenir. Simülasyon dosyalarında DOM kullanma.
- Dağıtım: `node tools/build.cjs` tüm modülleri tek HTML'e gömer (`dist/soguk-savas.html`). Yeni bir modül eklersen hem `src/index.html` içindeki SCRIPTS bloğuna hem de (simülasyonsa) `tests/load.cjs` FILES listesine ekle. Yükleme sırası önemlidir.
- Durum (`s`) yalnızca JSON verisidir. Fonksiyon, sınıf örneği, `Map/Set` ya da DOM referansı koyma. Arayüz durumu (`CW.UI.*`) kayda yazılmaz.
- Rastgelelik yalnızca `CW.rng(s)` / `CW.chance` / `CW.rnd` / `CW.pick` / `CW.gauss` ile kullanılır (deterministik, durum kayıtta). `Math.random()` simülasyonda yasaktır.
- Oyuncu eylemleri `CW.ok(msg)` / `CW.fail(msg)` döndürür. Başarısız eylem **hiçbir kaynağı harcamamalıdır**: önce tüm koşulları kontrol et, sonra değiştir.

## Değiştirilmemesi gereken tasarım ilkeleri (37 karar özet)

1. Oyuncu Sovyet lideridir. Lider değişse de oyun, borçlar, anlaşmalar ve hafıza sürer.
2. **Harcanabilir siyasi yetki puanı / aylık eylem sınırı YOK.** Kısıtlar gerçektir: bütçe, döviz, Merkez Komitesi desteği, hizip tepkisi, karşı tarafın kabulü, devlet aygıtının kapasitesi (`sim/capacity.js`: yalnız iç işler; aşırı yük işlemi engellemez, yavaşlatır; V0.10: diplomasi, yardım ve kuruluş yönetimi yük oluşturmaz), süre. Fiziksel süreçler (silah teslimatı, darbe hazırlığı) dışında bekleme süresi ekleme.
3. Zaman: aylık kapanış + ay içi tarihli kritik olaylar (`s.day`, `s.events.timed`). Aylık kapanış her ay **tam bir kez** çalışır; kritik karar beklerken ilerlenmez.
4. Arka planda karmaşık simülasyon, ön planda karar: her yeni sistem için oyuncuya "ne oluyor, neden, seçenekler, maliyet/risk" sun. Yalnızca simülasyonun gerçekten uyguladığı seçenekleri göster.
5. Halk memnuniyeti, parti desteği, devlet kontrolü ve liderlik gücü ayrı sistemlerdir; birbirine eşitleme.
6. Ülkeler bağımsız çıkarlarla karar verir (`World.interests`, `Diplomacy.value`). Her taraf yalnızca kendi yetkisindeki maddeyi kabul eder. Çin otomatik Sovyet uydusu değildir.
7. Tarihsel olaylar koşula bağlıdır; tarih geldi diye zorla tetiklenmez. Sabit tarihli olay yalnızca 1953–54 başlangıç bağlamı içindir ve seçimlidir.
8. Devlet hafızası (`s.memory`) silinmez, ağırlığı zamanla/yönetim değişimiyle azalır. Raporlarda yaşanmamış olay uydurma.
9. Nükleer savaş ortak felaket sonudur; zafer yolu değildir. Rejim değişikliği ya da uzlaşma tek başına yenilgi/son değildir.
10. **Karar vermeden önce gör (V0.3):** oyuncunun etkisini bilmeden bastığı düğme olmamalı. Yeni ekonomik/siyasi karar eklerken `CW.Forecast` önizlemesine bağla; yapılamayan eylemde `U.btn(..., dis)` ile nedeni yaz. Memnuniyete etki eden yeni bir şey eklerken `Politics.repSatParts` içine adlandırılmış bir kalem olarak ekle (döküm ekranında görünsün).
11. Savaş ilanı yalnızca `CW.WarPlan` üzerinden (Genelkurmay + Prezidyum) yapılır.
12. Eylemlerin birikimli sonucu olmalı (V0.4): tekrar edilebilen bir eylem azalan getirili olmalı; bir kez anlamlı olan taviz bir kez verilebilmeli; ülkeler yalnızca kendilerini ilgilendiren maddeleri değerler.
13. Portreler (V0.8.5): ui/portrait-assets.js paket dosyasıdır, elle düzenlenmez. Eşleştirme ui/portrait-pack.js içindedir. `FICT_POOL_V2` ve `US_POOL_V2` listeleri DEĞİŞTİRİLMEZ (kayıtlardaki kurgusal karakterlerin portresi değişir); yeni görseller yeni bir havuz sürümüyle eklenir. Portre kayda yazılmaz. Pakette olmayan bir kişiye başka birinin portresi atanmaz (SVG yedek kullanılır).
14. Görsel kimlik: bordo/kırmızı, antrasit, mat krem; ince çerçeve, kompakt tipografi. Emoji menü, parlayan düğme, altın süsleme, büyük boş kart yığınları yok. Harita merkezde kalır.

## Performans sınırları

- Hedef: 8 GB RAM'li düşük donanım. V0.9 hedefleri: 1953'te ≤25 ms/ay, 1990'larda ≤45 ms/ay, 2006 kaydı ≤1,5 MB (ölçüm `docs/PERFORMANS_0.9.md`: 19–23 / 35–39 ms, 1,4 MB). Hedef aşılırsa sessizce gevşetme; ölç ve raporla.
- Harita geometrisini her ay yeniden üretme; yalnızca `fill` ve kaplamalar güncellenir (`Map.recolor`). Etiketler yakınlaştırmada `requestAnimationFrame` ile yeniden yerleşir.
- Duraklatılmışken zamanlayıcı çalışmaz (yalnızca "Otomatik" açıkken `setInterval`). Gereksiz animasyon ekleme.
- Tüm ülkeler arası yoğun ilişki matrisi tutma; seyrek `s.pairs` ve anlaşmaları kullan.

## Test komutları (tek worker)

```
node tools/build.cjs
npm run test:quick                # --quick: yavaş testler atlanır (~1 dk); geliştirme sırasında
node tests/run-tests.cjs          # 623 test (V0.11.6), tamamı geçmeli; tests/test-results.txt'i günceller. GitHub'da --parca 1/4 … 4/4 olarak aynı anda çalışır
node tests/history.cjs            # 21 tarih bandı (GitHub'da 5,7,11 ve 3,21,33); herhangi bir sapmada çıkış kodu 1
node tests/scenarios.cjs          # 7 oynanış senaryosu + Denetim bölümü (uygulanamayan karar, geçersiz sayı)
node tests/fuzz.cjs 3 420         # çökme, NaN/Infinity ve uygulanamayan karar kontrolü
python3 tests/ui-smoke.py         # Playwright: arayüz duman testi (110 kontrol), JS hatası olmamalı
python3 tests/ui-harita.py        # V0.11 harita: tıklama, küre, adlar, talep çerçevesi, yedek harita, görüntüler (41 kontrol)
```
Yüzlerce kampanya simülasyonu çalıştırma. Çalıştırmadığın testi başarılı diye raporlama.

## Kayıt uyumluluğu kuralları

- V0.9 şeması: `CW.Save.VERSION = 3`, `CW.Save.SCHEMA = '0.9'`; dosyada `{app, v, schema, ver, state}`. V0.8.x ve öncesi (v1/v2) kayıtlar TAŞINMAZ: `CW.Save.OLD_MSG` ile açık mesaj, `{ok:false, old:true}`; dosyaya dokunulmaz, çökme olmaz. Farklı şema da reddedilir. (Oyuncu kararı: eski kayıtların yeni sisteme taşınması gerekmiyor.)
- V0.8 taşıma zinciri yalnızca başvuru için `CW.Save.MIGRATIONS_V08` olarak durur, çalışmaz. V0.9 zinciri `CW.Save.MIGRATIONS` (ilk id 1). Yeni bir onarım gerekirse listenin SONUNA yeni `id` ile ekle; adımlar idempotent. Yükleme sırası: `migrate` (yalnız küçük varsayılanlar) → `validate` → zincir → deneme ayı.
- Tanımı bulunmayan karar dosyası sessizce silinmez: onarım listesine ve oyuncu bildirimine yazılır.
- Yeni durum alanlarını okurken her zaman varsayılan kullan (`s.flags.x || 0`, `(s.events.timed || [])`).
- Testler: "Eski (v1/v2) kayıtlar açık mesajla reddedilir" ve "kayıt-yükleme döngüsü durumu değiştirmez" korunmalı.

## Veri bütünlüğü (V0.9)

- `sim/guard.js` (`CW.Guard`): aralık ve yapı bekçisi. Test modunda (`CW.Guard.test = true`) her aylık adımdan sonra ihlali adım adıyla kaydeder (`CW.Guard.errors`), oyunda ay sonunda sessizce onarır ve `s.diag`'a yazar. Bekçi ihlali bir hatadır: kaynağı düzeltilir, bekçiye yaslanılmaz.
- Ortak sınırlayıcılar: küresel gerilim yalnız `CW.tens(s, d)` ile değişir (0–100); ortadan kalkan ülke `CW.countryGone(s, id)` ile kuruluşlardan düşer; sömürge desteği `CW.colSup(col)` ile doyar (0–1).
- Anlaşma maddeleri taraflara göre uygulanır; "SSCB her anlaşmanın tarafıdır" varsayımı yapılmaz (`Dp.hasSU`). Faiz `Dp.rate(c)` (%0 geçerlidir).
- Savunma paktı yalnızca kapsamdaki saldırıda kendiliğinden devreye girer (`Military.pactCovers`): devletlerarası savaş, saldıran devlet, savunanın ana toprağı.
- Tarihsel olaylar koşullu kanca olarak eklenir (`sim/hooks.js`, `CW.Hooks.def`): pencere, `cond` (null ya da gerekçe metni), `fire`, isteğe bağlı `alt`. Yalnızca tarihe bağlı yeni olay eklenmez. Denetim listesi `docs/OLAY_DENETIMI_0.9.md`.
- V0.9 eksenler: ülkede `ideo` yok, `eco` (−1…+1) ve `sov` (0–1) var. Üçüncü ülke ilişkileri `CW.Ties` (`s.ties`, güven için `Ties.trust(s,a,b)`); SSCB/ABD ile ilişkiler `s.rel`. Üçüncü ülke hafızası `s.tmem` (CW.remember yönlendirir). Bir ülkeye destek veren eylem rakiplerine `Ties.backing` ile yansır.
- V0.9 iç siyaset: dünya ülkelerinde `c.pol = {f: odaklar, coal, leg}` (`CW.Polity`). Sol odağın desteği `c.left`'e, örgütü `c.cp.org`'a bağlı; istikrar tabanı `Polity.stabBase`. Yeni yönetim türleri `natleft`, `relnat`: `gov` üzerinde switch yazarken bunları da ele alın.
- V0.9 rejim değişikliği yalnız `CW.Regime.change` ile (ya da `World.govChange` üzerinden); başka modül `c.gov`'u doğrudan değiştirirse Polity bunu algılar ve geçiş/yükümlülük sürecini başlatır. Güçlü sol yoksa sosyalist rejim çıkmaz.
- V0.9 sis: yabancı ülkelerin gizli değerlerini (odaklar, gerçek istikrar, sol, parti örgütü, darbe riski, yabancı faaliyet) arayüzde, önizlemede ve uyarıda yalnız `CW.Know` üzerinden gösterin (`Know.num`, `Know.focs`, `Know.coupRisk`). Gerçek değer ekrana yazılmaz. Know RNG kullanmaz.
- V0.9 KGB: gizli işler yalnız `CW.KGB` programlarıyla (`KGB.open/stop/setLvl`, istasyon `KGB.build`). Eski `fundLeft`/`coup`/`colony` eylemleri ve `Intel.network` kaldırıldı. Yüksek riskli programlar (`PROGS[k].ok`) otomasyonla açılmaz. CIA programları `s.cia.prog`; oyuncuya `KGB.ciaSeen` ile.
- V0.9 savaş katılımı 0–6 (`Military.LEVELS`; 5 sınırlı müdahale, 6 doğrudan savaş). Diğer güçlerin katılımı `w.ext`, savaş deneyimi `s.wexp` (`Region.expMod`), işgaller `s.occ` (`Region.afterWar`). Bölgesel gündem ve rakiplikler `Region.AGENDA`.
- V0.9 kuruluş gündemleri `CW.Orgs.ITEMS` (kuruluş başına madde listesi; `cond`, `run`); yeni kuruluş şablonları `CW.Orgs.TPL`. Oyuncuya giden kuruluş dosyası `org_item`.
- V0.9 bakanlar (karar A): bakan yeteneği hiçbir kurum kapasitesini ya da dış ülke kararını sayısal değiştirmez; yalnızca `CW.Ministers` üzerinden tavsiye/rapor güveni, hatalı değerlendirme ve otomasyon seçim kalitesi. Yeni bir yetenek çarpanı eklemeyin.
- V0.9 tahmin: ekonomik tahminler, planlar ve uyarılar tek çekirdeği (`CW.Forecast.step`, dünya akışları `Forecast.world`) kullanır; ayrı tahmin hesabı yazmayın.
- V0.10 sonuç motoru (`sim/consequence.js`, `CW.Conseq`): önemli oyuncu kararı `Conseq.add(s, tür, ülke)` ile taahhüt bırakır; tür `Conseq.KINDS` içinde koşul (`due`), sönme (`dead`) ve oyuncu metinleriyle tanımlanır. Koşul takvime bağlanmaz, denetim RNG kullanmaz, taahhüt en çok bir kez sonuç doğurur. Sonuç dosyalarının (`cq_*`) her seçeneğinde `now` ve `later` metni bulunur.
- V0.10 okuma saflığı: `view/of/read/outlook/stance` gibi okuma işlevleri ve önizlemeler durumu değiştirmez (alan da oluşturmaz); yazma yalnız aylık adımda ve seçenek etkisinde olur (`tests/statesmanship.cjs` denetler).
- V0.10 ülke hedefleri `CW.Goals` (`c.goals`), Prezidyum hafızası ve ittifakları `CW.Alliance` (`c.mem`, `s.palli`): lider kararının hafızadaki izi `Alliance.EVENTS` ile, seçenekteki "Prezidyum'da" satırı `Alliance.OPT` ile eklenir.
- V0.10 blok krizi `CW.Bloc` (`s.blocs`): aynı anda tek büyük kriz; `sat_crisis` bu sırada açılmaz.
- V0.10 toplum aşaması `CW.Society` takvime bağlanmaz; memnuniyet kalemlerinin ağırlığını değiştirir. Gelişmek tek başına memnuniyeti düşürmemeli (testi var).
- V0.10 ABD karşılığı `CW.USStrat` (`s.uss`): yeni karşılık `LINES` içine ölçü + gerekçe metni + aylık etkiyle, yeni iş birliği teklifi `COOP` içine koşulla eklenir.
- V0.10 ittifakların siyasi gücü (`Alliance.lawBloc`, `veto`, `demand`): yasa desteğini her zaman `Politics.lawSupport().total` ile, atama engelini `Politics.appointWhy` ile okuyun; arayüzde nedeni yazın.
- V0.11.3 yeni sim modülleri: `homeinv.js` (yeri belli iç yatırım, bakan önerileri), `reform.js` (reform sancısı, kazancın yerleşmesi), `surge.js` (toplu yakınlaşmaya ABD karşı atağı), `welfare.js` (refah puanı ve refah zaferi). Kullanıcıya görünen küçük harf `toLocaleLowerCase('tr')` ile yapılır.
- V0.10 zincir sayısı yapay artırılmaz: yeni taahhüt yalnız oyuncunun gerçek eylemiyle açılır. Denge değişikliğinde `tools/measure-strategies.cjs` ile yedi oynayışı üç tohumda ölçün; zincirin kaynağı (eylem/seçim/varsayılan) raporda yazar.
- V0.10 sunum `CW.Stage` yalnızca okur; sahne ekranları `ui/scene.js`. Yaşanmamış olay ya da uydurma basın metni eklenmez.
- V0.10 anlaşma uzatma `CW.Renew` (`sim/renew.js`): süreli yeni madde türü `Renew.LASTING` içine yazılır; anlaşma yeniden imzalanmaz, `Renew.extend` ile yerinde uzar. `c.until` maddenin anlaşmadan önce biten kendi süresidir. Yeni para harcaması cevapsız dosyayla sürmez; cevapsız dosya yalnız ülkenin kendisi istediyse uzatır (tarih bantları buna dayanır). V0.10.1: `treaty_renew` üç ayda bir (`TUNE.renew.every`) tek rapordur; stratejik anlaşmalar (`Renew.strategic`) ayrı dosyada, rutinler `Renew.routineMonth` ile yerinde uzar. Anlaşmanın kendi yardımı (`Renew.own`) başka anlaşmayla kapsansa bile sorulmadan sürmez.
- V0.10.1 sayaçlar: durgunluğu yalnız ekonomi yasaları (`Economy.ECOLAWS`, `reformDone`) kırar ve etkisi `Economy.stagAt` ile kademeli iner; yönetim adı `flags.lastLaw`'a bakar. `Dp.depth` aynı tür maddeyi bir kez sayar.
- V0.10.1 blok uzlaşmaları `s.blocs.deal`: kapanan talep yalnız `Bloc.changed` bir neden bulursa döner; dönüş metni (`KINDS[k].again`) uzlaşmayı ve nedeni anar.
- V0.10.1 ABD programları `USPol.PROGS` (`s.uspol.prog`, katsayılar `TUNE.usrec`): toparlanma yalnız bu kararlardan gelir; doğrudan büyüme ya da onay bonusu eklenmez.
- V0.10.2 petrol: enerji pazarının sınırı miktaradır (`TUNE.fx.energyMkt0`), fiyat gelire doğrudan yansır (`Economy.energyPrice`). Yeni ihracat kalemi `econ.trade` içine ayrı alanla yazılır ve `Economy.oilRisk` ile ticaret tablosunda görünür.
- V0.10.2 büyük döviz projeleri `FX.BIG` (`sim/fx.js`): bedel GSYH'ye bağlıdır, rezerve bağlanmaz; süre, taksit, durma nedeni (`bigHalt`) ve risk birlikte gelir; aynı proje tekrarlanmaz. Tek seferlik döviz harcaması seçeneği eklenmez. Yüksek rezerv tek başına ceza değildir (testi var).
- V0.10.2 Washington teklifleri: karşı teklifin etkisi `Influence.ctrMult` ile azalır ve yıllarla toparlanır; dosya yılda en çok bir kez gelir, yalnız `Influence.atRisk` ülkesi bekletilmez. Karşılık gören ABD `USStrat.MET` ile yöntem değiştirir.
- V0.10.2 halkın beklentisi: `Society.quality` (memnuniyet kalemi `qual`); eksi tarafı `TUNE.soc.qualMin` ile sınırlıdır. "Halk şu an ne istiyor" satırı yalnız `Society.want` ile yazılır.
- V0.10.2 seçim: yeni başkanın onayı `US.election` içinde oy payından gelir (`TUNE.uspres`); büyüme bonusu verilmez, etki `USPol.voteOdds` üzerindendir. ABD ölçümlerinde en az 12, tercihen 24 farklı şans kullanın; altı şans yanıltıcıdır.
- V0.10.2 tempo: bir yılda `TUNE.pace.quiet` dosya geldiyse aciliyeti olmayan ülke talepleri bekler (`Events.busy`). Yeni tekrarlı ve acil olmayan dosya eklerken aynı denetimi kullanın.
- V0.10.3 çizgi `CW.Line` (`sim/line.js`, `s.line`): Moskova'nın çizgisi yasa ve kararlardan hesaplanır, oyuncuya seçtirilmez; yeni etki adlandırılmış neden kalemi olarak eklenir. Uyduların çizgisi yalnız `s.sats[].lt`'dir, ikinci bir alan kurulmaz. Sosyalist olmayan ülkeden uyum beklenmez; ittifaka ve Comecon'a uyum şartı konmaz.
- V0.10.3 uyumsuzluk krizleri `sim/blocline.js` (`Bloc.KINDS` revision/movement/dispute): eşik `Bloc.need` ile geçmiş krizlere göre yükselir (aynı ülke, tür ve ikili). Çin, Polonya, Macaristan ve Prag olayları beklerken ya da yeni yaşanmışken aynı konu açılmaz. Katsayılar `TUNE.bloc`; değişiklikte 24 kampanyanın ülke ve tür dağılımı raporlanır.
- V0.10.3 kadro ve miras `CW.Heritage` (`sim/heritage.js`, `TUNE.heritage`): kadro ayarı yalnız Sekreterliğin doldurduğu yerde geçerlidir, elle atamaya dokunmaz; Dengeli ayar V0.10.2 seçimini aynen yapar. Ekrandaki "Çizginin devamı" ile gerçek kura aynı işlevden (`Heritage.odds`) gelir. Yeni lider yasayı kendiliğinden değiştirmez. Karşılaştırma: `tools/measure-cadre.cjs`.
- V0.10.3 enflasyon: neden metni `Economy.inflWhy`'dan gelir (sorun kartı ve reform zaferi koşulu). Bütçe açığı sürerken faiz artırmak kalıcı çözüm diye sunulmaz. Reform zaferinin %10 eşiği (`TUNE.infl.reformMax`) ölçülmeden değiştirilmez.
- V0.10.3 önizleme: `festivalCost` ile yapılan tek seferlik gider "Tek seferlik gider" diye yazılır, yıllık bütçe etkisi diye gösterilmez.
- V0.10.3.1 blok krizleri: geçim hareketi (`movement`, `dir: 'home'`) ve çizgisi aynı müttefiklerin anlaşmazlığı yalnız düşük halk havası, yavaş büyüme ya da gerginlik varken birikir; uzlaşması siyasi hareketi kapatmaz (`deal.dir`). Dönen talebin metni `KINDS[k].again` içinde dönüş sayısına göre değişir. Blok krizi sürerken acil olmayan ülke teklifleri bekler.
- V0.10.3.1 ithalat: ithal tüketim malının satışı yalnız fazla para `TUNE.fx.cashKnee` üstündeyken para çeker; ücret artışının bedeli bununla sıfırlanmaz (testi var).
- V0.10.3.1 çizgi hızı `Ln.speed`: yalnız yasalar başka çizgiyi belirgin farkla gösterirken artar; liderin tutumu ya da kongre tek başına hızlandırmaz.
- Test ve ölçüm kullanıcının bilgisayarında çalıştırılmaz: güncelleme bitince bir kez GitHub Actions'ta. Commit mesajında `[olcum]` yalnız ölçer, `[kampanya]` testlerle birlikte 24 kampanyayı ve raf ölçümünü çalıştırır.
- V0.11.5: kullanıcının bilgisayarında hiçbir test ya da simülasyon çalıştırılmaz, kısa yoklamalar da GitHub'da koşar. Hareketli blok ölçümü commit mesajında `[ortak]` ile.
- V0.10.4 büyük anlar `CW.Moments` (`sim/moments.js`, `s.mom`, `TUNE.mom`): her an bir kez, yılda en çok bir sahne, uzayda yalnız dünyada ilk olunca. Katkı başarı ayında verilir, sahneye bağlı değildir. Hedef, ceza ya da karar eklenmez. Zaten ödül veren başarıya aynı ödül ikinci kez yazılmaz (`had` satırı). Gerçek tarih kaynaktan doğrulanır; geç kalan oyuncu önde gösterilmez. Rafların sade cümlesi yalnız `Moments.shelf`'ten gelir.
- V0.10.5 görünüm: renkler yalnız `styles.css` başındaki değişkenlerden gelir; üstüne ikinci tema katmanı yazılmaz. Metin kontrastı en az 4,5; sarımsı zemin, altın renk, gölge yok. Büyük an sahnesi eski gazete renklerini `#scene.mom` içinde saklar. Görünüm değişince `tests/ui-tema.py` üç çözünürlükte koşulur (commit mesajında `[arayuz]`).
- V0.10.5 üst çubuk `ui/topbar.js`: yalnız okur; ek bilgi değerin yanında, işaret her zaman yazılır. Döviz tahmini `Forecast.nextRes` (ortak `F.step` çekirdeği ve KGB gideri), ay, politika, rezerv ya da etkin anlaşma maddesi değişince hesaplanır; çizimde yeni tahmin çalıştırılmaz. Dökümler `Advisor.breakdown` içindedir.
- V0.10.5 simülasyona dokunmaması gereken güncelleme `tools/compare-sim.cjs` ile önceki etikete karşı denetlenir.
- V0.11 harita: ortak mantık `ui/maplogic.js` (renk, yazı, bölge satırı, talep, cephe), WebGL çizimi `ui/mapgl.js`, yedek SVG `ui/map.js`; yeni bilgi önce `maplogic`'e yazılır, iki çizim de onu okur. WebGL açılmazsa, ekran kartı hızlandırması yoksa ya da bağlam kaybolursa SVG devreye girer. GitHub testleri WebGL için `window.CW_HARITA_ZORLA` kullanır.
- V0.11 harita verisi (`data/geo.js`, `data/regions.js`) kayda yazılmaz. V0.11.4'ten beri bölge listesini simülasyonda yalnız `sim/territory.js` okur (testi var); öteki modüller `CW.Land` üzerinden sorar. Geometriyi simülasyon hiç okumaz. Bölge ve merkez kaydı yalnız `ok: 1` ise gösterilir; `ok` ancak `docs/BOLGE_DOGRULAMA_0.11.md`'ye kaynak yazılınca konur. `bas` yılından önce talep yazılmaz.
- V0.11.4 toprak `CW.Land` (`sim/territory.js`, `sim/frontier.js`, `s.land`, `TUNE.land`): bir toprağın ya da bölgenin sahibi yalnız `Land.owner` ile okunur, yalnız `Land.move` ile değişir (`Mi.transfer` da onu çağırır). Devirde nüfus, üretim, kaynak ve tesis geçer, dünya toplamı korunur (testi var). Kayda yalnız olağandan farklı bölge yazılır; sakin bölge aylık hesaba girmez. Aşamalar `isgal`, `ilhak`, `butun`. Haritada parça anahtarı `Gm.key(s, toprak, bölge)`.
- V0.11.4 savaşta alınan bölge `Land.front` ve `Land.held` ile bulunur, sınır değişikliğinin tepkisi `Land.shock` ile verilir; kural bütün ülkeler ve SSCB için aynıdır. Masada `territory` maddesinin değeri `Land.deal`, verilebilme sebebi `Land.grounds`, konamayan yer `Land.fixed`. Talep, eski bağ, ilgi ve ayrılıkçılık ayrı okunur (`Land.tie`, `Land.sep`); ilgi tek başına sebep değildir.
- V0.11.4 `Land.roll(s, anahtar)` tohuma bağlı ayrı bir zardır, oyunun rastgelelik akışını kaydırmaz. Toprakla ilgili seyrek olaylarda `CW.rng` yerine bu kullanılır.
- V0.11.4 cumhuriyeti Rusya'ya bağlamak `CW.Merge` (`sim/merge.js`, `r.rus`, `TUNE.merge`): bağlanan cumhuriyet `s.reps` içinde kendi kimliğiyle kalır (`Merge.done`), `R_` bölgesi sayılmaz. Süre, olasılık ve bedel yalnız `Merge.quote` ile hesaplanır. Zorluk listeden değil durumdan çıkar.
- V0.11.4 tavan: sistem tavanıyla karşılaştırılan sayı yalnız `Economy.peakNow` (ABD'nin ulaştığı en yüksek kişi başı gelir, `e.usPeak`). `catchNow`/`catchRatio` bugünkü orandır; zafer, refah ve ekran onu kullanır. İkisi karıştırılmaz.
- V0.11.4 ekonomik zafer iki şart ister (`Victory.econConds`): `catchNow` ≥ 1 ve `peakNow` ≥ `TUNE.vic.econPeak`. Hedef, çubuk ve eksik yazısı yalnız buradan gelir.
- V0.11.4 verim geçişi `e.effGap` yalnız `usPeak` alanı olmayan eski kayıtta oluşur (`Economy.gapLeft`, `TUNE.sys.settle`). `sysEff` artışına genel sınır konmaz.
- V0.11.4 küçülme hedefli plan (`Plan.shrink`): itibar ve memnuniyet kazandırmaz; sonuç yazısı `Plan.verdict(F, kayıt)`.
- V0.11.4 durgunluk dosyası `CW.Stall` (`sim/stall.js`, `TUNE.stall`): neden listesi yazılmaz. Yeni bir verim freni `Economy.effTerms` ya da `Economy.brakes` içine eklenir ve `e.off` ile kapatılabilir olur (toplam testle denetlenir). `e.off` yalnız tahmin kopyasında bulunur. En ağır neden ekonomik sistemse yatırım önerilmez. Hesap `Stall.work` birimleriyle yürür: birim eklerken süreye göre karar verilmez, sonuç dilim boyundan bağımsız kalır (testi var); dosya hep bir sonraki ay kapanışında açılır. Reform sarsıntısı en ağır nedense ya da öneri yoksa dosya açılmaz; `gap` kalemi oyuncuya gösterilmez.
- V0.11.4 tahminde `Reform.month` ayda bir kez `Forecast.step` içinde çağrılır; `fxOnly` ile çağıran yasa ve reform adımını kendisi yürütür. Reform yükü yalnız `Reform.load` ile hesaplanır.
- V0.11.4 karşı atak yalnız pencere içindeki net kazancı sayar (`Surge.net`, `Surge.won`). Yurt içi yatırımın yeri `Loop.place` ile teklif, denetim ve başlatmada aynı seçilir.
- V0.11.4 raflar: ithal tüketim malı rafa yalnız `Economy.consShelf` ile çıkar (depo `e.consStk`). Döviz alımın yapıldığı ayda bir kez ödenir; toplam mal korunur.
- V0.11.4 iç savaş: yeni kurulan hareketin (`REB_`, `MUJ_`) `Ties` ilişkisi yoktur; ona destek kararı `Region.kin` ile verilir. Bölünme ölçümü `tools/measure-split.cjs`.
- V0.11.4 toprak ölçümü `tools/measure-land.cjs` (oynayışlar `tools/land-plays.cjs`); commit mesajında `[toprak]` V0.11.3 ile karşılaştırır.
- V0.11.5 güçlenen ortak `CW.Partner` (`sim/partner.js`, `s.blocs.prt`, `TUNE.prt`): ülke listesi yazılmaz; iten ve tutan her etki `P.parts` içinde adlı kalemdir. İstekler `Bloc.KINDS` türüdür (`equal`, `centre`, `market`, `own: 1`) ama kendi sırasında yürür: birikim `s.blocs.prt[ülke].v`, açık istek `s.blocs.pc`, geçmiş `s.blocs.plog`, dosya `bl_ask`, açılış `P.open`. Aynı anda tek ortak isteği, blok kriziyle aynı ay gelmez. Önderlik isteği yalnız `P.lead` ile (hedef + büyüklük) okunur. Reddetmeye ceza eklenmez, uzaklaşma yalnız `Needs.drop` ile sebebi yazılarak olur. Etki ağırlığı her yerde `Influence.wt` ve `Victory.wt` ile okunur, ham `suStatus` tablosuyla değil. Çin'in eski zinciri (`P.oldChain`) varken eşitlik isteği buradan açılmaz.
- V0.11.5 bölgesel rekabetler `CW.Rivalry` (`sim/rivalry.js`, `s.riv`, `TUNE.riv`): çiftler yalnız `Region.AGENDA`'dan gelir. Dosya bağımız yoksa ya da yıl yoğunsa açılmaz; aynı ikili yalnız `V.changed` bir neden bulursa döner. Yazılan ve uygulanan etki aynı `V.plan` hesabından gelir. İç savaşta silah desteği `V.arms` ile `Region.ext`'e girer, en çok 3. düzey; `TUNE.land.ic` eşikleri gevşetilmez.
- V0.11.5 büyüme: hızlı büyümenin yavaşlaması yalnız `World.cool` (`c.hot`, `TUNE.hot`) ile, her ülke için aynı kuralla yapılır; ülkeye özel fren eklenmez, kayıttaki büyüklük küçültülmez. Çin'de reform `World.canReform` olmadan başlamaz. Ölçüm: `tools/measure-growth.cjs`.
- V0.11.5 karşı teklif bedeli yalnız `Influence.counterCost`; yetki seçeneği `Influence.fit` ile sınıra sığanı karşılar, sığmayanı sorar. İç savaşta kaybeden taraf `Rivalry.losing` ile bulunur.
- V0.11.5 kurallar: `org` (yalnız petrol fiyatı) ve `inst` (yalnız bütçe anlaşmazlığı); siyasi konu eklenmez. Aynı cevap sayacı `Rules.answered` yalnız arayüzden çağrılır, kural kendiliğinden açılmaz.
- V0.11.6 dünya pazarı `CW.Market` (`sim/market.js`, `s.mkt`, `TUNE.market`): fiyat yalnız `M.terms` içindeki adlı kalemlerden çıkar, sebep cümlesi de oradan gelir. Petrol hedefi `World.oilTarget` × `Market.oil`. Döviz şoku yalnız `Market.fxShock` ve `fxCut` ile üretime geçer (enerji ve tarım dışında). `view`, `cutFor` durumu değiştirmez.
- V0.11.6 kömür ve demir `Supply` içinde `iron` anahtarıdır; uranyum gibi ticarette ana malın yanında gelir (`SIDE`), `Loop.good` değişmez. Yerli havza ve dış maden seçeneği yalnız kaynak daralınca görünür.
- V0.11.6 tesis eskimesi `CW.Plant` (`sim/plant.js`, `s.plant`, `TUNE.plant`): getiri yalnız `Plant.mult` ile azalır (dış tesis ve `FX.BIG`). Yurt içi tesise ikinci bir eskime eklenmez. Dosya `plant_old`, kural `plant`. Kaza zarı `Land.roll`.
- V0.11.6 ağır borç: etki yalnız `Economy.debtTarget` (yatırımdan çekilen pay, `e.debtDrag` ile yavaş yerleşir) ve `Economy.debtCost` (yeni proje bedeli) ile, `TUNE.debt`. Eşik altında etkisi yoktur.
- V0.11.6 devir özeti `Heritage.handover` ve `Heritage.says` yalnız okur; `s.devir` ekran gösterilince silinir. Karar ya da ceza eklenmez.
- V0.11 ülke adları ekran kartında çizilir (`ui/mapglyph.js` harf dokusu, `mapgl.js` harf tamponu): 2D canvas'a harf harf yazı eklenmez, tampon yalnız sahiplik ya da ad değişince kurulur. Ticaret hattı yalnız `live` ve bozulmamış maddeden, from/to arasında (`MapLogic.flows`); uzaktan en çok 12.
- V0.11 harita boştayken çizim yapmaz; ay geçişinde yalnız renk ve gerekiyorsa el değiştiren toprağın adı yenilenir. Harita değişince `tests/ui-harita.py` koşulur; kare hızı GitHub'da ölçülmez. V0.11.1'de kullanıcının bilgisayarında "Harita hız testi" ile ölçüldü: adlar açık ortalama 60, en yavaş 59; adlar kapalı 60 ve 60 kare/sn (1140×788, AMD Radeon Graphics, D3D11); hedef 55/45. Harita çizimi değişirse bu değerlerle karşılaştırılır.
- V0.11.1 tekrarı azaltan araçlar (`sim/orders.js`, `ui/ordersui.js`): `CW.Orders` yeni kural koymaz; yalnız `Dp.act`, `Dp.propose`, `Dp.proposeStatus` ile, aynı bedelle çalışır, rastgelelik kullanmaz. Yetki dışı adımlar `O.askFor` içindedir. `CW.Pace` yalnız okur: yeni önemli gelişme türü `Pace.why` içine eklenir. Kuruluş gerekçesi `Dp.orgWhy`, karar hesabı `Dp.orgUtility` ile aynı kalmalı (testi var). Hamle sınırı ya da bekleme eklenmez.
- V0.11.1 kalıcı kurallar `CW.Rules` (`sim/rules.js`, `ui/rulesui.js`): kapalı başlar, kapalıyken oyun değişmez; kritik dosya hiçbir kurala girmez. Yeni rutin dosya türü `Rules.K` içine eklenir.
- V0.11.1 yardım: `Dp.ONCE` türleri (aid, mil_aid) aynı ülkeye iki kez ödenmez (`Dp.supersede`). İmzadan önceki bedel yalnız `Dp.costOf`, döküm `Dp.aidRows` ile yazılır. Derinlik dökümü `Dp.depthView`; aynı taslağın maddeleri yalnız stratejik ortaklıkta sayılır.
- V0.11.1 yardım kesintisi: süren yardımı küçülten imzanın bedeli yalnız `Dp.cut` ile hesaplanır, `Dp.cuts` ile önceden yazılır; `Dp.sign`'ın `own` parametresi yalnız oyuncunun bedelini gördüğü imzada verilir, ötekiler sırada bekler. Bitecek yardımlar `Dp.aidEnding`, uzatma metni `Renew.leanTxt`.
- V0.11.1 Washington kuralının önerilen sınırı `Influence.faDef`; uzatma kuralında hazır seçim yardımsızdır (`i: 1`), eski kayıttaki `i: 0` yardımlı kalır.
- V0.11.1 ticaret: blok üyeliği hacmi ya da dövizi azaltmaz; yakınlaşma toplam kazancı düşürmez (testi var).
- V0.11.1 düşük savunma `Influence.prot` (`s.prot`, `TUNE.prot`): alan yalnız eşiğin altında oluşur; varsayılan oyunda hiç oluşmaz (testi var).
- V0.11.1 sonuç ekranları `ui/resultui.js` yalnız okur: `Loop.finished`, `Loop.split`. Komşu tonları ve küçük ülke kuralı `MapLogic.shades/small/nameUp`; ton farkı lejanta yazılmaz.
- V0.11.2 mal ihtiyacı `CW.Supply` (`sim/supply.js`, `s.econ.res`, `TUNE.supply`): ihtiyaç ekonomiden, yerli üretim yalnız yatırımdan gelir; `view/fixes/why` yalnız okur. Eksik yatırım verimini düşürür, yurt içi yatırım, program ve silah projelerini geciktirir (`R.pace`, en az 0,4), kalıcıysa rafları düşürür (`R.goodsCut`); inşaatı durdurmaz, bedeli artırmaz. Süre her yerde `R.eta` ile yazılır. Dış maden önerisi eksiğin en az dörtte birini kapatır (`TUNE.loop.minCov`). Yerli tesis kalan eksiğe göre büyür (`homeAim`, en çok `homeMax` kat). Kart önerirken ülkenin payına bakar (`depWarn`): yeni çözüm eklerken bütün kaynakları tek ülkeye bağlamayın; `measure-supply.cjs … kayip` ile ölçülür. Uranyum `Supply.seen` olmadan hiçbir ekranda görünmez. Kart yalnız kalıcı ve büyük eksikte açılır. Katsayı değişince `[mal]`, tarih bandı şüphesinde `[bant]` ile ölçülür; tek oyunun 1990 değeri kanıt sayılmaz.
- V0.11.2 kim kime muhtaç `CW.Needs` (`sim/needs.js`, `s.needs`, `TUNE.needs`): sabit ülke listesi yazılmaz, ihtiyaç yalnız durumdan adlandırılmış kalemlerle çıkar; uydular girmez; rastgelelik kullanmaz. Ekonomik, stratejik ortaklık ve ittifak oyuncu için `Needs.propose` ile istenir (isteği karşılar, sonra `Dp.proposeStatus`). Yeni istek türü mevcut `Loop` yatırımı ya da `Diplomacy` maddesidir. Statüyü düşüren her yeni kod önce `Needs.mark` ile sebep yazar; sebepsiz ayrılık hatadır (testi var). İstenen şeyin bedeli `Needs.costTxt` ile imzadan önce yazılır; reddetmeye ceza eklenmez. Ölçüm: `tools/measure-needs.cjs`, commit mesajında `[muhtac]`.
- V0.11.2 ABD'nin pahalı petrole uyumu `US.oilHit` (`TUNE.usoil`): petrol fiyatının ABD'ye etkisi yalnız buradan okunur. Tarih bandı saparsa önce rastgele olayın yılına bakılır (`tools/measure-us.cjs`); bant gevşetilmez.
- İstekte geçmeyen bir ülkenin ekonomisi, kullanıcıya sorulmadan değiştirilmez (karar, 26 Aralık 2026).
- V0.10.4 fotoğraflar `src/img/*.webp` (960 px, gömülü toplam en çok 1,2 MB); resimde yazı olmaz, orijinal PNG depoya konmaz.
- V0.10 rutin devri `CW.Routine.EV`: yalnız kritik olmayan dosyalar; devir oyuncunun açık isteğiyle başlar, döviz payını aşan dosya oyuncuya kalır.
- Devletlerarası sınır savaşı bir devleti haritadan silemez; tam ilhak yalnızca ilhak hedefli savaşta.
- Benzer dosyalar kurum raporunda birleşir (ör. `rival_dossier`, Dışişleri yetki çerçevesi `s.fa`). Otomasyon oyuncunun bütçesini ve yetkisini aşmaz; stratejik kararlar oyuncuda kalır.

## Kod stili

- Değişken ada ya da sayıya gelen ek elle yazılmaz: `CW.ek(ad, 'in' | 'e' | 'de' | 'deki' | 'den' | 'i')`, sayıda `'si' | 'sini' | 'ler'` (testi var).
- Türkçe kullanıcı metinleri, Türkçe yorumlar. Kısa, açıklayıcı fonksiyon adları (`Economy.brief`, `World.profile`).
- Yeni ülke davranışı, olay ya da mekanik eklerken: veri + simülasyon etkisi + arayüzde gerekçe + hedefli test birlikte gelmeli.
- Kalibrasyon sayıları "KALİBRASYON" yorumuyla işaretlenir; tarihsel kesinlik iddia etme.
- V0.8.3: yeni ya da yeniden ayarlanan denge katsayıları `src/data/tuning.js` (`CW.TUNE`) içine konur; modülde aynı sayıyı ayrıca tutma.
- V0.8.4 erken uyarı (`sim/warn.js`) simülasyonu DEĞİŞTİRMEZ: oyunun RNG'sine ve `CW.uid` sayacına dokunmaz, yalnızca `s.warn` ve `s.notes`a yazar (testi var). Yeni öneri türü eklerken `W.exec` beyaz listesine gerçek bir motor işlemi bağlayın; sahte işlem eklemeyin.
- V0.8.6 tarihin hükmü (`sim/legacy.js`) de yalnızca kayıt tutar: RNG'ye, `CW.uid`'ye ve oyun geçmişine dokunmaz; yalnızca `s.legacy`, dönem karnesi (`term.score`) ve kendi kimlikli bildirimini yazar (testi var). Prezidyum hizip görüşleri bilgi amaçlıdır, parti desteğini değiştirmez. Katsayılar `CW.TUNE.legacy` içinde.
- V0.8.7 beş yıllık planlar (`sim/plan.js`) gerçek bir mekaniktir (verimlilik, hizip onayı, memnuniyet) ama rastgelelik kullanmaz. Hedefler `CW.Forecast` ile hesaplanır (`fcBias` düzeltmesiyle); Gosplan varsayılanı yatırım yapısını DEĞİŞTİRMEZ (müdahalesiz oyun ve tarih bantları buna dayanır). Plan etkileri adlandırılmış kalemlerdir: hizip nedeni "Beş yıllık planın itibarı", memnuniyet kalemi "Beş yıllık plan: tutulan ve tutulmayan vaatler". Katsayılar `CW.TUNE.plan`.
- V0.8.8 oynanış günlüğü (`sim/playlog.js`) yalnızca kayıt tutar (testi var); oyuncu eylemleri `U.res` üzerinden, gezinme eylemleri `U.LOG_SKIP` ile dışarıda. Yayınlanan sayfada yıl kayıtları veri deposuna (`playlog/<kampanya>-<yıl>`) gider (`ui/playlogui.js`).
- V0.8.8 Prezidyum hırsları (`sim/ambition.js`), Çin kararları (`sim/chinaai.js`), 1991 sonrası olaylar (`sim/post91.js`) ve Batı'daki tarihsel liderler (`Leaders.DEMHIST`) rastgelelik kullanmaz: zamanlama tohuma bağlı sabit aydır. Kişisel hedefin sadakat etkisi `Politics.charLoyalty` içinde adlandırılmış bileşendir.
- V0.8.8: `window.confirm` / `alert` KULLANMAYIN (yayınlanan sayfada çalışmaz). Onay için `if (!U.conf('…')) return;` (sayfa içi pencere, eylemi yeniden çalıştırır), dosya vermek için `U.saveFile`, panoya `U.copyText`.
- Arayüz eklentileri çekirdek fonksiyonları sarmalamaz; `U.hook(ad, fn)` ile kaydolur (app.js başındaki listeye bak). Yeni bir kanca noktası gerekiyorsa app.js'ye `U.runHooks` çağrısı ekle.

## GitHub çalışma kuralları

- `main` oynanan, doğrulanmış sürümdür. Her sürüm testleri geçip kullanıcı onaylayınca pull request ile `main`'e birleşir; doğrudan `main`'e yazılmaz.
- Sürüm başına tek dal (`v0.9.5` gibi). Ayrı doğrulama dalı açılmaz; CI aynı dalda çalışır. Birleşen dal silinir.
- Her teslim bir git etiketi (`v0.9.5`) ve derlenmiş HTML'in eklendiği bir GitHub Release ile işaretlenir.
- Commit mesajları Türkçe karakterlerle yazılır (ASCII'ye çevrilmez).
- Ham ölçüm ve rapor dosyaları `docs/raporlar/` altına konur; `docs/` ana belgeler içindir (STATUS, TASARIM, ARCHITECTURE, oyun testleri).
- Her sürümün değişiklik günlüğü 5–10 maddelik "oyuncu için ne değişti" özetiyle başlar; teknik ayrıntı altta.
- `docs/STATUS.md` tek doğruluk kaynağıdır: sürüm, son test sonuçları, bilinen sorunlar, açık hedefler her teslimde güncellenir.
- Arayüz testi yerelde çalıştırılamıyorsa GitHub Actions sonucu kabul edilir; çalıştırma bağlantısı ve sonuç satırları raporlanır.
