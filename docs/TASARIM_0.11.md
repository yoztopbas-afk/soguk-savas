# V0.11 tasarımı: birbirine bağlı dünya

Durum: taslak, 25 Aralık 2026 (7. sürüm, tasarım donduruldu). V0.10.5 yayınlandı.
**Karar** = kullanıcı istedi ya da onayladı. **Öneri** = henüz onaylanmadı.

## 1. Ne istiyoruz
Oyun temelde gerçekçi hissettirsin, ayrıntıda boğmasın. (Karar)

Bugünkü eksik: oyuncu karar veriyor, sonucu çoğunlukla kasada bir sayı olarak görüyor. Hedef: **her ekonomik karar başka şeyleri gerçekten değiştirsin ve oyuncu bunu ilgili yerde görsün.** Petrol anlaşması fabrikayı, fabrika rafı, raf halkı, halk siyaseti etkiler.

**Kural (öneri):** yalnızca kasayı değiştiren yeni bir ekonomik karar eklenmez.

### Ana döngü (öneri), İran örneği
1. **İhtiyaç:** sanayi büyür, petrol yetmemeye başlar. İran'da petrol var, o da fabrika istiyor.
2. **Anlaşma:** biz makine veririz, İran petrol verir.
3. **Yatırım:** orada rafineri kurulur. Petrol artar, İran zenginleşir.
4. **Rakip:** ABD, İran'ın bize ne kattığını görür; daha iyi fiyat ya da silah önerir.
5. **Seçim:** fiyatı artırırız, güvence veririz ya da başka kaynak ararız.
6. **Değişim:** zenginleşen İran daha çok şey ister, belki kendi yoluna gider. Yeni bir ihtiyaç doğar.

## 2. Para
- **Karar:** hazine bitince kendiliğinden eksiye düşer; eksi hazine borçtur. Oyuncuya "borç mu, emisyon mu" diye sorulmaz. Borçlu yaşamak tek başına ceza değildir.
- Gösterge artıda "Hazine: 12 mlr ₽", ekside "Borç: 143 mlr ₽". Fazla önce borcu azaltır, sonra birikir.
- Borç ekonomiye göre büyüdükçe pahalılaşır: önce faiz, sonra daha pahalı borç, en sonda boşalan raflar. Eşikler görünür.
- **Karar:** ruble iç borcu ile döviz dış borcu ayrı tutulur ve ayrı gösterilir.
- **Karar:** borç otomatik ceza değildir. Borç arttıkça faiz gideri ve yeni projenin finansman maliyeti büyür; verimli yatırım ekonomiyi büyütüp borç yükünü hafifletebilir.
- Üst çubukta büyük sayı hazine (ya da borç), küçük sayı aylık değişim olur. V0.10.5'te tersidir; burada düzeltilir. Nakit varken iç borç gizlenmez.
- Emisyon ve faiz ayarı "Gelişmiş" bölümüne iner; varsayılan olarak bakanlık yönetir.
- **Karar:** ruble ve döviz birbirine çevrilebilir. Döviz → ruble kolaydır (mal alınıp içeride satılır, raflar da dolar). Ruble → döviz pahalı ve sınırlıdır (ihracata mal ayrılır, altın satılır). Oran işlemden önce görünür; gidip gelerek kazanç olmaz.

## 3. Kaynaklar
**Karar:** 5 kaynak, bütün ülkelerde.

| Kaynak | Örnek yerler | Eksikliği neyi vurur |
|---|---|---|
| Petrol ve gaz | Bakü, Batı Sibirya, Ortadoğu, Venezuela, ABD | enerji maliyeti ve üretim |
| Kömür ve demir | Donbas, Kursk, Polonya, Ruhr, Avustralya | ağır sanayi ve altyapı |
| Metaller (bakır, boksit, krom, nikel) | Kazakistan, Norilsk, Şili, Zambiya, Gine, Türkiye | elektronik, savunma, ileri teknoloji |
| Uranyum | Kazakistan, Doğu Almanya, Çekoslovakya, Kanada, Kongo | nükleer enerji ve araştırma |
| Tahıl | Ukrayna, Kazakistan, ABD, Kanada, Arjantin | gıda ve memnuniyet |

- Altın ayrı kaynak değildir; bugünkü altın rezervi olarak kalır.
- Her ülkede yalnızca önemli olanlar yazılır; kaynağı olmayan ülke de olur. Ülke dosyasında tek satır.
- **Karar:** oyuncu yalnızca fazla / yeterli / eksik durumunu ve tedarik paylarını görür. Arz-talep hesabı arkada sayısaldır; küçük bir anlaşma bütün ülkenin eksiğini kapatamaz.
- **Karar:** kaynağın ülkede bulunması yetmez; çıkarmak ve satmak için yatırım (üretim kapasitesi) gerekir.
- **Karar, tedarik payları:** her kaynak için nereden geldiği görünür. Örnek: petrol yerli %55, İran %25, Irak %15, diğer %5. Tek ülkeye bağımlılık önceden uyarılır. Çözümü oyuncu seçer: yerli üretime yatırım, ilişkiyi korumak ya da yeni tedarikçi.
- **Karar:** eksik kaynak yatırımı durdurmaz, yalnızca yavaşlatır.
- **Karar, üretim merkezleri:** 65 merkez (Bakü, Batı Sibirya, Norilsk, Ruhr...) siyasi bölgeden bağımsız noktalardır; bazıları tarihî yılında açılır. Bölge "kim alabilir", merkez "ne nereden geliyor" sorusuna cevap verir.
- Yerler ve tarihler yazılmadan önce kaynaktan doğrulanır.

### Dünya pazarı (karar)
Bugün petrol fiyatını olaylar (şok, savaş, OPEC) belirler, tahıl fiyatı rastgele oynar; üretimin etkisi yoktur.
- Beş kaynağın her birinin dünya arzı, talebi ve fiyatı arkada hesaplanır. Bütün ülkelerin üretimi ve yatırımı sayılır. Olaylar arz ya da talebi değiştirerek etki eder.
- Çok üretim fiyatı düşürür: her yere petrol yatırımı yapan oyuncu kendi gelirini azaltır. Elektronik talebi metali, kötü hasat tahılı pahalılaştırır.
- Ekranı yoktur: fiyatın yanında ok ve tek cümlelik sebep.

## 4. Ticaret
Bugünkü durum (V0.10.4 kodundan ölçüldü): İran'la 1. düzey anlaşma 1953'te yılda net 0,75 mn $ getirir. Alınan mal hiçbir yere yaramaz. 1980 kaydında bütün anlaşmaların net getirisi yaklaşık 20 mn $, statüden gelen döviz ise 4,5 milyar $.

Öneri:
- Anlaşma gerçek mal değişimi olur: ne sattığımız, ne aldığımız bellidir. Alınan mal enerjiye, sanayiye ya da raflara yarar.
- Sonuç imzadan önce tek satırda yazar. Miktar ve sevkiyatla uğraşılmaz.
- **Karar:** müttefiklik kasaya otomatik para yağdırmaz. Yeni pazar, kolay hammadde, ucuz ticaret ve yatırım kapısı açar. Bugünkü statü geliri (`influence.js`, `STW`) kademeli azaltılıp ticarete taşınır; aynı gelir iki kez sayılmaz, geçiş ekonomiyi bir anda çökertmez.
- **Karar:** ülke ABD'ye geçince ticaret kendiliğinden kesilmez; şartlar kötüleşebilir, pay azalabilir. Kesilme ancak ambargo, savaş ya da kamulaştırmayla olur.

## 5. Yatırımlar
- **Karar:** sayı sınırı yoktur; borçla da yapılır.
- **Karar:** getiri kesin değildir, bazı yatırımlar zarar eder. Aynı alana yığılınca getiri düşer. Aynı anda çok inşaat maliyeti ve süreyi artırır; oran başlatmadan önce yazar.
- **Karar:** her yatırım para kazandırmaz. İran'da rafineri petrol ve döviz, içeride konut programı halkın memnuniyetini, Çekoslovakya'da elektronik fabrikası teknoloji ve verim getirir.
- **Karar, yatırım sekmesi:** ekonomi haritasında ülkeye tıklayınca açılır. *Seçenekler*: bedel, süre, getiri, risk, ne kazandırır, ne götürür. *Mevcut*: bizim ve ABD'nin yatırımları, konulan para, bugüne kadarki getiri.
- Risk önceden yazar: güvenli / riskli / büyük kumar.
- Yurt içi: petrol sahası, fabrika, konut, demiryolu, elektronik. Yurt dışı: baraj, çelik fabrikası, rafineri, maden, sanayi bölgesi.
- Yabancı ülkedeki yatırım o ülkeyi de değiştirir: zenginleşir, bağı artar, istekleri büyür.
- **Karar:** ekranda geri sayım olmaz. İnşaat arkada sürer, tarihi yalnızca yatırım listesinde yazar, bitince kısa haber gelir.
- **Karar, müttefik kaybı yatırım kaybı değildir.** Ülke uzaklaşırsa ilişkinin ne kadar bozulduğuna göre: ortaklık sürer, şartlar değişir, ülke tesisi satın alır ya da kamulaştırır (diplomatik kriz). Statü değişimi kendiliğinden ekonomik kopuş yaratmaz.
- **Karar, eskime:** bakım gideri getiriden kendiliğinden düşer. Tesis 20-25 yılda eskir, getirisi azalır. Küçük tesisleri bakanlık yeniler. Büyük tesiste oyuncuya tek karar gelir ve **her seçeneğin bedeli ile sonucu önceden yazar**. Örnek (rakamlar temsilî), Abadan rafinerisi, bugün yılda 38 mn $, 5 yıl sonra 20:

| Seçenek | Bedel | Sonuç |
|---|---|---|
| Yenile | 0,7 mlr ₽ + 90 mn $, 8 ay düşük üretim | 20 yıl daha yılda 66 mn $ |
| Yerli makineyle yenile | 1,2 mlr ₽, 16 ay düşük üretim | 15 yıl yılda 50 mn $ |
| Olduğu gibi bırak | yok | getiri her yıl düşer, kaza riski artar |
| Ülkeye sat | yok | bir kez 140 mn $, bağ artar, petrol payı azalır |

- Liste: koyulan para, bugüne kadarki getiri, durum. Mevcut programlar, `FX.BIG` projeleri ve sanayi bölgeleri bu listede birleşir.

## 6. ABD ve diğer ülkeler
**Karar:** ABD bir oyuncu gibi oynar: sürekli hamle yapar, bazısı tutar bazısı tutmaz. Kendi çevresiyle ticaretini büyütür, bizim eksenimizdeki ülkeleri çıkarmaya çalışır, bize en çok destek vereni hedefler.

| Kim | Nasıl oynar (karar) |
|---|---|
| ABD | Bütçesi, hedefleri ve sürekli hamleleri var |
| 10-12 orta güç (Çin, Hindistan, Fransa, Japonya, Brezilya, Mısır...) | Kendi büyük hedefi var: sanayileşmek, bölgesinde lider olmak, bağımsız kalmak |
| Diğerleri | Tek isteği var: zenginleşmek, güvenlik ya da kaynağını iyi satmak |

- Zenginleşen ülke üst kademeye çıkabilir: "çevreden merkeze".
- **Karar:** başarı şansa değil, duruma bağlıdır. Sağlam ülkede darbe tutmaz, çürük ülkede büyük olasılıkla tutar; şans yalnızca arada konuşur.
- Öneri: girişim tek zar değil süreçtir (para ve adam → gerginlik → darbe); her aşamada fark edip karşılık verilebilir. Başarısız girişim de iz bırakır.
- Öneri: ABD hedefi seçerken ülkenin bize değeriyle koparma ihtimalini birlikte tartar. Sağlam ülkeye ticaret ve krediyle yavaş yaklaşır, zayıf olana sert girer. Bazen zor ama değerli bir hedefi de dener.
- Tutmayan yöntemi yinelemez, değiştirir.
- Öneri: aynı başarı kuralı KGB için de geçerlidir. ABD'ye doğrudan büyüme bonusu verilmez.
- **Karar:** hamle gerçek bir yatırımı ya da müttefiki kaybettirebilir; önceden uyarı gelir, savunma şansı vardır.
- **Karar:** sürekli hamle sürekli pencere demek değildir. Çoğu haber ve istihbarat olarak akar; pencere yalnızca karar gerektiğinde açılır.

- **Karar:** ABD'nin de bütçesi sınırlıdır; başarısız yatırımları ve iç siyasi sorunları olur. Oyuncunun her başarısına otomatik karşılık vermez.
- Hedef seçiminde bize kattığı değer sayılır: petrolümüzün dörtte birini veren İran, bize katkısı olmayan aynı büyüklükte bir ülkeden değerlidir.

### Güçlenen müttefik (karar)
Gelişmek Moskova'dan uzaklaşmak demek değildir. Güçlenen müttefik sadık kalabilir, eşit ortaklık isteyebilir, bölgesinde nüfuz kurabilir ya da bağımsız ticaret yapabilir. Sonucu ilişkiler, Moskova çizgisi (`CW.Line`) ve ülkenin mevcut hedefleri belirler; yeni bir sadakat sistemi kurulmaz.

### Orta güçlerin rekabeti (karar)
Üç rekabetle başlanır: Hindistan-Pakistan, Mısır-İsrail, İran-Irak. Mevcut `CW.Ties` ve `Region.AGENDA` genişletilir. İşe yararsa sayı artar.

## 7. Toprak
**Karar:** savaş derinleşmez: birlik yönetimi, cephe planlama ya da yeni savaş ekranı yok. Değişen, savaşın dünyada bıraktığı izdir. Kural bütün ülkeler için aynıdır.

**Bugünkü durum (V0.10.5 kodu):** bölge kontrol yüzdesi, cephe hattı ve toprak devri var. Ama çoğu ülke haritada tek parça olduğundan sınır savaşı toprak değiştirmez (`Mi.endWar` ana bölgeyi korur). İç savaş ateşkesinde ülke bölünmez: kontrolü yarıyı geçen taraf hepsini alır.

### Bölgeler (karar)
- Eyalet sistemi kurulmaz. Büyük ve orta ülkelerde kopabilecek 1-3 bölge ayrılır; dünyada 94. Çin gibi çok büyüklerde fazlası olabilir. Küçük ülke bölünmez, bütün olarak el değiştirir.
- Bölge yalnızca üç şey bilir: sahibi, kaynağı, bütünleşme aşaması. Yatırım ülke düzeyinde kalır; tesisin hangi bölgede olduğu yazar, bölgeyle birlikte el değiştirir.
- Haritadaki bu parçaları iç savaş, ülkeler arası savaş ve barış masası ortak kullanır.
- Sakin bölge oyuncunun önüne gelmez ve aylık hesaba girmez.
- Sınırlar gerçek il sınırlarından üretilir. Onaylı liste: `BOLGE_LISTESI_0.11.md`.
- **Karar:** talep, stratejik ilgi, eski bağ ve ayrılıkçılık ayrı tutulur. Tarihî önem kendiliğinden toprak talebi doğurmaz (örnek: SSCB'nin Boğazlar isteği üs ve geçiştir; Alaska eski bağdır).
- **Karar:** 1953 başlangıç sahiplikleri (Güney Yemen, Batı Yeni Gine, Trieste, Okinava...) V0.11'de veri olarak yazılır, V0.11.4'te devreye girer.

- **Karar:** bölge devrinde nüfus, iş gücü, üretim, kaynak ve oradaki yatırımlar da geçer; eski sahibin ekonomisi o kadar küçülür. Hiçbir şey iki ülkede birden sayılmaz. Bölgenin eski bağlılığı bütünleşene kadar sürer. (Bugün `Mi.transfer` yalnızca haritadaki sahibi değiştirir; GSYH ve nüfus yerinde kalır.)

### İç savaşın sonu (karar)
Zafer ya da yenilgi dışında beraberlik üç biçimde biter:

| Sonuç | Ne zaman |
|---|---|
| Bölünme | İki taraf da kendi bölgesini sağlam tutuyor ve arkalarında birer destekçi var. Her bölge elinde tutanın olur |
| Ortak hükümet | İkisi de yorgun, dış destek zayıf (Laos 1962) |
| Donmuş çatışma | Anlaşma yok, savaşacak güç de yok; sonra alevlenebilir |

Bölünemeyen küçük ülkede yalnızca son ikisi olur. Bölünen ülkenin kaynakları da bölünür. İki parça sonradan savaşla ya da masada birleşebilir. Dünya küçük devletlere dağılmasın diye bölünme seyrek kalır.

### Ülkeler arası savaş (karar, seyrek)
Savaş sürerken bütün bölgeler işgal edilebilir. Sonuç hedefe ve elde tutulana bağlıdır:

| Hedef | Kazanınca |
|---|---|
| Sınır bölgesi | Elde tutulan bölgeler alınır, ana ülke yaşar |
| Rejim değişikliği | Toprak alınmaz, ülke bütün olarak uydu olur |
| Tam ilhak | Hepsi; en uzun direniş ve en sert ABD tepkisi |

- Ateşkeste herkes elindekini tutar.
- Örnek, NATO'dan ayrılmış Türkiye: Kars, Ardahan ve Artvin riskli, Boğazlar ve Trakya kumar, tam ilhak oyunu bitirebilecek bir hamledir. NATO dışında olmak ABD'yi tamamen durdurmaz.
- Toprak masada (satın alma, takas, barış) ya da bölgenin kendi isteğiyle de el değiştirir. Aynısı SSCB'ye de olur (örnek: Kuril Adaları).
- Tarihî iddia, zayıflamış ülke ya da kaybedilmiş savaş gerekir. `empire.js`'teki iddia listesi genişletilir.

### Bütünleşme (karar)
İşgal (taralı, az kaynak, direniş) → ilhak (resmî, huzursuz, eski sahibi geri ister) → bütünleşmiş (tam verim). Hızını halkın yakınlığı, yatırım ve istikrar belirler; baskı ve yoksullukta durur, isyana dönebilir. Arkada ilerler, aşama değişince kısa haber gelir. Yeni cumhuriyetlerin mevcut sistemi genişletilir. Toprak toplamak barışçıl yakınlaşmadan çoğunlukla daha kârlı olmamalıdır.

### Cumhuriyetleri Rusya'ya katmak (karar)
Tarihî karşılığı: Karelo-Fin SSC 1956'da RSFSC'ye özerk cumhuriyet olarak bağlandı.
- Moskova çizgisine bağlı kilit yoktur. Federal yapı yasasına, cumhuriyetin güvenine ve milliyetçiliğine, cumhuriyet kadrolarının gücüne bakar. Konfederal birlikte kapalıdır; sebebi üstünde yazar.
- **İkna:** yavaş, yatırım ve güven ister, kalıcıdır. **Dayatma:** hızlı, direniş ve milliyetçilik biriktirir. Çizgi bunun nedeni değil sonucudur: dayatma Stalinist yöne iter.
- Karelya kolay, Belarus orta, Ukrayna, Gürcistan ve Baltıklar çok zordur.
- Kazancı ayrılma hakkının kalkması ve güçlü merkez; bedeli birikip sonradan patlayabilen milliyetçiliktir.
- Statünün kalkması ulusal kimliği ve ayrılıkçı hareketi silmez; cumhuriyet arkada izlenmeye devam eder. İknayla katılanda milliyetçilik zamanla azalır, dayatılanda gizlice birikir.

## 8. Harita
- **Karar:** düz harita ile dönen küre arasında tek düğmeyle geçilir. İkisi aynı ülke verisini kullanır; aynı anda yalnızca biri çizilir.
- **Karar:** ana harita sade kalır: ülkeler, nüfuz, savaş, kriz. Yatırım, kaynak ve ticaret hatları **ayrı ekonomi haritasındadır**; açılmadıkça çizilmez.
- **Karar:** ekonomi haritası tektir; kaynaklar, ticaret ve yatırımlar gizle/göster düğmeleriyle açılıp kapanır. Uzaktan yalnızca büyük kaynaklar, yaklaştıkça hepsi görünür.
- **Karar:** bölge sınırları uzaktan görünmez, yakınlaşınca silik belirir; numara yalnızca geliştirmede görünür. Talepler normalde haritada gösterilmez, yalnızca bölgeye tıklayınca yan panelde yazar; sahibi ile isteyen arasında savaş ya da kriz varken bölge kesik çizgili çerçeveyle işaretlenir. Tarama, sömürge ve işgale ayrılmıştır. Kaynağı olmayan bölge nötr renktedir. Çok küçük bölgeler tıklanabilir noktadır.
- **Karar:** ülke adları toprağın içine gömülüdür, ülkenin biçimine ve o andaki sınırına kendiliğinden uyar; SSCB ve ABD kalın beyazdır.
- **Karar:** çizgiler akar ve hepsi aynı kalınlıktadır. Ülkeye tıklayınca onun çizgileri öne çıkar.
- **Karar:** çizim SVG yerine WebGL 2 ile yapılır; çizgileri de ekran kartı çizer. Yazı ve simgeler üstteki canvas'tadır.
- Ölçüm (deneme sayfası, 25 Aralık, kullanıcının bilgisayarı, AMD Radeon tümleşik, 1537×809, 200 ek hat): ortalama 60, en yavaş anlarda 59 kare/sn. Bu yalnızca haritanın hızıdır; V0.11'de oyunun içinde yeniden ölçülür. Çizgileri canvas çizerken 798×451'de 51 ve 30'du.
- Kabartma: Natural Earth kaynaklı, 8192×4096, WebP yaklaşık 1,4 MB. Bütün deneme sayfası 2,6 MB.
- WebGL 2 açılmazsa bugünkü SVG harita yedek kalır (karar).

## 9. Sınırlar
- "Neden?" açıklamaları bugünkü hâliyle yeterlidir. (Karar)
- Kademeli Comecon üyeliği, diplomatik kapasite, bekleme süresi ve cezalı hedef eklenmez. (Karar)
- Yıllık pencere sayısı artmaz (`Events.busy`, `TUNE.pace`).
- Tek çevrimdışı HTML, deterministik RNG, emoji yok, arayüzde altın renk yok.

## 10. Aşamalar (öneri)
Sistemler ayrı ayrı değil, birlikte çalışan küçük bir bütün olarak kurulur.
1. **V0.10.5:** arayüz yenileme.
2. **V0.11:** yeni harita: düz, küre ve boş ekonomi haritası; bölge sınırları ve bölge verisi de burada kurulur. Oyunun hesabı değişmez.
3. **V0.11.1:** ana döngü, az sayıda ülke ve 2-3 kaynakla baştan sona: hazine ve borç, ticaret, yatırım, ABD'nin karşılığı, müttefik kaybında yatırımın dört sonucu, basit petrol fiyatı. **Burada durup oynanır.**
4. **V0.11.2:** beğenilirse bütün ülkelere ve 5 kaynağa ve dünya pazarının tamamına yayılır; orta güçler kendi hedefleriyle oynar.
5. **V0.11.3:** refahın karşılığı, somut iç yatırım ve iç siyaset (bölüm 14).
6. **V0.11.4:** toprak: önce iç savaşta bölünme ve bütünleşme, sonra ülkeler arası toprak değişimi, en son cumhuriyetleri katma.
7. **V0.12:** müttefikler arası ilişkiler, 1980 sonrası, tesis eskimesi, yeni lider için devir özeti.

**Devir özeti (karar):** borç ve yatırımlar yeni lidere zaten geçer. Geçişte tek özet gösterilir (borç, büyük yatırımlar, bağımlılıklar) ve liderin görüşüne uygun bir tepki gelir. Ayrı sistem kurulmaz; `CW.Heritage` kullanılır.

**Tasarım burada dondurulur.** Yeni fikirler "Sonra bakılacaklar"a yazılır ve V0.11.1 oynandıktan sonra değerlendirilir.

## 11. Ölçüm
- Pasif oyun tarih bantlarında kalır; bantlar gevşetilmez.
- Her şeye borçla yatıran oyuncu ne kesin kazanır ne kesin batar.
- Döviz → ruble → döviz her koşulda zarar eder.
- ABD girişimlerinin sayısı, türü, hedefi ve başarı oranı öncesi/sonrası yazılır; tek tür ya da tek hedef baskın olmaz.
- Harita: kullanıcının bilgisayarında tam ekranda en az 50 kare/sn.
- Ay ilerletme süresi izlenir (V0.10.5'te arayüzle 23,7 ms).
- Kaynak çeşitlendiren oyuncu dış krizden daha az, tek kaynağa bağlı olan belirgin etkilenir.
- Aşırı borç faiz ve raf sorunu doğurur; verimli yatırımla toparlanabilir.
- Müttefiki kalkındırmak hem ekonomik hem siyasi sonuç üretir.
- Detant karşılıklı fırsat, sert rekabet iki tarafa da bedel getirir.
- Stalinist yönetim doğru oynanırsa ayakta kalabilir, reformcu yönetim kendiliğinden en iyi yol olmaz. **Açık sorun:** Stalinist ölçüm oyunlarının üçü de çöküyor (V0.10.3.1); yeni ekonomi bunu kötüleştirmemeli.
- Toprak: 1953-1991 arası bölünen ve toprak değiştiren ülke sayısı yazılır; dünya dağılmaz. Yalnızca toprak toplayan oyuncu barışçıl oyuncudan belirgin üstün olmaz.

## 12. Sonra bakılacaklar
- Henüz yok.

## 13. V0.11.2

Parça parça yapılır. Bu belgede yalnız kullanıcının yazdığı parçalar bulunur.

### 13.1 Kim kime muhtaç (karar, 26 Aralık 2026)

**Önceki durum:** ülkeler güveni ve ilişkinin derinliği yeterliyse bedelsiz ortak oluyordu (1961 kaydında 26 ülkeden 25'i). Ayrılan ülkenin sebebi çoğu zaman yazmıyordu.

**Hesap (`CW.Needs`, `sim/needs.js`)**
- Sabit ülke listesi yoktur; hesap yalnız o anki durumdan çıkar ve her kalemin adı vardır.
- *Onun bize ihtiyacı (0–100):* ABD ambargosu ve baskısı, savaş, düşman komşu, başka silah satıcısı, alıcı ya da kredi kaynağı olmaması. ABD ile iyi ilişki ve Batı paktı üyeliği düşürür.
- *Bizim ona ihtiyacımız (0–100):* eksik malımızı satması (`CW.Supply`), konumu, ekonomisinin büyüklüğü.
- İhtiyaç hızlı artar, yavaş azalır. Doğu Avrupa uyduları hesaba girmez.

**Yakınlaşma (ekonomik ortak, stratejik ortak, müttefik)**
- *Muhtaç ülke* şart koşmaz ve kendisi başvurabilir. İstersek biz bir şey isteriz: üs ya da ucuz mal. İstemenin bedeli vardır: güven düşer, ihtiyacı bitince kalma ihtimali azalır.
- *İki tarafa da gidebilen ülke* tek ve somut bir şey ister. İstek hedefinden gelir: sanayi → baraj ya da fabrika, güvenlik → silah, ötekiler → kredi ya da ticaret. Zaten verdiğimiz şey yeniden istenmez. Bizim ona ihtiyacımız arttıkça istek büyür. Yeni anlaşma türü yoktur; `Loop` yatırımı ve mevcut `Diplomacy` maddeleri kullanılır.
- Bedel imzadan önce yazar. Verilen söz izlenir: inşaatı durdurmak, taksiti bir yıl ödememek ya da anlaşmayı erken feshetmek güven kaybettirir.
- Reddetmenin cezası yoktur. Ülke bugünkü statüsünde kalır; Washington ile arası iyiyse ona biraz yaklaşır.
- Güven, derinlik ve Batı paktı koşulları aynen sürer; muhtaç olmak bunları kaldırmaz.

**Ayrılma**
- Muhtaçken ortak olan ülkenin ihtiyacı azalınca bir kez haber verilir: neden, yaklaşık ne zaman biteceği ve kalma ihtimali.
- İhtiyaç bitince ülke bir kez karar verir. Çalışan tesislerimiz, güven ve tutulan sözler kalma ihtimalini artırır; bozulan söz ve bizim isteklerimiz azaltır. Çekiliş tohuma bağlı sabittir, oyunun rastgele sırasını değiştirmez.
- Statüsü düşen her ülkenin sebebi bildirimde ve ülke ekranında yazar. Sebepsiz ayrılık hatadır (testi var).

**Tıklama**
- Ülke ekranında tek satır: kim kime, neden muhtaç.
- Yakınlaş emri bütçeye sığan isteği kendisi karşılar. Sığmayanlar tek dosyada, toplam bedeliyle sorulur. Muhtaç ülkelerin başvuruları da tek dosyada gelir ve "Kredi, silah ve yardım isteklerini kabul et" kuralına girer.

**Düzeltme (karar, 27 Aralık 2026)**
- Zengin ülke (kişi başı geliri ABD'nin %30'u ve üstü, büyük ekonomide %20) kredi, silah ya da baraj istemez; indirimli petrol-gaz, büyük makine siparişi ya da geniş ticaret ister. Bedel döviz geliri kaybıdır.
- Kurak ülkede baraj yerine sulama ve liman tesisi kurulur. Olağan seçim "rejimin sürekliliği" hedefini öne çıkarmaz.

### 13.2 Büyüyen sanayi mal ister (karar, 26 Aralık 2026)

**Önceki durum:** metal eksiği sabit bir sayıydı (0,04). Sanayi büyüse de değişmiyor, üretime de dokunmuyordu. Uranyum hesabı yoktu.

**Kurallar**
1. Metal ihtiyacı ağır sanayi, savunma ve elektronikle büyür. Yerli üretim yalnız yatırımla ve Norilsk gibi merkezlerle artar. Tahıl ihtiyacı nüfus ve gelirle büyür, kötü hasatta açılır. Uranyum ihtiyacı nükleer santral ve silah programıyla başlar; öncesinde hiç görünmez. Petrol SSCB'de bol kalır. SSCB hammadde zengini bir ülkedir, her mal birden eksik olmaz.
2. Eksik mal ilgili sektörün büyümesini yavaşlatır, durdurmaz. Fazlası sınırsız kazanç vermez.
3. Bakanlık olağan ihtiyacı dövizle kendiliğinden alır. Oyuncuya yalnız kalıcı ve büyük eksik gelir. Hiçbir şey yapmayan oyuncu tarih bantlarında kalır; bantlar gevşetilmez.
4. Tedarikçi kaybı, ambargo ya da kötü hasat eksiği gerçekten açar. Sebebi yazar.

**Ekran**

5. Ekonomi → Durum ve kararlar'da tek kart: hangi mal eksik, neden, büyümeye etkisi. En çok üç çözüm: yerli yatırım, dış yatırım, ticaret. Her birinde bedel, süre, eksiğin ne kadarını kapattığı ve tek tuş. Ülkeyi oyun önerir (güveni yeten, o malı satan). `Loop.start` ve `Diplomacy.propose` kullanılır.
6. Yeni pencere ya da elle takip ekranı yoktur. Eksik yoksa kart da yoktur. Uyarı mal başına yılda en çok bir kez. "Önemliye kadar" durma sayısı artmaz.

**Nasıl çalışır** (`sim/supply.js`, katsayılar `TUNE.supply`)
- İhtiyaç = üretimin payları × yıllık malzeme tasarrufu. Elektronik payı tüketim sanayisi ile bilgisayar düzeyinin çarpımıdır.
- Yerli metal, ağır sanayi sermayesiyle ve oyuncunun açtığı madenlerle büyür. Madenler yıllar içinde fakirleşir.
- Ticaretle gelen malın yalnız yarısı metal sayılır. Karşılığında verilen makine ağır sanayinin yatırımından eksilir. Eksiği kapatan metal ayrıca üretim primi vermez.
- Bakanlık ihtiyacın en çok %11'ini dünya pazarından alır; Amerikan baskısı bu payı daraltır.
- Kalan eksik 12 aylık ortalamayla ilgili sektörün yatırım verimini düşürür (en çok %30; otomasyonda bunun yarısı). Üretim düşmez, büyümesi yavaşlar.
- Tahılı bakanlık önceden olduğu gibi dövizle alır. Tahıl eksiği büyümeyi değil kasayı, döviz bitince de rafları etkiler; kart bunu açıkça yazar.
- Uranyumda Kazakistan 1956'dan, Doğu Almanya ve Çekoslovakya savaş sonrası ortak madenlerden katkı verir; uydu olmaktan çıkarlarsa bu mal kesilir.

**Ek kurallar (karar, 26 Aralık 2026): etki küçüktü**
- Metal eksiği yurt içi yatırımları, devlet programlarını ve silah projelerini geciktirir. Eksik büyüdükçe gecikme artar, inşaat hiç durmaz (hız en az %40). Taksit de aynı oranda yavaşlar; toplam bedel artmaz. Metal madeni önceliklidir ve yarı gecikir; yoksa eksik kendi çözümünü boğar.
- Süren her inşaat metal ihtiyacına eklenir (yıllık gerçek harcamanın %14'ü). Çok yatırım yapan daha çok metal ister.
- Yatırım listesi "5 ay gecikti: metal yetmiyor" yazar. Yeni yatırımın bitişi, başlatmadan önce bugünkü gecikmeyle gösterilir.
- Kalıcı eksik elektronik ve ev aletleri üretimini azaltır; rafları en çok 6 puan düşürür. Sebep raf dökümünde ayrı satırdır.
- Dış tesis önerisi en kötü tahminde bile eksiğin dörtte birini kapatır. Gerekirse daha büyük tesis önerilir; ülke ekonomisi bunu taşıyamıyorsa öneri çıkmaz.
- Yatırımcı oyuncu kartı 1960'larda görür; pasif oyuncu tarih bantlarında kalır.
- Yerli tesis (maden kombinası, sulama, uranyum madeni) eksiğe göre büyür: yolda olan çözümler düşüldükten sonra kalan eksiğin %75'ini hedefler. En çok olağanın 3 katı olur. Bedel aynı oranda, süre en çok 1,5 kat artar.
- Bedel, kasadaki para ve bugünkü bütçeyle karşılanamıyorsa kart borçla ödenecek kısmı yazar.
- Kart bütün kaynakları tek ülkeye bağlamaz: ihtiyaçtaki payı %15'i aşacak ülke yerine, eksiğin en az dörtte birini kapatan başka ülke varsa o önerilir. Zaten mal aldığımız ülke sınırı aşacaksa önerilmez (oyuncu ülke ekranından yine yapabilir; bir tedarikçi kaybedildiyse uyarıyla önerilir); ilk kez alınacak ülke bağımlılık uyarısıyla önerilebilir. Ticarette güveni −20'nin altındaki ülke önerilmez; anlaşmayı ülke yine kendisi kabul eder.

**Ölçüm:** en az 3 tohum ve 1961 kaydı, öncesi/sonrası. Eksiği kapatan ve kapatmayan oyuncu, tek ülkeye bağımlı ve çeşitli oyuncu, 1980'de biriken net para. Biriken paraya tavan konmaz, yalnız ölçülür. Bir çözüm her durumda en iyisiyse hata sayılır.

### 13.2a Taslakta tam karşılık (düzeltme, 27 Aralık 2026)
- Statü istenen anlaşmada karşılık tam verilmelidir: tutar, ticaret düzeyi, faiz, vade ve süre istenenden kötü olamaz; madde hemen başlar ve şarta bağlı olmaz. Eksik olan taslakta yazılır.
- Böyle imzalanan karşılık da söz sayılır. Söz, istenen süre dolunca tutulmuş olur.
- Statüden önceki iki yılda ayrı anlaşmayla verilen kredi, silah ve geniş ticaret de sözdür. Kısa süreli ya da pahalı faizli olan isteği karşılamış sayılmaz.

### 13.2b Muhtaçlık ve ABD'nin yakın çevresi (karar, 27 Aralık 2026)
- Muhtaçlığı Moskova kendisi yaratıp karşılığında bedava müttefik alamaz: blok üyeliğinin ABD güvenine etkisi ve coğrafi yakınlık sayılmaz, ambargo ve gerçek düşmanlık sayılır.
- Amerika kıtasında ittifakın bedeli Washington krizi ya da ülkeye ambargodur. Ambargo ülkeyi bize gerçekten muhtaç yapar (Küba gibi).

### 13.4 On yıllık yenileme ve ret hafızası (karar, 27 Aralık 2026)
- Muhtaç olmayan stratejik ortak ve müttefik on yılda bir yeni bir şey ister. Hepsi yılda en çok bir dosyada, toplam bedeliyle gelir; istek kuralına girer. Karşılanmayan ülke kalma ihtimaline göre ya sürdürür ya ekonomik ortaklığa iner.
- Reddedilen istek on yıl dönmez; iki yıldan sonra yönetim değişir, savaş çıkar ya da güven belirgin artarsa dönebilir.

### 13.3 Savunma ve gerilim (karar, 27 Aralık 2026)

- Zayıf savunma ancak gerilimle birlikte risktir (`s.prot` = zayıflık × gerilim, yıllar içinde birikir ve silinir). Gerilim 50'nin altında ve ABD ile silah sınırlama anlaşması yürürlükteyse düşük savunma güvenlidir.
- Güveni düşen, yalnız korunmak için yanımızda olan ortaktır: savaşta, düşman komşusu var, güvence vermişiz ya da (müttefik veya muhtaç ülkede) ABD baskısı altında (`Influence.leans`). Ticaret, yatırım ve kredi için gelen etkilenmez.
- Doğu Avrupa uydusu bu yüzden ayrılmaz; blok krizinde daha zor geri adım atar.
- Washington krizde daha zor geri adım atar, pazarlık şansımız azalır; korumamızdan kuşku duyan ortağa daha iyi teklif götürür.
- Bütçede savunma kaydırıcısının altında tek satır: risk düzeyi, sebebi, yaslanan ortaklar. Kaç ortak gideceğine sayı konmaz.
- Güçlü ordunun etkisi bir yılda birikir ve bir yılda söner (`s.shd`); krizde kaydırıcıyı bir ay açmak kazandırmaz.
- Güçlü ordu (savunma payı %9'un üstünde ve askerî denge lehimize) korunmak isteyen ortağa güven verir, krizde Washington'a daha kolay geri adım attırır. Bedeli para, yükselen gerilim ve Batı'nın birbirine sarılmasıdır.

### 13.5 ABD tarafında ihtiyaç (karar, 27 Aralık 2026)
**Önceki durum:** dört ölçüm oyununda 1985'e kadar hiçbir ülke ABD paktlarından ayrılmadı.
- ABD önderliğindeki savunma paktlarının üyeleri için aynı hesap işler (`CW.UsNeeds`): Sovyet tehdidi, cephe hattı, savaş ve düşman komşu, Amerikan pazarı artırır; düşük gerilim, güçlü ekonomi, bağımsız politika isteği, Moskova ile iyi ilişki ve ABD'nin yıpratan savaşı azaltır. Sabit ülke listesi yoktur.
- İhtiyaç bitince üç adım: Washington kendi bütçesinden öder → ülke mesafeli olur (bize yanaşması kolaylaşır) → en az beş yıl sonra pakttan ayrılabilir. İhtiyaç geri gelirse yeniden yaslanır.
- ABD daha zengin, ortakları gönüllüdür: koparmak zordur ama imkânsız değildir. Oyuncuya dosya açılmaz; ülke ekranında tek satır ve adım değişince haber gelir.

## 14. V0.11.3: refahın karşılığı ve somut iç yatırım (karar, 27 Aralık 2026)
Sorun: dışarıda harcanan para somut sonuç veriyor, içeride yalnızca bir yüzde değişiyor. Ölçüm (1965 kaydı, on yıl): memnuniyet kendi hâlinde (56) ya da sürekli 80 iken ekonomi aynıydı (368 milyar ₽). Halkı mutlu etmenin karşılığı yoktu. Diplomasi zayıflatılmaz, içerisi güçlendirilir.

### 14.1 Refahın karşılığı
- **Karar:** yüksek devlet kontrolü düzeni korur; yüksek refah verim, bilim ve ihracat gücü getirir. Biri ötekinin yerini tutmaz.
- **Karar:** uzun süre mutsuz ama sessiz kalan halk verimi ve devletin tabanını yavaşça düşürür. Stalinist çizginin eksik bedeli budur; çizgiye özel ceza yoktur, kural herkese aynıdır.
- Uygulama: çalışma isteği (`s.moral`, −1..1). Memnuniyet 45-55 arasında etkisizdir, yaklaşık üç yılda birikir ya da söner. Üretime, yıllık verime, bilime ve (düşükken) kontrole yansır. Halk ekranında tek satır yazar.
- Zayıf ya da iyi hasat sebebiyle birlikte bildirilir; büyümedeki ani düşüşün sebebi görünür.

### 14.2 Somut iç yatırım
- **Karar:** iç yatırımın yeri, sonucu ve kimin istediği bellidir. Örnek: "Letonya'da elektronik fabrikası". Raf çeşidini, bölgenin durumunu ve cumhuriyetin güvenini etkiler.
- **Karar:** bakanlar en fazla üç öneri getirir. Yeni menü ve uzun fabrika listesi yapılmaz; bugünkü beş iç yatırım türü genişletilir.
- Öneri: Prezidyum üyeleri ve cumhuriyetler öneriler arasında farklı taraf tutar.

### 14.3 İç siyaset (karar, 27 Aralık 2026)
- **Karar: reformun kazancı birden gelmez.** Planlama ve mülkiyet reformunun verim artışı yaklaşık üç yılda yerleşir; üst üste reform yerleşmeyi yavaşlatır. Önceden ekonomi bir yılda %27 büyüyordu.
- **Karar: hızlı reformun sancısı olur.** Her ekonomik yasa adımı geçici işsizlik ve belirsizlik yükü getirir. Tek adım yaklaşık 2,5 puan memnuniyet götürür; beş adım birden 17 puan. Yasak yoktur; araya zaman koymak ve sosyal harcama yumuşatır.
- **Karar: özgürlükler zamanla olağan sayılır.** Basın, haklar ve katılımın memnuniyet katkısının büyük bölümü yıllar içinde söner.
- **Karar: yüksek savunma devleti batırmaz, refahtan yer.** Olağanın (%9) üstündeki pay, bütçe açıksa ek vergiyle halkın tüketiminden karşılanır; harcama inince vergi kalkar.

### 14.4 Refah zaferi (karar, 27 Aralık 2026)
- **Karar:** halkın refahında ABD'yi geçip 10 yıl önde kalan oyuncu kazanır. İdeolojik reform şart değildir.
- İki süper güç aynı kalemler ve aynı ağırlıklarla puanlanır (toplam 100): gelir 30, konut-sağlık-eğitim-iş güvencesi 30, raflar 15, fiyat istikrarı ve huzur 10, halkın hoşnutluğu 10, özgürlükler 5. ABD'nin krizi puanını düşürür.
- Ayrıca memnuniyet en az 60, kişi başı gelir uydularımızın ortalamasının üstünde olmalıdır. Puan ve memnuniyet 12 aylık ortalamadır; tek kötü ay süreyi sıfırlamaz.
- Zafer yolları ekranında iki tarafın puanı kalem kalem görünür.

### 14.5 Ölçüm
- Aynı kayıttan memnuniyeti düşük, olağan ve yüksek üç oyun: ekonomi, bilim ve kontrol belirgin ayrışır.
- Yatırım payını artırmak üç yıllık büyümeyi yine artırır; pasif oyun tarih bantlarında kalır.
- İçeriye yatıran oyuncu ile dışarıya yatıran oyuncunun ikisi de geçerli olur.

### 14.6 Zayıf savunma ve krizler (karar, 27 Aralık 2026)
Sorun: 1977 kaydında savunma %3, gerilim yıllarca 85-98; iki nükleer kriz de aynı üç seçimle bedelsiz kapandı.
- **Karar:** sakin dünyada %3 savunma yeter. Gerilim uzun süre yüksekken savunması zayıf tarafın eli krizde zayıflar.
- Doğrudan hat garantili değildir: savunma zayıfsa ve üst üste kullanılırsa etkisi azalır, olasılığı yazar.
- Kriz sönerken Washington bedelsiz kapatmayı reddedebilir, şartını ağırlaştırır (ittifak ekonomik ortaklığa insin). Uzarsa ortağımız baskıya dayanamayıp kendisi geri çekilebilir.
- Savunması yeterli oyuncu için hiçbir şey değişmez; yalnız doğrudan hattın tekrarı herkes için zayıflar.

### 14.7 Toplu yakınlaşmaya karşı atak (karar, 27 Aralık 2026)
Sorun: tek yakınlaşma emriyle 56 ülke seçildi, müttefik sayısı bir yılda 58'den 102'ye çıktı; Washington'ın karşılığı büyüklükten bağımsızdı.
- **Karar:** ülke sayısına sınır konmaz. Son iki yılda bize geçen dünya ekonomisi payı %2'yi aşarsa Washington payla orantılı bir karşı atak başlatır; üç yıl sürer ve bedelini kendi büyümesinden öder.
- Her yıl tek dosyada bağı zayıf yeni ortaklara teklif gelir. Karşılık verdiğimiz ülke kalır; vermediğimiz altı ay sonra bir basamak uzaklaşır. Bize güvenen ya da muhtaç ülke etkilenmez.
- Yavaş büyüme ve küçük ülkeler tepki doğurmaz. Emir ekranı beklenen karşılığı önceden yazar.

### 14.8 Birliğe katılım ve yasa geri çekme (karar, 27 Aralık 2026)
- "Yalnız komşu ülke katılabilir" yasağı kalktı; uzaklık bedel getirir (isteksizlik, kriz, yönetim gideri).
- Uygulanmakta olan yasa geri çekilebilir: 2 liderlik gücü ve yasayı isteyen hiziplerin kırılması.
