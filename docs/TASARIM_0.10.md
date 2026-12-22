# V0.10 Tasarım Belgesi — Canlı dünya ve yaşanan hikâye

**Durum:** onaylandı (22 Aralık 2026); sekiz aşama ve rutin dosyaların devri uygulandı (sonuçlar: V0.10_CHANGELOG.md) · **Tarih:** 20 Aralık 2026 · **Temel:** V0.9.7.1

## 0. Neden bu sürüm

Oyunun genişliği var, derinliği yok. Kullanıcının ve GPT'nin ortak teşhisi, kayıt ve günlüklerle doğrulandı:

- **Eylemler ucuz:** 1961 kaydında 1953'ün beşinci gününde 40'tan fazla diplomatik işlem yapılmış. Hiçbir eylem "bunu yaparsam şunu yapamam" dedirtmiyor.
- **Karar dosyalarında ikilem az:** aynı günlükte "Washington ortaklarımıza teklif sundu → Mevcut politikayı koru" 12 kez, "Bölgesel yatırım programı başlat" defalarca seçilmiş.
- **Sonuçlar geri dönmüyor:** 1955 Polonya krizi yardımla yatıştırıldı; yardım yıllarca bütçede kaldı ama hiçbir zaman olay olarak geri gelmedi. Devlet hafızası 40+ türde kayıt tutuyor, olay üretmiyor.
- **Başarı oyunu kolaylaştırıyor:** plan hedefleri %140 aşılıyor, rezerv birikiyor, ekonomik zafer her tohumda geliyor; büyümenin yeni dertleri yok.
- **Karakterler tabloda:** Prezidyum hırsları (`ambition.js`), bakan görüşleri ve rekabeti (`ministers.js`) var ama oyuncu bir ittifakı ya da kırgınlığı yaşamıyor.

**Hedef:** yeni gösterge ve sistem eklemeden, var olan sistemleri birbirine bağlayıp oyuncunun kararlarından yeni problemler ve fırsatlar doğurmak. Bir kararın beş yıl sonra beklenmedik biçimde dönmesi, bir müttefikin şaşırtması, ekonomik başarıya rağmen siyasi krize sürüklenmek.

## 1. Değişmeyecek ilkeler (AGENTS.md'den)

- **Bekleme süresi yok** (ilke 2): sonuçlar takvimden değil koşullardan doğar. "5 yıl sonra şu olur" değil, "Çin'in sanayi düzeyi şu eşiği geçince".
- **Tarihsel olay koşula bağlı** (ilke 7): yeni zincirler `CW.Hooks.def` ile, pencere + koşul + gerekçe.
- **Karar vermeden önce gör** (ilke 10): her yeni seçenekte kazanç, bedel ve kimin tepki vereceği önceden görünür.
- **Ülkeler bağımsız çıkarla karar verir** (ilke 6) — bu sürüm bunu gerçekten uygular.
- **Deterministik RNG, kayıt şeması değişmez** (VERSION 3 / SCHEMA 0.9); yeni alanlar ilk ayda kendiliğinden oluşur, eski kayıt bozulmaz.
- **Tarih bantları korunur:** pasif oyunda 21 bant 0 sapma. Pasif oyunda karar zinciri az tetiklenmeli (oyuncu bir şey yapmadıysa sonucu da yok).

## 2. Aşamalar

Her aşama ayrı commit, ayrı test ve ölçüm; her aşamanın sonunda oynanabilir HTML. İlk dört aşama birbirini besler ve oyun hissini değiştiren çekirdektir.

### Aşama 1 — Sonuç motoru ve karar zincirleri

**Ne var:** `s.memory` (aid, treaty, snub, threat, intervention, visit, violation, split…), `CW.Hooks` (koşullu olay), `CW.Events` (karar dosyası).

**Ne yapılacak:** yeni modül `sim/consequence.js`. Önemli oyuncu kararları bir **taahhüt** kaydı bırakır: `{ tür, ülke, başlangıç, koşul, sonuçlar }`. Taahhüt, koşulu her ay denetlenen bir "tohum"dur; koşul tutunca bir karar dosyası ya da etki doğurur. İlk zincir seti (8–10 adet):

| Karar | Koşul (takvim değil) | Doğan sorun ya da fırsat |
|---|---|---|
| Çin'e teknoloji ve sanayi desteği | Çin'in sanayi/bilim düzeyi Moskova'ya yaklaşır | "Çin eşit ortaklık istiyor": eşit ortaklık / ekonomik taviz / liderliği savun / rekabeti kabullen |
| Uydu krizini yardımla yatıştırmak | Aynı ülke yardıma alışır, reform ertelenir | "Varşova daha fazlasını istiyor" ya da diğer uydular aynı yardımı ister |
| Uydu krizini güçle bastırmak | Bastırılan halkın hafızası, kuşak değişimi | Yıllar sonra daha büyük bir kriz; Batı'da itibar kaybı |
| Büyük kalkınma paketi | Bağımlılık eşiği + yönetim değişikliği | Kamulaştırma, borç erteleme talebi ya da sadık bir müttefik |
| Savunmayı sert kesmek | Ordunun hafızası + bir dış kriz | Generallerin muhalefeti, Prezidyum'da ittifak (Aşama 3) |
| Bir müttefiği yalnız bırakmak (abandon) | Diğer müttefiklerin tehdit algısı | Güven kaybı yayılır, ABD teklifleri karşılık bulur |
| Batı ile hızlı yakınlaşma | Parti içi ideolojik gerilim | Ortodoks hizbin meydan okuması |
| Sol partileri finanse etmek | İfşa ya da parti güçlenir | Batı'da yasaklama dalgası ya da halk cephesi fırsatı |

**Oyuncu ne görür:** ülke dosyasında "Bu ilişkide açık hesaplar" bölümü (Moskova'nın ne vaat ettiği, karşı tarafın neyi hatırladığı); karar ekranında "bu seçenek uzun vadede şunu doğurabilir" satırı.

**Tasarım kuralları:** her taahhüt en fazla bir kez sonuç doğurur ya da söner; aynı türden zincir aynı ülkede üst üste açılmaz; pasif oyunda (oyuncu kararı yok) taahhüt oluşmaz.

**Ölçüm:** aktif botla 1953–2006'da 15–40 zincir sonucu; her biri gerçek bir seçim içermeli (tek doğru cevaplı dosya yok).

### Aşama 2 — Ülkelerin stratejik hedefleri ("güven, itaat değildir")

**Ne var:** `Region.AGENDA` (46 ülkenin yazılı gündemi, rakiplikler), `CW.Polity` (güç odakları), `eco`/`sov` eksenleri, `World.interests`.

**Ne yapılacak:** gündem metinlerini makine tarafından okunur hedeflere çevirmek: her ülkenin 1–3 hedefi (`özerklik`, `bölgesel liderlik`, `sanayileşme`, `güvenlik`, `bağlantısızlık`, `rejimin sürekliliği`, `toprak`), ağırlığıyla. Hedefler yönetim değişikliğinde, savaşta ve ekonomik dönüşümde güncellenir.

- Teklif değerlendirmesine "hedeflerle uyum" kalemi: hedefle çatışan madde güven ne olursa olsun ağır eksi alır. Örnek: Romanya (özerklik) müttefik olsa da Moskova'nın dış politika denetimi maddesini reddeder.
- Ülkeler hedeflerini **kendileri** izler: Hindistan iki bloktan da yardım alır ve tarafsız kalır; Yugoslavya bağlantısızlığı örgütler; güçlenen Çin bölgesel liderlik ister; Fransa Avrupa'da bağımsız hat izler. Bunlar oyuncu bir şey yapmasa da olur.

**Oyuncu ne görür:** ülke dosyasında "Ne istiyor" (hedefler, KGB ölçüsünde), teklif önizlemesinde "hedeflerinizle uyum" kalemi.

### Aşama 3 — Karakterler: ittifaklar ve hafıza

**Ne var:** Prezidyum hırsları (hedef, sadakat, meydan okuma), hizipler, bakan rekabeti ve görüşleri.

**Ne yapılacak:**
- Her önemli karakterin kararlarla ilgili kişisel hafızası: "savunma kesintisi", "Stalin'in mirasını savunma", "Batı'ya açılım" gibi.
- Üyeler arası **ittifaklar**: ortak hedef ya da ortak kırgınlıkla kurulur, ihanetle bozulur. Bir ittifak oylamalarda, meydan okumada ve halefiyette birlikte davranır.
- Atama ve görevden almanın siyasi sonucu: görevden alınan bakanın müttefikleri kırgın, atanan kişinin hizbi güçlenir.
- Halefiyet: başarılı liderin etrafında da veliaht yarışı başlar (lider gücü yüksekken bile; başarı rakip üretir).

**Oyuncu ne görür:** Prezidyum ekranında ittifak çizgileri ve "kim kime neden kırgın"; kararlarda "Jukov ve iki müttefiki buna karşı çıkacak".

### Aşama 4 — Çok aşamalı blok içi krizler

**Ne var:** uydu krizi (`sat_crisis`, ruh hali 36 altı), süper güç kriz sistemi (aşamalı pazarlık).

**Ne yapılacak:** blok içi krizler tek dosya yerine 2–4 aşamalı süreç: talep → Moskova'nın cevabı → karşı tarafın tepkisi → sonuç. **Yayılma etkisi:** bir ülkeye verilen taviz diğer müttefiklerde aynı talebi doğurur; sert bastırma diğerlerinde korku ve gizli kırgınlık. Örnek: Romanya'nın bağımsız dış ticaret talebi (kabul / koşullu özerklik / ret), Polonya'nın reform talebi, Çin'in eşit ortaklık talebi (Aşama 1 ile bağlı).

**Kural:** aynı anda en çok bir büyük blok krizi; krizler koşuldan doğar (ruh hali, hedefler, açık hesaplar).

### Aşama 5 — İlişki boyutları ve kurum raporları (küçük, ucuz)

- **İlişki boyutları:** statü merdiveni korunur ama ülke dosyasında ilişki boyutlarıyla görünür: ticaret ortağı, askerî bağ, bilimsel iş birliği, kültürel bağ, bölgesel rekabet. Mevcut veriden (anlaşmalar, bağımlılık, `s.ties`, tehdit) üretilir. Oyuncunun amacı "müttefik yapmak" değil, çıkarları örtüştürmek.
- **Kurum raporları:** aynı ülke için KGB, Dışişleri ve Dış Ticaret ayrı değerlendirme verir; her biri kendi kaynağına bakar (KGB: istasyon ve sis; Dışişleri: diplomatik temas ve hafıza; Dış Ticaret: ticaret ve borç) ve bakan kalitesine göre farklı yanılır (`Ministers.misjudge`). Rastgele uydurma yok.

### Aşama 6 — Toplumun gelişme aşamaları

V0.9.5 beklenti sisteminin devamı. Toplum, tarihe değil gelişmişliğine (yaşam standardı, kentleşme, eğitim) göre aşama değiştirir: **temel ihtiyaçlar → tüketim toplumu → eğitimli toplum → gelişmiş toplum**. Her aşamada memnuniyeti belirleyen kalemlerin ağırlığı değişir (gıda ve barınma → ev eşyası ve konut kalitesi → kariyer, teknoloji, kişisel özgürlük → siyasi katılım ve hizmet kalitesi).

**Kural:** başarı otomatik cezalandırılmaz; yeni talepler karşılanabilir ve karşılandığında memnuniyet verir. Pasif oyunda tarih bantları korunur.

### Aşama 7 — ABD'nin karşı stratejisi ve ortak çıkar

V0.9.7'deki stratejik hedeflerin devamı. ABD oyuncunun uzun vadeli stratejisini ölçer (son 10 yılın yatırım, statü, ticaret ve askerî dağılımı) ve karşılık verir: ekonomik blok → alternatif kredi ve ticaret; petrol nüfuzu → alternatif enerji yatırımı; teknoloji → CoCom sıkılaşması ve araştırma; Avrupa'ya yakınlaşma → Avrupa'ya taviz; savunma kesintisi → silah sınırlama önerisi ya da baskı. Ortak çıkarda (silah sınırlama, uzay, salgın, tahıl) gerçek iş birliği teklifleri.

### Aşama 8 — Sunum: Prezidyum toplantısı, durum odası, dünya basını

En sona kalır; arkasında tartışılacak gerçek bir şey olmadan sahne boş kalır.

- **Prezidyum toplantısı:** büyük kararlarda üyelerin görüşleri, ittifakların tutumu ve oylama bir sahnede.
- **Durum odası:** aktif kriz ve zincirlerin haritada takibi.
- **Dünya basını:** aynı olayın Moskova, Washington, Pekin, Delhi basınında nasıl verildiği (mevcut haber verisinden).
- **On yıl raporu tam ekran** (V0.9.6'da bildirim olarak kaldı).

## 3. Aynı sürümde yapılacak denge işleri

- **Eylemlerin ucuzluğu:** diplomatik kapasite sınırı **konmayacak** (kullanıcı kararı). Mevcut sınır da diplomasiden kaldırıldı: yardım, kredi, teknoloji ve kuruluş yönetimi devlet aygıtını yüklemez; ziyaret ve hızlı yardımda bekleme süresi yok. Ziyaretin etkisi 6 ay içinde hızla söner, silah satışında 12 aylık teslimat süresi kalır. Diplomasiyi döviz, karşı tarafın çıkarı, rakiplerin tepkisi ve Aşama 1–2'deki sonuçlar sınırlar. İç işlerde (yasa, program, proje, savaş, entegrasyon) kapasite sürer.
- **Rutin dosyalar:** her zaman aynı cevabı alan dosyalar (Washington teklif raporu, bölgesel yatırım talebi) bakanlığa devredilebilsin; sana yalnız gerçek ikilem gelsin.
- **Bakanlık açık/kapalı arasındaki ekonomik fark** (V0.9.7.1 ölçümü: kapalıyken zafer 1988'e kadar erken gelebiliyor) Aşama 6 ile birlikte yeniden ölçülür.

## 4. Ölçüm protokolü

Her aşamada:
- Bütün test setleri (run-tests, history 21 bant, scenarios, fuzz, ui-smoke, Codex ek testleri, açıklama taraması).
- GPT'nin oyuncu botuyla 3 tohum (7, 101, 303), bakanlık açık ve kapalı: zaferler, memnuniyet, rezerv, Guard ihlali.
- Aşamaya özel ölçü: Aşama 1'de zincir sayısı ve seçim dağılımı; Aşama 2'de reddedilen tekliflerin gerekçe dağılımı; Aşama 3'te ittifak sayısı ve meydan okuma sıklığı; Aşama 4'te kriz sayısı ve yayılma.
- **Hedef his:** aynı strateji 50 yıl boyunca aynı sonucu vermemeli; aktif botta en az birkaç beklenmedik sorun (zincir sonucu ya da blok krizi) çıkmalı; pasif oyunda tarih bantları bozulmamalı.

## 5. Kapsam dışı

- Yeni ekonomik gösterge, yeni ülke, yeni harita geometrisi.
- Gerçek zamanlı ya da çok oyunculu yapı.
- Kayıt şeması değişikliği (VERSION 3 / SCHEMA 0.9 kalır).

## 6. Kararlar (22 Aralık 2026)

1. **Zincir seti:** 8 zincirin hepsi kalır. Önce üçü uygulanır: Çin'e teknoloji ve sanayi desteği, uydu krizini yardımla yatıştırmak, uydu krizini güçle bastırmak.
2. **Halefiyet yarışı:** başarılı lider için de başlar; nedeni oyuncuya açıkça gösterilir.
3. **Diplomatik kapasite sınırı:** yok; mevcut sınır da diplomasiden kaldırıldı (Bölüm 3).
