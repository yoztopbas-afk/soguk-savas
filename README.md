# Soğuk Savaş — Kremlin 1953 (V0.9.4)

Tarayıcıda çevrimdışı çalışan bir Soğuk Savaş grand strategy oyunu. 5 Mart 1953'te, Stalin'in ölümüyle başlar; Sovyetler Birliği'ni yönetirsiniz. Zorunlu bir bitiş tarihi yoktur.

Arka planda karmaşık bir simülasyon çalışır, ön planda devlet liderinin vereceği anlaşılır kararlar durur. Oyuncu muhasebeci, general ya da fabrika müdürü değildir.

V0.9.4: ortak üyelik ve hak denetimi, teslimata bağlı taahhütler, ihlal yanıtları, tarihsel siyasi profiller, gizli anlaşmalar ve kısmi konferans uzlaşmaları. **Diplomasi → Lider görüşmeleri / Anlaşma masası**. [Sürüm, test ve açık kapsam raporu](docs/V0.9.4_CHANGELOG.md). Oynanabilir dosya: `soguk-savas-v0.9.4.html` (derleme: `dist/soguk-savas.html`).

## Nasıl başlatılır

- **En kolayı:** `dist/soguk-savas.html` dosyasına çift tıklayın. Tek dosyadır; internet, kurulum ve sunucu gerekmez.
- **Modüler sürüm:** `src/index.html` dosyasını tarayıcıda açın (klasik `<script>` etiketleri; yerel sunucu gerekmez).
- Öncelikli çözünürlükler: 1366×768 ve 1920×1080. Dar ekranlarda (telefon) düzen yeniden yerleşir.

## Ekran düzeni

```
┌──────────────────────── üst çubuk: bütçe · döviz · memnuniyet · parti · kontrol · devlet aygıtı · gerilim · tarih · Ayı ilerlet ─┐
│ sol   │                                                            │ sağ panel:            │
│ menü  │                    DÜNYA HARİTASI                          │ ülke dosyası          │
│(dar-  │   harita modları (üst) · yakınlaştırma (sağ üst)           │ (haritadan tıklayınca)│
│ tıla- │   lejant (sol alt) · aylık değerlendirme kartı (sağ alt)    │ kapatılabilir         │
│ bilir)│                                                            │                       │
│       ├────────── alt şerit (küçültülebilir): güncel gelişmeler · Bakanlar Kurulu · gündem ───────────────┤
```

- Ayrıntılı ekranlar (ekonomi, iç siyaset, diplomasi...) sağdan açılan bir çekmecede gösterilir. Harita solda görünür kalır. Esc ya da ✕ ile haritaya dönülür.
- **Harita modları:** Siyasi (her devletin kendi atlas rengi), Nüfuz alanları (blok renkleri, nüfuz derecesine göre açılan kırmızı tonlar), Diplomatik ilişkiler, Ekonomik bağlar, Askerî durum (cephe hatları, üsler), Krizler, SSCB iç yönetimi.
- Haritada bir ülkeye tıklayın. Sağ panel açılır: Moskova ile ilişkiler, ülkenin ne istediği, tehdit algısı, geçmiş anlaşmazlıklar, ticaret ve anlaşmalar, **müzakereye açık konular**, eylemler ve istihbarat.

## Oynanış

1. Başlangıçta iktidar mücadelesinde desteklediğiniz lideri seçin.
2. **KRİTİK DOSYA** pencereleri karar beklerken zaman durur.
3. **Ayı ilerlet** (ya da Boşluk tuşu) ayın kalanını işler. Ay içinde tarihli bir kritik gelişme olursa (ör. 14 Mart 1953) zaman o günde durur. Karar verdikten sonra aynı günden devam edilir ve aylık kapanış yalnızca bir kez yapılır.
4. Ay sonunda engellemeyen bir **aylık değerlendirme** kartı görünür (Ayarlar'dan kapatılabilir).
5. **Karar vermeden önce görün (V0.3):** bütçe ve yatırım kaydırıcıları önce bir *taslak* oluşturur; üstteki önizleme yıllık büyümeye, 3 yıllık ortalama büyümeye, halk memnuniyetine, bütçeye, kıtlığa ve hiziplerin tepkisine etkiyi hemen gösterir. Değişiklik **Uygula**'ya basınca geçerli olur. Ekonomi seçenekleri, devlet programları ve yasalarda da ("Etkisini gör") aynı tahmin vardır.
6. **Halk ve memnuniyet** ekranı memnuniyeti hangi kalemin ne kadar artırıp düşürdüğünü ve artırma yollarını (tahmini etkileriyle) gösterir. Üst çubuktaki Memnuniyet'e tıklayarak da açılır.
7. **Savaş:** haritadan ülke → Eylemler → **Savaş odası**. Genelkurmay planı ve tahmini (güç dengesi, süre, kayıp, maliyet, kimlerin karşı tarafa katılacağı), Prezidyum üyelerinin tek tek tutumu ve nedenleri, zemin hazırlama (seferberlik, üyelerle görüşme, gerekçe kampanyası) ve oylama. Çoğunluk yokken oylatırsanız öneri reddedilir ve liderlik gücü düşer.
8. Yapılamayan her düğmenin altında nedeni yazar. Sol menü daraltılmışken fareyle üstüne gelince adlar görünür.
9. Aynı ay içinde istediğiniz kadar karar alabilirsiniz; harcanan bir "yetki puanı" yoktur. Sınırlar gerçektir: bütçe ve döviz, Merkez Komitesi desteği ve hiziplerin tepkisi, karşı tarafın kabulü ve **devlet aygıtının uygulama kapasitesi**. Kapasite aşılırsa işler engellenmez, gerekçesi açıklanarak yavaşlar.

## Kayıt

Kayıt ve ayarlar ekranında üç tarayıcı yuvası, `.json` dışa ve içe aktarma vardır. V0.1 kayıtları otomatik olarak V0.2 şemasına dönüştürülür.

## Geliştirici komutları (Node.js 18+, Python 3 + Playwright isteğe bağlı)

```
node tools/build.cjs              # dist/soguk-savas.html üretir
node tests/run-tests.cjs          # 48 kontrollü simülasyon testi (tek iş parçacığı, ~25 sn)
node tests/scenarios.cjs          # 6 kısa oynanış senaryosu (~10 sn) → tests/scenario-results.txt
node tests/fuzz.cjs 3 420         # rastgele kararlarla dayanıklılık testi (~25 sn)
python3 tests/ui-smoke.py dist/soguk-savas.html   # gerçek tarayıcıda arayüz duman testi, 34 kontrol (Playwright/Chromium)
npm install && node tools/build-map.cjs            # harita verisini yeniden üretmek için (yalnızca gerektiğinde)
```

Codex ve sonraki geliştiriciler için: `AGENTS.md`, `docs/STATUS.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`. Bu sürümün raporu: `GELISTIRME_RAPORU.md`.

## Harita verisi ve lisans

- Kaynak: Natural Earth 1:110m ülke sınırları (kamu malı) → `world-atlas@2` (ISC lisansı) → `tools/build-map.cjs` ile 1953'e uyarlanır (`src/data/mapdata.js`).
- Projeksiyon: Natural Earth 1 (d3-geo).
- **Yaklaşık (şematik) sınırlar:** Doğu–Batı Almanya iç sınırı ve Berlin (nokta işaret), RSFSR'nin 9 iç bölgesi (enlem/boylam kutularıyla), Kırım (1953'te RSFSR'ye bağlı; kutuyla kesildi), Kuzey/Güney Vietnam (17. paralel kutusu), 1953 sömürge sınırları (modern ülke sınırları kullanıldı, ör. Fransız Batı Afrikası iç sınırları), Kıbrıs, Somali ve Sudan bölümleri. Bunlar kesin tarihsel sınır değildir.
- Başkent koordinatları elle girilmiştir (1953 başkentleri: ör. Karaçi, Rio de Janeiro, Bonn).

Sayısal değerlerin çoğu (GSYH, askerî güç, katsayılar) tarihsel büyüklüklere yaklaşık **kalibrasyon değerleridir**; kesin istatistik değildir.
