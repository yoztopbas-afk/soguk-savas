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
2. **Harcanabilir siyasi yetki puanı / aylık eylem sınırı YOK.** Kısıtlar gerçektir: bütçe, döviz, Merkez Komitesi desteği, hizip tepkisi, karşı tarafın kabulü, devlet aygıtının kapasitesi (`sim/capacity.js`: aşırı yük işlemi engellemez, yavaşlatır), süre. Fiziksel süreçler (silah teslimatı, darbe hazırlığı) dışında bekleme süresi ekleme.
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

- Hedef: 8 GB RAM'li düşük donanım. Aylık hesap ortalaması 1953'te ~10 ms, 2006 kaydında ~27 ms (Node, test makinesi; V0.8.3'te ilişki güncellemesi hafıza dizinine geçti). 60 ms'yi aşma.
- Harita geometrisini her ay yeniden üretme; yalnızca `fill` ve kaplamalar güncellenir (`Map.recolor`). Etiketler yakınlaştırmada `requestAnimationFrame` ile yeniden yerleşir.
- Duraklatılmışken zamanlayıcı çalışmaz (yalnızca "Otomatik" açıkken `setInterval`). Gereksiz animasyon ekleme.
- Tüm ülkeler arası yoğun ilişki matrisi tutma; seyrek `s.pairs` ve anlaşmaları kullan.

## Test komutları (tek worker)

```
node tools/build.cjs
npm run test:quick                # QUICK=1: yavaş testler atlanır (~1 dk); geliştirme sırasında
node tests/run-tests.cjs          # 163 test (V0.8.8), tamamı geçmeli; tests/test-results.txt'i günceller (~3–4 dk)
node tests/history.cjs            # 21 tarih bandı; herhangi bir sapmada çıkış kodu 1
node tests/scenarios.cjs          # 7 oynanış senaryosu + Denetim bölümü (uygulanamayan karar, geçersiz sayı)
node tests/fuzz.cjs 3 420         # çökme, NaN/Infinity ve uygulanamayan karar kontrolü
python3 tests/ui-smoke.py         # Playwright: arayüz duman testi (60 kontrol), JS hatası olmamalı
```
Yüzlerce kampanya simülasyonu çalıştırma. Çalıştırmadığın testi başarılı diye raporlama.

## Kayıt uyumluluğu kuralları

- Kayıt şeması sürümü `CW.Save.VERSION` (şu an 2) ve `s.v`. Şema v1→v2 dönüşümü `CW.Save.migrate` içinde.
- V0.8.3: sürümler arası onarımlar `CW.Save.MIGRATIONS` zincirinde (turn.js). Yeni bir onarım gerekiyorsa listenin SONUNA yeni `id` ile ekle; adımlar idempotent olmalı. Uygulanan son adım `s.mig`'de tutulur, yeni oyunlar en son `id` ile başlar. Yükleme sırası: `migrate` → `validate` (bozuk çekirdek yapıyı reddeder, geçici listeleri onarır) → zincir → deneme ayı.
- V0.3 yeni alan: `s.warPrep` (isteğe bağlı; yoksa `WarPlan.prep` boş kabul eder). Şema sürümü değişmedi (2).
- Yeni durum alanlarını okurken her zaman varsayılan kullan (`s.flags.x || 0`, `(s.events.timed || [])`).
- `tests/run-tests.cjs` içindeki "Eski sürüm (v1) kayıtları dönüştürülerek yüklenir" testi korunmalı; yeni sürüm için benzer test ekle.

## Kod stili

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
