# V0.9 performans raporu

**V0.9.3 son ölçüm (15 Aralık 2026):** [V0.9.3_CHANGELOG.md](V0.9.3_CHANGELOG.md). Aynı AMD EPYC7763/Node22.23.5, tek worker, seed7/634ay:1953ortalama31,50ms/p95112,05ms;1990lar38,97ms/p9577,15ms; Node RSS208,34MiB; kayıt1.618.259B.1953ortalama ve1,5MB kayıt hedefi açık. [Ham kompakt ölçümler](V093_PERFORMANS_SONUCLARI.json). Aşağıdaki diğer ölçümler tarihsel sürümlere aittir.

**V0.9.2 güncel ölçüm:** [teslim raporundaki performans tablosu](V092_SONUC_RAPORU.md#performans-ve-sınırlar). Aynı EPYC/Node22 işinde başlangıç ve son aday karşılaştırıldı. 1953 ortalaması 29,63 ms ve 2006 kaydı 1.516.363 bayt hedefleri aşıyor; 1990lar ortalaması 37,87 ms. Aşağıdaki Xeon ölçümü önceki V0.9 çalışmasıdır.

**Ölçüm:** 14 Aralık 2026 · Node v22.23.5 · Intel Xeon @ 2,10 GHz, 2 çekirdek · tek işlem, sıralı, başka test çalışmıyor.
**Yöntem:** `newGame` → otomatik oyuncu (`tests/autoplay.cjs`) ile Mart 1953'ten Ocak 2006'ya 634 ay. Süre, otomatik oyuncunun kararları dahil `Turn.advanceMonth` çağrısının süresidir. Bekçi (`CW.Guard.test`) zamanlama koşusunda kapalı; ayrı bir koşuda açık.

## Hedefler (§24.1)

| Hedef | Tohum 3 | Tohum 7 | Durum |
|---|---|---|---|
| 1953 dönemi ≤ 25 ms/ay | 23,4 | 18,9 | karşılandı |
| 1990'lar ≤ 45 ms/ay | 34,5 | 38,7 | karşılandı |
| 2006 kaydı ≤ 1,5 MB | 1.404 KB | 1.387 KB | karşılandı |

## Ayrıntı

| Ölçü | Tohum 3 | Tohum 7 |
|---|---|---|
| Ortalama (ms/ay) | 32,2 | 31,4 |
| p50 / p90 / p99 | 28,4 / 52,2 / 84,9 | 28,7 / 50,5 / 84,3 |
| On yıllar | 1950: 23,4 · 1960: 26,9 · 1970: 35,0 · 1980: 35,3 · 1990: 34,5 · 2000: 37,0 | 1950: 18,9 · 1960: 23,7 · 1970: 33,0 · 1980: 34,6 · 1990: 38,7 · 2000: 38,2 |
| En yavaş aylar | Ocak 1977 110, Ocak 2006 93, Ocak 1989 93 | Ağustos 1990 128, Ocak 1980 108, Ocak 1992 100 |
| Tepe yığın belleği | 92 MB | 109 MB |
| Kayıttaki en büyük alanlar (KB) | ülkeler 185, tarihçe 179, istatistik 151, hafıza 150, üçüncü ülke hafızası 146, ilişkiler 116 | ülkeler 186, tarihçe 167, istatistik 152, hafıza 147, üçüncü ülke hafızası 143, ilişkiler 116 |
| Yaşayan ülke | 144 | 144 |
| İlişki çifti (`s.ties`) | 1.208 | 1.211 |
| Toplam savaş / sürmekte | 22 / 1 | 25 / 0 |
| Tarihçe kaydı | 1.834 | 1.712 |
| Bekçi ihlali (bekçi açık koşu) | 0 | 0 |
| Geçersiz sayı (NaN/Infinity) | 0 | 0 |

## Notlar
- En yavaş aylar Ocak aylarıdır: yıllık hesaplar (güç puanı, kutuplar, plan raporu, uzun vadeli tahmin) bu ayda toplanır. Uzun vadeli tahmin (60 ay, ortak çekirdek) bir kez ~38 ms sürer, yılda bir ya da politika değişince çalışır.
- Bekçi açıkken ortalama süre yaklaşık iki katına çıkar (her aylık adımdan sonra tam denetim); oyunda bekçi yalnız ay sonunda bir kez onarım yapar.
- Aynı makinede ölçümler arası sapma ±%15'e varıyor (paylaşımlı sanal makine); aşama sonu karşılaştırmaları aynı anda HEAD ile yapıldı.
- Kayıt boyutunu artık büyütmeyen sınırlar: hafıza 1.500, üçüncü ülke hafızası 1.400, süresi 2 yılı aşkın dolmuş üçüncü taraf anlaşmaları yıllık budama.
