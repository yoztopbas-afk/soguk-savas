SOĞUK SAVAŞ — PORTRE PAKETİ v2.0

Toplam 194 ayrı PNG, eski 114 portre değiştirilmeden korundu; 80 yeni portre eklendi.
SSCB 64, ABD 31, dünya 75, kurgusal 24.
V0.8.1 için listelenen 13 Sovyet ve 5 ABD eksiğinin tamamına özel temsili portre eklendi (44/44 ve 13/13).
256×320 PNG. Tüm portreler AI ile üretilmiş temsili illüstrasyonlardır, gerçek arşiv fotoğrafı değildir. Yeni portrelerin bir kısmı küçük levha hücrelerinden kesilip büyütüldü; kaynak çözünürlükleri index.json'da kayıtlı. Birebir tarihsel yüz benzerliği doğrulanmadı.
Bu sürüm önceki öneri listesinin tümünü veya 314 portre hedefini kapsamaz. Kurgusal havuz genişlediğinden mevcut kayıtlardaki bazı kurgusal karakterlerin portresi değişebilir; kimlik bazında kalıcı eşleşme için eski havuz eşleşmelerini koruyacak bir entegrasyon tercih edilebilir.

CODEX ENTEGRASYONU
1. portraits/ klasörünü kaynak asset olarak sakla; index.json dosyası eşleştirme tablosudur.
2. Tek HTML çevrimdışı dağıtım için portrait-assets.js dosyasını src/ui/portrait-assets.js olarak kopyala. src/index.html içindeki SCRIPTS bloğunda ui/portrait.js sonrasına <script src="ui/portrait-assets.js"></script> ekle. Dosyada küçültülmüş gömülü JPEG verileri var, harici internet gerektirmez.
3. Mevcut CW.Portrait.char ve CW.Portrait.leader çağrıları aynı kalır. ABD başkanının görünmesi için panels2.js içindeki ABD yönetimi başlığında CW.Portrait.us(s,46,56) kullan; dossier.js içinde ABD için demokrasi kontrolünden bağımsız olarak portre göster. Mevcut portre stillerinde SVG seçicilerinin yanında img.pt desteğini ekle.
4. Kurgusal karakterler için deterministic ID tabanlı havuz kullanılır; mevcut tarihsel karakter eksikse eski SVG fallback uygulanır.
5. node tools/build.cjs ile derle. Tek HTML'i internet kapalıyken aç; bakanlar, Prezidyum, yabancı ülke dosyası, ABD lider değişimi ve kayıt/yükleme testi yap.
6. Oyun motorunu veya kayıt şemasını değiştirme.

Bu paket oyun dosyasını değiştirmez. JS eklentisinin tam tarayıcı entegrasyonu bu teslimatta test edilmedi. Kaynak görsellerin benzerliği tek tek tarihsel arşivlerle doğrulanmadı.
