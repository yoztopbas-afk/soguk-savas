# V0.9 olay kütüphanesi denetimi (aşama 2)

Amaç (tasarım §15.1): tarih yalnızca bir pencere açar; olay o andaki dünya koşulları tutarsa gerçekleşir. Bu belge, kodda tarihe bağlı tetiklenen her olayı ve kararını listeler.

Sayım: `CW.Events.DEFS` içinde 111 tanım var. Bunlardan 77'sinin kendi koşul fonksiyonu var; geri kalanları modüller kuyruğa alıyor. Tarih kapısı olan bütün yerler aşağıda.

Karar türleri:
- **Yeterli:** Tarih kapısının yanında dünya koşulu da var. Koşul oluşmazsa olay gelmiyor.
- **Kancaya taşındı:** Olay yalnızca tarih ve olasılıkla geliyordu. Artık `sim/hooks.js` içinde pencere, koşul ve gerekçe ile tanımlı. Pencere kapanırsa tarih kitabına "Yaşanmadı: neden" olarak giriyor.
- **Güçlendirildi:** Olay koşulluydu ama koşul eksikti; ek koşul eklendi.
- **İç karar:** Sovyet liderliğinin kendi kararı. Tarih yalnızca bağlam veriyor, sonucu oyuncu seçiyor (ilke 7: 1953–54 başlangıç bağlamı).
- **Küresel gelişme:** Teknoloji ya da dünya ekonomisi eğilimi. Aşama 8 ve 10'da bölgesel ve ekonomik koşullara bağlanacak.
- **Kalibrasyon:** Olay değil; tarih bantlarına uyum için dönemsel katsayı. Aşama 10'da ekonomi katmanıyla yeniden ele alınacak.

## Kancaya taşınanlar

| Olay | Eski tetikleyici | Yeni koşul | Pencere |
|---|---|---|---|
| SEATO | 1954 sonrası ve Çinhindi'nde komünist devlet | Ayrıca komünist olmayan en az 4 aday üye; Moskova'ya yakın ülkeler davet edilmez | 1954–1960 |
| CENTO (Bağdat Paktı) | 1955 sonrası, aylık %5 (saf tarih) | İngiltere var; kuzey kuşağından en az 2 ülke Batı'ya yakın ve komünist değil; devrim yaşamış Irak üye olmaz | 1955–1962 |
| OPEC | 1960 sonrası, aylık %4 (saf tarih) | Sovyet birliğine katılmamış en az 3 petrol üreticisi | 1960–1975 |
| ASEAN | 1967 sonrası, aylık %3 (saf tarih) | Komünist olmayan en az 3 bölge devleti; komünist ülkeler davet edilmez | 1967–1985 |
| Avusturya'nın tek taraflı bağımsızlığı | 1958 sonrası, aylık %3 | Antlaşma imzalanmamış ve Avusturya Sovyet denetimine girmemiş | 1958–1975 |
| Batı Almanya'nın NATO'ya girişi | 1955 sonrası, güven < 0 | Ayrıca Batı Almanya var, yönetimi değişmemiş, NATO ayakta, tarafsızlık anlaşması yok. Eski kod Batı Almanya ortadan kalkınca çöküyordu | 1955–1975 |

## Güçlendirilenler

| Olay | Eksik | Eklenen koşul |
|---|---|---|
| Élysée Antlaşması (`powers.js`) | Yalnızca iki demokrasi şartı | Fransa–Batı Almanya gerilimi 50'nin altında ve Fransa Moskova'ya yönelmemiş |
| Camp David (`powers.js`) | Mısır'ın Batı'ya dönük olması yeterliydi | Mısır komünist değil; İsrail ile savaş geçmişi ya da düşmanlık var; Kahire Washington'a güveniyor |
| Bütün sınır savaşları (`military.js`) | Tek bölgeli bir devlet (ör. Mısır) sınır savaşında haritadan siliniyordu: 1961'de İsrail Süveyş Savaşı'yla bütün Mısır'ı aldı | Devletlerarası sınır savaşında kaybedenin son toprağı el değiştirmez. Bedel yenilgi hafızası ve istikrar kaybıdır. Tam ilhak yalnızca ilhak hedefli savaşta mümkündür (barış koşulları aşama 8'de). |

## Yeterli olanlar (koşullu, değişmedi)

- **`events.js`:**
  - Doğu Alman ayaklanması: istikrar ve uydu statüsü
  - Kore ateşkesi: savaş sürüyor olmalı
  - Avusturya antlaşması: ülke var ve antlaşma yok
  - İran darbesi: demokrasi
  - Guatemala: solcu demokrasi
  - Cenevre (Çinhindi): savaşta denetim
  - Destalinizasyon: lider reformcu ve parti desteği
  - Polonya Ekimi ve Macaristan krizi: uydu istikrarı
  - Süveyş: Mısır'ın yönetimi ve yönelimi
  - Çin gerilimi: destalinizasyon ya da silah denetimi
  - Büyük Atılım: Çin komünist ve reform yapmamış
  - Küba devrimi: askerî yönetim ve istikrar
  - Küba füzeleri: güven, yönelim, kıtalararası füze açığı
  - Berlin: Doğu Almanya istikrarı
  - Prag: uydu, güven, istikrar, basın yasası
  - Reform önerisi: büyüme ve planlama
  - Nükleer kaza: santral var
  - Muhalifler: muhalefet düzeyi
  - Çin'in BM koltuğu: Tayvan üye, Çin değil
  - Vietnam seçimleri: bölünmüş Vietnam, savaş yok
  - ABD silah ambargosu: güven, gerilim, duruş
  - Orta Doğu silahları: İsrail ile gerilim
  - Irak devrimi: monarşi ve istikrar
  - Küba huzursuzluğu
  - Polonya grevleri
  - Orta Asya suyu
  - Bilgisayar açığı
- **`rivals.js`:**
  - Reagan dönemi petrol savaşı ve SDI: ABD doktrini
  - ABD–Çin açılımı: Çin–Sovyet ayrılığı ve doktrin
  - Helsinki: yumuşama
  - Çin–Sovyet polemiği, nükleer yardım talebi, sınır çatışması, normalleşme: Çin stratejisi, güven ve Mao
- **`lategame.js`:**
  - Kuşak değişimi: lider yaşı
  - Durgunluk tartışması: büyüme
  - Alkol krizi: yaşam standardı ve büyüme
  - Batı kredisi: yumuşama ve rezerv
  - İkinci petrol şoku: ilk şok ve İran'da rejim değişimi
- **`powers.js`:**
  - Kıbrıs: iki NATO üyesi ve ada
  - Japonya–Çin: ABD–Çin açılımı ve Çin komünist
  - Arnavutluk'un çıkışı: Çin–Sovyet ayrılığı
  - Uydu krizleri: ruh hali ve borç
- **`diplomacy.js`:**
  - AET: AKÇT var
  - Bağlantısızlar: en az 6 bağlantısız ülke
  - Afrika Birliği Örgütü: en az 15 Afrika devleti
- **`world.js`:** ABD sivil haklar reformu (ABD'de huzursuzluk), altın şoku (hegemonya ve açık)
- **`chinaai.js`:** Pakistan ortaklığı (Çin bağımsız strateji izliyor)

## İç karar (tarih bağlamı, sonuç oyuncunun)

- Beriya sorunu ve Beriya komplosu (1953)
- Türkiye'den toprak talepleri (1953)
- Lısenko (1953 sonrası): bilim politikası kararı
- Bakir topraklar (1953–55 ve gıda açığı)

## Küresel gelişme (aşama 8 ve 10'da bağlanacak)

- İnternet çağı (1993+), Dünya Ticaret Örgütü (1992+), ABD'ye terör saldırısı (1999+), Asya kaynaklı petrol yükselişi (2000+).
- 1991 sonrası olaylar (`post91.js`): tohuma bağlı sabit ay.
- Petrol şoku: OPEC ve İsrail savaşı ya da aylık %2. OPEC artık koşullu, bu yüzden zincir de koşullu. Aylık %2'lik yedek, aşama 10'daki petrol piyasasıyla değiştirilecek.

## Kalibrasyon (olay değil)

- `world.js`: 1961–69 ve 1983–89 ABD büyüme eki, 1962–72 ABD huzursuzluk eki.
- `uspolitics.js`: 1975 sonrası radyo etkisi, 1980–86 barış hareketi (gerilime bağlı).
- `powers.js`: 1970–81 uydu Batı borcu, 1975 sonrası tüketim farkı.
- `rivals.js`: ABD doktrin ağırlıkları.

Bunlar aşama 10'da (yabancı ekonomiler, ABD dinamikleri) gerçek değişkenlere bağlanacak.

## Altyapı

`sim/hooks.js` (`CW.Hooks`):

- **Kanca tanımı:** `{id, from, to, p, cond, fire, alt?, real?, y?, game?}`.
- **Koşul:** `cond` null döndürürse koşul tutuyor; metin döndürürse tutmuyor ve nedeni o metindir. Bu metin oyuncuya ve tarih kitabına gider.
- **Gerçekleşme:** `fire` false dönerse o ay gerçekleşmemiş sayılır (ör. kuruluşa yeterli üye çıkmadı).
- **Pencere kapanırsa:** `alt` (olayın farklı biçimi) çalışır ya da kanca "missed" olur. Gerekçe saklanır.
- **Durum:** `s.hooks[id] = {st, t, why}`. Yalnızca durum değişince yazılır.
- **Rastgelelik:** Yalnızca koşul tuttuğunda `CW.chance` çağrılır (deterministik).
- **Tarih kitabı:** `CW.Hooks.turns(s)` → `Legacy.turns` ("Tarihten ayrılış noktaları"; gerçek tarih ile bu oyun).

Yeni tarihsel olaylar bu altyapıyla eklenir. Aşama 5 (rejim değişikliği), 8 (bölgesel güçler) ve 9 (kuruluşlar) kancaları buraya ekleyecek.
