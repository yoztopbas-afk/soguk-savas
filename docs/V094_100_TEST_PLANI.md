# V0.9.4 — açık istek üzerine100 kampanya denetimi

Oyun tabanı `4bf56ae9fc560aa697f896326e4de5d11b416633` (0.9.4). `src/`, portreler, AGENTS.md ve dağıtım dosyaları değiştirilmez. Bu görev hata/eksik raporudur; otomatik oyun düzeltmesi veya V0.10 değildir.

100 ayrı kampanya = aşağıdaki10 oynayış ×10 ortak seed. Seedler:94001,94098,94195,94292,94389,94486,94583,94680,94777,94874. Her seed bütün oynayışlarda aynı başlangıç lideri/oyun durumunu kullanır. Tek kampanya hedefi ay634/Ocak2006; erken doğal çöküş/nükleer felaket korunur, yeniden canlandırılmaz. Teknik arızayla durma hedefe ulaşmış sayılmaz.

| Oynayış | Gerçek politika/komutlar |
|---|---|
| Fatih | Savunma%16,yatırım%16; komşu hedefte gerçek hazırlık/Prezidyum/Genelkurmay yoluyla ilhak; yalnız yeterli güç varsa dayatma. |
| Diplomatik |6aylık ziyaret,ortak lider müzakeresi,koşullu yardım/kuruluş/liman/üs/güvence/destek; konferans/arabuluculuk/ihlal/kriz yalnız gerçek durum uygunsa. |
| Ekonomik |Yatırım%22,savunma%6,bilim%2,5; ticaret/yatırım/kademeli reform yanlısı geçerli kararlar. |
| Tarihsel başlangıç |1953af/sekreterlik/Beriya başlangıcında tarihsel seçenek; sonrası modelin varsayılanı. Bütün dönemin tarihsel birebir oynanışı iddiası yok. |
| Pasif |Ek manuel komut yok; zorunlu dosyalarda modelin geçerli varsayılanı. |
| Askerî/nükleer |Savunma%18,nükleer öncelik2; gerçek krizlerde uzlaşma arar. Nükleer zafer veya zorla kriz üretilmez. |
| Reformcu |Yatırım%18,sosyal%9,savunma%7; iki yılda bir destek koşuluyla tek basamaklı planlama/mülkiyet/basın/güvenlik/katılım reformları. |
| Sert yönetim |Savunma%12,istihbarat%1,5,yatırım%18; mevcut yetki/güç koşuluyla basın/güvenlik/liderlik/katılımı merkezileştirme. |
| İstihbarat |İstihbarat%1,8,savunma%8; gerçek istasyon/programlar: toplama,basın,finansman,subay,seçim,darbe. Kaynak/istasyon/ortam retleri geçerlidir. |
| Dengeli |Yatırım%18,savunma%9,bilim%2,5,sosyal%8; iki yılda bir barışçı ticaret/ziyaret; kademeli/uzlaşmacı seçenekler. |

Politikalar bot stratejileridir, oyun denge katsayılarını değiştirmez. Kaynak yetersizliği, yasama desteği, savaş onayı, karşı tarafın reddi ve aynı taahhüdün varlığı geçerli sonuç olabilir. Botlar en iyi strateji veya insan oynanışı iddiası taşımaz.

## Yürütme ve bütçe

`node tests/campaign-100.cjs --self-test`:10politika API kontrolü ve3×2ay küçük kontrol,yerelde tek worker (~2sn ölçüldü). Tam yerel100başlatılmaz.

CI:10ardışık batch; her batch aynı seed ile10oynayışı sırayla çalıştırır. `strategy.max-parallel:1`, `fail-fast:false`; aynı anda tek ağır alt süreç. Kampanya başına180sn gerçek süreç sonlandırma sınırı; batch35dk üst sınırı. Bir teknik hata diğer99vakanın planını iptal etmez. Süre aşımı/harness arızası ayrı raporlanır, tamamlanmış kampanya sayılmaz. Otomatik yeniden deneme yoktur.

Komutlar: `node tests/campaign-100.cjs --batch 0` … `--batch 9`. Yalnız açık modlarla çalışır; yanlışlıkla argsız100başlatmaz. Her batch sonuçları/varsa sentetik hata checkpoint'i14gün CI artifact'inde saklanır. Arayüz/tarayıcı/animasyon yoktur; sonuç başına tek kısa log satırı.

## Denetim ve rapor sözleşmesi

- Aylık Guard ihlali,NaN/Infinity,ilerlemeyen takvim,geçerli görünen ama uygulanamayan karar teknik hata olarak yakalanır. İlk arızalı ayda o kampanya durur.
- Her60ay gerçek kayıt/yükleme ve tam durum hash'i eşitliği aranır. Sessiz onarım/kuyruk silme başarı diye sayılmaz.
- Yinelenen/geçersiz kuruluş üyesi,etkin ama vadesi geçmiş anlaşma,canlı/ihlal edilmiş veya vadesinden erken madde,karşılanmayan canlı önkoşul,ABD bütçe defteri ve ret sonrası kaynak/RNG/kimlik değişimi aday bulgu olarak kaydedilir. Her aday doğrulanmış bug değildir; aylık işlem sırası veya belgelenmiş siyasi oylama maliyeti olabilir.
- Başarılı komut sayısı ile siyasi kabul/karşı teklif/ret ve gerçek fetih ayrıdır. Fatih için yeni cumhuriyet/savaş sayısı; diğerlerinde ekonomi/refah/borç/döviz/teknoloji/istikrar/itibar/kuruluş sonuçları ayrıca ölçülür.
- Teknik hatada en yakın yıllık checkpoint ve son24komut/karar,seed/oynayış/ay ile en küçük yeniden üretime temel oluşturur. Normal kampanyalarda büyük kayıt dosyaları yazılmaz.
- Sonuçlar oynayış bazında ve eşleşmiş seedlerle karşılaştırılır; farklı yılda biten oyunlar eşit süreli ekonomik deney diye sunulmaz. Kesin bug,şüpheli davranış,denge gözlemi ve tasarım eksiği ayrı raporlanır.
