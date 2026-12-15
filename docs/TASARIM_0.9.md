# Soğuk Savaş V0.9 — Tasarım belgesi (3. sürüm, onaylandı)

Bu belge V0.9'u kodlamadan önce neyin, neden ve nasıl yapılacağını sabitler. Kodlamaya başlamadan burada düzeltmek ucuzdur; kod yazıldıktan sonra yön değiştirmek pahalıdır. Kodlama bittiğinde bu belge test listesinin de kaynağıdır.

**Nihai hedef:** daha fazla düğmeye sahip bir oyun değil, gerçekten yaşayan, değişen ve kendi alternatif tarihini üreten bir dünya. Sovyetler Birliği'nin yönetildiği bir oyun değil, Sovyetler Birliği'nin içinde bulunduğu bir dünya simülasyonu.

**Kaynaklar:** `docs/OYUN_TESTI_0.8.8.md` (proje belgesi); GPT incelemesi (13 Aralık 2026); kullanıcıyla tasarım konuşması; kullanıcının "Ek öneriler ve revizyon talepleri" belgesi (13 Aralık 2026, tam metin, 24 bölüm).

**Sürüm geçmişi:**
- 1. sürüm: üç katman (zemin, ülkeler arası, iç siyaset ve istihbarat).
- 2. sürüm: üç eksen, ülkeye özgü güç odakları, açık sonuçlu geçiş, yönlü ilişkiler, 46 gündem, kademeli sis, otomasyon, kuruluşlar, teçhizat.
- 3. sürüm: ekonomi (nüfuz maliyeti, ticari bağımlılık, yabancı ekonomiler, teknolojik yaygınlaşma, geç oyun kaynakları), planlar ve uzun vadeli uyarı, koşullu tarih ve olay zincirleri, bakanlar ve iç rekabet, statü süreçleri, savaş ve barış, bildirim yükü, arayüz, tarih kitabı, veri bütünlüğü ve eski hatalar, modül sözleşmeleri, performans raporu, tasarım felsefesi, genişletilmiş test planı; bütün çelişkilerin açık çözümü (§27).

**Onay (13 Aralık 2026):** kullanıcı belgeyi onayladı; §16.1'de A yaklaşımı seçildi; §21'deki "arşivler açıldı" eki kabul edildi. Kodlama `v0.9` dalında başladı.

---

## 1. Değişmeyecek tasarım felsefesi (kullanıcı)
1. Dünya SSCB'nin etrafında dönmemeli.
2. İdeolojik yakınlık siyasi itaat anlamına gelmemeli.
3. Bir ülkenin liderini değiştirmek o ülkenin bütün ekonomik, kültürel ve ulusal çıkarlarını değiştirmemeli.
4. Ülkeler oyuncudan bağımsız hedeflere ve siyasi iradeye sahip olmalı.
5. Oyunun karmaşıklığı arttıkça oyuncunun yapması gereken rutin işlem sayısı azalmalı.
6. Oyuncu devlet lideri olmalı; muhasebeci, fabrika müdürü, istihbarat memuru ya da birlik komutanı olmamalı.
7. Başarı beraberinde yeni fırsatlar ve sorumluluklar getirmeli.
8. Güçlü bir devlet sırf oyun zorlaşsın diye yapay cezalarla karşılaşmamalı.
9. Krizler, savaşlar, rejim değişiklikleri ve ekonomik sorunlar gerçek mekanik koşullardan doğmalı.
10. Tarihsel gelişmeler mümkün olmalı ama tarihsel sonuçlar zorunlu olmamalı.
11. Oyuncu başarılı yönetimle SSCB'yi ayakta tutabilmeli, geliştirebilmeli ve gerçek tarihten farklı bir dünya oluşturabilmeli.
12. Başarılı ekonomik büyüme, barışçıl diplomasi ve siyasi istikrar geçerli ve ödüllendirilen stratejiler olmalı.
13. Zorluk yapay sınırlar ve zorunlu felaketlerden değil, kaynakların sınırlılığından, farklı çıkarların çatışmasından ve dünyanın doğal gelişiminden doğmalı.
14. Arka planda derin simülasyon, ön planda sade ve anlamlı kararlar.
15. 1953'teki, 1980'deki ve 2000'deki SSCB aynı siyasi, ekonomik ve diplomatik sorunlarla karşılaşmamalı.

Her yeni sistemin diğer sistemlerle gerçek bağlantısı, oyuncuya anlamlı bir sonucu ve doğrulanabilir bir testi olmalı. Yalnızca özellik eklemiş görünmek için yüzeysel mekanik eklenmez.

## 2. Sabit kararlar (kullanıcı)
1. V0.9 tek sürümdür. Kod modüler yazılır (§25); oynanabilir ara derlemeler test için paylaşılabilir.
2. İç siyaset bütün ülkelerde tam çalışır; motor ortak, ülkeler veriyle farklılaşır.
3. İstihbarat önemlidir; sis bütün arayüzlerde geçerlidir.
4. Batı Avrupa'da darbe mümkündür ama yalnızca mekanikler koşulu oluşturursa.
5. Darbe ve devrimin sonucu ve sonrası iç dinamiklere bağlıdır; yönetimi değiştirmek kontrol etmek değildir.
6. "Milliyetçi-solcu" ayrı bir yönetim türüdür.
7. Bölgesel savaşlar olur ve toprak değiştirebilir; toprak değişikliğinin sonuçları vardır.
8. 46 ülke için özel bölgesel gündem; bölgesel güç statüsü dinamiktir.
9. Dünya iki kutba mahkûm değildir.
10. Yeni sistem yeni mikro yönetim yükü getirmez.
11. Eski kayıtlar V0.9'a taşınmaz; V0.8.x kaydı yüklenirse oyun çökmez, dosya değiştirilmez, anlaşılır mesaj verilir.
12. Önceki kararlar geçerlidir: emoji ve altın renk yok; aşırı modern kart tasarımı ve yapay görsel kalabalık yok; sade atlas görünümü korunur; tek çevrimdışı HTML, harici ağ yok; deterministik RNG; ikili gerçekçilik ayarı yok; oyuncu ekranlarında resmî/gerçek ikili sayı yok; bakan farkları yalnızca öneri ve güven düzeyinde görünür (§16); dış maliyetler bütçede görünür; gerçekçi ama aşırı Sovyet deneyimi yaşatmayan bir oyun.
13. V0.8.8'de düzgün çalışan mekanikler gereksiz yere yeniden yazılmaz.

## 3. Neden: bugünkü sorunlar
- Ülkelerin iç siyaseti tek bir "sol" sayısına ve istikrara indirgenmiş; müdahaleler bu sayıları oynatan düğmeler.
- Ülkeler arası ilişki yalnızca seyrek bir düşmanlık listesi (`s.pairs`, başlangıçta 23 çift).
- İdeoloji ile dış yönelim aynı sayı (`ideo`); sosyalist = Moskova'ya yakın varsayılıyor.
- Tıklama sayısı ödüllendiriliyor: 675 sömürge desteği, 179 "Washington ortağımıza göz dikti" kararı.
- Veri bütünlüğü bozuluyor: sol 3,08'e, güven 188'e, ideoloji 2,5'e çıkabiliyor.
- Savunma paktları sömürge ve iç savaşlara otomatik giriyor.
- Rejim değişikliği ittifakı değiştirmiyor; yeni rejimin türünü gizli bir sayaç belirliyor.
- Yabancı ekonomiler sabite yakın hızla büyüyor; bilimsel düzey üretime hemen yansıyor; yatırım neredeyse etkisiz.
- Liderlik gücü 100'e ulaşınca iç siyaset donuyor.
- Birçok modülde SSCB'nin her anlaşmanın tarafı olduğu varsayılıyor (§22.2).

---

## 4. Katman A — Zemin düzeltmeleri
### 4.1 Savaşlar ve ittifaklar
- Savunma paktı yalnızca kapsamındaki saldırıda otomatik devreye girer: üyenin ana toprağına, anlaşmanın coğrafi kapsamı içinde, devletlerarası saldırı. Diğer durumlar §18.3.
- Bitmiş savaşa bağlı erken uyarı önerileri kendiliğinden düşer.

### 4.2 Statüler
Ayrıntı §17. Özet: anlaşmadaki statü maddesi doğrudan teklifle aynı kurallarla değerlenir; birbirine karşı bağlayıcı savunma yükümlülükleri tutarlılık denetiminden geçer; statü koşullara bağlıdır ve yeniden değerlendirilir.

### 4.3 Denge (özet; ayrıntılar ilgili bölümlerde)
- ABD büyümesinin blok payına duyarlılığı azalır; ABD'nin kendi büyüme ivmesi olur (§13.3).
- ABD biliminin kendi ivmesi olur: bilgisayar, tıp, tarım ve sanayide tarihsel başlangıç üstünlüğü ve SSCB'den bağımsız bir hız.
- Yatırım ve teknolojik yaygınlaşma (§13.4), teçhizat (§13.6), borç (§13.7), geç oyun kaynakları (§13.8).
- Liderlik gücü ve iç rekabet: §16.
- Bilim projesi havuzu genişler (1970–2020 projeleri; içerik 2020'ye kadar tükenmemeli).

### 4.4 Görünürlük ve teknik
- Oynanış günlüğü: boş satırlar düzelir; eylem satırları hedef ülkeyi yazar; yıllık özete seçili ülke durumları.
- Türkçe ek uyumu: ekleri ünlü ve ünsüz uyumuna göre üreten tek bir yardımcı ("Kıbrıs'ta", "Fas'ta", "Çad'da").
- `CW.fmt` aylık döngüden çıkar; metin gösterilirken üretilir.
- Yabancı liderlerin görev ve halefiyet kayıtları: her ülkede lider geçmişi; hükümet değişikliği güç odaklarından türetilir.

## 5. Üç siyasi eksen
Her ülke ve her güç odağı üç bağımsız eksende konumlanır. İdeolojik benzerlik güveni artırır ama dış yönelimi belirlemez.

| Eksen | Değer | Anlamı |
|---|---|---|
| Ekonomik ideoloji `eco` | −1 … +1 | serbest piyasa (−1), karma (−0,3…0,3), devletçi (0,3…0,7), merkezî planlama (+0,7…+1) |
| Dış yönelim | kutuplara yakınlık | ABD, SSCB ve ortaya çıkan diğer kutuplara yakınlık; tarafsızlık, hiçbir kutba yakın olmamak |
| Egemenlik `sov` | 0 … 1 | bütünleşmeye açıklık (0) … bağımsız dış politika isteği ve yabancı müdahaleye hassasiyet (1) |

- Dış yönelim kutup başına ayrı sayı tutmaz; ülkenin her kutupla ikili ilişkisinden (§6) türetilir. Yeni bir kutup ortaya çıktığında veri yapısı değişmez.
- Bugünkü `ideo` alanı `eco` ile değiştirilir; `CW.orient` ABD–SSCB yönelimini türeten geriye dönük yardımcı olarak kalır.
- Yüksek egemenlik uydu ve bağımlı statüye direnir; üslere ve yabancı operasyonlara sert tepki verir.
- Örnekler: Yugoslavya sosyalist ve bağımsız; Çin sosyalist ve SSCB'nin rakibi olabilir; Mısır devletçi-milliyetçi ve Washington'a yaklaşabilir; Hindistan SSCB ile ekonomik işbirliği yapıp askerî bakımdan bağlantısız kalabilir; Fransa kapitalist ve ABD nüfuzuna karşı olabilir; Türkiye Moskova'ya yaklaşırken ulusal çıkarından vazgeçmeyebilir.

### 5.1 Kutuplar
- Kutup: geniş etki alanı ve bağımsız dış politikası olan güç. Başlangıçta ABD ve SSCB.
- Bir ülke güç puanı (§10.1) yüksek, egemenliği yüksek ve kendi etki alanı oluştuğunda kutup olur; koşullar kaybolursa kutupluğu düşer.
- Adaylar (liste değil, örnek): Çin, bağımsız sosyalist Fransa ya da Avrupa, Hindistan, Japonya (geç dönem ekonomik), Brezilya.
- Harita "Nüfuz alanları" katmanı kutupları ayrı renklerle gösterir.

## 6. Katman B — Ülkeler arası ilişkiler
### 6.1 İlişki kaydı
| Alan | Yön | Saklanır mı | Kaynak |
|---|---|---|---|
| Düşmanlık (tarihsel ve güncel) | simetrik | evet | bugünkü `s.pairs` taşınır |
| Toprak anlaşmazlığı | simetrik | evet (liste) | `s.disputes` genişler |
| Ticaret yoğunluğu | simetrik | evet | anlaşmalar ve ekonomik büyüklük |
| Askerî ittifak ve güvenlik yükümlülüğü | yönlü | anlaşmalardan türetilir | anlaşmalar, kuruluşlar |
| Güven | yönlü | evet | hafıza, ideolojik yakınlık, kuruluşlar, anlaşmalar, tehdit |
| Ekonomik bağımlılık | yönlü | evet | ticaret payı, kritik ithalat, kredi, yardım |
| Silah ve teknoloji tedarik bağımlılığı | yönlü | evet | silah satışları, teknoloji anlaşmaları |
| Tehdit algısı | yönlü | türetilir | askerî denge, düşmanlık, yakınlık, büyüklük farkı |
| Siyasi nüfuz | yönlü | türetilir | güven + bağımlılık + iç güç odaklarındaki yakınlık |

- Bütün ilişkiler tek bir dostluk puanına indirgenmez; düşmanlık, ticaret ve güven birbirinden bağımsız değişebilir.
- Bugünkü `s.rel[cid].SU/USA` alanları bu yapının SSCB ve ABD çiftleri olur (geriye dönük yardımcılar korunur).

### 6.2 İzlenen çiftler
- Hedef ~2.000 çift; katı üst sınır yok.
- Başlangıçta: komşular, tarihsel rakipler, büyük ticaret ortakları, aynı kuruluş üyeleri, eski sömürgeci–sömürge, bölgesel güç–etki alanı, kutuplarla bütün ülkeler.
- Dinamik oluşturma: savaş, anlaşma, ittifak, kriz, yeni bağımsızlık ya da bölgesel güç ortaya çıktığında gerekli çift anında açılır.
- Uyku: uzun süre etkisiz kalan çiftler seyrek güncellenir (ör. 12 ayda bir), silinmez.

### 6.3 Güncelleme
- Rutin: aylık dilimler, önem sırasına göre.
- Anında (aynı ay): savaş ilanı, barış, rejim değişikliği, ittifaka katılma veya ayrılma, önemli ekonomik anlaşma, toprak değişikliği, büyük diplomatik kriz. İlgili çiftler ve etkilenen üçüncü taraflar güncellenir.

### 6.4 Üçüncü taraf diplomasisi
- SSCB taraf olmadan da ülkeler anlaşma yapabilir: ticaret, kredi, yardım, silah, güvenlik garantisi, saldırmazlık, kuruluş kurma.
- Her anlaşma maddesinin sonucu veren, alan, yararlanan ve yükümlülük üstlenen taraflara göre uygulanır (§22.2).

### 6.5 "Düşmanımın dostu"
- Bir ülkeye yapılan yardım, silah, anlaşma, statü değişikliği ve gizli destek o ülkenin rakiplerinin hafızasına yazılır; bütün aktörler için.
- Eylem önizlemesi rakiplerdeki bedeli gösterir (sise tabi).

### 6.6 Silahlanma ve güvenlik ikilemi
- Ülkelerin askerî gücü komşularının tehdidine göre büyür ya da küçülür.
- Silah tedarikçisi tedarik bağımlılığı üretir.

## 7. Katman C — İç siyaset
### 7.1 Güç odakları: ortak motor, ülkeye özgü profil
- Her ülkede 4–6 güç odağı. Odağın türü davranışını belirler.
- Türler: ordu, güvenlik kurumları, parti bürokrasisi, ideolojik/devrimci kadrolar, ekonomik reformcular, sol hareketler ve sendikalar, milliyetçiler, dinî çevreler, monarşi yanlıları, iş dünyası, toprak sahipleri ve kırsal güçler, kent orta sınıfı, öğrenciler ve aydınlar, bölgesel ve etnik hareketler.
- Milliyetçilik ve dinî hareketler ayrı türdür; bir ülkede birleşik, başka bir ülkede karşıt olabilir.
- Ülke profilleri veridir. Örnekler:
  - Türkiye: ordu ve laik bürokrasi; muhafazakâr ve dinî çevreler; milliyetçi hareketler; sol hareketler ve sendikalar; iş dünyası ve şehirli orta sınıf.
  - İran: monarşi yanlıları; dinî çevreler; ordu; milliyetçiler; sol hareketler; çarşı ve iş dünyası.
  - Fransa: ordu ve güvenlik kurumları; komünist hareketler ve sendikalar; Gaullist ve milliyetçi çevreler; iş dünyası; öğrenciler ve aydınlar.
  - Çin: parti bürokrasisi; devrimci ve ideolojik kadrolar; ordu; ekonomik reformcular; bölgesel ve yerel yönetimler.
  - Hindistan: ulusal siyasi hareket; bölgesel ve etnik hareketler; kırsal nüfus ve toprak sahipleri; sanayi ve ticaret çevreleri; sol hareketler.
- 46 gündem ülkesinin ayrıntılı profili olur; diğerleri yönetim türü, bölge ve gelir düzeyine göre şablon profil alır. Şablon profil de aynı motorla tam çalışır.
- Tarihsel, ekonomik, kültürel ve kurumsal yapı başlangıç değerlerini ve davranış katsayılarını gerçekten değiştirir; aynı rakamlar farklı isimlerle verilmez.

### 7.2 Odak değerleri
| Değer | Aralık | Anlamı |
|---|---|---|
| Toplumsal destek | 0–1 | nüfus içindeki ağırlığı; ülkedeki odakların toplamı 1 |
| Örgütlenme | 0–1 | parti, sendika, ağ; eyleme dönüştürme gücü |
| Kurumsal güç | 0–1 | devlet içindeki etkisi |
| Memnuniyet | 0–1 | mevcut yönetimden |
| Eksen konumu | eco, kutup eğilimi, sov | odağın üç eksendeki tercihi |

- Etkili siyasi güç = destek, örgütlenme ve kurumsal gücün birleşimi; üçü ayrı tutulur. Hoşnutsuzluk ile örgütlenme farklı sonuç üretir.
- Ülke başına yaklaşık 40 sayı.
- Bugünkü `left` ve `cp` sol odaklardan türetilir; geriye dönük yardımcılar korunur.

### 7.3 Hükümet koalisyonu, meşruiyet, istikrar, dış politika
- Hükümet bir ya da birkaç odağa dayanır.
- Meşruiyet: seçim, tanınma, gelenek, performans ve baskıdan oluşan ayrı bir değer.
- İstikrar = koalisyonun etkili gücü ve memnuniyeti + meşruiyet − dışarıdaki güçlü ve memnuniyetsiz odakların etkili gücü − savaş, kriz ve ekonomi etkileri.
- Dış politika gündemi koalisyondan ve üç eksenden çıkar.

### 7.4 Yönetim türleri
Demokrasi, monarşi, askerî yönetim, sağ otoriter, milliyetçi-solcu, sosyalist (tek parti), dinî-milliyetçi, sömürge.
- Yönetim türü ekonomik ideolojiyi, dış yönelimi, ittifakları ya da Bağlantısızlar üyeliğini belirlemez; olasılıklarını etkiler.
- Milliyetçi-solcu: tipik olarak devletçi ekonomi ve yüksek egemenlik; uydu olamaz; zamanla sosyalistleşebilir ya da Batı'ya dönebilir. Bağlantısızlar üyeliği ve askerî ittifakları kendi güvenlik yükümlülüklerinden ve tercihinden çıkar.

### 7.5 Rejim değişikliği
- Yollar: seçim, darbe, devrim (kitle hareketi), iç savaş, dış müdahale.
- Sonucu eylemi yapan odak(lar) ve diğer odakların tepkisi belirler: sol güçlü ve örgütlüyse sosyalist; milliyetçiler öndeyse milliyetçi-solcu; ordu yalnız kalırsa cunta; iş dünyası ve orta sınıf öndeyse liberal ya da muhafazakâr yönetim; dinî çevreler öndeyse dinî-milliyetçi yönetim. Güçlü sol yoksa sosyalist rejim çıkmaz.
- Dış destek olasılığı artırır, sonucu belirlemez.
- Seçimde yazı-tura yerine odakların etkili gücüyle artan olasılık; sıradaki seçim tarihi görünür.
- Yönetim değişince ülkenin ekonomik ve ulusal çıkarları sıfırlanmaz: ticaret bağları, toprak anlaşmazlıkları, tarihsel rakiplikler ve bölgesel gündem sürer; yalnızca koalisyonun ağırlıkları değişir.
- Aynı anda birden fazla ülke siyasi kriz yaşayabilir.

### 7.6 Geçiş dönemi
Otomatik geri sayım değildir; süresi ve sonucu açıktır. Her ay bir "kurumsallaşma" değeri artar ya da azalır.

Belirleyenler: halk desteği, siyasi meşruiyet, ordunun tutumu, devlet kurumlarının sadakati, ekonomik durum, uluslararası tanınma, süren savaşlar, eski rejimin gücü, dış ekonomik ve diplomatik destek, yeni yönetim içindeki anlaşmazlıklar.

Olası sonuçlar: kalıcılık; ılımlı koalisyon; eski rejimin dönüşü; yeni askerî yönetim; uzun süreli istikrarsızlık; iç savaş; ideolojik çizgiden uzaklaşma.

### 7.7 Rejim değişikliği ≠ kontrol
- SSCB'nin desteklediği değişiklik ülkeyi otomatik müttefik yapmaz.
- Örnek, sosyalist Fransa: NATO üyeliğini yeniden değerlendirebilir; nükleer gücünü koruyabilir; Afrika çıkarlarını sürdürebilir; bağımsız bir sosyalist güç merkezi kurabilir; Moskova ile ekonomik işbirliği yaparken bağımsız kalabilir; zamanla SSCB'nin ideolojik rakibi olabilir.
- Her yükümlülüğün kendi geçişi vardır: ittifak üyeliği (gözden geçirme 6–18 ay; askerî kanattan çekilme, tam ayrılma ya da kalma), yabancı üsler (bildirim ve 12–36 aylık takvim), ticaret (kademeli yön değişimi), savaş katılımları (çekilme takvimi ya da sürdürme), diğer yükümlülükler (yeniden müzakere).
- Yönetim değişikliği ilişkilerde kalıcı bir "rejim değişikliği" kaydı bırakır.

### 7.8 Savaş yorgunluğu
Uzun süren savaş kayıp, askere alma ve bütçe yükü üzerinden memnuniyetsizlik biriktirir; sol, öğrenciler ve aydınlar radikalleşir ve örgütlenir; ordu bölünebilir; ekonomi yavaşlar.

### 7.9 Bağımsızlık ve yeni devletler
- Yeni devletin karakterini bağımsızlık hareketinin odakları belirler: SSCB desteğiyle silahlı mücadele ve güçlü sol → sosyalist; destek var, barışçıl bağımsızlık → milliyetçi-solcu; destek yok → Batı yanlısı ya da tarafsız.
- Yeni devlet yüksek egemenlikle doğar; SSCB'ye otomatik bağlı olmaz.

### 7.10 Sovyet bloku
- Uydularda da güç odakları vardır. Reform hareketleri (Polonya 1956 ve 1980, Macaristan 1956, Prag 1968) odakların dengesinden doğar.
- Seçenekler: tolere et, baskı uygula, müdahale et; hangisinin işe yarayacağını odaklar ve egemenlik hassasiyeti belirler.

## 8. Katman D — İstihbarat
### 8.1 Rezidentüralar
- Her ülkede bir KGB istasyonu: yok, küçük, orta, güçlü. Kurmak zaman (6–24 ay), para ve devlet aygıtı kapasitesi ister; büyükelçiliği olmayan ülkede kurulamaz ya da zayıf kalır.
- Karşı istihbarat istasyonu çökertebilir (1971 İngiltere örneği).
- Bugünkü küresel ajan ağı ve 7 öncelikli hedef bu sisteme dönüşür.

### 8.2 Kademeli sis
| İstasyon | Görülen |
|---|---|
| Yok | kamuya açık bilgi: yönetim türü, hükümet ve lider, resmî seçim sonuçları, kamuya açık protestolar, resmî açıklamalar, açık diplomatik ilişkiler. Gizli güç dengeleri ve yabancı istihbarat faaliyeti görünmez. |
| Küçük | siyasi huzursuzluğa genel değerlendirme; bazı odakların geniş aralıklı tahmini; düşük–orta güvenli raporlar |
| Orta | odakların ayrıntılı tahmini; koalisyon içi anlaşmazlıklar; ordunun tahminî tutumu; yabancı faaliyetin bir kısmı; daha güvenilir fırsat ve risk değerlendirmeleri |
| Güçlü | dar aralıklar; yüksek güvenilirlik; hükümet içi dengeler; önemli gizli faaliyetler; krizlerin erken tespiti. Geleceği kesin bilmez. |

Aralık genişliği simülasyondan türetilir: istasyon düzeyi, ülkenin kapalılığı, karşı istihbaratın gücü, bilgi toplama programı. KGB başkanının etkisi §16.3'te tanımlıdır.

### 8.3 Bilginin eskimesi
Her tahmin bir rapor anına bağlıdır. İstasyon kapanırsa eski bilgi kaybolmaz: son güvenilir raporun tarihi gösterilir, güven düzeyi zamanla düşer, aralık genişler ("Bu değerlendirme 14 ay önce hazırlanmıştır; güncelliği düşüktür").

### 8.4 "Bilinen dünya" katmanı
- Yabancı ülkeler hakkında bütün ekranlar tek bir katmandan okur: ülke dosyası, erken uyarı, diplomatik önizlemeler, savaş odası, bakan önerileri, istihbarat ekranı, risk haritaları, ülkeler arası ilişkiler, olay açıklamaları, tarih kitabı (oyun sürerken).
- Ülke dosyasında gizli olan bilgi başka bir ekranda kesin rakamla görünmez. Tahmin ve uyarı sistemleri oyuncunun erişebildiği bilgiden hareket eder.
- Determinizm: tahmin gürültüsü oyunun RNG akışını kullanmaz; ülke, alan ve rapor anından türetilen sabit bir karmayla üretilir. Arayüzü açıp kapatmak tahmini değiştirmez.
- SSCB'nin kendi verileri sise tabi değildir. Sovyet bloku ülkeleri güvenlik servisleriyle işbirliği nedeniyle güçlü istasyon sayılır; egemenliği yüksek blok ülkeleri (ör. Yugoslavya, Arnavutluk, ayrılık sonrası Çin) istisna.

## 9. İstihbarat programları ve otomasyon
### 9.1 İlke
Oyuncu KGB'ye politika verir; KGB rutin işi kendisi planlar. Önemli gelişmeler aylık ya da üç aylık raporlarda birleşir.

### 9.2 Bölgesel öncelikler
Bölgeler: Batı Avrupa, Doğu Avrupa, Orta Doğu, Asya, Afrika, Latin Amerika, Kuzey Amerika. Her biri için öncelik (düşük / orta / yüksek) ve odak (bilgi toplama; bağımsızlık hareketlerini izleme ve destekleme; dost yönetimlerin korunması; siyasi gelişmelerin izlenmesi; etki operasyonları; mevcut ağların korunması).

### 9.3 Yetki sınırları
Oyuncunun belirlediği: aylık toplam bütçe, bölgesel öncelikler, izin verilen faaliyet kategorileri, kabul edilen siyasi risk düzeyi, onay gerektiren işlemler.
- Varsayılan otomatik: bilgi toplama, istasyon bakımı, mevcut programların sürdürülmesi.
- Her zaman oyuncu onayı: darbe, kompromat, gerilla eğitimi, seçim müdahalesi, NATO ülkesinde yüksek riskli operasyon, ciddi uluslararası kriz riski taşıyan işlem, büyük bütçe değişikliği.
- Otomasyon bütçe ve yetkiyi aşmaz.

### 9.4 Programlar
- Aynı ülkede aynı türden mükerrer program açılamaz; farklı programlar kapasite ve bütçe dahilinde birlikte yürür.
- Her program: başlangıç tarihi, hedef, öncelik, düzey, aylık maliyet, ilerleme, kullanılan kapasite, risk düzeyi, son değerlendirme; durdurma ve azaltma seçenekleri.
- Getiri azalır; ifşa riski düzey ve süreyle artar.

| Program | Gerekli istasyon | Hedef | Etki |
|---|---|---|---|
| Bilgi toplama | küçük | — | aralıkları daraltır, raporları sıklaştırır |
| Siyasi gelişmeleri izleme | küçük | — | fırsat ve riskleri erken gösterir |
| Parti ve hareket finansmanı | küçük | bir odak | örgütlenme ve seçim gücü |
| Sendika ve grev desteği | küçük | sol, orta sınıf | istikrar düşer, sol radikalleşir; savaş yorgunluğunda çok etkili |
| Basın ve propaganda | küçük | orta sınıf, öğrenciler | kamuoyu, Sovyet modelinin çekiciliği, ABD'ye güven |
| Bağımsızlık hareketine destek | küçük | sömürge | bağımsızlığı hızlandırır, hareketin karakterini belirler |
| Güvenlik servisi eğitimi | küçük | dost rejim | CIA darbelerine ve karşı darbeye direnç |
| Seçim müdahalesi | orta | seçmen | seçimden önceki aylarda; pahalı, ifşa riski yüksek |
| Subay ağı | orta | ordu | yavaş (5 yıl üstü); darbeyi mümkün kılan asıl araç |
| Kompromat ve dezenformasyon | orta | lider ya da koalisyon | hükümeti skandalla düşürebilir |
| Gerilla eğitimi ve silah | orta | sol ya da bağımsızlık hareketi | iç savaş yolu; geri tepebilir |
| Darbe (tek seferlik operasyon) | güçlü | ordu | subay ağı ve fırsat penceresi gerektirir |

- Bugünkü "sol hareketlere gizli finansman", "darbe/devrim desteği", "bağımsızlık hareketini destekle" ve "ajan ağını genişlet" düğmeleri kaldırılır.
- Bir programın hedef ülkesinin ya da sömürgecinin hafızasına ayda en çok bir, sınırlı kayıt yazılır.
- Maliyet bütçede "dış operasyonlar" satırında görünür (§25 ortak muhasebe).

### 9.5 Fırsat pencereleri
Ekonomik kriz, savaş yorgunluğu, yaklaşan seçim, lider ölümü, skandal ve kıtlık operasyonların etkisini katlar. Erken uyarı bunları "fırsat" olarak gösterir; sise tabidir.

### 9.6 CIA ve diğer servisler
- ABD aynı programları yürütür; hedefini kendi çıkar hesabıyla seçer. Bölgesel güçlerin servisleri (ör. İsrail, Mısır, Güney Afrika, Küba) kendi bölgelerinde sınırlı programlar yürütür.
- Oyuncu bunları istasyonu ölçüsünde görür. Karşı hamleler: hükümeti uyarmak, güvenlik servisini eğitmek, ifşa etmek, karşı istihbarat.
- Bugünkü dağınık parçalar (`usBacked`, `subv`, ABD gizli operasyonu olayı, partiyi yasaklatma) bu sisteme bağlanır.

### 9.7 Bedeller ve geri tepme
- İfşa: hedef ülkenin hafızası, dünyadaki müdahale sicili, ABD ile gerginlik, BM ve Bağlantısızlarda itibar; egemenliği yüksek ülkelerde daha ağır.
- Moskova'da hizipler: güvenlik ve sertlik yanlıları operasyonları sever, reformcular sevmez.
- Kurulan rejim bağımsızlaşabilir; eğitilen gerillalar sonradan sorun çıkarabilir.
- Bir NATO ülkesinde darbe büyük bir Batı krizi başlatır.

## 10. Bölgesel güçler
### 10.1 Dinamik güç statüsü
- Güç puanı: ekonomik büyüklük, nüfus, teknoloji, askerî güç, siyasi istikrar, diplomatik ilişkiler, bölgesel ticaret, uluslararası itibar.
- Bölgesel güç statüsü bölgedeki göreli puandan çıkar; kazanılır ve kaybedilir.
- 46 ülkelik liste özel gündemlerin başlangıç kümesidir; bölgesel güç olabilecek ülkelerin kesin listesi değildir. Listede olmayan ülke bölgesel güç olursa şablon gündem alır.
- 1953'te hepsi aynı düzeyde değildir.

### 10.2 Eylemler
Bölgesel güçler birbirlerine ve küçük ülkelere ekonomik yardım, ticaret, silah, güvenlik garantisi ve diplomatik işbirliği önerir; etki alanı kurar; SSCB, ABD ve birbirleriyle yarışır. Ülke henüz yoksa gündem bağımsızlıkla devreye girer.

### 10.3 Gündem listesi (46 ülke)
Gündem yönetim koalisyonuyla değişir. Tarihî kancalar koşul ve olasılık penceresidir (§15).

| Bölge | Ülke | Gündem | Başlıca rakipler | Tarihî kancalar (koşullu) |
|---|---|---|---|---|
| Avrupa | Fransa | Bağımsız güç, Afrika'daki eski sömürgeler, kendi nükleer gücü | İngiltere, ABD (rekabet) | NATO askerî kanadından çıkış, Afrika müdahaleleri |
| Avrupa | İngiltere | Commonwealth, Süveyş doğusu, ABD ile özel ilişki | Fransa | Süveyş doğusundan çekilme, Rodezya |
| Avrupa | Batı Almanya | Yeniden birleşme, güvenlik, ticaret | Doğu Almanya | Doğu politikası |
| Avrupa | İtalya | Avrupa siyaseti, Akdeniz, güçlü sol, sanayi | — | Komünistlerle "tarihî uzlaşma", sol ve sağ terör |
| Avrupa | İspanya | Akdeniz, rejimin geleceği, Avrupa'ya bütünleşme | Fas, İngiltere (Cebelitarık) | Franco sonrası geçiş |
| Avrupa | Portekiz | Afrika sömürgeleri, rejimin sürekliliği | sömürge hareketleri | Karanfil Devrimi |
| Avrupa | Yunanistan | Türkiye, Kıbrıs, Balkanlar | Türkiye | Albaylar cuntası, Kıbrıs krizi |
| Avrupa | Yugoslavya | Bağlantısızlar önderliği, bağımsızlık | Arnavutluk | Tito sonrası ayrışma |
| Avrupa | Polonya | Doğu Bloku içinde özerklik, ekonomi | Batı Almanya (sınır) | 1956 Ekim, 1970 ve 1980 işçi hareketleri |
| Kuzey Amerika | Kanada | NATO, ABD ile ilişki, tahıl ve enerji, bağımsız dış politika | — | Quebec, bağımsız dış politika dönemleri |
| Orta Doğu | Mısır | Arap birliği, Süveyş, kalkınma | İsrail, Suudi Arabistan | Birleşik Arap Cumhuriyeti, Yemen iç savaşı |
| Orta Doğu | İsrail | Güvenlik, toprak, nükleer belirsizlik | Mısır, Suriye, Ürdün | Önleyici savaş, işgal edilen topraklar |
| Orta Doğu | Suudi Arabistan | Monarşilerin korunması, petrol | Mısır (Nasır dönemi), İran | Yemen'de Mısır'a karşı, petrol ambargosu |
| Orta Doğu | İran | Bölgesel jandarma, Körfez | Irak | Şattülarap, devrim |
| Orta Doğu | Irak | Arap birliğinde liderlik, Körfez | İran, Kuveyt | Kürt sorunu, Kuveyt iddiası |
| Orta Doğu | Suriye | Golan, Lübnan üzerinde etki | İsrail, Irak | Lübnan müdahalesi |
| Orta Doğu | Türkiye | Güvenlik, Kıbrıs, Boğazlar | Yunanistan, Suriye | Kıbrıs çıkarması, darbeler |
| Asya | Çin | Kendi kutbu, Asya'da önderlik | Hindistan, Vietnam (geç), SSCB | Kültür Devrimi, ABD ile yakınlaşma |
| Asya | Hindistan | Bağlantısızlar, Güney Asya'da üstünlük | Pakistan, Çin | 1962 Çin savaşı, 1971 Bangladeş |
| Asya | Pakistan | Keşmir, ABD ve Çin ile ittifak | Hindistan, Afganistan | 1965 ve 1971 savaşları |
| Asya | Afganistan | Tarafsızlık, Puştunistan | Pakistan | 1973 Davud darbesi, 1978 Saur devrimi |
| Asya | Endonezya | Bölgesel önderlik, Bağlantısızlar | Malezya | Konfrontasi, 1965 olayları |
| Asya | Malezya | Güneydoğu Asya güvenliği, ticaret | Endonezya | Singapur'un ayrılması |
| Asya | Japonya | Ticaret, Kuril adaları | Çin, SSCB | Ekonomik yükseliş |
| Asya | Güney Kore | ABD güvencesi, sanayileşme | Kuzey Kore | 1961 darbesi, hızlı sanayileşme |
| Asya | Tayvan | Çin ile rekabet, ABD ilişkisi, teknoloji | Çin | BM koltuğunun kaybı |
| Asya | Kuzey Vietnam | Birleşme, Laos ve Kamboçya | Güney Vietnam, Çin (geç) | Birleşme savaşı, Kamboçya |
| Asya | Kuzey Kore | Birleşme, rejimin sürekliliği | Güney Kore | Sınır kışkırtmaları |
| Pasifik | Avustralya | Pasifik güvenliği, Asya siyaseti, Commonwealth | Endonezya (sınırlı) | ANZUS, Vietnam'a asker |
| Afrika | Güney Afrika | Beyaz azınlık yönetimi, Namibya | cephe ülkeleri | Angola müdahalesi |
| Afrika | Nijerya | Batı Afrika önderliği, birlik | bölücü hareketler | Biafra savaşı |
| Afrika | Etiyopya | Toprak bütünlüğü, Eritre | Somali | Ogaden savaşı |
| Afrika | Somali | Büyük Somali, Afrika Boynuzu | Etiyopya, Kenya | Ogaden, büyük güç değişimi |
| Afrika | Cezayir | Devrimci önderlik, Batı Sahra | Fas | Polisario desteği |
| Afrika | Fas | Batı Sahra, monarşinin sürekliliği | Cezayir | Kum Savaşı, Yeşil Yürüyüş |
| Afrika | Libya | Pan-Arabizm, Sahel'de etki | Mısır (geç), Çad | Çad müdahalesi |
| Afrika | Gana | Pan-Afrikanizm | Fildişi Sahili | Afrika birliği girişimleri |
| Afrika | Kongo | Orta Afrika, doğal kaynaklar, birlik | bölücü hareketler | Kongo krizi, Katanga |
| Afrika | Angola | Bağımsızlık, iç rekabet, Güney Afrika | Güney Afrika, Zaire | Üç hareketli bağımsızlık ve iç savaş |
| Latin Amerika | Küba | Devrim ihracı, ABD'ye karşı varlık | ABD | Afrika'ya asker |
| Latin Amerika | Brezilya | Bölgesel güç, kalkınma | Arjantin | Askerî yönetim |
| Latin Amerika | Arjantin | Falkland, bölgesel prestij | İngiltere, Şili, Brezilya | Falkland savaşı, Beagle krizi |
| Latin Amerika | Meksika | Bağımsız dış politika | ABD (sınırlı) | Devrimci hareketlere sempati |
| Latin Amerika | Şili | Bakır, siyasi dönüşüm | Arjantin, Peru | Allende, 1973 darbesi |
| Latin Amerika | Venezuela | Petrol, OPEC, bölgesel önderlik | Kolombiya, Guyana | OPEC'in kuruluşu, petrol devletleştirme |
| Latin Amerika | Kolombiya | Bölgesel güvenlik, iç çatışma | Venezuela | Gerilla hareketleri |

## 11. Büyük güçlerin savaşlara katılımı
### 11.1 Düzeyler
1. Diplomatik destek
2. Ekonomik destek
3. Silah ve malzeme yardımı
4. Askerî danışmanlık
5. Sınırlı askerî müdahale
6. Doğrudan savaşa katılım

Güçler katılım düzeyini savaşın gidişatına göre değiştirir. Bugünkü SSCB destek düzeyleri bu ölçeğe taşınır.

### 11.2 Karar etkenleri
Stratejik önem, güvenlik garantileri, ekonomik çıkarlar, rakip gücün faaliyeti, tahminî maliyet, başarı ihtimali, lojistik, iç kamuoyu, süren savaşlar, savaş deneyimi, nükleer tırmanma riski, hükümetin yaklaşımı. Eşik yüksek ama sabit değil; Kore ve Vietnam tipi müdahaleler mümkün; her küçük sömürge savaşına doğrudan katılım yok.

### 11.3 Savaş deneyimi
Her müdahale edebilen gücün savaş deneyimi kaydı: ağır başarısızlık isteksizlik (Vietnam sendromu); başarı şahin politikaları ve ordunun siyasi gücünü artırır. SSCB için Moskova'daki hizipleri ve Prezidyum'un savaş kararlarına desteğini etkiler.

## 12. Yaşayan uluslararası kuruluşlar
### 12.1 Ortak motor
Her kuruluşun gündemi olur: maddeler doğar, üyeler çıkarlarına göre tutum alır, karar, anlaşmazlık ya da liderlik mücadelesi çıkar; sonuç uyumu, üyeliği ve somut etkileri (bütçe, ticaret, fiyat, yaptırım) değiştirir. SSCB üye olduğu kuruluşlarda tutum alır, lider olduklarında gündem önerebilir. Gündemler 3–6 ayda bir.

### 12.2 Kuruluşlar
- NATO: savunma harcaması paylaşımı, ABD liderliğine itiraz, ortak askerî politika, üslerin geleceği, üyeler arası anlaşmazlıklar, askerî ve siyasi üyeliğin ayrışması.
- Varşova Paktı: ortak komuta, özerklik talepleri, müdahale kararları.
- COMECON: uzmanlaşma, ortak yatırımlar, enerji fiyatları, ticaret müzakereleri, zengin–fakir üye aktarımı, Moskova'nın hâkimiyetine itiraz.
- Bağlantısızlar: bağımsız dış politika, liderlik rekabeti, büyük güç müdahalelerine ortak tepki, ortak ekonomik girişimler, farklı yönelimler. Üyelik yönetim türünden değil güvenlik yükümlülükleri ve tercihten çıkar.
- Birleşmiş Milletler: önemli oylamalar, arabuluculuk, barış görüşmeleri, yaptırımlar, gözlemci ve barışı koruma, itibarı etkileyen kararlar.
- OPEC: ortak petrol politikası, üretim anlaşmazlıkları, üyelerin ihtiyaçları, fiyatlar, koşullu ambargolar, tüketicilerin alternatif enerji politikaları.
- AET ve Avrupa bütünleşmesi: ticari bütünleşme, ortak çıkarlar, üyelik müzakereleri, anlaşmazlıklar, Avrupa'nın bağımsızlığı.

### 12.3 Yeni kuruluşlar
Koşullar oluşursa kurulur (zorunlu değil): bağımsız Avrupa savunma örgütü, Akdeniz ekonomik işbirliği, Güney Asya ekonomik birliği, Latin Amerika ortak pazarı, Afrika bölgesel güvenlik örgütü, bağımsız sosyalist devletler ekonomik birliği. Şablonlar veridir; kuruluşlar dağılabilir de.

## 13. Ekonomi ve uzun vadeli sonuçlar
### 13.1 Nüfuz alanını korumanın maliyeti
- Maliyet müttefik sayısından değil, her müttefikin somut durumundan doğar: ekonomik yardım beklentisi (krizdeki bağımlı müttefik ister, kendine yeten ortak istemez), güvenlik garantilerinin gerektirdiği askerî taahhüt, ticaret ayrıcalıkları, askerî danışmanlık, diplomatik krizler, müttefiklerin kendi aralarındaki anlaşmazlıklar, devlet aygıtı yükü, küresel itibar.
- Başarılı ilişkiler kazanç da getirir: hammadde, pazar, döviz, üs, oy desteği.
- Sayıya bağlı yapay ceza yok.

### 13.2 Ticari karşılıklı bağımlılık
- Ticaret kalem kalem izlenir: tahıl, petrol ve enerji, makine ve teknoloji, hammadde, tüketim malı.
- Önemli bir ortak kaybedildiğinde: ihracat geliri düşer; kritik ithalat kesilebilir; alternatif tedarikçi gerekir; enerji ve hammadde maliyetleri yükselebilir; ilgili sektörler yavaşlar.
- Oyuncuya hangi ülkelerle hangi alanlarda bağımlılık olduğu açıkça gösterilir (ekonomi ekranında bağımlılık tablosu).
- Ekonomik nüfuz alanı ile askerî nüfuz alanı ayrıdır.

### 13.3 Yabancı ülkelerin ekonomik gelişimi
- Her ülkenin büyümesi şunlardan doğar: yatırım, siyasi istikrar, ticaret, eğitim, teknoloji, doğal kaynaklar, borç, savaşlar, ekonomik reformlar, uluslararası işbirliği.
- Japonya, Çin, Hindistan, Brezilya, Güney Kore ya da başkaları başarılı politikalarla ekonomik güç olabilir; kötü yönetimle tarihsel performansın gerisinde kalabilir.
- Ekonomik politika güç odaklarından ve yönetimden çıkar (ör. reformcuların güçlenmesi Çin'de piyasa reformu).
- ABD de bu modele bağlanır; büyümesi SSCB'nin blok payından değil kendi dinamiklerinden doğar (blok payı ticaret ve pazar üzerinden sınırlı bir etki olarak kalır).

### 13.4 Teknolojik yaygınlaşma
- Keşif ile ekonomide kullanım ayrı süreçlerdir. Her bilim alanı için iki değer: araştırma düzeyi (bugünkü) ve yaygınlaşma düzeyi (yeni).
- Yaygınlaşma araştırma düzeyini gecikmeyle izler; hızı yatırım (ilgili sektörlere), eğitim ve sosyal harcama, bilgisayar altyapısı, ithal teknoloji ve planlama yasalarına bağlıdır.
- Üretim verimliliği yaygınlaşma düzeyinden hesaplanır, araştırma düzeyinden değil. Böylece yatırım büyümenin gerçek bir kaynağı olur ve bilimsel başarı anında bütün ekonomiye bonus vermez.
- Ayrı bir ekran yok: bilim ekranında her alan için "yaygınlaşma" çubuğu, ekonomi ekranında bunun açıklaması.

### 13.5 Ekonomi stratejilerinin çeşitliliği
Tek bir strateji her koşulda en iyi olmamalı: yatırım ağırlıklı, tüketim ağırlıklı, bilim ağırlıklı, ithalat ağırlıklı ve askerî ağırlıklı stratejilerin farklı kazanç ve bedelleri olur. Test: §28.7.

### 13.6 Askerî teçhizatın eskimesi
- Ayrı tutulanlar: savunma bütçesi (personel ve bakım, tedarik, araştırma), teçhizat stoku, teçhizatın teknolojik düzeyi, harbe hazırlık, savaş harcamaları.
- Bugün askerî güç doğrudan savunma payından hesaplanıyor. Yeni model: güç = teçhizat stoku × teknolojik düzey (rakibe göre) × hazırlık. Teçhizat yaşlanır; tedarik olmadan stok erir, bakım maliyeti artar, hazırlık düşer; rakiplerin modernizasyonu göreceli gücü azaltır.
- Sonuçlar: ordu hizbinin memnuniyetsizliği, ABD'nin şahinleşmesi, müttefiklerin Sovyet güvencesine güveninin azalması, kriz merdiveninde zayıf konum.
- Savunmayı kısmak geçerli strateji olarak kalır ama bedelsiz optimum olmaz. Aynı model ABD ve diğer ülkeler için basitleştirilmiş katsayılarla.

### 13.7 İç borç sürdürülebilirliği
- Borç tek başına çöküş yaratmaz; borcun büyüklüğü kadar büyüme, gelirler, faiz oranları ve finansman yapısı (vade, para basma payı) belirleyicidir.
- Sonuçlar: yeni borçlanma koşullarının kötüleşmesi; faiz yükünün yatırıma ayrılabilecek kaynağı azaltması; bütçe esnekliğinin düşmesi; para basma baskısı; enflasyon ve satın alma gücü etkisi; mali disiplin ile halk refahı arasında tercih.
- Toparlanma mümkündür: mali disiplin, büyüme, yeniden yapılandırma, vade uzatma.
- Erken uyarıda borç ve faiz kartopu dedektörü; uzun vadeli öngörüde borç patikası (§14.4).

### 13.8 Geç oyunda kaynakların kullanımı
- Yeni kullanım alanları: teknoloji ithalat programları, sanayi modernizasyonu, ulaşım altyapısı, konut seferberliği, sağlık ve eğitim, bilimsel araştırma, stratejik dış yatırımlar, ekonomik yardım programları.
- Bunlar mevcut ekonomi programları altyapısına eklenir.
- Harcamak zorunlu değildir: tasarruf, kriz yedeği ve mali güvenlik geçerli tercihlerdir (yedek, kriz anlarında görünür fayda sağlar).

## 14. Beş yıllık planlar ve erken uyarı
### 14.1 Stratejik hedefler
- Hazır yönelimlere ek olarak oyuncu stratejik hedef koyabilir: yaşam standardını %X artır; gıda ithalatına bağımlılığı azalt; enerji kapasitesini %X artır; konut yetersizliğini azalt; iç borç/GSYH oranını düşür; bilgisayar ve otomasyonun yaygınlaşmasını hızlandır.
- Gosplan hedeflere göre uygulanabilir yatırım dağılımı önerir; oyuncu isterse ayrıntıya girer, zorunlu değil.

### 14.2 İlk ve revize hedefler
- İlk hedefler silinmez. Revizyonda ayrı saklanır: ilk hedefler, revizyon tarihi ve nedeni, yeni hedefler, ilk hedefe göre başarı, revize hedefe göre başarı.
- Prestij, hedefin iddiasıyla ölçeklenir: düşük hedefi aşmak olumlu ama sınırlı prestij getirir; hedef düşürmek otomatik başarıya dönüşmez.

### 14.3 Gösterim
- Dönem tamamlanması ile hedef performansı ayrı: "Plan süresi %40 tamamlandı; sanayi hedefinde şu ana kadarki performans %112; tarım %78; plan sonu tahmini gerçekleşme %94."
- Planın başında eksi ya da %150 gibi kafa karıştırıcı değerler açıklamayla gösterilir.

### 14.4 Uzun vadeli erken uyarı
- 3–5 yıllık öngörüler: mevcut durum, temel nedenler, tahminî süre, güven düzeyi, politikalar sürerse beklenen sonuç, alternatif çözümler ve bunların ekonomik ve siyasi bedelleri.
- Uzmanlar geleceği kesin bilmez. Geçmiş tahminlerin isabeti ölçülür; güven düzeyi gerçek isabet oranına göre kalibre edilir.
- Oyuncu önlem aldığında sistem riskin neden azaldığını ya da sürdüğünü açıklar.
- Ekonomik tahminler, beş yıllık planlar ve erken uyarılar aynı ekonomi modelini kullanır (bugün `forecast.js`, `plan.js`, `warn.js` ayrı hesaplamalar içeriyor; ortak tahmin çekirdeğine bağlanır).
- Yabancı ülkelerle ilgili öngörüler bilinen dünya katmanından beslenir.

## 15. Koşullu tarih ve olay zincirleri
### 15.1 Tarihsel kancalar
- Tarih uygunluk ya da olasılık penceresi açar; olayın gerçekleşmesi ve sonucu mevcut dünya durumuna bağlıdır.
- Koşul oluşmamışsa olay gerçekleşmez ya da farklı biçimde ortaya çıkar. Örnekler: Fransa sömürge savaşına girmediyse sömürge krizi aynı biçimde yaşanmaz; Türkiye NATO'ya girmediyse NATO kaynaklı olaylar tetiklenmez; Çin–SSCB anlaşmazlığı oluşmadıysa ayrılık sırf tarih geldiği için yaşanmaz; Mısır'ın yönetimi değiştiyse Nasır dönemi olayları aynı sonucu üretmez; Almanya erken birleştiyse iki Almanya'nın sonraki olayları geçersizleşir.
- Mevcut olay kütüphanesi denetlenir: yalnızca tarihe bağlı tetiklenen olaylar listelenir ve koşullu hale getirilir (kodlamanın ilk adımlarından biri).

### 15.2 Dinamik zincirler
- Bir gelişme yıllar sonra başka gelişmelerin nedeni olabilir. Zincirler önceden yazılmaz; koalisyonlar, ilişkiler, ekonomik çıkarlar ve geçmiş olaylardan doğar.
- Örnek zincir: Mısır bölgesel gücünü artırır → Suriye ve Irak'ta Arap birliği fikri güçlenir → Suudi Arabistan karşı işbirliği başlatır → Mısır SSCB desteğine rağmen kendi dış politikasını sürdürür → yeni bölgesel güç merkezi iki kutupla bağımsız müzakere eder.
- Ortak olay şablonları (her ülkede çalışır): sınır krizi, darbe girişimi, seçim krizi, bölgesel birlik girişimi, liderlik rekabeti, ekonomik kriz, kıtlık, toprak iddiası, mülteci akını, kuruluş krizi. Tarihin farklılaştığı yerde içerik tükenmez.

## 16. Bakanlar, kurumlar ve iç rekabet
### 16.1 Kurum kapasitesi ile bakan tavsiyesinin ayrımı
**Tanım:**
- **Kurum kapasitesi** (sayısal): bütçe, personel, iş yükü, bilgisayar altyapısı, devlet kontrolü, yetki devri ayarı. Kurumun ne kadar iş yapabildiğini belirler.
- **Bakanın etkisi** (sayısal değil): tavsiyelerin kalitesi ve güven düzeyi; raporların sıklığı ve güvenilirliği; yetki devredildiğinde kurumun yaptığı seçimlerin kalitesi (hangi hedef, hangi program, hangi yanıt); siyasi ağırlığı ve hizip bağları.

**Çelişki:** Bugünkü kodda bakan yeteneği altı alanda (yedi yerde) doğrudan sayı değiştiriyor:
1. devlet aygıtı kapasitesi (`capacity.js`)
2. istihbarat kapasitesi (`science.js`, güvenlik başkanı)
3. bilim üretimi (`science.js`, iki yer)
4. ekonomi verimliliği (`economy.js`, ekonomi başkanı)
5. dış ülkelerin anlaşmaları kabulü (`diplomacy.js`, Dışişleri bakanı)
6. dış ülkelerin SSCB'ye güveni (`world.js`, Dışişleri yönetimi)

**Karar (kullanıcı, 13 Aralık 2026): A.** Değerlendirilen iki yaklaşım:
- **A (seçildi):** Yukarıdaki sayısal etkiler kaldırılır; kurum kapasitesi yalnızca kurumsal unsurlardan hesaplanır. Bakanın yeteneği seçim kalitesi, tavsiye ve güven düzeyiyle görünür. Bakan atamanın önemi hizipler ve kurumun aldığı kararların kalitesi üzerinden sürer.
- **B (seçilmedi):** Karar yalnızca danışmanlık sistemleri için geçerli sayılır; kurum performansına sayısal etki V0.2'den beri olduğu gibi kalır.

### 16.2 Bakan sağlığı
Sağlığı çok kötü bakan: daha seyrek ve daha az güvenilir değerlendirme sunar; emeklilik ister; halefiyet tartışması başlatır; kurum içi yetki devrini gündeme getirir. Kurumun sayısal kapasitesi etkilenmez.

### 16.3 İstihbaratta uygulama
KGB başkanının yeteneği: tahmin aralıklarının genişliği değil, raporların güven düzeyi ve hatalı değerlendirme olasılığı; otomasyonda program ve hedef seçiminin kalitesi.

### 16.4 Güçlü liderde bile siyasi rekabet
- Prezidyum kişisel hedef sistemi korunur; ama bakanların gündemleri yalnızca liderlik gücü düşünce çalışmaz.
- Rekabet kaynakları: liderin yaşlanması, sağlığının bozulması, halefiyet belirsizliği, başarısız planlar, uluslararası krizler, bakanlar arası anlaşmazlıklar, uzun süre iktidarda kalma, kurumsal çıkar çatışmaları, yeni nesil kadroların yükselişi.
- Bu, güçlü liderin zorla düşürülmesi değildir: iyi yönetilen ve meşruiyeti yüksek bir devlet uzun süre istikrarlı kalabilir. Liderlik gücü 100'de iken de rekabet gündemi, hizip talepleri ve halefiyet tartışmaları canlı kalır; güç 90'ın üstünde yavaş aşınır.

## 17. Statüler ve ittifaklar
### 17.1 Statü değişikliği bir süreçtir
- Statü yalnızca teklif ve kabul puanından oluşmaz; değerlendirilenler: hükümetin dış politika çizgisi, halk desteği (güç odakları), mevcut ittifaklar, egemenlik hassasiyeti, ekonomik bağımlılık, askerî ihtiyaçlar, rakip güçlerin tepkileri, diplomatik hafıza.
- Statü yükseltme müzakere süreci ister (birkaç ay, ara adımlarla).
- Oyuncunun başlattığı statü değişikliği aynı ülke için ayda en çok bir. Savaş, rejim değişikliği, darbe, ittifakın dağılması ya da büyük diplomatik kriz nedeniyle oluşan zorunlu değişiklikler bu sınıra takılmaz.
- Statü koşullara bağlıdır ve yılda bir yeniden değerlendirilir; koşul yoksa aşamalı düşer. Bağımlılığı eşik altında olan ülke "bağımlı müttefik" olmaz.
- Aşırı katılık yok: koşullar sınırdaysa statü hemen düşmez, gerileme süreci ve uyarı vardır.

### 17.2 İttifaklar ideolojiden ayrıdır
- Sosyalist ya da milliyetçi-solcu bir hükümetin Batı ittifakı üyeliği otomatik imkânsız değildir; çoğunlukla gerilim ve üyeliğin yeniden değerlendirilmesine yol açar; sonuç çıkarlardan ve koalisyondan doğar.
- Kapitalist bir ülkenin SSCB ile askerî işbirliği teorik olarak mümkündür.
- Ekonomik işbirliği, stratejik ortaklık ve askerî ittifak ayrı kavramlardır.
- Tutarlılık denetimi yalnızca birbirine karşı bağlayıcı savunma yükümlülükleri için: bir ülke aynı anda NATO/SEATO/CENTO üyesi ve SSCB askerî müttefiki, ya da aynı anda iki karşıt savunma paktında olamaz. Bu durumda hangi yükümlülüğün bırakılacağı ülkenin kararıyla belirlenir.
- Bağlantısızlar üyeliği güvenlik yükümlülüklerine ve siyasi tercihe bağlıdır.

## 18. Savaş ve barış
### 18.1 Toprak değişikliğinin sonuçları
Yeni sınır anlaşmazlığı, diplomatik düşmanlık, uluslararası tanınma sorunu (BM ve ülkelerin tutumu), yerel nüfusun tutumu (direniş ya da uyum), mülteci akını ve ekonomik zarar, askerî işgal maliyeti, sonraki barış müzakereleri. Toprak sahipliği ortak toprak motorundan yönetilir ve kayıtta korunur.

### 18.2 Barış konferansları
- Maddeler: ateşkes, kademeli geri çekilme, toprakların iadesi, toprak değişikliğinin tanınması, uluslararası gözlem, sınır hakemliği, bağımsızlık takvimi, güvenlik garantileri, ekonomik tavizler, savaş sonrası yeniden inşa yardımı.
- Taraflar maddeleri kendi çıkarlarına göre değerlendirir.
- Arabulucu oyuncu, başka bir güç ya da BM olabilir. Başarılı arabuluculuk itibar kazandırır; başarısız ya da taraflı arabuluculuk güven kaybettirir.

### 18.3 Savaşın kapsamı ve türleri
- Türler: devletlerarası savaş, sınır çatışması, sömürge savaşı, iç savaş, vekâlet savaşı.
- Savunma ittifakları her savaşı toplu savaşa dönüştürmez: ittifakın coğrafi kapsamı, anlaşma şartları, saldırının niteliği ve üyelerin siyasi kararları dikkate alınır. Bir üyenin bütün savaşları diğer üyelerin savaşı olmaz.

### 18.4 Mikro yönetim yok
Oyuncu birlik yönetmez. Belirledikleri: stratejik hedef, müdahale düzeyi, siyasi sınırlar, ayrılan kaynak, kabul edilen maliyet, barış koşulları. Genelkurmay uygular ve raporlar.

## 19. Oynanış yükü ve kurum raporları
- Benzer gelişmeler tek kurumsal raporda birleşir. Dışişleri raporu örneği: "Washington bu ay altı ortağımıza teklif sundu; Hindistan ve Mısır'ın kaybı önemli sonuçlar doğurabilir; diğer dört ülkeye rutin yanıtların bakanlığa bırakılması öneriliyor."
- Seçenekler: stratejik öneme sahip ülkeleri ayrı değerlendir; bakanlığa belirlenen yetki çerçevesinde karar yetkisi ver; ekonomik karşılık için azami bütçe belirle; mevcut politikayı koru; müdahale etme.
- Aynı yaklaşım: ticaret anlaşmalarının yenilenmesi, küçük yardım programları, istihbarat istasyonlarının rutin faaliyeti, müttefiklerin önemsiz talepleri, küçük diplomatik krizler, önemsiz erken uyarılar.
- Bakanlık yaptığı rutin işlemleri aylık raporda gösterir. Otomasyon oyuncunun bütçesini ve yetkisini aşmaz. Büyük ve geri dönüşü zor kararlar her zaman oyuncunundur.

## 20. Arayüz
- Önce karar için gerekli bilgi, sonra isteğe bağlı ayrıntı; bütün değişkenler aynı anda gösterilmez.
- Ülke dosyası bölümleri:
  - **Genel durum:** lider ve portresi, yönetim türü, ekonomik ve askerî durum, Moskova ile ilişkiler, önemli riskler ve fırsatlar.
  - **İç siyaset:** güç odakları, hükümet koalisyonu, siyasi meşruiyet, istikrar, sıradaki seçim, mevcut anlaşmazlıklar; geçiş dönemindeyse kurumsallaşma tahmini.
  - **Bölgesel ilişkiler:** dostlar, rakipler, ticaret ortakları, tehditler, kuruluşlar, toprak anlaşmazlıkları.
  - **İstihbarat:** bilgi güvenilirliği, son güvenilir raporun tarihi, istasyon durumu, programların genel durumu, tespit edilen yabancı faaliyetler, önemli değerlendirmeler.
  - **Diplomatik seçenekler:** müzakere konuları, anlaşmalar, ekonomik işbirliği, arabuluculuk, stratejik ortaklıklar.
- İstihbarat ekranı: bölgesel öncelikler ve yetki sınırları, istasyon haritası, program listesi, üç aylık KGB raporu.
- Ekonomi ekranında ticari bağımlılık tablosu; bilim ekranında yaygınlaşma çubukları; plan ekranında stratejik hedefler ve iki ayrı performans.
- Kuruluşlar ekranı: gündem maddeleri, üyelerin tutumları, kararlar.
- Harita: mevcut 7 modun yanına "Bölgesel ilişkiler" modu (seçili ülkenin dostları, rakipleri, bağımlılıkları harita üzerinde; ör. Türkiye seçilince Yunanistan, SSCB, İran, ABD); "Nüfuz alanları" çok kutuplu. Sade atlas görünümü korunur.
- Emoji, altın renkli dekorasyon, aşırı modern kart tasarımı, yapay görsel kalabalık yok.

## 21. Tarih kitabı
- Mevcut alternatif tarih kitabı korunur; dünyanın dönüşümü de anlatılır: önemli rejim değişiklikleri, yeni güç merkezleri, büyük savaşlar ve barışlar, kuruluşların kuruluşu ve dağılması, bağımsızlıklar, ekonomik güç dengesindeki değişim, bilimsel başarılar, büyük diplomatik dönüşümler, ittifak değişiklikleri, Sovyet dış politikasının uzun vadeli sonuçları.
- Lider biyografileri neden-sonuç ilişkileriyle: hangi politikalar büyüme getirdi, hangi diplomatik tercihler ortaklık kurdu, hangi gelişmeler bedel doğurdu, hangi sorunlar çözülemedi, halefe nasıl bir ülke kaldı.
- Anlatım yalnızca gerçek oyun geçmişinden türetilir; olay uydurulmaz. Bunun için tarihçe kayıtlarına neden bilgisi eklenir (hangi karar, hangi olay).
- Sis: oyun sürerken kitap gizli gerçekleri sızdırmaz; yabancı ülkeler hakkında oyuncunun o anki bilgisi kullanılır. **Karar (kullanıcı onayladı):** Kampanya kapandığında kitaba "arşivler açıldı" eki gelir ve gerçek dünya durumu gösterilir; gerekçe: gerçek tarihte de arşivler sonradan açıldı ve oyuncu kendi kararlarının gerçek sonuçlarını görebilir.

## 22. Veri bütünlüğü ve eski hatalar
### 22.1 Hata yakalama
- Test modunda: sınır dışı değer oluştuğu an kaydedilir (modül, değişken, değer, ay); düzeltilmeden önce hata kaydı oluşur; test başarısız sayılır. Denetim her modül adımından sonra çalışır, böylece hatayı üreten modül bulunur.
- Normal oyunda: güvenlik için kenetleme uygulanır ama her düzeltme bir tanılama kaydına yazılır (gizlenmez; geliştirici görünümünde ve oynanış günlüğünde görünür).
- Denetlenenler: güç odaklarının toplam gücü; siyasi destek ve istikrar aralıkları; eksen değerleri; güven ve düşmanlık; ekonomik bağımlılık; negatif olmaması gereken ekonomik değerler; geçerli ülke ve karakter kimlikleri; ölmüş karakterlerin aktif görevde olmaması; bitmiş savaşların işlem kabul etmemesi; geçersiz ittifak üyelikleri; toprak sahipliği tutarlılığı.

### 22.2 Önceki sürümlerde tespit edilen hatalar (V0.8.8 kodunda kontrol edildi, 13 Aralık 2026)
| # | Hata | Durum | Kanıt |
|---|---|---|---|
| 1 | %0 faizli kredinin %4'e dönmesi | sürüyor | `diplomacy.js` `startClause`: `rate: c.rate \|\| 0.04` (0 yanlış sayılıyor) |
| 2 | Üçüncü ülkeler arası teknoloji transferinin SSCB'ye uygulanması | sürüyor | `startClause` `tech`: SSCB vermiyorsa SSCB'nin bilim düzeyi artıyor |
| 3 | Kültürel anlaşmanın taraflardan bağımsız Sovyet nüfuzu artırması | sürüyor | `tickTreaty`: her kültürel madde Sovyet çekiciliğini artırıyor |
| 4 | Gönüllü kampanya sonrası devamda normal bitiş koşullarının kapanması | sürüyor | `T.endgame`: devam modunda yalnızca Sovyet çöküşü denetleniyor |
| 5 | Gönüllü sonun liderin gerçek görev süresiyle karışması | kısmen düzeltilmiş | gönüllü son liderin dönemini kapatıyor, devamda yeniden açılıyor; dönem özeti ve kitap bölümü ayrıca doğrulanacak |
| 6 | Devamda geçici kapanış olaylarının tarihçede kalması | sürüyor | `T.finish` tarihçeye "Kampanya burada kapandı" yazıyor; devam bunu kaldırmıyor |
| 7 | Eksik kritik karar dosyalarının yüklemede sessizce silinmesi | sürüyor | yükleme doğrulaması tanımı bulunmayan olay dosyalarını sessizce eliyor |
| 8 | Geçersiz erken uyarı önerilerinin uygulanabilir görünmesi | sürüyor | "Savaş bulunamadı" hatası (Mart 1967) |
| 9 | Anlaşma maddelerinin sonuçlarının yanlış ülkeye uygulanması | sürüyor (birden çok madde) | `withdrawClaims` hafızayı her durumda SSCB'ye yazıyor; `reduce_presence` her durumda SSCB'nin katılım düzeyini düşürüyor; `armscontrol` taraflardan bağımsız SSCB–ABD etkisi; `cultural` (#3) |

- Bütün anlaşma türleri veren, alan, yararlanan ve yükümlülük üstlenen taraflar açısından denetlenir; "SSCB her zaman taraftır" varsayımı bütün modüllerde aranır ve kaldırılır.
- Bu dokuz hata V0.9'a dahildir ve her biri için gerileme testi yazılır.

## 23. Kayıt şeması
- V0.9 yeni bir kayıt şemasıyla başlar: `{ app: 'soguk-savas', v: 2, schema: '0.9', state }`; yeni alanlar (ilişkiler, güç odakları, istasyonlar, programlar, kuruluş gündemleri, teçhizat, yaygınlaşma, bilinen dünya raporları) şemada tanımlıdır ve yükleme doğrulaması bunları denetler.
- V0.8.x kaydı tanınır: dosya değiştirilmez, oyun çökmez, "Bu kayıt V0.8.x sürümüne ait; V0.9 ile uyumlu değil" mesajı gösterilir.
- Kayıt taşıma zinciri V0.9 şemasından yeniden başlar.

## 24. Performans ve test kaynakları
### 24.1 Hedefler
- 1953'te aylık işlem ≤ 25 ms; 1990'larda ≤ 45 ms.
- 2006 kayıt boyutu ≤ 1,5 MB.
- Tek çevrimdışı HTML; harici ağ yok; deterministik.
- Hedef aşılırsa sessizce gevşetilmez; ölçümler ve nedeni raporlanır, kullanıcıyla karar verilir.

### 24.2 Performans raporu
Ortalama aylık süre, en yavaş aylar, yüzdelik dilimler (p50, p90, p99), tepe bellek, kayıt boyutu, aktif ülke sayısı, ilişki çifti sayısı, aktif program sayısı, savaş ve olay sayısı; ölçüm donanımı ve koşulları (işlemci, çekirdek, eşzamanlı yük, Node sürümü).

### 24.3 Yöntem
Sıcak döngülerde metin üretimi yok; tekrarlı hesaplar önbellekte; ilişkiler önem sırasına göre; olay olduğunda yalnızca ilgili sistemler güncellenir; dünya durumu gereksiz kopyalanmaz (V0.8 öneri sistemindeki tam kopya simülasyonları gözden geçirilir); arayüz aynı hesabı tekrarlamaz.

### 24.4 Testlerin yürütülmesi
- Testler tek işlemde, sıralı ve kontrollü (V0.8.8 analizinde dört paralel süreç ölçümleri ikiye katlamıştı).
- Her modül bitince hızlı ve hedefli testler; katman bitince entegrasyon testleri; en sonda uzun kampanyalar. Her küçük değişiklikte uzun kampanyalar yeniden çalıştırılmaz; tamamlanan testler gereksiz yere tekrarlanmaz.
- Başarısız test atlanarak başarılı rapor yazılmaz.

## 25. Uygulama yöntemi ve modül sözleşmeleri
### 25.1 Tek yetkili kaynaklar
| Veri | Tek yetkili modül | Diğerleri |
|---|---|---|
| Rejim durumu (yönetim türü, koalisyon, meşruiyet, odaklar) | iç siyaset motoru (`sim/polity.js`) | okur; değişikliği iç siyaset motorunun işlemleriyle ister |
| İttifak ve kuruluş üyeliği, statüler | diplomasi motoru (`sim/diplomacy.js`) | ayrılma/katılma isteği gönderir |
| Toprak sahipliği | savaş ve toprak motoru (`Military.transfer`) | doğrudan `s.terr` yazmaz |
| İkili ilişkiler | ilişki motoru (`sim/ties.js`) | olay bildirir (savaş, barış, anlaşma) |
| Oyuncunun yabancı ülkeler hakkındaki bilgisi | bilinen dünya katmanı (`sim/know.js`) | arayüz ve tahminler yalnızca buradan okur |
| Bütçe kalemleri | ortak ekonomik muhasebe (bugünkü `econ.budget`) | maliyet kaydı ekler; bütçeyi kendisi değiştirmez |
| Tarihçe ve bildirimler | gerçek işlemlerden üretilir | metin, işlemi yapan fonksiyonun sonucundan |

### 25.2 Yeni modüller
`sim/guard.js` (veri bütünlüğü), `sim/polity.js` (güç odakları, koalisyon, rejim, geçiş), `sim/ties.js` (ilişkiler), `sim/know.js` (bilinen dünya ve sis), `sim/kgb.js` (istasyonlar, programlar, otomasyon, CIA), `sim/regional.js` (güç puanı, kutuplar, gündemler, müdahale kararları), `sim/orgs.js` (kuruluş gündemleri), `sim/arms.js` (teçhizat), `sim/diffusion.js` (teknolojik yaygınlaşma), `data/profiles.js` (ülke profilleri ve şablonlar), `data/agendas.js` (46 gündem), `data/orgtemplates.js`.

### 25.3 Kurallar
- Aynı değeri birden fazla modül bağımsız hesaplamaz.
- V0.8.8'de düzgün çalışan mekanikler yeniden yazılmaz; yeni katmanlara uyarlanır (ör. ekonomi çekirdeği, beş yıllık planlar, cumhuriyetler, nükleer kriz merdiveni, tarih kitabı, portreler).
- Her modülün girdisi, çıktısı ve testleri belgelenir (`docs/ARCHITECTURE.md`).

## 26. Uygulama sırası (tek sürüm içinde)
1. Zemin: §22.2'deki dokuz hata, test modunda hata yakalama, savaş kapsamı kuralları, dosya birleştirme, kayıt şeması.
2. Olay kütüphanesi denetimi (tarihe bağlı olayların listesi) ve koşullu kanca altyapısı.
3. Üç eksen ve ilişki motoru (yönlü alanlar, dinamik çiftler, anlık güncellemeler, üçüncü taraf anlaşmaları, "düşmanımın dostu").
4. İç siyaset motoru: odak türleri, profiller ve şablonlar, koalisyon, meşruiyet, istikrar, yönetim türleri. **Ara derleme 1.**
5. Rejim değişikliği, açık sonuçlu geçiş, yükümlülük geçişleri, savaş yorgunluğu, bağımsızlık karakteri, Sovyet bloku reform hareketleri.
6. Bilinen dünya katmanı ve sis; mevcut ekranların ve tahmin sistemlerinin bu katmana bağlanması. **Ara derleme 2.**
7. İstasyonlar, programlar, KGB otomasyonu ve yetki sınırları; CIA ve diğer servisler; fırsat pencereleri; eski düğmelerin kaldırılması.
8. Güç puanı, kutuplar, 46 gündem, bölgesel savaşlar, müdahale düzeyleri, savaş deneyimi, barış konferansları, toprak sonuçları. **Ara derleme 3.**
9. Yaşayan kuruluşlar ve yeni kuruluşlar; Dışişleri otomasyonu ve kurum raporları.
10. Ekonomi: yabancı ekonomiler, ticari bağımlılık, teknolojik yaygınlaşma, teçhizat, borç, nüfuz maliyeti, geç oyun kaynakları, ABD dinamikleri. **Ara derleme 4.**
11. Planlar ve uzun vadeli erken uyarı (ortak tahmin çekirdeği); bakanlar ve iç rekabet (§16).
12. Arayüz, el kitabı, rehber, tarih kitabı, oynanış günlüğü.
13. Testler, uzun kampanyalar, performans raporu; yayın.

Her aşama sonunda o aşamanın hedefli testleri ve mevcut hızlı test seti çalışır; bozulan kalmadan sonraki aşamaya geçilmez.

## 27. Çelişkiler ve çözümleri
| # | Çelişki | Çözüm |
|---|---|---|
| A | Bakan farkları yalnızca öneride görünür (karar) ↔ kodda bakan yeteneği kapasite ve kabul gibi sayıları değiştiriyor; 2. sürümde "bakan sağlığı kapasiteye yansır" önerisi | Tanım §16.1. "Sağlık kapasiteye yansır" maddesi kaldırıldı. Kullanıcı A'yı seçti: bakanın sayısal etkileri kaldırılır. |
| B | Milliyetçi-solcu yönetimin Bağlantısızlarda yer aldığı ve "askerî müttefik olabilir" tanımı (2. sürüm) ↔ üyelik yönetim türünden çıkmamalı | Tanım düzeltildi (§7.4): üyelikler güvenlik yükümlülüğü ve tercihten çıkar; yalnızca "uydu olamaz" kuralı kalır. |
| C | Sosyalist ↔ SSCB müttefiki, kapitalist ↔ ABD müttefiki varsayımı | Üç eksen (§5); ittifaklar ideolojiden ayrı (§17.2). |
| D | "Aynı ülkeye ikinci program açılamaz" (1. sürüm testi) | Kural: aynı türden mükerrer program yasak; farklı programlar kapasite dahilinde (§9.4). |
| E | Ayda bir statü değişikliği sınırı ↔ dünya olaylarından doğan zorunlu değişiklikler | Sınır yalnızca oyuncunun başlattığı değişikliklere (§17.1). |
| F | Ay sonu kenetleme ↔ testlerde hataların gizlenmesi | Test modunda modül adımı sonrası yakalama ve başarısızlık; normal oyunda tanılama kayıtlı kenetleme (§22.1). |
| G | Tarihî kancaların tarihe bağlı tetiklenmesi | Tarih yalnızca uygunluk/olasılık penceresi; sonuç dünya durumundan (§15.1). |
| H | Eski kayıtlar | Yeni şema, anlaşılır mesaj, dosya değiştirilmez, zincir yeni şemadan (§23). |
| I | 2. sürümde performans hedefi gevşetilmişti | Kullanıcının değerleri geçerli (§24.1). |
| J | 1. sürümde "sosyalist yönetim Batı ittifakında ve Batılıların savaşında olamaz" değişmezi | Kaldırıldı; tek değişmez bağlayıcı karşıt savunma yükümlülükleri (§17.2). |
| K | 2. sürümde "rejim oturursa ittifaktan ayrılır" | Kaldırıldı; yükümlülük başına geçiş (§7.7). |
| L | "Bütün ülkelerde tam sistem" ↔ "mikro yönetim yok" | KGB ve Dışişleri otomasyonu, yetki sınırları, kurum raporları (§9, §19). |
| M | Sis ↔ mevcut erken uyarı, savaş odası, bakan önerileri ve tahminlerin gerçek değerleri kullanması | Bilinen dünya katmanı (§8.4). |
| N | Mevcut tahminler RNG akışını kullanıyor (`In.estimate`) | Karma tabanlı, RNG'siz tahmin (§8.4); test §28.1. |
| O | Teknolojik yaygınlaşma ↔ bilim düzeyinin doğrudan üretime yansıması (`economy.js`) | Üretim yaygınlaşmadan hesaplanır (§13.4). |
| P | ABD'nin blok payıyla boğulması ↔ başarılı ABD ile başarılı SSCB aynı anda | ABD büyümesi kendi dinamiklerinden (§13.3). |
| Q | Ortak tahmin çekirdeği ↔ `forecast.js`, `plan.js`, `warn.js` ayrı hesaplamaları | Ortak çekirdeğe bağlanır; arayüzleri korunur (§14.4). |
| R | Tarih kitabında sis ↔ kampanya sonunda gerçeklerin görünmesi | Oyun sürerken sis; kapanışta "arşivler açıldı" eki (§21; kullanıcı onayladı). |

## 28. Test planı
### 28.1 Determinizm ve teknik güvenilirlik
- Aynı tohum ve aynı kararlar aynı oyun durumunu üretir.
- Arayüz açma, kapatma ve önizlemeler RNG durumunu değiştirmez.
- Erken uyarı ve tarih kitabının bilgi amaçlı işlemleri simülasyonu değiştirmez.
- Kayıt ve yükleme sonrasında deterministik devam korunur; programlar, ilişkiler ve koalisyonlar eksiksiz korunur.
- Hiçbir testte NaN, Infinity ya da geçersiz nesne oluşmaz.
- Uygulanamayan kritik karar dosyaları sessizce silinmez.
- Test modunda sınır dışı değer oluşursa test başarısız olur ve kaynağı raporlanır.
- V0.8.x kaydı reddedilir, dosya değişmez, oyun çökmez.

### 28.2 İdeoloji ve dış politika
- Sosyalist ama Moskova'dan bağımsız bir devlet oluşabilir.
- Kapitalist ama SSCB ile yakın ekonomik ilişkili bir devlet oluşabilir.
- Çin bağımsız bir güç merkezi olabilir.
- Yeni rejimler otomatik SSCB'ye bağlanmaz.
- Yönetim değişince ekonomik ve ulusal çıkarlar sıfırlanmaz.

### 28.3 İç siyaset
- Güç odaklarının toplam desteği tanımlı aralıkta.
- Hoşnutsuzluk ile örgütlenme farklı sonuçlar üretir.
- Rejim değişiklikleri gerçek iç dengeye dayanır; güçlü sol yoksa sosyalist rejim çıkmaz.
- Rejim değişikliği sonrası kalıcılık ve başarısızlık ikisi de mümkün; aynı başlangıçtan farklı koşullarla en az üç farklı geçiş sonucu.
- Aynı anda birden fazla ülke siyasi kriz yaşayabilir.
- Üç sömürge savaşındaki Fransa'da savaş yorgunluğu sol ve öğrencilerin örgütlenmesini büyütür; grev desteği ve subay ağıyla darbe mümkün, bunlar olmadan değil.
- Yoğun Sovyet desteğiyle silahlı bağımsızlık sosyalist devlet doğurur; desteksiz bağımsızlık doğurmaz.

### 28.4 İstihbarat
- İstasyon yokken gizli bilgi arayüzden öğrenilemez (arayüz testi: yabancı ülke için arayüze giden hiçbir değer bilinen dünya katmanını atlamaz).
- Güçlü istasyon daha güvenilir değerlendirme üretir.
- İstasyon kaybından sonra bilgi zamanla eskir.
- Erken uyarı ve diplomatik önizlemeler sisi aşmaz.
- Aynı türden mükerrer program açılamaz; farklı programlar kapasite dahilinde çalışır.
- Program maliyetleri ve kapasite kullanımı bütçeye ve devlet aygıtı yüküne yansır.
- KGB ve Dışişleri otomasyonu verilen yetkiyi ve bütçeyi aşmaz; onay gerektiren işlem onaysız yapılmaz.
- CIA bir müttefikte operasyon yürütür; güçlü istasyon tespit eder, zayıf istasyon etmez.

### 28.5 Diplomasi
- SSCB taraf olmadan ülkeler anlaşma yapabilir.
- İkili ilişkilerin yönlü değerleri doğru uygulanır.
- Ekonomik ortağın kaybı gerçek sonuç üretir.
- Anlaşma sonuçları doğru taraflara uygulanır (her madde türü için veren/alan/yararlanan/yükümlü testi; §22.2'deki dokuz hata için gerileme testi).
- Statü ve ittifak çelişkisi oluşmaz; bağımlılığı olmayan devlet bağımlı statüsüne geçmez.
- Düşmanlık, ticaret ve güven bağımsız değişebilir.
- Oyuncunun aynı ülke için aynı ayda ikinci statü değişikliği reddedilir; dünya olayından doğan zorunlu değişiklik reddedilmez.

### 28.6 Savaş
- Bölgesel savaşlar toprak değiştirir; sahiplik kayıt ve yükleme sonrası korunur; toprak değişikliği anlaşmazlık ve düşmanlık üretir.
- İttifaklar kapsam dışındaki savaşlara otomatik katılmaz.
- Büyük güç müdahaleleri stratejik çıkara bağlı; ABD küçük sömürge savaşına doğrudan girmez, Kore/Vietnam tipi koşulda girebilir; ağır başarısızlık sonraki eşiği yükseltir.
- Başarılı arabuluculuk savaşı bitirir.
- Savaş yorgunluğu ekonomiyi ve iç siyaseti etkiler.
- Bitmiş savaşa eski erken uyarıdan müdahale edilemez.

### 28.7 Ekonomi
- Uzun süre sıfır savunma yatırımında modernizasyon açığı oluşur.
- Yüksek iç borç mali esnekliği azaltır; uygun politikalarla çözülebilir.
- Çok sayıda müttefikin maliyeti somut durumlarından doğar, sayıdan değil.
- Bilimsel keşfin üretime yayılması zaman alır; yatırım yaygınlaşmayı hızlandırır.
- Farklı ekonomik stratejiler farklı avantaj ve dezavantaj üretir; tek bir strateji her koşulda en iyi değildir (5 strateji × 3 tohum karşılaştırması).
- Beş yıllık planın ilk ve revize hedefleri ayrı tutulur; hedef düşürmek otomatik prestije dönüşmez.
- Yabancı ekonomiler politikaya ve koşullara göre ayrışır (aynı ülke farklı tohumlarda farklı patikalar).

### 28.8 Oynanış ve uzun kampanya
- 1953–1991 pasif kampanyalar tarihsel kalibrasyon bandında: yakınsama 0,30–0,40, kıtlık var, ABD büyümesi yılda %2,5–3,5; dünyada Batı yanlısı, bağımsız ve Moskova'ya yakın rejimler bir arada; en az bir bölgesel savaş ve rejim değişikliği.
- Aktif oyuncu başarılı politikalarla tarihten iyi sonuç alabilir.
- ABD'nin başarısızlığı yalnızca SSCB blok payından kaynaklanmaz; başarılı ABD ile başarılı SSCB aynı anda var olabilir.
- Çin ve diğer güç merkezleri dinamik yükselebilir.
- 1953–2020 arasında bilimsel ve siyasi içerik tükenmez.
- Çok güçlü SSCB'nin geç oyunda anlamlı sorunları ve fırsatları vardır.
- Kötü yönetim krize yol açar; toparlanma mümkündür.
- Tekrarlanan karar ve tıklama sayısı gerçek oyuncu kampanyasına göre belirgin düşer. Gerileme testleri: Ocak 1968 kampanyasındaki yüzlerce sömürge desteği ve "Washington ortağımıza göz dikti" tekrarı aynı stratejiyle yeniden üretilemez.
- 3 tohum × 1953–2006 fuzz: çökme ve NaN yok.

Mevcut testlerin hepsi (run-tests, history, scenarios, fuzz, ui-smoke) geçmeye devam eder; yeni sisteme göre değişen beklentiler belgelenir.

## 29. Açık noktalar
- Karar verildi: §16.1 A; §21 arşiv eki.
- Kutup olma eşikleri ve 46 ülkenin odak profilleri kodlama sırasında veri olarak hazırlanır; ara derlemelerde gözden geçirilir.

## 30. Uygulama günlüğü
Her aşama bitince burada kısaca kaydedilir: ne yapıldı, hangi testler, sapmalar.

### Aşama 1 — Zemin (tamamlandı)
- Dokuz eski hata: %0 kredi (`Dp.rate`); üçüncü taraf teknoloji/kültür/statü/çekilme/silah denetimi maddeleri tarafa göre; devam modunda olağan sonlar açık, yaşanmış son tekrarlanmaz; devamda kapanış kaydı, dönem kapanış notu ve karne geri alınır; tanımsız karar dosyası bildirilir; geçersizleşen öneriler işaretlenir ve uygulanmaz.
- Savaş kapsamı: savunma paktı sömürge, iç savaş ve gerilla savaşlarında kendiliğinden devreye girmez (`pactCovers`).
- Kayıt şeması v3/'0.9'; eski kayıtlar açık mesajla reddedilir, dosya değişmez.
- Bekçi (`guard.js`) ve kaynak düzeltmeleri: SSCB güveni >100 (nüfuz), ölü kuruluş üyeleri (`countryGone`), negatif ülke çifti gerilimi (powers.js), negatif istikrar (savaş sonu ve 9 olay), gerilim 300'e kadar (78 yazım `CW.tens`'e taşındı), bağımsızlıkta sol >1 / güven >100 / isyancı ideo >1 (`colSup` doygunluğu), ölü liderin Prezidyum'a geri eklenmesi.
- Saldırgan oyuncu stratejisiyle (her ay bütün sömürgelere 5 destek, her ülkeye sol finansman, uygun darbeler) 1978'e kadar komünist ülke sayısı 84'ten 49'a indi: eski sayı büyük ölçüde sol >1 taşmasından geliyordu.
- "Washington ortağımıza göz dikti" aylık tek Dışişleri dosyasında birleşti (`rival_dossier`): stratejik ülkeleri ayrı değerlendir / hepsine karşı teklif / bakanlığa yıllık bütçeyle yetki / mevcut politika / müdahale etme. Stratejik ülkeler (GSYH ≥45 veya Sovyet üssü) her zaman oyuncuya gelir.
- Testler: hızlı 150/150, tam 171/171, tarih 21 bant 0 sapma, senaryolar 0 uygulanamayan karar, fuzz 3 tohum geçerli, arayüz 60/60. Bekçi: 3 tohum pasif 1991'e kadar ve 2 saldırgan kampanya (1978, 1988) 0 ihlal.
- Açık kalan: bağımsızlık karakteri aşama 5'te yeniden yazılacak (şimdilik geçici doygunluk); bakan sayısal etkileri aşama 11'de kaldırılacak.

### Aşama 2 — Olay kütüphanesi denetimi ve koşullu kancalar (tamamlandı)
- Denetim belgesi: `docs/OLAY_DENETIMI_0.9.md` (111 olay tanımı ve modüllerdeki bütün tarih kapıları sınıflandırıldı).
- `sim/hooks.js` (`CW.Hooks`): pencere + koşul + gerekçe; pencere kapanınca "Yaşanmadı: neden" tarih kitabının "Tarihten ayrılış noktaları"na girer. Durum `s.hooks`.
- Kancaya taşınanlar: SEATO, CENTO, OPEC, ASEAN (komünist ya da Moskova'ya yakın ülkeler davet edilmez; yeterli üye yoksa kurulmaz), Avusturya'nın tek taraflı bağımsızlığı, Batı Almanya'nın NATO'ya girişi (eski kod Batı Almanya ortadan kalkınca çöküyordu).
- Güçlendirilenler: Élysée (gerilim ve yönelim), Camp David (savaş geçmişi, rejim, Washington'a güven).
- Ciddi hata bulundu ve düzeltildi: devletlerarası sınır savaşı tek bölgeli devletleri haritadan siliyordu. V0.8.8 kodunda müdahalesiz oyunda 10 tohumun 10'unda İsrail Süveyş Savaşı'yla bütün Mısır'ı aldı (ayrıca Kuzey Kore 2, İsrail 1). Artık kaybedenin son toprağı el değiştirmez; tam ilhak yalnızca ilhak hedefli savaşta (aşama 8 barış koşulları).
- Yan etki (kaotik sistem): Mısır yaşadığı için dünya yolu değişti; zorunlu destalinizasyonla 1978'e kadar Çin–Sovyet ayrılığı 20 tohumda 14 → 10. Zincirin kendisi değişmedi; test zincirin çalıştığı tohumla sürüyor. Aşama 3–5'te Çin ilişkisi ilişki motoruna taşınınca yeniden ölçülecek.
- İki rastlantıya duyarlı test sağlamlaştırıldı: Birliğe katılım (3 tohum ortalaması), silah denetimi ihlalinin deşifresi (20 yıl).
- Testler: hızlı 153/153, tam 175/175, tarih 21 bant 0 sapma, senaryolar 0 uygulanamayan karar, fuzz 3 tohum geçerli, arayüz 60/60; bekçi 2 tohum 1991'e kadar ve saldırgan kampanya 1978'e kadar 0 ihlal.

### Aşama 3 — Üç eksen ve ilişki motoru (tamamlandı)
- Eksenler: ülke `ideo` alanı `eco` oldu (−1 serbest piyasa … +1 merkezî planlama); yeni `sov` (0–1, egemenlik). Dış yönelim kutuplarla ikili ilişkiden türetilir (`CW.orient` korundu).
- Egemenliğin etkileri: bağımlı ve uydu statüsüne direnç (ölçekli "Egemenlik kaybı" kalemi), müttefiklikte "Bağımsız dış politika geleneği", müdahale/tehdit/üs/ambargo hafızasının şiddeti (0,6 + 0,8 × sov), savunma kuruluşlarına katılım isteksizliği (sabit bağlantısızlar listesi kaldırıldı).
- `sim/ties.js` (`CW.Ties`): üçüncü ülke çiftleri `s.ties` — yönlü güven, yönlü ekonomik ve silah bağımlılığı, simetrik ticaret, yönlü tehdit; düşmanlık `s.pairs`'te. Başlangıçta 570 çift (komşular, rakipler, küçük kuruluş üyeleri, bölgesel büyük güçler, sömürgeci–sömürge); yeni devletler, savaşlar, anlaşmalar ve kuruluş üyelikleri çiftleri dinamik açar. Aylık dilimler (6 ayda bir, uyuyan 12), rejim değişikliğinde ve olaylarda aynı ay güncelleme.
- Üçüncü ülke hafızası ayrı listede (`s.tmem`, 2000); SSCB/ABD hafızasını taşırmaz.
- "Düşmanımın dostu": silah satışı ve güvenlik/üs/statü/silah/yardım maddeleri, alıcının bütün rakiplerine düşmanlık derecesiyle orantılı hafıza yazar (eskiden yalnızca komşular). Önizleme fonksiyonu `Ties.rivalCost`.
- Üçüncü taraf diplomasisi: birbirine güvenen ülkeler ticaret anlaşması yapar (ayda en çok 2); ortak tehdit altındaki küçük ülkeye bölgesel güç güvenlik garantisi verir. Güven savaş olasılığını etkiler (güven frenler, güvensizlik hızlandırır). Güvenlik ikilemi: ciddi tehdit altındaki ülke yavaşça silahlanır.
- Bekçi: çift güveni, bağımlılık, ticaret ve egemenlik aralıkları.
- Maliyet: ilişki ağı ~2,2 ms/ay; ölçülen ay ortalamaları 19,6 / 26,3 / 22,9 / 27,0 ms (1953–93, tohum 3; önceki aşama 19,2 / 22,3 / 19,4 / 19,8). 1993'te kayıt 989 KB.
- Testler: hızlı 157/157, tam 180/180, tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, arayüz 60/60, bekçi 0 ihlal.

### Aşama 4 — Dünyada iç siyaset motoru (tamamlandı) · Ara derleme 1
- `sim/polity.js` (`CW.Polity`): her ülkede 4–7 güç odağı (15 tür: ordu, güvenlik, parti bürokrasisi, devrimci kadrolar, ekonomik reformcular, sol ve sendikalar, milliyetçiler, dinî çevreler, monarşi yanlıları, iş dünyası, toprak sahipleri ve kırsal güçler, kent orta sınıfı, öğrenciler ve aydınlar, bölgesel ve etnik hareketler, ulusal siyasi hareket); her odakta destek, örgüt, devlet içindeki güç, memnuniyet ve üç eksende tercih. 46 gündem ülkesi kendi profilini, diğerleri yönetim türü ve gelirden şablon profil alır.
- Koalisyon yönetim türünden ya da demokraside seçimi kazanan kanattan; meşruiyet ayrı bir değer (yönetim türü, performans, süre, büyük güç tanıması). İstikrarın yapısal tabanı artık "koalisyonun gücü ve memnuniyeti + meşruiyet − dışarıdaki örgütlü hoşnutsuzluk" (demokraside muhalefet sandığa yönelir); World.countries ekonomi, savaş ve yıkıcı faaliyet etkilerini ekler.
- Toplumsal değişim: kalkınma iş dünyasını, orta sınıfı ve üniversiteyi büyütür, kırsal güçleri küçültür; yabancı üs ve bağımlılık milliyetçileri büyütür; savaş öğrencileri ve solu kızdırır.
- Seçimler: kanatların etkili gücü + ekonominin iktidara etkisi + yasal partinin gücü (yazı-tura değil); sıradaki seçim tarihi hesaplanır.
- Geriye dönük bağ: sol odağın desteği `c.left`, örgütü komünist partinin örgütü; finansman, yasaklama ve seçim kodu odaklara yansır. Yeni yönetim türleri adlandırıldı (milliyetçi-solcu, dinî-milliyetçi; kullanımları aşama 5).
- Rejim değişince koalisyon yeniden kurulur, meşruiyet düşer, eski koalisyon devletteki gücünü kaybeder; sosyalist rejimde parti ve kadrolar oluşur, iş dünyası dağılır.
- Ülke dosyası: "Güç odakları" tablosu (destek, örgüt, devlette, memnuniyet; koalisyon kalın), meşruiyet, sıradaki seçim; "Bölgesel ilişkiler" (dostlar, rakipler, ticaret ortakları, tehditler).
- Kalibrasyon: 2 tohumda 1991'e kadar rejim değişikliği 11 (V0.9 aşama 3) → 13; ortalama istikrar 0,631 → 0,632; 1991'de komünist ülke 25 → 26.
- Performans: `CW.fmt` biçimlendiricisi önbelleğe alındı (aylık hesabın ~%20'si buydu; çıktı aynı). Ay ortalamaları 16,7 / 23,7 / 25,7 / 23,6 ms (1953–93, tohum 3; hedef 1953'te ≤25, 1990'larda ≤45). 1993 kaydı 1.053 KB.
- Kırılgan iki test: Çin–Sovyet ayrılık zinciri tohum arar (en çok 6); döviz tahmin isabeti hata sınırı %100 — tahmin çekirdeği dünya akışlarını (nüfuz dövizi, yardım, karşı teklif) içermiyor, aşama 11'de ortak çekirdeğe girecek.
- Açık: Çin–Sovyet ayrılığı aşamalar ilerledikçe seyrekleşti ve gecikti; aşama 8'de (kutuplar, Çin) yeniden ölçülecek.
- Ara derleme 1: `dist/soguk-savas.html` üretildi, bütün testler geçti. Yayındaki oyun V0.8.8 olarak bırakıldı (oyuncunun süren kampanyası ve kaydı V0.9'da açılmaz).
- Testler: hızlı 151/151, tam 183/183, tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, arayüz 60/60, bekçi (saldırgan kampanya 1978) 0 ihlal.

### Aşama 5 — Rejim değişikliği, geçiş, yükümlülükler, savaş yorgunluğu, bağımsızlık, blok (tamamlandı)
- `sim/regime.js` (`CW.Regime`). Harekete geçen odak: dışarıdaki odaklar etkili güç × hoşnutsuzluk × örgütle, ordu kurumsal gücüyle (koalisyonda olsa da) öne çıkar; Sovyet/ABD desteği ilgili kutba yakın odakların ağırlığını artırır (olasılık), sonucu belirlemez.
- Sonuç odaklardan: güçlü ve örgütlü sol (destek ≥ %25, örgüt ≥ %35) yoksa sosyalist yönetim çıkmaz, sol önderlikte milliyetçi-solcu çıkar; milliyetçi subaylar (Nasır tipi) milliyetçi-solcu, ordu yalnızsa cunta, dinî çevreler dinî-milliyetçi, iş dünyası/orta sınıf demokrasi ya da sağ otoriter. Sosyalist yönetimden çıkış da odaklara göre. `World.govChange` bu motora bağlandı; seçim, liderler modülü ve olaylardan gelen değişiklikler de aynı geçiş ve yükümlülük sürecine girer.
- Geçiş dönemi: aylık kurumsallaşma (koalisyon memnuniyeti, meşruiyet, ordunun tutumu, ekonomi, tanınma, dış destek, süren savaş, eski rejimin gücü, koalisyon içi görüş ayrılığı). Sonuçlar: kurumsallaşma, ılımlı koalisyon (24 ay sonra en yakın dış odak hükümete girer), karşı darbe/eski rejimin dönüşü, yeni askerî yönetim, iç savaş, ideolojik kayma, uzun istikrarsızlık.
- Yükümlülük geçişleri: ittifak üyeliği 6–18 ayda, yabancı üsler 12–36 ayda, savaş katılımları 3–12 ayda gözden geçirilir; karar yeni koalisyonun kutup eğilimi, yönetim türü, egemenlik, iki kutba güven ve tehditten. Sonuç: kalma, askerî kanattan çekilme ya da tam ayrılma; üslerin kapatılması; savaştan çekilme. Örnek (test): sosyalist Fransa NATO'nun askerî kanadından çekildi, ABD üssünü kapattı, uydu olmadı.
- Savaş yorgunluğu: her süren savaş (sömürge savaşları dahil) birikir, savaş sayısıyla katlanır; sol ve parti örgütü büyür, öğrenciler örgütlenir, öğrenci/sol/orta sınıf/ordu memnuniyeti düşer, ekonomi yavaşlar.
- Bağımsızlık: hareketin karakteri — SSCB desteğiyle silahlı mücadele ve güçlü sol → sosyalist; destek ya da silahlı mücadele → milliyetçi-solcu; destek yok → demokrasi, sağ otoriter ya da (Orta Doğu) monarşi. Yeni devlet yüksek egemenlikle doğar (silahlı mücadeleyle 0,88), uydu olmaz. Hata düzeltmesi: kazanılan sömürge savaşında toprak "kurtuluş cephesi"ne geçiyor ve yeni devlet hiç kurulmuyordu; artık bağımsızlıkla devlet kurulur, cephe dağılır.
- Sovyet bloku: uydu havasına "toplumsal güç odaklarının hoşnutsuzluğu" kalemi; kriz türünü (ulusal, reform, grev) borç ve en hoşnutsuz güçlü odak belirler; Moskova'nın ulusal ya da reform çizgisini kabulü o odağı yönetime taşır; bastırılmış ayaklanma örgütü kırar ama meşruiyeti aşındırır.
- Düzeltme: aşama 4'te bütün ülkelerin ilk ayında yanlışlıkla "rejim değişti" işlemi çalışıyor ve meşruiyet kırpılıyordu.
- Ölçümler: pasif 2 tohumda 1991'e kadar rejim değişikliği 12 (V0.8.8 kodunda 11), ortalama istikrar 0,636 (0,631). Saldırgan kampanyada 1978'de komünist ülke 36 (aşama 4'te 60, V0.8.8'de 84): Sovyet desteğiyle bağımsızlığını kazanan ülkelerin çoğu artık milliyetçi-solcu. Sömürgelere yoğun destekle 62 yeni devletin 6'sı sosyalist, 45'i milliyetçi-solcu; desteksiz pasif oyunda sosyalist yok.
- Performans 17,1 / 19,6 / 23,1 / 22,2 ms/ay; 1993 kaydı 1.056 KB.
- Testler: hızlı 157/157, tam 189/189, tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, arayüz 60/60, bekçi 0 ihlal.

### Aşama 6 — Bilinen dünya ve kademeli sis (tamamlandı) · Ara derleme 2
- `sim/know.js` (`CW.Know`): her ülkede KGB istasyonu düzeyi (yok/küçük/orta/güçlü; `s.kgb.st`). Başlangıç: blok ülkeleri güçlü (egemenliği yüksek blok ülkesi küçük: Yugoslavya, Arnavutluk), ABD ve öncelikli hedefler orta, büyükelçilik olan her yer küçük; Moskova ile ilişkisi olmayanlar (İspanya, Portekiz, Suudi Arabistan, Tayvan, Güney Kore, Güney Afrika) yok. Yeni devletler büyükelçilikle küçük istasyon alır. Kurma ve programlar aşama 7'de.
- Raporlar: düzeye göre 6/3/1 ayda bir gerçek değerlerin anlık görüntüsü (`s.kgb.snap`, ~28 KB). İstasyon kapanırsa eski rapor kalır; aralık yaşla genişler, güven düşer ("18 ay önceki rapor; güncelliği düşük").
- Aralık genişliği: istasyon düzeyi, ülkenin kapalılığı, karşı istihbarat (güvenlik kurumlarının örgüt × devlet gücü), raporun yaşı, toplama programı (aşama 7). Gürültü ülke, alan ve rapor anından karmayla; oyunun RNG'sine dokunmaz (test).
- Bağlanan ekranlar ve sistemler: ülke dosyasının "Güç odakları" tablosu (istasyon yoksa yalnızca resmî görünüm; küçük istasyonda yalnızca destek, ortada örgüt ve memnuniyet, güçlüde devletteki güç), komünist partinin gücü ve örgütü, istihbarat sekmesi (istikrar, sol, askerî güç, darbe riski, gerçek büyüme, ABD gizli faaliyeti; aralık + güven + rapor yaşı), kriz haritası, darbe önizlemesi (gerçek şans yerine KGB tahmini aralığı), istihbarat paneli tahminleri (`Intel.estimate` artık bilinen dünyadan; ABD tahmini de RNG yerine karmayla). Yeni erken uyarı: ortak ve büyük ülkelerde rejim değişikliği riski (yalnızca bilinen değerlerden, en hoşnutsuz güçlü kesimle).
- Hata düzeltmesi: darbe önizlemesindeki "Başarı: sosyalist yönetim" metni artık odaklara göre sonucu söylüyor.
- Performans 21,0 / 23,5 / 23,8 / 28,9 ms/ay; 1993 kaydı 1.114 KB.
- Ara derleme 2: `dist/soguk-savas.html` üretildi, bütün testler geçti (yayın V0.8.8'de bırakıldı).
- Testler: hızlı 167/167, tam 193/193, tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, arayüz 60/60, bekçi 0 ihlal.

### Aşama 7 — KGB istasyonları, programlar, otomasyon, CIA, fırsat pencereleri (tamamlandı)
- `sim/kgb.js` (`CW.KGB`). İstasyon kurma/yükseltme: küçük 10 mn $ ve 6 ay, orta 30 mn $ ve 12 ay, güçlü 80 mn $ ve 24 ay (devlet aygıtı yüklüyse uzar); büyükelçilik yoksa küçük kalır. Bakım 0,1 / 0,5 / 1,5 mn $/ay (blok istasyonları ortak). Karşı istihbarat istasyonu çökertebilir (diplomatlar sınır dışı; olasılık güvenlik kurumunun gücü, NATO, program sayısı ve bizim istihbarat kalitemizle).
- 12 program (bilgi toplama, siyasi gelişmeleri izleme, parti ve hareket finansmanı, sendika ve grev desteği, basın ve propaganda, bağımsızlık hareketine destek, güvenlik servisi eğitimi, seçim müdahalesi, subay ağı, kompromat ve dezenformasyon, gerilla eğitimi ve silah, darbe). Her biri: gerekli istasyon, düzey 1–3, aylık maliyet (hedefin ekonomisine göre), ilerleme, ifşa riski (düzey ve süreyle artar), azalt/artır/durdur; aynı ülkede aynı türden ikinci program açılmaz; getiri zamanla azalır.
- Etkiler: finansman odağın örgütünü ve seçim gücünü artırır (sol için parti örgütü ve sol hareket); grev desteği istikrarı düşürür ve savaş yorgunluğunda üç kata kadar etkilidir; propaganda Moskova'ya güveni artırır; bağımsızlık desteği sömürgede birikir (doygun); güvenlik servisi eğitimi CIA ve darbe girişimlerine kalkan olur; seçim müdahalesi yalnızca seçimden önceki 12 ayda; subay ağı yavaş (düzey 2'de ~36 ayda %60); kompromat skandalla hükümeti sarsar ya da düşürür; gerilla eğitimi sömürgede silahlı mücadele, ülkede iç savaş başlatır; darbe subay ağı (%60+) ve güçlü istasyon ister, 6 ay hazırlık, sonucu kendi şansıyla (başarıda sol güçlüyse sosyalist, değilse milliyetçi-solcu yönetim; NATO ülkesinde büyük Batı krizi).
- İfşa: hedefin hafızasına ayda en çok bir kayıt (egemenlikle ağırlaşır), ABD'nin güveni, gerilim (NATO'da daha çok), Moskova'da reformcuların tepkisi, programın durması, güçlü karşı istihbaratta istasyonun gerilemesi.
- Fırsat pencereleri: ekonomik kriz, savaş yorgunluğu, yaklaşan seçim, liderlik değişimi, skandal (sömürgede silahlı mücadele, sömürgecide savaş yorgunluğu) etkiyi ×1,5'er katlar; ülke dosyasında görünür.
- KGB politikası ve otomasyon: aylık bütçe tavanı (varsayılan 15 mn $), risk düzeyi, izin verilen faaliyet türleri, 7 bölgede öncelik ve odak. KGB bilgi toplama, izleme, güvenlik eğitimi, finansman, propaganda ve bağımsızlık desteğini bu çerçevede kendisi açar; bütçeyi aşmaz; onay gerektiren program açmaz. Subay ağı hazır ve fırsat varsa "KGB onay istiyor" dosyası gelir. Aylık rapor kaydı istihbarat panelinde.
- Kaldırılan düğmeler: sol hareketlere gizli finansman, darbe/devrim desteği, bağımsızlık hareketini destekle, ajan ağını genişlet (yerlerinde programlar). Maliyet dış ticaret tablosunda "Dış operasyonlar (KGB)" satırında.
- CIA: ABD'nin gizli operasyon kararları artık CIA programı açar (sağ odakları finanse eder, subay ağı kurar, koşullar olgunlaşınca darbe dener); oyuncu bunları orta istasyonla kısmen, güçlüyle tam görür ("izleme" programı görmeyi kolaylaştırır). Karşı hamleler: ifşa etme (program biter, ABD'nin itibarı düşer), güvenlik servisi eğitimi, hükümeti uyarma (mevcut olay). Bölgesel servisler (İsrail, Mısır, Güney Afrika, Küba) kendi bölgelerindeki rakiplerinde yakın odakları sınırlı destekler.
- Düzeltmeler: tek parti rejiminde ordu partinin denetiminde (darbe ağırlığı %30); sosyalist yönetimde kriz çoğunlukla parti içi değişim olur (yönetim çözülmesi 1985 sonrası, Moskova'nın aşınması ya da tam çöküşte); "güçlü sol" artık kayda değer bir komünist parti de ister (İsrail'in sosyalist olması gibi tuhaflıklar kalktı); risk haritası bilinen dünyadan.
- Ölçümler: pasif 2 tohumda 1991'e kadar R.change ile 15 rejim değişikliği (çoğu Portekiz'in istikrarsız geçişleri ve liderler modülünün darbeleri dışında), ortalama istikrar 0,637. Saldırgan KGB kampanyası (her ülkede finansman, grev, subay ağı; sömürgelerde destek ve gerilla): 1978'de 18 sosyalist, 35 milliyetçi-solcu yönetim, aylık KGB harcaması 385 mn $, gerilim 100 — bedel gerçek.
- Performans 17,9 / 20,5 / 21,6 / 22,8 ms/ay; 1993 kaydı 1.111 KB.
- Testler: hızlı 174/174, tam 200/200, tarih 21 bant 0 sapma, senaryolar 0, fuzz 0 (fuzz artık rastgele KGB programları ve istasyonları da açıyor), arayüz 60/60, tarayıcıda KGB ekranı denemesi hatasız, bekçi 0 ihlal.

### Aşama 8 — Güç puanı, kutuplar, gündemler, bölgesel savaşlar, katılım düzeyleri, savaş deneyimi, barış (tamamlandı) · Ara derleme 3
- `sim/region.js` (`CW.Region`). 46 ülkelik gündem verisi (gündem, başlıca rakipler, rakiple tartışmalı bölge); rakiplikler başlangıçta ve yeni devlet doğunca düşmanlık tabanı olarak kurulur (Hindistan–Pakistan, iki Kore, Yunanistan–Türkiye, Cezayir–Fas, Etiyopya–Somali …).
- Güç puanı (yılda bir): ekonomik büyüklük, nüfus, gelir düzeyi, askerî güç, istikrar, diplomatik ilişkiler, bölgesel ticaret, egemenlik. Bölgesel güç bölgedeki göreli puandan (ilk iki, medyanın 1,6 katı; kaybetmek için histerezis) kazanılır ve kaybedilir. Kutup: yüksek puan, egemenlik ≥ 0,7 ve kendi etki alanı (kendisine güvenen ve ticaretle bağlı en az 3 ülke). Pasif oyunda 1991'e kadar Fransa kutup oldu; Çin kutup olursa `chinaPole` bayrağı da kurulur.
- Bölgesel güçler etki alanı kurar: bölgelerindeki küçük ve kendilerine güvenen ülkelere yardım ya da (tehdit altındaysa) silah anlaşması.
- Katılım düzeyleri altıya çıktı: diplomatik, ekonomik, silah, danışman, sınırlı askerî müdahale (yeni), doğrudan savaşa katılım. ABD hedefi ve SSCB seçenekleri bu ölçeğe taşındı; Prezidyum onayı sınırlı müdahaleden itibaren gerekir. İngiltere, Fransa, Çin ve bölgesel güçler de savaşlara katılır; etkenler: savaşanlarla ilişki ve ticaret, güvenlik garantisi, sömürge bağı, rakiplerle düşmanlık, bölge yakınlığı, süren savaşlar, savaş yorgunluğu, savaş deneyimi ve nükleer tırmanma (SSCB doğrudan varsa çekinir).
- Savaş deneyimi: ağır başarısızlık isteksizlik (ABD için "savaş sendromu" kaydı), başarı istekliliği artırır; ABD'nin müdahale hedefini ve SSCB'de Prezidyum'un müdahale eşiğini ve hizipleri etkiler.
- İşgal edilen bölgeler: çok bölgeli ülkede bölge el değiştirir; tek bölgeli ülkede kazanan tartışmalı kesimi (Golan, Sina, Ogaden, Keşmir, Aksai Çin, Şattülarap …) işgal eder. Bedeller: kaybedende ekonomik kayıp ve intikam duygusu (düşmanlık tabanı), kazananda işgal maliyeti; tanınma zamanla değişir. Kaybeden işgalciyi yenerse kesimi geri alır (ör. Mısır Sina'yı). Barış konferansları: iade + saldırmazlık anlaşması ya da süreklilik; Moskova iki tarafla iyi ilişkideyse arabuluculuk dosyası (kademeli çekilme ve gözlem, bir tarafı destekleme, uzak durma; başarı itibar, başarısızlık güven kaybı).
- Bölgesel savaş kancaları (koşullu): Keşmir, Arap–İsrail, Ogaden, İran–Irak (İran'da geçiş dönemi), Falkland (Arjantin'de cunta). Koşul tutmazsa gerekçesiyle tarih kitabına girer.
- Örnek pasif kampanyalar: İsrail Sina'yı aldı, Mısır sonraki savaşta geri aldı; İsrail Golan'ı tutuyor; Pakistan Keşmir'i aldı, barış konferansıyla iade etti; Etiyopya–Somali Ogaden'i el değiştirdi.
- Performans: güç puanı tek geçişli toplamaya çevrildi; 19,9 / 28,0 / 27,3 / 25,6 ms/ay (profilde aşama 7 ile aynı toplam süre; aradaki fark dünya gidişatı). 1993 kaydı 1.205 KB.
- Ara derleme 3: `dist/soguk-savas.html` üretildi, bütün testler geçti (yayın V0.8.8'de).
- Testler: hızlı 174/174, tam 205/205, tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, arayüz 60/60, bekçi 0 ihlal.

### Aşama 9 — Yaşayan kuruluşlar ve Dışişleri otomasyonu (tamamlandı)
- `sim/orgs.js` (`CW.Orgs`): her kuruluşta 3–6 ayda bir gündem maddesi (aynı madde art arda gelmez); üyeler çıkarlarına göre tutum alır; sonuç uyumu, üyeliği ve somut etkileri değiştirir. Maddeler:
  - NATO: harcama paylaşımı, ABD liderliğine itiraz (egemen ve Washington'a güvenmeyen üye askerî kanattan çekilip ABD üslerini kapatabilir), üslerin geleceği (milliyetçiler hoşnutsuzsa), üyeler arası anlaşmazlık.
  - Varşova Paktı: özerklik talebi (oyuncuya dosya), ortak komuta.
  - COMECON: uzmanlaşma (ticaret), Sovyet enerji fiyatı (oyuncuya dosya: sübvansiyon ya da dünya fiyatı), Moskova'nın hâkimiyetine itiraz.
  - Bağlantısızlar: liderlik rekabeti, büyük güç müdahalesini kınama (bütün üyelerin hafızası), ortak ekonomik girişim.
  - BM: arabuluculuk ve ateşkes, saldırganın kınanması ve yaptırım (müttefikimizse oyuncuya veto/çekimser/destek dosyası), barışı koruma (işgalin tanınmasını güçleştirir).
  - OPEC: fiyat politikası (petrol fiyatına bağlı), kota anlaşmazlığı, koşullu ambargo (İsrail savaşı varsa petrol şoku dosyası).
  - AET: ticari bütünleşme, üyelik müzakeresi (güvensiz üye veto eder), Avrupa'nın bağımsızlığı.
- Yeni kuruluş şablonları (koşullar oluşursa): Avrupa Savunma Topluluğu, Akdeniz Ekonomik İşbirliği, Güney Asya Ekonomik Birliği, Latin Amerika Ortak Pazarı, Afrika Bölgesel Güvenlik Örgütü, Bağımsız Sosyalist Devletler Ekonomik Birliği. Koşul: aday sayısı ve adayların karşılıklı güveni.
- Düzeltme: bağımsız bölgesel savunma örgütlerinde egemenlik artık katılımı cezalandırmıyor (yalnız SSCB/ABD önderliğindeki blok ittifaklarında).
- Dışişleri otomasyonu: süresi dolan rutin (ticaret, kliring, kültür, bilim) anlaşmalarını karşı taraf kabul ederse yeniler; tek aylık rapor notu; yetki çerçevesi ve son işlemler "Gelen talepler" sekmesinde (Washington tekliflerine yanıt kipi dahil). Rutin anlaşmalar için ayrı "süresi doldu" bildirimi gelmez.
- Kayıt boyutu: süresi 2 yılı aşkın dolmuş üçüncü taraf anlaşmaları arşivden düşer; üçüncü ülke hafızası tavanı 1.400. NAM liderlik maddesi yıllık güç puanını kullanır (her karşılaştırmada yeniden hesaplanıyordu).
- Performans 21,7 / 25,2 / 31,9 / 34,0 ms/ay; 1993 kaydı 1.299 KB.
- Testler: hızlı 178/178, tam 209/209 (budama öncesi), tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, arayüz 60/60.

### Aşama 10 — Ekonomi katmanı (tamamlandı) · Ara derleme 4
- Teknoloji yaygınlaşması (§13.4): `s.sci.dif` her alanda araştırma düzeyini gecikmeyle izler; üretim verimliliği (`E.techMult`) araştırmadan değil yaygınlaşmış düzeyden (`E.useLvl`) hesaplanır. Hız (`E.difRate`, yılda ~%33): yatırım payı, sosyal harcama (eğitim), bilgisayar altyapısı, teknoloji ithalatı/COCOM ve planlama yasaları. Pasif oyunun üretimi V0.8.8 ile aynı kalsın diye ortalama gecikme payı (`DIFLAG` 0,45) eklendi (KALİBRASYON).
- ABD (§13.3): blok payının ABD büyümesine etkisi ±0,012'den ±0,004'e indi; ABD büyümesine kendi verimlilik terimi (bilgi teknolojisi, dünya pazarı) eklendi; ABD biliminin alan bazında kendi ivmesi var (bilgisayar en hızlı).
- Dış ekonomik gelişme (§13.3): ülke büyümesine güç odakları (iş çevreleri ve reformcular iktidar koalisyonunda, orta sınıf desteği), dış borç ve BM yaptırımı girer. Çin'de reformcular koalisyonda ve kurumsal olarak güçlüyse piyasa reformu kendiliğinden başlayabilir.
- Etki alanının bedeli (§13.1): sabit "uydu başına 0,2" yerine her müttefik için taban + Sovyet enerjisi (petrol fiyatıyla artar, enerji kesintisiyle düşer) + istikrarsızlık ve güç odaklarının hoşnutsuzluğu + savaş hasarı/yeniden yapılanma (`E.allyCost`). 1953 toplamı 1,14 mlr ₽ (V0.8.8: ~1,4); petrol şoklarında artar.
- Ticaret bağımlılığı (§13.2): `E.depTable` — tahıl ithalatı, makine/teknoloji ithalatı, enerji ihracatı ve anlaşmalı ticaret için ortaklar, paylar, güven ve yoğunlaşma; güvenilmeyen tek ortağa ≥%40 bağımlılık işaretlenir. Ekonomi > Dış ticaret sekmesinde tablo.
- Askerî teçhizat (§13.6): ortalama yaş (`s.milAge`) her ay artar, alım savunma harcamasıyla orantılı yeniler (varsayılan harcamada ~8 yılda denge). Yaş çarpanı %75–108; teçhizatın teknolojisi ABD'ye göre yaygınlaşmış savunma düzeyinden. Askerî denge %70'in altındaysa ordu hizbi hoşnutsuz, müttefik ve güvence verilenlerin güveni aşınır.
- İç borç sürdürülebilirliği (§13.7): `E.debtPath` borç/GSYH'yi faiz, nominal büyüme ve faiz dışı dengeyle 10 yıl yürütür; kartopu (r > g ve faiz dışı açık) ve sürdürülemez yol işaretlenir. Borç uyarısının nedenlerine ve Ekonomi > Dış ticaret sekmesine girdi.
- Geç dönem kaynak kullanımları (§13.8): Avrupa'ya gaz boru hattı (1968+, Batı Sibirya sahaları gerekli; enerji pazarını %30 genişletir, Avrupa ile ekonomik ilişki), nükleer enerji programı (1965+), tarım-sanayi kompleksleri (1972+), mikroelektronik ve kişisel bilgisayar (1978+; yaygınlaşmayı %15 hızlandırır).
- Strateji çeşitliliği (§13.5): yaygınlaşma, yatırım/sosyal harcama/dijitalleşme/ithalat kaldıraçlarıyla hızlanır; araştırmaya yüklenmek tek başına üretimi büyütmez.
- Performans (aynı makinede HEAD ile karşılaştırma): 22,4 / 29,5 / 37,0 / 32,3 ms/ay (HEAD 24,7 / 28,5 / 35,0 / 32,4 — ölçüm gürültüsü içinde); 1993 kaydı 1.294 KB.
- Testler: hızlı 186/186, tam 215/215, tarih 21 bant 0 sapma (ABD 1989: 2,79; hedef 3,22 ±0,64), senaryolar 0, fuzz 0, arayüz 60/60, sayfa JS hatası yok, saldırgan KGB kampanyasında bekçi 0 ihlal.

### Aşama 11 — Planlar, uzun vadeli erken uyarı, bakanlar ve iç rekabet (tamamlandı)
- Stratejik hedefler (§14.1): yaşam standardı, gıda ithalatı, enerji kapasitesi, konut, iç borç/GSYH, bilgisayar ve otomasyon; en çok üç; süre yürürlükteki planın sonu (18 aydan azsa bir sonraki planın sonu). İddia = hedef ile Gosplan'ın mevcut politikalarla beklediği arasındaki fark; itibar iddiayla ölçeklenir; vazgeçmek küçük itibar kaybı. Gosplan hedeflere göre yatırım payı önerir (`Plan.goalShares`), oyuncu isterse uygular.
- İlk ve revize hedefler (§14.2): `c.tg0` silinmez; revizyonlar tarih, neden ve o anki gerçekleşmeyle `c.revs`'te. Revize planın itibarı %60 ilk hedeflere, %40 revize hedeflere göre gerçekleşmeden. Geçmiş planlar tablosu ilk hedefe göre sonucu da gösterir.
- Gösterim (§14.3): "Plan süresi %X tamamlandı; bugüne kadarki performans %Y; plan sonu tahmini gerçekleşme %Z" (`Plan.outlook`, Gosplan'ın tahmin oranlarıyla).
- Ortak tahmin çekirdeği (§14.4): `Forecast.world` — dünya döngüsü, petrol fiyatı (oyunla aynı hedef işlevi `World.oilTarget`), tahıl fiyatı, etki alanı dövizi, yardım ve kredi geri ödemeleri, süresi dolan anlaşmalar. Planlar, kısa ve uzun vadeli uyarılar bu çekirdeği kullanır. Döviz uyarısının süre hatası 8 kampanyada %39'a indi (önce %100 sınırı gerekiyordu).
- Uzun vadeli erken uyarı (§14.4): `Warn.longRun` 60 ay (yılda bir ya da politika değişince, en sık 6 ayda bir; ~38 ms). Gıda, enerji, döviz, iç borç ve memnuniyet eşikleri; yalnızca kısa ufkun (18 ay) ötesindekiler uzun vadeli dosya olur. Her tahmin kaydedilir, süresi gelince isabet ölçülür (`lt.acc`); bildirilen güven isabet oranıyla kalibre edilir. Risk kalkınca kapanış notu nedenini ve bugünkü göstergeleri açıklar; ufkun ötesine kaydıysa "risk tamamen kalkmadı" der.
- Bakanlar, karar A (§16.1): kapasite, bilim puanı, bilim projeleri, istihbarat kapasitesi, ekonomi verimliliği, anlaşma kabulü ve dış güvendeki bakan yeteneği çarpanları kaldırıldı; yerlerine 1953 kadrosunun değerleri sabit (KALİBRASYON). Bakanın etkisi `CW.Ministers` ile: tavsiye kalitesi `q`, otomasyonda seçim kalitesi (KGB hedef sıralaması), uyarıların güveni ve ufku (önceden vardı).
- Bakan sağlığı (§16.2): sağlığı kötü bakanın uyarı güveni %25 düşer, bildirimleri iki ayda bir gelir; sağlık 0,3'ün altına inince emeklilik dosyası (kabul edersen en uygun aday atanır). Sayısal kapasite etkilenmez.
- İstihbarat (§16.3): KGB başkanı aralık genişliğini değil, raporun güven düzeyini ve hatalı değerlendirme olasılığını (zayıf başkanda %30'a kadar; tahmin merkezden fazla sapar) belirler.
- İç rekabet (§16.4): `Ministers.rivalry` — liderin yaşı ve sağlığı, halefiyet belirsizliği, başarısız plan, uluslararası kriz, uzun iktidar, kurumlar arası çıkar çatışması, yeni nesil kadrolar. Güç 90'ın üstünde ayda 0,05–0,2 aşınır; kurumlar arası anlaşmazlık dosyası (`inst_dispute`, yılda en çok bir). Prezidyum sekmesinde kaynaklarıyla gösterilir.
- Testler: hızlı 190/190, tam 223/223, tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, arayüz 60/60, sayfa JS hatası yok, bekçi 0 ihlal. Performans aynı makinede HEAD ile gürültü içinde (26,7 / 39,6 / 39,2 / 39,6 ms/ay; HEAD 27,1 / 31,0 / 33,5 / 40,6); uzun vadeli hesap ayda ortalama ~0,3 ms ekler.

### Aşama 12 — Arayüz, el kitabı, tarih kitabı (tamamlandı)
- Harita: "Bölgesel ilişkiler" katmanı (seçili ülkenin dostları, rakipleri, tehditleri ve ticaret ortakları; SSCB ve ABD seçili ülkenin güvenine göre) ve "Kutuplar" katmanı (Sovyet ve Batı blokları, bağımsız kutuplar ve etki alanları, bölgesel güçler). `ui/worldui.js`; seçim değişince yeniden boyama yeni `mapSelect` kancasıyla (çekirdek sarmalanmadı).
- Bilim ekranı: her alanda ekonomide kullanılan düzey ve yaygınlaşma çubuğu, yaygınlaşma hızı. Ekonomi: ticaret bağımlılığı tablosu ve iç borç yolu (aşama 10). Plan: stratejik hedefler ve iki ayrı performans (aşama 11). Ordu: teçhizat yaşı. Prezidyum: iç rekabet ve kaynakları.
- İstihbarat ekranı: bölge bölge istasyon ağı ve yürüyen programlar (otomatik olanlar işaretli); üç aylık KGB raporu tek bildirim (`KGB.quarter`).
- Tarih kitabı: "Dünyanın dönüşümü" bölümü (on yıllara göre rejim değişiklikleri, yeni güç merkezleri, savaşlar ve barışlar, kuruluşlar, bağımsızlıklar; bugünkü güç dengesi; Sovyet dış politikasının izi). Lider bölümlerinde "Neden ve sonuç" (büyüme ve biten planlar, ortaklıklar, bedel doğuran gelişmeler, halefe kalan ülke) — yalnız kayıtlardan. Kampanya kapanınca "Arşivler açıldı" eki: başlıca 24 ülkenin gerçek istikrarı ile son raporumuzun aralığı, gerçek koalisyon, gizli CIA faaliyeti, tüm kampanyanın CIA operasyonları arşivi (`s.cia.arch`), gerçek askerî güçler.
- El kitabı: yeni "Yaşayan dünya ve istihbarat" bölümü (güç odakları, üç eksen, bilinen dünya, KGB, bölgesel güçler ve kutuplar, kuruluşlar); ekonomi ve savaş bölümlerine V0.9 maddeleri; bakanlar maddesi karar A'ya göre.
- "pill gold" sınıfı `pill ben` olarak yeniden adlandırıldı (mat krem; altın süsleme yok).
- Testler: tam 224/224, arayüz 64/64 (yeni: harita katmanları, kitap ekleri), tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, sayfa JS hatası yok.

### Aşama 13 — Testler, uzun kampanyalar, performans, yayın (tamamlandı)
- İki tam kampanya 1953–2006 (tohum 3 ve 7): bekçi açıkken 0 ihlal, 0 geçersiz sayı; zamanlama koşusunda hedeflerin hepsi karşılandı (1950'ler 19–23 ms/ay, 1990'lar 35–39 ms/ay, 2006 kaydı 1,39–1,40 MB). Rapor `docs/PERFORMANS_0.9.md`.
- Uzun kampanyada bulunan sorun: küçük tarafsız Avrupa devletleri (İsviçre, İsveç, Finlandiya, İrlanda) kutup sayılıyordu. Kutup artık en güçlü devletin güç puanının %55'ini de istiyor (testi var).
- Sürüm 0.9 (`CW.VERSION`, package.json 0.9.0). Kayıt şeması 3; V0.8.8 kayıtları açık mesajla reddedilir.
- Son test seti: 225/225, tarih 21 bant 0 sapma, senaryolar 0 uygulanamayan karar, fuzz 0, arayüz 64/64, sayfa JS hatası yok, saldırgan KGB kampanyasında bekçi 0 ihlal.
- Yayın: V0.9 yeni bir sayfa olarak yayınlandı; V0.8.8 sayfası, süren kampanya ve kayıtları bozulmasın diye olduğu gibi bırakıldı.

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

### V0.9.2 teslim kapanışı
- Son altı komut çıkış0; Toplam: 277 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 68 geçti, 0 kaldı. Kaynak `7daa46bb71299a5c09dcd07cb1da687774aa5bb1`, Actions49371116951.
- İki1978 kayıt için doğrudan migration tekrarı/tam JSON döngüsü ve36’şar aktif ay doğrulandı; kaynağın SHA-256’sı değişmedi.
- Ekonomi, kredi, tarım ve performans kalibrasyonu/ölçüm sınırları ile commit/kaynak/tarih bandı tablosu: [V092_SONUC_RAPORU.md](V092_SONUC_RAPORU.md).
- VERSION3/SCHEMA0.9 korundu; sürüm0.9.2 en son artırıldı. V0.9.3 geliştirmesi başlatılmadı.

### V0.9.3 / 01 — Lider kanalı ve koşullu taahhüt temeli
- `statesmanship.js` mevcut Diplomacy değerleme, imza, madde başlatma ve hak kapatma yollarına bağlandı; ikinci anlaşma motoru kurulmadı. Liman, BM/kriz desteği ve askerî işbirliği kısıtı, önceki maddeye bağlı aşamalar ve lider görüşme kaydı eklendi. Persona sayıları tarihsel suçlama değildir.
- Migration10 ek alanları deterministik hazırlar; devlet anlaşmalarını/statülerini değiştirmez. Bilinen dünya anlık görüntüsüne gizli özellikler eklenir; arayüz doğrudan okumayacak.
- `node tests/statesmanship.cjs`: 7/7 geçti, yaklaşık2sn; ilk kayıt döngüsü hatası yeni oyunda eksik reviews varsayılanından geldi, varsayılan başlangıçta oluşturuldu. Önizleme saflığı, vade/koşul, lider değişimi ve ret atomikliği denetlendi. Tam altı komut CI’da bekleniyor; V0.9.3 tamamlanmadı.

### V0.9.3 teslim kapanışı — 15 Aralık 2026
- Lider görüşmeleri, kişisel/devlet hafızası, koşullu siyasi haklar, kaynaklı ABD rekabeti ve gerçek kriz tavizleri mevcut motorlara bağlandı. Sayısal kişilikler kalibrasyondur; tarihsel suçlama değildir.
- Kaynak73e1627 / Actions49432962830: altı zorunlu komut,277 unit,21 tarih bandı,7 senaryo,43 hedefli,102 tarayıcı kontrolü ve12 tam politika kampanyası geçti. Son kampanyalarda8×Ocak2006,4×gerçek çöküş; Guard/NaN/uygulanamayan karar0.
-10 migrasyon idempotent; iki1978 kaydı V092 yükleyicisiyle karşılaştırıldı. VERSION3/SCHEMA0.9 değişmedi. Son rapor: V0.9.3_CHANGELOG.md; ham sayısal kanıtlar V093_KAMPANYA_SONUCLARI.json ve V093_PERFORMANS_SONUCLARI.json.
- Sürüm numarası sonunda0.9.3 yapıldı.1953ortalama25ms ve1,5MB kayıt hedefleri açık olarak raporlandı; V0.10 başlatılmadı.
