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
node tests/run-tests.cjs          # 697 test (V0.12.2), tamamı geçmeli; tests/test-results.txt'i günceller. GitHub'da --parca 1/4 … 4/4 olarak aynı anda çalışır
node tests/history.cjs            # 21 tarih bandı (GitHub'da 5,7,11 ve 3,21,33); herhangi bir sapmada çıkış kodu 1
node tests/scenarios.cjs          # 7 oynanış senaryosu + Denetim bölümü (uygulanamayan karar, geçersiz sayı)
node tests/fuzz.cjs 3 420         # çökme, NaN/Infinity ve uygulanamayan karar kontrolü
python3 tests/ui-smoke.py         # Playwright: arayüz duman testi (116 kontrol), JS hatası olmamalı
python3 tests/ui-harita.py        # V0.11 harita: tıklama, küre, adlar, talep çerçevesi, yedek harita, görüntüler (41 kontrol)
```
Yüzlerce kampanya simülasyonu çalıştırma. Çalıştırmadığın testi başarılı diye raporlama.

## Kayıt uyumluluğu kuralları

- V0.9 şeması: `CW.Save.VERSION = 3`, `CW.Save.SCHEMA = '0.9'`; dosyada `{app, v, schema, ver, state}`. V0.8.x ve öncesi (v1/v2) kayıtlar TAŞINMAZ: `CW.Save.OLD_MSG` ile açık mesaj, `{ok:false, old:true}`; dosyaya dokunulmaz, çökme olmaz. Farklı şema da reddedilir. (Oyuncu kararı: eski kayıtların yeni sisteme taşınması gerekmiyor.)
- V0.8 taşıma zinciri yalnızca başvuru için `CW.Save.MIGRATIONS_V08` olarak durur, çalışmaz. V0.9 zinciri `CW.Save.MIGRATIONS` (ilk id 1). Yeni bir onarım gerekirse listenin SONUNA yeni `id` ile ekle; adımlar idempotent. Yükleme sırası: `migrate` (yalnız küçük varsayılanlar) → `validate` → zincir → deneme ayı.
- Tanımı bulunmayan karar dosyası sessizce silinmez: onarım listesine ve oyuncu bildirimine yazılır.
- Yeni durum alanlarını okurken her zaman varsayılan kullan (`s.flags.x || 0`, `(s.events.timed || [])`).
- Testler: "Eski (v1/v2) kayıtlar açık mesajla reddedilir" ve "kayıt-yükleme döngüsü durumu değiştirmez" korunmalı.

## Her işte geçerli sistem kuralları

Bir sistemi değiştirmeden önce `docs/SISTEM_KURALLARI.md` içindeki bölümünü okuyun: ekonomi, döviz, kaynaklar ve yatırım; dış politika, anlaşmalar, blok ve ABD; iç siyaset, liderler ve toplum; savaş, toprak ve harita; KGB, kurallar ve otomasyon; ekranlar, sunum, kayıt tutan sistemler.

- `sim/guard.js` (`CW.Guard`): aralık ve yapı bekçisi. Test modunda (`CW.Guard.test = true`) her aylık adımdan sonra ihlali adım adıyla kaydeder (`CW.Guard.errors`), oyunda ay sonunda sessizce onarır ve `s.diag`'a yazar. Bekçi ihlali bir hatadır: kaynağı düzeltilir, bekçiye yaslanılmaz.
- Ortak sınırlayıcılar: küresel gerilim yalnız `CW.tens(s, d)` ile değişir (0–100); ortadan kalkan ülke `CW.countryGone(s, id)` ile kuruluşlardan düşer; sömürge desteği `CW.colSup(col)` ile doyar (0–1).
- Anlaşma maddeleri taraflara göre uygulanır; "SSCB her anlaşmanın tarafıdır" varsayımı yapılmaz (`Dp.hasSU`). Faiz `Dp.rate(c)` (%0 geçerlidir).
- Tarihsel olaylar koşullu kanca olarak eklenir (`sim/hooks.js`, `CW.Hooks.def`): pencere, `cond` (null ya da gerekçe metni), `fire`, isteğe bağlı `alt`. Yalnızca tarihe bağlı yeni olay eklenmez. Denetim listesi `docs/OLAY_DENETIMI_0.9.md`.
- V0.9 sis: yabancı ülkelerin gizli değerlerini (odaklar, gerçek istikrar, sol, parti örgütü, darbe riski, yabancı faaliyet) arayüzde, önizlemede ve uyarıda yalnız `CW.Know` üzerinden gösterin (`Know.num`, `Know.focs`, `Know.coupRisk`). Gerçek değer ekrana yazılmaz. Know RNG kullanmaz.
- V0.9 tahmin: ekonomik tahminler, planlar ve uyarılar tek çekirdeği (`CW.Forecast.step`, dünya akışları `Forecast.world`) kullanır; ayrı tahmin hesabı yazmayın.
- V0.10 okuma saflığı: `view/of/read/outlook/stance` gibi okuma işlevleri ve önizlemeler durumu değiştirmez (alan da oluşturmaz); yazma yalnız aylık adımda ve seçenek etkisinde olur (`tests/statesmanship.cjs` denetler).
- V0.10.2 tempo: bir yılda `TUNE.pace.quiet` dosya geldiyse aciliyeti olmayan ülke talepleri bekler (`Events.busy`). Yeni tekrarlı ve acil olmayan dosya eklerken aynı denetimi kullanın.
- Test ve ölçüm kullanıcının bilgisayarında çalıştırılmaz: güncelleme bitince bir kez GitHub Actions'ta. Commit mesajında `[olcum]` yalnız ölçer, `[kampanya]` testlerle birlikte 24 kampanyayı ve raf ölçümünü çalıştırır.
- V0.11.5: kullanıcının bilgisayarında hiçbir test ya da simülasyon çalıştırılmaz, kısa yoklamalar da GitHub'da koşar. Hareketli blok ölçümü commit mesajında `[ortak]` ile.
- V0.10.5 simülasyona dokunmaması gereken güncelleme `tools/compare-sim.cjs` ile önceki etikete karşı denetlenir.
- V0.11.4 `Land.roll(s, anahtar)` tohuma bağlı ayrı bir zardır, oyunun rastgelelik akışını kaydırmaz. Toprakla ilgili seyrek olaylarda `CW.rng` yerine bu kullanılır.
- İstekte geçmeyen bir ülkenin ekonomisi, kullanıcıya sorulmadan değiştirilmez (karar, 26 Aralık 2026).

## Kod stili

- Değişken ada ya da sayıya gelen ek elle yazılmaz: `CW.ek(ad, 'in' | 'e' | 'de' | 'deki' | 'den' | 'i')`, sayıda `'si' | 'sini' | 'ler'` (testi var).
- Türkçe kullanıcı metinleri, Türkçe yorumlar. Kısa, açıklayıcı fonksiyon adları (`Economy.brief`, `World.profile`).
- Yeni ülke davranışı, olay ya da mekanik eklerken: veri + simülasyon etkisi + arayüzde gerekçe + hedefli test birlikte gelmeli.
- Kalibrasyon sayıları "KALİBRASYON" yorumuyla işaretlenir; tarihsel kesinlik iddia etme.
- V0.8.3: yeni ya da yeniden ayarlanan denge katsayıları `src/data/tuning.js` (`CW.TUNE`) içine konur; modülde aynı sayıyı ayrıca tutma.
- V0.8.8: `window.confirm` / `alert` KULLANMAYIN (yayınlanan sayfada çalışmaz). Onay için `if (!U.conf('…')) return;` (sayfa içi pencere, eylemi yeniden çalıştırır), dosya vermek için `U.saveFile`, panoya `U.copyText`.
- Arayüz eklentileri çekirdek fonksiyonları sarmalamaz; `U.hook(ad, fn)` ile kaydolur (app.js başındaki listeye bak). Yeni bir kanca noktası gerekiyorsa app.js'ye `U.runHooks` çağrısı ekle.

## GitHub çalışma kuralları

- `main` oynanan, doğrulanmış sürümdür. Her sürüm testleri geçip kullanıcı onaylayınca pull request ile `main`'e birleşir; doğrudan `main`'e yazılmaz. İstisna: yalnız belge değişen iş (oyun kodu, test ve derleme dosyası değişmez) `main`'e doğrudan yazılabilir, commit mesajına `[skip ci]` konur (karar, 29 Aralık 2026).
- Sürüm başına tek dal (`v0.9.5` gibi). Ayrı doğrulama dalı açılmaz; CI aynı dalda çalışır. Birleşen dal silinir.
- Her teslim bir git etiketi (`v0.9.5`) ve derlenmiş HTML'in eklendiği bir GitHub Release ile işaretlenir.
- V0.12.2: Release'e bilgisayarda derlenen değil, `main` birleşme commit'inde CI'ın (`derle`, Linux) derlediği HTML ve `.sha256` dosyası konur. Linux ile Windows derlemesinin sha256'sı aynı değilse (`derle-ayni` işi) yayınlanmaz. Kaynaklar LF'dir (`.gitattributes`).
- Commit mesajları Türkçe karakterlerle yazılır (ASCII'ye çevrilmez).
- Ham ölçüm ve rapor dosyaları `docs/raporlar/` altına konur; `docs/` ana belgeler içindir (STATUS, TASARIM, ARCHITECTURE, oyun testleri).
- Her sürümün değişiklik günlüğü 5–10 maddelik "oyuncu için ne değişti" özetiyle başlar; teknik ayrıntı altta.
- `docs/STATUS.md` tek doğruluk kaynağıdır: sürüm, son test sonuçları, bilinen sorunlar, açık hedefler her teslimde güncellenir.
- Arayüz testi yerelde çalıştırılamıyorsa GitHub Actions sonucu kabul edilir; çalıştırma bağlantısı ve sonuç satırları raporlanır.
