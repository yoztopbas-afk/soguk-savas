# Oyun testi: Mart 1953 – Temmuz 1978 (V0.9.1)

**Kampanya:** c1f5ujed-898809 · tohum 898809 · lider zinciri Beriya → Kruşçev → Bulganin → Gromıko
**İncelenen:** oynanış günlüğü (1953–1978) ile Aralık 1957 ve Temmuz 1978 kayıtları. Kayıtlar V0.9.1 kodla yüklenip okundu; kod değiştirilmedi.
**Not:** 1953–1957 dönemi eski V0.9 dosyasıyla oynanmış. 1957 kaydı yüklenince Avusturya ve İspanya'nın NATO üyeliği onarıldı; günlükteki Arnavutluk ve Küba "tanıma"ları da o döneme ait. 1958 sonrası V0.9.1 kurallarıyla.

## Temmuz 1978 durumu

| Gösterge | Değer |
|---|---|
| Millî gelir | 150 → 612 (yıllık ~%5,7; ABD ~%3,0) |
| Bütçe dengesi | +116 milyar ₽ (millî gelirin ~%19'u) |
| Döviz rezervi | 32.991 milyon $ (fabrika alımlarına 17.700 milyon $ harcandıktan sonra) |
| Enerji ihracatı | yılda 30.215 milyon $ (petrol endeksi 2,76; enerji dengesi 2,18) |
| Etki alanı dövizi | yılda 2.886 milyon $ |
| Memnuniyet / parti / kontrol / liderlik gücü | 66,7 / 76,7 / 97,1 / 95,4 |
| Askerî güç oranı (SSCB/ABD) | 1,13; teçhizat ortalama yaşı 5,0 yıl |
| Sovyet etki alanı | 8 uydu, 16 askerî müttefik, 10 bağımlı müttefik, 33 stratejik, 28 ekonomik ortak |
| Sovyet cumhuriyeti olan ülkeler | Romanya (1960), Bulgaristan (1964), Moğolistan (1967) |
| ABD | şahinlik −0,6 (en düşük), doktrin yumuşama, çevreleme 0, CoCom kapalı |

## Sorunlar (önem sırasıyla)

### 1. Sınır savaşı ana toprak devrediyor
- Ocak 1959: Ürdün'ün ana bölgesi (`JOR`) İsrail'e geçti.
- Ocak 1964: İsrail'in ana bölgesi (`ISR`) Mısır'a geçti.
- 1978'de İsrail yalnız `JOR`'u, Ürdün yalnız `PSE`'yi (Batı Şeria) yönetiyor; Mısır `EGY` ve `ISR`'yi tutuyor.
- V0.9 kuralı ("sınır savaşı devleti silemez") devletin yaşamasını koruyor, ana bölgenin el değiştirmesini engellemiyor.
- **Beklenen:** `aim: 'border'` savaşta yalnız ikincil (ülkenin kendi kimliği olmayan) bölgeler devredilebilir; ana bölge asla.
- **Yer:** savaş sonu toprak devri, `src/sim/military.js` savaş bitişi ve `src/sim/region.js` `Region.afterWar`.

### 2. İsrail komünist oldu ve uydu devlet
- Şubat 1969: Ürdün'e yenilgi. Nisan 1969: "İsrail'de devrim: çok partili yönetim yerine sosyalist yönetim (önde: sol hareketler ve sendikalar)". Şubat 1973: Sovyet uydusu.
- 1978: `gov: 'communist'`, sol 0,78, koalisyon parti+kadro+güvenlik+ordu.
- Demokrasideki sosyal demokrat işçi hareketi (Histadrut/Mapai benzeri) devrimci sol gibi Leninist rejim üretiyor.
- **Beklenen:** demokraside sol/sendika iktidarı seçimle sosyal demokrat ya da ulusal sol (`natleft`) yönetim getirir; komünist rejim için güçlü ve örgütlü komünist parti (`cp.str`, `cp.org`) ve devrimci koşullar gerekir.
- **Yer:** `src/sim/regime.js` (`leftStrong`, `outcome`, `change`), `src/sim/polity.js` (sol odak tanımı, `syncLeft`).

### 3. Bağımlılık ölçüsü doyuyor; V0.9.1'deki "bağımlı müttefiklik bağımlılık ister" koşulu etkisiz
- Togo 99, Kongo 98, Benin 96, Senegal 94, Fas 93, Nijerya 92; yıllık yardımları 0,3–1,5.
- Mart 1978'de altı Afrika ülkesi aynı gün bağımlı müttefik oldu.
- **Neden:** `depT` içindeki `(c.aidSU || 0) / Math.max(1, c.gdp) * 900`; millî geliri 1'in altında olan ülkede bölen 1 olduğundan küçük yardım 100'ü aşıyor.
- **Yer:** `src/sim/influence.js` ~49. satır.

### 4. Bağımlı müttefiklik güven çökünce düşmüyor
- Türkiye: Moskova'ya güven −43, bağımlılık 20, demokrasi; hâlâ bağımlı müttefik ve COMECON üyesi.
- Güvene bağlı düşüş yalnız ekonomik/stratejik ortak (güven < −25) ve askerî müttefik için var.
- **Yer:** `src/sim/diplomacy.js` ~790. satırdaki statü kayması bloğu.

### 5. ABD tepkisiz
- ~95 ülke Sovyet etki alanında, İsrail ve Mısır uydu, Mısır'da KGB darbesi başarılı, Türkiye'de darbe sürüyor, Fransa'da gizli operasyonlar defalarca ifşa oldu (Fransa'nın güveni −100). Buna rağmen ABD şahinliği −0,6, yumuşama doktrini, çevreleme 0.
- **Beklenen:** Sovyet etki alanının büyümesi, ifşa olan operasyonlar ve uydu kazanımları ABD şahinliğini ve çevreleme baskısını artırmalı; doktrin değişmeli (Reagan doktrini benzeri), CoCom sıkılaşmalı.
- **Yer:** ABD şahinliği/doktrini, `src/sim/rivals.js` ve `src/sim/influence.js`.

### 6. Ekonomide harcanmayan para
- Gelirler millî gelirin ~%42'si, harcamalar ~%30'u; fazla bir yere gitmiyor (iç borç 2,8).
- 1970'lerde durgunluk yok: 1977 büyümesi %6,9. Enerji ihracatı ve fabrika alımları büyümeyi sürekli besliyor.
- **Beklenen:** bütçe fazlası anlamlı bir yere gitmeli ya da oluşmamalı; geç dönemde verimlilik yavaşlaması ve enerji pazarının doygunluğu hissedilmeli.
- **Yer:** `src/sim/economy.js` (`computeBudget`, enerji pazarı `eCap`, `TUNE.fx`).
- **Dikkat:** tarih bantları (`tests/history.cjs`) müdahalesiz oyunu ölçer; bu düzeltme bantları bozmamalı.

### 7. Tekrar eden karar dosyaları
- "Kuruluş gündemi: Moskova'nın tutumu" 36 kez (çoğu Varşova Paktı "komuta birliği" maddesi, hep reddedildi).
- "Dışişleri raporu: Washington ortaklarımıza teklif sundu" 83 kez; karşı tekliflere en az 8,5 milyar $.
- "Rutin ülkelerde bundan sonra yanıt verme" seçildikten sonra da sık geliyor.
- **Beklenen:** reddedilen madde uzun süre (ör. 5 yıl) gelmez ya da koşul değişince gelir; Washington raporu yılda en çok 1–2 kez.
- **Yer:** `src/sim/orgs.js` (`ITEMS.WARSAW`, `o.lastK`), `src/sim/influence.js` (`rivalMonth`, `fa`).

### 8. Aynı ay iki basamak statü
- Cezayir (Ekim 1970), İsrail (Ekim 1971), Angola (Haziran 1973): aynı ay önce ortak, sonra askerî müttefik.
- "Mevcut statü henüz yeni" cezası yalnız bağımlı müttefik ve üstü için.
- **Yer:** `src/sim/diplomacy.js` `statusParts`.

### 9. Küçük tuhaflıklar
- Tarafsız ve demokratik Finlandiya askerî müttefik.
- Hindistan Sovyet askerî müttefiki ve aynı anda ABD'ye güveni 100.
- Bahamalar 1970'te (bağımsızlıktan önce) askerî müttefik.
- İsviçre (tarafsız) stratejik ortak.

## İyi çalışanlar
- Beriya'nın Prezidyum darbesiyle devrilmesi, halef seçimleri, liderlerin yaşlanıp ölmesi.
- Gizli operasyon ifşalarının bedeli (Fransa), başarılı ve süren KGB darbeleri.
- Litvanya ayrılık eşiği, "atıl döviz rezervi" ve uzun vadeli uyarılar.
- Beş yıllık planlar, bakan emeklilik dosyaları, kurumlar arası anlaşmazlıklar.
- V0.9.1 düzeltmeleri 1958 sonrasında beklendiği gibi: tanıma yalnız yeni devletlere, NATO'da işgal altındaki/demokratik olmayan üye yok.
