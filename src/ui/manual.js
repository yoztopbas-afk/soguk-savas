// V0.8.2: Yeni başlayanlar için oyun kılavuzu. Başlangıç ekranından, sol menüden ve İlk yıl rehberinden açılır.
// Oyun durumuna dokunmaz; yalnızca metin gösterir. Ayrı bir katmanda açılır (kritik dosyaların üstünde).
(function () {
  'use strict';
  var U = CW.UI, H = U.H, E = CW.esc;
  var $ = function (id) { return document.getElementById(id); };
  var SEC = [
    ['amac', 'Oyunun amacı', [
      'Mart 1953\'te Stalin öldü. Siz Sovyetler Birliği\'nin yeni liderisiniz. Oyun 1953\'ten başlar; 1991\'de zorunlu bir son yoktur, 2000\'lere kadar oynayabilirsiniz.',
      'Sabit bir kazanma koşulu yoktur. Halkın yaşamını iyileştirmek, ABD ile yarışmak, nüfuz alanınızı korumak ve devleti ayakta tutmak sizin hedeflerinizdir. Tarih açıktır: kararlarınız gerçek tarihten farklı bir yol çizebilir.',
      'Oyun dört biçimde sona erebilir: <b>Sovyet düzeninin çöküşü</b> (geri dönülmez), <b>ABD düzeninin çöküşü</b>, <b>barışçıl üstünlük</b> (on yıl boyunca ABD\'yi geride bırakmak) ve <b>nükleer savaş</b>. ABD\'nin çöküşünden ya da barışçıl üstünlükten sonra serbest oyuna devam edebilirsiniz.',
      'Genel bakıştaki "Tarihle karşılaştırma" tablosu gerçek SSCB\'ye göre ne kadar iyi gittiğinizi gösterir. Gerçek tarihi geride bırakmak iyi bir ilk hedeftir.',
      '<b>Tarihin hükmü (V0.8.6):</b> her on yılda bir yönetiminiz altı ölçüte göre puanlanır: ekonomi, halk, güç, nüfuz, devlet ve bedel. 50 puan gerçek tarihe yakın bir gidişattır. Genel bakışta güncel karneyi, sol menüdeki "Tarih kitabı" düğmesiyle de her liderin dönemini anlatan alternatif tarih kitabını görürsünüz. Kayıt ve ayarlar ekranından kampanyayı istediğiniz an bitirip hükmü alabilir, sonra devam edebilirsiniz.'
    ]],
    ['ekran', 'Ekran düzeni', [
      '<b>Üst çubuk:</b> aylık bütçe, döviz, büyüme, raf doluluğu, memnuniyet, parti desteği, kontrol, devlet aygıtı, gerilim ve çekicilik. Yandaki küçük sayı geçen aya göre değişimdir; dövizde gelecek ay beklenen yaklaşık değişim. Fareyi göstergenin üstüne getirin: "neden bu değer?" dökümü açılır. Tıklayınca ilgili ekran açılır. Dar ekranda çubuğa sığmayan çekicilik ve devlet aygıtı Genel bakışın üstünde durur.',
      '<b>Sol menü:</b> bütün ekranlar. Genel bakış her ayın başlangıç noktasıdır.',
      '<b>Harita:</b> bir ülkeye tıklayınca sağda ülke dosyası açılır. Üstteki modlar haritayı farklı bilgilerle boyar: nüfuz alanları, diplomatik ilişkiler, ekonomik bağlar, askerî durum, krizler, SSCB iç yönetimi ve riskler.',
      '<b>Sağ panel (ülke dosyası):</b> ilişkiler, ülkenin ne istediği, gündemi, müzakere konuları, eylemler ve istihbarat.',
      '<b>Alt şerit:</b> güncel haberler, Bakanlar Kurulu\'nun görüşleri ve gündemdeki dosyalar. Küçültülebilir.'
    ]],
    ['ay', 'Bir ay nasıl geçer', [
      '"Ayı ilerlet" (ya da Boşluk tuşu) bir ayı oynatır. Ay içinde tarihli kritik bir gelişme olursa zaman durur; kararınızı verince ay aynı günden devam eder.',
      '<b>Kritik dosyalar</b> karara bağlanmadan zaman ilerlemez. <b>Olağan dosyaların</b> süresi vardır; süre dolarsa ilgili bakanlık varsayılan seçeneği uygular.',
      'Her seçeneğin altında <b>beklenen sonuç</b> yazar: döviz, gerilim, memnuniyet, ülkelerin güveni, hangi hiziplerin memnun olacağı ve bakanların görüşü. Sonuç şansa bağlıysa olası aralık gösterilir.',
      'Ay sonunda <b>aylık değerlendirme</b> kartı açılır: bu ay ne değişti, öncelikler, ekonomi, dünya ve fırsatlar.',
      '<b>Otomatik ilerleme</b> ayları sırayla oynatır. Kayıt ve ayarlar ekranındaki durma kurallarıyla (ör. memnuniyet 30\'un altına inerse, yeni savaş başlarsa) nerede duracağını seçebilirsiniz.'
    ]],
    ['ilk', 'İlk beş yıl için öneriler', [
      '<b>1. Genel bakışı okuyun.</b> "Ayın öncelikleri" en acil sorunları, nedenlerini ve olası adımları sıralar. "Git" düğmesi ilgili uyarı dosyasını ya da ekranı açar.',
      '<b>2. Kore Savaşı\'nı bitirin.</b> Ateşkes bütçeyi ve gerilimi rahatlatır.',
      '<b>3. Halkı unutmayın.</b> 1953\'te tüketim malı ve gıda kıttır. Tarım ve tüketim mallarına yatırım, sosyal harcama ve gıda desteği memnuniyeti yükseltir. Uzun süre düşük memnuniyet liderliğinizi tehlikeye atar.',
      '<b>4. Bütçeyi dengede tutun.</b> Para basarak kapatılan açık kıtlığa ve enflasyona dönüşür. Kıtlık çalışma isteğini düşürür ve karaborsayı büyütür.',
      '<b>5. Devlet aygıtını aşırı yüklemeyin.</b> Aynı anda çok sayıda yasa, program ve proje başlatırsanız hepsi yavaşlar.',
      '<b>6. Komşularla ilişki kurun.</b> Ziyaret, ticaret anlaşması ve kültürel değişim güven kazandırır. Uydu ülkelerin halk havasını izleyin; düşerse kriz çıkar.',
      '<b>7. Bilime öncelik verin.</b> Uzay ve bilgisayar araştırmaları prestij ve uzun vadeli büyüme getirir; bilgisayar ve otomasyon birikimi yavaş yerleşir, erken başlamak gerekir.'
    ]],
    ['eko', 'Ekonominin temelleri', [
      '<b>Yatırım ve tüketim:</b> yatırım bugünü feda edip geleceği büyütür; tüketim bugün halkı memnun eder. İkisinin dengesi oyunun özüdür.',
      '<b>Kıtlık:</b> halkın elindeki para satın alınabilir mallardan fazlaysa kuyruklar oluşur. Ücretleri ve para basımını mal arzına göre ayarlayın.',
      '<b>Enflasyon:</b> fiyatlar serbestleşince para fazlası kuyruk yerine pahalılık yaratır. 12 aylık ortalama %5\'i aşınca memnuniyet düşer; %10\'un üstünde reform zaferi sayacı işlemez. Para basımını kısın, faizi artırın, açığı kapatın.',
      '<b>Döviz:</b> tahıl ve makine ithalatı ile dış borç yalnızca dövizle ödenir. Enerji ve hammadde ihracatı, ticaret anlaşmaları ve etki alanı döviz getirir. Petrol fiyatı düşerse enerjiye bağımlılığınız kadar kaybedersiniz; Ekonomi → Borç ve döviz\'de yıllık kayıp yazar. Büyük projeler (Batı\'dan fabrika, müttefikte sanayi bölgesi, boru hattı) bu riski kalıcı olarak azaltır.',
      '<b>Dış borç:</b> Batı ve diğer ülkeler sınırlı kredi verir; borç ihracatınızın 1,5 katını aşınca kredi bulmak zorlaşır, faiz yükselir.',
      '<b>Sistemin tavanı:</b> merkezî planlı bir ekonomi ABD\'nin kişi başı gelirinin belli bir oranını aşamaz. Ölçü ABD\'nin ulaştığı en yüksek düzeydir: ABD krizde küçülünce tavanınız düşmez. Ekonomik reformlar ve bilgisayar birikimi tavanı yükseltir. Ekonomi → Göstergeler ekranında "ABD ile yarış" bölümüne bakın.',
      '<b>Bütçe ve yatırım:</b> oranları Ekonomi → Bütçe ve politika ekranından ayarlarsınız; kaydırıcı önce sonucu önizler, "Uygula" ile uygulanır. Ekonomi ekranındaki hazır seçenekler (ör. tüketime öncelik paketi) tek adımda uygulanır.',
      '<b>Teknoloji ve verimlilik (V0.9):</b> araştırma yeni teknolojiyi keşfeder; ekonomiye yayılması ayrıca zaman alır. Yaygınlaşmayı yatırım, eğitim ve sosyal harcama, bilgisayar altyapısı ve teknoloji ithalatı hızlandırır (Bilim ekranındaki çubuklar). Ekonomi → Dış ticaret ekranında ticaret bağımlılığı tablosu ve iç borcun 10 yıllık yolu yer alır; faiz büyümeyi aşar ve faiz dışı açık sürerse borç kendi kendini büyütür.',
      '<b>Stratejik hedefler ve uzun vadeli uyarı (V0.9):</b> plan ekranında en çok üç stratejik hedef koyabilirsiniz (yaşam standardı, gıda ithalatı, enerji, konut, iç borç, bilgisayarlaşma); Gosplan hedeflere göre yatırım dağılımı önerir. İddialı ve tutturulan hedef itibar getirir. Erken uyarı 3–5 yıllık öngörüler de sunar; güven düzeyi geçmiş tahminlerin isabetine göre ayarlanır.',
      '<b>Büyük ulusal işler (V0.12.1):</b> Yatırımlar sekmesinde dört uzun iş var: ulusal bilgisayar ağı, Sibirya\'nın kalkındırılması, blokun ortak pazarı ve Ay üssü. Her biri 10–15 yıl sürer; her aşamanın bedeli, süresi ve sonucu önceden yazar. Biten aşama kalıcıdır. Durdurduğunuz iş kaldığı yerden sürer; hızını iş sürerken de değiştirebilirsiniz, yalnız kalan iş yeniden hesaplanır. Döviz biterse ya da devlet tahvil satamazsa iş durur, ceza yoktur. Bilgisayar ağı, reform yapmadan merkezî planın yükünü azaltan yoldur.',
      '<b>Raflarda çeşit (V0.12.1):</b> sabit fiyat ve merkezî plan rafları tam doldurmaz. Tüketim yatırımı, otomobil ve elektronik fabrikaları, ithal mal ve bilgisayarlaşma bu açığı yıllar içinde daraltır; ihmal büyütür. Reform yine de daha dolu raf verir.',
      '<b>Beş yıllık planlar (V0.8.7):</b> plan taslağı dönemden önceki Temmuz ayında gelir (1955, 1960, …). Ekonomi → Beş yıllık plan ekranında yatırım yönelimini ve hedef düzeyini seçersiniz; Gosplan hedefleri kendi tahmininden hesaplar ve planı Ocak\'ta uygular. Gerçekçi hedefler çoğu zaman tutar. İddialı hedefler ilk yıllarda seferberlik getirir ama geride kalınca acele üretim kaliteyi düşürür; başarısızlık Parti içinde itibarınızı, tutulmayan tüketim vaatleri halkın güvenini sarsar. Geride kalan planı bir kez revize edebilirsiniz.',
      '<b>Prezidyum\'da kişisel hırslar (V0.8.8):</b> her Prezidyum üyesinin bir hedefi var: liderliğe oynamak, kurumunu büyütmek, rakibini düşürmek, emekliliği beklemek ya da kariyerini korumak (Siyaset → Prezidyum). Liderliğe oynayanların desteği liderlik gücünüz ve parti desteğiniz düştükçe, beş yıllık plan başarısız oldukça büyür; yeterince güçlenirlerse açıkça meydan okurlar. Kurumunu büyütmek isteyenler, kurumlarının çıkarı gözetilirse sadık kalır.'
    ]],
    ['siyaset', 'İç siyaset', [
      '<b>Parti desteği:</b> Merkez Komitesi\'ndeki hiziplerin (sertlik yanlıları, parti aygıtı, teknokratlar, reformcular, ordu, güvenlik, cumhuriyet kadroları) onayının ortalamasıdır. Çok düşerse liderliğiniz sorgulanır.',
      '<b>Yasalar:</b> basın, güvenlik, planlama, mülkiyet gibi alanlarda kademeli reformlar. Her reform bazı hizipleri memnun, bazılarını rahatsız eder; önizlemede görünür.',
      '<b>Devlet kontrolü:</b> devletin kararlarını uygulatma gücü. Düşerse raporlar güvenilmezleşir ve ayaklanma riski artar.',
      '<b>Moskova\'nın çizgisi (V0.10.3):</b> Stalinist, kolektif yönetim, teknokrat ya da reformist. Menüden seçilmez; yasalarınızdan, kararlarınızdan ve liderin görüşünden hesaplanır ve yavaş değişir; yasalar belirgin biçimde değişirse üç yıl içinde döner. Nedeni, artısı ve eksisi Siyaset → Prezidyum ekranında yazar. Parti kongresi çizgiyi pekiştirir, bedeli vardır.',
      '<b>Müttefiklerin uyumu (V0.10.3):</b> sosyalist müttefiklerin de çizgisi vardır. Uyum güveni, uyumsuzluk gerginliği besler ve blok krizine dönüşebilir. Ülke dosyasındaki uyum satırından kadro eğitimi yapabilir ya da yakın kanadı destekleyebilirsiniz; ikisi de ters tepebilir. Sosyalist olmayan dostlardan uyum beklenmez.',
      '<b>Liderin hedefi (V0.12):</b> Her yeni lider görüşüne, devraldığı duruma ve döneme göre tek bir hedefle gelir. İlerlemesi Kadro politikası kartında yazar. Tutarsa küçük bir ödül gelir, tutmazsa ceza yoktur. Hedef bir kez değiştirilebilir; bedeli liderlik gücüdür.',
      '<b>Kadro politikası ve miras (V0.10.3):</b> Sekreterlik boşalan yerleri seçtiğiniz ayara göre doldurur: Çizgime sadık, Yetenekli ya da Dengeli. "Çizginin devamı" yüzdesi, güçlü adayların mirasınızı sürdürme ihtimalini gösterir (düzeltme yarım sayılır). Hırslı bir sadık iktidarda değişebilir. Yeni lider mirası sürdürür, düzeltir ya da reddeder; yasalar kendiliğinden değişmez.',
      '<b>Yaşam standardı (V0.12.1):</b> Halk ekranında beş gösterge var: temel ihtiyaçlar, konut, ürün çeşidi, ulaşım, sağlık ve eğitim. Her birinin altında onu en çok yükselten ya da düşüren şey yazar. Göstergeler yalnız durumu anlatır, ayrı bir etkileri yoktur.',
      '<b>Cumhuriyetler:</b> her cumhuriyetin kendi kimliği, memnuniyeti ve Moskova\'ya güveni vardır. Ulusal hareket güçlenip güven düşerse ayrılık gündeme gelir.',
      '<b>Bakanlar ve kurumlar:</b> devlet aygıtının kapasitesi kurumsaldır (devlet kontrolü, yetki devri, bilgisayar altyapısı). Bakanın yeteneği tavsiyelerinin kalitesinde, raporlarının güvenilirliğinde ve yetki devredildiğinde kurumun yaptığı seçimlerde görünür; sağlığı bozulan bakan seyrek ve daha az güvenilir rapor verir, emekliliğini ister. Görevden alma ve tutuklama mümkündür ama hizip tepkisi doğurur.'
    ]],
    ['dunya', 'Diplomasi ve dünya', [
      '<b>Güven:</b> her ülke geçmişi hatırlar. Ziyaret, yardım ve anlaşmalar güveni artırır; tehdit, müdahale ve bozulan sözler azaltır.',
      '<b>Anlaşma masası:</b> maddeleri seçip birleştirirsiniz; her taraf maddeleri kendi çıkarına göre değerlendirir ve kabul ya da red gerekçesini gösterir. Aynı madde bir anlaşmada iki kez yer alamaz.',
      '<b>Statü yolu:</b> ekonomik ortaklıktan müttefikliğe, uydu statüsüne ve Birliğe katılıma uzanan basamaklar; her basamak karşı tarafın kabulünü ister. Birliğe katılım için ülke komşu olmalı, önce uydu olmalı ve halkoylamasında oyların yarısından fazlası evet olmalı.',
      '<b>Büyük aktörler:</b> Fransa, Batı Almanya, Japonya, Çin, Küba gibi ülkelerin kendi gündemleri vardır ve koşullar oluşunca teklif getirirler. Genel bakıştaki "Büyük aktörler" tablosuna bakın.',
      '<b>ABD:</b> Washington\'ın stratejisi (doktrini) dönemine ve davranışlarınıza göre değişir. ABD dosyasından iç siyasetini izleyebilir, dilerseniz gizli yollarla etkilemeye çalışabilirsiniz; deşifre olursa sertleşir.'
    ]],
    ['yasayan', 'Yaşayan dünya ve istihbarat', [
      '<b>Güç odakları:</b> her ülkede ordu, iş çevreleri, sendikalar, din kurumları, sol hareket, milliyetçiler gibi güç odakları vardır. Hükümet bir koalisyondur; dışarıda kalan güçlü ve hoşnutsuz odaklar istikrarı aşındırır, seçim, darbe ya da devrim getirebilir. Sonuç açıktır: yeni yönetim kurumsallaşabilir, karşı darbe gelebilir ya da iç savaş çıkabilir. Güçlü bir sol hareket yoksa sosyalist yönetim doğmaz.',
      '<b>Üç eksen:</b> bir ülkenin ekonomik çizgisi, egemenlik hassasiyeti ve ittifakları ayrı şeylerdir. Sosyalist bir hükümet NATO\'da kalabilir, kapitalist bir ülke SSCB ile askerî işbirliği yapabilir; sonuç çıkarlardan ve koalisyondan doğar. Ülkeler birbirleriyle de dostluk, rekabet ve ticaret ilişkisi kurar (ülke dosyası → Bölgesel ilişkiler, harita → Bölgesel ilişkiler).',
      '<b>Bilinen dünya:</b> yabancı ülkelerin iç durumu sizin bildiğiniz kadardır. İstasyonunuzun düzeyi, raporun yaşı ve karşı istihbarat aralıkların genişliğini belirler; KGB başkanının yeteneği raporun güvenini ve hatalı değerlendirme olasılığını. Gerçek durum kampanya kapanınca tarih kitabının "Arşivler açıldı" ekinde görünür.',
      '<b>KGB:</b> ülke dosyasının İstihbarat bölümünden istasyon kurar ve program açarsınız (bilgi toplama, izleme, finansman, basın, güvenlik servisi eğitimi, subay ağı, darbe…). İstihbarat ekranında bölgesel öncelikleri, otomasyon bütçesini, kabul edilen riski ve izin verilen faaliyetleri belirlersiniz; KGB rutin işleri bu çerçevede kendisi yürütür, darbe ve seçim müdahalesi gibi işler her zaman sizin onayınızdır. Her üç ayda bir özet rapor gelir.',
      '<b>Bölgesel güçler ve kutuplar:</b> güç puanı yüksek ülkeler bölgesel güç olur; yüksek egemenlik ve kendi etki alanı olan ülkeler bağımsız kutup hâline gelir (harita → Kutuplar). Bölgesel savaşlar kendi gündemlerinden doğar; diğer güçler farklı düzeylerde müdahale edebilir.',
      '<b>Üçüncü güç merkezi (V0.12.1):</b> ekonomisi iki süper güçten küçüğünü geçen, bağımsız karar veren ve çevresinde güvenilen bir ülke ya da Washington\'dan kopmuş Avrupa Topluluğu kendi blokunu kurabilir. Haberi en az bir yıl önce gelir. Kendi bütçesiyle hem sizin hem ABD\'nin ortaklarına teklif götürür: parası yettiği kadar ülkeye aynı anda gider. Muhtaç ve size gevşek bağlı ülke birkaç teklifle geçer; size güvenen, size muhtaç ya da Sovyet makinesiyle çalışan ülke zor kopar. Büyüyen blokunu elde tutmak da ona pahalıya gelir. Küçük ortakların kaybı yıllık özette yazılır, önemli ortak giderken dosya açılır; blokuna geçen ortak dünya payınızı azaltır. Giden ortak sizden makine almayı da bırakır: üretiminiz düşer, kaybın çoğu yıllar içinde kapanır. Ülke dosyasında "Giderse kaybımız" satırı bunu yazar. Dört yolunuz var: liderliği paylaşmak, yarışmak, ABD ile yakınlaşmak, bölgelere ayırmak. Seçiminizi Diplomasi ekranından değiştirebilirsiniz.',
      '<b>Makine bağı (V0.12.1):</b> ülke dosyası, ortağın fabrikalarının ne kadarının Sovyet makinesiyle çalıştığını yazar. Pay ticaret, yatırım ve takım tezgâhı fabrikalarıyla yavaşça büyür; bağlı ülke zor kopar ve oylamalarda bizi daha çok destekler.',
      '<b>Geç dönemin konuları (V0.12.1):</b> borcunu ödeyemeyen ortak, nükleer silah peşindeki ülke, uydu yayını, yaşlanan nüfus ve bölünen ülke. Koşulu oluşunca gelir, farklı ülkelerde yinelenebilir. Yazan ihtimaller ülkenin size güvenine ve Washington ile aranıza göre değişir; her durumda en iyi olan tek bir cevap yoktur.',
      '<b>Süresi dolan anlaşmalar:</b> süresi yaklaşanlar üç ayda bir tek raporda toplanır; karar gerektiren yoksa rapor gelmez. Hepsini uzatabilir, yardımsız uzatabilir, bitirebilir ya da listede tek tek seçebilirsiniz. Askerî ve siyasi yükümlülük içerenler ayrı dosyadadır. Cevap vermezseniz yalnız ülkenin kendisinin istediği uzatma yapılır; Sovyet yardımı siz istemedikçe yinelenmez.',
      '<b>Bir ülkeyi NATO\'dan ayırmak:</b> Anlaşma masasında tarafsızlık isteyebilirsiniz; ülkenin Moskova\'ya güveni en az ' + CW.TUNE.dip.neut.trust + ' olmalı, Washington\'a bağlılık işi zorlaştırır. Ayrılınca gerilim artar ve ABD sertleşir. Tarafsızlık anlaşmanın süresi kadardır; bitince ülke bizimle ittifak kurabilir ya da Batı paktına dönebilir. ' + CW.TUNE.dip.neut.allyAge + ' ay geçmiş ve güven ' + CW.TUNE.dip.neut.allyTrust + ' olmuşsa süreyi beklemeden ittifak önerebilirsiniz.',
      '<b>Kuruluşlar:</b> NATO, Varşova Paktı, COMECON, Bağlantısızlar, BM, OPEC ve AET\'in kendi gündemleri vardır; üyeler çıkarlarına göre tutum alır. Koşullar oluşursa yeni bölgesel kuruluşlar kurulur. Dışişleri, yetki verirseniz rutin anlaşmaları yeniler ve aylık rapor sunar.'
    ]],
    ['savas', 'Savaş, kriz ve nükleer denge', [
      '<b>Savaş odası:</b> bir ülkenin dosyasında Eylemler → Savaş odası. Genelkurmay planı ve tahmini, Prezidyum üyelerinin tutumu ve bakanların görüşü burada. Savaş kararı Prezidyum\'un desteğini gerektirir.',
      '<b>Süper güç krizleri:</b> gerilim aşamalı bir merdivende yükselir. KGB, ABD\'nin kararlılığını tahmin eder (hata payıyla). Gizli kanal, uzlaşma paketleri ve BM her aşamada mümkündür. Alarm çok yükselirse kaza riski doğar. Seçtiğiniz tutum her ay kendiliğinden sürer; dosya yalnız yeni bir gelişmede gelir. Gündem\'deki kriz satırına tıklayınca dosyayı istediğiniz ay açarsınız. Savaştan doğan krizde her seçenek savaşa ne olacağını yazar.',
      '<b>Ateşkes teklifi (V0.12):</b> Sovyet birliklerinin savaştığı savaş size sorulmadan ateşkesle bitmez. Karşı taraf teklif edince dosya gelir: kabul edin, tarafsızlık şartı koyun ya da reddedin. Amerikan halkı yorulursa ABD savaştan çekilir, asıl rakiple savaş sürer.',
      '<b>Geri alma savaşı (V0.12):</b> zorla toprak yitiren ülke güçlenince bölgesini geri isteyebilir. Son savaştan en az 4 yıl geçmiş olmalıdır; savaştan yaklaşık bir yıl önce haber gelir.',
      '<b>Nükleer denge:</b> stratejik başlık sayınız ABD\'ninkinin %65\'ini geçince denge kurulur ve ABD krizlerde daha temkinli olur. Kremlin–Beyaz Saray hattı kurulunca silah sınırlama anlaşmaları yapılabilir.',
      '<b>Ordunun durumu (V0.9):</b> teçhizat yaşlanır; alım kısılırsa ordu kâğıt üstünde büyük ama eski kalır. Askerî denge aleyhinize dönünce ordu hizbi hoşnutsuzlanır, müttefikler Sovyet güvencesine güvenmez. Savaşlara katılım 0–6 arası düzeydedir (danışmandan doğrudan savaşa); toprak değişikliği tanınma, direniş ve barış konferansı sorunları doğurur.',
      'Sıradan anlaşmazlıklar nükleer savaşa dönüşmez; nükleer savaş ancak krizin en üst aşamasında tırmandırma ya da kaza ile olur ve oyunu bitirir.'
    ]],
    ['hata', 'Sık yapılan hatalar', [
      'Yalnızca ağır sanayi ve savunmaya yatırım yapıp tüketimi ihmal etmek: büyüme sürer ama memnuniyet çöker, kronik hoşnutsuzluk liderliği devirir.',
      'Bütçe açığını yıllarca para basarak kapatmak: kıtlık, karaborsa ve kontrol kaybı.',
      'Aynı anda çok sayıda reform ve proje başlatmak: devlet aygıtı tıkanır, hiçbiri zamanında bitmez.',
      'Uydu ülkelerin halk havasını izlememek: kriz çıktığında seçenekler pahalı ve itibar kaybettiricidir.',
      'Çok hızlı genişlemek: her yeni cumhuriyet yönetim yükü, ulusal hareket ve ABD\'nin çevreleme baskısı getirir.',
      'Dış krediye fazla dayanmak: borç servisi dövizi eritir, faiz yükselir.'
    ]],
    ['yardim', 'Yardımcılar ve kısayollar', [
      '<b>Erken uyarı</b> (Dosyalar → Erken uyarı): kurumlar mevcut eğilimler sürerse ne olacağını, tahmini süreyi, risk ve tahmin güvenini, nedenleri ve uygulanabilir önerileri bakanların görüşleriyle bildirir. Dosyaları takip edebilir, 3/6/12 ay erteleyebilir ya da arşivleyebilirsiniz; sorun çözülünce kurum haber verir. Öngörüler kesin değildir. <b>Ayın öncelikleri</b> (Genel bakış) etkin uyarıların en önemlilerini gösterir; <b>"neden?" penceresi</b> (üst çubuğa tıklayın), <b>risk haritası</b> (harita modları → Riskler), <b>eğilim grafikleri</b> ve <b>tarihle karşılaştırma</b> (Genel bakış).',
      '<b>Kalıcı kurallar:</b> aynı türden dosyaya üç kez aynı cevabı verince "bundan sonra hep böyle yap" kutusu öne çıkar. Kuralları ve yıllık sınırları Dosyalar ekranından değiştirirsiniz. Washington kuralının sınırı aşılırsa dosya sebebini yazar ve sınırı yükseltme seçeneği sunar; sınır siz istemeden yükselmez.',
      '<b>Kavramlar sözlüğü:</b> Dosyalar → Kavramlar. Ekranlardaki noktalı altı çizili başlıkların üzerine gelince açıklama çıkar.',
      '<b>İlk yıl rehberi:</b> Genel bakışta 7 adımlık liste; Kayıt ve ayarlar ekranından yeniden açılabilir.',
      '<b>Kısayollar:</b> Boşluk = ayı ilerlet · Esc = paneli ya da pencereyi kapat · fare tekerleği = yakınlaştır · çift tıklama = yakınlaştır.',
      '<b>Kayıt:</b> Kayıt ve ayarlar ekranında 3 tarayıcı yuvası ve dosyaya aktarma. Tarayıcı verileri silinirse yuvalar kaybolur; önemli oyunları dosyaya aktarın.'
    ]]
  ];
  U.MANUAL = SEC;
  U.manual = function (sec) {
    var el = $('manual'); if (!el) { el = document.createElement('div'); el.id = 'manual'; document.body.appendChild(el); }
    var cur = sec || U._manSec || 'amac'; U._manSec = cur;
    var S = SEC.filter(function (x) { return x[0] === cur; })[0] || SEC[0];
    var i = SEC.indexOf(S);
    el.innerHTML = '<div class="dlg mdlg"><header><h2>Oyun kılavuzu</h2><button class="x" data-a="manualClose" title="Kapat (Esc)">' + CW.ICON('close', 16) + '</button></header><div class="mbody"><nav class="mnav">' +
      SEC.map(function (x, k) { return '<button class="' + (x[0] === cur ? 'on' : '') + '" data-a="manualSec" data-v="' + x[0] + '">' + (k + 1) + '. ' + E(x[1]) + '</button>'; }).join('') +
      '</nav><article><h3>' + E(S[1]) + '</h3>' + S[2].map(function (p) { return '<p>' + p + '</p>'; }).join('') +
      '<div class="row" style="margin-top:12px">' + (i > 0 ? '<button class="btn sm sec" data-a="manualSec" data-v="' + SEC[i - 1][0] + '">Önceki: ' + E(SEC[i - 1][1]) + '</button>' : '') + '<span class="sp"></span>' + (i < SEC.length - 1 ? '<button class="btn sm" data-a="manualSec" data-v="' + SEC[i + 1][0] + '">Sonraki: ' + E(SEC[i + 1][1]) + '</button>' : '<button class="btn sm" data-a="manualClose">Kılavuzu kapat</button>') + '</div></article></div></div>';
    el.classList.add('open'); CW.ICON.hydrate && CW.ICON.hydrate(el);
  };
  H.manual = function (el) { U.manual(el && el.dataset && el.dataset.v); };
  H.manualSec = function (el) { U.manual(el.dataset.v); var a = document.querySelector('#manual article'); if (a) a.scrollTop = 0; };
  H.manualClose = function () { var el = $('manual'); if (el) el.classList.remove('open'); if (U.s && U.s.decisions.some(function (d) { return d.critical; }) && !$('modal').classList.contains('open')) U.checkDecisions(); };
  document.addEventListener('keydown', function (e) { var el = $('manual'); if (e.key === 'Escape' && el && el.classList.contains('open')) { e.stopImmediatePropagation(); H.manualClose(); } }, true);

  // Erişim noktaları: başlangıç ekranı, sol menü alt kısmı, ilk yıl rehberi, Kayıt ve ayarlar
  U.hook('start', function () {
    var box = document.querySelector('#start .sbanner'), lead = box && box.querySelector('.lead');
    if (lead) lead.insertAdjacentHTML('afterend', '<div class="card manualcta"><b>Oyunda yeni misiniz?</b> Kılavuz oyunun amacını, ekranları, bir ayın nasıl geçtiğini ve ilk beş yıl için önerileri 10 kısa bölümde anlatır. <button class="btn sm" data-a="manual">Oyun kılavuzunu aç</button></div>');
  });
  U.hook('init', function () {
    var foot = document.querySelector('#nav .navfoot');
    if (foot) { foot.insertAdjacentHTML('afterbegin', '<button class="nav" data-a="manual" title="Oyun kılavuzu">' + CW.ICON('document') + '<span class="nt">Oyun kılavuzu</span></button>'); }
  });
  // İlk iki yılda karar dosyalarında da (kritik dosya ekranı menüyü kapatır) kılavuza bağlantı. Rehber ve Kayıt ekranındaki bağlantılar doğrudan helper.js/panels.js içinde.
  U.hook('decision', function () { if (U.s && U.s.t < 24) { var b = document.querySelector('#modal .body'); if (b && !b.querySelector('.mlink')) b.insertAdjacentHTML('beforeend', '<div class="small mlink" style="margin-top:6px">Karar dosyaları nasıl işler? <button class="btn sm sec" data-a="manual" data-v="ay">Oyun kılavuzu</button></div>'); } });
})();
