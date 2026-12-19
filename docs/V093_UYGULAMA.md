# V0.9.3 uygulama sözleşmesi

Başlangıç: V0.9.2 `a4f7445`; dal `v0.9.3`. VERSION 3 / SCHEMA '0.9' korunur. Portre havuzları ve AGENTS.md değiştirilmez.

1. Lider kanalı ve kişisel hafıza, Dp değerlendirme/imza/uygulama yoluna bağlanır. Kişilik sayıları kalibrasyon ve simülasyon varsayımıdır; tarihsel suçlama değildir. Gizli sayılar yalnız Know raporlarından görünür.
2. ABD mevcut Rivals/US/Influence davranışında öncelik ve kaynak hesabıyla teklif üretir. Yeni paralel savaş veya ekonomi motoru kurulmaz. Mevcut yardım bütçesinden gerçek ödeme ve taahhüt gideri izlenir.
3. Siyasi destek, sınırlı liman erişimi ve askerî işbirliği kısıtı gerçek haklara dönüşür; aşamalı/koşullu maddeler aynı Dp doğrulamasından geçer. Krizler mevcut Military.crisis pazarlığıyla somut karşılıklı taviz uygular.
4. Diplomasi paneline lider kanalı ve gerçek taahhüt raporu; KGB değerlendirmeleri Know katmanında. Altı komut, 16 istek senaryosu, 12 sıralı kampanya ve tarayıcı denetimi yapılır. Kaynak baskısı nedeniyle uzun koşular CI ortamında yürütülür.

Teslim doğrulaması tamamlandı: kaynak73e1627, Actions49432962830. Altı komut,43 hedefli,102 tarayıcı kontrolü ve son12 kampanya geçti. Aşağıdaki aşama notları tarihsel ara sonuçlardır; güncel sonuç V0.9.3_CHANGELOG.md içindedir. Yerel ağır test başlatılmadı; uzun koşular tek worker ile CI’da yapıldı.

### V0.9.3 / 02–03 — Kaynaklar, ortak karar yolu ve doğrulama
- ABD yardımının ikinci ücretsiz dağıtıcısı kaldırıldı; fonlanmış anlaşma teslimatı tek yoldur. CIA açılışı/aylık programı, gerilla desteği ve askerî müdahale kaynak kontrolünden geçer. Bütçe payı zaten ABD açığındaki yardım kaleminin içindedir, iki kez borç yazılmaz.
- Lider masasında karşı teklif, imza ve arşiv bulunur. Gizli kişilik ve yardım kaybı yalnız Know aralıkları/güven/rapor yaşı ile gösterilir. BM desteği veto itibar maliyetini, kriz desteği ilgili krizin uzlaşmasını etkiler. Saldırmazlık ihlali hafızaya ve güvenilirliğe işler.
- Ekonomik ağlar olgunlaşmış ikili ticaret, ödeme sistemi, teknoloji, fiilî yardım ve mevcut ekonomik ilişkiler üzerinden sınırlı ağırlık alır. BW mevcut IMF/Dünya Bankası toplam kurum temsili olarak korunmuştur; ayrı bir IMF/Dünya Bankası/GATT motoru eklenmemiştir.
- `node tests/statesmanship.cjs`: 28/28 (tek süreç, ~4 sn). İki özgün 1978 kaydı açıldı; 10 migrasyonun doğrudan tekrarında ve kayıt/yüklemede hash korundu. Bu kontrol oyun ilerletme testi değildir.
- 12 kampanya runner'ı altı politikayı iki seed ile, 634 aya veya gerçek oyun sonuna kadar yürütür. Çöküş/ölüm sonuçları yeniden canlandırılmaz. Guard/NaN/uygulanamayan karar hata sayılır. Her kampanya ayrı tek süreç, 180 sn üst sınır; yerelde çalıştırılmadı. CI sonuçları bekleniyor.

### V0.9.3 / 04 — Regresyon ve hak denetimi
- 7c8452c CI: 28 hedefli kontrol geçti, unit276/277. Seed94 Japonya sağ koalisyondan ayrıldığı için ikinci tarihsel lider görülmedi. Eski istikrar yardımının kaldırılması siyasi davranışı değiştirmişti. Eski etki korundu; artık 140 milyon $ peşin fonlanan, bir aylık gerçek yardım anlaşmasıyla ödenir. Kaynak yokken etki ve anlaşma yok. Test beklentileri değiştirilmedi. Aynı14 yıllık hedefli senaryo yeni kaynakta geçti (GBR4,BRD2,JPN2 tarihsel lider; Çin sınır savaşı ve bomba kaydı var).
- CIA açılış maliyeti gerçek açılışa taşındı; aynı programın tekrar çağrılması para veya aylık etki tüketmiyor. Üçüncü taraf anlaşması SSCB tarafından feshedilemiyor. Koşullu maddelerin editörü, bağımlı madde silme, lider kanalından mevcut kriz müzakeresi ve bölgesel karşılıklı destek azaltma eklendi. ABD, geri çekilme vadesi boyunca yeniden eski desteğe çıkamıyor.
- Ekonomik ağ hesabı aylık tek anlaşma taramasına indirildi; kalıcı önbellek veya kayıt şişmesi eklenmedi. Ana yeni denge katsayıları TUNE.geo içinde kalibrasyon olarak tutulur.
- Son `node tests/statesmanship.cjs`:33/33, tek süreç yaklaşık5sn. Tam komutlar ve yeni UI/kampanyalar yeniden CI'ya gönderiliyor; henüz başarılı teslim ilan edilmedi.

### V0.9.3 / 01 — Lider kanalı ve koşullu taahhüt temeli
- `statesmanship.js` mevcut Diplomacy değerleme, imza, madde başlatma ve hak kapatma yollarına bağlandı; ikinci anlaşma motoru kurulmadı. Liman, BM/kriz desteği ve askerî işbirliği kısıtı, önceki maddeye bağlı aşamalar ve lider görüşme kaydı eklendi. Persona sayıları tarihsel suçlama değildir.
- Migration10 ek alanları deterministik hazırlar; devlet anlaşmalarını/statülerini değiştirmez. Bilinen dünya anlık görüntüsüne gizli özellikler eklenir; arayüz doğrudan okumayacak.
- `node tests/statesmanship.cjs`: 7/7 geçti, yaklaşık2sn; ilk kayıt döngüsü hatası yeni oyunda eksik reviews varsayılanından geldi, varsayılan başlangıçta oluşturuldu. Önizleme saflığı, vade/koşul, lider değişimi ve ret atomikliği denetlendi. Tam altı komut CI’da bekleniyor; V0.9.3 tamamlanmadı.

### V0.9.3 / 05 — Teslim kapanışı
- Son kaynak73e1627:277/277 unit,21/21 tarih bandı,7 senaryo,3seed/420ay üst limitli fuzz;68 eski+34 yeni UI;43/43 hedefli kontrol. Son12 kampanya8×2006,4×gerçek çöküş; bütünlük hatası0.
- ABD→SSCB ödenen para artık verene iade olmaz; kurum kanalından da bütçe kontrolü vardır. Silah yardımı gerçek verici gücünden düşer; SSCB alıcıysa teslimat uygulanır.
- Rapor kalıplarında teklif edilmemiş pazar erişimi ve otomatik sözleşme iptali iddiası kaldırıldı. Bundan sonra yalnız sürüm metadata’sı ve teslim belgeleri güncellendi.
- Sürüm0.9.3; kayıt VERSION3/SCHEMA0.9. Performansın iki açık hedefi son raporda belirtilmiştir. V0.10 başlatılmadı.
