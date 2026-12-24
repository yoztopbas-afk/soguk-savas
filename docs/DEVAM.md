# Başka bilgisayarda devam etme

Bu dosya, projeyi yeni bir bilgisayarda sürdürecek Claude oturumu ve kullanıcı içindir. Son güncelleme: 24 Aralık 2026, dal `v0.10.3`.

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
3. `docs/V0.10.3_CHANGELOG.md` (son sürüm), `docs/V0.10.2_CHANGELOG.md`, `docs/V0.10.1_CHANGELOG.md` ve `docs/V0.10_CHANGELOG.md` (V0.10'da yapılanlar, strateji ölçümü)
4. `docs/TASARIM_0.10.md` ve `docs/TASARIM_0.10.3.md`: tasarım

## 3. Kullanıcının tercihleri

- Türkçe konuşulur, açıklamalar sade tutulur.
- **Ağır testler kullanıcının bilgisayarında çalıştırılmaz**; işlemciyi ve belleği zorluyor. Yerelde yalnız derleme ve değişen koda ait küçük kontroller yapılır. Tam testler GitHub Actions'ta çalışır.
- Diplomatik kapasite sınırı yoktur ve geri getirilmez.
- Halefiyet yarışı başarılı lider için de başlar.
- Karar zincirlerinin sayısı yapay biçimde artırılmaz; zincir oyuncunun gerçek davranışından doğmalıdır.
- Kullanıcının oyun tarzı: ekonomik blok kurarak ABD'yi zayıflatan diplomatik/ekonomik oyun.

## 4. Testler

`.github/workflows/v010.yml`, `v0.10`, `v0.10.1`, `v0.10.2` ve `v0.10.3` dallarına her gönderimde 7 işi paralel çalıştırır: unit, history, scenarios, fuzz, hedefli, ui-smoke, ui-ek. Yaklaşık 4,5 dakika sürer.

- Commit mesajında `[kampanya]` varsa 24 strateji kampanyası da çalışır (8 oynayış × 3 tohum). Yalnız denge değişikliğinde gerekir.
- Yalnız belge değiştiyse commit mesajına `[skip ci]` yazılabilir.
- Sonuç: `gh run list --branch v0.10.3`, sonra `gh run view <numara>`.
- Kayıt uyumluluk testi (`tests/v0941-compat.cjs`) bu iş akışında yoktur; kayıt biçimine dokunulursa ayrıca çalıştırılır.

Son tam koşu: kod commit'i `bcb9cbb`, 15 işin 15'i geçti (unit 387/387, 21 bant 0 sapma, 24 kampanya): https://github.com/yoztopbas-afk/soguk-savas/actions/runs/51467074105

## 5. Nerede kaldık

V0.10'un sekiz aşaması ve kullanıcı incelemesinden sonraki düzeltmeler bitti. Oyun testinde bulunan on eksik `v0.10.1` dalında düzeltildi. V0.10.2 (oyunun ortası) kodlandı ve ölçüldü. V0.10.1 24 Aralık 2026'da `main`'e birleşti (PR #7), V0.10.2 aynı gün (PR #8). İkisinin de etiketi ve Release'i var; `main` artık V0.10.2.

V0.10.3 (çizgi, blok krizleri, kadro, miras) `v0.10.3` dalında bitti, ölçüldü ve gönderildi. **Birleştirme, etiket ve Release kullanıcının onayını bekliyor.**

| İncelemedeki sorun | Durum |
|---|---|
| Zincirler oyuncu davranışına bağlı değil | Kısmen çözüldü: diplomat oyunda 11–12 zincirin yalnız 3'ü oyuncunun kendi kararından |
| Prezidyum gerçek tehdit değil | İttifaklar yasa durduruyor, atama engelliyor, karşılık istiyor; pasif dışındaki 18 kampanyada 6 meydan okuma |
| ABD karşı stratejisi pasif | Ekonomik kuşatma, ikincil yaptırım ve Pekin'e açılım eklendi |
| Döviz rezervi düşük | Ölçüldü, yeterli: en kötü ay 2,3 aylık ithalat; kesinti ve gecikme 0. Katsayı değişmedi |
| Hep 1999 reform zaferi | Diplomat oyunda üç tohumun ikisinde (eski ölçüm). Artık 12 aylık enflasyonun %10 altında olması da gerekiyor; V0.10.3'te neden bulundu: bütçe açığı. Eşik değişmedi, ekrandaki bilgi düzeltildi; açığı kapatan ölçüm oyuncusu 2/3 |

## 6. Sıradaki işler

1. Sıradaki sürümün konusu kullanıcıyla kararlaştırılır; yeni dal `main`'den açılır. Aşağıdaki maddeler açık konulardır.
2. Blok krizlerinde Romanya hâlâ ilk sırada (%39); revizyonizm suçlaması çok seyrek.
3. Sert Stalinist ve askerî botlar altı kampanyanın beşinde çöküyor (1982–1999). Değiştirmeden önce kullanıcının oynayıp görüş vermesi beklenir.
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
