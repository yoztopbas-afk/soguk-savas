# Geliştirme Raporu — V0.2

V0.1 kodu üzerine, `Claude_Soguk_Savas_V0.2_Prompt.txt` (21 bölüm) ve 37 tasarım kararına göre yapıldı. V0.1'in çalışan özellikleri korundu; 27 eski testin tamamı hâlâ geçiyor. V0.1 raporu: `docs/GELISTIRME_RAPORU_V01.md`.

Durum etiketleri: **TAMAMLANDI** (yapıldı ve test edildi) · **KISMEN TAMAMLANDI** (çalışıyor, kapsam sınırlı) · **EKSİK** (yapılmadı) · **TEST EDİLMEDİ** (yapıldı, doğrulanmadı).

| # | Bölüm | Durum | Not |
|---|---|---|---|
| 1 | Oyun benzeri arayüz düzeni | TAMAMLANDI | Üst çubuk, daraltılabilir sol menü, merkezde harita, kapatılabilir sağ panel, küçültülebilir alt şerit, haritayı kapatmayan çekmece. 1366×768 ve 1920×1080'de tarayıcıda test edildi. |
| 2 | Görsel kimlik (bordo/antrasit/krem, emoji yok) | TAMAMLANDI | SVG çizgi ikonları; parlama, altın ve emoji yok. Portreler baş harfli siluet (gerçek fotoğraf yok). |
| 3 | Victoria tarzı siyasi atlas | KISMEN TAMAMLANDI | Boyut ve yakınlaştırmaya göre etiketler, başkentler, okyanus adları, paralel ağı, küçük ülke tıklama alanı, seçim vurgusu, ipucu. Sınırlar 110m ölçekli ve 1953'e şematik uyarlama; iç içe küçük ülke etiketleri yakınlaştırmadan önce gizlenebiliyor. |
| 4 | Harita modları ve renkler | TAMAMLANDI | 7 mod farklı veri gösteriyor (testte 7 farklı renk kümesi). Nüfuz renkleri istenen kodlarla. |
| 5 | Siyasi yetki puanının kaldırılması | TAMAMLANDI | `pc` tamamen kaldırıldı; gerçek kısıtlar + devlet aygıtı kapasitesi. Aynı ayda 9 farklı işlem testte başarılı. |
| 6 | Ekonomi karar katmanı | TAMAMLANDI | Durum, sorun, neden, maliyet/süre/sonuç/risk içeren seçenekler, bakan görüşleri. Seçenekler gerçek politikayı değiştiriyor (test edildi). Uzun vadeli tahmin görünümü yok. |
| 7 | Ay içi zaman ve aylık değerlendirme | TAMAMLANDI | 14 Mart duraklaması → aynı günden devam → tek kapanış, tek borç taksiti (test). 24 ayda 24 kapanış. |
| 8 | Ülke dosyası ve diplomasi | TAMAMLANDI | İlişki, ihtiyaç, beklenti, tehdit ve nedeni, geçmiş, anlaşmalar, müzakere konuları; maddeler doğrudan taslağa eklenebiliyor. |
| 9 | Ülkeye özgü davranış | KISMEN TAMAMLANDI | 32 ülkeye özel çıkar profili ve özel talepler (Türkiye Kars-Ardahan, Almanya Berlin, Avusturya tarafsızlık...). Diğerleri genel formülde. |
| 10 | Bağımsız dünya, Çin kutbu, ABD | KISMEN TAMAMLANDI | Üçüncü ülkeler arası gerginlik, seçimler, Çin nüfuz alanı, ABD'nin ek davranışları. Çin'in ayrıntılı stratejisi yüzeysel. |
| 11 | Doğal ekonomik sınırlar | TAMAMLANDI | Her ay yatırım senaryosu son 5 yılda ~%5,3 büyümede kalıyor; kıtlık ve memnuniyet bedeli var. |
| 12 | Bakanlar ve kurumların görüşleri | KISMEN TAMAMLANDI | Ekonomi seçenekleri ve kabine gündemi için var; diplomasi ve savaş için yok. |
| 13 | Cumhuriyetler, gönüllü katılım ve ilhak | TAMAMLANDI | Farklı sonuçlar testte doğrulandı. Kırım ayrı bölge (`KRM`), 1954 devri seçimli olay. |
| 14 | Savaş harita geri bildirimi | KISMEN TAMAMLANDI | Kontrol kaplaması, cephe çizgisi, ilerleme okları simülasyondaki `ctrl` değerine bağlı. Cephe, bölge kutusunda düz bir kesim (alt bölge geometrisi yok). |
| 15 | Koşullu olay zincirleri | TAMAMLANDI | 15 yeni olay (toplam 66). Prag olayının koşulları ilişkilere bağlı (test). |
| 16 | Kültür/propaganda ve diplomasi | TAMAMLANDI | ABD'nin dışlama krizi: üçüncü ülkelerin bağımsız tepkileri ve 6 karşılık seçeneği. Tekrarlanan açıklamaların etkisi azalıyor. |
| 17 | Devlet hafızası | TAMAMLANDI | Ülke dosyasında gösteriliyor; olaylar ve reddedilen teklifler hafızaya yazılıyor. |
| 18 | 1953 veri düzeltmeleri | TAMAMLANDI | Kırım RSFSR'de, Gottwald, Figl, Berlin işareti, 1953 başkentleri. Diğer maddeler V0.1'de zaten doğruydu. |
| 19 | Sonlar | KISMEN TAMAMLANDI | V0.1 sonları korundu. Alternatif tarih kitabı biçimi yok. |
| 20 | Performans | TAMAMLANDI | Ay başına ~25 ms (Node); tek HTML ~740 KB; bağımlılık yok; deterministik RNG. Kullanıcının 8 GB bilgisayarında ölçülmedi. |
| 21 | Kayıt uyumluluğu | TAMAMLANDI | Şema v2; v1 kayıtları dönüştürülüyor (test). |
| 22 | Testler | TAMAMLANDI | 41 birim/sistem testi, 6 senaryo, fuzz, 24 tarayıcı kontrolü. |
| 23 | Codex devir belgeleri | TAMAMLANDI | `AGENTS.md`, `docs/STATUS.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`. |

## TEST EDİLMEDİ

- Arayüz üzerinden 1993 sonrasına uzanan çok uzun oyunlar (simülasyon 1993'e kadar Node'da test edildi).
- Telefon ve tabletlerde dokunmatik kullanım (yalnızca 412×860 ekran görüntüsüyle kontrol edildi).
- Firefox ve Safari (testler Chromium'da yapıldı).
- Kullanıcının kendi bilgisayarında performans.

## Gerçek test sonuçları

- `node tests/run-tests.cjs` → **41 geçti, 0 kaldı** (`tests/test-results.txt`)
- `node tests/scenarios.cjs` → 6 senaryo çalıştı (`tests/scenario-results.txt`):
  1. Reform: büyüme %5,5, yaşam standardı 1,31, memnuniyet 55.
  2. Bilim: 11 proje; ICBM 1956, uydu 1957, insanlı uçuş 1960 (hepsi ilk).
  3. Askerî (savunma %18): memnuniyet 8'e düştü.
  4. Diplomasi: 26 aktif anlaşma, gerginlik 29.
  5. Pasif ve para basma: kıtlık 100, memnuniyet 1, ama çöküş yok.
  6. Her ay yatırım: son 5 yılda ortalama %5,3 büyüme, memnuniyet 17.
- `node tests/fuzz.cjs 3 420` → 3 tohum Mart 1988'e kadar; hata, NaN ve Infinity yok.
- `python3 tests/ui-smoke.py dist/soguk-savas.html` → **24 geçti, 0 kaldı** (`tests/ui-results.txt`, ekran görüntüleri `tests/ui-*.png`).

## Bilinen sorunlar

Ayrıntı: `docs/STATUS.md` → "Bilinen hatalar". En önemlisi: pasif oyunda ve yüksek savunma harcamasında memnuniyet çok hızlı düşüyor (V0.1'den kalan denge sorunu; ROADMAP C02).
