# V0.11 hazırlık paketi

Oyun kodu değildir. V0.11'i yapacak Claude Code için hazır malzeme.

- `PROMPT.md`: yapılacak iş. Buradan başlayın.
- `TASARIM_0.11.md`, `BOLGE_LISTESI_0.11.md`: onaylı tasarım ve listeler.
- `deneme/harita-denemesi.html`: çalışan deneme sayfası (tek dosya, çevrimdışı). `deneme/kaynak.html`: verisiz, okunur kaynağı.
- `veri/geo.json`: `{q, m, p, l}`.
  - `m`: 282 parça `[oyundaki toprak kodu, bölge kodu ya da "", etiket boylamı, enlemi, alan (derece kare)]`. Toprak kodu `x` olanlar oyunda olmayan küçük yerlerdir.
  - `p`: base64 Int16. Parça başına: çokgen sayısı; her çokgende halka sayısı; her halkada nokta sayısı ve boylam*q, enlem*q.
  - `l`: base64 Int16. Çizgi başına: parça A, parça B (kıyıysa -1), nokta sayısı, noktalar. Sınır türü (ülke, bölge, kıyı) A ve B'nin sahibine göre çalışırken belirlenir.
  - Boylam 180'i geçebilir (Çukotka, Fiji); çizim ve tıklama bunu hesaba katar.
- `veri/bolgeler.json`: 94 bölge. `tur`: talep, ilgi, eski, ayrilik, ayrilik_nadir, yok.
- `veri/uretim.json`: 65 üretim merkezi.
- `uretim/`: verileri üreten betikler. Yollar geliştirildikleri makineye göredir, taşırken düzeltin. Sıra: `reg.cjs`, `geo2.cjs .004`, `prod.cjs`, `list.cjs`, `mk.cjs`.

Kaynaklar: Natural Earth (kamu malı) `ne_10m_admin_1_states_provinces` (github.com/nvkelso/natural-earth-vector) ve gölgeli kabartma (basemap-data paketindeki `shadedrelief.jpg`, 10800x5400).

Kontrol edildi: oyunun 187 toprak kodunun ve 94 bölgenin hepsi geometride var. Kontrol edilmedi: kaynak, tarih ve sahiplik bilgilerinin tarihî doğruluğu.
