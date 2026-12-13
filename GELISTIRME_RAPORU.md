# Geliştirme Raporu — V0.8.8, V0.8.7, V0.8.6, V0.8.5, V0.8.4, V0.8.3, V0.8.2, V0.8.1, V0.8, V0.7, V0.6, V0.5.3, V0.5.2, V0.5.1, V0.5, V0.4.1, V0.4, V0.3.2, V0.3.1 ve V0.3

## V0.8.8 — Oynanış günlüğü, Prezidyum hırsları, Batı liderleri, Çin, 1991 sonrası (13 Aralık 2026)

- **Oynanış günlüğü** (`sim/playlog.js`, `ui/playlogui.js`): oyuncunun eylemleri, karar dosyalarındaki seçimler ve her yılın özeti. Yalnızca kayıt tutar (açık/kapalı birebir aynı simülasyon, test). Yayınlanan sayfada her Ocak biten yıl sayfanın veri deposuna gider; Kayıt ve ayarlar'da aç/kapat, şimdi gönder, kopyala, indir.
- **Yayınlanan sayfada çalışma:** tarayıcı onay pencereleri yerine sayfa içi onay (16 yer); kitap ve kayıt indirme sayfanın indirme yeteneğiyle.
- **Prezidyum'da kişisel hırslar** (`sim/ambition.js`): her üyenin hedefi var (liderlik, kurum, rakip, emeklilik, kariyer). Liderliğe oynayanların desteği zayıf liderlik, düşük parti desteği, başarısız beş yıllık plan ve on yıl karnesinde hoşnutsuz hizipler ile büyür; destek 65'i ve liderlik gücü 50'nin altına inince açık meydan okuma (uzlaş / karşı koy, sonucu önceden belli / tasfiye). İhbar ve onurlu emeklilik dosyaları. Hedef, sadakate adlandırılmış bir bileşen olarak girer; halef adaylığında destek sayılır. Prezidyum tablosunda "Kişisel hedef" (bir yıl sonra ya da güvenlik başkanı sadıksa görünür).
- **Batı'da tarihsel liderler:** 14 demokraside (İngiltere, Fransa, Batı Almanya, İtalya, Japonya, Kanada, Avustralya, Türkiye, Hindistan, İsrail, Yunanistan, İsveç, Avusturya, Şili) seçimi kazanan kanadın o yıla en yakın tarihsel hükümet başkanı gelir; seçimsiz el değiştirmeler tarihindeki yıl içinde. Portre paketindeki de Gaulle, Thatcher, Brandt, Türk siyasetçiler vb. artık görünür.
- **Çin'in kendi kararları** (`sim/chinaai.js`): Hindistan sınır savaşı (müttefikse Moskova'ya danışır), Vietnam'a karşı savaş (Mao sonrası, koşullu), Pakistan ortaklığı, kendi atom bombası.
- **1991 sonrası** (`sim/post91.js`): Yugoslavya'nın dağılması, uzay istasyonu ortaklığı, Asya mali krizi, iklim müzakereleri, teknoloji borsası çöküşü.
- **Daha küçük:** geride kalan beş yıllık plan erken uyarıda (uyarıdan revize edilebilir); ekonomi seçeneklerini 2 yıl sonrası için yan yana karşılaştırma; yabancı liderler ve geç dönem katsayıları `CW.TUNE`'a taşındı (değerler aynı).
- Aylık süre: 1953'te ~13,5 ms, 1998–2003'te ~16,5 ms. 2003 kaydı ~880 KB.

### Kararlar ve sınırlar
- Yeni modüllerin hiçbiri rastgelelik kullanmaz; olayların zamanı yıl aralığı içinde kampanya tohumuna bağlı sabit aydır. Bu yüzden tarih bantları (21/21) değişmedi.
- Meydan okumaya karşı koymanın sonucu belirlenimci ve önceden yazılıdır (liderlik gücü × 0,6 + parti desteği × 0,4 − destek × 0,5 ≥ 15).
- Müdahalesiz oyunda (2 tohum, 40 yıl) açık meydan okuma çıkmadı; yalnızca zayıf liderlikte gelir. İhbar ve emeklilik dosyaları gelir.
- Batı liderlerinde tarih ayrışırsa "tarihsel ama başka yılın" lideri gelebilir (ör. 1959'da İşçi Partisi kazanırsa Harold Wilson). Kasıtlı bir alternatif tarih tercihidir.
- Çin–Hindistan savaşının sonucunu savaş motoru belirler; tarihtekinden farklı bitebilir.
- Prezidyum üyeleri arasında ittifak yok (bir sonraki adım olabilir).

## V0.8.7 — Beş yıllık planlar (13 Aralık 2026)

Oyuncu hedef koyar, Gosplan uygular, oyuncu izler. Yeni bir kaynak ya da eylem puanı yok; plan mevcut yatırım payları, verimlilik, hizip onayı ve memnuniyet üzerinden işler.

### Döngü
- Yeni oyunda 5. plan (1951–1955) yürürlükte: Stalin döneminde kabul edilmiş, iddialı; kalan dönemi izlenir.
- Temmuz 1955, 1960, …: Gosplan taslağı (karar dosyası). Gosplan önerisi duruma göre: gıda açığı → tarım, enerji açığı → enerji, kıtlık ya da düşük memnuniyet → tüketim, yoksa mevcut yapı.
- Ocak 1956, 1961, …: plan yürürlüğe girer. Yönelim seçildiyse yatırım payları o yapıya geçer. Taban: önceki 12 ayın ortalaması.
- Her Ocak: gerçekleşme raporu (bildirim). 3. ya da 4. yıl başında iddialı/gerçekçi plan geride kalıyorsa (genel gerçekleşme < %85) karar dosyası.
- Dönem sonu: değerlendirme, tarih kaydı (önem 3, kitapta dönem olaylarına girer), geçmiş planlar tablosu.

### Hedefler ve gerçekleşme
- Gosplan tahmini: oyun durumunun kopyasında, seçilen yatırım yapısıyla 36 ay (CW.Forecast). Tahmin bilimsel ilerlemeyi ve petrol eğrisini içermediği için sistematik olarak ~0,7 puan düşük çıkıyordu (3 tohum × 9 plan ölçümü); `fcBias` düzeltmesi eklendi.
- Hedef düzeyi: temkinli −0,8, gerçekçi 0, iddialı +1, aşırı iddialı +2 puan/yıl (yaşam standardında yarısı).
- Gerçekleşme = gerçekleşen büyüme / hedeflenen büyüme (12 aylık ortalamalar, pencere ortası zamanıyla). Hedeflenen büyüme çok küçükse oran yerine düzey farkı kullanılır. Ağırlıklar: millî gelir %30, yaşam standardı %20, tüketim ve tarım %15, enerji ve konut %10.

### Etkiler
- Seferberlik (iddialı: verimlilik yılda +%0,25, 3 yıl; aşırı iddialı: +%0,5, 2 yıl).
- Geride kalan iddialı plan: acele üretim (verimlilik yılda −%0,2 / −%0,5) ve rapor şişirme baskısı (göz yum/teşvik et politikasında padIdx artar; oyuncunun ekranındaki rakamlar değişmez).
- Karar dosyası: revize (hedefler gerçekleşen düzeye; itibar −3; sertlik ve aygıt hoşnutsuz), seferberlik (12 ay +%0,5, sonra 12 ay −%0,75; memnuniyet −1,5; teknokratlar ve reformcular hoşnutsuz), koru.
- İtibar: (gerçekleşme − 0,9) × 30, gerçekleşme en çok 1,1 sayılır; başarıda hedef düzeyine göre ×0,5/1/1,3/1,5, başarısızlıkta ×0,7/1/1,3/1,6; sınır −10/+8; ayda %2 söner. Hizip onayına aygıt ×1, teknokrat ×0,8, sertlik ×0,6, diğerleri ×0,3.
- Memnuniyet: yaşam standardı hedefi tutarsa +2 (tüketim yöneliminde +3); iddialı planda tutmazsa en çok −4; ayda %3 söner.
- Piyasa sosyalizmi ve sonrası: plan yol göstericidir (seferberlik, acele üretim ve geride kalma dosyası yok; itibar ve memnuniyet etkisi yarı).

### Kayıt
- `s.plan` (cur, next, draft, done, roll, cred, satFx, storm). Taşıma adımı 11: eski kayıtta içinde bulunulan dönemin kalanı için gerçekçi plan başlar; taslak Temmuz'u geçtiyse taslak hemen açılır.

### Bilinen sınırlar
- Tahmin düzeltmesi müdahalesiz oyunda ölçüldü; çok farklı stratejilerde (ör. hızlı reform) Gosplan tahmini daha az isabetli olabilir. Bu bilinçli bir belirsizliktir.
- Tarım hedefi hasat nedeniyle oynaktır (5 yıllık sapma ~1 puan/yıl).
- Yeni oyun ~40 ms uzadı (5. plan için tahmin hesabı).

## V0.8.6 — Tarihin hükmü ve alternatif tarih kitabı (13 Aralık 2026; simülasyon değişmedi)

Oyunun sabit bir kazanma koşulu yoktu; oyuncu ne kadar iyi oynadığını yalnızca "Tarihle karşılaştırma" tablosundan çıkarabiliyordu. Bu sürüm bir hüküm ve anlatı ekliyor, mekaniklere dokunmuyor.

### Karne (`CW.Legacy.score`)
- **Ekonomi:** GSYH'nin gerçek SSCB eğrisine (1989 sonrası müdahalesiz oyun eğrisine) oranı, logaritmik.
- **Halk:** son 10 yılın ortalama memnuniyeti, referansa göre.
- **Güç:** SSCB/ABD güç oranı, logaritmik.
- **Nüfuz:** müttefik ve ortak sayısı (10 = tarihe yakın).
- **Devlet:** devlet kontrolü; ayrılan her cumhuriyet −12, sonradan katılan cumhuriyetler en çok +10.
- **Bedel:** baskı, müdahale, asker kaybı, kıtlık ve tasfiyelerin ağırlıklı toplamı, referansa göre (her iki katına −12).
- Katsayılar `CW.TUNE.legacy` içinde, KALİBRASYON olarak işaretli. Müdahalesiz oyunda (tohum 7/11/23) on yıl toplamları 45–61.

### Kayıt
- `s.legacy.decades`: her on yıl bir kez (t % 120 = 0) kapanır; karne, lider ve Prezidyum hizip görüşleriyle.
- Lider değişiminde `term.end` (dönem sonu sayıları) ve `term.score`. İlk liderin başlangıç sayıları yeni oyunda yazılıyor.
- Modül RNG'ye, `CW.uid`'ye ve oyun geçmişine dokunmuyor; bildirim kimliği kendine ait. Test: 125 ay açık/kapalı birebir aynı sonuç.
- Taşıma adımı 10: eski kayıtta geçmiş on yıllar istatistiklerden yaklaşık (kısmi: ekonomi, halk, devlet) doldurulur.

### Kitap (`ui/book.js`)
- Kapak ve hüküm, lider bölümleri (portre, dönem başlığı, özet, başlangıç/bitiş sayıları, önemli olaylar, karne), on yılların karnesi, tarihten ayrılış noktaları, sonsöz, kronoloji (en çok 400 satır).
- Ayrılış noktaları yalnızca kayıtta karşılığı olan olayları yazar: XX. Kongre kararı, Macaristan, Berlin, Küba füzeleri, Prag Baharı, Afganistan, uzay yarışı, nükleer denge, savaşlar, katılan/ayrılan cumhuriyetler vb.
- "Kitabı indir": dış bağlantısı olmayan tek HTML dosyası.
- Gönüllü son (`retire`): devam edilebilen yeni bir son türü.

### Bilinen sınırlar
- Prezidyum görüşleri şimdilik yalnızca bilgi; bir sonraki sürümlerde (kişisel hırslar) mekaniğe bağlanabilir.
- Eski kayıtlarda geçmiş on yılların güç, nüfuz ve bedel ölçütleri bilinmiyor; karne kısmi.
- Karne referansları kalibrasyon değeridir, tarihsel kesinlik iddiası yok.

## V0.8.5 — Portre Paketi V2.0 (12 Aralık 2026; oyun mekaniği ve kayıt şeması değişmedi)

Paket 194 portre içeriyor: SSCB 64, ABD 31, dünya 75, kurgusal 24. Portreler yapay zekâ ile üretilmiş temsili illüstrasyonlardır, arşiv fotoğrafı değildir. Paketin README'si de tarihsel yüz benzerliğinin doğrulanmadığını belirtiyor. Bu not başlangıç ekranında da yazıyor.

### Dosyalar
- `src/ui/portrait-assets.js`: paketin dosyası, birebir kopya. Gömülü küçültülmüş JPEG'ler içeriyor (~2,6 MB); harici bağlantı yok.
- `src/ui/portrait-pack.js` (yeni): eşleştirme ve görüntüleme kuralları. Paketin eşleştirme kurallarının yerine geçiyor.
  - Ad tablosu `index.json`'dan alındı.
  - Paketin kendi kodunda eksik olan durumlar ekleniyor: ad varyantları, kurgusal ABD başkanı, olay kişileri.
- `assets/portraits/`: kaynak PNG'ler, `index.json`, `README_TR.txt`, `CHANGELOG_TR.txt`. Kaynak olarak saklanıyor, derlemeye girmiyor.
- `ui/portrait.js`: özgün SVG çizimleri `P.charSvg` ve `P.leaderSvg` olarak yedekte tutuyor.
- Tek HTML ~1,2 MB'tan ~3,8 MB'a çıktı. Çevrimdışı çalışıyor: arayüz testi dosya dışındaki her isteği engelliyor ve hiç istek olmadığını doğruluyor.

### Eşleştirme
- **Tarihsel Sovyet karakterleri:** 44/44 karakter kimliğiyle eşleşiyor.
- **ABD başkanları ve adayları:** 13/13 (`s.us.pres`).
- **Yabancı liderler:** Liderin adı (`c.leader`) paketteki adla eşleşirse portre gösteriliyor. Aksanlar ve "Şah/Kral" gibi unvanlar yok sayılıyor; örneğin "Şah Muhammed Rıza Pehlevi" → pahlavi.
  - Oyunun üretebildiği 115 lider adından 34'ü eşleşiyor. 1953 başlangıcında 19 ülkenin liderinin portresi var.
  - Eşleşmeyenlerde (örneğin Franco, Gottwald, Ben-Gurion) ve "Askerî cunta" gibi yönetim etiketlerinde eski özgün SVG portre kullanılıyor. Pakette olmayan bir kişiye başka birinin portresi atanmıyor.
- **Pakette olup oyunda geçmeyenler:** Paketteki bazı kişiler (de Gaulle, Thatcher, Kissinger ve McNamara gibi ABD yöneticileri, Türk siyasetçilerin çoğu vb.) oyunun lider adlarında ya da olay metinlerinde geçmiyor. Bunlar şimdilik hiçbir ekranda görünmüyor. Sim onları üretmediği için yer uydurulmadı.
- **Kurgusal Sovyet kadrosu:** Hizbe göre dondurulmuş V2 havuzundan, karakter kimliğinin özetiyle portre seçiliyor (`FICT_POOL_V2`).
  - Aynı karakter her yüklemede aynı portreyi alıyor.
  - Havuz listeleri sonraki sürümlerde değiştirilmeyecek; yeni görseller ancak yeni bir havuz sürümüyle eklenecek.
- **Kurgusal ABD başkanları:** Sivil havuzdan kalıcı portre alıyor; kadın adlarında kadın portresi.
- **Kayıtta hiçbir şey saklanmıyor:** Portre her çizimde durumdan hesaplanıyor. Bu yüzden lider değişimlerinde (Sovyet lideri, ABD seçimi, yabancı ülkelerdeki halefler ve darbeler) portre kendiliğinden güncelleniyor.

### Kullanıldığı yerler
- Lider seçim kartları, Bakanlar Kurulu şeridi, Prezidyum, kurum başkanları, SSCB dosyası (V0.4.1'den beri bu çağrılar vardı; artık paket görselini gösteriyor).
- **Diplomasi:**
  - Ülke dosyasında lider portresi. ABD'de her zaman; diğer demokrasilerde lider bir kişiyse ve portresi varsa.
  - Diplomasi listesinde küçük lider portresi.
  - Savaş odası başlığında lider portresi.
- **ABD yönetimi:** İstihbarat → ABD başlığında başkan portresi; Güç dengesi → ABD başkanlık dönemleri listesinde her başkanın portresi.
- **Seçimler:** "ABD seçimleri" bildirimlerinde seçilen kişinin portresi.
- **Danışman bildirimleri:** Erken uyarı kartlarında ve bu uyarıların bildirimlerinde sorumlu bakanın portresi.
- **Tarihsel olaylar:** Karar dosyasında olayın ilgili kişileri.
  - Yalnızca metninde adı geçen kişiler sabit olarak gösteriliyor: Stalin, Malenkov, Kruşçev, Beriya, Musaddık, Tito, Batista, Novotný.
  - Çin ve ABD ile ilgili olaylarda o anki Çin lideri ve ABD başkanı dinamik olarak gösteriliyor.
- **Görünüm düzeltmesi:** ABD dosyasında ad artık doğrudan `s.us.presName`'den geliyor. Eski bir kayıtta ülke kaydındaki ad bir ay eski kalabiliyordu; bu, portreyle adın uyuşmamasına yol açıyordu. Yalnızca görünüm düzeltildi.

### Mevcut kayıtlar
- Kayıt şeması ve dosya içeriği değişmedi.
- Portresi pakette olmayan tarihsel karakterler ve yabancı liderler eski SVG görünümlerini koruyor.
- Pakette karşılığı olan karakterler ve kurgusal kadro paket portrelerine geçti; bu kullanıcının isteğiydi. Önceki sürümlerde raster portre hiç kullanılmadığı için korunacak eski bir havuz eşleşmesi yoktu.
- 2006 kaydı tarayıcıda yüklendi:
  - Prezidyum: gorbachev, yeltsin, ryzhkov ve 4 kurgusal üye (republic_01, security_02, science_02, party_03);
  - kurgusal ABD başkanı James Corrigan: economy_01;
  - JS hatası yok.

### Testler
- Arayüz duman testine 3 kontrol eklendi (her çözünürlükte):
  - Lider seçim kartlarında paket portreleri.
  - Eşleştirme (44/44, 13/13), kabine şeridi, ABD lider değişiminde portrenin değişmesi, kurgusal başkan, Çin dosyası, olay kişileri, bildirim portreleri, kayıt/yükleme sonrası aynı kurgusal portre.
  - Çevrimdışı çalışma: dosya dışında ağ isteği yok.
- Sonuçlar:
  - `ui-smoke` 54/54; tarayıcı yuvasına kayıt/yükleme testi de içinde.
  - Simülasyon kodu değişmediği için `run-tests` hızlı set 130/130 çalıştırıldı; tam set, tarih ve senaryo testleri bu sürümde yeniden çalıştırılmadı.

## V0.8.4 — Erken Uyarı ve Danışmanlık Sistemi (12 Aralık 2026)

Kurumlar her ay kapanışında geleceğe dönük uyarı, fırsat ve politika önerisi bildiriyor. Yeni modüller: `sim/warn.js` (`CW.Warn`), `ui/warnui.js`. Ekran: Dosyalar → Erken uyarı. Ayın öncelikleri artık bu sistemin etkin dosyalarını gösteriyor.

### Ne bildiriyor
- **Alanlar ve kurumlar:**
  - ekonomi, tarım, enerji ve maliye: Gosplan dairelerinin uyarıları;
  - dış politika: Dışişleri;
  - savunma: Savunma Bakanlığı;
  - bilim: Bilimler Akademisi;
  - iç siyaset ve cumhuriyetler: Parti Sekreterliği; aydın muhalefeti için güvenlik kurumu.
- **Dedektörler:** 9 alanda 26 tür bulgu var. Örnekler:
  - kıtlık, enflasyon, büyüme;
  - bütçe açığı, iç borç, döviz rezervi, dış borç yükü, atıl döviz (fırsat);
  - gıda açığı, koşullu "kötü hasat" uyarısı;
  - enerji dengesi, petrol sahalarında üretim düşüşü;
  - memnuniyet, kronik hoşnutsuzluk sayacı, Merkez Komitesi desteği, devlet aygıtı yükü, aydın muhalefeti;
  - cumhuriyet ayrılık eşiği, uydu halk havası, ortaklardan uzaklaşma, gerilim, ticaret fırsatı;
  - stratejik denge, konvansiyonel güç oranı, savaşın gidişi;
  - ABD ile bilim açığı.
- **Her dosyada:**
  - kurum ve sorumlu bakan (portre, uzmanlık, sadakat, hizip);
  - tespit, nedenleri ve dayanağı (Gosplan modeli, son ayların eğilimi, koşullu değerlendirme ya da yerleşik kural);
  - tahmini süre aralığı, risk düzeyi ve tahmin güveni;
  - öneriler (maliyet, süre, beklenen yarar, risk ve bakanların görüşleri);
  - ilgili ekrana bağlantı;
  - risk seyri grafiği ve uygulanan öneriler.

### Nasıl üretiliyor
- **Tahmin motorunun yeniden kullanımı:** Ekonomi göstergeleri için mevcut `Forecast.step`, durumun hafif bir kopyası üzerinde 18 ay yürütülüyor.
  - Hafif kopya, tarihçe ve haber gibi arşivleri kopyalamıyor. Testte tam kopyayla birebir aynı izi verdiği doğrulandı.
  - Kopyanın rastgele sayı tohumu oyunun gerçek gelecekteki sayılarından ayrı. Yani tahmin, gelecekteki hasadı "sızdırmıyor".
- **Model ne zaman çalışıyor:** Yalnızca ekonomi izleme bölgesindeyken, yılda bir ya da politika, yatırım payları, programlar veya yasalar değişince. Model ufuk içinde eşiğe ulaşılmayacağını söylerse eğilime geri dönülmüyor.
- **Eğilim tahmini:** Diğer göstergeler için son 12 ayın en küçük kareler eğimi kullanılıyor. Dalgalı seriler daha geniş süre aralığı ve daha düşük güven alıyor.
- **Tahmin güveni:** Süre uzadıkça azalıyor. Sorumlu bakanın uzmanlığı ve yabancı ülke verisinde istihbarat kalitesi de güveni etkiliyor. Bakanın uzmanlığı ayrıca uyarı ufkunu belirliyor (düşük uzmanlık, sorunu daha geç görür).
- **Belirsizliğin sınırları:**
  - Hasat oynaklığı önceden bilinemediği için tarımda koşullu uyarı veriliyor.
  - Rastlantısal olaylara (darbe, ABD doktrini) tarih verilmiyor.
  - Metinlerde hep "mevcut eğilimler sürerse" varsayımı yazıyor.
- **Bakan görüşleri:**
  - Ekonomi önerilerinde mevcut `Politics.stance` kullanılıyor.
  - Diğer önerilerde aynı formül bir tabloyla uygulanıyor: kurum çıkarı ve hizip eğilimi.
  - Sadakati düşük bakan hizbinin çizgisine daha çok bakıyor.
  - Uzmanlığı yüksek sorumlu bakan en etkili seçeneği destekliyor.
  - Kartta "Sorumlu bakanın önerisi" ve farklı düşünen bakanların önerisi ayrı yazıyor.
- **Sayılar:** Hep motorun gerçek değerleri. Bakanlar arasındaki fark yalnızca öneri seçiminde ve güvende.

### Öneriler yalnızca gerçek işlemler
- Uygulanabilir işlemler (beyaz liste): ekonomi seçenekleri, politika ayarları, cumhuriyet işlemleri (dil hakları, özerklik, güvenlik operasyonu, bölgesel yatırım, kalkınma aktarımı), diplomatik ziyaret ve yardım, karıştırma, bilim önceliği, nükleer öncelik, kurum başkanı ataması, proje durdurma, ateşkes ve savaşa katılımı azaltma.
- Diğerleri "Ekrana git" bağlantısıdır; örneğin anlaşma masasında dış kredi.
- Uygulanamayan öneri gerekçesiyle kapalı gösteriliyor. Başarısız işlem hiçbir şey harcamıyor (motorun kuralı).
- Ekonomi ve politika önerilerinde "Tahmini etki" düğmesi mevcut `Forecast.option/policy` karşılaştırmasını gösteriyor. Bu karşılaştırma yalnızca istenince çalışıyor.

### Tekrar etmeme ve yaşam döngüsü
- **Tek dosya:** Her sorun sabit bir anahtarla tek dosya ve her ay güncelleniyor.
- **Ne zaman bildirim gelir:**
  - ilk tespitte (Ciddi ve Kritik düzeyde);
  - düzey yükselince ("Ağırlaştı");
  - bildirilmiş ya da takip edilen bir dosya çözülünce.
- **"Dikkat" düzeyi:** Hiç bildirim gelmemiş "Dikkat" dosyaları sessizce açılıp kapanıyor.
- **Dalgalanma koruması:**
  - Açılış eşiği 0,30; kapanış için risk 0,20'nin altında üç ay kalmalı.
  - Düzeyin düşmesi ancak 6 ay sürerse kalıcı sayılıyor. Kısa dalgalanma yeniden "Ağırlaştı" bildirimi üretmiyor.
  - 12 ay içinde aynı düzeyde geri gelen sorun sessizce yeniden açılıyor.
- **Bildirim sınırı:** Ayda en fazla 4 uyarı bildirimi (Kritik olanlar sınıra takılmaz).
- **Oyuncu işlemleri:**
  - Takip et: her değişiklik bildirilir.
  - Ertele (3, 6 ya da 12 ay): Kritik düzeye çıkarsa yine bildirilir.
  - Arşivle: bir düzey ağırlaşırsa geri gelir.
  - Yeniden etkinleştir.
- **Çözülen dosyalar:** 24 ay saklanıyor (en fazla 30).
- **Öneri uygulanınca:** Dosya hemen yeniden değerlendiriliyor. Model eşiğe ulaşılmayacağını gösterirse kartta "Durum düzeliyor" yazıyor.
- **Otomatik ilerleme:** Yeni durma kuralı "Yeni kritik erken uyarı gelirse" (varsayılan açık).

### Kayıt uyumu ve performans
- `s.warn` kayıtta: dosyalar, 12 aylık ölçü geçmişi ve son tahmin izi; ~20–26 KB.
- Taşıma zinciri adım 9: eski kayıtta sistem boş başlıyor ve ilk değerlendirmeyi bildirim üretmeden yapıyor. Bozuk `s.warn` onarılıyor.
- Not kimlikleri oyunun sayaçlarını (`CW.uid`) kullanmıyor ve sistem oyunun rastgele sayılarına dokunmuyor.
- 36 aylık oyun sistem açıkken ve kapalıyken birebir aynı durumu veriyor (anahtar sırasından bağımsız karşılaştırma). Senaryo sonuçları da V0.8.3 ile aynı.
- Aylık süre:

| Durum | Sistem kapalı | Sistem açık |
|---|---|---|
| 1953 kampanyası | 10,3 ms | 13,4 ms |
| 2006 kaydı | 15,8 ms | 21,8 ms |

  Pahalı bir dedektör (ortak ülkelerden uzaklaşma) yalnızca en önemli üç ülkeyi ayrıntılandıracak biçimde düzeltildi.

### Ölçülen tahmin isabeti (döviz tükenmesi, 8 kampanya)
- 6 kampanyada eşik gerçekten aşıldı. Diğer 2'sinde kararlar ve olaylar gidişatı değiştirdi.
- 3'ü bildirilen aralığın içinde kaldı; ortalama süre hatası %57.
- Bildirilen ortalama güven %42 idi. Güven düzeyi abartılmıyor ama tahmin de kesin değil; test bunu raporluyor.

### Testler
- **Yeni birim testleri (10):**
  - üretim alanları;
  - isabet;
  - tekrar etmeme ve dalgalanma;
  - politika etkisi ve gerçek işlem;
  - takip, erteleme, arşiv ve çözüm;
  - bakan görüşleri;
  - kayıt uyumu;
  - simülasyonu değiştirmeme ve hafif kopya;
  - bütün önerilerin motorca yanıtlanması (48 öneri);
  - 9 alanın her birinde dedektör.
- **Arayüz duman testine eklenen kontrol:** kart, öneri, tahmini etki, erteleme, arşiv, bildirim bağlantısı.
- **Sonuçlar:**
  - `run-tests` 143/143;
  - `history` 21/21;
  - `scenarios` (sonuçlar V0.8.3 ile aynı);
  - `fuzz 3 420` hatasız;
  - `ui-smoke` 48/48;
  - 2006 kaydı 36 ay oynandı.
- **Pasif kampanyalarda görülmeyen türler:** Enerji ve bilim uyarıları iki uzun pasif kampanyada hiç çıkmadı. Testte bu dedektörler hazırlanmış koşullarla doğrulandı.

## V0.8.3 — Denge ve temizlik (12 Aralık 2026; yeni mekanik yok)

### Denge
- **Kıtlık ve memnuniyet:** Kıtlığın memnuniyet cezası 0,3'e kadar aynı (−40 × kıtlık); sonrasında yumuşuyor. Kıtlık 1,0'da ceza −40 yerine −27. Ölçüm (tohum 303, 96 ay): savunma payı %15'te memnuniyet 13'e düşüyordu, nedeni kıtlıktı. Senaryolar: yüksek savunma 17 → 26, stres testi 22 → 27, her ay yatırım artırma 22 → 29. Pasif oyun değişmedi (42).
- **Petrol çöküşü:** "İthalatı kıs" seçeneği teknoloji ve tüketim malı ithalatı politikasını kalıcı olarak kapatıyordu. Pasif oyunlarda 1990'dan sonra ithalat çöküyor, döviz yığılıyordu. Artık kısıntı 3 yıl sürüyor (makine ve tüketim malı ithalatı %60 az), sonra politika olduğu gibi kalıyor. Eski kayıtlarda bu olay yaşanmış ve teknoloji ithalatı kapalıysa yüklemede yeniden açılıyor ve bir bildirim gösteriliyor.
- **Rezervin emilmesi:** Döviz rezervi hedefin 2 katını aşınca bakanlık, ithalat politikası kapalı olsa bile fazlanın küçük bir kısmını her ay harcıyor. Politika açıkken rezerv çok yüksekse harcama hızlanıyor (en fazla 2,5 kat).
- **Enerji pazarı doygunluğu:** Dünya pazarı Sovyet enerji satışını sınırsız emmiyor. Satış pazar ölçeğine yaklaştıkça ek satışın getirisi azalıyor. Ölçek 1953'te ~2,5 milyar $/ay ve yılda %3 büyüyor. Pasif oyunda etkisi yok denecek kadar az; iyi yönetilen 2006 kaydında enerji gelirinin ~%17'si doygunluğa gidiyor.
- **"Döviz birikti" dosyası:** Seçenek tutarları rezervle ölçekleniyor (rezervin dörtte biri, en az eski 3–4 milyar $). Etkiler tutarın kareköküyle büyüyor (en fazla 4 kat).
- **Sonuç (2006 kaydı, 48 ay):**
  - Önce rezerv 172'den 285 milyar $'a çıkıyordu.
  - Şimdi 120 civarında dengeleniyor: 2007 120, 2008 109, 2009 112, 2010 120 milyar $.
- **Ölçülen ama değiştirilmeyen:**
  - Uydu ülkeleri Birliğe almak aşırı kârlı değil. 1961'de BGR, MNG ve CSK'nın katılımı 5 yılda karışık sonuç verdi: başta bütçe kötüleşti, rezerv düştü, devlet aygıtı yükü arttı.
  - Pasif oyunda savunma payının %9'da sabit kalması bilinen bir sapma olarak duruyor.

### Eski olay metinleri taraması
- V0.2–V0.5 modüllerindeki `CW.hist`/`CW.news` metinleri ve çok kısa etkili seçenekler tarandı (events, events2, world, actors, diplomacy, empire). Bu otomatik bir aramaydı, her olay tek tek oynanmadı.
- Düzeltilenler:
  - Fransa'nın NATO askerî kanadından çekilmesi (actors.js yolu) artık ABD üslerini de kaldırıyor. powers.js'teki de Gaulle olayı zaten kaldırıyordu.
  - Macaristan'ın tarafsızlığı kabul edildiğinde Sovyet üssü kalkıyor.
  - Petrol şoku metni gerçek etkiyle uyumlu hâle getirildi ("dört katına" yerine "üç katını aştı").

### Arayüz
- **Genel bakış sadeleşti:** üstte rehber, öncelikler ve temel göstergeler var. "Blok gücü ve dünya" ile "Ekonomi" açık geliyor. "Devlet aygıtı ve nüfuz alanı", "Tarihle karşılaştırma" ve "Eğilimler" kapalı, açılır bölümler. Açık/kapalı tercihi oturum boyunca hatırlanıyor.
- **Terim birliği:** "Kontrol" her yerde "Devlet kontrolü" (üst çubukta kısa etiket kaldı, ipucunda tam ad). "Çekicilik" zaten tekti.
- **Alt şerit:** 1600 px altındaki ekranlarda bakan adları kısalıyor (ilk harf + soyadı; tam ad ipucunda). Gündem tarih sütunu kesilmiyor.
- **Renk dışı ipuçları:** eğilim okları (▲▼), öncelik kartlarındaki önem etiketi ve risk haritası değeri zaten metinle de gösteriliyordu; bunun dışında ek değişiklik yapılmadı.

### Kod
- **Arayüz kancaları:** helper.js, manual.js ve preview.js çekirdek fonksiyonları sarmalamıyor. Bunun yerine app.js'teki `U.hook` noktalarına kaydoluyorlar: init, start, setState, top, render, side, open, decision, review, preAdvance, postAdvance, legend ve mapInfo süzgeci.
- **Doğrudan bütünleşme:** Genel bakış, Kayıt ekranı (durma kuralları, rehber, kılavuz düğmeleri) ve haber filtresi panels.js'e doğrudan yazıldı.
- **Denge dosyası:** `src/data/tuning.js` (`CW.TUNE`) eklendi. Şimdilik yalnızca V0.8.1–V0.8.3'te eklenen ya da ayarlanan katsayılar orada: kıtlık, döviz, enerji pazarı, referandum, alacaklı sınırı, teknoloji ve silah sınırlama aralıkları. Eski katsayılar hâlâ modüllerde.
- **Kayıt taşıma zinciri:** Yükleme satırındaki uzun onarım dizisi `CW.Save.MIGRATIONS`'a dönüştü. Zincirde 8 numaralı, sürümü ve gerekçesi yazılı adım var; son uygulanan adım `s.mig`'de tutuluyor. Rehber eksikliği artık doğrulamada onarılıyor.
- **Hız:** Aylık ilişki güncellemesi hafızayı her ülke çifti için 3 kez taramak yerine ayda bir kez dizinliyor. Sonuçlar birebir aynı (aynı karma). 2006 kaydında ay 68 ms'den 20–27 ms'ye indi.
- **Test çıktısı hatası:** `run-tests.cjs` sonuç listesini V0.7 testlerinden önce yazdırıyordu. V0.7 ve sonrası testlerin adları çıktıda görünmüyordu; toplam doğruydu. Düzeltildi.
- **AGENTS.md** test komutları ve yeni kurallar (kancalar, CW.TUNE, taşıma zinciri) güncellendi.

### Testler
- 6 yeni test: ithalat kısıntısının süresi, enerji doygunluğu ve rezerv emme, döviz dosyasının ölçeklenmesi, taşıma zinciri, hafıza dizininin aynı sonucu vermesi, kıtlık eğrisi ve CW.TUNE.
- Sonuçlar:
  - `run-tests` 133/133.
  - `history` 21/21 bantta (çıkış 0).
  - `scenarios` 7 senaryo, denetim 0 uygulanamayan karar, geçersiz sayı yok.
  - `fuzz 3 420` hatasız.
  - `ui-smoke` 46/46, JS hatası yok.
  - 2006 kaydı yüklenip 36 ay ilerletildi (geçersiz sayı yok, ~20 ms/ay).

## V0.8.2 — Anlaşma motoru, kayıt doğrulama, oyun kılavuzu (12 Aralık 2026)

Codex'in V0.8.1 incelemesindeki 6 bulgunun hepsi kodda yeniden üretildi ve düzeltildi. V0.8.1'deki kötüye kullanım testleri aynı anlaşmayı tekrar imzalamayı denemişti, ama tek bir anlaşmanın içine aynı maddeyi defalarca koymayı denememişti; bu yol artık kapalı.

### Anlaşma motoru (motor düzeyinde doğrulama)
- **Sınırlar ve sayısal alanlar:**
  - En fazla 12 madde; süre 0–600 ay; taraflar tekil ve yaşayan devletler olmalı; bir madde bir tarafı kendisiyle eşleştiremez.
  - Kredi: tutar 1–5000 milyon $, faiz %0–25, vade 12–360 ay (tam sayı). Negatif vade, negatif faiz, sonsuz ya da NaN tutar reddediliyor.
  - Yardım tutarı 1–5000 milyon $; ticaret düzeyi 1–3; teknoloji alanı geçerli olmalı.
- **Mükerrer madde yok:** Aynı taraflar arasında aynı türden madde (kredi, yardım, ticaret, takas, kültür, saldırmazlık, silah sınırlama; teknoloji alanı, taviz türü, toprak ve üs için aynı içerik) bir anlaşmada yalnızca bir kez yer alabiliyor.
- **Toplam kredi yükü:** Alacaklının kapasitesi ve SSCB'nin borç/ihracat oranı, anlaşmadaki toplam kredi üzerinden hesaplanıyor.
- **Üçüncü taraf kredisi:** İki yabancı ülke arasındaki kredi artık yalnızca borçlu ülkenin borcuna yazılıyor; SSCB'nin rezervine ve borcuna dokunmuyor.
- **Silah sınırlama:**
  - Madde yalnızca ABD ile yapılabiliyor; iki anlaşma arasında en az 48 ay olmalı; aşamalar 0–3.
  - Anlaşma maddesi ile Kremlin–Beyaz Saray hattı aynı aşama sayacını kullanıyor.
  - ABD savunma payı %4'ün altına inmiyor; genel olarak %3–25 aralığında tutuluyor.
- **Eski bir hata da kapandı:** anlaşma maddesi `armsControl` bayrağına aşama yerine tarih yazıyordu. Bu, konvansiyonel güç hesabını bozabiliyordu; eski kayıtlarda yüklemede düzeltiliyor.
- **Teknoloji alımı:** Aynı ülke aynı alanda 5 yılda bir teknoloji verebiliyor.
- **Üs maddesi:** Aynı üs iki kez eklenmiyor.

### Kayıt doğrulama
- **Yapı denetimi:** Yüklemede çekirdek yapılar (ekonomi ve sektörleri, ülkeler, ilişkiler, karakterler, cumhuriyetler, hizipler, yasalar, bilim, ABD, kültür, kuruluşlar, istihbarat, toprak) ve temel sayılar denetleniyor.
- **Onarılanlar:** Eksik geçici listeler (karar dosyaları, haberler, bildirimler, olay takvimi vb.) güvenle oluşturuluyor ve mesajda "onarılan: …" diye gösteriliyor.
- **Reddedilenler:** Çekirdek bozukluk açık bir mesajla reddediliyor.
- **Deneme ayı:** Kaydın bir kopyası bir ay ilerletiliyor. İlerletilemeyen kayıt kabul edilmiyor; örneğin bir ülkenin toprak listesi bozuksa.
- **Süre:** 2006 kaydında doğrulama ve deneme ayı ~140 ms.

### Test sistemi
- **Fuzz:** Uygulanamayan her karar test hatası sayılıyor (önce varsayılan, sonra ilk geçerli seçenek deneniyor).
- **7 yeni test:**
  - Codex'in 5 senaryosu.
  - Aynı anlaşmada mükerrer yardım, teknoloji, taviz, üs ve ticaret maddeleri.
  - Bozuk kayıtlar: 3 onarılabilir, 5 reddedilmesi gereken durum.
  - Refah odaklı yönetimin 3 farklı başlangıçta pasif yönetimden iyi olup olmadığı: memnuniyet 41–43 → 47–48, kıtlık 22–29 → 17–20, ekonomi aynı ya da biraz büyük.

### Oyun kılavuzu (yeni başlayanlar için)
- **10 bölüm:**
  1. Oyunun amacı
  2. Ekran düzeni
  3. Bir ay nasıl geçer
  4. İlk beş yıl için öneriler
  5. Ekonominin temelleri
  6. İç siyaset
  7. Diplomasi ve dünya
  8. Savaş, kriz ve nükleer denge
  9. Sık yapılan hatalar
  10. Yardımcılar ve kısayollar
- **Erişim:** başlangıç ekranı ("Oyunda yeni misiniz?"), sol menünün alt kısmı, İlk yıl rehberi, Kayıt ve ayarlar. Oyunun ilk iki yılında karar dosyalarında da bağlantı var; kritik dosya ekranı menüyü kapattığı için gerekli.
- **Davranış:** Kendi katmanında açılıyor (kritik dosyaların üstünde); Esc ile kapanıyor; kapanınca bekleyen kritik dosya yeniden gösteriliyor.

### Sonuçlar
- Birim testleri 127/127; hızlı set 116/116.
- Arayüz testleri 46/46.
- Tarih testi 21/21 (çıkış kodu 0).
- Fuzz: uygulanamayan karar 0, geçersiz sayı yok.
- Senaryolar: uygulanamayan karar 0.
- 2006 kaydı yüklendi ve 36 ay oynandı.

## V0.8.1 — Hata düzeltmeleri ve test sistemi (12 Aralık 2026)

GPT'nin V0.8 incelemesinde bulduğu sorunlar kodda tek tek doğrulandı ve düzeltildi. Yeni özellik yok.

### Hatalar
- **Halkoylaması:**
  - Önceden tahmini evet oranı kabul olasılığı gibi kullanılıyordu: %40 evet %50 ihtimalle katılım getiriyordu.
  - Şimdi sandıktan çıkan oy, tahmin ± kamuoyu hatası (σ 6 puan) olarak hesaplanıyor; oyların yarısından fazlası evet değilse geçmiyor.
  - Test sonucu: %40 evet oranıyla 400 denemede neredeyse hiç geçmiyor; %60 ile neredeyse hep geçiyor. Polonya'da %40 evetle 40 katılım denemesinin en fazla 4'ü geçiyor.
  - Cumhuriyetlerin ayrılık referandumu aynı kurala bağlandı. Karar dosyası KGB'nin evet tahminini ve ayrılık ihtimalini gösteriyor.
  - Ülke dosyasında kabul ihtimali ayrıca yazıyor.
- **Oyun sonu:**
  - Sovyet çöküşünden sonra serbest oyuna devam edilemiyor. Barışçıl üstünlük ve ABD'nin çöküşünden sonra devam edilebiliyor.
  - Serbest oyunda Sovyet çöküşü kontrolü artık sürüyor (önceden devam edince bütün son kontrolleri kapanıyordu).
- **Karakter durumları:**
  - Ölü, emekli, tutuklu ve görevden alınmış ayrı durumlar (`Politics.status`). Kuşak değişiminde emekliye ayrılanlar artık ölü sayılmıyor.
  - Görevden alma `dismissed`, tutuklama `arrested` olarak tarihiyle kaydediliyor.
- **Haber ve dünya durumu:**
  - Kıbrıs krizi artık anlattığını uyguluyor: kuzey Kıbrıs Türk denetimine geçiyor (harita), Yunanistan'ın ve Türkiye'nin ABD ile askerî yakınlığı düşüyor, Türkiye'de ABD ambargosu kaydediliyor. Olay yalnızca Kıbrıs bağımsızsa çıkıyor.
  - Fransa'nın NATO komutasından çekilmesi gerçekten ABD üslerini kaldırıp askerî yakınlığı düşürüyor; metinden olmayan iddialar çıkarıldı.
  - Varşova Paktı kurulmamışsa müdahale haberi "Sovyet birlikleri" diyor.
  - Taranan metinler: V0.6–V0.8 olaylarının tarih ve haber cümleleri. Daha eski olayların tamamı taranmadı.
- **Kıtlığın sonuçları:**
  - Çalışma isteği düşüyor: kıtlık 30'un üstündeyse verimlilik kaybı var; kronik kıtlık (40'ın üstünde geçen yıllar) bunu artırıyor. Toplam kayıp en fazla %6; daha güçlü ayar bir tohumda kıtlık sarmalı yarattığı için sınırlandı.
  - Karaborsa devir vergisinin bir kısmını yutuyor.
  - Karaborsa ve yolsuzluk kontrolü düşürüyor.
  - Etkiler "neden?" penceresinde görünüyor.
  - 1968 yüksek yatırım senaryosunda: büyüme %6,7 → %5,0, yaşam standardı 1,56 → 1,48.
- **Kötüye kullanım açıkları:**
  - Bir ülke SSCB'ye kendi ekonomisine göre sınırlı kredi veriyor. Toplam dış borç ihracatın 1,5 katını aşınca kredi zorlaşıyor. Önceden Hindistan bir ayda 12 milyar $ verebiliyordu.
  - Aynı ülkeye yardım paketi en sık 12 ayda bir verilebiliyor.
  - Çin–Sovyet sınır çatışması ABD'ye açılım döneminde de çıkabiliyor.
- **Savaş dosyası:** Uygulanamayan bir seçenek (ör. yetersiz güç) artık dosyayı tüketmiyor; dosya açık kalıyor.

### Test sistemi
- **Rastgele oyun testi (fuzz) ve senaryolar:** Geçersiz sayı taraması artık durumdaki bütün sayıları tek tek geziyor. Eski tarama durumu metne çevirip arıyordu; metne çevirme NaN ve Infinity'yi `null` yaptığı için hiçbir şey bulamazdı. Hata bulunursa test başarısız oluyor.
- **Otomatik oynatma yardımcısı:** Uygulanamayan kararları sessizce silmiyor. Önce geçerli ilk seçeneği deniyor, olmazsa kaydediyor; birim testleri, tarih testi ve senaryolar bu listenin boş olmasını şart koşuyor.
- **Tarih testi:**
  - Tek bir sapma bile başarısız çıkış veriyor (önceden 3 sapmaya izin vardı).
  - Her kampanya tek tek 1,5 bant içinde olmalı; ortalama artık tek başına yetmiyor.
- **Yeni testler (10):** referandum, oyun sonu, karakter durumları, Kıbrıs, kıtlık, ayrıca kötüye kullanım testleri:
  - aynı ay içinde tekrarlanan eylem,
  - sınırsız kredi,
  - mükerrer anlaşma,
  - kırmızı hat ve ABD operasyonlarının bekleme süresi,
  - bütün kampanyalarda uygulanamayan karar kalmaması.
- **Hızlı set:** `npm run test:quick` (QUICK=1) son ölçümde 1,5 saniyeden uzun süren 10 testi atlıyor ve ~13 saniyede bitiyor.

### Sonuçlar
- Birim testleri 120/120; hızlı set 110/110 (13 sn).
- Arayüz testleri 44/44.
- Tarih testi 21/21: ortalamalar ve her kampanya tek tek bantta.
- Fuzz: 3 tohum × 35 yıl, sayılar geçerli.
- Senaryolar: uygulanamayan karar 0, geçersiz sayı yok.
- Kullanıcının 2006 kaydı 36 ay oynandı.

## V0.8 — Oyuncu yardımcıları (12 Aralık 2026)

Simülasyon değişmedi; aynı tohum ve kararlar V0.7 ile aynı tarihi üretiyor (tarih testi 21/21, senaryolar ve fuzz aynı). Yeni katman `src/sim/advisor.js` (`CW.Advisor`, yalnızca okur ve özetler) ve `src/ui/helper.js`.

1. **Ayın öncelikleri** (Genel bakışın en üstünde):
   - En acil 3–5 sorun: kritik ve süresi dolan dosyalar, ekonomi sorunları, memnuniyet ve kronik hoşnutsuzluk, parti desteği, devlet aygıtı, cumhuriyet ayrılık riski, uydu halk havası, kriz ve gerilim, savaş, döviz, Batı'nın yük tahmini, bilgi akışı, sistem tavanı.
   - Her maddede önem derecesi, neden, olası adımlar ve "Git" düğmesi var.
   - Ayrılık riski oyundaki gerçek eşiklere göre hesaplanıyor: ulusal hareket 72'nin üstünde ve güven 28'in altındaysa "Kritik".
2. **Göstergelerde eğilim ve "neden?":**
   - Üst çubuktaki oklar artık son 3 ayın eğilimini gösteriyor.
   - Bir göstergeye tıklayınca döküm penceresi açılıyor: bütçe kalemleri, döviz akışları, büyümeyi düşüren etkenler, memnuniyet kalemleri, hizip onayları, kontrol etkenleri, gerilim etkenleri, çekicilik, devlet aygıtı. Pencerede "Ekrana git" düğmesi var.
3. **Tarihle karşılaştırma** (Genel bakış):
   - Ölçüler: SSCB/ABD ekonomi büyüklüğü, nüfus, 5 yıllık büyüme, tarım üretimi, ABD ekonomisi ve stratejik başlıklar.
   - Değerler tarih testindeki gerçek verilerle aynı; tarihten iyiyse yeşil, kötüyse kırmızı.
   - O yıl gerçekte ne olduğu da yazıyor (1953–1991). 1991'den sonra karşılaştırma 1989 değerleriyle yapılıyor.
4. **Karar seçeneklerinin beklenen sonucu:**
   - Her seçenek, durumun kopyası üzerinde denenerek anlık etkisi gösteriliyor: döviz, dış borç, bütçe, gerilim, çekicilik, memnuniyet, parti desteği, kontrol, ABD şahinliği, ülkelerin güveni, uydu halk havası.
   - Ayrıca hangi hiziplerin memnun ya da rahatsız olacağı ve bakanların görüşü görünüyor.
   - Sonuç şansa bağlıysa üç olası sonucun aralığı gösteriliyor.
   - Önizleme asıl durumu değiştirmiyor (testle doğrulandı).
5. **Risk haritası** ("Riskler" modu): darbe ve devrim, uydu ülke krizi, cumhuriyet ayrılığı, ABD müdahalesi. Lejanttan ölçü seçiliyor; ipucunda yüzde yazıyor.
6. **Bu ay ne değişti:**
   - Aylık değerlendirmede en çok değişen 5 değer ve nedenleri gösteriliyor. Örnekler: memnuniyette en çok oynayan kalemler, dövizde en büyük akış değişimi, hasat.
   - Kartta öncelikler de listeleniyor.
7. **Eğilim grafikleri:** büyüme, memnuniyet, SSCB/ABD ekonomi, döviz, parti desteği, gerilim, çekicilik ve yaşam standardının son 10 yılı (Genel bakış).
8. **Durma kuralları** (Kayıt ve ayarlar):
   - Otomatik ilerleme şu durumlarda durabiliyor: memnuniyet 30'un altına inerse, uydu ülkede kriz, yeni savaş ya da süper güç krizi, ABD seçiminden önce, döviz 500 milyon $'ın altına inerse, herhangi bir yeni dosya, her yılın başı.
   - İlk üçü varsayılan olarak açık. Tercih tarayıcıda saklanıyor.
9. **Haber filtresi:** Tümü / Önemli / Yalnızca kritik. Aynı ay imzalanan anlaşmalar tek satırda toplanıyor (dünya haberleri ve alt şerit).
10. **İlk yıl rehberi:**
    - Yeni oyunda Genel bakışta 7 adımlık liste var. Adımlar ekran açılınca ya da ilgili iş yapılınca kendiliğinden tamamlanıyor (Kore ateşkesi, ilk diplomatik adım vb.).
    - Kapatılabiliyor; "Kayıt ve ayarlar"dan yeniden açılabiliyor.
    - Eski kayıtlarda kapalı başlıyor.
11. **Kavramlar sözlüğü:**
    - Dosyalar → Kavramlar sekmesinde 30 kavram var.
    - Ekranlardaki başlık ve gösterge adları sözlükteki bir kavramı içeriyorsa noktalı altı çiziliyor; üzerine gelince açıklama çıkıyor.

### Testler
- Birim testleri: 110/110 (7 yeni V0.8 testi).
- Arayüz testleri: 44/44 (iki çözünürlükte, 4 yeni V0.8 kontrolü).
- Senaryolar ve fuzz: V0.7 ile aynı sonuç.
- Tarih çizgisi: 21/21.
- Kullanıcının 2006 kaydı: yüklenip 24 ay oynandı; öncelik hesabı 18 ms.
- Tarayıcıda otomatik ilerleme "her yılın başında" kuralıyla Ocak 1954'te durdu.

## V0.7 — Tarih çizgisi, gerçek aktörler, ABD iç siyaseti, nükleer denge, ekonomik katmanlar (12 Aralık 2026)

Planlanan V0.7 ve V0.8 birlikte yapıldı ve V0.7 (0.7.0) olarak teslim edildi.

### Tarih çizgisi testi (`tests/history.cjs`)
- 1953'ten pasif oyun, 3 tohum (5, 7, 11), 1989'a kadar. Gerçek verilerle karşılaştırılan ölçüler: SSCB/ABD kişi başı oranı, nüfus, ABD GSYH endeksi, tahıl endeksi (1960/1970/1980/1989), on yıllık büyüme bantları, enerji üretiminin şekli (1970–85 hızlı, 1985 sonrası yavaş).
- Sonuç: **21 ölçünün 21'i bantta.**
  - Oran 0,41 / 0,38 / 0,39 / 0,36 (gerçek 0,36 / 0,38 / 0,37 / 0,35).
  - Nüfus 217 / 253 / 282 / 300 milyon (gerçek 212 / 242 / 265 / 287).
  - Büyüme 4,6 / 3,5 / 2,7 / 1,8% (gerçek 5,7 / 5,0 / 3,0 / 2,0).
- Ayarlar:
  - Tarım iş gücü tabanı ve verim eğilimi (gübre, makineleşme).
  - Doğurganlık ve demografik geçiş.
  - Verimlilik artışının zamanla yavaşlaması.
  - ABD'nin 1950'ler durgunlukları, 1960'lar genişlemesi ve 1980'ler toparlanması.
- Bilinen sapma: pasif oyunda savunma payı %9'da sabit kalıyor; CIA tahmini 1970–80'lerde %12–17. Değiştirilmedi, çünkü dengeyi bozuyor.

### Gerçek aktörler (`src/sim/powers.js`, `CW.Powers`)
- **Uydu ülkeler:** Polonya, Macaristan, Çekoslovakya, Doğu Almanya, Romanya, Bulgaristan ve Arnavutluk.
  - Her birinin yönetim çizgisi (sert, reformcu ya da ulusal komünist), halk havası ve Batı'ya döviz borcu var.
  - Halk havasını etkileyenler: ulusal kimlik, Moskova'ya güven, yardım ve ucuz enerji, Batı yayınları, 1975 sonrası tüketim farkı, Batı kredileri (önce rahatlatır, 1981 sonrası boğar), Moskova'nın zayıflığı, glasnost.
  - Hava 36'nın altına inerse sistemik kriz çıkıyor: reform hareketi, grev dalgası ya da ulusal çizgi. Seçenekler: tavizler, reformlara izin, yerel sıkıyönetim, Varşova Paktı müdahalesi.
  - Senaryolu krizlerle (Polonya Ekimi, Macaristan, Prag Baharı) aynı ülkede 5 yıl içinde çakışmıyor.
  - Pasif oyunda ilk sistemik krizler 1980'lerin başında, Polonya ve Doğu Almanya'da çıkıyor.
- **Büyük aktörlerin gündemi.** Teklifler yalnızca koşulları oluşunca geliyor:
  - İngiltere: ticaret ziyareti.
  - Japonya: Kuril ve barış antlaşması; sonra Sibirya ortaklığı.
  - Fransa: mevcut NATO'dan çekilme olayının ardından özel ilişki teklifi.
  - Romanya: bağımsız çizgi.
  - Küba: devrim ihracı; şeker ve petrol desteği (bütçede dış yardıma yazılıyor).
  - Meksika: ambargoya katılmama.
  - Batı Almanya: Doğu politikası. Moskova Antlaşması, gaz–boru hattı kredisi; ardından Bonn–Varşova Antlaşması geliyor.
  - İtalya: Avrupa komünizmi.
  - Kanada: tahıl anlaşması (3 yıl %15 ucuz ithalat).
- **Ülkeler arası anlaşmalar ve ittifak anlaşmazlıkları:** Élysée, Kıbrıs (NATO'nun güney kanadı), Japonya–Çin, Camp David, Arnavutluk'un Çin safına geçmesi.
  - NATO ve Varşova Paktı/COMECON uyumu artık kalıcı kaymalarla (`o.cohOff`) değişiyor.
- **Arayüz:**
  - Genel bakışta açılır "Büyük aktörler ve gündemleri" tablosu.
  - Ülke dosyasında gündem satırı.
  - Uydu ülkelerde "Uydu ülke durumu": çizgi, halk havası, borç ve havanın nedenleri.

### ABD iç siyaseti ve bilgi akışı (`src/sim/uspolitics.js`, `CW.USPol`)
- **ABD iç siyaseti:**
  - Ara seçimlerle Temsilciler Meclisi ve Senato.
  - Kongre'nin şahinliği: savunma bütçesini ve silah sınırlama anlaşmalarının onayını etkiliyor.
  - Sivil haklar ve barış hareketleri.
  - Müdahale isteksizliği (Vietnam sendromu): ABD'nin doğrudan müdahale eğilimini düşürüyor.
  - Skandallar: başkanın onayı çok düşerse istifa.
- **Sovyet müdahalesi (ABD dosyası):** barış hareketine destek, dezenformasyon, seçim sinyali, sivil haklar propagandası.
  - Her eylemin döviz maliyeti, bekleme süresi ve istihbarat kalitesine bağlı deşifre riski var.
  - Deşifre olursa Washington ve Kongre şahinleşiyor. Seçim sinyali deşifre olursa şahin adaya yarıyor.
- **Bilgi akışı** (Kültür ve Propaganda paneli):
  - Batı radyolarının yoğunluğu ABD doktrinine, Helsinki'ye ve döneme bağlı.
  - Karıştırma akışı yarıdan fazla düşürüyor. Bütçeye "Batı radyolarını karıştırma" kalemi yazıyor (~0,25 mlr ₽/yıl); Helsinki'den sonra çekiciliği aşındırıyor.
  - Akış aydın muhalefetini, Baltık ve batı cumhuriyetlerinde ulusal hareketi ve uydu ülkelerin halk havasını besliyor.

### Nükleer denge (`src/sim/nuclear.js`, `CW.Nuke`)
- **Stratejik başlıklar:** ABD tarihsel eğriyi izliyor. SSCB'ninki savunma harcamasına, nükleer önceliğe ve uzay teknolojisine bağlı.
  - Pasif oyunda 1973'te SSCB ~3.500, ABD ~5.400; denge 1973'te kuruluyor.
- **Nükleer öncelik:** asgari, dengeli ya da öncelikli. Öncelik başlık üretimini artırıyor, konvansiyonel gücü %8 düşürüyor.
- **Oranın etkileri:** krizde ABD'nin kararlılığını ve tırmandırmanın başarı ihtimalini değiştiriyor. Dengede ABD doğrudan müdahaleye daha isteksiz.
- **Silah sınırlama aşamaları** SALT I / SALT II / INF adlarını alıyor.
  - Senato onayı Kongre'nin şahinliğine bağlı.
  - Gizli ihlal seçeneği var: yılda ~%25 deşifre riski; deşifre olursa aşama geriliyor.
- **Arayüz:** Savunma panelinde "Nükleer denge" bloğu.

### Ekonomik katmanlar (`src/sim/realism.js`, `CW.Real`)
- **Rapor disiplini** (sıkı / göz yum / teşvik et; Ekonomi → Göstergeler):
  - Oyuncunun ekranlarında her zaman gerçek rakam görünüyor; ayrı "resmî" rakam yok.
  - Şişirme yalnızca dış dünyanın gördüğü büyüklüğü artırıyor: çekicilik artıyor, ABD daha çok silahlanıyor.
  - Bedeli: verimlilik kaybı.
  - Sıkı denetim verimliliği artırıyor ama Parti aygıtını rahatsız ediyor.
- **Petrol eğrisi:**
  - Batı Sibirya programı enerji sektörünü ~%35'e kadar büyütüyor; ardından tükenme geliyor.
  - Enerji teknolojisi ve Batı teknolojisi ithalatı tükenmeyi yavaşlatıyor.
  - Bonn gaz anlaşması ve Japon Sibirya ortaklığı küçük katkı veriyor.
- **Dış maliyetin gizliliği:**
  - Oyuncu müttefik ve yardım yükünü bütçede görüyor; Batı yalnızca tahmin ediyor.
  - İstihbarat panelindeki "Batı'nın tahmini" satırı bunu gösteriyor.
  - Batı yükü ağır görürse Washington "yorma" doktrinine daha yatkın oluyor.
- **Demografi:**
  - Müslüman cumhuriyetlerin payı 1953'te %11,5; 1989'da ~%20.
  - Orta Asya'da ulusal bilinç ve hafif verimlilik kaybı getiriyor.
  - Cumhuriyetler panelinde gösteriliyor.

### Eski kayıtlar
- Yeni sistemler eksik alanları kendisi kuruyor.
- Nükleer sayılar yükleme yılının tarihsel değeriyle başlıyor.
- Eski kayıtta petrol tükenmesi yükleme anından başlıyor; ani düşüş olmuyor.

### Testler
- Birim testleri: 103/103 (8 yeni V0.7 testi).
- Arayüz testleri: 40/40 (V0.7 blokları dahil, iki çözünürlükte).
- Senaryolar ve fuzz: sorunsuz.
- Tarih çizgisi: 21/21.
- Pasif kampanyalar (tohum 5, 7, 11): 2006'ya kadar oynanıyor.
- Aktif stratejiler (1988):
  - "best": SSCB/ABD toplam GSYH 1,10.
  - "econ": 0,95.
  - "cyber": 0,56.
  - İyi yöneten oyuncu hâlâ ABD'yi geçebiliyor.
- Kullanıcının 2006 kaydı yüklenip 36 ay oynandı.
  - Ay başına ~58 ms; V0.6 ile aynı makinede aynı.

## V0.6 — Rakipler, geç dönem, kriz oyunu (12 Aralık 2026)

Kullanıcının seçtiği üç başlık: 2 (rakiplerin kendi stratejisi), 4 (1970 sonrası ve 1991 sonrası), 5 (kriz oyunu ve diplomasi önizlemesi).

### Rakipler (`src/sim/rivals.js`, `CW.Rivals`)
- **ABD doktrini:** kitlesel misilleme → esnek karşılık → yumuşama ve üçgen diplomasi → Reagan doktrini → tek kutupluluk.
  - Doktrin tarihsel eğilim ve duruma göre seçiliyor: ABD'nin şahinliği, savaş yorgunluğu, gerilim, Sovyet askerî gücü, Sovyet müdahaleleri, Sovyet zayıflığı. Tarih zorlanmıyor.
  - Doktrin üç şeyi değiştiriyor: gizli operasyon sıklığı, kalkınma yardımı ve vekâlet savaşlarına müdahale eğilimi. ABD savunma harcaması da doktrine göre ±1,2 puan oynuyor.
- **ABD girişimleri:**
  - **Reagan doktrini:** Avrupa dışındaki Sovyet müttefiklerinde isyancılara silah. Direniş kazanırsa hükümet devriliyor, toprak bölünmüyor.
  - **Stratejik Savunma Girişimi:** yanıt verilmezse ABD'nin etkin askerî gücü %15 artmış sayılıyor. Yanıt seçenekleri: eşdeğer program, asimetrik yanıt, pazarlık kozu, görmezden gelme.
  - **Petrol fiyatı savaşı:** fiyat yarıya iniyor. Seçenekler: ithalatı kısmak, borçlanmak, OPEC pazarlığı.
  - **Çin'e açılım:** ancak Çin–Sovyet ayrılığından sonra.
  - **Helsinki süreci:** sınırların tanınması karşılığında insan hakları taahhüdü.
  - **Tek kutupluluk:** NATO'nun genişlemesi ve uydulara Batı destekli muhalefet.
- **Çin stratejisi:** müttefik, ideolojik sürtünme, açık ayrılık, düşmanca rekabet, ABD'ye açılım, pragmatik denge, yeniden ortaklık.
  - Mao hayattayken destalinizasyon, basın serbestliği, ABD ile yumuşama ve piyasa reformları ilişkiyi bozuyor; yeterince bozulursa açık polemik ve ayrılık geliyor.
  - Olaylar: nükleer yardım talebi (1956–59), Ussuri tipi sınır çatışması, Mao sonrası normalleşme. Ayrılıktan sonra Pekin, Üçüncü Dünya'daki sol hareketleri kendine çekiyor.

### Geç dönem (`src/sim/lategame.js`, `CW.Late`)
- **Bilgi devrimi:** ABD 1975–2005 arasında bilgisayarda hızlanıyor. Geride kalınırsa, dijital birikim düşük olduğu ölçüde sistem tavanı düşüyor (Ekonomi → Göstergeler'de görünür).
- **Yaşlanan liderlik:** Prezidyum yaş ortalaması 64'ü geçince devlet aygıtına yük biniyor. Ortalama 67'yi geçince kuşak değişimi kararı geliyor.
- **Durgunluk tartışması:** beş yıllık ortalama büyüme %2,5'in altına inince dört yol sunuluyor: işletme reformu, hızlandırma, açıklık ya da mevcut düzen.
- **Diğer olaylar:** alkolizm ve halk sağlığı, yumuşama döneminde Batı kredileri (cevapsız kalırsa reddedilir), ikinci petrol şoku.
- **1991 sonrası:** internet (tam açılım, ulusal ağ ya da yasak), küresel ticaret sistemi, ABD'ye büyük terör saldırısı, 2000'lerin petrol patlaması, Çin ekonomisinin Sovyetleri geçmesi.

### Kriz oyunu ve diplomasi (`military.js`, `events.js`, `diplomacy.js`, `politics.js`, `warplan.js`)
- **Krizde ABD'nin gerçek kararlılığı gizli.** Oyuncu KGB'nin tahminini görüyor; hata payı istihbarat kalitesine bağlı (±7–25). Seçenekler:
  - gizli kanal: hata payı ±5'e iniyor, anlaşma şansı +15;
  - 4 anlaşma paketi: karşılıklı geri çekilme, müttefik güvencesi, ticaret tavizi, yüz kurtarma;
  - krizi BM'ye taşımak;
  - ABD'nin kendi teklifini kabul etmek;
  - tutum koruma, tırmandırma, geri adım.
- **Olasılıklar seçenek metninde KGB tahminine göre gösteriliyor**, sonuç ise gerçek kararlılıkla belirleniyor. Bakanların görüşü de görünüyor.
- **Kaza riski:** alarm düzeyi 4'te her ay %4 kaza (bir basamak tırmanma), 5'te %2 kazara nükleer savaş. Kriz uzadıkça ABD'nin kararlılığı aşınıyor.
- **Diplomatik eylem önizlemesi:** her eylemde beklenen sonuç gerçek koddaki değerlerle gösteriliyor (güven, döviz, komşu tepkisi, ifşa riski, darbe şansı), bakanların görüşüyle birlikte.
- **Savaş odasında bakanların görüşü:** Dışişleri (ABD'nin katılımı, garantiler), Gosplan (bütçe), KGB (direnç ve direniş beklentisi).

### Arayüz
- Genel bakışta "Rakiplerin stratejisi" bölümü: ABD doktrini, Çin'in çizgisi, SDI, petrol savaşı, ABD destekli direnişler.
- ABD dosyasında büyük strateji kartı.
- Ülke dosyasında eylemlerin altında "Beklenen" satırı ve bakan görüşleri.
- Kriz dosyasında KGB tahmini, bakan tavsiyeleri ve olasılıklar.

### Kampanya kontrolü (pasif oyun, tohum 5, 7 ve 11; 1953–2006)
- **ABD doktrinleri:** 1953 kitlesel misilleme, 1962 esnek karşılık, 1971 yumuşama, 1981–83 Reagan, 1991–93 tek kutupluluk (tohum 11'de Sovyetler zayıflamadığı için Reagan sürdü).
- **Her oyunda:** petrol savaşı, SDI, Helsinki, Batı kredisi, alkol krizi, küresel ticaret, terör saldırısı; 1–2 ABD destekli direniş.
- **Destalinizasyon yapılan oyunlarda:** Çin–Sovyet ayrılığı 1964 ve 1970, sınır çatışması 1968, ABD–Çin açılımı 1972 ve 1975, normalleşme 1982 ve 1990. Pasif oyuncu destalinizasyon yapmadığı için ittifak sürüyor.
- **Aktif stratejiler:** çok iyi yönetimde 1988'de kişi başı 102, toplam 1,22; reformcuda 0,75 ve 7 komşu katılım; sert çizgide 0,37.
- **Bulunan ve düzeltilen:**
  - Çin'in çizgisi eşik çevresinde gidip geliyordu (eşiğe ara bölge eklendi).
  - ABD Moğolistan'da isyan başlatıyordu (Moğolistan ve Kuzey Kore hedef dışı).
  - Batı kredisinin varsayılan seçeneği pasif oyunda gıda ithalatını sıkıştırıp nüfusu düşürüyordu (varsayılan: ret).
  - Oyunun ilk ayında konan bayraklar "yok" sayılıyordu (SDI ve petrol savaşı denetimleri düzeltildi).

### Gerçek test sonuçları (V0.6)
- `node tests/run-tests.cjs` → **95 geçti, 0 kaldı** (6 yeni V0.6 testi; nüfus testinin aralığı rastgele tohum farklarına göre genişletildi).
- `python3 tests/ui-smoke.py` → 38/38. Kriz dosyası, eylem önizlemesi ve rakipler bölümü tarayıcıda ayrıca kontrol edildi, JS hatası yok.
- 7 senaryo ve `fuzz.cjs 3 420` hatasız. 2006 kaydı 36 ay ilerletildi (ayda 40 ms).

### TEST EDİLMEDİ
- İnsan oyuncunun krizleri adım adım oynaması (olasılıklar birim testiyle doğrulandı, uzun kampanyada kriz çıkmadı).
- Tek kutupluluk doktrininin Sovyetler zayıfken uzun vadeli etkisi.

## V0.5.3 — ABD ile yarış, bilgisayarlaşma ve kronik hoşnutsuzluk (12 Aralık 2026)

Kullanıcının kararları:
- Oyun 1953'ün gerçek verileriyle başlıyor ve pasif gidişat tarihe uymalı.
- Çok çok iyi yöneten oyuncu ABD'ye yaklaşabilmeli, hatta onu geçebilmeli.
- Bilgisayar ve otomasyon yatırımı belli bir süre sonra ekonomiyi etkilemeli.
- Halkın memnuniyeti 1–15'teyken Sovyet devleti on yıllarca ayakta kalmamalı.

### Kalibrasyon kontrolü (gerçek veri)
- **1953 başlangıcı:** Sovyet ekonomisi ABD'nin %36'sı, kişi başı gelir %30'u. Maddison'a göre (yaklaşık) %34 ve %30. CIA o dönemde daha yüksek tahmin ediyordu: 1960'ta %49, 1975'te %58.
- **Pasif oyun:** 1989'da kişi başı %31, toplam %33; gerçek değerler yaklaşık %31 ve %35. 2006'da %33.
- **Tarihteki en iyi örnek** Japonya: kişi başı gelir ABD'nin yaklaşık %20'sinden 1990'da %80'ine çıktı; yüksek büyüme döneminde yılda %8,4 büyüdü.

### Sistem tavanı (`Economy.ceiling`, `ceilParts`)
| Kalem | Katkı (ABD = 100) |
|---|---|
| Merkezî plan temeli | 45 (Doğu Almanya ve Çekoslovakya'nın gerçekteki düzeyi) |
| Planlama reformu | 0 / 7 / 14 / 18 |
| Mülkiyet reformu | 0 / 4 / 8 / 12 |
| Fiyat reformu | 0 / 3 / 5 |
| Dış ticaret | 0 / 2 / 5 |
| Bilgisayar ve otomasyon birikimi | 30'a kadar |
| **Tavan** | **45 → 115** |

Kişi başı gelir tavanı aşınca verimlilik geriliyor (ayda en fazla %0,5). Verimlilik ayrıca 0,55 ya da tavanın %75'i, hangisi büyükse, üzerinde azalıyor.

### Bilgisayar ve otomasyon birikimi (`econ.digital`)
- Hedef, bilgisayar seviyesine bağlı: tek başına %45, Endüstriyel otomasyonla +%25, OGAS ile +%30.
- Birikim yavaş yerleşiyor: 1 yılda yaklaşık %13, 5 yılda yaklaşık %50.
- Hem tavanı yükseltiyor (+30'a kadar) hem verimlilik büyümesine yılda en fazla +%0,5 ekliyor.
- Eski kayıtlarda birikim, yükleme sırasında mevcut seviyeye eşitleniyor.

### Kronik hoşnutsuzluk
- **Sayaç:** memnuniyet 20'nin altındaysa her ay artar, 25'in üstündeyse azalır; arada sabit kalır.
- **24 ay dolunca** Prezidyum lideri sorgular (kritik dosya).
  - Varsayılan seçenek görevi bırakmak. Yeni yönetim tüketim yönlü bir "yeni rota" ilan eder: savunma −2,5 puan, sosyal harcama +1,5 puan, tüketim malı ithalatı ve gıda desteği. Bu rota 3 yıl boyunca bağlayıcıdır.
  - Liderlik gücü 75 ve üstündeyse muhalefeti tasfiye edip görevde kalmak mümkün; bedeli ağır.
  - Lider değişse de sayaç yalnızca %25 azalır.
  - Prezidyum en sık 3 yılda bir harekete geçer.
- **Sayaç 60 ayı geçerse** devletin dayanağı birikerek aşınır (`flags.erosion`) ve denetim düşer. Terör düzeyindeki güvenlik yasası aşınmayı %60 yavaşlatır, durdurmaz.
- **Aşınma 30'u geçer ve denetim 30'un altına inerse** devlet çöker.

### Oyun testleri (tohum 21)
| Strateji | 1988 kişi başı (ABD = 100) | Tavan | Toplam ekonomi (ABD = 100) | Memnuniyet |
|---|---|---|---|---|
| Pasif oyun | 31 | 53 | 33 | ~50 |
| Glushkov yolu (plan ekonomisi + bilgisayarlaşma) | 62 | 69 | 70 | 14–23 (fiyat reformu olmadan kıtlık sürüyor) |
| Önce ekonomi (orta düzey reform) | 93 | 86 | 111 | 54 |
| Çok iyi yönetim (derin reform + bilgisayar) | 103 | 100 | 122 | 55 |
| Uzun kampanya, 2003 | 110 | 95 | 118 (2006) | 65 |

- **Sert çizgi** (aynı politikada ısrar eden test oyuncusu): Prezidyum lideri her 2–3 yılda değiştirdi; yeni rota memnuniyeti 15–26'ya çıkardı. Memnuniyet artık 1–15'te kalıcı olamıyor.
- **Kullanıcının 2006 kaydı:** planlı ekonomi, reform yok, kişi başı gelir ABD'nin %109'u, tavan %75. Beş yılda ekonomi yerinde saydı ve kişi başı gelir %102'ye indi. Yükselmeye devam etmek için reform gerekiyor.

### Gerçek test sonuçları (V0.5.3)
- `node tests/run-tests.cjs` → **89 geçti, 0 kaldı** (3 yeni test).
- `python3 tests/ui-smoke.py` → 38/38. Ekonomi → Göstergeler'deki yeni "ABD ile yarış" bölümü tarayıcıda da kontrol edildi.
- Senaryolar ve uzun oyun testi hatasız; pasif oyun (tohum 5) 2006'ya ulaşıyor; 2006 kaydı yükleniyor.

## V0.5.2 — Karışık strateji testleri ve düzeltmeler (12 Aralık 2026)

Kullanıcı isteğiyle 5 karışık strateji test oyuncusuyla oynatıldı (`/home/claude/save/mixed.cjs`, tohum 21). Test oyuncusu yasa, bütçe, program, bilim, kültür, kırmızı hat, diplomasi, statü teklifi, savaş ve Birlik yönetimini gerçek oyun eylemleriyle kullandı.

1. **Reformcu ve barışçı** (Malenkov): basın, haklar, tarım ve fiyat reformu; yumuşama; gönüllü genişleme. 1990'a kadar.
2. **Sert çizgi** (Hruşçov): %11 savunma, komşulara tehdit, Afganistan'da rejim değişikliği, İran'ın ilhakı; taleplere ret ve baskı. 1990'a kadar.
3. **Önce ekonomi**: 6 devlet programı, teknoloji ve tüketim malı ithalatı, piyasa yönlü reformlar; en fazla stratejik ortaklık. 1990'a kadar.
4. **Devrim ihracı**: darbe desteği, sömürge bağımsızlığı, silah satışı, İran'da rejim değişikliği, uyduların Birliğe katılması. 1990'a kadar.
5. **Uzun karma kampanya**: 1953–64 toparlanma, 1965–79 genişleme, 1980 sonrası basın 3, haklar 2 ve federalizm reformları. 2006'ya kadar.

### Bulunan sorunlar
- **Uzak ülkeler Birliğe katılıyordu.** Senegal, Fas, Tunus, Madagaskar, Gana, Jamaika, Bolivya, Sierra Leone, Burundi, Myanmar, Çad, Nijer, Gine ve Kenya halkoylamasıyla Sovyet cumhuriyeti oldu.
- **Moğolistan Mart 1953'te katıldı.** Stalin'in öldüğü ay, oyunun ilk turu.
- **ABD ekonomisi çöküyordu.** Uzun kampanyada ABD 53 yılda yalnızca 1,31 kat büyüdü; Sovyet bloğunun büyümesi ABD büyümesini yılda 2,5 puan düşürüyordu.
- **Sovyet ekonomisi ABD'nin 2,4 katına çıkıyordu.** Kök neden nüfus: tıp bilimi her seviyede nüfus artışına +%0,2 ekliyordu ve üst sınırı yoktu. Aktif oyunda nüfus yılda %3'e yakın büyüdü (1988'de 368 milyon; gerçek değer 287).
- **Bilimde her alanda kalıcı ve tek yönlü Sovyet üstünlüğü vardı** (1988'de ortalama +1,5 seviye). ABD geride kaldığı alanlarda tepki vermiyordu.
- **Derin hoşnutsuzluğun sonucu yoktu.** Sert çizgide memnuniyet 30 yıl boyunca 2–16'da kaldı, kıtlık %100 oldu; parti desteği yine 60'ta kaldı ve hiçbir şey olmadı.
- **Kritik direniş dosyasının güvenli varsayılanı yoktu.** Dosya cevapsız kalınca son seçenek, yani çekilme uygulanıyordu. Pasif oyunda 8 cumhuriyet bu yolla ayrıldı ve Birlik 1993'te çöktü. Baltıklarda direniş 1969'da başlıyordu; eşik fazla düşüktü.
- **Ziyaret sınırsızdı.** Her ülkeye her ay ziyaret yapılabiliyordu; bu, Polonya'yı 1956'da Birliğe sokacak kadar güven biriktiriyordu.

### Düzeltmeler
- **Komşuluk şartı:** Birliğe yalnızca Sovyet topraklarına komşu ülkeler katılabilir. Uzak ülkeler en fazla uydu olabilir ve ilhak hedefi seçilemez. Komşuluk zincirle genişler; örneğin Çekoslovakya katıldıktan sonra Doğu Almanya da komşu sayılır.
- **1956 öncesinde Birliğin genişlemesi kapalı** (Stalin sonrası liderlik mücadelesi).
- **ABD büyümesine blok etkisi** en fazla ±1,2 puan.
- **ABD bilim yarışına yanıt veriyor:** geride kaldığı alanda daha hızlı ilerliyor.
- **Nüfus:** tıbbın etkisi sınırlı; doğurganlık 1955'ten sonra azalıyor. Pasif oyunda 1989 nüfusu 302–315 milyon (gerçek 287).
- **Teknoloji sınırı freni:** kişi başı gelir ABD'yi aşarsa verimlilik geriliyor.
- **Genel grev ve ayaklanma:** memnuniyet 18 ay boyunca 15'in altında kalırsa kritik dosya açılıyor. Seçenekler:
  - acil tüketim paketi,
  - sıkıyönetim (üçüncü dalgadan sonra ordunun ateş açmayı reddetme ve Prezidyum isyanı riski),
  - hükümeti feda etmek.
  Ayrıca memnuniyet 30'un altına inince bütün hizipler (sert çizgi dahil) huzursuzlanıyor.
- **Güvenli varsayılanlar:** direnişte af, genel grevde tüketim paketi, anlaşmazlıkta komisyon, temsil talebinde özerklik. 1953 cumhuriyetlerinde direniş ancak milliyetçilik 70'in, güven 40'ın altına inince başlıyor.
- **Ziyaret** en sık 3 ayda bir yapılabiliyor. Birliğe katılımda güvenin ağırlığı 0,7'den 0,5'e indi.

### Son tur sonuçları
| Strateji | 1988 GSYH (1953 = 1) | Memnuniyet | SSCB/ABD GSYH | Birliğe katılım | Not |
|---|---|---|---|---|---|
| Reformcu | ×5,9 | 48–68 | 0,76 | ÇSC, Moğolistan, K. Kore, Romanya, Bulgaristan, Polonya, Macaristan (hepsi komşu) | kayıp yok, ayrılık yok |
| Sert çizgi | ×4,2 | 1–15 | 0,43 | 3 | 13 genel grev, ordunun reddi ve Prezidyum isyanları; test oyuncusu aynı politikayı inatla sürdürdü |
| Önce ekonomi | ×6,8 | 45–61 | 1,26 | — | 25–31 komünist yönetim, yalnızca diplomasiyle |
| Devrim ihracı | ×5,2 | 12–20 | 0,95 | 7 (İran rejim değişikliği sonrası dahil) | kıtlık yönetilmedi, iki genel grev |
| Uzun kampanya (2006) | 2006: ×10,5 civarı | 21–68 | 1,07 | 8 | reformlarla memnuniyet 1980'lerde 60'ların üstüne çıktı |

Pasif oyun tohum 5 ve 7 ile 2006'ya ulaşıyor (SSCB/ABD 0,36).

### Gerçek test sonuçları (V0.5.2)
- `node tests/run-tests.cjs` → **86 geçti, 0 kaldı** (4 yeni V0.5.2 testi; 2 eski test 1956 kuralına göre güncellendi).
- `python3 tests/ui-smoke.py` → **38/38**. `node tests/scenarios.cjs` → 7 senaryo. `node tests/fuzz.cjs 3 420` → hata yok. Kullanıcının 2006 kaydı 24 ay ilerletildi → hata yok.

### Açık denge soruları (kullanıcıya bırakıldı)
- Çok iyi yönetilen bir ekonomi 1980'lerde ABD'yi geçebiliyor (SSCB/ABD 1,26). Bu hedeflenen bir sonuç mu?
- Sert çizgide test oyuncusu genel grevlere ve Prezidyum isyanlarına rağmen aynı politikayı sürdürdü; rejim memnuniyet 1–15 ile ayakta kaldı. İnatçı bir oyuncu için devletin çöküşü daha erken mi gelmeli?
- Uydular 1956'da kural açılır açılmaz katılabiliyor (Çekoslovakya).

## V0.5.1 — Fetih testleri ve düzeltmeler (12 Aralık 2026)

Kullanıcı isteğiyle 5 fetih odaklı oyun testi yapıldı (`/home/claude/save/conquest.cjs`). Test oyuncusu gerçek oyun yolunu izledi: seferberlik, Prezidyum görüşmeleri, gerekçe kampanyası, Prezidyum oylaması (ya da liderlik gücü 70+ ise dayatma) ve savaş. Savunma bütçesi en az %8'de tutuldu.

### İlk turda bulunan sorunlar
1. **Bütün savaşlar aynıydı.** İran, Afganistan, Finlandiya ve Avusturya'nın hepsi 18–25 ayda ve yalnızca 3–8 bin Sovyet kaybıyla düştü.
2. **Fetih sonrası direniş yoktu.** İlhak edilen ülkeler 15–20 yıl boyunca %100 protesto ve %100 milliyetçilikle oturdu, sonra sessizce ayrıldı.
3. **ABD Güney Kore'yi savunmadı.** 1953 ikili savunma anlaşmasına rağmen ABD yalnızca silah desteği verdi ve kriz çıkmadı. Avusturya'nın ilhakı da kriz doğurmadı.
4. **Tek bir ilhak çekiciliği 30 yıl boyunca sıfıra çiviledi.** Sebep: dünya sicili cezası sınırsızdı (ilhakta 2.000+ puan × 0,06).
5. **Rejim değişikliği kalıcı olmuyordu.** Kurulan kukla yönetim birkaç yıl içinde darbeyle devriliyordu (Afganistan).
6. **Değer ve hesap hataları:** cumhuriyetlerde güven eksiye, milliyetçilik 100'ün üstüne çıkıyordu. Sonradan katılan bir ülke ayrılınca bölgesi yanlış (İran "Avrupa") atanıyor, ekonomisi ayrı hesapta olduğu halde Birlik sermayesinden düşülüyordu.

### Düzeltmeler
- **Direnç katsayısı** (`Military.RES`, `Military.resist`): arazi, ulusal birlik ve gerilla geleneği hesaba giriyor. Örnekler: Afganistan 2,6, Finlandiya 2,3, Yugoslavya 2,2, İran 1,5, Avusturya 1,1. Sovyet kayıpları direnç ve nüfusla ölçekleniyor, ilerleme direncin kareköküyle yavaşlıyor.
- **Silahlı direniş** (`Empire.resistTarget`): yüksek milliyetçilik ve düşük güven direnişi büyütüyor; ilhakta etki 1,2 kat, ABD çevrelemesi besliyor. Direniş her ay Sovyet kaybı, bütçede "İsyanla mücadele" gideri ve devlet aygıtı yükü doğuruyor. Yoğunluk %35'i geçince kritik karar dosyası açılıyor; seçenekler:
  - kapsamlı harekât,
  - af ve dil hakları,
  - toplu sürgün (güvenlik yasası sert olmalı),
  - çekilme ve bağımsızlığın tanınması.
- **ABD'nin koruma anlaşmaları** (`Military.US_PACT`, `usProtects`): Güney Kore, Japonya, Filipinler, Tayvan (1954–79), Avustralya ve Yeni Zelanda ile ABD üslü ülkeler. Saldırıda ABD doğrudan savaşa giriyor ve süper güç krizi çıkıyor. Genelkurmay tahmini de ABD'yi hesaba katıyor.
- **Tarafsızlık garantisi krizi:** 1955 sonrası Avusturya ve NATO dışı Batı Avrupa demokrasileri. Finlandiya bu listede değil; tarihte de Sovyet etki alanındaydı.
- **Çekicilik cezası sınırı:** ceza en fazla 45 ve zamanla azalıyor. İlhaktan hemen sonra 38, 20 yıl sonra 25.
- **Sovyet garnizonu:** rejim değişikliğinden sonra 60 ay, askerî müdahaleden sonra 36 ay boyunca kukla yönetim darbeyle devrilemiyor.
- **Ayrılan ülkenin geri gelişi:** eski devlet adı, bölgesi ve kurumlarıyla yeniden kuruluyor; tarihî lider zinciri duruyor; Sovyet işgali hafızası kalıyor. Cumhuriyet değerleri artık 0–100 aralığında.

### İkinci tur sonuçları (düzeltmelerden sonra)
| Test | Sonuç |
|---|---|
| 1. İran'ı ilhak (1953) | 26 ayda zafer, 15 bin kayıp. 17 yıl direniş ve 14 harekât dosyası. Toplam 105 bin kayıp, İran 1970'lerde ayrıldı. |
| 2. Afganistan, sonra NATO üyesi Türkiye | Afganistan 34 ayda ve 25 bin kayıpla düştü; sonra direniş geldi, toplam 49 bin kayıp. Türkiye için Prezidyum ve Genelkurmay 15 yıl boyunca savaşa onay vermedi. |
| 3. Finlandiya, Avusturya, Yugoslavya | Finlandiya 36 ay ve 25 bin kayıp. Avusturya 26 ay ve 9 bin kayıp, tarafsızlık krizi çıktı. İkisi de direnişten sonra ayrıldı. Yugoslavya'ya hiç onay çıkmadı. |
| 4. Rejim değişikliği yolu (İran, Afganistan) | İki savaş kazanıldı. Garnizon sayesinde kukla yönetimler ayakta kaldı. İran 5 yıl sonra gönüllü katıldı, sonra direniş ve ayrılık yaşandı. |
| 5. Dayatmayla Güney Kore ve Norveç (liderlik gücü yapay olarak 80'de tutuldu) | Güney Kore: ABD savaşa girdi, 14 ayda ateşkes. Norveç (NATO): yenilgi ve 68 bin kayıp; ikinci deneme 55 ayda ateşkes ve 105 bin kayıp. 3 kriz dosyası açıldı, nükleer savaş olmadı (test oyuncusu krizlerde gerilimi düşürmeyi seçti). |

Fetih sonrası Sovyet memnuniyeti 10–20'ye iniyor. Asıl sebep otomatik oyuncunun kıtlığı ve gıda açığını yönetmemesi (bilinen pasif oyun sorunu). Fetih kıtlığı yaklaşık 11 puan ağırlaştırıyor.

### Gerçek test sonuçları (V0.5.1)
- `node tests/run-tests.cjs` → **82 geçti, 0 kaldı** (6 yeni V0.5.1 testi).
- `python3 tests/ui-smoke.py` → **38/38**. Direniş dosyası ve cumhuriyet kartındaki direniş göstergesi tarayıcıda ayrıca kontrol edildi, JS hatası yok.
- `node tests/scenarios.cjs` → 7 senaryo. `node tests/fuzz.cjs 3 420` → hata yok. Kullanıcının 2006 kaydı 24 ay ilerletildi → hata yok.

### TEST EDİLMEDİ
- Nükleer tırmanmayı seçen bir oyuncunun NATO savaşı (test oyuncusu krizlerde hep gerilimi düşürmeyi seçti).
- Direniş katsayılarının insan oyuncuyla dengesi.

## V0.5 — İmparatorluk yönetimi (GPT listesi 13–23)

Amaç: Birliği büyütmek kolay ve bedelsiz olmasın; büyüyen Birlik yönetilmesi gereken bir yük olsun. Yeni modül `src/sim/empire.js` (`CW.Empire`), aylık kapanışta "Birlik" adımı.

| Madde | Uygulama |
|---|---|
| 13 Genişleme yorgunluğu | Son 10 yıldaki her katılım −8 (statü yükseltmelerinde −3); Birlik büyüklüğü −2/cumhuriyet |
| 14 Uydu dönemi şartı | Uydu olmadan −30; ilk 60 ay azalan ceza; halkoylamasında ulusal kimlik ve uydu süresi |
| 15/18 Kalıcı kimlik, kolay ayrılık | Yeni cumhuriyette milliyetçilik tabanı %70; ayrılık eşiği 60/36 |
| 16 Yönetim maliyeti | Bütçe kalemi `unionAdmin` + kapasite yükü |
| 17 Cumhuriyet özellikleri | `EM.PROF`: din, tarım, dil uzaklığı, Batı kıyası, güven farkı |
| 19 Cumhuriyetler arası anlaşmazlık | 23 çift, `s.disputes`, `rep_dispute` karar dosyası, ortak komisyon |
| 20 Merkez–çevre duyarlılığı | Profil bazlı memnuniyet kalemleri (tarım, Batı kıyası, dil, temsil, anlaşmazlık) |
| 21 ABD çevrelemesi | `s.us.contain`: komşulara yardım/üs, ayrılıkçılara destek, `s.us.cocomPlus` |
| 22 Gelişmişlik farkı | Zengin Avrupa cumhuriyetleri Batı ile kıyaslar; yoksullar mevcut aktarım sistemine bağlı |
| 23 Temsil talebi | `rep_voice` karar dosyası; `EM.grantVoice` (6 kontenjan) |

Önemli düzeltme: CoCom 1953'ten beri zaten yürürlükte (`s.us.cocom`). Genişlemeye bağlı sıkılaştırma ayrı bir bayrakla (`cocomPlus`) tutuluyor; başlangıç dengesi değişmedi.

Kalibrasyon notları (otomatik oyunla ölçüldü, 1954'te 4 ülke birden katıldığında): ÇSC'nin katılım değerlendirmesi −53'ten −94'e düşüyor; çevreleme baskısı 4,8'e çıkıp 10 yılda 3'e iniyor; 10 yılda 1–2 anlaşmazlık dosyası ve 3–5 temsil talebi geliyor; Polonya ve Macaristan'da güven 25 civarında kalıyor. Sizin 2006 kaydınızda (11 yeni cumhuriyet) yönetim gideri bütçenin yaklaşık %2,5'i.

### V0.5 oyun testi (12 Aralık 2026, kullanıcı isteğiyle)
Birliği gerçek oyun yollarıyla (ziyaret, yardım, her 6 ayda bir statü teklifi, halkoylaması) büyüten bir test oyuncusu 1953–1990 arası oynatıldı (`/home/claude/save/active.cjs`, 2 tohum, özenli ve özensiz yönetim).

- **Bulunan sorun: katılımlar çok hızlıydı.** Moğolistan 1953'te, Bulgaristan 1954'te, Kuzey Kore 1955'te katıldı; iki yılda üç katılım oldu. Düzeltme: genişleme yorgunluğu katılım başına −8'den −12'ye çıktı. Son 3 yılda katılım olduysa ayrıca −20 ("Birlik son katılımı henüz hazmetmedi") uygulanıyor. Sonrasında katılımlar 3–5 yıl arayla geliyor (örnek: MNG 1953, BGR 1955, ALB 1958, PRK 1961, ROU 1966, CSK 1971, HUN 1976, YUG 1986).
- **Bulunan sorun: CoCom sıkılaştırması 1958'den sonra hiç kalkmadı.** Düzeltme: çevreleme baskısı daha hızlı sönüyor (ayda 0,015 yerine 0,025). Artık katılımların arası açılınca sıkılaştırma kalkıyor.
- **Yönetim tarzı fark ediyor.** Aynı başlangıçtan iki yol 20 yıl oynatıldı (6 yeni cumhuriyet, 3 tohum). Özenli yönetimde temsil verildi, komisyonlar kuruldu ve aktarım yapıldı. Özensiz yönetimde talepler reddedildi ve tartışmalar yasaklandı. Özenli yönetim 3 tohumun 2'sinde açıkça daha iyi sonuç verdi: yeni cumhuriyetlerde memnuniyet 34–48'e karşı 28–31, güven 44–52'ye karşı 35–36. Özensiz yönetimde temsil talebi 3 kat, anlaşmazlık dosyası 2–5 kat fazla geldi. Üçüncü tohumda aktarım maliyeti Sovyet bütçesini zorladı ve özensiz yol daha iyi çıktı; bu bilinçli bir bedel.
- **Tarihe benzeyen sonuç:** gevşek yönetimde Karabağ gerginliği 1988'de en yüksek seviyeye çıktı (82).
- **Ayrılık mekanizması çalışıyor.** Bir tohumda Arnavutluk 1972'de Birlikten ayrıldı. Başka bir tohumda Estonya ve Litvanya 1970'te ayrıldı; otomatik oyuncu halkoylamasına izin verdiği için oldu, gerçek oyuncu karar dosyasında başka yol seçebilir.
- **Tarayıcı testi:** anlaşmazlık ve temsil dosyaları seçenekleriyle listede görünüyor. Ortak komisyon seçeneği arayüzden seçildiğinde gerginlik 40'tan 20'ye indi. Birlik yönetimi göstergeleri hem Cumhuriyetler panelinde hem Genel bakışta görünüyor. JavaScript hatası yok.
- **Not:** test oyuncusu her ülkeye yardım dağıttığı için devlet aygıtı yükü kapasiteyi aştı. Bu oyuncunun aşırılığından kaynaklanıyor, Birlik yükünün payı 1,5–9.
- Ayarlamalardan sonra testler yeniden çalıştırıldı: 76/76, arayüz 38/38, 7 senaryo ve uzun oyun testi hatasız.

### V0.5 gerçek test sonuçları (bu oturumda çalıştırıldı)
- `node tests/run-tests.cjs` → **76 geçti, 0 kaldı** (6 yeni V0.5 testi).
- `python3 tests/ui-smoke.py` → **38 geçti, 0 kaldı** (yeni: Birlik yönetimi paneli, cumhuriyet kimliği, temsil düğmesi; iki çözünürlükte).
- `node tests/scenarios.cjs` → 7 senaryo hatasız.
- `node tests/fuzz.cjs 3 420` → 3 tohum × 35 yıl, hata yok.
- 1953–2006 otomatik kampanya (tohum 5): hata yok.
- Kullanıcının 2006 kaydı yüklendi ve 24 ay ilerletildi: hata yok, ayda ~55 ms.

### V0.5 TEST EDİLMEDİ
- Elle oynanmış, Birliği aktif olarak büyüten uzun bir kampanya (yalnızca otomatik oyun ve zorla katılım senaryolarıyla denendi).
- Anlaşmazlık ve çevreleme katsayılarının uzun vadeli dengesi; ayarlama gerekebilir.

## V0.4.1
- GPT listesindeki 12 hatanın tamamı düzeltildi ve 5 yeni testle doğrulandı (TAMAMLANDI). Ayrıntı: docs/STATUS.md.
- Arayüz kullanıcının seçtiği konsept 1'e göre yeniden düzenlendi (TAMAMLANDI). Tarayıcıda 1366×768, 1672×941 ve 1920×1080'de kontrol edildi.
- Karakter portreleri (TAMAMLANDI; özgün üretilmiş çizimler, gerçek yüz benzerliği yok).
- Testler: 70/70, arayüz 36/36, 7 senaryo.


## V0.4 — Etki ve rekabet (kullanıcının 1953–2006 kaydı ve 9 maddelik geri bildirimi)

| Geri bildirim / bulgu | Durum |
|---|---|
| Ortaklığı ABD'ye kaptırmanın sonucu yok | TAMAMLANDI: uyarı dosyası (karşı teklif/baskı/bırak), kayıpta ticaret anlaşmaları askıya alınır, ABD hegemonyası artar |
| İsyanlar kolay kazanılıyor, Batı gelmiyor | TAMAMLANDI: sömürgeci güç ve müttefikleri savaşır, savaşlar 2–4 yıl sürer (tarihte daha uzun; KISMEN) |
| Müttefikler bağımlı olmuyor, dış tehdit yok | TAMAMLANDI: bağımlılık, dış tehdit, askerî güvenilirlik ve parti gücü statü puanında |
| Bilimi unutup uzay yarışını kaybetmek | TAMAMLANDI: Akademi önerileri ve "Akademiye yetki ver" |
| Ülkeleri çekmenin faydası yok | TAMAMLANDI: blok dövizi, ABD büyümesine etki, Blok gücü paneli |
| ABD ekonomisi çökmüyor; kırmızı hat kullanılmıyor | KISMEN: ABD büyümesi pazar payına bağlandı (en fazla −2,5 puan); kırmızı hat kanalı TAMAMLANDI. ABD çöküşü hâlâ zor. |
| Güçlüyüm ama ülkeleri katamıyorum; yardımlar sadece ekonomik ortaklık | TAMAMLANDI: bağımlılık + parti + tehdit ile statü yolu; ilerleme ülke dosyasında |
| İç siyasete karışılmıyor | TAMAMLANDI: komünist partiler, seçimle halk cephesi/sosyalist hükümet, örgüt gerektiren darbe, Batı'nın yasaklatması |
| Aynı anlaşmayı her tur tekrarlamak; Berlin'i Bolivya'nın önemsemesi | TAMAMLANDI |
| "Dosyayı aç" fazladan tıklama | TAMAMLANDI: seçenekler listede |
| Analiz: donmuş liderler, dizginsiz ekonomiler, saçma ittifaklar, durgunluk yok, sabit Sovyet askerî gücü, muhalefet yok | TAMAMLANDI (bkz. STATUS) |
| Bayraklar | V0.3.2'de eklendi (169 bayrak); bu sürümde değişiklik yok |

Testler: 65/65, arayüz 36/36, senaryolar ve fuzz hatasız. Kullanıcının 2006 kaydı V0.4'te yüklenip 24 ay oynatıldı (hatasız, ay başına ~54 ms).

---

## V0.3.2 — Dönem bayrakları (TAMAMLANDI)
169 sade SVG bayrak (`src/ui/flags.js`); başlangıçtaki 83 ülke ve 67 sömürgenin tamamı kapsanıyor (test). Rejim değişikliğinde tarihsel ya da sosyalist türev bayrak. Ülke dosyası, savaş odası, harita ipucu, diplomasi listesi ve yakınlaştırılmış haritada başkent yanında. Bilinen sınır: armalar (İran aslanı, İspanya kartalı, Etiyopya aslanı, Arnavutluk kartalı) küçük boyuta göre sadeleştirildi; yakınlaştırılmış haritada bazı bayraklar ülke adlarına yaklaşabiliyor. Testler: 53/53, arayüz 34/34.

## V0.3.1 (kullanıcı geri bildirimi, 11 Aralık 2026 akşamı)

| Geri bildirim | Durum | Ne yapıldı |
|---|---|---|
| Neredeyse tüm ülkeler (Çin, İran) hemen SSCB'ye katılabiliyor | TAMAMLANDI | Gerekçeli statü puanı; büyük nüfus, ulusal gurur, basamak atlama, yeni rejim ve yeni statü cezaları. Ekranda gösterilen puan artık karar puanının ta kendisi (eskiden dış ilişki etkisi gösterilmiyordu). Test: Çin −106, Moğolistan +30, devrimden 10 ay sonra İran −81. |
| Bir ülke katılınca memnuniyet ve her şey çöküyor, yatırımlar işe yaramıyor | TAMAMLANDI | Neden: eski modelde katılan ülkenin tüm nüfusu Birlik ekonomisine ekleniyor, kişi başı tüketim bölünüyordu (Çin: nüfus ×4, yaşam std. 0,60). Yeni bölgesel ekonomi (seçenek b). Test: 24 ayda Macaristan ve Çin katılımı yaşam standardını düşürmüyor. |
| Yük bana biniyorsa artısı da binmeli | TAMAMLANDI | Mal/hammadde akışı, bütçe geliri, döviz, askerî güç; kalkınma aktarımı ve güvenlik giderleri bütçede ayrı kalemler; teklif ekranında artı/eksi tablosu. |
| Bilim kaydırıcılarının ne işe yaradığı görünmüyor | TAMAMLANDI | Göreli ağırlık açıklaması, alan başına araştırma payı, yıllık puan, yıllık seviye artışı ve etkisinin metni. (Önizleme tahmini yapılmadı.) |
| Ülke dosyasında yazılar sıkışıyor; sol menü asimetrik; amblem | TAMAMLANDI | Gerekçe satır altında; ikonlar sabit sütunda, gecikmeli açılma; orak-çekiç. |
| Pasif oyunda memnuniyetin yavaş düşüşü | EKSİK | ROADMAP C02; bölgesel ekonomi sonrası temiz ölçüm gerekiyor. |

Testler: `run-tests` 52/52, `ui-smoke` 34/34, senaryolar ve fuzz hatasız.

---

# V0.3 "Karar vermeden önce gör"

Kaynak: kullanıcının V0.2 oynanış geri bildirimi (11 Aralık 2026). Önceki raporlar: `docs/GELISTIRME_RAPORU_V02.md`, `docs/GELISTIRME_RAPORU_V01.md`.

| Geri bildirim | Durum | Ne yapıldı |
|---|---|---|
| "Bazı kararları neden veremediğimi anlamıyorum" | TAMAMLANDI | Devre dışı her düğmenin altında gerekçe yazıyor. Ülke dosyasındaki diplomatik eylemler basılmadan önce durumun kopyasında deneniyor; engel varsa (bekleme süresi, döviz, statü vb.) gerekçe gösteriliyor. Yasalarda Merkez Komitesi desteği hizip hizip ve "ne yapılabilir" önerisiyle gösteriliyor. Hata mesajları daha uzun süre ekranda kalıyor. |
| "Savaşı Prezidyuma ve Genelkurmaya nasıl açacağımı bilmiyorum" | TAMAMLANDI | Yeni **Savaş odası** (ülke → Eylemler, ya da Savunma ekranı). Genelkurmay raporu: güç dengesi, başarı olasılığı, süre, kayıp, maliyet, karşı tarafa katılacaklar, ABD tepkisi, gerilim ve nükleer risk. Prezidyum: her üyenin oyu ve en önemli 3 gerekçesi. Zemin hazırlama: seferberlik (3 ay, güç +%15), üyelerle görüşme (güç −3, 6 ay +10), gerekçe kampanyası (2 ay). Koşul listesi ✓/✗ ve çözüm önerisi. Çoğunluksuz oylama kaybedilir (güç −5); güç ≥ 70 ise dayatılabilir (−8). |
| "Ekonomide yatırım/kaydırıcı değiştirince ne alıp ne vereceğimi göremiyorum" | TAMAMLANDI | Bütçe ve yatırım kaydırıcıları artık bir taslak oluşturuyor. Canlı önizleme yıllık büyüme (1 yıl), 3 yıllık ortalama büyüme, memnuniyet, bütçe, kıtlık, gıda, döviz, yaşam standardı ve hizip tepkisini gösteriyor. **Uygula / Vazgeç**. Ekonomi seçenekleri, devlet programları ve yasalarda da tahmini etki var. |
| "Sol menüde adları görmem lazım" | TAMAMLANDI | Daraltılmış menü fareyle üstüne gelince haritanın üzerine açılıyor ve adları gösteriyor. |
| "Memnuniyeti artıracak/azaltacak kararları görmeliyim" | TAMAMLANDI | Yeni **Halk ve memnuniyet** ekranı: memnuniyeti belirleyen 16 kalem (nüfus ağırlıklı), şu anki hedef ve 1 yıllık tahmin, tahmini etkisiyle artırma yolları, en huzursuz bölgeler. **Düzeltilen eksik:** sosyal harcama, gıda fiyat desteği ve ücret politikası daha önce memnuniyete hiç yansımıyordu (yalnızca maliyetti); artık doğrudan kalemler (başlangıç politikasında etkisi sıfır, denge bozulmadı). |
| "Kararlara göre yıllık büyümenin ne kadar değişeceğini bilmeliyim" | TAMAMLANDI | `CW.Forecast`: durumun kopyasında 36 ay ekonomi + yasalar + memnuniyet işletiliyor. Erken oyunda ~10 ms, 1973 durumunda ilk hesap ~40 ms, sonrakiler ~20 ms. |

## Bilinçli sınırlar

- Tahmin hasadı, savaşları, dünya ekonomisini ve olayları **sabit** varsayar. Bu nedenle gerçekleşen sonuç farklı olabilir; ekranda bu açıkça yazıyor.
- Hizip tepkisinde son kararların şoku 12 ay sonra da tam sayılıyor (gerçekte zamanla söner). Tepki biraz abartılı gösterilebilir.
- Savaş odasının başarı olasılığı, savaş modelinin güç dengesinden türetilmiş bir yaklaşıklıktır. Savaştaki rastgele dalgalanmalar ve ABD'nin sonraki tırmanması tahmine girmez.
- Savaş kararı kalibrasyonu: 1953 başında, zayıf bir liderle kışkırtılmamış bir ülkeye saldırı Prezidyum'dan geçmez. Düşmanca bir hedef, hazırlık ve güçlü bir liderle geçebilir. Bu değerler tasarım tercihidir ve oynanışla ayarlanmalıdır.

## EKSİK / sonraki adım

- 1953–1957 dönemi içerik derinleştirmesi (V0.4): Beriya, Doğu Berlin 1953, Avusturya, Varşova Paktı, Gizli Konuşma, Polonya/Macaristan 1956, Süveyş, Sputnik.
- Diplomasi eylemleri için sonuç önizlemesi (şu an yalnızca engel gösteriliyor, etkisi değil).
- Pasif oyundaki memnuniyet düşüşü dengesi (ROADMAP C02).

## TEST EDİLMEDİ

- Dokunmatik ekranda fareyle genişleyen menü (dokunmatikte "hover" yoktur; menü dar ekranda zaten alt çubuğa dönüşür).
- Firefox/Safari.

## Gerçek test sonuçları (bu oturumda çalıştırıldı)

- `node tests/run-tests.cjs` → **48 geçti, 0 kaldı** (V0.2'nin 41 testi + 7 yeni V0.3 testi: önizleme durumu değiştirmez ve deterministiktir; etki yönleri tutarlı; memnuniyet dökümü aylık hesapla aynı; bütçe kalemleri halka yansır; savaş Genelkurmay/Prezidyum sürecinden geçer ve çoğunluksuz oylama güç kaybettirir; hazırlıkla savaş onaylanabilir; uzun oyunda önizleme hızlı).
- `python3 tests/ui-smoke.py dist/soguk-savas.html` → **34 geçti, 0 kaldı** (1366×768 ve 1920×1080; yeni: kaydırıcı önizleme→uygula, seçeneklerde tahmin, memnuniyet ekranı, savaş odası ve engel gerekçesi, menünün fareyle açılması).
- `node tests/scenarios.cjs` → 6 senaryo çalıştı.
- `node tests/fuzz.cjs 3 420` → 3 tohum × 35 yıl; hata ve NaN yok.
