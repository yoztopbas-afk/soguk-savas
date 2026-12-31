# Durum (STATUS) — V0.12.3

## V0.12.3 — 31 Aralık 2026

Avrupa Topluluğu'nun güç merkezi dosyası silinmez; makine payı tedarikçinin kimliğiyle tutulur; büyük ulusal işte hız değişince ilerleme korunur. Rakip zayıf halkaya yoğunlaşır, Topluluk ancak iki süper güçten de bağımsızsa merkez olur. Ortak kaybı üretime yansır (`s.econ.mkt`). Ölçümler ve bilinen eksikler: [V0.12.3_CHANGELOG.md](V0.12.3_CHANGELOG.md).

Testler: birim 703/703, bantlar 21/21 ve 21/21, arayüz 116/116 (koşu [52950637296](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52950637296)). Etiket ve Release henüz oluşturulmadı.

## V0.12.2 — 31 Aralık 2026 (`main`'de; yayımlandı, [Release v0.12.2](https://github.com/yoztopbas-afk/soguk-savas/releases/tag/v0.12.2))

[PR 20](https://github.com/yoztopbas-afk/soguk-savas/pull/20), etiket `v0.12.2` → `15ab75a`. `main` testleri: 697/697, bantlar 21/21 ve 21/21, arayüz 116/116 (koşu [52917891003](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52917891003)). HTML sha256: `1a758d3569e7680c67439a88d1cfd328c29c2af2691cb63994e766f335365dfe`.

Konusu kalmayan dosya bedelsiz kapanır, dosya ekranı çökmez (`sim/stale.js`). Üçüncü güç merkezinin hamle sayısını bütçesi belirler; ülkenin geçişi ihtiyacına ve bağına bakar. Derleme her makinede aynı dosyayı verir, Release'e CI'ın derlediği konur.

Testler: birim 697/697, bantlar 21/21 ve 21/21, arayüz 116/116 (koşu [52916785017](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52916785017)). Ölçümler ve bilinen eksikler: [V0.12.2_CHANGELOG.md](V0.12.2_CHANGELOG.md). Açık: ortak kaybı dünya payına ve gelire az yansıyor; ortak toplayan oyuncuda ilk merkez hep Avrupa Topluluğu.

## V0.12.1 — 30 Aralık 2026

Kriz anlaşması yalnız kendi savaşını etkiler; liderin barış hedefi savaş bitince tutar. Üçüncü güç merkezi (`sim/pole.js`, `poleact.js`, `polepath.js`), makine bağı (`machine.js`), beş yaşam göstergesi (`living.js`), dört büyük ulusal iş (`grand.js`), geç dönemin beş konusu (`era.js`); yurt içi yatırıma üç tür, rafta değişen çeşit.

Testler: birim 688/688, bantlar 21/21 ve 21/21, arayüz 116/116 (koşu [52719954044](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52719954044)). Ölçümler ve bilinen eksikler: [V0.12.1_CHANGELOG.md](V0.12.1_CHANGELOG.md). Açık: ortak toplayan oyuncuda ilk güç merkezi hep Avrupa Topluluğu; ABD ile yakınlaşma yolu hiçbir ölçüde birinci değil.

## V0.12.0 — 30 Aralık 2026

Son tur: kriz anlaşması savaşı gerçekten durdurur; toprak satıp ucuza geri alınamaz; krizde seçilen tutum sürer; Washington kuralının sınırı ihtiyaca bakar; bağımsız olan ülke yeni adını alır (`CW.Names`); geri alma savaşında bekleme 4 yıl; SSCB'nin savaşı oyuncuya sorulmadan ateşkesle bitmez. Test: birim 662/662, bantlar 21/21 ve 21/21, arayüz 116/116 (koşu [52625873585](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52625873585)).

İlk iş: büyüme ekranı son yılda ne değiştiğini ve üretimi sürekli ne düşük tuttuğunu ayrı yazar (`sim/growth.js`). Ayrıntı: `docs/V0.12_CHANGELOG.md`.

Gündem önerisi: büyümeyi bir yasa düşürdüyse ilk öneri o yasayı geri almaktır (`Economy.lawFix`). Zorla el değiştiren toprak haritada iki yıl işaretli kalır, bildirim oraya götürür (`Land.recent`). Toprağını zorla yitiren ülke, güçlenince geri alma savaşı açabilir (`CW.Reclaim`). Her yeni Sovyet lideri tek bir hedefle gelir (`CW.LeadGoal`); yaşlı ve hasta liderde devlet aygıtı yavaşlar (`Cap.aged`).

Testler: birim 643/643, bantlar 21/21 ve 21/21, arayüz 114/114 (koşu [52613681369](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52613681369)). Ölçümler ve bilinen eksikler changelog'dadır.

## V0.11.6 — 29 Aralık 2026 (`main`'de; yayımlandı, [Release v0.11.6](https://github.com/yoztopbas-afk/soguk-savas/releases/tag/v0.11.6))

[PR 17](https://github.com/yoztopbas-afk/soguk-savas/pull/17), etiket `v0.11.6` → `93f1723`. `main` testleri: 623/623, bantlar 21/21 ve 21/21, arayüz 110/110 (koşu [52577442544](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52577442544)). HTML sha256: `f1a7898a06e7a1dd480adb39cc0eb0a89f6978673bc38d9f9d7e3ecf181ea69c`. Sıradaki: V0.12.

Üç parça: dünya fiyatları ve döviz şoku (`sim/market.js`); kömür, demir ve tesis eskimesi (`sim/plant.js`); ağır borç ve devir özeti. Test: birim 623, bantlar 21/21 ve 21/21, arayüz 110. Ayrıntı ve ölçümler: `docs/V0.11.6_CHANGELOG.md`.

## V0.11.5 — 29 Aralık 2026 (`main`'de; yayımlandı, [Release v0.11.5](https://github.com/yoztopbas-afk/soguk-savas/releases/tag/v0.11.5))

Son tur: bizi geçen ortağa somut karşılık pahalı ve erteleyici, dengeleme bedeli büyüklükle artar. 2002 kaydı son kodla ölçüldü, üç cevap da duruma göre anlamlı (changelog, son tur). Test: birim 602/602, bantlar 21/21 ve 21/21 (koşu [52314234214](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52314234214)). Yayın notu: [YAYIN_V0.11.5.md](YAYIN_V0.11.5.md). Sıradaki: V0.11.6.

İkinci tur: ortak istekleri kendi sırasında, büyüklükten doğan hırs, Çin'de Mao sonrası reform ve genel büyüme yavaşlaması, iç savaşta erken silah, ödenebilir karşı teklif. Test: birim 599/599, bantlar 21/21 ve 21/21, arayüz 110/110 (koşu [52304187383](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52304187383)). 2002'de Çin, altı tohumda ABD'nin %41–76'sı. Açık: 2002, 1984 ve 1977 kayıtları bu sürümle ölçülmedi; kendiliğinden çıkan iç savaşta bölünme hâlâ görülmedi.

İlk tur: güçlenen ortak (`sim/partner.js`), bölgesel rekabetler (`sim/rivalry.js`), iki yeni kalıcı kural. Test: birim 591/591, bantlar 21/21 ve 21/21, arayüz 110/110 (koşu [52290258570](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52290258570)). Açık: oyuncu karışmadan bölünme ölçümde hiç olmadı; 2002 kaydı son kodla yeniden ölçülmedi. Çin'in hızlı büyümesinin nedeni yazıldı, büyüme değiştirilmedi. Ayrıntı ve tablolar: [V0.11.5_CHANGELOG.md](V0.11.5_CHANGELOG.md).

## V0.11.4 — 28 Aralık 2026 (`main`'de; yayımlandı, [Release v0.11.4](https://github.com/yoztopbas-afk/soguk-savas/releases/tag/v0.11.4))

[PR 15](https://github.com/yoztopbas-afk/soguk-savas/pull/15), etiket `v0.11.4` → `959c019`. `main` testleri: 573/573, bantlar 21/21 ve 21/21, arayüz 108/108 (koşu [52274361504](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52274361504)). HTML sha256: `e3cbcae91281a4038470e62f78319fc5f10b649e541d3bd533204148939bea1e`. Yayın notu: [YAYIN_V0.11.4.md](YAYIN_V0.11.4.md).

Tahmin, durgunluk dosyası ve V0.11.3'ten kalan hatalar: tahminde reform yerleşir; durgunluk hesabı parçalarla yürür (tarayıcıda en uzun duraklama 36 ms); karşı atak net kazancı sayar; yatırımda yer önce seçilir; bekleyen yasaların yükü tam. Test: 573/573, bantlar 21/21 ve 21/21, arayüz 108/108 (koşu [52271086950](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52271086950)). Yalnız ölçüm: eski Stalinist bot 1987 ve 1996'da çöküyor, tarımı ve rafları yöneten sertlik yanlısı bot iki tohumda da 2006'ya ulaşıyor.

Son dört iş: eski kayıtta verim farkı 36 ayda kapanır; ekonomik zafer ABD'nin en yüksek düzeyinin %90'ını da ister; küçülme hedefli plan başarı sayılmaz; üç yıl büyümeyen ekonomide tek dosya (`sim/stall.js`). Test: 565/565, bantlar 21/21 ve 21/21, arayüz 108/108 (koşu [52262308154](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52262308154)). 1984 ve 1997 kayıtlarının 8 yıllık ölçümü ayrı bir çalışmada yapıldı, sonuç iyi.

Toprak, üç parça: bölge sahipliği ve iç savaşta bölünme; ülkeler arası toprak (savaş ve masa); cumhuriyeti Rusya'ya bağlamak. Ayrıntı, ölçüm tablosu ve bilinen eksikler: [V0.11.4_CHANGELOG.md](V0.11.4_CHANGELOG.md).

Koşu [52175778731](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52175778731): bütün işler geçti; birim 553/553, tarih bantları iki takımda 21/21. main'e birleştirilmedi, etiket ve Release yok.

Dengeleme (aynı sürüm, üç iş): sistem tavanı ABD'nin ulaştığı en yüksek düzeye bakar; ithal tüketim malı depodan raflara çıkar; bölünmeyi imkânsız kılan iki koşul düzeltildi. Hızlı testler 560. Açık soru: ABD krizdeyken kazanç büyük (1984 kaydında ilk yıl %11, 1990'da ekonomik zafer); karar oyuncunun.

## V0.11.3, altıncı parça — 27 Aralık 2026 (`v0.11.3` dalında)

Refah zaferi. V0.11.3'ün planlanan bölümleri bitti; V0.11.2 ile birlikte tek sürüm olarak yayımlanacak; yayın notu: [YAYIN_V0.11.3.md](YAYIN_V0.11.3.md). Ayrıntı: [V0.11.3_CHANGELOG.md](V0.11.3_CHANGELOG.md).

## V0.11.3, beşinci parça — 27 Aralık 2026 (`v0.11.3` dalında)

Washington'ın karşı atağı, zayıf savunmada kriz, reformun hızı, savunma ek vergisi. Ayrıntı: [V0.11.3_CHANGELOG.md](V0.11.3_CHANGELOG.md).

## V0.11.3, dördüncü parça — 27 Aralık 2026 (`v0.11.3` dalında)

Yasa geri çekme, izin sorusu kuralı, metin düzeltmeleri. Ayrıntı: [V0.11.3_CHANGELOG.md](V0.11.3_CHANGELOG.md).

## V0.11.3, ikinci parça — 27 Aralık 2026 (`v0.11.3` dalında)

Somut iç yatırım: yer, isteyen, karşı çıkan, bölgeye etkisi, iki yılda bir öneri dosyası. Hızlı testler 481/481.

## V0.11.3, birinci parça — 27 Aralık 2026 (`v0.11.3` dalında)

Refahın karşılığı: çalışma isteği ve hasat bildirimi. Ayrıntı: [V0.11.3_CHANGELOG.md](V0.11.3_CHANGELOG.md). V0.11.2 ayrı dalda (`v0.11.2-devam`, 747cff8) yayın bekliyor.

## V0.11.2, altıncı parça — 27 Aralık 2026 (`v0.11.2-devam`)

1965 oynayışından çıkanlar: bedava müttefik kapandı, ABD yakın çevresine tepki veriyor, savaş sonucu yazılıyor, otomatik kayıt, tek tık yoğun temas. Hızlı testler 476/476. Oyuncu denemesi ve yayın bekliyor.

## V0.11.2, beşinci parça — 27 Aralık 2026 (`v0.11.2-devam`)

Yayın öncesi dört düzeltme: taslakta tam karşılık ve söz, bir yılda biriken güçlü ordu, kendiliğinden yenilenen tahmin, doğru raf sebebi. Yeni mekanik yok. Hızlı testler 472/472. Onay ve yayın bekliyor.

## V0.11.2, üçüncü parça — 27 Aralık 2026 (`v0.11.2-devam` dalında, onay bekliyor)

İstek düzeltmeleri ve savunma riski. Bilgisayardaki gönderilmemiş yarım çalışma kullanılmaz; bu dal esas alınır. Ayrıntı: [V0.11.2_CHANGELOG.md](V0.11.2_CHANGELOG.md). Koşu [52013102141](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52013102141) temiz.

## V0.11.2, dördüncü parça — 27 Aralık 2026 (`v0.11.2-devam`)

ABD tarafında ihtiyaç, on yıllık yenileme, ret hafızası, güçlü ordu, Kuzey Vietnam düzeltmesi. Koşu [52017920527](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/52017920527) temiz. main'e birleştirilmedi.

## V0.11.2, ikinci parça — 26 Aralık 2026 (`v0.11.2` dalında, onay bekliyor)

Kim kime muhtaç: iki yönlü ihtiyaç, tek somut istek, söz, sebebi yazılı ayrılık. Ayrıntı ve ölçüm: [V0.11.2_CHANGELOG.md](V0.11.2_CHANGELOG.md). Savunma parçasına başlanmadı.

Koşu [51973148395](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51973148395): çalışan bütün işler geçti; birim 497/497, arayüz 108/108, tarih bantları iki takımda da 21/21. 1961 kaydı, 60 ay: 13 durma.

## V0.11.2, birinci parça — 26 Aralık 2026 (`v0.11.2` dalında, onaylandı)

Büyüyen sanayi mal ister: metal, tahıl ve uranyum ihtiyacı, eksik kartı ve üç çözüm. Ayrıntı ve ölçüm: [V0.11.2_CHANGELOG.md](V0.11.2_CHANGELOG.md).

İkinci tur: metal eksiği inşaatları geciktirir ve rafları düşürür, inşaatlar metal ister, dış maden önerisi en az dörtte biri kapatır, ABD pahalı petrole zamanla uyum sağlar.

Koşu [51962694880](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51962694880): çalışan bütün işler geçti; birim 476/476, arayüz 104/104, tarih bantları iki takımda da 21/21. 1961 kaydı, kurallar açık, 60 ay: 13 durma.

Üçüncü tur: yerli maden, sulama ve uranyum madeni eksiğe göre büyür (en çok 3 kat); kart kasa uyarısı yazar ve bütün kaynakları tek ülkeye bağlamaz.

Son koşu [51968171240](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51968171240): çalışan bütün işler geçti; birim 480/480, arayüz 106/106, tarih bantları iki takımda da 21/21. 1961 kaydı, 60 ay: 13 durma. 1961 kaydında 1980'e kadar bekleyen oyuncuda on yıl sonra kalan eksik %19'dan %0,2'ye indi.

**Bilinen zayıflık:** tedarikçi kaybında 3 numaralı tohumda çok kaynaklı oyuncu, eşit başlatıldığında hâlâ biraz daha kötü (%8,9'a karşı %5,3).

**Bilinen zayıflık:** 1961 kaydında çeşitli kaynak kullanan oyuncu Güney Afrika'yı kaybedince tek kaynaklı oyuncudan daha çok etkileniyor (en büyük eksik %15,4'e karşı %7,1; fazla mal silinmezse %7,6'ya karşı %5,5). Şimdi düzeltilmiyor (kullanıcı kararı).

## V0.11.1 — 25 Aralık 2026 (`main`'de; 26 Aralık 2026'da yayımlandı, [Release v0.11.1](https://github.com/yoztopbas-afk/soguk-savas/releases/tag/v0.11.1))

Ana döngü: hazine/borç, gerçek ticaret, yatırımlar, ABD'nin değer hedefi, müttefik kaybında dört sonuç, petrol fiyatı. Simülasyon değişti; kayıt şeması aynı. Ayrıntı: [V0.11.1_CHANGELOG.md](V0.11.1_CHANGELOG.md).

**A–D bölümleri tamam, birleştirme onaylandı (26 Aralık 2026).** Tekrarı azaltan araçlar ve kalıcı kurallar, sonuç ekranları, ticaret/yardım/savunma kuralları, küçük ülkelerin haritada ayrılması. Birleştirme öncesi dört düzeltme eklendi (uzatmada yardım seçimi, küçülen yardımın bedeli, Washington sınırı, bitecek yardımlar). Koşu [51950911436](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51950911436): çalışan bütün işler geçti; birim testleri 459/459, tarih bantları 5,7,11 ve 3,21,33 tohumlarında 21/21 bant (0 sapma), arayüz 98/98, harita 32/32 ve üç çözünürlük, V0.9.7.1–V0.10.5 kayıtları açıldı.

1961 kaydında 60 ayda durma: kurallar kapalı 38, dosya kuralları açık 25, "birlikte gelsin" de açık 14 (hedef en çok 15). 228 ayın sonunda yıllık yardım: kurallar kapalı 3,9, "Yardımsız uzat" 4,2, "Yardım da sürsün" 21,9 milyar ₽. Pasif oyun A öncesinden ayrılıyor: 7 tohumunda ilk fark blok üyesiyle ticaretin artık yarılanmaması (Arnavutluk, 2. ay).

Harita hızı kullanıcının bilgisayarında ölçüldü: adlar açık ortalama 60, en yavaş 59; adlar kapalı 60 ve 60 kare/sn (1140×788, AMD Radeon Graphics, D3D11). Hedef (ortalama 55, en yavaş 45) tuttu; madde kapandı.

## V0.11 — 25 Aralık 2026 (ayrı yayımlanmadı; V0.11.1'in içinde `main`'e geldi)

Yeni harita: kabartmalı WebGL çizimi, düz ve küre, gömülü ülke adları, 94 bölge, ekonomi haritası (65 üretim merkezi, ticaret hatları) ve yedek SVG harita. Simülasyon, denge ve kayıt şeması aynı. Ayrıntı, tablolar ve bilinen eksikler: [V0.11_CHANGELOG.md](V0.11_CHANGELOG.md); bölge kaynakları: [BOLGE_DOGRULAMA_0.11.md](BOLGE_DOGRULAMA_0.11.md).

**Son koşu (`0693657`): 23 işin 23'ü geçti, 417/417 birim testi, 21 bant 0 sapma, arayüz 78/78, harita 39/39, görünüm denetimi 43/43, V0.10.5 ile simülasyon birebir aynı (3 tohum, 120 ay)** ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51799902936)). 24 kampanya yeniden koşulmadı.

Kare hızı V0.11.1'de kullanıcının bilgisayarında ölçüldü ve hedef tuttu: 60 ve 59 (adlar ekran kartına taşınmadan önce 43 ve 20). V0.10.4'ün denge konuları sürüyor.

## V0.10.5 — 25 Aralık 2026 (main'e birleşti, PR #12; Release v0.10.5)

Arayüz yenileme: konsol renkleri, koyu deniz, on üst gösterge, fareyle açılan dökümler, aylık bütçe ve yaklaşık döviz beklentisi. Simülasyon, denge ve kayıt şeması aynı. Ayrıntı, ölçümler ve bilinen eksikler: [V0.10.5_CHANGELOG.md](V0.10.5_CHANGELOG.md).

**Son koşu (`9f8faed`): 10 işin 10'u geçti, 408/408 birim testi, 21 bant 0 sapma, arayüz 78/78, görünüm denetimi 43/43, V0.10.4 ile simülasyon birebir aynı (3 tohum, 120 ay)** ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51780023449)). 24 kampanya yeniden koşulmadı.

Açık: V0.10.4'ün denge konuları sürüyor (aşağıda).

## V0.10.4 — 24 Aralık 2026 (main'e birleşti, PR #11; Release v0.10.4)

Başarı hissi: 13 büyük anda tam ekran kutlama sahnesi, küçük kalıcı katkılar, Genel bakış'ta en yakın üç başarı, rafların sade dili. Hedef, ceza ve yeni karar penceresi yok. Ayrıntı ve tablolar: [V0.10.4_CHANGELOG.md](V0.10.4_CHANGELOG.md).

**Son koşu (`489797f`): 7 işin 7'si geçti, 403/403 birim testi, 21 bant 0 sapma, arayüz 78/78** ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51598297113)).

Oyun kodunun kampanyalı koşusu: 403/403 birim testi, 21 bant 0 sapma, 24 kampanya hatasız; arayüzde 76/78, kalan iki kontrol uzun manşetin sütunu taşırmasıydı ve düzeltildi ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51596138583)).

Açık: ölçüm oyunlarında 1978–1984 arasında hiç sahne yok; silahlanmanın sonu, Batılı müttefik, Çin ile barışma ve ABD'yi geçme sahneleri hiçbirinde gelmedi. "ABD ekonomisi 1989" bandı üç şansla kırılgan. Fiyatlar sabit ve ücret artışı sürerken 1985–1990 kıtlığı hâlâ yüksek. Stalinist ölçüm oyunlarının üçü de çöküyor. 2006 kaydı 1,5 MB hedefinin üstünde.

## V0.10.3.1 — 24 Aralık 2026 (main'e birleşti, PR #10; Release v0.10.3.1)

Beş küçük düzeltme: geçim sıkıntısından doğan blok krizleri ve ayrı metinle dönen talepler, stratejik ortaklıkta güven şartı, halef seçeneğinin yasa yazısı, ithal malın fazla parayı çekmesi, çizginin daha çabuk dönmesi. Ayrıntı ve tablolar: [V0.10.3.1_CHANGELOG.md](V0.10.3.1_CHANGELOG.md).

**Son koşu (`650c2ac`): 7 işin 7'si geçti, 396/396 birim testi, 21 bant 0 sapma, arayüz 72** ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51570696983)).

Oyun kodunun son kampanyalı koşusu (`2e94e39`): 21 bant 0 sapma, 24 kampanya hatasız, birim testi 395/396; kalan tek test kendi kurulumu yüzünden kaldı ve düzeltildi ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51569759086)).

Açık: Stalinist ölçüm oyunlarının üçü de çöküyor (V0.10.3'te aynı ölçümde üçte biri); revizyonizm suçlaması seyrek (24 kampanyada 2); 2006 kaydı 1,5 MB hedefinin üstünde.

## V0.10.3 — 24 Aralık 2026 (24 Aralık 2026'da main'e birleşti, PR #9; Release v0.10.3)

İdeoloji, blok krizleri, kadro ve liderin mirası tek sistem: Moskova'nın hesaplanan çizgisi, müttefiklerin uyumu, uyumsuzluktan doğan üç kriz türü, tek kadro ayarı ve "Çizginin devamı" göstergesi, yeni liderin mirası sürdürmesi, düzeltmesi ya da reddetmesi. Yeni ekran yok, kayıt şeması aynı. Ölçümler ve tablolar: [V0.10.3_CHANGELOG.md](V0.10.3_CHANGELOG.md).

**Son koşu (`dfa715c`, çizgi hesabı düzeltmesi): 15 işin 15'i geçti, 389/389 birim testi, 21 bant 0 sapma, 24 kampanya hatasız** ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51538205009)). Aşağıdaki satır düzeltmeden önceki koşudur.

Yerelde (Windows 11 / Node 24, parçalı koşu): 387/387 birim testi, on tohumda tarih bantları 0 sapma, V0.9.7.1 ve V0.10 kayıtları açılıyor, 24 kampanya hatasız. **GitHub koşusu (`bcb9cbb`): 15 işin 15'i geçti ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51467074105)).** Sonrasında yalnız belgeler ve test betiğinin kapanışı değişti.

Açık: Romanya krizlerin %39'unda taraf (V0.10.2'de %56); revizyonizm suçlaması seyrek (24 kampanyada 2); Stalinist ve askerî oyunların altısından beşi çöküyor; 2006 kaydı 1,5 MB hedefinin üstünde. Reform zaferi çözüldü: %10 eşiği makul çıktı, oyuncuya yanlış bilgi veriliyordu.

## V0.10.2 — 24 Aralık 2026 (24 Aralık 2026'da main'e birleşti, PR #8; Release v0.10.2)

Oyunun ortası (1965–1990): petrol fiyatının gerçek etkisi ve risk satırı, kalıcı döviz projeleri, yılda tek Washington dosyası ve azalan karşı teklif etkisi, halkın kalite beklentisi ve "Halk şu an ne istiyor" satırı, yeni başkanın oy payına bağlı onayı. Yeni ekran ve pencere türü yok. Nedenler, önce/sonra tabloları ve ABD ölçümü (24 şans): [V0.10.2_CHANGELOG.md](V0.10.2_CHANGELOG.md).

Yerelde (Windows 11 / Node 24, parçalı koşu): 371/371 birim testi, hedefli testler, on tohumda tarih bantları 0 sapma, V0.9.7.1 ve V0.10 kayıtları açılıyor, 21 kampanya hatasız. **GitHub koşusu (`1a303e0`): 14 işin 14'ü geçti ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51441279427)).** Sonrasında yalnız kapalı proje düğmesinin yerleşimi düzeltildi.

Açık: diplomat oyunda reform zaferi enflasyon koşulu yüzünden gelmiyor (0/3, V0.10.1'de de 0/3); bakanlık yetkisiyle rezerv hedefe çok yakın duruyor; 2006 kaydı 1,5 MB hedefinin üstünde.

## V0.10.1 — 23 Aralık 2026 (24 Aralık 2026'da main'e birleşti, PR #7; Release v0.10.1)

Oyun testinde bulunan on eksik. Ayrıntı: [V0.10.1_CHANGELOG.md](V0.10.1_CHANGELOG.md). Hayat pahalılığı: 12 aylık enflasyon ortalaması %5'i aşınca memnuniyeti düşürür (en çok −10); reform zaferi %10 altını ister ve eksik koşullar ekranda yazar. Yerelde 3 yeni test ve ilgili eski testler geçti. Aynı pakette: giderden ayara tıklayarak geçiş ve Washington'ın kabul edilemeyen silah teklifinin düzeltilmesi (2 yeni test), bağımlı müttefikte sol yasaklarının gevşemesi, güvene bağlı ve süreli tarafsızlık (5 yeni test), müzakere menüsünün masayla eşitlenmesi (2 yeni test), ülke adı ve sayılarda doğru Türkçe ekler ve 1953 öncesi tarih yazımı (2 yeni test), savaş ekranında taraflar yerine ülke adları (1 yeni test), uzay ilklerinin ABD'yi hızlandırması ekranda (1 yeni test), süresi dolan anlaşmalar için uzatma dosyası (1 yeni test). **GitHub koşusu (`2feb081`): 14 işten 13'ü geçti, tarih bantları 2 sapmayla kaldı ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51371502997)). Nedeni cevapsız uzatma dosyasının varsayılanıydı; düzeltildi.**

Birleştirme öncesi sekiz düzeltme eklendi (7 yeni test, toplam 360): üç aylık anlaşma raporu, sorulmadan uzamayan yardım, yerinde rutin yenileme, ilişki derinliği, kademeli durgunluk, blok uzlaşmalarının hafızası, ABD'nin kendi toparlanma programları, küçük düzeltmeler. Yerelde (Windows 11 / Node 24) birim testleri parça parça koşturuldu, hepsi geçti; tarih bantları on tohumda 21/21. **GitHub koşusu (`d84a175`): 14 işin 14'ü geçti ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51430526588)).** Açık: V0.10 günlüğündeki strateji tablosu bu sürümün kampanya sonuçlarıyla güncellenmedi; ABD, Sovyet baskısı sürerken çoğu denemede krizde kalıyor (istenen davranış); yenilgi 12 yıllık altı denemenin birinde görüldü.

## V0.10 — 22 Aralık 2026 (24 Aralık 2026'da V0.10.1 ile main'e birleşti, PR #7)

Sekiz aşamanın hepsi ve rutin dosyaların devri tamamlandı: karar zincirleri, ülke hedefleri, Prezidyum hafızası ve ittifakları, blok içi krizler, kurum raporları, toplum aşamaları, ABD'nin karşı stratejisi, sunum ekranları. Ayrıntı ve ölçümler: [V0.10_CHANGELOG.md](V0.10_CHANGELOG.md). Kullanıcı incelemesinden sonra ittifaklara gerçek siyasi güç, ABD'ye ekonomik ve diplomatik karşı strateji, oyuncunun eylemine bağlı dört yeni zincir eklendi. Testler (yerel, Windows 10 / Node 26): 336 unit, 21 bant 0 sapma, 7 senaryo, 3×420 fuzz, UI 70, ek arayüz 118, hedefli 160. Birim testlerinde tek hata (savunma payını geri vermek silahlanma sayılıyordu) düzeltildi ve 30 V0.10 testi yeniden geçti; düzeltmeden sonra `08c7860` GitHub Actions'ta (`v010.yml`, Ubuntu / Node 22) tam koştu: 336/336 unit, 21 bant 0 sapma, senaryo ve fuzz 0 hata, UI 70, ek arayüz 118, hedefli 160 ([koşu](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51058335471)). Kayıt uyumluluk testi bu iş akışında yok; düzeltmeden önceki kodda yerelde geçti. 21 kampanyada (7 oynayış × 3 tohum) Guard/NaN/uygulanamayan 0. Kayıt şeması aynı (VERSION 3 / SCHEMA 0.9). Açık: Stalinist ve askerî botlar her tohumda çöküyor; 2006 kaydı çoğu kampanyada 1,5 MB üstünde.


## V0.9.7.1 — 20 Aralık 2026 (22 Aralık 2026'da main'e birleşti, PR #6; Release v0.9.7.1)

Döviz rezervi birikimi (bakanlık net girişi harcar), tahminde bakanlık harcamaları, ilişki derinliği kesin koşul, kalkınma bankası muhasebesi. Ayrıntı: [V0.9.7.1_CHANGELOG.md](V0.9.7.1_CHANGELOG.md). Testler: 306 unit ve bütün setler geçti. Sırada: V0.10 tasarım belgesi (canlı dünya, karar zincirleri, karakterler).


## V0.9.7 — 19 Aralık 2026 (dal `v0.9.7`, main onayı bekliyor)

Döviz yönetiminin bakanlığa devri, dinamik rezerv hedefi, müttefik kalkınma fonu ve paketleri, Sosyalist Kalkınma Bankası, ABD'nin stratejik hedefleri, ülkelerin süper güçler arasında pazarlığı, statü merdiveninde süre yerine ilişkinin derinliği, kayıt boyutu azaltımı. Ayrıntı: [V0.9.7_CHANGELOG.md](V0.9.7_CHANGELOG.md). Testler: 304 unit ve bütün setler geçti. Rezerv tavanı karma (en az 12 milyar $). GPT incelemesindeki muhasebe hataları düzeltildi; 3 tohumla ekonomik zafer 1994–2005, jeopolitik 1999–2002 (bakanlık açık). Açık: rezerv 2006'da 52–79 milyar $ birikiyor; kayıt 1,54–1,70 MB (hedef 1,5); aktif oyunda rezerv 45–59 milyar $; ABD geri çekilme zaferi doğal oyunda gelmedi.


## V0.9.6.1 — 19 Aralık 2026 (dal `v0.9.6.1`, main onayı bekliyor)

GPT incelemelerindeki 22 hatanın düzeltilmesi, ABD krizinin durgunlukla da başlaması ve ulaşılabilirlik ölçümü. Aktif oyuncu botuyla reform (1999) ve ekonomik (2004) zaferleri doğal oyunda geliyor; ABD krizi başlayabiliyor. Ayrıntı: [V0.9.6.1_CHANGELOG.md](V0.9.6.1_CHANGELOG.md). Testler: 292 unit ve diğer bütün setler geçti. Açık: kayıt boyutu 1,59–1,85 MB (hedef 1,5); jeopolitik ve geri çekilme zaferleri doğal oyunda henüz gelmedi.


## V0.9.6 — 19 Aralık 2026 (dal `v0.9.6`, V0.9.5 üzerine; main onayı bekliyor)

Zafer yolları, dönüm noktaları, on yıl raporunda tarih karşılaştırması (C) ve aşamalı ABD iç krizi (D). Ayrıntı: [V0.9.6_CHANGELOG.md](V0.9.6_CHANGELOG.md). Testler: 284 unit, 21 bant 0 sapma, senaryo 0, fuzz 0, UI 68, Codex ek testleri 225 kontrol — hepsi geçti (yerel). Açık: on yıl raporu için tam ekran sahne, Parti Kongresi sahnesi, ABD'nin görünür ülke hamleleri.


## V0.9.5 — 19 Aralık 2026 (dal `v0.9.5`, main onayı bekliyor)

Ekonomi dengesi ve anlaşılırlık (E), bütçe/döviz kanalları (A), kademeli siyasi yıpranma (F), ABD'ye baskı kanalları ve petrol silahı (B). Tasarım: [TASARIM_0.9.5.md](TASARIM_0.9.5.md); ayrıntı ve ölçümler: [V0.9.5_CHANGELOG.md](V0.9.5_CHANGELOG.md). Testler: 281 unit, 21 bant 0 sapma, senaryo 0, fuzz 0, UI 68, Codex ek testleri 225 kontrol — hepsi geçti (yerel). V0.10'a kalanlar: C (zafer ve başarı) ve D (ABD iç kriz zinciri).


## V0.9.4.1 — teslim,18 Aralık 2026

Tek dal v0.9.4.1; taban c7548fd (güncel AGENTS dahil). Kaynak d86ae2f / [CI50343148003](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/50343148003) başarılı:277 unit,21 bant,7 senaryo,3 seed/420 ay üst sınırı fuzz;160 hedefli ve186 UI kontrolü.5×36 ay kontrollü +5×634 ay kampanya; Guard/NaN/uygulanamayan0,50 roundtrip.

Beş anlaşma kusuru, başarısızlık/ihlal ayrımı ve gerçek 1978 undefined onarım bildirimi düzeltildi. Hazine dört gerçek kullanıma, ortak Forecast’a ve atomik nakit/borç denetimine bağlı. Kısmi ödeme küçük anaparayı korur. VERSION3/SCHEMA0.9;15idempotent migrasyon. Üç eski sürüm sentetik ve iki özgün 1978 kayıt uyumu geçti.

Teslim `soguk-savas-v0.9.4.1.html` / dist eşit: 4481837 bayt, SHA256 `d4b993a50b15d793388d638252c8f0d83ce0588ef5d91faa16818e4244f0c836`. [Değişiklik günlüğü](V0.9.4.1_CHANGELOG.md), [tam sonuç raporu](raporlar/V0941_SONUC_RAPORU.md), [Release](https://github.com/yoztopbas-afk/soguk-savas/releases/tag/v0.9.4.1). Eski V094teslimi korundu; main birleştirilmedi.

AynıINTEL(R) XEON(R) PLATINUM 8573C/v22.24.0:1953ort 28.58ms (>25),1990’lar 35.53ms,genel 32.35ms;Node RSS 219.73 MiB.2006 kayıt 1649435 bayt (>1,5 MB). Windows/mobil ölçülmedi; hizmet fonu kapasiteye bağlı bekleyebilir. Genel parasal/refah kalibrasyonu V0.9.5’e bırakıldı. Önceki100kampanya görevi kullanıcı isteğiyle iptal edildi; tamamlanmış sayılmaz. Sıradaki öneri kullanıcı incelemesi/main onayı; yeni sürüm başlatılmadı.

## V0.9.4 — teslim, 15 Aralık 2026

Kaynakdbd1235 / [Actions49528236755](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49528236755): altı komut çıkış0;277unit,21tarih bandı,7senaryo,3seed/420ay üst sınırı fuzz;105hedefli ve138tarayıcı kontrolü;12kampanyada9×2006/3×doğal çöküş,Guard/NaN/uygulanamayan0. Son salt okunur borç sütunu düzeltmesi b1527e4 sonrası107hedefli geçti;3ayda durum/RNG hash eşdeğerliği korundu. İlk12çıktının dış borç sütunu geçersiz işaretlendi, diğer sonuçlar korundu.

Ortak üyelik/hak/teslimat/ihlal doğrulaması; null lider/görüşme ve aynı kişinin yeni dönem hafızası düzeltildi. Gizli anlaşma, kısmi konferans, arabuluculuk,27siyasi profil ve3yıllık ABD odağı mevcut motorlara bağlandı. VERSION3/SCHEMA0.9;13idempotent migrasyon,iki1978 ve V093sentetik kayıt uyumu geçti. Teslim `soguk-savas-v0.9.4.html` ve `dist/soguk-savas.html` (aynı içerik).

Aynı9V74/Node22:1953ort23,64ms,1990lar30,46ms;2006kayıt1.629.416B ile1,5MBhedefi aşılmıştır. Node RSS221,99MiB; fiziksel Windows/mobil ölçülmedi. Kapsamlı yeni yardım dengesi, tüm sızıntı/hizip dalları ve yeni lider mektup zincirleri tamamlanmadı. Ayrıntı/gerçek sınırlar [V0.9.4_CHANGELOG.md](V0.9.4_CHANGELOG.md). Sıradaki öneri kayıpsız kayıt küçültme; başlatılmadı. V0.10 yok.

**Sürüm:** 0.9.4 · **Kayıt şeması:** 3 (`SCHEMA '0.9'`; V0.8.x ve öncesi kayıtlar açık mesajla reddedilir, dosyaya dokunulmaz) · **Tarih:** 15 Aralık 2026
**Boyut:** 75 modül, tek HTML ~4,25 MiB (portreler gömülü; çevrimdışı).
**Tasarım:** `docs/TASARIM_0.9.md` (13 aşama; §30 uygulama günlüğü). Olay denetimi: `docs/OLAY_DENETIMI_0.9.md`. Performans: `docs/PERFORMANS_0.9.md`.


## V0.9.3 — doğrulanmış teslim, 15 Aralık 2026

Kaynak73e1627 / [Actions49432962830](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49432962830): altı zorunlu komut çıkış0;277 unit,21 tarih bandı,7 senaryo,3seed/420ay üst limitli fuzz,68 eski+34 yeni tarayıcı kontrolü,43 hedefli kontrol geçti. Son12 politika kampanyasının8’i Ocak2006’ya ulaştı,4’ü gerçek Sovyet çöküşüyle bitti; Guard/NaN/uygulanamayan karar0. Önceki12 koşu ayrı arşivlendi. İki1978 kaydı ve10 idempotent migrasyon uyumu korundu.

Teslim: `dist/soguk-savas.html` ve `soguk-savas-v0.9.3.html`. Sürüm etiketi ve rapor cümleleri doğrulama sonrasında güncellendi; simülasyon mantığı değişmedi. Şema VERSION3/SCHEMA0.9. Sonuç: [V0.9.3_CHANGELOG.md](V0.9.3_CHANGELOG.md).

Açık performans hedefleri: aynı EPYC7763/Node22 ölçümünde1953ort31,50ms (>25), kayıt1.618.259B (>1,5MB).1990lar38,97ms (<45), Node RSS208,34MiB; fiziksel Windows tarayıcı belleği ölçülmedi. Ayrı IMF/Dünya Bankası/GATT yönetim motoru ve çok taraflı konferans simülatörü eklenmedi. V0.10 başlatılmadı.

## V0.9.2 — önceki doğrulanmış teslim

Tüm 6.1–6.9 ve 7.1–7.9 düzeltmeleri tamamlandı; ayrıntı [V092_SONUC_RAPORU.md](V092_SONUC_RAPORU.md). Son altı test çıkış 0: Toplam: 277 geçti, 0 kaldı; Toplam: 21 bantta, 0 sapma; Toplam: 68 geçti, 0 kaldı. 7 senaryo ve 3×420 fuzz geçti. İki 1978 kaydı 36’şar ay aktif kararlarla ilerledi; Guard/NaN/uygulanamayan karar 0. VERSION 3 / SCHEMA 0.9 ve 9 idempotent migration korunuyor. Son kaynak commit `7daa46bb71299a5c09dcd07cb1da687774aa5bb1`; Actions 49371116951.

Teslim: `dist/soguk-savas.html` ve Git dışında `soguk-savas-v0.9.2.html`. Performans: 1953 ortalama 29,63 ms ve 2006 kayıt boyutu 1.516.363 bayt hedefleri aşıyor; 1990lar ortalama 37,87 ms. Ortalama/p95 ve yerel Windows sınırı sonuç raporunda ayrıldı. V0.9.3 listesi korundu, geliştirilmedi.

## Önceki sürüm ve aşama notları (tarihsel)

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

## Tamamlanan özellikler (çalışıyor ve testli)

### V0.9.1 — Oyun testi düzeltmeleri (kullanıcının Mart 1953–Ekim 1955 kampanyası)
- Türkiye Haziran 1953'te NATO'dan ayrılıyordu: kuruluş faydasındaki bölge cezası kural listesiyle çelişiyordu (V0.9'daki egemenlik terimiyle eşik aşıldı). Düzeltildi; savunma paktından çıkış eşiği −15 yerine −30.
- İşgal altındaki Avusturya (1953) ve Franco İspanyası (1955) NATO'ya giriyordu. Katılım vetoları: işgal ya da tarafsızlık askerî bloğu, demokratik olmayan aday NATO'yu engeller. Kayıt onarımı (taşıma adımı 2) bu üyelikleri geri alır.
- Ekonomik ortaklık bedavaydı: 1953'ün ilk haftasında NATO üyeleri dahil 34 ülke kabul ediyor, yılda ~800 milyon $ etki alanı dövizi getiriyordu; ABD kaptırınca hemen yeniden imzalanıyordu. Artık ticaret/takas/kredi anlaşması, asgari güven ister; NATO üyesi çekinir; ortaklığı bitiren ülke 2 yıl çekinceli; anlaşmasız ekonomik ortak az döviz getirir.
- Bağımlı müttefiklik gerçek bağımlılık ister (40 altında ceza). "Diplomatik tanıma" yalnız Moskova'nın tanımadığı devletlere (Batı Almanya, Japonya, İspanya, Portekiz, Güney Kore, Tayvan, Güney Afrika, Suudi Arabistan, Güney Vietnam, Filipinler, yeni devletler).
- Oynanış günlüğünde boş karar kayıtları (savaş sonrası yardım dosyası) düzeltildi.
- Testler: 228/228, tarih 21 bant 0 sapma, senaryolar 0, fuzz 0, arayüz 64/64.

### V0.9 — Yaşayan dünya (13 aşama, tek sürüm)
- **Zemin:** dokuz eski hata (sıfır faiz, anlaşma maddelerinin taraflara göre uygulanması, devam kipi, tanımsız karar dosyaları, eski öneriler, pakt kapsamı…), aralık ve yapı bekçisi (`sim/guard.js`), yeni kayıt şeması.
- **Koşullu tarih:** tarihe bağlı olaylar koşullu kancalara çevrildi (`sim/hooks.js`); sınır savaşı devleti silemez.
- **Üç eksen ve ilişkiler:** ekonomik çizgi (`eco`), egemenlik (`sov`), ittifak ayrı; üçüncü ülkeler arası dostluk, rekabet, ticaret ve bağımlılık (`sim/ties.js`), "düşmanımın dostu".
- **Dünyada iç siyaset:** 15 tür güç odağı, koalisyon, meşruiyet, seçimler (`sim/polity.js`); açık sonuçlu rejim değişikliği, geçiş, karşı darbe, iç savaş, yükümlülük gözden geçirme, savaş yorgunluğu, bağımsızlık karakteri (`sim/regime.js`).
- **Bilinen dünya:** istasyon düzeyi, rapor yaşı ve karşı istihbarata göre aralıklı bilgi (`sim/know.js`); bütün ekranlar ve tahminler bu katmandan.
- **KGB:** istasyonlar, 12 program, bölgesel öncelik ve yetki çerçevesiyle otomasyon, fırsat pencereleri, CIA ve bölgesel servisler, üç aylık rapor (`sim/kgb.js`).
- **Bölgesel güçler ve kutuplar:** güç puanı, 46 ülke gündemi, bölgesel savaşlar, 0–6 katılım düzeyi, diğer güçlerin müdahalesi, savaş deneyimi, işgal ve barış konferansı (`sim/region.js`).
- **Yaşayan kuruluşlar:** NATO, Varşova Paktı, COMECON, Bağlantısızlar, BM, OPEC, AET gündemleri; koşullu yeni kuruluşlar; Dışişleri yetki çerçevesi (`sim/orgs.js`).
- **Ekonomi:** teknolojinin ekonomide yaygınlaşması, ABD'nin kendi büyüme dinamiği, dış ekonomik gelişme, müttefik bazında etki alanı bedeli, ticaret bağımlılığı tablosu, teçhizat yaşlanması, iç borç yolu, geç dönem programları.
- **Planlar ve uyarı:** stratejik hedefler, ilk ve revize hedefler, plan sonu tahmini; dünya akışlı ortak tahmin çekirdeği; 3–5 yıllık uyarı ve isabet kalibrasyonu.
- **Bakanlar (karar A):** yetenek kurum kapasitesini değiştirmez; tavsiye ve rapor güveni, hatalı değerlendirme, otomasyon seçimleri; bakan sağlığı; güçlü liderde de iç rekabet (`sim/ministers.js`).
- **Arayüz ve kitap:** "Bölgesel ilişkiler" ve "Kutuplar" harita katmanları, yaygınlaşma çubukları, istasyon ağı tablosu; tarih kitabında "Dünyanın dönüşümü", lider bölümlerinde neden-sonuç, kampanya kapanınca "Arşivler açıldı"; el kitabında yeni bölüm.
- **Testler:** 225 birim/entegrasyon testi, 21 tarih bandı (0 sapma), 7 senaryo, fuzz (3 tohum, 420 ay), 64 arayüz kontrolü; iki tam kampanya 1953–2006 bekçi açıkken 0 ihlal, 0 geçersiz sayı.
- **Performans (1953–2006, iki kampanya):** 1950'ler 19–23 ms/ay (hedef ≤25), 1990'lar 35–39 ms/ay (hedef ≤45); 2006 kaydı 1,39–1,40 MB (hedef ≤1,5 MB). Ayrıntı `docs/PERFORMANS_0.9.md`.

### V0.8.8 — Oynanış günlüğü, Prezidyum hırsları, Batı liderleri, Çin, 1991 sonrası
- **Oynanış günlüğü** (`sim/playlog.js`, `ui/playlogui.js`): oyuncunun eylemleri, karar dosyalarındaki seçimler ve her yılın özeti. Yalnızca kayıt tutar (açık/kapalı birebir aynı simülasyon, test). Yayınlanan sayfada her Ocak biten yıl sayfanın veri deposuna gider; Kayıt ve ayarlar'da aç/kapat, şimdi gönder, kopyala, indir.
- **Yayınlanan sayfada çalışma:** tarayıcı onay pencereleri yerine sayfa içi onay (16 yer); kitap ve kayıt indirme sayfanın indirme yeteneğiyle.
- **Prezidyum'da kişisel hırslar** (`sim/ambition.js`): her üyenin hedefi var (liderlik, kurum, rakip, emeklilik, kariyer). Liderliğe oynayanların desteği zayıf liderlik, düşük parti desteği, başarısız beş yıllık plan ve on yıl karnesinde hoşnutsuz hizipler ile büyür; destek 65'i ve liderlik gücü 50'nin altına inince açık meydan okuma (uzlaş / karşı koy, sonucu önceden belli / tasfiye). İhbar ve onurlu emeklilik dosyaları. Hedef, sadakate adlandırılmış bir bileşen olarak girer; halef adaylığında destek sayılır. Prezidyum tablosunda "Kişisel hedef" (bir yıl sonra ya da güvenlik başkanı sadıksa görünür).
- **Batı'da tarihsel liderler:** 14 demokraside (İngiltere, Fransa, Batı Almanya, İtalya, Japonya, Kanada, Avustralya, Türkiye, Hindistan, İsrail, Yunanistan, İsveç, Avusturya, Şili) seçimi kazanan kanadın o yıla en yakın tarihsel hükümet başkanı gelir; seçimsiz el değiştirmeler tarihindeki yıl içinde. Portre paketindeki de Gaulle, Thatcher, Brandt, Türk siyasetçiler vb. artık görünür.
- **Çin'in kendi kararları** (`sim/chinaai.js`): Hindistan sınır savaşı (müttefikse Moskova'ya danışır), Vietnam'a karşı savaş (Mao sonrası, koşullu), Pakistan ortaklığı, kendi atom bombası.
- **1991 sonrası** (`sim/post91.js`): Yugoslavya'nın dağılması, uzay istasyonu ortaklığı, Asya mali krizi, iklim müzakereleri, teknoloji borsası çöküşü.
- **Daha küçük:** geride kalan beş yıllık plan erken uyarıda (uyarıdan revize edilebilir); ekonomi seçeneklerini 2 yıl sonrası için yan yana karşılaştırma; yabancı liderler ve geç dönem katsayıları `CW.TUNE`'a taşındı (değerler aynı).
- Aylık süre: 1953'te ~13,5 ms, 1998–2003'te ~16,5 ms. 2003 kaydı ~880 KB.

### V0.8.7 — Beş yıllık planlar (`sim/plan.js`, `ui/planui.js`)
- Oyun 5. planın (1951–1955, Stalin döneminde kabul edilmiş, iddialı) kalan döneminde başlar. Sonraki planlar 1956, 1961, … Ocak'ında yürürlüğe girer.
- Taslak dönemden önceki Temmuz'da karar dosyası olarak gelir. Ekonomi → Beş yıllık plan sekmesinde yatırım yönelimi (6 seçenek: mevcut yapı, dengeli, ağır sanayi ve savunma, tüketim ve konut, tarım, enerji ve altyapı) ve hedef düzeyi (temkinli, gerçekçi, iddialı, aşırı iddialı) seçilir; hedefler onaydan önce görünür. Karar verilmezse Gosplan mevcut yapıyla gerçekçi hedefleri uygular (yatırım payları değişmez).
- Hedefler Gosplan'ın tahmin modelinden (36 ay, seçilen yatırım yapısıyla) türetilir; hedef düzeyi bu tahmine eklenir. Altı gösterge: millî gelir, yaşam standardı, tüketim malları, tarım, enerji, konut (12 aylık ortalama; hasat dalgalanması yumuşar).
- İddialı hedefler ilk yıllarda seferberlik getirir (verimlilik). Geride kalınca acele üretim kaliteyi düşürür ve rapor şişirme baskısı doğar (yalnızca dış dünyanın gördüğü rakam). Geride kalan planda karar dosyası: revize et, seferberlik ya da koru. Plan bir kez revize edilebilir.
- Sonuç: planın itibarı hizip onaylarına (dolayısıyla parti desteğine) yansır ve söner. Tüketim vaatleri tutulursa memnuniyet artar; iddialı planda tutulmazsa düşer. İkisi de adlandırılmış kalem olarak görünür. Devralınan 5. planın etkisi yarıdır, halka yansımaz.
- Piyasa sosyalizmi ve sonrasında plan yol göstericidir: seferberlik ve acele üretim yok, etkiler yarı.
- Kalibrasyon: müdahalesiz oyunda gerçekçi planlar ortalama %103 gerçekleşiyor (tek tohum, 5 plan: %93–112; 3 tohum, 24 plan: %62–125).
- Tarih kitabına "Beş yıllık planlar" eki; plan sonuçları dönem olaylarına yazılır.

### V0.8.6 — Tarihin hükmü ve alternatif tarih kitabı (`sim/legacy.js`, `ui/book.js`; simülasyon değişmedi)
- Altı ölçütlü karne: ekonomi, halk, güç, nüfuz, devlet, bedel. 50 puan gerçek tarihe yakın gidişat. Toplam ağırlıklı (ekonomi ve halk 20, diğerleri 15); derece: Olağanüstü (>80), Başarılı (>62), Tarihe yakın (>42), Zayıf (>22), Felaket.
- Her on yılda bir (Mart 1963, 1973, …) karne kaydedilir ve bildirim gelir; Prezidyum hiziplerinin görüşü (memnun/kararsız/hoşnutsuz) yazılır. Hizip görüşleri bilgi amaçlıdır, parti desteğini değiştirmez.
- Lider değiştiğinde dönem kapanır: dönem karnesi, dönem başlığı (ör. "Reform yılları", "Durgunluk") ve başlangıç/bitiş sayıları.
- Alternatif tarih kitabı (sol menü → Tarih kitabı; Genel bakış; Güç dengesi → liderler; son ekranı): kapak ve hüküm, her lider için bir bölüm (portre, özet, sayılar, önemli olaylar, karne), on yılların karnesi, tarihten ayrılış noktaları (yalnızca kayıtta karşılığı olan 14 tür), sonsöz, kronoloji. Tek HTML dosyası olarak indirilebilir.
- Gönüllü son: Kayıt ve ayarlar → "Kampanyayı bitir". Kritik karar beklerken kapalı. Son ekranında karne ve kitap; ardından devam edilebilir.
- Eski kayıtlar (taşıma adımı 10): geçmiş on yıllar istatistik geçmişinden yaklaşık ve kısmi (ekonomi, halk, devlet) doldurulur; bildirim üretilmez.
- Kalibrasyon (`CW.TUNE.legacy`, müdahalesiz oyun, 3 tohum, 50 yıl): on yıl toplamları 45–61, hepsi "Tarihe yakın" bandında.

### V0.8.5 — Portre Paketi V2.0 (`ui/portrait-assets.js`, `ui/portrait-pack.js`; mekanik ve kayıt şeması değişmedi)
- 194 yapay zekâ üretimi temsili portre (arşiv fotoğrafı değil; benzerlik doğrulanmadı). Tek HTML'e gömülü, harici bağlantı yok.
- Eşleşenler: 44/44 tarihsel Sovyet karakteri, 13/13 ABD başkanı ve adayı, oyunun üretebildiği 115 lider adından 34'ü (1953'te 19 ülke). Eşleşmeyen kişiler ve yönetim etiketleri eski SVG portreyi koruyor.
- Kurgusal Sovyet kadrosu ve kurgusal ABD başkanları dondurulmuş havuzdan kimliğe bağlı kalıcı portre alıyor; kayda bir şey yazılmıyor. Lider değişimlerinde portre kendiliğinden güncelleniyor.
- Kullanıldığı yerler: lider seçimi, Bakanlar Kurulu, Prezidyum, kurumlar, ülke dosyası (ABD dahil), diplomasi listesi, savaş odası, ABD yönetimi ve başkanlık dönemleri, ABD seçim bildirimleri, erken uyarı kartları ve bildirimleri, adı geçen kişilerin olduğu tarihsel karar dosyaları.
- V0.8.8'den beri Batı demokrasilerinde tarihsel hükümet başkanları geldiği için paketteki de Gaulle, Thatcher, Brandt, Türk siyasetçiler vb. de görünüyor.

### V0.8.4 — Erken Uyarı ve Danışmanlık Sistemi (`sim/warn.js`, `ui/warnui.js`)
- Kurumlar her ay sonunda uyarı, fırsat ve öneri bildiriyor (Dosyalar → Erken uyarı). 9 alanda 26 tür bulgu var: ekonomi, tarım, enerji, maliye, dış politika, savunma, bilim, iç siyaset, cumhuriyetler.
- Her dosyada kurum ve sorumlu bakan, nedenler ve dayanak, süre aralığı, risk, tahmin güveni, uygulanabilir öneriler (maliyet/yarar/risk ve bakan görüşleri) ve ekran bağlantısı var.
- Ekonomide mevcut tahmin motoru (Forecast.step) kullanılıyor; yalnızca izleme bölgesinde, yılda bir ya da politika değişince çalışıyor. Diğer alanlarda son 12 ayın eğilimi kullanılıyor. Öngörüler "mevcut eğilim sürerse" varsayımına dayanıyor.
- Öneriler yalnızca motorun gerçek işlemlerine bağlı (beyaz liste); ekonomi önerilerinde istenince "Tahmini etki" hesaplanıyor.
- Aynı sorun tek dosya. Bildirim yalnızca ilk tespitte, ağırlaşınca ve çözülünce geliyor. Kısa dalgalanmalar ve hiç bildirilmemiş Dikkat dosyaları sessiz. Takip, 3/6/12 ay erteleme ve arşiv var; ertelenen dosya Kritik olunca, arşivlenen dosya bir düzey ağırlaşınca geri geliyor.
- Ayın öncelikleri artık etkin uyarı dosyalarını gösteriyor. Yeni durma kuralı: "Yeni kritik erken uyarı gelirse".
- Simülasyonu değiştirmiyor: açık/kapalı 36 ay birebir aynı sonuç (test). Aylık süre: 1953'te 10,3 → 13,4 ms; 2006 kaydında 15,8 → 21,8 ms.
- Ölçülen tahmin isabeti (döviz tükenmesi, 8 kampanya): 6'sında eşik aşıldı, 3'ü bildirilen aralıkta; ortalama süre hatası %57, bildirilen güven ortalama %42.

### V0.8.3 — Denge ve temizlik (yeni mekanik yok)
- Kıtlığın memnuniyet cezası 0,3 üstünde yumuşadı (kıtlık 1,0'da −27, önceden −40). Yüksek savunma senaryosunda memnuniyet 17 → 26.
- Petrol çöküşündeki "ithalatı kıs" seçeneği 3 yıllık kısıntı oldu, politikayı kalıcı kapatmıyor. Eski kayıtlarda kapanmış teknoloji ithalatı yüklemede açılıyor (bildirimle).
- Rezerv hedefin 2 katını aşınca politika kapalı olsa da yavaşça harcanıyor. Enerji ihracatında dünya pazarı doygunluğu var. "Döviz birikti" dosyası rezervle ölçekleniyor. 2006 kaydında rezerv 285 milyar $ yerine ~110–120 milyar $'da dengeleniyor.
- Eski olay metinleri tarandı (otomatik arama). Fransa'nın NATO'dan çekilmesi ABD üslerini, Macar tarafsızlığı Sovyet üssünü kaldırıyor; petrol şoku metni düzeltildi.
- Genel bakışta açılır bölümler. "Devlet kontrolü" terimi birleştirildi; dar ekranda bakan adları kısalıyor.
- Arayüz kancaları (`U.hook`) sarmalayıcıların yerini aldı. `CW.TUNE` (src/data/tuning.js) yalnızca V0.8.1–V0.8.3 katsayılarını içeriyor. Kayıt taşıma zinciri `CW.Save.MIGRATIONS` (8 adım, `s.mig`).
- İlişki güncellemesi hafıza dizinini kullanıyor; sonuçlar birebir aynı. 2006 kaydında ay 68 ms'den ~20–27 ms'ye indi.
- Test çıktısında V0.7+ test adlarının görünmemesi düzeltildi. 6 yeni test eklendi.


### V0.8.2 — Anlaşma motoru, kayıt doğrulama, oyun kılavuzu
- Anlaşma maddeleri motor düzeyinde doğrulanıyor:
  - Tutar, faiz, vade, süre ve taraflar denetleniyor.
  - Mükerrer madde yasak; en fazla 12 madde.
  - Krediler toplam yük üzerinden değerlendiriliyor.
  - İki yabancı ülke arasındaki kredi SSCB'ye yazılmıyor.
  - Silah sınırlama aşamalı (0–3, 48 ay arayla); ABD savunma payı tabanı %4.
- Kayıt doğrulama: eksik geçici listeler onarılıyor, çekirdek bozukluk reddediliyor, deneme ayıyla ilerletilemeyen kayıt kabul edilmiyor.
- Fuzz uygulanamayan kararı hata sayıyor. 7 yeni test (Codex senaryoları, mükerrer maddeler, bozuk kayıtlar, 3 başlangıçlı refah stratejisi).
- Yeni başlayanlar için 10 bölümlük oyun kılavuzu: başlangıç ekranı, sol menü, İlk yıl rehberi ve ilk iki yılın karar dosyalarından açılıyor.

### V0.8.1 — Hata düzeltmeleri ve test sistemi (yeni özellik yok)
- Halkoylaması oyların sonucuna bağlı (tahmin ± 6 puan; yarıdan fazla evet gerekir); ayrılık referandumu da öyle.
- Sovyet çöküşünden sonra devam edilemiyor; serbest oyunda çöküş kontrolü sürüyor.
- Karakter durumları ayrı: ölü, emekli, tutuklu, görevden alınmış.
- Kıbrıs ve Fransa olayları anlattıklarını gerçekten uyguluyor.
- Kıtlığın sonuçları: verimlilik (en fazla %6), karaborsanın vergi kaybı, kontrol kaybı.
- Kredi ve yardım kötüye kullanımına sınır; uygulanamayan savaş seçeneği dosyayı tüketmiyor.
- **Testler:**
  - Gerçek NaN/Infinity taraması.
  - Uygulanamayan kararlar kaydediliyor ve testleri düşürüyor.
  - Tarih testinde tek sapma başarısızlık sayılıyor; kampanyalar tek tek değerlendiriliyor.
  - 10 yeni test, bunlardan 5'i kötüye kullanım testi.
  - 13 saniyelik hızlı set.

### V0.8 — Oyuncu yardımcıları (`sim/advisor.js`, `ui/helper.js`; simülasyon değişmedi)
- **Ayın öncelikleri:** Genel bakışın en üstünde 3–5 acil sorun; her birinde neden, olası adımlar ve "Git" düğmesi.
- **Gösterge eğilimi ve "neden?" penceresi:** üst çubukta 3 aylık eğilim oku; tıklayınca kalem kalem döküm ve "Ekrana git".
- **Tarihle karşılaştırma:** 6 ölçü gerçek tarihle yan yana, o yıl gerçekte ne olduğu.
- **Karar seçeneklerinin beklenen sonucu:** durumun kopyası üzerinde denenen anlık etki, hizip tepkisi, bakan görüşleri; şansa bağlı sonuçlarda aralık.
- **Risk haritası:** darbe, uydu krizi, cumhuriyet ayrılığı, ABD müdahalesi.
- **Bu ay ne değişti:** aylık değerlendirmede en çok değişen değerler ve nedenleri.
- **Eğilim grafikleri:** 8 gösterge, son 10 yıl.
- **Otomatik ilerlemede durma kuralları:** 7 kural; Kayıt ve ayarlar ekranında.
- **Haber filtresi:** Tümü / Önemli / Yalnızca kritik; aynı ayın anlaşmaları tek satır.
- **İlk yıl rehberi:** 7 adım, kendiliğinden tamamlanır.
- **Kavramlar sözlüğü:** 30 kavram; ekranlarda üzerine gelince açıklama.
- **Testler:** birim 110/110, arayüz 44/44, tarih 21/21; senaryolar ve fuzz V0.7 ile aynı.

### V0.7 — Tarih çizgisi, gerçek aktörler, ABD iç siyaseti, nükleer denge, ekonomik katmanlar
- **Tarih çizgisi testi** (`tests/history.cjs`): pasif oyun 1953–1989, 3 tohum, 21 ölçünün 21'i gerçek verinin bandında (oran, nüfus, ABD endeksi, tahıl, on yıllık büyüme, enerji şekli).
- **Uydu ülkeler** (`sim/powers.js`): çizgi (sert, reformcu, ulusal), halk havası, Batı borcu; hava 36'nın altında sistemik kriz (reform, grev, ulusal çizgi). Seçenekler: taviz, reform, sıkıyönetim, müdahale.
- **Büyük aktörlerin gündemi:**
  - Teklifler: İngiltere, Japonya (Kuril, Sibirya), Fransa, Romanya, Küba (devrim ihracı, sübvansiyon), Meksika, Batı Almanya (Doğu politikası), İtalya (Avrupa komünizmi), Kanada (tahıl).
  - Ülkeler arası anlaşmalar ve ittifak anlaşmazlıkları; NATO ve doğu bloku uyumunda kalıcı kaymalar.
- **ABD iç siyaseti** (`sim/uspolitics.js`):
  - Kongre ve ara seçimler, sivil haklar ve barış hareketleri, müdahale sendromu, skandallar.
  - Sovyet müdahalesi: barış hareketi, dezenformasyon, seçim sinyali, sivil haklar propagandası; her birinde maliyet, bekleme süresi ve deşifre riski.
- **Bilgi akışı:** Batı radyoları ve karıştırma (bütçe kalemi). Akış muhalefeti, Baltık ve batı cumhuriyetlerinin ulusal hareketini ve uydu halk havasını etkiler.
- **Nükleer denge** (`sim/nuclear.js`):
  - Stratejik başlıklar; denge 0,65 oranında kurulur. Öncelik konvansiyonel güçle değiş tokuş edilir.
  - Kriz kararlılığı orana bağlıdır.
  - SALT I / SALT II / INF aşamalarında Senato onayı ve gizli ihlal seçeneği var.
- **Ekonomik katmanlar** (`sim/realism.js`):
  - Rapor disiplini: ekranda hep gerçek rakam, dış dünya şişirilmiş görür.
  - Petrol eğrisi: Batı Sibirya yükselişi ve tükenme.
  - Dış yükün Batı tahmini: İstihbarat panelinde tek satır.
  - Demografi: Müslüman cumhuriyetlerin payı artar.
- **Testler:** birim 103/103, arayüz 40/40, senaryolar ve fuzz sorunsuz, tarih 21/21; 2006 kaydı 36 ay oynandı (~58 ms/ay).

### V0.6 — Rakipler, geç dönem, kriz oyunu
- **ABD doktrini** (`sim/rivals.js`): kitlesel misilleme, esnek karşılık, yumuşama, Reagan doktrini, tek kutupluluk; tarihsel eğilim ve duruma göre seçilir. Girişimler: Sovyet müttefiklerinde isyancılara silah (kazanırsa hükümet devrilir), SDI, petrol fiyatı savaşı, Çin'e açılım, Helsinki, NATO genişlemesi.
- **Çin stratejisi:** Mao hayattayken destalinizasyon ve liberalleşme ayrılığa yol açabilir; nükleer yardım talebi, sınır çatışması, ABD–Çin açılımı, Mao sonrası normalleşme, Üçüncü Dünya'da rekabet.
- **Geç dönem** (`sim/lategame.js`): ABD'nin bilgi devrimi (geride kalınırsa tavan düşer), yaşlanan liderlik, durgunluk tartışması, alkol krizi, Batı kredileri, ikinci petrol şoku; 1991 sonrası internet, küresel ticaret, terör, petrol patlaması, Çin'in yükselişi.
- **Kriz pazarlığı:** ABD'nin gizli kararlılığı ve KGB tahmini, gizli kanal, 4 anlaşma paketi, BM, ABD'nin teklifi, olasılıklar ve bakan tavsiyeleri, yüksek alarmda kaza riski.
- **Diplomasi önizlemesi ve bakan görüşleri:** ülke dosyasındaki eylemlerde beklenen sonuç; savaş odasında Dışişleri, Gosplan ve KGB görüşü. Genel bakışta "Rakiplerin stratejisi".

### V0.5.3 — ABD ile yarış ve kronik hoşnutsuzluk
- **Gerçek veriye bağlı başlangıç ve pasif gidişat:** 1953'te kişi başı gelir ABD'nin %30'u; pasif oyunda 1989'da %31 (gerçek değer yaklaşık %31).
- **Sistem tavanı:** merkezî plan 45, piyasa reformları +40'a kadar, bilgisayar ve otomasyon birikimi +30'a kadar (ABD = 100). Çok iyi yöneten oyuncu ABD'yi geçebilir (1988'de kişi başı 103, toplam ekonomi 122). Ekonomi → Göstergeler'de "ABD ile yarış" bölümü.
- **Bilgisayar ve otomasyon birikimi** gecikmeyle yerleşir (5 yılda ~%50); Endüstriyel otomasyon ve OGAS hedefi büyütür; verimlilik büyümesine de katkı verir.
- **Kronik hoşnutsuzluk:** 2 yıl derin hoşnutsuzlukta Prezidyum lideri değiştirir; yeni yönetimin tüketim yönlü rotası 3 yıl bağlayıcıdır. 5 yılı aşan sefalette devletin dayanağı aşınır ve çöküş mümkün olur; terör bunu yavaşlatır, durduramaz.

### V0.5.2 — Karışık strateji testleri sonrası
- **Komşuluk şartı:** Birliğe yalnızca Sovyet topraklarına komşu ülkeler katılabilir (zincirle genişler); uzak ülkeler en fazla uydu olur ve ilhak edilemez. 1956'dan önce genişleme kapalı.
- **Genel grev ve ayaklanma:** memnuniyet 18 ay 15'in altında kalırsa kritik dosya açılır (tüketim paketi, sıkıyönetim, hükümeti feda etme). Tekrarlanan sıkıyönetimde ordu ateş açmayı reddedebilir ve Prezidyum isyanı çıkar. Memnuniyet 30'un altına inince bütün hizipler huzursuzlanır.
- **Gerçekçi nüfus:** pasif oyunda 1989 nüfusu 302–315 milyon (gerçek 287); önceden aktif oyunda 368 milyondu. Kişi başı gelir ABD'yi aşınca verimlilik geriler.
- **ABD:** Sovyet bloğunun büyümesi ABD büyümesini en fazla 1,2 puan etkiler; ABD geride kaldığı bilim alanlarında hızlanır.
- **Güvenli varsayılanlar:** cevapsız direniş dosyası af, genel grev tüketim paketi uygular (önceden çekilme uygulanıyor, pasif oyunda Birlik 1993'te çöküyordu). Ziyaret en sık 3 ayda bir.

### V0.5.1 — Fetih (5 fetih testi sonrası)
- **Savaşlar hedefe göre farklı:** direnç katsayısı (Afganistan 2,6 … Avusturya 1,1) kayıpları ve süreyi belirler. İran'ın ilhakı ~26 ay ve 15 bin kayıp, Afganistan ~34 ay ve 25 bin.
- **Silahlı direniş:** ilhak edilen ya da güveni çökmüş cumhuriyetlerde gerilla hareketi doğar. Aylık kayıp, "İsyanla mücadele" bütçe kalemi ve devlet aygıtı yükü getirir. Kritik karar dosyasının seçenekleri: harekât, af ve dil hakları, toplu sürgün, çekilme.
- **ABD koruması:** Güney Kore, Japonya, Filipinler, Tayvan (1954–79), Avustralya, Yeni Zelanda ve ABD üslü ülkelere saldırı ABD'yi savaşa sokar ve süper güç krizi başlatır. Avusturya (1955 sonrası) ve NATO dışı Batı Avrupa demokrasileri için tarafsızlık garantisi krizi.
- **Sovyet garnizonu** rejim değişikliğinden sonra 5 yıl kukla yönetimi korur. Ayrılan ülke eski adı ve bölgesiyle yeniden kurulur.
- **Çekicilik cezası** sınırlı (en fazla 45) ve zamanla azalır; önceden tek bir ilhak çekiciliği 30 yıl sıfırda tutuyordu.

### V0.5 — İmparatorluk yönetimi (GPT listesi 13–23)
- **Genişleme yorgunluğu:** son 10 yılda Birliğe katılan her ülke, sıradaki katılım değerlendirmesinden −12 (bağımlı/uydu statüsünden −3) düşer; son 3 yılda bir katılım olduysa ayrıca −20. Oyun testinde katılımlar 3–5 yıl arayla gelir. Birliğin büyüklüğü de katılım değerlendirmesinden yeni cumhuriyet başına −2 düşer.
- **Uzun uydu dönemi şartı:** Birliğe katılım için önce uydu olmak gerekir (aksi −30); uydu döneminin ilk 60 ayında ceza azalarak sürer. Halkoylamasına ulusal kimlik ve uydu döneminin uzunluğu girer, son 10 yılda katılım sayısı ve güçlü bir komünist parti de etkiler.
- **Kalıcı kimlik:** yeni cumhuriyetlerde ulusal hareketin tabanı başlangıç değerinin %70'i (eski cumhuriyetlerde %45). Ayrılık eşiği daha düşük (ulusal >60, güven <36), ABD çevreleme baskısı yüksekken basın serbestliği olmadan da tetiklenebilir.
- **Yönetim maliyeti ve koordinasyon yükü:** bütçede "Genişlemiş Birliğin yönetim ve koordinasyonu" kalemi (yeni cumhuriyet sayısıyla artan oranda); devlet aygıtı kapasitesinden yeni cumhuriyet başına 0,5 ve gergin anlaşmazlık başına 0,4 yük.
- **Cumhuriyet profilleri** (`sim/empire.js`): 31 cumhuriyet ve aday ülke için din, köylü nüfus oranı, Rusçadan dil/kültür uzaklığı, Batı ile kıyaslama ve başlangıç güveni. Tarım reformu Orta Asya'yı, din politikası Katolik ve Müslüman cumhuriyetleri, Batı ile kıyas Baltık ve Orta Avrupa'yı farklı etkiler. Cumhuriyetler artık aynı değerlere yakınsamaz.
- **Cumhuriyetler arası anlaşmazlıklar:** 23 tarihsel konu (Karabağ, Fergana suyu, Transilvanya, Vilnius, Oder-Neisse, Kosova, Besarabya, Makedonya, Karelya vb.); ikisi de Birlikteyse etkin. Milliyetçilik, hoşnutsuzluk ve basın serbestliği gerginliği artırır, denetim düşürür. 25'i geçince karar dosyası: taraflardan biri lehine hakemlik, ortak komisyon ve kalkınma fonu, ya da tartışmayı yasaklama. Cumhuriyet kartından ortak komisyon kurulabilir (36 ayda bir).
- **Temsil talebi:** yeni ve güçlü kimlikli cumhuriyetler Birlik yönetiminde söz hakkı ister: Prezidyum'a aday üye ve kadro (en çok 6 cumhuriyet), ekonomik özerklik ya da ret. Ret 5 yıl memnuniyet cezası bırakır.
- **ABD çevreleme stratejisi:** her katılım çevreleme baskısını artırır (ilhak 1,5 kat, Avrupa daha ağır). Baskı yüksekken ABD Sovyet komşularına yardım verir ve üs kurar; gerginlik artar; yeni cumhuriyetlerde ayrılıkçılara gizli destek verir (KGB fark edebilir). Baskı 2'yi aşınca CoCom sıkılaşır: bilişim ve sanayi araştırmaları %15 pahalanır. Baskı zamanla söner.
- **Arayüz:** Cumhuriyetler panelinde ve Genel bakışta "Birlik yönetimi" göstergeleri; cumhuriyet kartında "Kimlik ve Birlik içindeki yeri", komşu anlaşmazlıkları ve "Birlik yönetiminde temsil" düğmesi.

### V0.4.1 — Hata düzeltmeleri, yeni arayüz, portreler
- **12 hata (GPT listesi 1–12):** halkoylaması reddedilince 3 yıl bekleme; SSCB'nin taraf olmadığı ticaret anlaşmaları sayılmaz, aynı ülkeyle mükerrer ticaret hacmi toplanmaz; döviz yokken makine/tüketim ithalatı kısılır; ödenmeyen dış borca gecikme faizi ve kredi notu (yeni kredi tekliflerini etkiler); ölüler Prezidyum'dan çıkar; Kominform, COMECON ve Bağlantısızlar için kurallar, askerî bloğa giren Bağlantısızlar'dan çıkar; çekicilik 100 ile sınırlı; Avusturya işgali 1958 sonrası kendiliğinden biter; biyografi yalnızca Sovyet başarılarını sayar; pasif senaryo adı düzeltildi ve gerçek pasif senaryo eklendi (7).
- **Arayüz (konsept 1):** krem kaynak çubuğu ve bordo marka bloğu (orak-çekiç, SSCB), geniş koyu menü, koyu lacivert deniz, bayraklı ülke kartı (bilgi tablosu, dört ana eylem düğmesi: Müzakereye aç, Anlaşma masası, Ticaret anlaşması teklif et, Diğer eylemler), yatay haber şeridi.
- **Portreler** (`ui/portrait.js`): her karaktere kimliğinden üretilen özgün, sepya tonlu, dönem tarzı portre (yaş, üniforma/takım elbise, saç, gözlük, bıyık). Gerçek kişilerin yüz benzerliği kullanılmaz. Bakanlar Kurulu, Prezidyum, kurumlar, SSCB paneli ve otoriter ülke liderlerinde.

### V0.4 — Etki ve rekabet (kullanıcının 1953–2006 kampanyası ve geri bildirimi üzerine)
- **Yabancı liderler** (`sim/leaders.js`): yaşlanma, ölüm, darbe; 1991'e kadar tarihteki halefler (Franco→Juan Carlos, Necib→Nasır→Sedat→Mübarek, Bierut→Gomułka→Gierek→Jaruzelski, Mao→Hua→Deng→Jiang vb.), tarih ayrışınca kurgusal halef. ABD'nin ülke kaydı ABD modeliyle eşit.
- **Ülkelerin iç siyaseti** (`sim/influence.js`): komünist parti (oy gücü, yasallık, örgüt); yasal ve güçlü parti seçimle halk cephesi hükümetine, %42+ ve güçlü örgütle iktidara gelir; ABD Avrupa dışında partiyi yasaklatabilir; darbe desteği örgüt gerektirir.
- **Bağımlılık ve dış tehdit:** Sovyet yardımı, kredi, silah, üs ve ticaret bağımlılık biriktirir; bağımlılık, dış tehdit ve Sovyet askerî gücünün güvenilirliği statü puanına girer. Ülke dosyasında "İç siyaset ve Moskova'ya bağlılık" bölümü.
- **ABD ile rekabet:** ortaklığı kaptırma riski için karar dosyası (karşı teklif / baskı / bırak); kaybedilen ortaklıkta ticaret anlaşmaları askıya alınır, ABD kazanır. Etki alanı döviz getirir; ABD'nin büyümesi pazar paylarına bağlı. Genel bakışta "Blok gücü".
- **Sovyet askerî gücü** artık savunma bütçesi, GSYH ve teknolojiye bağlı (önceden sabitti). Zayıflık ABD'yi şahinleştirir.
- **Kırmızı hat kanalı:** zirve, silah sınırlama (3 aşama), tahıl/teknoloji alımı, esir takası.
- **Anlaşma tekrarı düzeltildi:** tavizler bir kez verilir; Berlin'i yalnızca ilgili ülkeler önemser; 24 ayda çok anlaşma değeri düşürür; imza hafızası azalan getirili; tekrarlanan anlaşmalar tarihe yazılmaz.
- **Kuruluş kuralları:** coğrafya ve blok koşulları (Varşova Paktı Avrupa'daki sosyalistler; SEATO, CENTO, NATO, OAS, OAU, Arap Birliği, ASEAN, AET); eski kayıtlarda aykırı üyelikler yüklemede temizlenir.
- **Denge:** dünya ekonomileri ABD'nin kişi başı gelirine yakınsar; bilimde dünya sınırının ötesi katlanarak pahalı ve üretime en fazla +1,5 seviye yansır; planlama yükü bilgisayarla tamamen yok olmaz; sömürge savaşları yıllarca sürer ve sömürgeci güç gerçekten savaşır; uydu ülkelerde 1953–56 ve destalinizasyon sarsıntısı; Küba'da 26 Temmuz hareketi.
- **İç muhalefet:** eğitim, refah ve zamanla büyür; memnuniyete kalem olarak yansır; muhalifler olayı artık sansürde de tetiklenebilir. Cumhuriyetlerde milliyetçilik tabana iner, sıfırlanmaz; Birliğe katılan Avrupa ülkelerinde güçlü kalıcı milliyetçilik ve Batı'nın ağır tepkisi.
- **Arayüz:** karar dosyalarının seçenekleri doğrudan listede; döviz fazlası için karar dosyası; Bilimler Akademisi önerileri ve "Akademiye yetki ver"; olimpiyatlarda 1996 sonrası ev sahipleri, Moskova 1980 dışlanamaz.

### V0.3.2 — Dönem bayrakları
- `ui/flags.js`: 1953 bayrakları (48 yıldızlı ABD, Kanada Kızıl Sancağı, şah dönemi İran, krallık dönemi Irak/Libya/Afganistan/Etiyopya/Laos/Kamboçya, Franco İspanyası, sosyalist amblemli halk cumhuriyetleri, Moğolistan 1945 vb.), sömürgelerin tarihteki bağımsızlık bayrakları ve ayrılabilecek Sovyet cumhuriyetlerinin ulusal bayrakları; toplam 169 çizim. Karmaşık armalar sadeleştirildi.
- Rejim değişince: tarihsel karşılığı olanlar (Irak 1959, Libya 1969, Afganistan 1973, Etiyopya 1974); olmayanlarda ulusal renkler korunur, kantona kızıl yıldız eklenir.
- Görüldüğü yerler: ülke dosyası, savaş odası, harita ipucu, diplomasi listesi, yakınlaştırınca başkentlerin yanında.

### V0.3.1 — Birliğe katılım ve bölgesel ekonomi
- Sonradan katılan cumhuriyetlerin ayrı bölgesel ekonomisi (`sim/union.js`): kendi GSYH, yaşam standardı, beklenti ve entegrasyon oranı. Birlik ekonomisinin nüfusu yalnızca 1953 cumhuriyetleri; Rusya'daki halkın kişi başı tüketimi bölünmez.
- Getiri: Birlik ekonomisine mal/hammadde akışı (yerel GSYH'nin %7→%20'si), bütçe geliri (%4→%10), döviz (petrol ülkelerinde yüksek), askerî güç. Yük: kalkınma aktarımı (yok/temel/yüksek; oyuncu seçer), güvenlik ve yönetim (ilhakta daha yüksek), devlet aygıtı yükü, dünya tepkisi.
- Statü teklifleri gerekçeli puanla (karşı tarafın gerçek değerlendirmesi): büyük nüfus, ulusal gurur (Çin, Hindistan, Yugoslavya...), basamak atlama (−12/basamak), statünün yeniliği, yeni rejim (48 ay). Halkoylaması olasılığı da bunlara bağlı.
- Teklif ekranında "Birliğe katılırsa: artılar ve eksiler" tablosu; cumhuriyet ekranında bölgesel ekonomi ve aktarım seçimi.
- Eski kayıtlardaki eski usul ilhaklar yüklemede yeni hesaba taşınır (`Save.fixUnion`).
- Arayüz: engel gerekçesi satır altında; sol menü ikonları sabit, gecikmeli açılır; orak-çekiç amblemi; bilim ekranında kaydırıcıların anlamı, alan başına yıllık seviye artışı ve etkisi.

### V0.3 — "Karar vermeden önce gör"
- Bütçe/yatırım taslağı ve canlı önizleme (büyüme 1 yıl ve 3 yıl, memnuniyet, bütçe, kıtlık, gıda, döviz, hizip tepkisi); ekonomi seçenekleri, programlar ve yasalarda tahmini etki (`sim/forecast.js`, `ui/preview.js`).
- Halk ve memnuniyet ekranı: kalem kalem döküm, hedef ve tahmin, artırma yolları. Sosyal harcama, gıda desteği ve ücret politikası artık memnuniyete doğrudan yansıyor.
- Savaş odası: Genelkurmay raporu, Prezidyum üyelerinin tutumu, zemin hazırlama, oylama ve dayatma (`sim/warplan.js`, `ui/warroom.js`).
- Devre dışı düğmelerde görünür gerekçe; diplomatik eylemler önceden deneniyor; sol menü fareyle açılıyor.

### V0.2

- **Yeni arayüz düzeni:** kompakt üst kaynak çubuğu, daraltılabilir sol menü, merkezde harita, kapatılabilir sağ ülke paneli, küçültülebilir alt şerit (haberler, Bakanlar Kurulu, gündem), haritayı kapatmayan ayrıntı çekmecesi. SVG çizgi ikonları; emoji kullanılmıyor. Test: `tests/ui-smoke.py` (1366×768 ve 1920×1080).
- **Siyasi yetki puanı kaldırıldı.** Yerine: Merkez Komitesi desteği + hizip tepkisi (`Politics.controversy`), kısa sürede çok reform/atama yapınca aygıtın huzursuzluğu, liderlik gücü eşikleri (dayatma, tutuklama, savaş, doğrudan müdahale), döviz/bütçe maliyetleri, karşı tarafın kabulü ve **devlet aygıtı kapasitesi** (`sim/capacity.js`: yük kapasiteyi aşarsa işler yavaşlar, engellenmez).
- **Ay içi zaman:** tarihli kritik olaylar, duraklama, aynı günden devam; aylık kapanış her ay bir kez. 14 Mart 1953 tarihli plenum olayı ve Gottwald'ın ölümü ilk ay içi gelişmelerdir.
- **Aylık değerlendirme:** ekonomi (nedenleriyle), iç gelişmeler, dünya ve diplomasi, tamamlananlar, yeni sorunlar, fırsatlar. Engellemeyen kart ve Genel Bakış'ta arşiv.
- **Ekonomi karar katmanı:** durum, ana sorun ve nedeni, seçenekler (maliyet/süre/beklenen sonuç/risk), bakanların desteği/karşıtlığı. Seçenekler gerçek politikaları uygular.
- **Ülke dosyası:** ilişkiler, ne istediği (ülkeye özgü çıkar ağırlıkları), Moskova'dan beklentileri, tehdit algısı ve nedeni, geçmiş anlaşmazlıklar/iyi niyet (devlet hafızası), anlaşmalar, müzakereye açık/koşullu/kapalı konular (o ülkenin gözünden değerlendirilmiş), eylemler, istihbarat.
- **Diplomasi:** çıkar ağırlıklı madde değerlemesi; Batı bloğu ülkelerinde Washington tepkisi; karşı teklif ülkenin önceliğine göre (teknoloji, saldırmazlık, ticaret, kredi).
- **Harita:** 7 mod (siyasi kimlik renkleri, nüfuz alanları, diplomatik, ekonomik bağlar, askerî, krizler, SSCB iç yönetimi), boyutuna göre ölçeklenen ve çakışmayan etiketler, başkentler ve Berlin, okyanus adları, paralel ağı, küçük ülke tıklama alanları, seçili ülke vurgusu, simülasyondaki `ctrl` değerinden çizilen cephe hatları ve ilerleme okları, savaş/kriz/üs işaretleri.
- **Bağımsız dünya:** üçüncü ülkeler arası sınır gerginlikleri, demokrasilerde seçimler ve hükümet değişimleri, Çin'in kendi nüfuz alanı (ayrılık ya da güç farkıyla), ABD'nin müttefik yardımları, ittifak gerginliği (Fransa), başarısız gizli operasyon ifşaları, yumuşama dönemi teklifleri.
- **Yeni olay zincirleri (15):** Kırım 1954, Vietnam seçimleri, ABD'nin Sovyet heyetini dışlaması (üçüncü ülkelerin bağımsız tepkileri, 6 karşılık seçeneği), Orta Doğu silah talebi, Irak devrimi, Küba'da devrim öncesi ve şeker–petrol takası, Polonya grevleri, Çin reform ortaklığı, Afrika'da yeni devletler, petrol gelirleri, Orta Asya su sorunu, kış enerji krizi, bilgisayar açığı, Gottwald'ın ölümü. Toplam 66 olay.
- **1953 düzeltmeleri:** Kırım RSFSR'de (ayrı bölge `KRM`, 1954 devri seçimli), Çekoslovakya lideri Gottwald, Avusturya başbakanı Figl, Berlin dört güç işareti, 1953 başkentleri. Daha önce doğru olanlar: bölünmüş Almanya, Vietnam'ın Fransız Birliği içindeki durumu ve Viet Minh, süren Kore Savaşı, 1953'te var olan kuruluşlar (SEATO, Varşova Paktı, CENTO, AET, OPEC vb. başlangıçta yok), Karelya-Fin SSC dahil 16 cumhuriyet.
- **Kayıt sürümlemesi** ve v1 → v2 dönüşümü.

## Kısmen tamamlanan

- **Önizleme kapsamı:** diplomatik eylemlerin sonuç önizlemesi var (V0.6). Ekonomi tahmini hasadı, savaşları ve dünya olaylarını sabit varsayar.
- **Bakanların kişiliği:** bakanlar ekonomi, diplomasi, savaş ve kriz kararlarında kurumsal çıkar ve hiziplerine göre görüş bildiriyor (V0.6). V0.8.8'den beri Prezidyum üyelerinin kişisel hedefleri var; üyeler arası ittifak yok.
- **Cephe hatları:** bölge düzeyinde kontrol oranından düz bir kesim çiziliyor. Gerçek alt bölge (vilayet) geometrisi yok.
- **Çin üçüncü kutup:** kendi nüfuz alanı ve V0.6 stratejisi (ayrılık, sınır çatışması, ABD'ye açılım, normalleşme) var. V0.8.8'den beri kendi savaş ve ittifak kararları var (Hindistan, Vietnam, Pakistan, atom bombası); ABD ve SSCB dışındaki ülkelerle genel diplomasisi hâlâ yüzeysel.
- **Mobil:** düzen dar ekranda yeniden yerleşiyor ve çalışıyor (412×860'ta denendi). Dokunmatik deneyim ayrıntılı test edilmedi.
- **Ülke davranış farklılığı:** 32 ülkeye özel çıkar profili var, diğerleri genel formülden türetiliyor.
- **Portreler:** V0.8.5'ten beri Portre Paketi V2.0 (yapay zekâ üretimi temsili illüstrasyonlar, arşiv fotoğrafı değil); paketi olmayanlarda özgün SVG.

## Eksik mekanikler

- Çok partili sistemde parti ve seçim simülasyonu (yasal düzey var; partiler ve seçim sonuçları yüzeysel).
- Bölgesel (alt bölge) savaş geometrisi.

## Bilinen hatalar ve sınırlamalar

- Otomatik (pasif) oynanışta memnuniyet V0.5.2 nüfus düzeltmesiyle 1989'da 39–51 (önceden 25–35). Aktif oyunda 45–68.
- Kullanıcı kararları (V0.5.3): çok iyi yöneten oyuncu ABD'yi geçebilir; memnuniyet 1–15'te kalıcı olamaz; Çekoslovakya'nın 1956'da katılması ancak ilişkiye yatırım yapılırsa mümkün (öyle kalıyor).
- Otomatik kampanya ölçümü (tohum 7, 1953→2006): SSCB GSYH ×6,4, ABD ×5,7, en büyük ikinci ekonomi Çin (ABD'nin ~%48'i), 12 komünist yönetim, Prag 1968 ve Küba Devrimi gerçekleşti. Önceki sürümde SSCB ×18,8 ve Çin ABD'nin 1,5 katıydı.

- V0.5 imparatorluk katsayıları (anlaşmazlık artış hızı, çevreleme sönümü 0,025/ay, yönetim gideri 0,0005 × GSYH × n^1,2) aktif genişleyen test oyuncusuyla 1953–1990 arası ayarlandı (2 tohum, özenli/özensiz). İnsan oyuncuyla uzun kampanyada denenmedi.
- Bölgesel ekonomi kalibrasyonu ilk sürüm; uzun oyunda milliyetçilik ve maliyet dengesi izlenmeli.
- `CW.TUNE` kısmi: V0.1–V0.8 katsayılarının çoğu hâlâ modüllerde ("KALİBRASYON" notuyla); V0.8.8'de yabancı liderler ve geç dönem taşındı.
- Eski olay metinlerinin taraması otomatik bir aramaydı; her olay tek tek oynanarak doğrulanmadı.
- Erken uyarı: dış politika, savunma, bilim ve iç siyasette süreler eğilim tahminidir (model değil). Enerji ve bilim uyarıları iki uzun pasif kampanyada hiç çıkmadı; yalnızca hazırlanmış koşullarla test edildi. Tahmin isabeti yalnızca döviz tükenmesi için ölçüldü.
- Erken uyarı: Merkez Komitesi desteği ve aydın muhalefeti (karıştırma zaten açıksa) için motorda doğrudan bir işlem olmadığından öneri listesi boş kalabiliyor; kart bunu açıkça yazıyor.

- Pasif (hiçbir şey yapılmayan) oyunda 10–15 yılda gıda dengesi ve memnuniyet belirgin biçimde düşer (V0.1 ile aynı). Bu tasarım gereği bir baskıdır ama kalibrasyonu sert olabilir.
- Yüksek savunma harcaması ya da sürekli para basma memnuniyeti hâlâ hızlı düşürüyor ama V0.8.3'te yumuşadı: senaryo 3'te 26, senaryo 5'te 27 (önceden 17 ve 22). Kıtlık endeksi 100'de kalıyor; bu bilinçli bir cezadır.
- Pasif oyunda savunma payı %9'da sabit (yalnızca politika değişmediği için). Ölçüm: tohum 303'te savunma %9 → memnuniyet 40, %12 → 32, %15 → 13 (V0.8.2 eğrisiyle). Kıtlık eğrisi bu yüzden yumuşatıldı.
- Uydu ülkeyi Birliğe katmak (V0.8.3 ölçümü, 1961'de BGR+MNG+CSK, 5 yıl) aşırı kârlı değil: başta bütçe kötüleşti, rezerv düştü, aygıt yükü arttı.
- Bazı uydu ülkelerin aylık otomatik "Kapsamlı Anlaşma" talepleri dışişleri otomasyonuyla imzalanıyor ve haber akışını kalabalıklaştırabiliyor.
- Yakınlaştırmada iç içe küçük ülke etiketleri bazen gizleniyor (çakışma kontrolü; daha fazla yakınlaştırınca görünür).
- Harita sınırları 1953'e şematik uyarlamadır (ayrıntı: README).

## Geçici kalibrasyon değerleri

- V0.3 memnuniyet kalemleri: sosyal harcama 150 × (pay − 0,06); gıda desteği −4/0/+3; ücret −3/0/+2.
- V0.3 Prezidyum savaş puanı: hizip eğilimi (ordu +15, sertlik +10, güvenlik +5, aygıt 0, cumhuriyet −5, teknokrat −10, reformcu −15), lidere bağlılık (değer − 50) × 0,4, başarı (olasılık − 0,5) × 24, savaş yorgunluğu −10, kışkırtma yoksa −8, NATO −25, ABD karşı tarafta −15; evet ≥ +5, hayır ≤ −5.

- `sim/capacity.js`: kapasite = 8 + 0,9 × 7 (V0.9 karar A: 1953 kadrosunun ortalaması sabit; bakan yeteneği girmez) + (kontrol − 50)/12 + yetki devri + 0,6 × bilgisayar seviyesi − protesto/25; yükler: yasa 1,5 (dayatılan 2,5), program 2, proje 1, savaş taahhüdü (düzey − 2), yardım maddesi 0,3, yönetilen kuruluş 0,5.
- `sim/actors.js`: ülke çıkar ağırlıkları (OVR tablosu) tasarım değerleridir.
- `Politics.controversy`: tartışma ağırlığı = yasa maliyeti / 10; 12 ayda 3'ten fazla reform → aygıt −2/ek reform.
- Batı bloğu tepkisi: 6 + ABD duruşu (0/4/7) + max(0, −güven)/7 (+15 askerî yardım).
- Ekonomi seçenek tahminleri: Cobb-Douglas α = 0,35 ile kaba sermaye etkisi.

## Gerçek test sonuçları (V0.9, 14 Aralık 2026)

| Komut | Sonuç |
|---|---|
| `node tests/run-tests.cjs` | **225/225 geçti** (163 V0.8.8 + 62 V0.9 testi; bazı eski testler V0.9 modeline göre güncellendi: bakan çarpanı yok, döviz uyarısı dünya akışlarıyla). |
| `node tests/history.cjs` | **21/21**, 0 sapma. |
| `node tests/scenarios.cjs` | Uygulanamayan karar 0, geçersiz sayı yok. |
| `node tests/fuzz.cjs 3 420` | Uygulanamayan karar 0, hatalı tohum 0. |
| `python3 tests/ui-smoke.py` | **64/64 geçti**, sayfa JS hatası yok. |
| `node tools/longrun.cjs . 3,7 2006` | İki kampanya 1953–2006; bekçi açıkken 0 ihlal, 0 geçersiz sayı; performans hedefleri karşılandı (`docs/PERFORMANS_0.9.md`). |

Ölçülen tahmin isabeti (döviz tükenmesi, 8 kampanya): 7'sinde uyarı, ortalama süre hatası %39 (V0.8.8'de %57).
Bilinen sınırlamalar (V0.9): kutuplar pasif oyunda nadir (yalnız Fransa 1990 civarı, sonra düşüyor); Asya'da üçüncü ülke ilişkileri seyrek olduğundan Çin ve Hindistan'ın etki alanı sıfır görünüyor. Uzun vadeli uyarının isabeti oyun içinde ölçülüyor ama oturumda kalibre edilecek kadar veri birikmedi. Yayınlanan sayfada veri deposu ve indirme yeteneği bu ortamda denenemedi.

## Gerçek test sonuçları (V0.8.8, önceki sürüm)

| Komut | Sonuç |
|---|---|
| `node tests/run-tests.cjs` | **163/163 geçti** (157 + 6 V0.8.8 testi: günlük yalnızca kayıt, Prezidyum hedefleri ve meydan okuma, karşı koymanın sonucu ve plan kozu, Batı liderleri ve Çin kararları, 1991 sonrası olaylar, plan erken uyarısı). |
| `node tests/history.cjs` | **21/21**, çıkış kodu 0. |
| `node tests/scenarios.cjs` | Çıkış kodu 0; uygulanamayan karar 0. |
| `node tests/fuzz.cjs 3 420` | Uygulanamayan karar 0, hatalı tohum 0. |
| `python3 tests/ui-smoke.py` | **60/60 geçti** (yeni: Prezidyum hedefleri, seçenek karşılaştırması, günlük aç/kapat, sayfa içi onay). |

Yayınlanan sayfada veri deposuna yazma ve indirme yeteneği bu ortamda denenemedi (sayfa görüntüleyicisi gerekiyor); günlük deposunun boş olduğu ve okunabildiği doğrulandı.

## Test sonuçları (V0.8.7)

| Komut | Sonuç |
|---|---|
| `node tests/run-tests.cjs` | **157/157 geçti** (150 + 7 V0.8.7 testi: plan döngüsü, onay ve uygulama, seferberlik ve yol gösterici plan, itibar ve memnuniyet, geride kalan plan ve revizyon, kayıt/yükleme ve eski kayıt, kalibrasyon). |
| `node tests/history.cjs` | **21/21**, çıkış kodu 0. |
| `node tests/scenarios.cjs` | Çıkış kodu 0; uygulanamayan karar 0. |
| `node tests/fuzz.cjs 3 420` | Uygulanamayan karar 0, hatalı tohum 0. |
| `python3 tests/ui-smoke.py` | **58/58 geçti** (yeni: plan ekranı, taslakta yönelim ve hedef seçimi, onay; Genel bakış özeti; kitap eki). |

Kullanıcının 2006 kaydı V0.8.7'de yüklenmedi (eski kayıt taşıması testte, Ağustos 1960 kaydıyla denendi).

## Test sonuçları (V0.8.6)

| Komut | Sonuç |
|---|---|
| `node tests/run-tests.cjs` | **150/150 geçti** (143 + 7 V0.8.6 testi: kalibrasyon, karnenin tepkisi, simülasyonu değiştirmeme, lider bölümü, ayrılış noktaları, gönüllü son, kayıt/yükleme ve eski kayıt doldurma). |
| `npm run test:quick` | 133/133 (17 yavaş test atlanır). |
| `node tests/history.cjs` | **21/21**, çıkış kodu 0. |
| `node tests/scenarios.cjs` | Çıkış kodu 0. |
| `node tests/fuzz.cjs 3 420` | Uygulanamayan karar 0, hatalı tohum 0. |
| `python3 tests/ui-smoke.py` | **56/56 geçti** (yeni: tarih kitabı menüden açılır, bölümler, Esc, indirilecek HTML, gönüllü son, son ekranında karne ve kitap, devam). |
| Kullanıcının 2006 kaydı | Geliştirme sırasında tarayıcıda yüklendi: taşıma adımı 10 beş on yılı kısmi doldurdu, kitap 4 lider bölümüyle açıldı, JS hatası yok. Son derlemeyle yeniden denenmedi. |

## Önceki test sonuçları (V0.8.5)

| Komut | Sonuç |
|---|---|
| `python3 tests/ui-smoke.py` | **54/54 geçti** (portre eşleştirme, kabine, ABD lider değişimi, kurgusal başkan, olay kişileri, bildirim portreleri, kayıt/yükleme sonrası aynı kurgusal portre, çevrimdışı: dosya dışı ağ isteği yok; tarayıcı yuvasına kayıt/yükleme). |
| `npm run test:quick` | 130/130 (simülasyon kodu değişmedi). |
| Kullanıcının 2006 kaydı | Tarayıcıda yüklendi; Prezidyum, kabine ve ABD (kurgusal başkan) portreleri doğru; JS hatası yok. |

Tam `run-tests`, `history`, `scenarios` ve `fuzz` V0.8.5'te yeniden çalıştırılmadı (yalnızca arayüz değişti); son sonuçları V0.8.4'ten:

| Komut | Sonuç |
|---|---|
| `node tests/run-tests.cjs` | **143/143 geçti** (V0.8.3'ün 133 testi + 10 V0.8.4 testi). |
| `npm run test:quick` | 130/130 (13 yavaş test atlanır). |
| `node tests/history.cjs` | **21/21**, çıkış kodu 0. |
| `node tests/scenarios.cjs` | 7 senaryo; sonuçlar V0.8.3 ile aynı; uygulanamayan karar 0, geçersiz sayı yok. |
| `node tests/fuzz.cjs 3 420` | Uygulanamayan karar 0, hatalı tohum 0. |
| Kullanıcının 2006 kaydı | Yüklendi (taşıma adımı 9, bildirim üretmeden 4 dosya), 36 ay oynandı (~22–24 ms/ay); geçersiz sayı ve uygulanamayan karar yok. |

V0.8.2 ve öncesinde `run-tests` çıktısı V0.7+ testlerinin adlarını göstermiyordu (sonuç listesi erken yazdırılıyordu); toplamlar doğruydu. V0.8.3'te düzeltildi.

V0.8 ve öncesindeki "NaN yok" sonuçları etkisiz bir kontrole dayanıyordu (JSON NaN'ı null yapar); V0.8.1'den beri tarama gerçek değerleri denetler.


Test ortamı: bulut Linux, Node 22, Chromium (Playwright). Kullanıcı bilgisayarında ölçülmedi.
