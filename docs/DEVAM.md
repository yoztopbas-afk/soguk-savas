# Başka bilgisayarda devam etme

Bu dosya, projeyi yeni bir bilgisayarda sürdürecek Claude oturumu ve kullanıcı içindir. Son güncelleme: 25 Aralık 2026, dal `v0.11`.

Dosya bir durum notudur, onay yerine geçmez: göndermek, PR açmak, birleştirmek, etiket ve Release için kullanıcının o oturumda onayı gerekir.

## 1. Bilgisayarı hazırlama

Gerekenler: Git, Node.js (22 veya üstü), GitHub CLI. Eksik olanlar için PowerShell:

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id GitHub.cli -e
```

Kurulumdan sonra terminal yeniden açılır. `gh auth login` adımını kullanıcı kendisi yapar.

Proje henüz indirilmediyse:

```powershell
git clone https://github.com/yoztopbas-afk/soguk-savas.git "$HOME\Documents\soguk-savas-proje"
```

Klasör zaten varsa `git status` ile bekleyen değişiklik olmadığına bakılır, sonra `git fetch`, `git switch main` (yeni sürüm dalı açıldıysa o dal) ve `git pull`.

Oyunu derleme ve açma (proje klasöründe):

```powershell
node tools/build.cjs
start dist\soguk-savas.html
```

`dist/` depoda tutulmaz, her bilgisayarda derlenir. `npm install` yalnız haritayı yeniden üretmek (`npm run build-map`) için gerekir. Python ve Playwright gerekmez; arayüz testleri GitHub'da çalışır.

Oyun kayıtları tarayıcıda durur ve depoyla taşınmaz. Kullanıcı eski bilgisayarda kaydı `.json` dosyası olarak kaydeder, yenisinde dosyadan yükler.

## 2. Önce okunacaklar

1. `AGENTS.md`: geliştirme kuralları
2. `docs/STATUS.md`: sürüm, son testler, bilinen sorunlar
3. `docs/V0.11_CHANGELOG.md` (yeni harita, onay bekliyor), `docs/BOLGE_DOGRULAMA_0.11.md`, `docs/V0.10.5_CHANGELOG.md` (yayındaki son sürüm), `docs/V0.10.4_CHANGELOG.md`, `docs/V0.10.3.1_CHANGELOG.md`, `docs/V0.10.3_CHANGELOG.md`, `docs/V0.10.2_CHANGELOG.md`, `docs/V0.10.1_CHANGELOG.md` ve `docs/V0.10_CHANGELOG.md` (V0.10'da yapılanlar, strateji ölçümü)
4. `docs/TASARIM_0.10.md` ve `docs/TASARIM_0.10.3.md`: tasarım

## 3. Kullanıcının tercihleri

- Türkçe konuşulur, açıklamalar sade tutulur.
- **Ağır testler kullanıcının bilgisayarında çalıştırılmaz**; işlemciyi ve belleği zorluyor. Yerelde test ve ölçüm yapılmaz, her adımdan sonra da test koşulmaz: güncelleme tamamen bitince bir kez GitHub Actions'ta.
- Diplomatik kapasite sınırı yoktur ve geri getirilmez.
- Halefiyet yarışı başarılı lider için de başlar.
- Karar zincirlerinin sayısı yapay biçimde artırılmaz; zincir oyuncunun gerçek davranışından doğmalıdır.
- Kullanıcının oyun tarzı: ekonomik blok kurarak ABD'yi zayıflatan diplomatik/ekonomik oyun.

## 4. Testler

`.github/workflows/v010.yml`, `v0.10`, `v0.10.1`, `v0.10.2`, `v0.10.3`, `v0.10.3.1`, `v0.10.4`, `v0.10.5` ve `v0.11` dallarına her gönderimde 17 işi paralel çalıştırır: unit (4 parça), history, scenarios, fuzz, hedefli (2), ui-smoke, ui-harita (4 parça), ui-v093, ui-v094, ui-v0941. Parçalar bağımsızdır, birlikte bütün testlerdir (`--parca 1/4`).

- Commit mesajında `[kampanya]` varsa 24 strateji kampanyası da çalışır (8 oynayış × 3 tohum). Yalnız denge değişikliğinde gerekir.
- `[katki]`: yalnız büyük anların katkısını (24 şans, açık/kapalı) ve uzay oynayışını ölçer.
- `[arayuz]`: önceki etiketle aynı simülasyon mu, döviz tahmini, süre, eski kayıtlar ve üç çözünürlükte öncesi/sonrası görüntüler. Yeni sürümde iş akışındaki `v0.10.5` son etikete çevrilir.
- Yalnız belge değiştiyse commit mesajına `[skip ci]` yazılabilir.
- Sonuç: `gh run list --branch v0.11`, sonra `gh run view <numara>`.
- Kayıt uyumluluk testi (`tests/v0941-compat.cjs`) bu iş akışında yoktur; kayıt biçimine dokunulursa ayrıca çalıştırılır.

V0.11'in son koşusu, `0693657`: 23 işin 23'ü geçti, unit 417/417: https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51799902936

V0.10.5'in son koşusu, `9f8faed`: 10 işin 10'u geçti, unit 408/408: https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51780023449

V0.10.3'ün koşusu, `dfa715c` (çizgi hesabı düzeltmesi): 15 işin 15'i geçti, unit 389/389, 21 bant 0 sapma, 24 kampanya: https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51538205009

Önceki iki koşu:

- `be1b397` (son koşu): 7 işin 7'si geçti, unit 387/387. Kampanyalar bu commit'te istenmedi: https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51469699567
- `bcb9cbb` (son oyun kodu): 15 işin 15'i geçti; 21 bant 0 sapma, 24 kampanya: https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51467074105

İki commit arasında `src/` değişmedi; yalnız belgeler, test betiğinin kapanışı ve ölçüm aracının çıktısı değişti.

## 5. Nerede kaldık

### V0.11 (25 Aralık 2026)

`v0.11` dalında bitti ve gönderildi: yeni harita (düz ve küre, gömülü ülke adları, ekonomi haritası, 94 bölge, 65 üretim merkezi). Simülasyon aynı. **Kaldı:** kullanıcının kendi ekran kartında "Harita hız testi" (hedef en az 50 kare), sonra onayıyla `main`'e birleştirme, ayrı onayla etiket ve Release. Hazırlık dalı `v0.11-hazirlik` `main`'e birleştirilmez.

### V0.10.5 (25 Aralık 2026)

Konsol renkleri, koyu deniz, yeni üst göstergeler. PR #12 ile `main`'e birleşti; etiketi ve Release'i var.

### V0.10.4 (24 Aralık 2026)

`v0.10.4` dalında bitti ve gönderildi: kutlama sahneleri, kalıcı katkılar, Yaklaşanlar, sade kıtlık dili. Sonuçlar `STATUS.md` ve `V0.10.4_CHANGELOG.md` içinde. Bu sürümde birim testi 403, arayüz kontrolü 78.

`main`'e birleşti (PR #11), etiketi ve Release'i var. V0.10.3.1'in de var.

**Fotoğraflar:** `src/img/` içinde yalnız WebP var. Orijinal PNG'ler depoya konmaz (kullanıcı isteği).

V0.10'un sekiz aşaması ve kullanıcı incelemesinden sonraki düzeltmeler bitti. Oyun testinde bulunan on eksik `v0.10.1` dalında düzeltildi. V0.10.2 (oyunun ortası) kodlandı ve ölçüldü. V0.10.1 24 Aralık 2026'da `main`'e birleşti (PR #7), V0.10.2 aynı gün (PR #8). İkisinin de etiketi ve Release'i var; sonra V0.10.3 (PR #9).

### V0.10.3 (24 Aralık 2026 gecesi)

**Bitti** (`v0.10.3` dalı, hepsi GitHub'da):

- Aşama 1–4: Moskova'nın çizgisi ve müttefiklerin uyumu, uyumsuzluktan doğan krizler, kadro politikası, liderin mirası.
- Ek: reform zaferi ölçüldü. %10 enflasyon eşiği makul çıktı ve değişmedi; oyuncuya yazılan neden ve öneri düzeltildi.
- Karar önizlemesinde tek seferlik gider artık yıllık bütçe etkisi diye görünmüyor.
- Ölçümler, `V0.10.3_CHANGELOG.md`, `STATUS.md`, `AGENTS.md` ve ham veriler (`docs/raporlar/v0103-*.json`).

- Çizgi hesabı düzeltmesi (`dfa715c`): ayrıntı günlükte.

**Kaldı:**

- Kullanıcının V0.10.3'ü oynayıp görüş vermesi.
- `main`'e birleşti (PR #9), etiketi ve Release'i var. `v0.10.3` dalı kullanıcının isteğiyle silinmedi.

**Bilinen sorunlar:**

- Romanya krizlerin %39'unda taraf (V0.10.2'de %56); ilk kriz hemen hep onun ticaret talebi.
- Revizyonizm suçlaması çok seyrek: 24 kampanyada 2 kez, ikisi de Arnavutluk'ta.
- Stalinist ve askerî ölçüm oyunlarının altısından dördü çöküyor.
- Pasif oyunda bir tohumda en yoğun yıl 23 pencere (V0.10.2'de en çok 18). Yıllık ortalama aynı: 10,7.
- 2006 kaydı çoğu kampanyada 1,5 MB hedefinin üstünde.

**Depoda olmayanlar:** kullanıcının 1980 oyun kaydı ve onu 10 yıl ilerleten küçük ölçüm betikleri yalnız eski bilgisayarda. Aynı ölçüm yinelenecekse kayıt dosyası elle taşınmalı; sonuçları günlükte yazılı.

### V0.10.3.1

Beş düzeltme `v0.10.3.1` dalında bitti ve gönderildi: [V0.10.3.1_CHANGELOG.md](V0.10.3.1_CHANGELOG.md). PR #10 ile `main`'e birleşti; etiketi ve Release'i var.

### Önceki incelemenin durumu

| İncelemedeki sorun | Durum |
|---|---|
| Zincirler oyuncu davranışına bağlı değil | Kısmen çözüldü: diplomat oyunda 11–12 zincirin yalnız 3'ü oyuncunun kendi kararından |
| Prezidyum gerçek tehdit değil | İttifaklar yasa durduruyor, atama engelliyor, karşılık istiyor; pasif dışındaki 18 kampanyada 6 meydan okuma |
| ABD karşı stratejisi pasif | Ekonomik kuşatma, ikincil yaptırım ve Pekin'e açılım eklendi |
| Döviz rezervi düşük | Ölçüldü, yeterli: en kötü ay 2,3 aylık ithalat; kesinti ve gecikme 0. Katsayı değişmedi |
| Hep 1999 reform zaferi | Diplomat oyunda üç tohumun ikisinde (eski ölçüm). Artık 12 aylık enflasyonun %10 altında olması da gerekiyor; V0.10.3'te neden bulundu: bütçe açığı. Eşik değişmedi, ekrandaki bilgi düzeltildi; açığı kapatan ölçüm oyuncusu 2/3 |

## 6. Sıradaki işler

**İlk yapılacak iş:** `git fetch`, `git switch v0.11`, `git pull`. Kullanıcı onaylarsa V0.11 `main`'e birleştirilir.

1. V0.11 yayımlandıktan sonra sıradaki sürümün konusu kullanıcıyla kararlaştırılır; yeni dal `main`'den açılır. Aşağıdaki maddeler açık konulardır.
2. Blok krizlerinde Romanya hâlâ ilk sırada (%39); revizyonizm suçlaması çok seyrek.
3. Sert Stalinist ve askerî botlar altı kampanyanın dördünde çöküyor (1982–1992). Değiştirmeden önce kullanıcının oynayıp görüş vermesi beklenir.
4. Reformist ve uzlaşmacı oyunlarda yalnız 2 zincir çıkıyor.
5. 2006 kaydı çoğu kampanyada 1,5 MB hedefinin üstünde.

## 7. Commit kuralları

- Sürüm başına tek dal; birleşen dal silinir. Mesajlar Türkçe karakterlerle yazılır.
- Depo herkese açıktır: gerçek e-posta adresi, parola ya da kişisel bilgi konmaz. Commit kimliği GitHub'ın gizli adresidir. Yeni bilgisayarda bir kez, proje klasöründe:

```powershell
git config user.name "yoztopbas-afk"
git config user.email "yoztopbas-afk@users.noreply.github.com"
```

- İki bilgisayarda aynı anda çalışılmaz. Başlarken `git pull`, bitince commit ve kullanıcının onayıyla `git push`.
- Oturum sonunda bu dosyanın 5. ve 6. bölümleri ile `docs/STATUS.md` güncellenir.
