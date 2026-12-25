# Görev: V0.11 yeni harita

`v0.11` dalını `main`'den (V0.10.5) aç. Önce `AGENTS.md`, `docs/DEVAM.md`, bu klasördeki `OKU.md`, `TASARIM_0.11.md` (özellikle 7, 8, 9, 10) ve `BOLGE_LISTESI_0.11.md` dosyalarını oku. `deneme/harita-denemesi.html` dosyasını aç ve incele: kullanıcı bu görünümü ve akışı beğendi, hedef budur.

## Kapsam
Bu sürüm **yalnızca haritadır**. Oyunun hesabı, dengesi ve kayıt şeması değişmez. Yatırım, ticaret, kaynak ve toprak kuralları sonraki sürümlerdedir; onlar için işlevsiz düğme koyma.

### 1. Çizim
- Haritayı WebGL 2 ile çiz: ülkeler, kabartma, kıyı ışığı, sınırlar, çizgiler ekran kartında; yazılar ve işaretler üstte canvas'ta. Denemedeki tek izdüşüm formülünü kullan (T=0 düz, T=1 küre).
- **Düz / Küre** düğmesi; geçiş kıvrılarak olur. Seçim oyuncunun tarayıcısında hatırlanır (try/catch), kayda yazılmaz.
- Düz haritada yatay sürükleme kesintisizdir. Tekerlek imlece doğru yakınlaştırır.
- Hareket yoksa çizim yapma. "Hareketi azalt" ayarında geçiş ve akış durur.
- WebGL 2 yoksa ya da bağlam kaybolursa bugünkü SVG haritaya dön; SVG kodunu silme, ikisi aynı arayüzü paylaşsın. Bağlam geri gelirse çökmesin.

### 1b. Ülke adları
Denemedeki "Gömülü ad" görünümünü uygula (kaynak: `place`, `names4`, `drawEmb`, `give`); "Üstte ad" seçeneği ve denemedeki düğmeler oyuna girmez.
- Ad ülkenin içine yatar, harf harf yüzeye oturur, kürede yüzeyle kıvrılır. SSCB ve ABD kalın beyaz, ötekiler ülkenin rengine göre açık ya da koyu ve daha soluk; ekonomi haritasında biraz daha soluk.
- Yer elle yazılmaz. Önce ülkenin ortası, sonra büyüklük, sonra yataylık gözetilir. Ad bugünkü sahiplikten hesaplanır: toprak el değiştirince, ülke bölününce, birleşince, bağımsız olunca ya da adı değişince yalnızca ilgili ülkeler yeniden hesaplanır. Oyunun o andaki kısa adı kullanılır.
- Küçük ülkenin adı uzaktan görünmez, yakınlaşınca belirir. Başkent adı ülke adının üstüne binmez, çevresinde boş yer arar.
- Uzaktaki parça (Alaska, Grönland, sömürge) ana ülkenin adını çekmez; sömürgeler bugünkü gibi kendi adıyla yazılır.

### 2. Bugünkü işlevlerin hiçbiri kaybolmaz
Bütün harita sekmeleri (Siyasi, Nüfuz alanları, Diplomatik ilişkiler, Ekonomik bağlar, Askerî durum, Krizler, SSCB iç yönetimi, Riskler ve diğerleri), lejantlar, ipuçları, ülke ve cumhuriyet seçimi, `Map.focus`, savaş, kriz, üs ve blok işaretleri, sömürge taraması, işgal, kontrol yüzdesine göre cephe hattı ve yönü, küçük ülkeleri tıklama, başkentler, deniz adları. İşe başlamadan `map.js`, `mapcolor.js`, `worldui.js` ve haritayı çağıran yerlerden bir işlev listesi çıkar ve sonunda her birini işaretle.

### 3. Bölgeler
- `veri/geo.json` ve `veri/bolgeler.json` oyuna girer. Oyunun 187 toprak kodu aynen kalır; bölge, toprağın altındaki parçadır ve **hiçbir simülasyon kodu onu okumaz**.
- Bölge sınırı uzaktan görünmez, yakınlaşınca ince ve silik belirir. Numara gösterilmez.
- **Talepler normalde hiçbir haritada gösterilmez.** Yalnızca bölgenin bugünkü sahibi ile `tur: "talep"` olan `kim` arasında oyunda zaten var olan bir savaş ya da kriz sürerken bölge, Siyasi ve Krizler sekmelerinde kesik çizgili çerçeveyle işaretlenir; bitince kaybolur. Bu, mevcut durumu yalnızca okur. Tarama kullanma: tarama oyunda sömürge ve işgal anlamına gelir.
- Bölgeye tıklayınca bugünkü gibi ülke açılır; yan panelde bölgenin adı, kaynağı ve kim istediği kısa bir satırla görünür (örnek: "Irak bu bölgeyi istiyor.").
- `nokta: true` olan bölgeler uzaktan küçük, tıklanabilir işarettir.
- `sahip1953` yalnızca veridir; renk ve hesap bugünkü sahibi kullanır.

### 4. Ekonomi haritası
- "Ekonomik bağlar" sekmesine üretim merkezleri eklenir (`uretim.json`), yılı gelmeyen görünmez. Uzaktan yalnızca büyükler, yakından hepsi.
- Yürürlükteki gerçek ticaret, takas ve kredi anlaşmaları akan çizgi olarak görünür. Hepsi aynı kalınlıktadır; ülke seçilince onunkiler öne çıkar.
- "Kaynaklar" ve "Ticaret" gizle/göster düğmeleri.
- Açılmadıkça hiçbiri hesaplanmaz ve çizilmez.

### 5. Doğrulama
- `bolgeler.json` ve `uretim.json` içindeki kaynak, tarih, sahiplik ve yer bilgilerini güvenilir kaynaklardan tek tek doğrula. Yanlışı düzelt, bulamadığını işaretle. Sonucu `docs/BOLGE_DOGRULAMA_0.11.md` dosyasına kaynağıyla yaz. Doğrulanmamış bilgi oyuncuya gösterilmez.
- Bölge ekleme ya da çıkarma. Gerekli görürsen kullanıcıya sor.

### 6. Küçük düzeltmeler
1537x864 ekranda harita sekmelerinin sonuncusu ve "Güncel gelişmeler"deki dördüncü haber kenardan kesiliyor; düzelt.

## Değişmez kurallar
Tek çevrimdışı HTML; deterministik RNG; emoji yok; arayüzde altın renk yok (tahıl simgesi dahil); Türkçe; ES5 IIFE modül düzeni; test edilmeyen şey geçti diye yazılmaz. Dosya boyutu en çok yaklaşık 3 MB artar; daha fazlası gerekirse önce sor.

## Testler
- Simülasyon V0.10.5 ile birebir aynı: 3 tohum, 120 ay, içerik ve RNG. Birim, tarih bandı, senaryo, arayüz ve görünüm testleri geçer. `v0.11` dalını iş akışı listesine ekle.
- V0.9.7.1, V0.10.1, V0.10.4 ve V0.10.5 kayıtları açılır ve 12 ay ilerler.
- Yeni testler: 187 toprak ve 94 bölge geometride var; her üretim merkezi doğru toprağın içinde (denizdekiler belirtilmiş); her toprağın içinden bir noktaya tıklamak düz ve kürede doğru ülkeyi seçer (180 derece çizgisi ve Çukotka dahil); WebGL kapalıyken SVG harita açılır ve sekmeler çalışır.
- Her ülke adının harf köşeleri kendi sınırının içinde mi, ölç; taşanları raporla (denemede 112 adın 111'i içerideydi, Portekiz'de tek köşe değiyordu). Bir toprağın sahibi değişince iki ülkenin de adı, rengi ve sınırı yenilenir; eski hâline dönünce ilk yerleşim aynen gelir.
- Görüntü al ve gözle bak: her sekme, düz ve küre, 1366x768, 1537x864, 1920x1080.
- Hız: oyunun içinde ölç. Ay ilerletme süresi (V0.10.5'te arayüzle 23,7 ms) belirgin artmasın. GitHub'da ekran kartı yok; kare hızını kullanıcı ölçecek. Ayarlara küçük bir "Harita hız testi" koy; sonucu kopyalanabilir tek satır olsun. Hedef, kullanıcının bilgisayarında tam ekranda en az 50 kare/sn.

## Teslim
Büyük işi parçalara böl, her parçada commit at. `docs/V0.11_CHANGELOG.md`, `STATUS.md` ve `DEVAM.md` güncellenir; tasarım ve liste dosyaları `docs/` altına taşınır. Bitince kısa rapor ver: ne değişti, test sonuçları, bilinen eksikler, görüntüler. **Birleştirme, etiket ve yayın için kullanıcının onayını bekle.**
