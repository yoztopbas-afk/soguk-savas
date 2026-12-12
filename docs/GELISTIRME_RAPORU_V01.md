# Geliştirme Raporu — 1. oturum

Kod: yaklaşık 4.700 satır JavaScript, CSS ve HTML (harita verisi hariç). Derlenmiş tek HTML dosyası 577 KB. Harici kütüphane, sunucu ya da ücretli API kullanılmadı.

## Tamamlanan mekanikler (çalışıyor ve testlerle doğrulandı)

- **Zaman:** Oyun ay ay ilerler. Bir ay içinde istenildiği kadar karar alınabilir. Otomatik oynatma kritik bir gelişmede kendiliğinden durur. Kritik dosyalar karara bağlanmadan ay ilerlemez. Sıradan dosyaların son tarihi vardır; süre dolarsa bakanlığın varsayılan kararı uygulanır. Zorunlu bitiş tarihi yoktur: rastgele kararlarla yapılan testlerde oyun 2007'ye kadar çalıştı.
- **Ekonomi:** 8 sektör var: tarım, enerji, ağır sanayi, tüketim, savunma, altyapı, konut, eğitim ve sağlık. Üretim Cobb-Douglas fonksiyonuyla hesaplanır. Sermaye birikir ve aşınır, yatırımın getirisi azalır, iş gücü tarımdan sanayiye kayar. Bunlara ek olarak:
  - Verimliliği teknoloji seviyesi, ABD'ye göre teknolojik eskime ve ekonomik model belirler. Merkezî planlamanın karmaşıklık yükü ekonomi büyüdükçe artar. Ayrıca bürokratik durgunluk, reform geçiş şoku ve ABD seviyesine yaklaştıkça azalan yakalama büyümesi hesaba katılır.
  - Enerji ve gıda dengesi tutulur. Bölgesel hasat ve kuraklıklar gıdayı etkiler; açık olursa tahıl ithal edilir ve döviz harcanır.
  - Para arzı, satın alınabilir mal ve fiyat esnekliğine göre ya kıtlık ya da enflasyon oluşur.
  - Bütçe ayrıntılıdır: 6 gelir kalemi, 11 gider kalemi. Açık ya para basılarak ya da tahvil satılarak kapatılır.
  - İç borç kalemleri faiz ve vadeleriyle takip edilir; tahvil ihracı, erken ödeme ve yapılandırma yapılabilir. Dış krediler döviz rezervinden ödenir; ödenemezse önce gecikme, sonra temerrüt olur. Altın satılabilir.
  - Döviz dengesi ihracat, ithalat, CoCom kısıtları ve rezerv fazlasının otomatik ithalata dönüşmesini içerir.
  - Bakanlık sorunların nedenini açıklar ve uygulanabilir 8 çözüm paketi önerir. Ayrıca 6 devlet programı var (ör. Bakir Topraklar, kitlesel konut).
- **Ekonomik model dönüşümü:** Planlama, fiyat, mülkiyet, dış ticaret ve tarım yasaları değiştikçe ekonomi merkezî planlamadan işletme özerkliğine, kooperatiflere, piyasa sosyalizmine ve karma ekonomiye geçebilir.
- **İç siyaset:** 7 hizip, 12 yasa alanı (her biri 3–5 düzey) ve 9 reform paketi var. Yasa değişikliği Merkez Komitesi desteği ve siyasi yetki ister, uygulanması aylar sürer; destek yoksa dayatılabilir. Rejim adı yasalardan ve güç dengesinden hesaplanır (Stalinist, kolektif, bürokratik, tek adam, reformist, demokratik sosyalizm, çok partili ya da karma). Ayrı tutulan göstergeler: halk memnuniyeti, açık protesto, devlet kontrolü, parti desteği, liderlik gücü ve siyasi yetki. Halk protesto etmiyor diye memnun sayılmaz.
- **Liderler ve kurumlar:** 44 tarihsel karakterin yaşı, sağlığı, 6 yeteneği, siyasi görüşü, hırsı ve sadakati vardır. Ayrıca:
  - Karakterler yaşlanır, emekli olur, ölür. Kadro tükenirse kurgusal yeni kadrolar üretilir.
  - Halef seçimi yapılır. Prezidyum isyanı ve ordu içi hoşnutsuzluk olayları var. Lider devrilse bile oyun devam eder.
  - 6 kurumun her birine başkan atanır. Kurumlara sıkı, dengeli ya da geniş yetki verilebilir ve rutin kararları otomasyona devredilebilir.
  - Kurumların adları döneme göre değişir (ör. MVD'den KGB'ye).
  - Her liderin dönemi bittiğinde gerçek oyun verilerine dayalı bir özet yazılır.
- **Cumhuriyetler:** 1953'teki 16 SSC var (Karelya-Fin dahil). RSFSR 9 bölgeye ayrıldı. Her bölgenin nüfusu, din ve kültürü, sektör ağırlıkları, refahı, memnuniyeti, merkeze güveni, ulusal hareketi ve özerkliği ayrı tutulur. Ayrıca:
  - Ukrayna hasadı ulusal gıda arzını etkiler.
  - Cumhuriyetler yatırım, özerklik ya da dil hakları talep edebilir; ayrılık krizi çıkabilir, cumhuriyet referandumla ayrılabilir.
  - Yeni cumhuriyetler gönüllü birleşmeyle ya da ilhakla katılabilir.
- **Dünya:** 83 ülkeli başlangıç ve 60'tan fazla sömürge var. Ülke modelleri hafiftir: büyüme, istikrar, sol hareketlerin gücü, askerî güç, darbe ve devrim. Bunlara ek olarak:
  - Sömürgeler barışçıl yoldan ya da savaşla bağımsızlığını kazanır.
  - Yugoslavya, Hindistan, Mısır ve benzerleri bağlantısız kalabilir.
  - Çin süper güce dönüşebilir ve Moskova'dan kopabilir.
  - Ülkeler 3 ayda bir karar verir; birbirleriyle ticaret anlaşması yapar, kuruluşlara katılır ya da ayrılır, bölgesel savaş başlatır.
  - ABD ayrıntılı modellenir: büyüme, enflasyon, faiz, işsizlik, açık, borç, dolar hegemonyası, onay oranı, savaş yorgunluğu, toplumsal huzursuzluk, 4 yılda bir seçim, stratejik duruş (çevreleme, geri itme, yumuşama). ABD yardım dağıtır, gizli operasyon yapar, ittifak kurar, silah kontrolü önerir. Kriz yaşar ve tepki verir: sıkılaştırma, teşvik, altın bağının kopması.
- **Diplomasi:** İlişkiler 4 ayrı boyutta tutulur: güven, ekonomik, askerî, tehdit. Her boyutun nedenleri tek tek açıklanır. Ayrıca:
  - 10 hızlı eylem var.
  - Anlaşmalar çok taraflı olabilir ve 19 madde türü içerir. Her ülke yalnızca kendi maddesini değerlendirir; reddedilen maddeler gösterilir ve karşı teklif yapılır. Maddeler aşamalı yürürlüğe girer.
  - Anlaşmanın süresi dolabilir. Yapay zekâ ihlal edebilir; oyuncu erken feshederse bu söz ihlali olarak kaydedilir.
  - Ülkeler Moskova'dan kendileri talepte bulunur: 10 tür (ör. Bonn'un Berlin geçişleri karşılığında kredi teklifi, Batılı ülkelerin tahıl satışı, toprak taleplerinden vazgeçme).
- **Kuruluşlar ve egemenlik:** 10 tarihsel kuruluş var. Koşullar oluşursa 8 kuruluş daha kurulabilir (Varşova Paktı, AET, Bağlantısızlar, OPEC vb.). Oyuncu kendi kuruluşunu kurabilir ve 7 ortak kurum seçebilir (ruble takası, gümrük birliği, kalkınma fonu vb.). Kuruluşların uyumu, üye kaybı ve dağılması hesaplanır. 7 egemenlik statüsü var; bunlar zorunlu bir zincir oluşturmaz.
- **Küresel ekonomik rekabet:** Dolar sistemi ile ruble takas ağları ülkeleri paylaşır. ABD hegemonyası azaldıkça faiz avantajı, büyümesi ve kapsamlı güç endeksi geriler.
- **Savaş:** Toprak kontrolü, moral, kayıplar, maliyet ve ABD desteği hesaplanır. Sovyet desteği 6 düzeylidir. Genelkurmay seçenekleri savaşın durumuna göre değişir. Ayrıca:
  - Savunma paktları savaşa müttefik çeker.
  - Sömürge savaşları, iç savaşlar ve vekâlet savaşları var.
  - Savaş sonunda topraklar el değiştirir ve yeniden inşa yardımı kararı gelir.
  - Savaşlar haritada taralı ve ⚔ işaretli görünür.
- **Nükleer caydırıcılık:** 5 seviyeli kriz merdiveni var. Seçenekler: geri adım, gizli müzakere, tutumu koru, doğrudan hat, tırmandırma. Nükleer savaş yalnızca oyuncu en üst seviyede bilinçli olarak tırmandırırsa başlar ve özel felaket sonuyla biter.
- **Bilim:** 8 araştırma alanı ve öncelik ayarları var. 17 devlet projesinin bilimsel seviye, önkoşul, sanayi hazırlığı ve maliyet gereksinimleri vardır. Bilim ekonomiye gerçek etki yapar: planlama yükü, verimlilik, enerji, gıda, sağlık, askerî güç. ABD ile 6 kilometre taşlı yarış var. SSCB Ay'a ilk inebilir; bu durumda olay zinciri, prestij ve ABD'nin karşı hamlesi gelir.
- **İstihbarat:** Kapasite ve kalite hesaplanır; kalite en fazla %85 olur. Tahminler ± belirsizlik ve güncellik bilgisiyle gelir. Kamuya açık veriler ayrı tutulur; kapalı rejimlerin resmî verileri çarpıktır. Ayrıca öncelikli hedef listesi, ajan ağı ve ABD gizli operasyonlarının tespiti var.
- **Kültür:** Çekicilik ile inandırıcılık ayrı hesaplanır; propaganda gerçeğin yerini tutmaz. Ayrıca:
  - Olimpiyatlarda boykot ya da yasak kararı çıkabilir; diğer ülkeler buna tepki verir.
  - Film ambargosu, öğrenci değişimi ve bilim fuarları var.
  - Devlet açıklamaları ve festival düzenlenebilir.
- **Olaylar:** 50 olay tanımı ve zincir yapısı var. Olaylar sabit tarihe değil koşullara bağlıdır. Örnekler: Beriya sorunu, Doğu Almanya, Kore ateşkesi, Avusturya, XX. Kongre, Polonya, Macaristan, Süveyş, Küba devrimi ve füzeleri, Berlin, Prag Baharı, Büyük İleri Atılım, kuraklık, tahıl krizi, nükleer kaza, deprem, muhalifler, petrol şoku.
- **Devlet hafızası:** Ülkeler yaklaşık 20 tür kaydı hatırlar (yardım, anlaşma, ihlal, tehdit, savaş, müdahale, ilhak, boykot, bilimsel başarı vb.). Kayıtların etkisi zamanla ve liderlik değişimleriyle azalır ama silinmez. Hafıza diplomatik değerlendirmeyi ve ülke panelindeki açıklamaları doğrudan etkiler.
- **Haberler:** 3 bilgi kanalı var: dünya haberleri, bakanlık ve istihbarat raporları, karar dosyaları. Aynı olay 3 bakış açısıyla verilir: Pravda, Batı basını, bağlantısız basın. Kalıcı bildirim merkezinde okunmamış sayacı bulunur. Kritik dosyalar yanıp söner ve ayrı pencerede açılır.
- **Oyun sonu:** Her süper güç için 6 kriz aşaması izlenir; sıra sabit değildir ve krizden kurtulmak mümkündür. Oyun dört yoldan biter: SSCB'nin çöküşü, ABD'nin çöküşü, barışçıl üstünlük ya da nükleer felaket. Son ekranda kronoloji, liderlerin biyografileri, ekonomik sonuçlar, toplumsal bedeller ve diplomatik miras yer alır. Felaket dışındaki sonlardan sonra serbest oyuna devam edilebilir.
- **Teknik:** Rastgelelik deterministiktir (RNG durumu kayıtta saklanır). Ayrıca:
  - 3 kayıt yuvası var, JSON olarak dışa ve içe aktarılabilir.
  - Simülasyon arayüzden bağımsızdır ve Node.js'te çalışır.
  - Sürekli çalışan bir döngü yoktur; zaman yalnızca otomatik oynatma açıkken ilerler.
  - Harita bir kez çizilir; mod değişince yalnızca renkler güncellenir.

## Kısmen tamamlanan

- **Harita sınırları:** 1953 sınırları şematik. Almanya iç sınırı ve RSFSR bölgeleri yaklaşık çizildi; Batı Berlin ve Kırım'ın 1954 öncesi durumu gösterilmiyor.
- **Ülke modeli:** Ülkeler arası ilişkiler hafif tutuldu. Yalnızca seçilmiş düşmanlıklar ve hafıza kayıtları var; ABD ile SSCB dışındaki her ülke çifti için tam ilişki matrisi yok.
- **Savaşlar:** Savaşlar ülke poligonu düzeyinde. Toprak, kontrol yüzdesi ve bölünmüş poligonlar üzerinden el değiştiriyor; cephe çizgisi çizilmiyor.
- **ABD duruşu:** Duruş seçimi basit bir fayda modeliyle yapılıyor. ABD'nin iç siyaseti seçim ve onay oranıyla sınırlı; Kongre modeli yok.
- **Kalibrasyon:** Pasif oynanışta (hiç müdahale edilmezse) 1960'lardan sonra durgunluk, gıda açığı ve kıtlık ortaya çıkıyor; bu bilinçli bir tasarım. İyi yönetimde (reformlar, yatırım dengesi) uzun vadede büyüme hâlâ biraz yüksek olabilir. Değerlerin daha fazla oyunla ayarlanması gerekiyor.
- **Olay sayısı:** 50 anlamlı olay var. Tarihsel zincirlerin bir kısmı (Vietnam'ın tırmanması, 1967 ve 1973 Arap-İsrail savaşları, Solidarność vb.) ayrı olay olarak yazılmadı; bunlar ancak genel savaş ve istikrarsızlık mekanikleriyle ortaya çıkabiliyor.

## Henüz uygulanmayanlar

- Olay ve haber metinlerinin ses ya da görsel desteği.
- Çok partili sistemde seçim kampanyası ekranı. Şu an meşruiyet ve parti desteği formüllerle yansıtılıyor.
- Ayrı bir Avrupa Ekonomik Topluluğu ya da Japonya modeli.
- Kendi kurduğunuz kuruluşun ayrıntılı kurumsal yapısı (örneğin bankanın faiz ve sermaye ayarları).
- Android paketi. HTML hazır; Capacitor ya da WebView kabuğu ikinci oturumda yapılabilir.

## Bilinen hatalar ve sınırlamalar

- Uzun oyunlarda kayıt dosyası büyüyor: 40 yılda yaklaşık 670 KB. Tarayıcı depolaması 3 yuva için yeterli olmalı, ama 2000'lere uzanan oyunlarda dosyaya aktarma önerilir.
- Bazı karakterler (Kaganoviç gibi) 80 yaşına yakın lider olabilir. Halef seçiminde yaş sınırı 82.
- Bakanlık otomasyonu küçük ülkelerin ucuz yardım taleplerini kabul ediyor; zamanla müttefik bütçesi birikebilir. Dışişleri otomasyonu Kurumlar panelinden kapatılabilir.
- Çok küçük ekranlarda üst çubuktaki göstergeler yatay kaydırma gerektiriyor.

## Gerçek test sonuçları

`node tests/run-tests.cjs` ile 27 testin 27'si geçti (`tests/test-results.txt`):

| Test | Sonuç |
|---|---|
| Aylık zaman ilerlemesi | Geçti (Mart → Nisan 1953) |
| Kritik karar bekliyorken ay ilerlemiyor | Geçti |
| Yatırım gerçek sonuç üretiyor | Geçti (tüketim çıktısı 24,2 → 26,0) |
| Borç ve faiz hesaplanıyor | Geçti |
| Dış borç döviz rezervinden ödeniyor | Geçti |
| Ülkeler oyuncudan bağımsız hareket ediyor | Geçti (10 yılda 29 bağımsız olay, ülke sayısı 83 → 93) |
| Anlaşmalar iki tarafı da etkiliyor | Geçti |
| Çok taraflı anlaşmada her ülke kendi maddesini değerlendiriyor | Geçti |
| Savaşlar ve harita sahipliği değişiyor | Geçti |
| Müdahale bütçeyi ve gerilimi artırıyor | Geçti |
| Bilim projeleri tamamlanıyor | Geçti |
| Kritik bildirimler çalışıyor | Geçti |
| Lider öldükten sonra oyun devam ediyor | Geçti |
| Kaydet, yükle ve devam et: aynı hash | Geçti |
| Aynı tohum aynı tarihi üretiyor | Geçti |
| Kuraklık hasadı ve tahıl ithalatını etkiliyor | Geçti |
| SSCB krizden kurtulabiliyor | Geçti |
| ABD krizden kurtulabiliyor | Geçti |
| ABD'nin çöküşü oyunu bitiriyor | Geçti |
| Nükleer felaket sonu çalışıyor | Geçti |
| Tekrarlanan tehditler nükleer savaşa yol açmıyor | Geçti |
| Geçersiz işlemler kaynağı iki kez harcamıyor | Geçti |
| Rejim yasalarla dönüşüyor | Geçti |
| Cumhuriyet ayrılabiliyor | Geçti |
| Gönüllü birleşme yeni cumhuriyet oluşturuyor | Geçti |
| 1953–1993 uzun simülasyon | Geçti |
| Gelen talepler üretiliyor | Geçti |

Diğer testler:

- **Rastgele kararlarla dayanıklılık:** `node tests/fuzz.cjs 6 650` ile 6 tohum ve 4 farklı başlangıç lideri denendi; her oyun 54 yıl sürdü (Mayıs 2007'ye kadar). Hiç hata çıkmadı, durumda NaN ya da sonsuz değer oluşmadı.
- **Tarayıcı testi:** Headless Chrome'da Playwright ile yapıldı. Konsolda hata yok. Test edilenler:
  - Başlangıç ekranı ve kritik karar penceresi.
  - Otomatik oynatma ve kriz anında kendiliğinden durması.
  - 14 panelin her sekmesi.
  - Anlaşma masasında madde ekleme, tarafların görüşünü alma ve teklif sunma.
  - Kayıt yuvasına kaydetme ve geri yükleme (hash aynı kaldı).
  - Harita: tekerlekle yakınlaştırma, sürükleme, tıklama ve 6 harita modu.
  - Mobil görünüm (390×844).
- **Arayüzün düğmeleri:** Bütün düğmeler tek tek tıklanmadı. Panellerin tüm sekmeleri açıldı ve temel akışlar denendi. Savaş paneli, bu testte aktif savaş kalmadığı için tarayıcıda açılmadı; yalnızca simülasyon testleriyle doğrulandı.

## Performans ölçümleri

- **Simülasyon (Node.js, tek iş parçacığı):** Ay başına ortalama 15–18 ms. 1953–1993 arası (480 ay) yaklaşık 8 saniye sürdü.
- **Tarayıcı:** Arayüz güncellemesi dahil ay başına yaklaşık 6–9 ms (headless Chrome).
- **Boyut:** HTML dosyası 577 KB, harita verisi 134 KB. 40 yıllık bir oyunun kaydı yaklaşık 670 KB.
- Arka planda sürekli çalışan bir döngü yok. Kapalı paneller yeniden çizilmiyor.

## İkinci oturumda yapılması gerekenler

1. **Denge:** Uzun oyunlarda büyüme ve kıtlık değerlerini oynayarak ayarlamak; ABD hegemonyasının ne kadar hızlı aşındığını gözden geçirmek.
2. **Olaylar:** 30 yeni olay zinciri: Vietnam'ın tırmanması, Orta Doğu savaşları, Solidarność, Şili 1973, Angola, İran 1979, Çin reformları, Sovyet enerji boru hatları.
3. **Savaş görselleri:** Cephe çizgileri ve işgal edilen bölgeler için harita katmanı.
4. **Seçimler:** Çok partili sisteme geçildiğinde seçim mekaniği ve parti ekranı.
5. **Çin:** Üçüncü kutup olarak kendi ittifakları ve yardım ağı.
6. **Android:** Capacitor paketi; dokunmatik deneyimin gözden geçirilmesi.
7. **Kayıt:** Kayıt dosyasını sıkıştırmak (geçmiş istatistiklerini seyreltmek).
