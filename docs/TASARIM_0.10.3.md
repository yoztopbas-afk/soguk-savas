# Tasarım — V0.10.3: Moskova'nın çizgisi

Tek soru: **Moskova'nın çizgisi ne, kim uyuyor, lider gidince ne oluyor?**

Dört parça tek zincir olur: yasalar ve kararlar → çizgi → müttefiklerin uyumu → blok krizi; çizgi → kadro → halefin tutumu → yeni çizgi.
Yeni ekran yok. Yeni modüller: `sim/line.js` (çizgi, uyum, kadro), `sim/blocline.js` (uyumsuzluk krizleri), `sim/heritage.js` (miras). Kayıt şeması değişmez; `s.line` ilk ayda oluşur.

## 1. Çizgi ve uyum (`CW.Line`)

- Dört çizgi: Stalinist, kolektif yönetim, teknokrat, reformist. Her biri için yasalardan, liderin görüşünden ve verilmiş kararlardan (20. Kongre, tutuklama, bilim bütçesi…) **adlandırılmış kalemlerle** bir puan hesaplanır. Durum bu puana yavaşça yaklaşır; öndeki çizgi, ancak belirgin farkla geçilirse değişir. Oyuncu çizgi seçmez.
- Müttefikin çizgisi: uydularda `s.sats[].lt` (sert / reformcu / ulusal). Uydu olmayan sosyalist dostlarda (Çin, Küba, Vietnam…) aynı üç ad, ülkenin gerçek durumundan **okunur**; saklanmaz.
- Uyum −2…+2: Moskova'ya güvene ve uyduda halk havasına adlandırılmış kalem olarak girer; uyumsuzluk ayrıca blok krizi baskısını besler. Sosyalist olmayan dostlardan uyum beklenmez, kalem hiç görünmez.
- Üç araç: **parti kongresi** (çizgiyi pekiştirir, kadroyu bağlar), **kadro eğitimi ve propaganda** (o ülkede uyumsuzluğu yumuşatır), **yakın kanadı destekle** (uyduda çizgiyi değiştirmeyi dener). Her birinin bütçe bedeli, düğmede yazan ters tepme ihtimali ve tekrarlandıkça azalan etkisi var. Bekleme süresi yok.
- Her çizgi bir artı ve bir eksi getirir; büyüklükleri yakındır:

| Çizgi | Artısı | Eksisi |
|---|---|---|
| Stalinist | devlet kontrolü, sert müttefiklerin bağlılığı | dış itibar, aydın hoşnutsuzluğu |
| Kolektif | parti aygıtının desteği | liderlik gücü |
| Teknokrat | verimlilik, teknokrat desteği | sertlik yanlıları, halkın refah beklentisi |
| Reformist | dış itibar, reformcu desteği | devlet kontrolü, ulusal hareketler |

## 2. Uyumsuzluktan doğan blok krizleri

Aynı akış ve aynı dosyalar (`bl_demand` → `bl_react` → `bl_end`), aynı kısıtlar (tek büyük kriz, sakin süre, `s.blocs.deal`).

| Tür | Kimde | Neden doğar |
|---|---|---|
| Revizyonizm suçlaması | Çin, Arnavutluk | kendileri sert, Moskova reformist ya da teknokrat, ya da 20. Kongre'de Stalin reddedilmiş |
| Müttefikte reform hareketi | uydular | Moskova değişti, oradaki yönetim değişmedi (ya da tersi) |
| İki müttefikin anlaşmazlığı | komşu iki uydu | çizgileri ayrı, güven düşük; Moskova arabulucu |

- Var olan olaylara bağlanır: Çin'de kopuş ya da eşitlik krizi varken suçlama açılmaz, sonucu `relBase` üzerinden aynı kopuş hesabına girer. Polonya, Macaristan ve Prag olayları beklerken ya da yeni yaşanmışken o ülkede reform hareketi açılmaz; kabul edilen hareket olayın koşulunu da yumuşatır.
- Art arda aynı ülke ya da aynı konu gelmez. Daha önce kriz yaşamış ülke ve tür daha yavaş birikir; bugünkü Romanya ağırlığı böyle dağılır. Yıllık pencere sayısı artmaz (ölçüm: V0.10.3_CHANGELOG.md).

## 3. Kadro politikası

- Prezidyum ekranında tek ayar: Çizgime sadık / Yetenekli / **Dengeli** (varsayılan). Dengeli, V0.10.2 seçimini aynen yapar; ayara hiç dokunmayan için hiçbir şey değişmez.
- Ayar yalnız Sekreterliğin kendi doldurduğu yerlerde (`Po.bestFor`, `Po.renewPresidium`) geçerlidir; elle atamaya dokunmaz.
- Sadık: çizgiye yakınlık öne geçer, yetenek düşer, dışarıda kalan hizipler kırılır. Yetenekli: çizgi hesaba katılmaz, halef belirsizleşir.
- Tek gösterge: "Çizginin devamı: %65. En güçlü halef: Şelepin" ve kısa nedeni. Bu sayı 4. aşamadaki gerçek ihtimalle **aynı işlevden** gelir.
- `heir_race` artık çizgiye karşı güçlü bir aday öne çıkınca da gelir: destekle, dengele, önünü kes.

## 4. Liderin mirası

- Lider değişince yeni liderin tutumu bir kez belirlenir: sürdürür, düzeltir ya da açıkça reddeder. Etkenler: kendi görüşünün çizgiye uzaklığı, Prezidyum'un kaçının çizgiye yakın olduğu, ülkenin durumu, hırsı. İhtimal hiçbir zaman sıfır ya da yüz değildir. Kura tohuma bağlıdır, oyunun rastgele sayı sırasını bozmaz.
- Yasa kendiliğinden değişmez. Tutum, çizgi puanına bir baskı kalemi ve karar dosyasında somut bir yasa önerisi olarak gelir.
- 20. Kongre aynı sistemin ilk örneğidir: Stalin'in mirası reddedilmediyse ve yeni liderin tutumu reddetmeye ya da düzeltmeye yatkınsa `destalin` gelir; öteki miraslar için tek bir "önceki liderin mirası" dosyası vardır.
- Müttefikler reddedişe kendi çizgilerine göre tepki verir.

## 5. Reform zaferi

Koşul (12 aylık enflasyon %10 altı) değiştirilmeden önce ölçülür: enflasyon neden yüksek, hangi araç ne kadar düşürüyor, oyuncu bunu görüyor mu? Araç yetmiyorsa araç düzeltilir.

## Ölçüm

10 tohumlu tarih bantları; 7 + teknokrat oynayış × 3 tohum; kadro ayarı × 20 tohum; 1980 kaydı V0.10.2 ile yan yana; V0.9 ve V0.10 kayıtları.
