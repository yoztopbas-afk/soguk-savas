# V0.9.4.1 — Sonuç raporu

18 Aralık 2026. [Başarılı CI](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/50343148003); kaynak `d86ae2f712e7b346554007a524db989c5f5adfa4`, taban `c7548fd05a8dfbd2dee12ad14b60c72ce0a8b95c`. Tek geliştirme dalı v0.9.4.1; tek worker. Üretim kaynakları doğrulamadan sonra değiştirilmedi.

## Sonuç

Beş anlaşma kusuru, başarısızlık/ihlal gösterimi, gerçek 1978 `undefined` onarım mesajı ve dört hazine kullanım yolu tamamlandı. Kısmi ödeme sınırında küçük anaparanın bedelsiz silinmesi de giderildi. [Kök nedenler ve oyuncu özeti](../V0.9.4.1_CHANGELOG.md).

## Gerçek test sonuçları

| Gerçek komut | Sonuç | Saniye |
|---|---|---:|
| `node tools/build.cjs` | 77 modül; çıkış 0 | 0 |
| `node tests/v0941-before.cjs validation/v094-base` | Beş eski kusur + eksik metadata yeniden üretimi; çıkış 0 | 2 |
| `node tests/v0941-treaties.cjs` | 33/33; çıkış 0 | 2 |
| `node tests/v0941-treasury.cjs --record docs/raporlar/v0941-ci/treasury-resources.json` | 20/20; çıkış 0 | 4 |
| `node tests/v0941-compat.cjs --sources docs/raporlar/v0941-ci/compat.json` | V092/V093/V094 sentetik kayıtlar; 3/3; çıkış 0 | 1 |
| `node tests/statesmanship.cjs` | 43/43; çıkış 0 | 3 |
| `node tests/treaty-integrity.cjs` | 40/40; çıkış 0 | 3 |
| `node tests/diplomatic-protocols.cjs` | 24/24; çıkış 0 | 2 |
| `python3 tests/ui-v0941.py` | 48/48; çıkış 0 | 7 |
| `python3 tests/ui-v093.py` | 34/34; çıkış 0 | 4 |
| `python3 tests/ui-v094.py` | 36/36; çıkış 0 | 4 |
| `python3 tests/ui-smoke.py` | 68/68; çıkış 0 | 77 |
| `node tests/run-tests.cjs` | 277/277; çıkış 0 | 244 |
| `node tests/history.cjs` | 21 bant; 0 sapma; çıkış 0 | 39 |
| `node tests/scenarios.cjs` | 7 senaryo; uygulanamayan 0; çıkış 0 | 22 |
| `node tests/fuzz.cjs 3 420` | 3 seed × 420 ay üst sınırı; hata 0; çıkış 0 | 44 |
| `node tests/campaign-v0941.cjs --run docs/raporlar/v0941-ci/campaigns.json` | 5 × 36 ay + 5 × 634 ay; teknik hata 0; çıkış 0 | 402 |
| `node tools/measure-v0941.cjs --run` | Aynı CPU iki 634 ay ölçüm; müdahalesiz 12 ay eşdeğer; çıkış 0 | 41 |

Hedefli toplam 160 kontrol (33+20+43+40+24), arayüz toplam 186 kontrol (48+34+36+68). Tarayıcı akışları Chromium’da1366×768 ve1920×1080: gizli üyelik ret/kuruluş/ülke görünümü, imkânsız tarih, mükerrer söz, eksik eski bildirim, dört hazine seçeneği, gerçek harcama/ret, eskimiş önizleme ve kayıt/yükleme. Ağ isteği ve JS hatası0. Yerel tarayıcı testi yapılmadı; aynı dal CI sonucu kullanıldı.

İlk CI’daki276/277 sonucu gizlenmedi: eski test imkânsız başlangıcın kabul edilmesini bekliyordu. Test, atomik ret ile geçerli koşullu gelecekteki maddenin sona ermede uygulanmamasını ve kalıcı teknoloji kazanımını birlikte denetleyecek şekilde güncellendi. Eski40 testin iki başarısızlık beklentisi ve eski24 testin kamu-sonucu/ifşa beklentisi yeni açık kurala uyarlanıp ek doğrulamalarla korundu. [İlk hata kanıtı](v0941-ci-ilk-hata/kaynak.json).

## Kampanya yöntemi

Seed20261215. Beş politika için aynı başlangıç ve geçerli ortak mali disiplin ayarları: savunma %6, yatırım %10, sosyal %4, bilim %1, istihbarat %0,5. Botlar yılda bir o andaki kullanılabilir hazinenin %25’ini ilgili amaca ayırır; borç ödemesi gerçek kalan anaparayla sınırlıdır. Bunlar test politikalarıdır; motorun denge katsayıları değiştirilmedi.

Kontrollü36 ay örneklerinde ortak kurgusal fixture: başlangıç hazinesi100 mlr ₽, sosyal sermaye8 kat, kabul edilmiş1 aylık fiyat yasası. Bu sayılar tarihsel veri değildir. Refah politikası bu grupta gerçek boş hizmet kapasitesini kullanır. Tam kampanyalarda başlangıç hazinesi0; ilave nakit/sermaye verilmez; refah botu tüketim kapasitesini seçer. Aynı seed kararlarla farklı RNG/olay yolları oluşturabilir; bu küçük karşılaştırma optimum strateji veya istatistiksel üstünlük testi değildir.

5kontrollü koşu36aya,5 tam kampanya Ocak2006/ay634’e ulaştı. Doğal son0, teknik durma0; Guard/NaN/uygulanamayan karar hatası0. Tam koşularda toplam 50 kayıt/yükleme roundtrip’i geçti. Hazine defteri her ay `ayrılan = harcanan + iade + bekleyen fon` eşitliğiyle denetlendi. Önizleme ve ret atomikliği ayrıca tam durum/RNG kontrolleriyle sınandı.

### Kontrollü36 ay — gerçek fon uygulaması

Bütün tutarlar aksi yazılmadıkça milyar ruble. “Harcanan” gerçekleşen ödemedir; ayrılıp bekleyen tutar ayrıca gösterilir.

| Politika | Başlangıç / son hazine | Ayrılan | Harcanan | Bekleyen | İç borç | Yıllık faiz | GSYH | Memnuniyet |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Biriktiren | 100.00 / 126.48 | 0.00 | 0.00 | 0.00 | 21.25 | 0.425 | 176.45 | 54.71 |
| Ağır sanayi yatırımı | 100.00 / 63.46 | 64.03 | 33.73 | 30.30 | 21.25 | 0.425 | 178.68 | 52.22 |
| Refah / tüketim | 100.00 / 68.11 | 64.46 | 59.80 | 4.65 | 21.25 | 0.425 | 176.45 | 64.74 |
| Fiyat reformu desteği | 100.00 / 86.05 | 45.96 | 45.96 | 0.00 | 21.25 | 0.425 | 176.45 | 59.07 |
| İç borç ödeyen | 100.00 / 112.23 | 25.00 | 25.00 | 0.00 | 0.00 | 0.000 | 176.45 | 54.42 |

Kontrollü yatırımda ağır sanayi sermayesi104,90 yerine131,14 oldu; refah desteği gerçek hizmet ödemesiyle memnuniyeti54,71 yerine64,74’e çıkardı, fiziksel üretim doğrudan artırılmadı. Reform fonu45,96 mlr ₽ uygulandı; geçiş dönemi dışındaki tekrar meşru reddedildi. Erken borç ödemesinde üçüncü yıl iç borç/faiz0, biriktirende21,25/0,425 kaldı.

### Tam kampanyalar — Ocak2006

| Politika | Harcama kabul / ret | Son hazine | Harcanan | Bekleyen | GSYH | Yaşam | Kıtlık | Memnuniyet | Döviz (mn$) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Biriktiren | 0 / 0 | 999.25 | 0.00 | 0.00 | 511.99 | 1.77 | 0.000 | 43.97 | 9217.90 |
| Ağır sanayi yatırımı | 52 / 0 | 98.90 | 799.54 | 42.13 | 577.08 | 1.58 | 0.036 | 41.59 | 6294.18 |
| Refah / tüketim | 52 / 0 | 515.56 | 2746.81 | 86.86 | 447.22 | 4.68 | 0.064 | 31.49 | 427.18 |
| Fiyat reformu desteği | 1 / 51 | 523.73 | 2.35 | 0.00 | 513.92 | 1.76 | 0.000 | 43.99 | 9498.88 |
| İç borç ödeyen | 6 / 0 | 1003.01 | 22.61 | 0.00 | 511.99 | 1.77 | 0.000 | 43.97 | 9217.90 |

Ağır sanayi botu üretimi artırırken tüketim/yaşamda biriktirenin gerisinde kaldı. Tüketim botunda tüketim üretimi202,39’a ve yaşam4,68’e çıktı; memnuniyet31,49 ve döviz427,18 mn$ oldu. Bu, her göstergenin aynı anda iyileşmediğini gösterir; V0.9.5 beklenti/kıtlık dengesi sonucu iyi göstermek için değiştirilmedi.

Reform botunda yalnız1 fonlama kabul edildi;2,35 mlr ₽ gerçekten uygulandı, geçiş dönemi dışındaki51 ret başarı sayılmadı. Başarılı reform finansmanı ayrıca kontrollü senaryo ve hedefli testlerle doğrulandı. Borç botu22,61 mlr ₽ anapara ödedi; biriktiren de uzun dönemde normal taksitlerle borcunu kapattığı için2006GSYH değerleri eşit kaldı. Bu sonuç erken ödemenin faiz tasarrufunu yok saymaz.

Para arzı, bütçe, borç, faiz, bütün sektörlerin kapasitesi, tüketim/gıda/konut üretimi ve yıllık ara gözlemler [ham JSON’da](v0941-ci/campaigns.json); düz tablo [CSV’de](v0941-kampanyalar.csv). Uzun mali disiplin koşularında M, mevcut modelin10alt sınırına ulaştı. Bu eski genel parasal sınırlayıcı değiştirilmedi; yeni hazine eylemlerinin aktarım/muhasebe kontrolleri ayrı sınandı.

## Performans

Aynı koşuda INTEL(R) XEON(R) PLATINUM 8573C, 4 mantıksal CPU, v22.24.0, seed 7; iki sıralı634 ay kampanya, Guard kapalı. Tek örnek çifti; cihazlar arası karşılaştırma veya tekrarlı benchmark değildir. Node RSS ay sonlarında örneklenir; tarayıcı/Windows/mobil ölçümü değildir.

| Metrik | Güncel V094 tabanı | V0941 | Hedef |
|---|---:|---:|---|
| 1953 ortalama / p95 ms | 28.53 / 98.18 | 28.58 / 98.59 | ortalama≤25: aşıldı |
| 1990’lar ortalama / p95 ms | 35.92 / 69.07 | 35.53 / 70.42 | ortalama≤45: sağlandı |
| Genel ortalama / p95 ms | 31.76 / 67.58 | 32.35 / 68.64 | aynı CPU ölçümü |
| Node RSS MiB | 219.86 | 219.73 | <500: bu yöntemle sağlandı |
| 2006 kayıt baytı | 1629416 | 1649435 | ≤1500000: aşıldı |

Genel aylık ortalama bu tek çiftte %1.88 değişti; istatistiksel hız iddiası değildir. Kayıt+20019 bayt. Kullanılmayan hazine için12 ay ortak Economy.month alanları ve RNG eski/yeni kaynakta birebir eşit çıktı. Tam dünya akışındaki anlaşma düzeltmelerinin farklı sonuçları bu sınırlı eşdeğerlik kontrolüyle gizlenmedi. [Ham performans](v0941-performance/current.json), [taban](v0941-performance/baseline.json), [eşdeğerlik](v0941-performance/unused-equivalence.json).

## Kayıt uyumluluğu ve açık sınırlar

VERSION3 / SCHEMA0.9 korundu. V092/V093/V094 kaynaklarında üretilmiş bekleyen üyelik ve25 mlr ₽ mevcut hazine içeren sentetik kayıtlar eski alanları/RNG/kimlik/kuyruk ve bakiyeyi koruyarak açıldı; migrasyonlar idempotent, yeniden kayıt/yükleme aynı. Özgün iki 1978 dosyası yerelde salt okunur açıldı; migration15 ve roundtrip geçti. Dosyalar değişmedi. [Üç sürüm kanıtı](v0941-ci/compat.json), [özgün kayıtlar](v0941-legacy1978.json).

Açık sınırlar:1953 ortalama ve1,5 MBkayıt hedefleri hâlâ aşılıyor. Windows tarayıcı/mobil oynanış ölçülmedi. Hizmet kapasitesi yetersizse fon uygulaması uzar; harcanmayan tutar iade edilebilir. Genel para arzı alt sınırı ve refah/beklenti/kıtlık dengesi kalibre edilmedi. Önceki iptal edilmiş100kampanya görevinin kapsam dışı savaş hazırlığı güven sınırı bulgusu bu güncellemede ele alınmadı.

V0.9.5’e bırakılan kapsam: kalıcı yaşam standardı katkısı, beklenti uyumu, genel kıtlık/ithalat hesabı, siyasi yıpranma, pasif yönetim dengesi, lider pazarlığı, güvenilirlik artış hızı/doygunluğu. V0.10 başlatılmadı.

## Teslim

Dosya: `soguk-savas-v0.9.4.1.html`; boyut 4481837 bayt. `dist/soguk-savas.html` ile byte/hash eşit. SHA256: `d4b993a50b15d793388d638252c8f0d83ce0588ef5d91faa16818e4244f0c836`. Git bloblarından kanonik LF arşivi mevcut build aracıyla derlendi;77 modül. Önceki V094 HTML SHA256 `7444ff18dc03ad7ee68e88620ad7f80af5d700a82a5b2f1c9b2311e2fb604b9e` korundu.

[Teslim kaydı](v0941-teslim.json), [Release](https://github.com/yoztopbas-afk/soguk-savas/releases/tag/v0.9.4.1). Ham CI ZIP SHA256 `a597c635f2938048d1db4ff41c29c2e9da8155182452146de6c98cfe454d75f2` doğrulandı. Raporlar Git’te kalır; CI artifact saklama süresi 14 gün. Main’e birleştirme yapılmadı; bu adım kullanıcı onayına bağlıdır.

## Uygulama ve test commitleri

- 1ba2018 düzelt: anlaşma kapanış ödülünü gerçek teslimata bağla
- a3d5a68 düzelt: gizli üyelik bilgisini oyuncu görünümünden ayır
- eed6f6d düzelt: anlaşma başlangıcını bitişten önce doğrula
- 76bd1e9 düzelt: üyeliği sürdürme taahhütlerinde yalnız yeni kapsamı değerle
- 77f29f5 düzelt: kamuya açık sonucu gizli hükümlerin ifşasından ayır
- 2ae461c düzelt: uygulama başarısızlığını ihlalden ayır ve eksik bildirim bağlamını işle
- eef607f ekle: hazine fonlarını gerçek nakit ve üretim muhasebesine bağla
- 3a81771 ekle: hazine kararlarını dört seçenek ve gerçek etki önizlemesiyle sun
- 4ec87ad düzelt: özgün 1978 kaydındaki undefined onarım bildirimini kaynağında gider
- 8ab8071 test: V0.9.4.1 adayını sıralı arayüz kampanya ve performans denetimine hazırla
- 6d091ef test: sona erme regresyonunu geçersiz tarih sözleşmesiyle uyumlu tut
- 277d1ec test: kampanya gözlemini oyun durumunu değiştirmeden hesapla
- 7782028 düzelt: kısmi ödemede küçük anaparayı ve gerçek nakit sınırını koru
- d86ae2f düzelt: başarısız diplomatik maddeyi bekleyen hak ve veto sayma
