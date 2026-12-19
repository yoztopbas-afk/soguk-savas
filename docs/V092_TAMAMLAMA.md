# V0.9.2 tamamlama kaydı

14 Aralık 2026. Kullanıcının yapıştırdığı tamamlama talimatı görev kapsamıdır; ZIP belgeleri aday değişiklik ve eski test kanıtıdır.

## Başlangıç

- Asıl çalışma: C:/Users/Sadi/Documents/soguk-savas-v092. İlk verilen klasör Git deposu olmayan 0.1.3 projesidir; dosyaları korunmuştur.
- GitHub v0.9.2 başlangıcı: ea7be05c669e6891e116e5dd4a217dcc6447b1b1. İlk sekiz aday düzeltme zaten ayrı commit'lerdedir.
- Yerel başlangıç: build 0; unit 239/239 (276,8 sn); history 21 bant/0 sapma (35,5 sn); 7 senaryo (19,6 sn); fuzz 3x420 (43,1 sn), uygulanamayan karar 0. UI, boş RAM 400 MB'a düştüğünde kendi süreç ağacı durdurularak kesildi; başarılı değildir.
- Yerel kanıt: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/baseline. Testler tek worker ve sıralı çalıştı; örneklenen Node RSS 190–235 MB. Sistem toplam RAM 7.722.768 KiB.
- CI doğrulama dalı: v0.9.2-dogrulama. İş akışı yalnız bu dala push ile çalışır; geliştirme dalına ve canlı sürüme yayın yapmaz. Yerel UI bellek baskısı nedeniyle görev metnindeki izin kapsamında kullanılıyor.

## Kalan kapsam

09 tarafsızlık ve kuruluşlar; 10 ortak anlaşma doğrulaması; 11 görevden ayrılma; 12 süreli haklar; 13 kriz tavizi; 14 eski tarafsızlık bağları; 15 lider/seçim; 16 KGB ve nüfus gösterimi. Aday yamalar dışında finansman kapasitesi, yeni cumhuriyet GSYH kapsamı, bağımsızlık siyasi profili, Kuzey Kore başlangıcı ve günlük bütünlüğü ayrıca denetlenecek.

Tamamlanma koşulları: bağımsız düzeltme başına altı test; iki 1978 kaydında idempotent onarım ve kayıt döngüsü; 36 ay aktif karar testi; sınırlı aktif stratejiler; karşılaştırılabilir performans; gerçek sonuçlara dayalı STATUS ve §30; en son sürüm 0.9.2 ve teslim HTML'i. Tamamlanmadan sürüm numarası artırılmayacak.

## 09 — Tarafsızlık ve kuruluş katılımı (doğrulamada)

Kök neden: statü teklifleri ve kuruluş kurma/davet yolu aynı vetoları kullanmıyor; tarihsel kanca üyeliğin sonucunu kontrol etmiyor. Kaynak: diplomacy.js, hooks.js, orgs.js. Dört yeni regresyonla toplam 15 hedefli V0.9.2 kontrolü geçti (yaklaşık 1 sn). Tarafsızlık kaldırılmışsa Finlandiya ve işgali bitmiş Avusturya ülke kimliği nedeniyle kalıcı yasakla karşılaşmaz. Tam altı test henüz bu aday için çalışmadı; geliştirme dalına aktarılmadı.

### V0.9.2 hazırlık — 14 Aralık 2026
- Devralınan dal: ea7be05 (ilk sekiz düzeltme mevcut). Orijinal 1978 kayıtları ve ZIP depo dışında tutuldu.
- Başlangıç CI doğrulaması: [Actions 49287910475](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49287910475). Altı komutun çıkışı 0: build; unit 239/239 (193 sn); history 21 bant/0 sapma (26 sn); 7 senaryo (14 sn); fuzz 3x420 (31 sn); UI 64/64 (74 sn). Tek worker ve sıralı.
- Yerel UI kontrolü sistem RAM kullanımı %95'e yaklaşınca kendi süreç ağacı durdurularak kesildi; başarı olarak sayılmadı. Ham yerel çıktı ve ayrıntılı ilerleme docs/V092_TAMAMLAMA.md içinde.
- Tarafsızlık/kuruluş adayı doğrulama dalında; tam test sonucu gelmeden geliştirme dalına alınmayacak. V0.9.2 tamamlanmadı, sürüm numarası artırılmadı.

09 adayının ilk tam CI koşusu (49288126488): build geçti; unit 241 geçti / 2 kaldı (315 sn), kalan komutlar başarısızlıkta durdu. SEATO/CENTO/ANZUS kurucu garantörleri mevcut bölge kurallarında eksikti; üyelik vetoları atlanmadan uygunluk listeleri düzeltildi. Gündem testinin üçüncü kuruluş beklentisi için bağımsız kanıt: aynı seed 381, 48 ay, ea7be05 kodunda UN.agenda=2 ve brd_nato=1; düzeltilmiş kodda UN.agenda yok ve tekrar brd_nato olayı yok. Koşula bağlı savaşların sayısı gündem birim testi önkoşulu değildir. Eşik (>=3), 48 ay, NATO/COMECON beklentileri korunup açık kurgusal ekonomik kuruluş fixture'ı eklendi. Yeni hedefli set 18/18 geçti. Aynı iki hatayı taşıyan sonraki CI koşusu 49289014886 iptal edildi; başarı sayılmadı. Son kaynak için tam altı test yeniden gerekli.

09 ikinci tam koşusu (49290819814): build geçti; unit 243 geçti / 1 kaldı (174 sn). Tek başarısızlık: erken uyarı testinde 19 öneri doğdu; 19/19 geçerli yanıt, çökme ve geçersiz sayı yoktu. Testin n>20 beklentisi kaynak hata değil, pasif oyunun tesadüfi kriz miktarına bağlı kapsama önkoşuluydu. Orijinal iki seed ve 3x60 ay denemeleri, n>20 eşiği ve bütün hata kontrolleri korundu; ayrıca kurgusal, deterministik kıtlık/gıda/enerji/döviz fixture'ı ile kapsam sağlandı. Hedefli kontrol 32/32 öneride geçerli yanıt verdi (7,5 sn). Eşik gevşetilmedi ve eski senaryolar silinmedi. Tam altı komut son test fixture'ı için yeniden gerekli.

### V0.9.2 / 09 — Tarafsızlık ve kuruluşlar (doğrulandı)
- Commit: 4802e3fe7638cd8a570d68689757bc91fa1a9445. CI kaynak adayı a4e2ee3 ile src ve tests/run-tests.cjs farkı yoktur.
- [Actions 49291766437](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49291766437): build 0; unit 244/244 (234 sn); history 21 bant/0 sapma (39 sn); 7 senaryo (21 sn); fuzz 3x420 (46 sn), hatalı tohum/uygulanamayan karar 0; UI 64/64 (76 sn). Altı çıkış kodu 0, tek worker ve sıralı.
- Kaynak: diplomacy.js, hooks.js, orgs.js; beş yeni regresyon ve iki eski testte deterministik, açık kurgusal fixture. Eşikler korunmuştur; gerekçe ve başarısız ara koşular V092_TAMAMLAMA.md içinde.
- Kuruluş kurma/davet/imza veto kurallarını uygular; reddedilen kuruluş girişimi kısmi durum veya kimlik tüketmez. Tarafsızlık kaldırılmışsa ülke kimliği kalıcı yasak değildir. NATO'ya zaten üye Batı Almanya için tekrar katılım olayı doğmaz; başarısız katılım başarılı sayılmaz.
- Ham CI günlüğü: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-09-success.log. V0.9.2'nin tamamı henüz bitmedi; sırada ortak anlaşma doğrulaması ve süreli haklar var.

### V0.9.2 / 10 — fix: ortak anlaşma doğrulamasını ve gerçek askerî yardım aktarımını uygula (doğrulandı)
- Kök neden/sonuç: İmza doğrulamayı atlıyordu ve bölgesel AI tanımsız arms maddesi üretiyordu. Oyuncu/AI ortak doğrulama kullanır; üçüncü taraf yardımı gerçek stoktan gelir, SSCB faydası ve aynı ay mükerrer aktarım üretmez. Migration 4 eski madde ve adını onarır.
- Kaynaklar: `src/data/tuning.js`, `src/sim/diplomacy.js`, `src/sim/region.js`, `src/sim/ties.js`, `src/sim/turn.js`, `src/sim/world.js`, `tests/run-tests.cjs`.
- [Actions 49292803457](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49292803457), kaynak SHA `865b0a8`: build çıkış 0 (0 sn); unit çıkış 0 (198 sn); history çıkış 0 (32 sn); scenarios çıkış 0 (18 sn); fuzz çıkış 0 (38 sn); ui çıkış 0 (74 sn). Toplam: 247 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-10-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 11 — fix: görevden ayrılan başkanların kurum bağlarını ve halefiyetini temizle (doğrulandı)
- Kök neden/sonuç: Ortak görev boşaltma bütün kurum referanslarını temizler; emekli, tutuklu veya görevden alınmış kişi otomatik aynı makama dönmez. Yeni liderin eski halefiyet hedefi kapanır; migration 5 eski başkanları onarır. Geçici atama bildirimi korunur.
- Kaynaklar: `src/sim/events.js`, `src/sim/politics.js`, `src/sim/turn.js`, `tests/run-tests.cjs`.
- [Actions 49293718309](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49293718309), kaynak SHA `3e449e0`: build çıkış 0 (0 sn); unit çıkış 0 (231 sn); history çıkış 0 (39 sn); scenarios çıkış 0 (21 sn); fuzz çıkış 0 (44 sn); ui çıkış 0 (75 sn). Toplam: 250 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-11-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 12 — fix: süreli üs ve garanti haklarını tutarlı kapat ve tarih kalibrasyonunu koru (doğrulandı)
- Kök neden/sonuç: Süre dolumu, fesih, ihlal ve devlet kaybı ortak kapanış kullanır; son geçerli dayanak bitince hak biter. Kalıcı kazanımlar ve ikinci geçerli anlaşma korunur. Aynı ay tekrar ve bitişte gelecek madde engellenir. Migration 6 eski hakları onarır. Tarih eşiği değişmeden olgun tarım verim katsayısı CW.TUNE.agri içinde 0.005 yerine 0.01 kalibre edildi; ilk 25 yıl korunur.
- Kaynaklar: `src/data/tuning.js`, `src/sim/diplomacy.js`, `src/sim/economy.js`, `src/sim/forecast.js`, `src/sim/influence.js`, `src/sim/state.js`, `src/sim/turn.js`, `tests/run-tests.cjs`.
- [Actions 49298205949](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49298205949), kaynak SHA `339b2c0`: build çıkış 0 (0 sn); unit çıkış 0 (244 sn); history çıkış 0 (39 sn); scenarios çıkış 0 (20 sn); fuzz çıkış 0 (43 sn); ui çıkış 0 (76 sn). Toplam: 253 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-12-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 13 — fix: üs krizinin somut tavizini ve karar önizlemesini uygula (doğrulandı)
- Kök neden/sonuç: Üs krizinde geri adım gerçek üs maddelerini kapatır; ilgisiz hakları korur. UI testi iki çözünürlükte aynı tohum ve gerçek karar komutlarıyla hazırlanır.
- Kaynaklar: `src/sim/events.js`, `src/sim/military.js`, `tests/run-tests.cjs`, `tests/ui-smoke.py`.
- [Actions 49302538784](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49302538784), kaynak SHA `e253ca2b5e75d4fb6a4120ba301e213a145f3c35`: build çıkış 0 (0 sn); unit çıkış 0 (303 sn); history çıkış 0 (48 sn); scenarios çıkış 0 (25 sn); fuzz çıkış 0 (57 sn); ui çıkış 0 (77 sn). Toplam: 255 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-13-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 14 — fix: tarafsızlığı askerî yükümlülükler ve eski kayıtlarla tutarlı uygula (doğrulandı)
- Kök neden/sonuç: Bağlayıcı tarafsızlık gerçek üsleri ve dış savunma sözlerini kapatır; ekonomik ve stratejik işbirliğini korur. Paktların siyasi lideri ve güncel askerî tarafı ortak doğrulanır.
- Kaynaklar: `src/sim/diplomacy.js`, `src/sim/events.js`, `src/sim/turn.js`, `tests/run-tests.cjs`.
- [Actions 49299848950](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49299848950), kaynak SHA `f863454ae1015aadf971ba2d23681c6025e6b5a1`: build çıkış 0 (0 sn); unit çıkış 0 (228 sn); history çıkış 0 (36 sn); scenarios çıkış 0 (19 sn); fuzz çıkış 0 (42 sn); ui çıkış 0 (75 sn). Toplam: 259 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-14-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 15 — fix: lider seçim koalisyon ve rejim profillerini ortak geçişle tutarlı yap (doğrulandı)
- Kök neden/sonuç: Takvim tek başına hükümet değiştirmez; yeni devlet ve rejim önce geçerli siyasi profil taşır. Zayıf komünist parti doğrudan rejim çağrısıyla da tek parti düzenine geçemez.
- Kaynaklar: `src/sim/actors.js`, `src/sim/kgb.js`, `src/sim/leaders.js`, `src/sim/polity.js`, `src/sim/regime.js`, `src/sim/state.js`, `src/sim/turn.js`, `src/sim/world.js`, `tests/run-tests.cjs`.
- [Actions 49303340102](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49303340102), kaynak SHA `59bdf1105ddfb7a3c5655298b822d626795bd7df`: build çıkış 0 (0 sn); unit çıkış 0 (267 sn); history çıkış 0 (37 sn); scenarios çıkış 0 (19 sn); fuzz çıkış 0 (43 sn); ui çıkış 0 (75 sn). Toplam: 265 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-15-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 16a — fix: KGB toplam harcamasını ve gerçek üç aylık ortalamayı ayır (doğrulandı)
- Kök neden/sonuç: Son ay harcaması gerçek üç aylık kayıtla ayrıldı. Eksik geçmişte ortalama üretilmez; yeni otomatik program tavanı mevcut ve elle onaylanmış programların toplam harcamasıyla karıştırılmaz.
- Kaynaklar: `src/sim/kgb.js`, `src/ui/panels2.js`, `tests/run-tests.cjs`.
- [Actions 49355563239](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49355563239), kaynak SHA `f1c21e5a7cc101603735703160ea4c9ab68cf8fd`: build çıkış 0 (0 sn); unit çıkış 0 (303 sn); history çıkış 0 (41 sn); scenarios çıkış 0 (23 sn); fuzz çıkış 0 (47 sn); ui çıkış 0 (78 sn). Toplam: 267 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-16a-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 16b — fix: yeni cumhuriyetleri Birlik toplamlarında tek kez hesapla (doğrulandı)
- Kök neden/sonuç: Birlik toplam nüfusu ve reel nominal kişi başı GSYH aynı üye kapsamını kullanır. Bölgesel üretimden merkez hesabına aktarılan pay iki kez sayılmaz; merkezî denge modelinin kapsamı açık etiketlendi.
- Kaynaklar: `src/sim/economy.js`, `src/ui/dossier.js`, `src/ui/panels.js`, `tests/run-tests.cjs`.
- [Actions 49355969059](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49355969059), kaynak SHA `0c73b19ced6b7fbd15a8d8e04d7a8083ead5c807`: build çıkış 0 (0 sn); unit çıkış 0 (210 sn); history çıkış 0 (29 sn); scenarios çıkış 0 (15 sn); fuzz çıkış 0 (33 sn); ui çıkış 0 (74 sn). Toplam: 269 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-16b-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 16c2 — fix: siyasi statü kaybında geçerli ticaret sözleşmelerini koru (doğrulandı)
- Kök neden/sonuç: Statü kaybı artık bütün karma ticaret anlaşmalarını askıya almaz. Siyasi kayıp ve rakip kazancı sürer; anlaşma gerçek vade veya ihlalde kapanır. Eski toplu askı testi yeni sözleşmeye göre siyasi bedel ve hak korumasını birlikte doğrular.
- Kaynaklar: `src/sim/influence.js`, `tests/run-tests.cjs`.
- [Actions 49360194497](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49360194497), kaynak SHA `54ad408a1c2dabef9b6188e1fa2c6cc3969d055f`: build çıkış 0 (0 sn); unit çıkış 0 (223 sn); history çıkış 0 (35 sn); scenarios çıkış 0 (18 sn); fuzz çıkış 0 (40 sn); ui çıkış 0 (76 sn). Toplam: 270 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-16c2-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 16d3 — fix: başlangıç güvenlik statüsünü ve eski askerî yardım günlük adlarını düzelt (doğrulandı)
- Kök neden/sonuç: PRK ekonomik bağımlılık uydurulmadan güvenlik müttefiki başlar. Migration9 kanıtlanmış eski undefined anlaşma adlarını geçmiş metinlerde onarır. Sekiz seedli tahmin ölçümünün risk önkoşulu açık kurgusal döviz borcu ile belirginleştirildi; örnek ve hata güven eşikleri korundu.
- Kaynaklar: `src/data/countries.js`, `src/sim/turn.js`, `tests/run-tests.cjs`.
- [Actions 49363588829](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49363588829), kaynak SHA `9bcad6f8d37930e6d9e8218200af6138e03e5d7d`: build çıkış 0 (0 sn); unit çıkış 0 (181 sn); history çıkış 0 (29 sn); scenarios çıkış 0 (16 sn); fuzz çıkış 0 (34 sn); ui çıkış 0 (75 sn). Toplam: 272 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 64 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-16d3-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 16e4 — fix: ruble finansmanını gerçek hazine kredi kapasitesi ve açık kaynak şartlarına bağla (doğrulandı)
- Kök neden/sonuç: Tahvil bedeli tam ruble olarak hazineye geçer ve erken anapara hazineden ödenir; kaynak yetersiz ret etkisizdir. İç piyasa tasarruf borç faiz ve enflasyon güvenine göre finansman sağlar; satılamayan kısım açık zorunlu emisyon ve siyasi maliyet doğurur. Forecast aynı yolu kullanır. UI ödeme nedenini kredi kapasitesini ve tüm Birlik kapsamını gösterir; dört yeni UI kontrolü dahil.
- Kaynaklar: `src/data/tuning.js`, `src/sim/economy.js`, `src/ui/panels.js`, `tests/run-tests.cjs`, `tests/ui-smoke.py`.
- [Actions 49363669257](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49363669257), kaynak SHA `7f1f59262f235def605435a2a002c061f97769d9`: build çıkış 0 (0 sn); unit çıkış 0 (235 sn); history çıkış 0 (41 sn); scenarios çıkış 0 (22 sn); fuzz çıkış 0 (45 sn); ui çıkış 0 (76 sn). Toplam: 275 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 68 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-16e4-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 16f4 — perf: ilişki sayımlarını davranışı koruyan geçici indeksle hızlandır (doğrulandı)
- Kök neden/sonuç: Profilde tekrar eden ilişki anlaşma taramaları tek geçişte sayılır; indeks yalnız eşzamanlı hesapta kullanılıp temizlenir. Açık kapalı 12 ay kayıt karması ve RNG aynı. Altı kontrol ve aynı makinede iki sıralı 634 ay ölçümü tamamlandı. 1953 ortalama29.63ms ve kayıt1516363bayt hedefleri aştı; 1990 ortalama37.87ms. Aşımlar sonuç raporunda korunacak.
- Kaynaklar: `src/sim/world.js`, `tests/run-tests.cjs`, `tools/measure-v092.cjs`.
- [Actions 49365130202](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49365130202), kaynak SHA `4880fb48789f3b728aa87f27ea4b51437d49577b`: build çıkış 0 (0 sn); unit çıkış 0 (246 sn); history çıkış 0 (39 sn); scenarios çıkış 0 (23 sn); fuzz çıkış 0 (47 sn); ui çıkış 0 (77 sn). Toplam: 277 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 68 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-16f4-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

### V0.9.2 / 17 — chore: doğrulanmış V0.9.2 sürüm bilgisini ve kilit dosyasını eşitle (doğrulandı)
- Kök neden/sonuç: Bütün bağımsız düzeltmeler ve karşılaştırmalı performans ölçümü tamamlandıktan sonra package.json ve CW.VERSION0.9.2 yapıldı; eski lock kök sürümü de0.9.2 ile eşitlendi. Bağımlılık kurulumu veya şema değişikliği yok; VERSION3 SCHEMA0.9 korunur. Son sürüm altı kontrolü de geçti.
- Kaynaklar: `package-lock.json`, `package.json`, `src/core/util.js`.
- [Actions 49371116951](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49371116951), kaynak SHA `823326fec29210ad2c3065c76cfde28d4114e30d`: build çıkış 0 (0 sn); unit çıkış 0 (188 sn); history çıkış 0 (31 sn); scenarios çıkış 0 (18 sn); fuzz çıkış 0 (35 sn); ui çıkış 0 (75 sn). Toplam: 277 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 68 geçti, 0 kaldı.
- Tek worker, sıralı. Onaylı src ve regresyon dosyası CI adayıyla birebir karşılaştırıldı. Ham çıktı: C:/Users/Sadi/Documents/V092_Codex_Devir_Inceleme/dogrulama/ci-17-success.log. V0.9.2 tamamlanmadı; kalan aşamalar sürüyor.

## Sonuç
Güncel tamamlanma raporu: [V092_SONUC_RAPORU.md](V092_SONUC_RAPORU.md). Yukarıdaki hazırlık/aşama notları tarihsel kayıttır. Son altı kontrol ve performans kanıtları raporda kaynak SHA’larıyla eşlenmiştir.
