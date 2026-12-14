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

14, e15010c kaynak/test diff'i ile kalibrasyonlu tabana check sonrası yeniden uygulandı. Tarafsızlık beyanı ve eski kayıt onarımı; üs/dış savunma yükümlülüklerinin kapanışı; ekonomik işbirliğinin korunması; İngiltere önderliğindeki karşıt pakt ve Macar siyasi geçişi aynı hedefli kontrollerle doğrulandı. Hedefli set 34/34 (yaklaşık 10 sn). İki anlaşmalı süreli hak fixture'ı FIN yerine tarafsız olmayan IND kullanır; süre eşikleri korunur. Tam altı test için ayrı kaynak snapshot'ı gerekli; henüz geliştirme dalına aktarılmadı.

## 15 — Lider, seçim ve doğum anındaki siyasi profil (yerel hedefli kontrol geçti)

Skandal yalnız demSide alanını değiştiriyordu; ortak demProfile/changeDemSide lider adı ve koalisyonu birlikte kurar, geçersiz kanadı etkisiz reddeder. Takvim tek başına hükümet başkanı dayatmaz; demokratik tarihsel isim gerçek seçim/hükümet değişimine bağlıdır. Yeni oyun ve yeni bağımsız devlet ilk seçim/halefiyet çağrısından önce parti, güç odakları, koalisyon, boş olmayan lider ve yaş profiline sahip olur; yeni devlet UN üyeliği joinOrg yolundan geçer. Yeni doğan ülkede kurgusal yaş başlangıcı o yıl üzerinden kurulur. Halefiyette rejim değişikliği Regime.change yolunu kullanır; alternatif tarihte eski tarihsel halef zorlanmaz. Doğrudan gov=communist isteği de gerçek parti gücünü atlayamaz; geçersiz yönetim türü durumu değiştirmez. Migration 8 eski eksik profilleri ve oy kanadına ters hükümet başkanını bildirerek onarır; tarihsel başlangıç verisi veya portre havuzu eklenmedi. Patch kaynak bölümü check ile geçti; migration/test hunk'ları elle uyarlandı. Son hedefli set 40/40 (yaklaşık 10 sn), altı yeni 15 regresyonu dahil. Tam altı test henüz bu aday için çalışmadı; geliştirme dalına aktarılmadı. Kaynak: leaders.js, polity.js, actors.js, regime.js, world.js, state.js, kgb.js, turn.js; test: run-tests.cjs.
