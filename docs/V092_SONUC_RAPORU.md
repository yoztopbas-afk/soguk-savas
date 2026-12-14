# Soğuk Savaş — V0.9.2 teslim ve doğrulama raporu

Dal: [`v0.9.2`](https://github.com/yoztopbas-afk/soguk-savas/tree/v0.9.2). Doğrulanmış oyun/sürüm commit’i: [`7daa46bb71299a5c09dcd07cb1da687774aa5bb1`](https://github.com/yoztopbas-afk/soguk-savas/commit/7daa46bb71299a5c09dcd07cb1da687774aa5bb1). Ana dallara birleştirme veya canlı yayın yapılmadı. Kayıt: VERSION 3 / SCHEMA '0.9'.

## Düzeltilen kapsam

| İstek | Sonuç |
|---|---|
| 6.1 | Sınır savaşı ana bölgeyi devredemez; kanıtlanmış ISR/JOR hatası id 3 ile atomik onarılır; gerçek ilhak korunur. |
| 6.2 | Demokratik sol, sendika ve komünist parti ayrı tutulur; seçim tek başına tek parti rejimi kurmaz. |
| 6.3 | aidSU birikimli endekstir; bağımlılık doygunluk, rakip destek ve gerçek ekonomik/askerî bağlarla hesaplanır. |
| 6.4 | Bağımlı/uydu statüsü kalıcı güven ve bağlılık kaybında çözülür; geçerli sözleşmeler topluca silinmez. |
| 6.5 | ABD yeni askerî/siyasi nüfuza mevcut siyasetiyle tepki verir; başlangıç bloku yeni saldırı sayılmaz, salt ekonomik işbirliği otomatik askerî tehdit değildir. |
| 6.6 | Ruble hazine, nominal/reel üretim, faiz/anapara, döviz, tahvil ve emisyon ayrılır; kredi kapasitesi ve siyasi maliyet görünür; enerji pazarı ve makine getirisi sınırlıdır. |
| 6.7 | Tekrarlanan özerklik/komuta dosyaları seyreltilir; rutin Washington teklifleri toplu, stratejik acil dosyalar ayrıdır. |
| 6.8 | Yeni statünün yerleşme bedeli puana yansır; genel eylem kotası veya mutlak bekleme yasağı eklenmez. |
| 6.9 | Egemenlik, tarafsızlık ve karşıt askerî pakt ortak doğrulanır; tarafsız ekonomik/stratejik işbirliği ve geçerli alternatif tarih korunur. |
| 7.1 | Ortak görevden ayrılma ve id 5; ölü/emekli/tutuklu/görevden alınmış başkanların kurum bağları temizlenir. |
| 7.2 | arms→mil_aid, ortak imza doğrulaması ve id 4; yabancı yardım donörün stokundan gelir, SSCB taraf değilse SSCB’ye yüklenmez. |
| 7.3 | Vade/fesih/ihlal/devlet kaybı ortak hak kapanışı ve id 6; başka geçerli dayanak korunur; kalıcı teknoloji/toprak geri alınmaz. |
| 7.4 | Üs krizinde geri adım gerçek ilgili üs maddesini kaldırır; karar öncesinde taviz adı görünür, ilgisiz anlaşma korunur. |
| 7.5 | NATO kancası gerçek üyeliği ve başarılı katılımı denetler; tekrar veya başarısız katılım başarı haberi üretmez. |
| 7.6 | Lider, seçim kanadı, koalisyon ve rejim ortak geçişle tutarlıdır; yeni devlet önce siyasi profil alır; id 8 eski profili onarır. |
| 7.7 | Yeni otomatik program tavanı mevcut/elle açılmış program ödemelerinden ayrıdır; gerçek üç aylık harcama ortalaması, eksik geçmişte açık uyarı vardır. |
| 7.8 | Birlik toplam reel/nominal GSYH ve kişi başı gelir tüm üye nüfusunu kullanır; merkeze akış iki kez sayılmaz; merkezî modelin kapsamı açık etiketlidir. |
| 7.9 | PRK başlangıcı güvenlik müttefikidir; ekonomik bağımlılık uydurulmaz. Adım 9 yalnız kanıtlanmış bozuk askerî yardım günlük adlarını onarır. |
| Performans | İlişki hesaplarının tekrarlanan taramaları geçici indeksle azaltılır; açık/kapalı 12 ayda kayıt karması ve RNG birebir aynıdır. |

## Kaynaklar ve commit’ler

- `package-lock.json`
- `package.json`
- `src/core/util.js`
- `src/data/countries.js`
- `src/data/tuning.js`
- `src/sim/actors.js`
- `src/sim/diplomacy.js`
- `src/sim/economy.js`
- `src/sim/empire.js`
- `src/sim/events.js`
- `src/sim/forecast.js`
- `src/sim/hooks.js`
- `src/sim/influence.js`
- `src/sim/kgb.js`
- `src/sim/leaders.js`
- `src/sim/military.js`
- `src/sim/orgs.js`
- `src/sim/politics.js`
- `src/sim/polity.js`
- `src/sim/regime.js`
- `src/sim/region.js`
- `src/sim/rivals.js`
- `src/sim/state.js`
- `src/sim/ties.js`
- `src/sim/turn.js`
- `src/sim/world.js`
- `src/ui/dossier.js`
- `src/ui/panels.js`
- `src/ui/panels2.js`
- `tests/run-tests.cjs`
- `tests/ui-smoke.py`
- `tools/measure-v092.cjs`

| Commit | İş |
|---|---|
| [bf545bf](https://github.com/yoztopbas-afk/soguk-savas/commit/bf545bf) | fix: sınır savaşlarında ana toprak devrini engelle ve kayıtları onar |
| [4f982e6](https://github.com/yoztopbas-afk/soguk-savas/commit/4f982e6) | fix: demokratik sol ile devrimci komünist parti gücünü ayır |
| [2c10023](https://github.com/yoztopbas-afk/soguk-savas/commit/2c10023) | fix: bağımlılık ölçüsünde doygunluk ve alternatif finansman |
| [08b28ab](https://github.com/yoztopbas-afk/soguk-savas/commit/08b28ab) | fix: kalıcı güven kaybında bağımlı statüyü yeniden değerlendir |
| [58e03c1](https://github.com/yoztopbas-afk/soguk-savas/commit/58e03c1) | fix: ABD çevreleme tepkisini gerçek nüfuz artışına bağla |
| [9312fd0](https://github.com/yoztopbas-afk/soguk-savas/commit/9312fd0) | fix: bütçe fazlasını hazineye ve anaparaya aktar; enerji ve ithalat getirisini kalibre et |
| [ff40103](https://github.com/yoztopbas-afk/soguk-savas/commit/ff40103) | fix: yinelenen diplomasi ve kuruluş dosyalarını birleştir |
| [ea7be05](https://github.com/yoztopbas-afk/soguk-savas/commit/ea7be05) | fix: hızlı diplomatik statü yükseltmelerine yerleşme bedeli uygula |
| [4802e3f](https://github.com/yoztopbas-afk/soguk-savas/commit/4802e3f) | fix: tarafsızlığı ve kuruluş katılımını tutarlı doğrula |
| [3a90f87](https://github.com/yoztopbas-afk/soguk-savas/commit/3a90f87) | docs: V092 dokuzuncu aşamanın gerçek doğrulama sonuçlarını kaydet |
| [bfe18d2](https://github.com/yoztopbas-afk/soguk-savas/commit/bfe18d2) | fix: ortak anlaşma doğrulamasını ve gerçek askerî yardım aktarımını uygula |
| [f2a1342](https://github.com/yoztopbas-afk/soguk-savas/commit/f2a1342) | fix: görevden ayrılan başkanların kurum bağlarını ve halefiyetini temizle |
| [ae5d24b](https://github.com/yoztopbas-afk/soguk-savas/commit/ae5d24b) | fix: süreli üs ve garanti haklarını tutarlı kapat ve tarih kalibrasyonunu koru |
| [01fe577](https://github.com/yoztopbas-afk/soguk-savas/commit/01fe577) | fix: üs krizinin somut tavizini ve karar önizlemesini uygula |
| [aff7a7d](https://github.com/yoztopbas-afk/soguk-savas/commit/aff7a7d) | fix: tarafsızlığı askerî yükümlülükler ve eski kayıtlarla tutarlı uygula |
| [fc66420](https://github.com/yoztopbas-afk/soguk-savas/commit/fc66420) | fix: lider seçim koalisyon ve rejim profillerini ortak geçişle tutarlı yap |
| [0399333](https://github.com/yoztopbas-afk/soguk-savas/commit/0399333) | fix: KGB toplam harcamasını ve gerçek üç aylık ortalamayı ayır |
| [c2a1d51](https://github.com/yoztopbas-afk/soguk-savas/commit/c2a1d51) | fix: yeni cumhuriyetleri Birlik toplamlarında tek kez hesapla |
| [572138e](https://github.com/yoztopbas-afk/soguk-savas/commit/572138e) | fix: siyasi statü kaybında geçerli ticaret sözleşmelerini koru |
| [3d8376c](https://github.com/yoztopbas-afk/soguk-savas/commit/3d8376c) | fix: başlangıç güvenlik statüsünü ve eski askerî yardım günlük adlarını düzelt |
| [60f9871](https://github.com/yoztopbas-afk/soguk-savas/commit/60f9871) | fix: ruble finansmanını gerçek hazine kredi kapasitesi ve açık kaynak şartlarına bağla |
| [39019cb](https://github.com/yoztopbas-afk/soguk-savas/commit/39019cb) | perf: ilişki sayımlarını davranışı koruyan geçici indeksle hızlandır |
| [7daa46b](https://github.com/yoztopbas-afk/soguk-savas/commit/7daa46b) | chore: doğrulanmış V0.9.2 sürüm bilgisini ve kilit dosyasını eşitle |

İlk sekiz düzeltme devralınan dalda mevcuttu; birleşik başlangıç kodu Actions49287910475 ile doğrulandı (239 test, 21 bant, 7 senaryo, 3×420 fuzz, 64 UI). Sonraki onaylı kaynaklar bağımsız aşamalarda altı komutla doğrulandı. Doğrulama dalındaki deneysel ileri/geri kaynak snapshot commit’leri bu onaylı kaynak geçmişinden ayrıdır; force push/geçmiş silme yapılmadı.

## Son altı kontrol

[Actions 49371116951](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49371116951), kaynak adayı `823326fec29210ad2c3065c76cfde28d4114e30d`; tek worker ve sıralı.

| Komut | Çıkış | Süre(sn) |
|---|---|---|
| `node tools/build.cjs` | 0 | 0 |
| `node tests/run-tests.cjs` | 0 | 188 |
| `node tests/history.cjs` | 0 | 31 |
| `node tests/scenarios.cjs` | 0 | 18 |
| `node tests/fuzz.cjs 3 420` | 0 | 35 |
| `python3 tests/ui-smoke.py` | 0 | 75 |

Toplam: 277 geçti, 0 kaldı · Toplam: 21 bantta, 0 sapma · Toplam: 68 geçti, 0 kaldı

| Aşama | Onaylı commit | Actions | Altı komut |
|---|---|---|---|
| 09 | `4802e3fe` | [49291766437](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49291766437) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 10 | `bfe18d28` | [49292803457](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49292803457) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 11 | `f2a1342b` | [49293718309](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49293718309) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 12 | `ae5d24bd` | [49298205949](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49298205949) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 13 | `01fe577f` | [49302538784](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49302538784) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 14 | `aff7a7dd` | [49299848950](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49299848950) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 15 | `fc664204` | [49303340102](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49303340102) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 16a | `03993339` | [49355563239](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49355563239) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 16b | `c2a1d51a` | [49355969059](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49355969059) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 16c2 | `572138e9` | [49360194497](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49360194497) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 16d3 | `3d8376c2` | [49363588829](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49363588829) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 16e4 | `60f98719` | [49363669257](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49363669257) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 16f4 | `39019cba` | [49365130202](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49365130202) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |
| 17 | `7daa46bb` | [49371116951](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49371116951) | build:0, unit:0, history:0, scenarios:0, fuzz:0, ui:0 |

Ham stdout/stderr, çıkış ve süre kanıtları yerelde `C:\Users\Sadi\Documents\V092_Codex_Devir_Inceleme\dogrulama` altında `ci-*-success.log`; Actions artifact’lerinde komut başına ayrı dosyalar vardır. Başarısız ara koşular başarı sayılmadı. Başlıca teşhisler: kuruluş fixture önkoşulları; 1989 tahıl sapması; kritik kararın UI tıklamasını engellemesi; eski toplu anlaşma askısı beklentisi; döviz ölçümünde risk doğmayan örnekler. Test eşikleri düşürülmedi. Son döviz ölçümü aynı sekiz seed ve eşiklerle, açık kurgusal borç yükümlülüğüyle 8/8 uyarı/gerçekleşme, %26 süre hatası ve %51 bildirilen güven verdi.

## Tarih bantları

Başlangıç: devralınan ea7be05, 21/21. Son: 21/21. `tests/history.cjs` eşikleri değişmedi. 12. aşamada ortalama 1989 tahılı 1,78 ile 1,799 alt sınırının altında kaldı; eşik değiştirilmedi. İzole teşhislerden sonra TUNE.agri.lateRate 0,005→0,01 kalibrasyonu uygulandı; bu tarihsel sayı veya zorunlu takvim sonucu değildir.

| Gösterge | Dönem | Referans | Başlangıç ort. | Son ort. | Bant |
|---|---|---|---|---|---|
| ratio | 1960 | 0.36 | 0.41 | 0.41 | ±0.08 |
| ratio | 1970 | 0.38 | 0.42 | 0.41 | ±0.08 |
| ratio | 1980 | 0.37 | 0.43 | 0.41 | ±0.08 |
| ratio | 1989 | 0.35 | 0.36 | 0.35 | ±0.09 |
| pop | 1960 | 212 | 217 | 217 | ±13 |
| pop | 1970 | 242 | 253 | 253 | ±17 |
| pop | 1980 | 265 | 281 | 281 | ±21 |
| pop | 1989 | 287 | 299 | 298 | ±29 |
| us | 1960 | 1.14 | 1.19 | 1.19 | ±0.14 |
| us | 1970 | 1.74 | 1.61 | 1.68 | ±0.26 |
| us | 1980 | 2.37 | 2.08 | 2.19 | ±0.43 |
| us | 1989 | 3.22 | 2.94 | 3.02 | ±0.64 |
| grain | 1960 | 1.54 | 1.26 | 1.28 | ±0.46 |
| grain | 1970 | 2.28 | 1.63 | 1.66 | ±0.68 |
| grain | 1980 | 2.30 | 1.78 | 1.78 | ±0.69 |
| grain | 1989 | 2.57 | 1.86 | 1.91 | ±0.77 |
| büyüme | 1953–60 | 5.7% | 4.7% | 4.6% | ±2.0 |
| büyüme | 1960–70 | 5.0% | 3.4% | 3.5% | ±2.0 |
| büyüme | 1970–80 | 3.0% | 2.6% | 2.5% | ±1.5 |
| büyüme | 1980–89 | 2.0% | 2.0% | 2.1% | ±1.5 |
| enerji | 1970–85 / 1985–89 | hızlı / yavaş | 3.2% → 1.8%, 3.2% → 1.7%, 3.1% → 1.8% | 3.3% → 2.0%, 3.2% → 1.8%, 3.1% → 1.9% |  |

## 1978 kayıt uyumluluğu ve aktif devam

Orijinallerin SHA-256 değerleri değişmedi. VERSION 3/SCHEMA '0.9' korundu; her dokuz migration fonksiyonu doğrudan ikinci kez çalıştırıldığında tam JSON değişmedi. Notlar dahil tam kayıt/yükleme eşitliği ve V1/V2’nin mevcut açık mesajla reddi doğrulandı.

| Kayıt | Onarım bildirimi | Orijinal SHA-256 |
|---|---|---|
| soguk-savas-1978-7.json | 21 | `215c1decc2b28e6631c4372a2a9bbcc266caf509c6712ca9ce6be26b794876f9` |
| GPT_Soguk_Savas_Aktif_1978.json | 18 | `c7e1f38d573344317fd72d436a66f5900e279699123442ce6481b184aa161a43` |

Aktif sürücü gerçek motor komutları ve geçerli seçenekler kullanır; tarayıcıda insan oynanışı değildir. Varsayılan dışı 21 karar ve toplam 87 başarılı eylem vardır. 0.9.2 kaynak adayı `823326fec29210ad2c3065c76cfde28d4114e30d`; oyun kodu ve sürüm metadatası onaylı teslimle birebir karşılaştırıldı.

| Kayıt | Ay | Eylem | Varsayılan dışı | Guard |
|---|---|---|---|---|
| soguk-savas-1978-7.json | 36 | 46 | 6 | 0 |
| GPT_Soguk_Savas_Aktif_1978.json | 36 | 41 | 15 | 0 |

Her iki son durumda siyasi profil/lider/koalisyon ve kurum başkanı tutarsızlığı 0. İlerletilmiş ayrı test kayıtları: `C:\Users\Sadi\Documents\V092_Codex_Devir_Inceleme\dogrulama/active-final-user.json` ve `C:\Users\Sadi\Documents\V092_Codex_Devir_Inceleme\dogrulama/active-final-gpt.json`.

| Kayıt | Birlik / merkez nüfus (mn) | Reel / nominal GSYH (mlr ₽) | Kişi başı reel (₽) | KGB son ay / 3ay ort. (mn $) |
|---|---|---|---|---|
| soguk-savas-1978-7.json | 289.93 / 259.88 | 703.30 / 1129.69 | 2426 | 45.2 / 45.2 |
| GPT_Soguk_Savas_Aktif_1978.json | 287.61 / 258.15 | 647.42 / 659.77 | 2251 | 73.7 / 73.8 |

ISR/JOR ana bölgeleri korundu. Kullanıcı kaydında Türkiye strategic→none, bağımlılık 19.9→10.6; ABD şahinliği -0.60→0.30, çevreleme 0.00→3.25. Ruble hazine 226.0, iç borç 0.012 mlr; GPT kaydında hazine 0.0, iç borç 182.8 mlr. Süresi dolmuş CUB/SYR/EGY üsleri geri gelmedi. Geçersiz sayı ve uygulanamayan karar yok. AFR bağımlılık değerleri yeni hedeflerine kademeli yaklaştı; eski değerler bir anda tarih dışı sıfırlanmadı. Ayrıntılı sayılar `active1978.json`.

Dört ek kısa strateji, aynı 1978 başlangıcından 12’şer ay: refah (8 karar, 1 varsayılan dışı); mali disiplin (8 karar, 1 varsayılan dışı); askerî caydırıcılık (8 karar, 1 varsayılan dışı); diplomatik genişleme (9 karar, 2 varsayılan dışı). Guard/geçersiz sayı hatası yok; bu süreler uzun dönem denge garantisi değildir.

Açık kurgusal finansman stresi (450mlr borç,160 para arzı; 2×36 ay ortak ekonomi/Forecast çekirdeği, tam dünya kampanyası değil): mevcut politikada kıtlık 100%, zorunlu emisyon 3.93; mali disiplin ve gerçek iki aşamalı fiyat reformunda kıtlık 0%, zorunlu emisyon 0.00. İkinci yolun fiyat düzeyi 3.35 oldu; toparlanmanın enflasyon ve siyasi bedeli vardır. İlk denemede iki düzeylik yasa isteği doğru gerekçeyle reddedildi; sonuç başarı sayılmadı, sonra gerçek kademeli komut kullanıldı.

## Performans ve sınırlar

`node tools/measure-v092.cjs`; aynı Actions işinde iki sıralı seed 7, 634 ay, aynı AMD EPYC 7763 64-Core Processor / v22.23.5, tek worker. Ay süreleri gerçek advanceMonth ve karar uygulamasını kapsar; Guard.test kapalı, normal ay sonu kontrolü açıktır. Süreç başına 120 sn alt süreç ağacı sınırı vardır.

| Ölçü | Başlangıç(fc587b1) | Son aday | Değişmeyen hedef |
|---|---|---|---|
| 1953 ortalama / p95 (ms) | 31.54 / 109.36 | 29.63 / 104.98 | 25 ms/ay |
| 1990lar ortalama / p95 (ms) | 38.94 / 72.54 | 37.87 / 77.11 | 45 ms/ay |
| 2006 kayıt (bayt) | 1449427 | 1516363 | 1.500.000 |
| Ay sonu örneklerinde en yüksek Node RSS(MiB) | 190.2 | 199.1 | Tarayıcı belleği değildir |
| Süreç CPU / duvar süresi(sn) | 27.70 / 22.35 | 26.56 / 21.08 | Sistem toplam CPU yüzdesi değildir |

Hedef durumu: 1953 ortalaması 29.63 ms ile 25 ms hedefini aşıyor; 1990lar ortalaması 37.87 ms ile 45 ms altında. 2006 kaydı 16363 bayt sınır aşımı taşıyor. 1,5 MB hedefi 1.500.000 bayt olarak korundu. En büyük son kayıt alanları: countries 196246 bayt, history 183454 bayt, tmem 169154 bayt, memory 155780 bayt, stats 155292 bayt, ties 142874 bayt. Büyüyen ilişki ağı, ülke profilleri ve olay tarihçesi boyutu artırıyor; oyun hafızası sırf hedefi tutturmak için silinmedi. Genel aylık ortalama 35.15→33.14 ms oldu.

Ortalama/p95 ayrı verildi; ortalamanın hedef altında olması her ayın hedef altında olduğu anlamına gelmez. Büyük Ocak hesapları ve uzun vadeli tahmin/ilişki taramaları yüksek gecikme örnekleridir. Yerel Ryzen 5 5500U / 7,4 GiB / Node26 başlangıcı 1953 ortalama 42,96; 1990lar 68,88 ms ile hedefleri aştı. Yerel çift koşu toplam 60 sn’de kontrollü durdu; tamamlanmış karşılaştırma değildir. Normal oyun profili ilişki taraması darboğazını gösterdi; 12 ay indeks kapalı 1462 ms/açık 1014 ms, aynı hash/RNG. Son sürümün bu Windows cihazında tam 634 ay karşılaştırması tamamlanmadı; bulut sonucu yerel garanti değildir. Yerel aktif 72 ay doğrulaması 18.52 sn, son Node RSS 198.5 MiB; Guard her adımda açık olduğundan performans zamanlamasıyla karşılaştırılmaz. Yerel UI sistem RAM’i %95’e yaklaşınca yalnız kendi süreç ağacı durduruldu; UI sonuçları buluttandır.

## Teslim

- `C:/Users/Sadi/Documents/soguk-savas-v092-onayli/dist/soguk-savas.html`
- `C:/Users/Sadi/Documents/soguk-savas-v092-onayli/soguk-savas-v0.9.2.html`
- HTML 4369718 bayt; iki dosya SHA-256: `28269a68b07b57c6a438e223628d07bcdc7bf5c12c7f396db5cb7de2957bf8bd`.
- Dış script/uzak img/stylesheet bağımlılığı statik kontrolü: 0. Harita ve portreler gömülü; HTML dosyası doğrudan tarayıcıda açılır.

## Kalan kapsam

1953 ortalama ay süresi ve 2006 kayıt boyutu hedefleri aşılmıştır; değerler ve nedenler yukarıda açıkça verilmiştir. Pasif seed 7 ölçümünde 2006 kıtlığı %84,1, iç borç 803,3 milyar rubledir. Uzun dönem denge izlenmelidir; kısa aktif stratejiler bu dengeyi bütünüyle doğrulamaz.

Yerel Windows performans hedefleri tam son kampanyayla doğrulanamadı; p95 hedef aşımı varsa tabloda görünür. Kalibrasyon ve kısa aktif denemeler tüm stratejilerin uzun dönem dengesini garanti etmez. Alternatif ekonomik kuruluşun bütün ülke GSYH’sini hegemonya hesabına katması, kullanıcı kararıyla V0.9.3’e bırakıldı. Yeni lider kişilikleri/yolsuzluk/nüfuz/pazarlık/ABD-Çin stratejileri/krizler/bilim/zafer/federalizm listesi [TASARIM_0.9.3.md](TASARIM_0.9.3.md) içinde korundu; geliştirmesi başlatılmadı.
