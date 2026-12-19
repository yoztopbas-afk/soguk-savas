# V0.9.5 ve V0.10 tasarımı — Paranın anlamı, ABD'ye baskı, zafer

**Tarih:** 19 Aralık 2026 · **Dal:** `v0.9.5` (taban `v0.9.4.1`)
**Kaynak:** 1978 oyun testi (`docs/OYUN_TESTI_1978.md` madde 5–6), GPT'nin V0.9.4 kampanya incelemesi, kullanıcıyla tasarım görüşmesi.
**İlke:** yeni motor kurmadan mevcut sistemleri (ekonomi, hazine, ABD/rakipler, karne, tarih kitabı, danışman) birbirine bağlamak. Oyunu zorlaştırmak değil, doğru kararı değerli kılmak.

## Oyuncu için ne değişecek (özet)

- Biriken ruble ve döviz kendiliğinden yığılmaz; fiyat indirimi, büyük programlar ve dış krediye dönüşür, her birinin bedeli ve sınırı vardır.
- Sovyet nüfuzunun ABD ekonomisine etkisi dört somut kanaldan gelir ve ekranda kalem kalem görünür.
- Oyunun birden fazla zafer ve yenilgi yolu olur; hangisine yaklaşıldığı görünür.
- On yıl değerlendirmesi ve tarihle karşılaştırma başarı anı haline gelir.

---

## A. Bütçe fazlası ve döviz birikimi (V0.9.5)

### A1. Kök neden önce ölçülür
1978 kaydında bütçe yılda +116–120 milyar ₽ (GSYH'nin ~%19'u) fazla veriyor. Gelirler (özellikle dolaşım vergisi) fiyat düzeyi `P` ile ölçekleniyor, harcamalar politika paylarıyla. Önce gelir ve gider kalemlerinin `P` ve GSYH ile ölçeklenmesi karşılaştırılır; bir hesap tutarsızlığı varsa önce o düzeltilir. Aşağıdakiler bir hatayı örtmek için değil, gerçek fazlayı anlamlı kılmak içindir.

### A2. Rubleyi gerçek sonuca çeviren kanallar
| Kanal | Etki | Bedel / sınır |
|---|---|---|
| Fiyat indirimi (1947–54 emsali) | Perakende fiyatlar düşer: yaşam standardı ve memnuniyet hemen artar | Mal arzı yetmezse kıtlık geri gelir; tekrar eden indirimin etkisi azalır |
| Büyük programlar (konut seferberliği, BAM/Sibirya, sulama, uzay) | Kalıcı üretim/refah etkisi | Azalan getiri; devlet aygıtı kapasitesi aynı anda yürütülebilecek programı sınırlar |
| Kendiliğinden vergi gevşemesi | Kalıcı fazla dolaşım vergisini düşürür, halkın eline para geçer | Parasal fazla ve kıtlık baskısı artar |
| Hazine (V0.9.4.1) | Yatırım, refah, fiyat reformu desteği, borç ödemesi | Mevcut önizlemeyle |

Hedef: makul politikalarla bütçe dengesi uzun vadede GSYH'nin yaklaşık ±%3'ü içinde.

### A3. Döviz
- **Harcama:** müttefiklere döviz kredisi, tahıl ve teknoloji alımı. Teknoloji alımı CoCom ile sınırlı: para olsa da her şey alınamaz.
- **Gelirin doğal düşüşü:** enerji pazarı doyar (aynı ihracat her yıl aynı geliri getirmez); 1980'lerde koşullu petrol fiyatı düşüşü (kanca, `hooks.js`).
- Hedef: geç dönemde rezerv 30 milyar $ düzeyine kendiliğinden ulaşmasın.

---

## B. Sovyet nüfuzunun ABD ekonomisine etkisi (V0.9.5)

V0.9 aşama 10'da blok payının ABD büyümesine etkisi yılda ±0,4 puanla sınırlandı (önceki sürüm ABD'yi gerçek dışı boğuyordu). Bu sınır kalır; yerine somut, görünür kanallar eklenir. Gerçekte Sovyet etki alanı ABD'yi çökertmedi; en büyük etki 1973 ve 1979 petrol şoklarıydı.

| Kanal | Koşul | ABD'ye etki | Oyuncunun bedeli |
|---|---|---|---|
| Petrol | Körfez/OPEC üreticileri Moskova'ya yakın ya da müttefik; oyuncu "petrol silahı" kararını verir | Petrol fiyatı yükselir; birkaç yıl durgunluk ve enflasyon (büyüme −1 ile −2 puan) | Gerilim, Batı Avrupa ile bozulma, ABD şahinleşmesi |
| Stratejik madenler | Zaire (kobalt), Zambiya (bakır), Güney Afrika/Rodezya (krom, platin) çoğunlukla Sovyet etki alanında | Savunma sanayisi pahalanır, teknoloji yavaşlar (küçük, kalıcı) | — |
| Pazar ve yatırım kaybı | Müttefik ABD şirketlerini kamulaştırır ya da ticaretini Sovyet bloğuna kaydırır (karar) | ABD dış ticaret ve yatırım geliri düşer | ABD'nin sert tepkisi |
| Silahlanma yükü | Sovyet nüfuzu büyüdükçe ABD savunma harcaması artar | Bütçe açığı ve büyüme kaybı | Gerilim |

- Ekonomik ortaklık tek başına ABD'ye etki etmez; etki gerçek ticaret kaydırması, kamulaştırma ya da kaynak kontrolünden gelir.
- **Görünürlük:** Ekonomi ya da ABD ekranında "ABD ekonomisine baskı" dökümü: her kanalın bu yılki katkısı ayrı satırda.
- **Sınır:** tüm kanallar birlikte ABD büyümesini birkaç yıl sıfıra ya da eksiye çekebilir; kalıcı çöküş yok. ABD karşılık verir: ortak geri kazanma, alternatif enerji/maden kaynağı, doktrin değişimi.
- Tarih bantları (`tests/history.cjs`) müdahalesiz oyunda bozulmamalı.

---

## C. Zafer, yenilgi ve başarı anları (V0.9.6)

### C1. Zafer yolları
Oyuncu baştan seçmez; oyun yaklaşılan yolu gösterir. Biri gerçekleşince zafer ekranı ve tarih kitabı sonu; oyuncu isterse devam eder.

| Zafer | Örnek koşul |
|---|---|
| Ekonomik | Kişi başı gelirde ABD'yi geçmek ve en az 5 yıl önde kalmak |
| Jeopolitik | Dünya ekonomisi ve nüfusunun yarısından fazlası Sovyet bloğunda, en az 10 yıl istikrarlı |
| Barışçıl bir arada yaşama | Silahlanma yarışı antlaşmalarla biter, gerilim uzun süre düşük, Birlik ayakta |
| Reform | Çok partili ya da piyasa sosyalizmine geçip Birliği dağılmadan 2000'e taşımak |
| ABD'nin geri çekilmesi | ABD izolasyonizme döner, NATO dağılır ya da Avrupa tarafsızlaşır |

Yenilgiler: Birliğin dağılması, nükleer savaş (ortak felaket), devrim ya da darbeyle iktidar kaybı. Her biri kendi tarih kitabı sonuyla.

### C2. Başarı anları
- **On yıl değerlendirmesi:** tam ekran rapor; not, ABD ile yan yana grafikler, "bu on yılın en büyük kararı".
- **Tarihle karşılaştırma:** "Gerçek tarihte 1970'te SSCB'nin geliri ABD'nin %X'iydi, seninki %Y." (Danışmanın tarih karşılaştırması öne çıkarılır.)
- **Tarihî dönüm noktaları:** 20–30 anlamlı olay (ilk insanlı uzay uçuşu, Küba, Çin bölünmesinin önlenmesi, Afganistan'a girmeden bölgeyi kazanmak…); kısa sahne ve tarih kitabında sayfa. Rozet yağmuru yok.
- **Stratejik hedefler:** tutturulunca Parti Kongresi sahnesi ve itibar.
- **ABD'nin hamleleri görünür:** "Washington Zaire'yi geri almaya çalışıyor"; kaybedilen her ülkenin hikâyesi.
- **Son hüküm:** hangi zafer/yenilgi, en büyük katkıyı yapan lider, gerçek tarihle fark, "1991 senin dünyanda".

---

## D. ABD iç krizi (V0.9.6, B'nin üzerine)

Tek bir "ABD çöktü" olayı değil, aşamalı zincir:
1. **Ekonomik kriz:** B kanallarından birkaç yıl üst üste daralma.
2. **Toplumsal huzursuzluk:** mevcut ABD iç dinamikleri (barış hareketi, sivil haklar, savaş yorgunluğu, Kongre) işsizlik ve kaybedilen savaşla büyür.
3. **Siyasi kriz:** seçim krizi, anayasal çıkmaz, meşruiyet kaybı.
4. **Açık sonuç:** büyük reform dalgası (New Deal benzeri, en olası), sağcı/otoriter yönetim, ayrılma girişimleri, uzun durgunluk ve dış dünyadan çekilme. Komünist iç savaş en uç ve en nadir sonuç; güçlü ve örgütlü bir ABD solu gerekir (dünya ülkelerindeki "güçlü sol yoksa sosyalist rejim çıkmaz" kuralı).
5. **Oyuncu:** KGB ve propaganda krizi hızlandırabilir; ifşa olursa ABD halkı Moskova'ya karşı birleşir. Doğrudan kontrol yok.

Bu, C1'deki "ABD'nin geri çekilmesi" zaferinin en uç biçimidir.

---

## E. Refah, kıtlık ve memnuniyet: daha dengeli ve anlaşılır (V0.9.5)

### Sorun
- Memnuniyet yaşam standardının mutlak düzeyine değil beklentiye oranına bakıyor (`70 × (yaşam standardı / beklenti − 1)`); beklenti yaşam standardını %2 fazlasıyla kovalıyor. Uzun vadeli refah artışı memnuniyete neredeyse hiç yansımıyor.
- Tüketim malı ithalatı yaşam standardına sayılıyor ama kıtlığı belirleyen mal arzına (`G`) sayılmıyor.
- Kıtlık 1,00'da memnuniyet −27; ekonomi odaklı kampanyada kıtlık 30–40 yıl 100'de kaldı, çıkış yolu belirsiz.
- Oyuncu kıtlığın nedenini göremiyor: para fazlası mı, üretim eksikliği mi, gıda mı?

### Düzeltmeler (her biri ayrı commit ve ölçüm)
1. **İthalat mal arzına sayılır:** tüketim malı ithalatı `G`'ye eklenir; ithalat kıtlığı gerçekten azaltır.
2. **Gerçek ilerleme kalemi:** son 5 yılın yaşam standardı artışı memnuniyete ayrı, adlandırılmış bir artı kalem olarak girer ("Son yıllardaki gerçek ilerleme"). Beklenti büyümeyi kısmen siler, tamamen değil.
3. **Beklenti payı:** beklentinin yaşam standardını aşan sabit payı küçülür; basın serbestliği ve Batı ile temas bu payı yine artırır (mevcut mantık korunur).
4. **Kıtlık üç nedene ayrılır:** parasal fazla (para basımı, ücret artışı), fiziksel eksiklik (tüketim malı ve konut üretimi), gıda. Her neden ayrı gösterilir ve her birinin kendi çaresi vardır: para politikası/fiyat indirimi-artışı/tasarruf tahvili, tüketim yatırımı/ithalat, tarım/tahıl ithalatı.
5. **Kronik kıtlıktan çıkış:** doğru politikayla kıtlık birkaç yılda düşebilmeli; parasal fazla (birikmiş tasarruf) zamanla eriyebilmeli ya da fiyat reformuyla emilebilmeli.

### Anlaşılırlık
- **Ekonomi ekranının başında üç sayı:** Üretim (ülkenin ürettiği), Erişilebilen refah (halkın gerçekten alabildiği; kıtlık ve dağıtım düşülmüş), Memnuniyet. Aralarındaki farkın nedeni tek cümleyle yazılır: "Üretim arttı ama raflar boş: para fazlası yüksek."
- **Kıtlık dökümü:** üç neden çubuk olarak, yanında "ne yapabilirsin" bağlantıları (karar önizlemesine gider).
- **Memnuniyet dökümü:** mevcut kalem listesi korunur; yeni "gerçek ilerleme" ve "beklenti" kalemleri adıyla görünür.
- **Danışman:** "Kıtlık 3 yıldır yüksek, ana neden para fazlası" gibi kronik durumları öne çıkarır.

### Hedef (kalibrasyon, kesin değil)
- Dengeli ekonomi yöneten oyuncunun memnuniyeti uzun vadede 50–65.
- Aşırı yatırım ya da para basımı kıtlık ve memnuniyet kaybı getirir, ama düzeltilince toparlanır.
- Müdahalesiz oyun tarih bantları içinde kalır.

## F. Kademeli siyasi yıpranma (V0.9.5)
- Şu an kronik hoşnutsuzluk yalnız memnuniyet < 20'de birikiyor, ≥ 25'te azalıyor; memnuniyet 30 yıl 28–35'te kalsa sonuç yok.
- Yeni: memnuniyet bandına göre yavaş, adlandırılmış etkiler: 45–59 yönetilebilir; 35–44 reform talepleri ve parti desteğinde hafif aşınma; 25–34 kronik yıpranma (cumhuriyet güveni, devlet kontrolü yavaş düşer); < 25 mevcut kriz mekanizmaları.
- Devlet kontrolü (güvenlik aygıtı) ile halkın rejime desteği ayrı gösterilir; yüksek kontrol düşük desteği bir süre taşır ama kırılgan hale gelir. Yeni yönetim sistemi eklenmez; mevcut cumhuriyet güveni, parti desteği ve aşınma kullanılır.
- Hedef: pasif/durgun yönetim uzun vadede aktif ve dengeli yönetimden daha istikrarlı çıkmamalı.

---

## Uygulama sırası
1. **V0.9.5:** A1 ölçüm → E1–E3 (aynı ekonomi kodu) → A2/A3 → E4–E5 ve anlaşılırlık → F → B (önce petrol ve görünürlük, sonra madenler, pazar, silahlanma yükü). Her madde ayrı commit ve ayrı ölçüm (1978 kaydı + tohum 7, 1953–2006).
2. **V0.9.6:** C (zafer yolları, on yıl raporu, tarihle karşılaştırma önce) → D.
3. Her aşamada altı zorunlu test; tarih bantları bozulursa test gevşetilmez, neden raporlanır.
