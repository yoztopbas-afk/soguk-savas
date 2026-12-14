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

## 10 — Ortak anlaşma doğrulaması ve askerî yardım (yerel aday)

09 tam CI sonucu beklenirken ayrı kaynak adayı hazırlandı; buluttaki 09 commit'i değişmedi. 10 yamasının tam git apply --check denetimi ek regresyon satırları nedeniyle tests/run-tests.cjs üzerinde başarısızdı; kaynak bölümü ayrıca check ile geçti ve testler elle uyarlandı. Dp.sign artık oyuncu teklifleriyle ortak Dp.validate kurallarını kullanır; üçüncü taraf anlaşması SSCB'yi taraf gibi kullanamaz. Eski arms maddeleri migration 4 ile mil_aid olur; undefined anlaşma adı da düzeltilir. Yabancı askerî yardım bağışçının mevcut stokundan gelir, alıcıda Sovyet yardımından ayrı tutulur ve aynı ay tekrar işlenmez. Yeni katsayılar CW.TUNE.dip içindedir. Hedefli set 22/22 geçti (yaklaşık 9 sn); tam altı test henüz bu aday için tamamlanmadı. Kaynak: tuning.js, diplomacy.js, region.js, ties.js, turn.js, world.js; regresyon: run-tests.cjs. Sürüm numarası ve kayıt şeması korunuyor.

## 11 — Görevden ayrılan kurum başkanları (yerel hedefli kontrol geçti)

Ev.oust ve sağlık nedeniyle emeklilik kurum bağlarını temizlemiyordu. Ortak Politics.vacate bütün kurumların gerçek head referanslarını temizler; hatalı office alanına dayanmaz. Görevden alma/tutuklama bayrağı otomatik halef atamasından önce konur; görevden alınan kişi aynı anda otomatik yeniden atanmaz. Açık yeni atama bayrağı temizler. Emekli/tutuklu lider adayı reddedilir; yeni liderin eski taht hedefi kapatılır. Migration 5 ölü, tutuklu, emekli, görevden alınmış veya eksik kurum başkanlarını idempotent onarır. Aday 11 patch check, önceki genişletilmiş migration ve regresyonlar nedeniyle turn.js/test satırlarında doğrudan uygulanmadı; kaynak bölümü check ile geçti ve kalan kısımlar elle uyarlandı. Hedefli set 25/25 (9,5 sn), üç yeni 11 regresyonu dahil. Tam altı test CI'da gerekli; geliştirme dalına henüz aktarılmadı. Kaynak: events.js, politics.js, turn.js; test: run-tests.cjs.

## 12 — Süreli üs ve garanti hakları (yerel hedefli kontrol geçti)

Süre dolumu yalnız status alanını değiştiriyor, hakları kaldırmıyordu. Ortak endTreaty/closeRight son geçerli dayanak bitince geçici hakkı kapatır; gerçek süre, başlamış madde, ihlal ve tarafların varlığı kontrol edilir. Üst üste geçerli anlaşma hakkı korur; kalıcı teknoloji/toprak geri alınmaz. Süre dolumundan önce madde etkisi uygulanmaz, aynı ay ikinci tick etkisizdir. countryGone ve Forecast sona ermesi ortak kapanış yolunu kullanır. Migration 6 sona ermiş veya bozuk eski hakları idempotent onarır; live=false eski hata da kapsanır. Patch 12 kaynak bölümü check ile geçti; önceki genişletilmiş migration ve testler nedeniyle turn.js/test hunk'ları elle uyarlandı. İlk hedefli denemede erken kapanıştan sonra işleme devam etme hatası görüldü; teşhis edilip kaynakta durduruldu. Son hedefli set 28/28 (9,6 sn). Üç yeni regresyon: üst üste haklar; gelecek madde/kalıcı teknoloji/tekrar; devlet kaybı ve bozuk eski bayrak. Tam altı test henüz bu aday için bitmedi. Kaynak: diplomacy.js, influence.js, state.js, forecast.js, turn.js; regresyon: run-tests.cjs.

## 12 yeniden doğrulama — tarih bandı teşhisi ve kalibrasyon

İlk tam CI 49294775890: build geçti, unit 253/253 (162 sn), history 20/21 (25 sn). Tek sapma 1989 tahıl endeksi: ortalama 1,78; üç seed 1,81 / 1,73 / 1,80. Alt eşik 1,799; değiştirilmedi. Diğer komutlar başarısızlıkta durdu. Bu nedenle 12 geliştirme dalına alınmadı; ona bağlı 13 CI koşusu 49296358109 iptal edildi.

Kontrollü yerel teşhis: aynı seed 7 ve aynı 444 ayda (son 36 ayın tahıl ortalaması) aday 12, aynı ay koruması kapalı tanı varyantı ve hak kapanışı kapalı tanı varyantı aynı 1,7337218556 tahıl endeksi ve aynı 413,3723 GSYH verdi. İlk iki koşu tek süreçte 12,5+12,4 sn, üçüncüsü 12,5 sn; örneklenen RSS 177–187 MiB. Bu varyantlar üretim koduna alınmadı. Ham sonuçlar 12-paired-diagnostic.json ve 12-rights-diagnostic.json içinde. Aynı ay koruması ve doğru hak kapanışı korunuyor.

Mevcut tarım verim yaygınlaşmasının katsayıları CW.TUNE.agri içine taşındı: earlyRate=0,027 ve catchupYears=25 korunuyor; lateRate 0,005 → 0,01. İlk 25 yıl aynı; 36. yılda diğer girdiler sabitken üretim çarpanı yaklaşık %3,2 artar. Kalibrasyon değeridir, tarihsel kesinlik veya zorunlu tarih olayı değildir. Reel ekonomi ve Forecast aynı Economy.month formülünü kullanır. Kaybolmuş tarafın anlaşması artık tick öncesinde kapanır. Hedefli set 28/28 (9,6 sn). Yeni tam altı test henüz gerekli.

13 ve 14 yerel adayları a12852e/e15010c commit'lerinde korunuyor. Kaynak 12'yi tek başına doğrulamak için bu iki aday normal ters değişiklikle test ağacından geçici çıkarıldı; geçmiş silinmedi ve force push yapılmadı. 12 doğrulanınca sırayla yeniden uygulanacak ve ayrı test edilecek.

13, kalibrasyonlu 12 tabanı üstüne kaynak/test diff'i check ile yeniden uygulandı. Başlangıç adayı a12852e'deki üs krizi davranışı aynıdır; bağımlı 12 tabanı 339b2c0 ile yenilendi. Hedefli set 30/30 (9,7 sn). Tam altı test ayrı CI snapshot'ında gereklidir; önceki iptal edilen koşu başarı sayılmaz.

## 13 yeniden doğrulama — deterministik UI hazırlığı

8ec224f için CI 49298354791: build 0; unit 255/255 (184 sn); history 21/21 (31 sn); 7 senaryo (15 sn); fuzz 3x420 (35 sn) geçti. UI 1920x1080'de ekonomi karşılaştırması düğmesine tıklarken 30 sn zaman aşımı verdi: açık #modal kritik karar penceresi işaretçi olayını engelliyordu. Traceback ui-smoke.py:267 ve CI günlüğünde kayıtlıdır; oyun düğmesi görünür/etkin, kritik karar engeli çalışır durumdaydı.

Test fixture'ı iki çözünürlükte seed=1953 ile sabitlendi. Ekonomi karşılaştırmasından önce kritik kararlar gerçek UI seçeneklerinden varsayılan geçerli yanıtla sonuçlandırılır; başarısız cevap veya kapanmayan modal testi durdurur. Karar silme, zorla tıklama ve assert/64 kontrol azaltma yapılmadı. Yerel dosya URL'si Path.as_uri ile platformdan bağımsızdır. Python syntax compile geçti; gerçek tarayıcı kontrolü CI'da gerekli. Üretim src ve run-tests.cjs 8ec224f ile birebir aynıdır. 14/15 adayları f863454/590f44c commit'lerinde korunarak, 13 testini tek başına doğrulamak için normal ters değişiklikle geçici test ağacından çıkarıldı; geçmiş/uzak dal zorla değiştirilmedi.

14 kaynak ve regresyon dosyası f863454 adayıyla birebir yeniden kuruldu. Bu adayın CI 49299848950 koşusunda altı komut başarıyla tamamlandı; ayrıntılı sayılar CI günlüğü alınarak kaydedilecek. Yeni ortak UI fixture düzeltmesi üretim kaynaklarını değiştirmedi. 13'ün deterministik UI sonucu beklenirken 14 tekrar ağır teste alınmadı; 14 kaynak kimliği aynıdır. Geliştirme dalına aktarımı 13 doğrulamasından sonra yapılacak.

15, 590f44c kaynak ve regresyon dosyasıyla birebir yeniden kuruldu; ortak deterministik UI fixture korunuyor. Son kaydedilen hedefli set 40/40. Yeni oyun/yeni devlet profili, seçim koalisyonu, takvimin tek başına kişi dayatmaması, halefiyetin yetkili rejim yolu, zayıf parti/gerçek örgüt şartının doğrudan gov türü çağrısında da korunması ve migration 8 bu adayın kapsamıdır. Portre verisi veya yeni tarihsel kişi eklenmedi. Tam altı komut yeni kaynak snapshot'ı için gerekli; henüz geliştirme dalına alınmadı.

### 16a — KGB harcama kaydı (aday)
Son ay harcaması üç aylık ortalama gibi sunuluyordu. En çok üç gerçek ödeme kaydı, eksik geçmişte açık uyarı ve yeni otomatik program tavanı açıklaması eklendi. Hedefli set: 42 geçti, 0 kaldı. Altı tam kontrol bekleniyor.

### 16b — Birlik toplamları (aday)
Merkezî model nüfusu ayrı bölgesel nüfusu dışlıyordu; toplam GSYH kapsamı açık değildi. Bölgesel üretim eklenirken merkez hesabındaki mal aktarımı çıkarılır; toplam reel/nominal GSYH ve kişi başı gelir tüm üye nüfusunu kullanır. Merkezî denge motoru değişmedi; kapsamı arayüzde açık etiketlendi. Hedefli set: 44 geçti, 0 kaldı. Altı tam kontrol bekleniyor.

### 16c — Statü kaybı ve anlaşma bağımsızlığı (aday)
I.lost siyasi statü düşüşünde ticaret içeren bütün karma anlaşmaları askıya alıyordu. Toplu askı kaldırıldı; ihlal, fesih, taraf kaybı ve gerçek vade mevcut ortak sona erme yolunda kalır. Hedefli yeni regresyon: 1 geçti, 0 kaldı. Altı tam kontrol bekleniyor.

### 16d — Küçük veri bütünlüğü (aday)
PRK ekonomik bağımlılığı sıfırken bağımlı statüdeydi; yeni oyun güvenlik müttefikliğiyle başlar, uydurma yardım/bağımlılık eklenmez. İki 1978 kaydında 6 ve 4 bozuk günlük başlığı/metni bulundu: eski arms türünün undefined anlaşma adı. Migration 9 yalnızca kanıtlanmış taraf adı ve askerî yardım sözleşmesini eşler; olay içeriği değişmez. Yeni iki regresyon dahil V0.9.2 seti 44 geçti, 0 kaldı. Altı tam kontrol bekleniyor.

### 16e — Gerçek ruble finansmanı ve kredi kapasitesi (aday)
Otomatik artık açık sınırsız tahvile yazılıyordu; elle tahvil hazine geliri üretmiyor, erken kapama gizli yarım emisyon yaratıyordu. Kredi kapasitesi nominal üretim, likit tasarruf, borç/faiz yükü ve enflasyon güveniyle hesaplanır; borç tavanı veya zorunlu çöküş yoktur. Satılamayan bölüm açıkça zorunlu emisyon olur ve siyasi baskı yaratır. Elle tahvil para arzından hazineye, erken ödeme hazineden para arzına tam ruble aktarır; yetersiz kaynak ret durumunu korur. TUNE.credit kalibrasyonları tarihsel sayı değildir. Forecast aynı motor yolunu kullanır. V0.9.2 hedefli set 47/47; mevcut iki borç/faiz regresyonu 2/2. Altı tam kontrol ve tarih bantları bekleniyor; eşikler değiştirilmedi.

### 16f — Ölçülen ilişki hesabı darboğazı (aday)
Ryzen 5 5500U/Node26, tek worker yerel başlangıç 634 ay: 1953 42,96 ms/ay, 1990lar 68,88 ms/ay; 193,54 MiB işlem RSS; 2006 kayıt 1.449.410 bayt. Eski kod da hedefleri aşmaktadır. Başlangıç 44,38 sn (yükleme dahil) bitti; aday ikinci koşu toplam 60 sn bütçede kendi süreç ağacıyla durduruldu, karşılaştırma tamamlanmış sayılmaz. 12 aylık normal oyun CPU profili tekrarlanan W.explain anlaşma/kuruluş taramalarını gösterdi. Geçici ilişki indeksi tek geçişte aynı sayımları üretir, durum/RNG değiştirmez. Yeni iki regresyon 2/2; aynı 1978 başlangıcında 12 ay indeks kapalı 1462 ms, açık 1014 ms; ikisinde hash3077592585 ve RNG1070034119 aynı. Bu küçük örnek hedef garantisi değildir. Yeni ölçüm aracı aynı Actions işinde iki sıralı seed7 kampanyası ve 120 sn süreç ağacı sınırıyla ölçüm yapacaktır. Tam altı test ve bulut karşılaştırması bekleniyor.

### 16g — Finansman kararının arayüz açıklaması (aday)
Kaynak yetersiz erken ödeme düğmesi artık gerekçeyle kapalıdır. Tahvilin hazineye ruble aktarımı, anapara gereği ve mevcut kredi kapasitesi karar öncesinde görünür. Gerçek panel üreticilerine kopya durum vererek iki çözünürlükte toplam dört yeni UI kontrolü eklendi; eski 64 kontrol korunuyor. Python sözdizimi kontrolü ve gerçek tarayıcı testi ayrı raporlanacak.

### 16c2 — izole yeniden doğrulama
Kaynak snapshot ff2b43eaada0dfe9f3f8a1299fa8bd5fa53c7f6c; yalnız eski toplu ticaret askısı beklentisi yeni sözleşmeye göre düzeltildi. Başarısız 16c koşusunda build geçti, unit269/270; tek hata eski suspended beklentisiydi. Sonraki bağımlı 16d koşusu iptal edildi. Tarih eşikleri korunuyor. Bu aşamanın altı kontrolü yeniden gerekli.

### 16d2 — izole yeniden doğrulama
Kaynak snapshot 6f38b70a2baa2badfd2e7a936cc7684068308233; yalnız eski toplu ticaret askısı beklentisi yeni sözleşmeye göre düzeltildi. Başarısız 16c koşusunda build geçti, unit269/270; tek hata eski suspended beklentisiydi. Sonraki bağımlı 16d koşusu iptal edildi. Tarih eşikleri korunuyor. Bu aşamanın altı kontrolü yeniden gerekli.

### 16e2 — izole yeniden doğrulama
Kaynak snapshot 2cb4d788c045a2400454f548bd5d426fdbce7792; yalnız eski toplu ticaret askısı beklentisi yeni sözleşmeye göre düzeltildi. Başarısız 16c koşusunda build geçti, unit269/270; tek hata eski suspended beklentisiydi. Sonraki bağımlı 16d koşusu iptal edildi. Tarih eşikleri korunuyor. Bu aşamanın altı kontrolü yeniden gerekli.

### 16f2 — izole yeniden doğrulama
Kaynak snapshot a36e0ff9f86492f24eee4993673ce9ff79a04b11; yalnız eski toplu ticaret askısı beklentisi yeni sözleşmeye göre düzeltildi. Başarısız 16c koşusunda build geçti, unit269/270; tek hata eski suspended beklentisiydi. Sonraki bağımlı 16d koşusu iptal edildi. Tarih eşikleri korunuyor. Bu aşamanın altı kontrolü yeniden gerekli.

### 16g2 — izole yeniden doğrulama
Kaynak snapshot 20a2ead6aa4b7ed52e23c0b9737d1309011278bb; yalnız eski toplu ticaret askısı beklentisi yeni sözleşmeye göre düzeltildi. Başarısız 16c koşusunda build geçti, unit269/270; tek hata eski suspended beklentisiydi. Sonraki bağımlı 16d koşusu iptal edildi. Tarih eşikleri korunuyor. Bu aşamanın altı kontrolü yeniden gerekli.

### 16e3 — Aynı finansman sorununun motor ve UI doğrulaması
Finansman motoru ile karar öncesi hazine/kredi açıklaması aynı bağımsız muhasebe sorununun parçalarıdır; tek onaylı commit olarak birlikte doğrulanacak. 16e2 motoru ve 16g2 arayüzü korunup performans değişikliği bu adaydan ayrıldı. Eski 64 UI kontrolüne dört yeni kontrol eklendi (68). Böylece aynı finansman sorunu için gereksiz ikinci tam test yapılmaz. Performans ayrı sonraki kaynak ve commit olarak doğrulanacak. Önceki nakit akışı birim fixture’ı GDP/M içermiyordu; yeni kredi hesabı için bağlayıcı olmayan kapasite taşıyan tam nominal durumla tamamlandı, aynı emisyon/tahvil beklentileri korundu. Kısıtlı piyasa ayrı yeni regresyonda sınanıyor.

### 16d3 — Tahmin ölçümü için belirgin döviz yükümlülüğü
16d2 CI: build çıkış0, unit271/272 (218 sn); tek başarısızlık eski tahmin örnek sayısıdır: 6/8 uyarı, altısında gerçek kriz, süre hatası%33 ve güven%47. Net ihracatın krizi önlediği iki senaryoda uyarı çıkmaması doğrudur; başlangıç ithalat tercihi tek başına ölçüm önkoşulu değildir. Sekiz seed, 36 ay ve >=7 uyarı, >=3 gerçekleşme, hata<0.6, güven<0.6 eşikleri aynen korunur. Ölçüm öncesine açıkça kurgusal 1200 mn$ dış borç/60 ay/%4 ödeme yükümlülüğü eklendi; gerçek ortak ekonomi motoru tahmin ve fiilî akışta bunu işler. Gerekli tahmin açıkça yenilenir. Yeni hedefli sonuç: 8/8 uyarı ve gerçekleşme;7 aralıkta; hata%26; güven%51. Kaynak oyun mantığı/RNG sırf test için değiştirilmedi. Eski e3 CI önkoşul nedeniyle iptal edildi.

### 16e4 — izole yeniden doğrulama
Kaynak snapshot de7cda203a28a66257afe098ef7ddf8bffb8fb58; yalnız eski toplu ticaret askısı beklentisi yeni sözleşmeye göre düzeltildi. Başarısız 16c koşusunda build geçti, unit269/270; tek hata eski suspended beklentisiydi. Sonraki bağımlı 16d koşusu iptal edildi. Tarih eşikleri korunuyor. Bu aşamanın altı kontrolü yeniden gerekli.

### 16f4 — izole yeniden doğrulama
Kaynak snapshot 24d6667b4e2632694ec14a92a68c40a0a312ee5d; yalnız eski toplu ticaret askısı beklentisi yeni sözleşmeye göre düzeltildi. Başarısız 16c koşusunda build geçti, unit269/270; tek hata eski suspended beklentisiydi. Sonraki bağımlı 16d koşusu iptal edildi. Tarih eşikleri korunuyor. Bu aşamanın altı kontrolü yeniden gerekli.

### 17 — En son sürüm eşitlemesi (aday)
Bağımsız düzeltmelerin son bütünleşik kaynağı 4880fb48789f3b728aa87f27ea4b51437d49577b altı test ve aynı işte iki634ay performans koşusunu tamamladı. Aday17 git apply --check geçti; package.json/CW.VERSION0.9.2 oldu. Eski package-lock üst ve kök paket sürümü0.8.8’den0.9.2’ye eşitlendi; kurulum veya bağımlılık güncellemesi yapılmadı. Kayıt VERSION3/SCHEMA0.9 korunur. Son sürüm metadatası için altı test ayrıca gerekli; teslim henüz raporlanmaz.
