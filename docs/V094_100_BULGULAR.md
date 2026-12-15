#100 kampanya denetimi — bulgular (çalışma sürüyor)

Oyun kaynağı4bf56ae, test aracıa930c71, [CI49561253930](https://github.com/yoztopbas-afk/soguk-savas/actions/runs/49561253930). Bu dosya ilk bulgudur;100sonuç tamamlandı anlamına gelmez. Oyun kodu değiştirilmedi.

## B001 — Savaş gerekçesi hazırlığında güven sınırı aşılıyor (doğrulandı)

- Önem: veri tutarlılığı/Guard ihlali. Gerçek program çökmesi veya doğal oyun sonu değildir; sıkı test, ilk ihlalde kampanyayı durdurur. Normal oyun bekçisi değeri sonradan onarır; kaynak işlemin sınır dışı değer üretmesi yine hatadır.
- Gözlem: seed94001,Fatih,ay331/Ekim1980. `rel.IRN.SU.trust=-107.25192348402055`; izinli aralık-100…100. Guard adımı “Oyuncu kararları ve ay içi olaylar”.
- Kök neden: `src/sim/warplan.js:141`, `s.rel[target].SU.trust -= 8`; değeri sınırlayan ortak işlem yok. Kültürel itibar aynı blokta sınırlandırılırken güven sınırlandırılmıyor.
- En küçük sınır örneği: yeni oyun seed94001; kurgusal fixture olarak İran'ın güvenini-99 yap; `CW.WarPlan.doPrep(s,'IRN','pretext')`. Komut `ok:true`, sonraki güven-107 ve `CW.Guard.check` ihlal döndürür. `node tests/campaign100-probes.cjs` bunu doğruladı.
- Gerçek kampanya yeniden üretimi: artifact'in ay324checkpoint'i ile aynı Fatih politikası7ay oynatıldı; ay331'de aynı yol ve aynı-107.25192348402055 değeri tekrarlandı. Ham çıktı `validation/repro-B001.json`; büyük sentetik checkpoint yalnız CI artifact/yerelvalidation alanında saklanır.
- Öneri: kaynak hazırlık işleminde güven değişimini-100…100sözleşmesine uydur; alt sınır/yakın sınır/tekrar hazırlık ve gerçek checkpoint regresyonları ekle. Bu rapor görevi sırasında düzeltme uygulanmadı.

## T001 — Fatih botunun siyasi hazırlığı sınırlı (test kapsamı)

İlk seed'de28ilhak önerisi Prezidyum'da reddedildi,başarılı ilhak önerisi0,yeni cumhuriyet0. “Fatih” botun hedef/politika adıdır; yapılmamış fetih başarı diye raporlanmaz. Liderlik gücü düşünce dayatma koşuluna erişemedi. Bu sonuç tek başına ilhak/savaş motorunun bozuk olduğunu göstermez. Oyuncu kadro/hizip hazırlığı botta sınırlıdır; nihai rapor bu kapsamı ayrıca belirtir.

## T002 — İstihbarat botunda başarılı darbe kapsamı sınırlı (test kapsamı)

Bot istasyonları en az2düzeye çıkarma ve çeşitli programları deneme politikası kullanır; darbe koşulu3düzey istediğinden darbe retleri otomatik bug değildir. Başarılı program açılışı,ret ve gerçek siyasi sonuç ayrı tutulacak; hiç gerçekleşmeyen darbe gerçekleşmiş sayılmayacak.
