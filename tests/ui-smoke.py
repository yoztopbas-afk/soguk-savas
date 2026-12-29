# Gerçek tarayıcıda arayüz duman testi (Playwright + Chromium). Çalıştırma:
#   python3 tests/ui-smoke.py dist/soguk-savas.html
# Her iki öncelikli çözünürlükte (1366x768, 1920x1080) temel akışları dener; JS hatalarını yakalar.
import sys, os, json
from pathlib import Path
from playwright.sync_api import sync_playwright

path = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'dist', 'soguk-savas.html'))
results = []
def check(name, ok, info=''):
    results.append(('GEÇTİ' if ok else 'KALDI', name, info))

def run(W, H):
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--enable-unsafe-swiftshader"]); pg = b.new_page(viewport={'width': W, 'height': H})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
        # V0.8.5: çevrimdışı çalışma — dosya dışındaki her istek engellenir ve sayılır
        netreq = []
        def route(r):
            if r.request.url.startswith('file:') or r.request.url.startswith('data:'): return r.continue_()
            netreq.append(r.request.url); return r.abort()
        pg.route('**/*', route)
        pg.goto(Path(path).as_uri()); pg.wait_for_timeout(300)
        tag = '%dx%d' % (W, H)
        # V0.8.5: lider seçiminde portreler (paket görselleri)
        ok_lc = pg.locator('#start .lc .lcpt img.pt').count() == pg.locator('#start .lc').count() and pg.locator('#start .lc').count() >= 3
        check(tag + ' V0.8.5: lider seçim kartlarında paket portreleri', ok_lc, '%d kart' % pg.locator('#start .lc').count())
        pg.locator('#start [data-a=manual]').click(); pg.wait_for_timeout(200)
        n_sec = pg.locator('#manual .mnav button').count(); pg.locator('#manual [data-a=manualSec][data-v=eko]').click(); pg.wait_for_timeout(100)
        ok_m = n_sec == 11 and 'Ekonominin temelleri' in pg.evaluate("document.querySelector('#manual article').textContent")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        check(tag + ' V0.8.2: oyun kılavuzu başlangıç ekranından açılır, bölümler arasında gezilir, Esc ile kapanır', ok_m and pg.evaluate("!document.getElementById('manual').classList.contains('open')"), '%d bölüm' % n_sec)
        pg.locator('#seedIn').fill('1953')  # İki çözünürlük aynı deterministik fixture ile karşılaştırılır.
        pg.locator('button', has_text='Yönetimi devral').click(); pg.wait_for_timeout(400)
        check(tag + ' başlangıç kritik dosyası açılır', pg.locator('#modal.open').count() == 1)
        check(tag + ' V0.8: karar seçeneklerinde beklenen sonuç ve bakan görüşleri', pg.locator('#modal .pv').count() >= 2 and pg.locator('#modal .pvnote').count() == 1, '%d önizleme' % pg.locator('#modal .pv').count())
        def answer():
            n = 0
            for i in range(8):
                if pg.locator('#modal.open').count() == 0: break
                pg.locator('#modal .opt:not([disabled])').first.click(); pg.wait_for_timeout(250); n += 1
            return n
        answer()
        # Ay içi duraklama
        pg.locator('#advBtn').click(); pg.wait_for_timeout(400)
        d1 = pg.locator('#date').inner_text(); m1 = pg.locator('#modal.open').count()
        answer(); pg.wait_for_timeout(1400); answer()
        d2 = pg.locator('#date').inner_text()
        check(tag + ' ay içi kritik olayda durur ve devam eder', d1 == '14 Mart 1953' and m1 == 1 and d2 == '1 Nisan 1953', d1 + ' → ' + d2)
        check(tag + ' aylık değerlendirme kartı görünür', pg.locator('#review:not([hidden])').count() == 1)
        # Menüler
        navs = ['overview', 'economy', 'people', 'politics', 'republics', 'institutions', 'diplomacy', 'military', 'science', 'intel', 'culture', 'files', 'power', 'save']
        opened = 0
        for v in navs:
            pg.locator('.nav[data-v=%s]' % v).click(); pg.wait_for_timeout(120)
            if pg.locator('#panel.open').count() == 1 and pg.locator('#ptitle').inner_text().strip(): opened += 1
            tabs = pg.locator('#pbody > .tabs .tab')
            for i in range(tabs.count()):
                tabs.nth(i).click(); pg.wait_for_timeout(60)
        pg.mouse.move(700, 400); pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        check(tag + ' tüm menüler ve sekmeleri açılır, Esc ile kapanır', opened == len(navs) and pg.locator('#panel.open').count() == 0, '%d/%d' % (opened, len(navs)))
        # Sağ panel ve harita
        pg.evaluate("CW.Map.click('IND')"); pg.wait_for_timeout(150)
        ok_side = pg.locator('#stitle .shname').inner_text() == 'Hindistan' and pg.locator('#stitle svg.flag').count() == 1
        for t in ['Müzakere', 'Eylemler', 'İstihbarat', 'Özet']:
            pg.locator('#sbody .tab', has_text=t).click(); pg.wait_for_timeout(80)
        pg.locator('[data-a=sideClose]').click(); pg.wait_for_timeout(200)
        check(tag + ' haritadan ülke dosyası açılır/kapanır', ok_side and pg.locator('#app.side-open').count() == 0)
        # V0.5: Birlik yönetimi
        pg.evaluate("(function(){var s=CW.UI.s;['HUN','ROU'].forEach(function(id){s.countries[id].suStatus='satellite';CW.Diplomacy.joinUnion(s,id,'voluntary');});CW.UI.render();})()"); pg.wait_for_timeout(150)
        pg.locator('.nav[data-v=republics]').click(); pg.wait_for_timeout(150)
        ok_emp = 'Birlik yönetimi' in pg.evaluate("document.getElementById('pbody').textContent")
        pg.mouse.move(700, 400); pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        pg.evaluate("CW.UI.side('republic',{id:'HUN'})"); pg.wait_for_timeout(150)
        sb = pg.evaluate("document.getElementById('sbody').textContent"); ok_rep = 'Kimlik ve Birlik' in sb and 'Romanya' in sb and pg.locator('#sbody [data-a=empCom]').count() >= 1
        pg.locator('#sbody [data-a=empVoice]').click(); pg.wait_for_timeout(150)
        ok_v = pg.evaluate("!!CW.UI.s.reps.HUN.voice")
        pg.locator('[data-a=sideClose]').click(); pg.wait_for_timeout(150)
        check(tag + ' Birlik yönetimi paneli, cumhuriyet kimliği ve temsil eylemi çalışır', ok_emp and ok_rep and ok_v, '%s %s %s' % (ok_emp, ok_rep, ok_v))
        # Alt şerit ve menü daraltma
        pg.locator('#bottomToggle').click(); pg.wait_for_timeout(200); c1 = pg.locator('#app.bottom-open').count()
        pg.locator('#bottomToggle').click(); pg.wait_for_timeout(200); c2 = pg.locator('#app.bottom-open').count()
        pg.locator('[data-a=navCollapse]').click(); pg.wait_for_timeout(150); pg.locator('[data-a=navCollapse]').click(); pg.mouse.move(700, 400); pg.wait_for_timeout(150)
        check(tag + ' alt şerit küçülür/büyür, menü daralır', c1 == 0 and c2 == 1)
        # Harita modları
        modes = pg.locator('.mode'); fills = set()
        for i in range(modes.count()):
            modes.nth(i).click(); pg.wait_for_timeout(80); fills.add(pg.evaluate("CW.Map.fillOf('IND')"))
        check(tag + ' harita modları farklı veri gösterir', len(fills) >= 5, '%d farklı renk (Hindistan)' % len(fills))
        # V0.9: bölgesel ilişkiler ve kutuplar katmanları
        pg.evaluate("CW.Map.setMode('regional'); CW.Map.click('TUR')"); pg.wait_for_timeout(120)
        lg = pg.evaluate("document.getElementById('legend').textContent"); f_tur = pg.evaluate("CW.Map.fillOf('TUR')")
        pg.evaluate("CW.Map.setMode('poles')"); pg.wait_for_timeout(80); lg2 = pg.evaluate("document.getElementById('legend').textContent")
        check(tag + ' V0.9: harita "Bölgesel ilişkiler" seçili ülkeye göre, "Kutuplar" çok kutuplu nüfuzu gösterir', 'Türkiye için' in lg and f_tur == '#3A3F44' and 'Batı ittifakları' in lg2, f_tur)
        bk = pg.evaluate("(()=>{const U=CW.UI;const ids=U.bookChapters(U.s).map(x=>x[0]);const live=ids.indexOf('arsiv')<0&&ids.indexOf('dunya')>=0;const keep=U.s.over;U.s.over={title:'t',text:'t'};const ids2=U.bookChapters(U.s).map(x=>x[0]);const a=U.archBook(U.s);U.s.over=keep;return live&&ids2.indexOf('arsiv')>=0&&a.indexOf('arşivler açıldı')>=0;})()")
        check(tag + ' V0.9: tarih kitabında "Dünyanın dönüşümü"; "Arşivler açıldı" eki yalnız kampanya kapanınca', bk)
        pg.locator('.mode[data-v=influence]').click()
        # Ekonomi kararı
        pg.locator('.nav[data-v=economy]').click(); pg.wait_for_timeout(150)
        pg.locator('#pbody .tab', has_text='Durum ve kararlar').click(); pg.wait_for_timeout(120)
        inv0 = pg.evaluate("JSON.stringify([CW.UI.s.econ.policy.invest, CW.UI.s.econ.inv])")
        btns = pg.locator('#pbody .choice .btn:not([disabled])')
        btns.first.click(); pg.wait_for_timeout(200)
        inv1 = pg.evaluate("JSON.stringify([CW.UI.s.econ.policy.invest, CW.UI.s.econ.inv])")
        check(tag + ' ekonomi seçeneği arayüzden uygulanır', inv1 != inv0)
        # V0.3: bütçe taslağı ve canlı önizleme
        pg.locator('#pbody .tab', has_text='Bütçe ve politika').click(); pg.wait_for_timeout(150)
        # V0.10: gider satırı onu belirleyen ayara götürür; ayarı olmayan satır tıklanmaz
        pg.locator('#pbody tr[data-a=budGo][data-v=invest]').click(); pg.wait_for_timeout(120)
        go1 = pg.evaluate("""(()=>{const a=document.activeElement,r=a.getBoundingClientRect(),p=document.getElementById('ecoPrev').getBoundingClientRect();return a.dataset.k==='invest'&&r.top>p.bottom&&r.bottom<innerHeight})()""")
        pg.locator('#pbody tr[data-a=budGo][data-v=interest]').click(); pg.wait_for_timeout(120)
        go2 = pg.locator('#pbody .tab.on').inner_text(); pg.locator('#pbody .tab', has_text='Bütçe ve politika').click(); pg.wait_for_timeout(120)
        check(tag + ' V0.10: bütçede gider satırına tıklayınca ilgili ayar açılır', go1 and go2 == 'Borç ve döviz' and pg.locator('#pbody tr[data-a=budGo][data-v=autoProg]').count() == 0, 'yatırım kaydırıcısı görünür: %s, faiz → %s' % (go1, go2))
        d0 = pg.evaluate("CW.UI.s.econ.policy.defense")
        pg.evaluate("""(()=>{var el=document.querySelector('[data-c=polD][data-k=defense]'); el.value=(+el.value-0.02).toFixed(3); el.dispatchEvent(new Event('input',{bubbles:true}));})()""")
        pg.wait_for_timeout(400)
        prev = pg.locator('#ecoPrev').inner_text(); d1 = pg.evaluate("CW.UI.s.econ.policy.defense")
        pg.locator('#ecoPrev .btn', has_text='Uygula').click(); pg.wait_for_timeout(200)
        d2 = pg.evaluate("CW.UI.s.econ.policy.defense")
        check(tag + ' bütçe kaydırıcısı önce önizler, Uygula ile uygular', 'TASLAK' in prev.upper() and 'Yıllık büyüme' in prev and d1 == d0 and abs(d2 - (d0 - 0.02)) < 1e-6, 'savunma %.3f → %.3f' % (d0, d2))
        pg.locator('#pbody .tab', has_text='Durum ve kararlar').click(); pg.wait_for_timeout(150)
        check(tag + ' ekonomi seçeneklerinde tahmini etki görünür', pg.locator('#pbody .choice .fcs').count() >= 1)
        # V0.3: halk ve memnuniyet
        pg.locator('.nav[data-v=people]').click(); pg.wait_for_timeout(200)
        check(tag + ' memnuniyet dökümü ve artırma yolları görünür', pg.locator('#pbody table.fc tr').count() >= 5 and pg.locator('#pbody .choice .fcs').count() >= 3)
        # V0.3: savaş odası
        pg.evaluate("CW.Map.click('TUR')"); pg.wait_for_timeout(150)
        pg.locator('#sbody .tab', has_text='Eylemler').click(); pg.wait_for_timeout(150)
        pg.locator('#sbody .btn', has_text='Savaş odası').click(); pg.wait_for_timeout(250)
        tt = pg.locator('#ptitle').inner_text(); dis = pg.locator('#pbody .btn[data-a=warPropose][disabled]').count(); why = pg.locator('#pbody .diswhy').count()
        check(tag + ' savaş odası: Genelkurmay, Prezidyum ve engel gerekçesi görünür', 'Savaş odası' in tt and pg.locator('#pbody h3', has_text='PREZİDYUM').count() + pg.locator('#pbody h3', has_text='Prezidyum').count() >= 1 and dis == 1 and why >= 1, tt)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        # V0.3: daraltılmış menü fareyle açılır
        pg.evaluate("document.getElementById('app').classList.add('nav-collapsed')"); pg.wait_for_timeout(150)
        pg.mouse.move(20, 300); pg.wait_for_timeout(300)
        vis = pg.evaluate("getComputedStyle(document.querySelector('.nav[data-v=economy] .nt')).display")
        pg.mouse.move(700, 300); pg.wait_for_timeout(200)
        vis2 = pg.evaluate("getComputedStyle(document.querySelector('.nav[data-v=economy] .nt')).display")
        pg.evaluate("document.getElementById('app').classList.remove('nav-collapsed')")
        check(tag + ' daraltılmış sol menü fareyle genişleyip adları gösterir', vis != 'none' and vis2 == 'none', vis + ' / ' + vis2)
        # V0.4: ülkenin iç siyaseti, blok gücü, dosya seçenekleri satır içinde
        pg.evaluate("CW.Map.click('ITA')"); pg.wait_for_timeout(150)
        pg.locator('#sbody .tab', has_text='Özet').click(); pg.wait_for_timeout(150)
        inner = pg.locator('#sbody h3', has_text='İç siyaset').count()
        pg.evaluate("CW.UI.sideClose(); CW.UI.tab.ov='state'; CW.UI.open('overview')"); pg.wait_for_timeout(200)
        blocs = pg.locator('#pbody h3', has_text='Blok gücü').count()
        pg.evaluate("CW.Events.queue(CW.UI.s,'rival_dossier',{ids:['FIN']}); CW.UI.tab.files='dec'; CW.UI.open('files')"); pg.wait_for_timeout(250)
        iop = pg.locator('#pbody .iopts button[data-a=choose]').count()
        if iop: pg.locator('#pbody .iopts button[data-a=choose]').last.click(); pg.wait_for_timeout(200)
        left = pg.evaluate("CW.UI.s.decisions.filter(d=>d.ev==='rival_dossier').length")
        check(tag + ' ülke iç siyaseti, blok gücü ve satır içi dosya seçenekleri', inner >= 1 and blocs >= 1 and iop >= 2 and left == 0, 'seçenek %d' % iop)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        # V0.10: açık hesaplar ülke dosyasında, kararın kısa ve uzun vadeli sonucu seçenekte görünür
        pg.evaluate("(function(){var s=CW.UI.s;s.sats.POL.lt='hard';CW.Conseq.add(s,'satAid','POL');CW.Map.click('POL');})()"); pg.wait_for_timeout(200)
        pg.locator('#sbody .tab', has_text='Özet').click(); pg.wait_for_timeout(150)
        acc = pg.locator('#sbody h3', has_text='Bu ilişkide açık hesaplar').count()
        pg.evaluate("(function(){var s=CW.UI.s;CW.Events.queue(s,'cq_sat_aid',{cid:'POL',from:0,lvl:1});CW.UI.decision(s.decisions.filter(d=>d.ev==='cq_sat_aid')[0].id);})()"); pg.wait_for_timeout(200)
        now = pg.locator('#modal .opt small', has_text='Şimdi:').count(); later = pg.locator('#modal .opt small', has_text='Uzun vadede:').count()
        pg.evaluate("(function(){var s=CW.UI.s;CW.UI.closeModal();s.decisions=s.decisions.filter(d=>d.ev!=='cq_sat_aid');s.conseq.list=[];CW.UI.sideClose();})()"); pg.wait_for_timeout(150)
        check(tag + ' V0.10: açık hesaplar ve seçeneklerin uzun vadeli sonucu görünür', acc == 1 and now == 3 and later == 3, 'hesap %d, şimdi %d, uzun vade %d' % (acc, now, later))
        # Diplomasi: müzakere maddesi ekle, değerlendir, sun
        pg.evaluate("CW.Map.click('FIN')"); pg.wait_for_timeout(150)
        pg.locator('#sbody .tab', has_text='Müzakere').click(); pg.wait_for_timeout(100)
        pg.locator('#sbody .topic .btn').first.click(); pg.wait_for_timeout(200); pg.locator('#sbody [data-a=dosDesk]').click(); pg.wait_for_timeout(150)
        pg.locator('#pbody .btn', has_text='Tarafların görüşünü al').click(); pg.wait_for_timeout(150)
        ev = pg.locator('#pbody .card.good, #pbody .card.bad').count()
        n0 = pg.evaluate("CW.UI.s.treaties.length")
        pg.locator('#pbody .btn', has_text='Resmî teklif sun').click(); pg.wait_for_timeout(200)
        n1 = pg.evaluate("CW.UI.s.treaties.length")
        check(tag + ' anlaşma masası: madde ekle, değerlendir, sun', ev >= 1, 'anlaşma sayısı %d → %d' % (n0, n1))
        # V0.7: nükleer denge, bilgi akışı, ABD iç siyaseti, uydu durumu, büyük aktörler, rapor disiplini
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        pg.evaluate("CW.UI.open('military')"); pg.wait_for_timeout(150)
        ok_n = 'Nükleer denge' in pg.evaluate("document.getElementById('pbody').textContent")
        pg.select_option('#pbody select[data-c=nukePrio]', '2'); pg.wait_for_timeout(150)
        ok_n2 = pg.evaluate("CW.UI.s.nuke.prio") == 2
        pg.evaluate("CW.UI.open('culture')"); pg.wait_for_timeout(150)
        ok_i = 'Bilgi akışı' in pg.evaluate("document.getElementById('pbody').textContent")
        pg.locator('#pbody input[data-c=jam]').click(); pg.wait_for_timeout(150)
        ok_i2 = pg.evaluate("CW.UI.s.info.jam") == False
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        pg.evaluate("CW.UI.tab.dos='sum'; CW.UI.side('country',{id:'USA'})"); pg.wait_for_timeout(150)
        sb = pg.evaluate("document.getElementById('sbody').textContent")
        ok_u = 'ABD iç siyaseti' in sb and pg.locator('#sbody [data-a=usOp]').count() >= 3
        pg.evaluate("CW.UI.side('country',{id:'POL'})"); pg.wait_for_timeout(150)
        ok_p = 'Uydu ülke durumu' in pg.evaluate("document.getElementById('sbody').textContent")
        pg.locator('[data-a=sideClose]').click(); pg.wait_for_timeout(150)
        pg.evaluate("CW.UI.open('overview')"); pg.wait_for_timeout(150)
        ok_a = 'Büyük aktörler' in pg.evaluate("document.getElementById('pbody').textContent")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        check(tag + ' V0.7 blokları: nükleer denge, bilgi akışı, ABD iç siyaseti, uydu durumu, büyük aktörler', ok_n and ok_n2 and ok_i and ok_i2 and ok_u and ok_p and ok_a, '%s %s %s %s %s %s %s' % (ok_n, ok_n2, ok_i, ok_i2, ok_u, ok_p, ok_a))
        # V0.8: öncelikler, tarih, eğilimler, neden penceresi, risk haritası, sözlük, durma kuralları, haber filtresi
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        pg.evaluate("CW.UI.tab.ov='state'; CW.UI.open('overview')"); pg.wait_for_timeout(200)
        ov = pg.evaluate("document.getElementById('pbody').textContent")
        ok_ov = 'Ayın öncelikleri' in ov and 'Tarihle karşılaştırma' in ov and 'Eğilimler' in ov
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        pg.locator('#res .rc[data-k=sat]').hover(); pg.wait_for_timeout(350)  # V0.10.5: döküm üzerine gelince açılır
        ok_why = pg.evaluate("(function(){var p=document.getElementById('whypop');return !!p && !p.hidden && /neden bu değer/.test(p.textContent);})()")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        pg.locator('.mode[data-v=risk]').click(); pg.wait_for_timeout(200)
        pg.locator('#legend [data-a=riskMetric][data-v=secession]').click(); pg.wait_for_timeout(200)
        ok_risk = pg.evaluate("CW.Map.riskMetric") == 'secession'
        pg.locator('.mode[data-v=influence]').click(); pg.wait_for_timeout(100)
        pg.evaluate("CW.UI.tab.files='gloss'; CW.UI.open('files')"); pg.wait_for_timeout(150)
        ok_gl = pg.locator('#pbody .card').count() >= 25
        pg.evaluate("CW.UI.tab.files='news'; CW.UI.open('files')"); pg.wait_for_timeout(150)
        ok_nf = pg.locator('#pbody [data-a=newsF]').count() == 3
        pg.evaluate("CW.UI.open('save')"); pg.wait_for_timeout(150)
        ok_st = pg.locator('#pbody input[data-c=stopRule]').count() == 8
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        check(tag + ' V0.8: öncelikler, tarih kıyası, eğilimler, neden penceresi, risk haritası, sözlük, haber filtresi, durma kuralları', ok_ov and ok_why and ok_risk and ok_gl and ok_nf and ok_st, '%s %s %s %s %s %s' % (ok_ov, ok_why, ok_risk, ok_gl, ok_nf, ok_st))
        # V0.8.4: erken uyarı — dosya kartı, öneriler, tahmini etki, erteleme, arşiv, bildirimden açılış
        r0 = pg.evaluate("(function(){var s=CW.UI.s,r=s.econ.reserves; s.econ.reserves=300; CW.Warn.month(s); s.econ.reserves=r; CW.UI.renderTop(); return !!s.warn.list['fin:fx'];})()")
        pg.evaluate("CW.UI.goLink('warn:fin:fx')"); pg.wait_for_timeout(250)
        card = pg.locator('#wc_fin_fx')
        ct = card.text_content() if card.count() == 1 else ''
        ok_w1 = r0 and 'Tahmini süre' in ct and 'Öneriler' in ct and 'Tahmin güveni' in ct and 'nedenleri' in ct
        ok_w2 = card.locator('[data-a=warnDo]').count() >= 1
        if card.locator('[data-a=warnImp]').count() > 0:
            card.locator('[data-a=warnImp]').first.click(); pg.wait_for_timeout(300)
            ok_w2 = ok_w2 and pg.locator('#wc_fin_fx .wimp').count() >= 1
        pg.locator('#wc_fin_fx [data-a=warnSnooze][data-v="6"]').click(); pg.wait_for_timeout(150)
        ok_w3 = pg.evaluate("CW.UI.s.warn.list['fin:fx'].st") == 'snooze'
        pg.evaluate("CW.Warn.restore(CW.UI.s,'fin:fx'); CW.UI.openWarn('fin:fx')"); pg.wait_for_timeout(150)
        pg.locator('#wc_fin_fx [data-a=warnArch]').click(); pg.wait_for_timeout(150)
        ok_w3 = ok_w3 and pg.evaluate("CW.UI.s.warn.list['fin:fx'].st") == 'arch'
        ok_w4 = pg.evaluate("CW.UI.s.notes.some(function(n){return n.kind==='warn' && n.link==='warn:fin:fx';})")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        check(tag + ' V0.8.4: erken uyarı kartı, öneriler ve tahmini etki, erteleme ve arşiv, bildirim bağlantısı', ok_w1 and ok_w2 and ok_w3 and ok_w4, '%s %s %s %s' % (ok_w1, ok_w2, ok_w3, ok_w4))
        # V0.8.5: Portre Paketi V2.0 — eşleştirme, ekranlar, lider değişimi, kurgusal karakterlerin kalıcı portresi, kayıt/yükleme
        mp = pg.evaluate("""(function(){var P=CW.Portrait,D=CW.DATA,s=CW.UI.s;
          var ch=D.characters.filter(function(c){return P.charId(s.chars[c.id]||c)===c.id;}).length;
          var us=D.usPool.filter(function(p){return P.usId(null,p.id,p.name)===p.id;}).length;
          var g=CW.Politics.genChar(JSON.parse(JSON.stringify(s)),'mil'); var a=P.charId(g), b=P.charId(JSON.parse(JSON.stringify(g)));
          var lead=Object.keys(s.countries).filter(function(id){return P.leaderId(s,id);}).length;
          return {ch:ch,nch:D.characters.length,us:us,nus:D.usPool.length,fict:a&&a===b&&P.FICT_POOL_V2.mil.indexOf(a)>=0,lead:lead,label:P.leaderId(s,'XXX')===null};})()""")
        ok_map = mp['ch'] == mp['nch'] and mp['us'] == mp['nus'] and mp['fict'] and mp['lead'] >= 10
        pg.evaluate("CW.UI.renderBottom()"); pg.wait_for_timeout(100)
        ok_cab = pg.locator('#bCabinet img.pt').count() >= 5
        pg.evaluate("CW.UI.side('country',{id:'USA'})"); pg.wait_for_timeout(200)
        src1 = pg.evaluate("(function(){var i=document.querySelector('#sbody img.pt');return i?i.src.slice(-40):''})()")
        pg.evaluate("(function(){var u=CW.UI.s.us; u._k=[u.pres,u.presName]; u.pres='kennedy'; u.presName='John F. Kennedy'; CW.UI.renderSide();})()"); pg.wait_for_timeout(150)
        src2 = pg.evaluate("(function(){var i=document.querySelector('#sbody img.pt');return i?i.src.slice(-40):''})()")
        pg.evaluate("(function(){var u=CW.UI.s.us; u.pres='fict999'; u.presName='Margaret Ellison (kurgusal)'; CW.UI.renderSide();})()"); pg.wait_for_timeout(150)
        src3 = pg.evaluate("(function(){var i=document.querySelector('#sbody img.pt');return i?i.src.slice(-40):''})()")
        pg.evaluate("(function(){var u=CW.UI.s.us; u.pres=u._k[0]; u.presName=u._k[1]; delete u._k; CW.UI.renderSide();})()")
        ok_us = src1 != '' and src2 != '' and src1 != src2 and src3 != '' and src3 != src2
        pg.evaluate("CW.UI.side('country',{id:'CHN'})"); pg.wait_for_timeout(150)
        ok_chn = pg.locator('#sbody img.pt').count() >= 1
        pg.evaluate("CW.UI.side('ussr')")
        pg.evaluate("(function(){var s=CW.UI.s;CW.Events.queue(s,'iran_coup');var d=s.decisions.filter(function(x){return x.ev==='iran_coup';})[0];if(d)CW.UI.decision(d.id);})()"); pg.wait_for_timeout(200)
        ok_ev = pg.locator('#modal .figs img.pt').count() >= 1 and 'Musaddık' in pg.evaluate("(document.querySelector('#modal .figs')||{}).textContent||''")
        pg.evaluate("(function(){var s=CW.UI.s;s.decisions=s.decisions.filter(function(x){return x.ev!=='iran_coup';});CW.UI.closeModal();})()")
        pg.evaluate("CW.UI.tab.files='notes'; CW.UI.open('files')"); pg.wait_for_timeout(150)
        ok_nt = pg.locator('#pbody .news.npt img.pt').count() >= 1
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        fsrc = pg.evaluate("""(function(){var s=CW.UI.s;var f=Object.values(s.chars).filter(function(c){return c.fict;})[0];if(!f){f=CW.Politics.genChar(s,'techno');}
          var a=CW.Portrait.char(s,f,30,36);var t=CW.Save.deserialize(CW.Save.serialize(s)).state;return [a===CW.Portrait.char(t,t.chars[f.id],30,36), a.indexOf('<img')===0];})()""")
        check(tag + ' V0.8.5: portre eşleştirme (44/44 karakter, 13/13 ABD), kabine, ABD lider değişimi, kurgusal başkan, Çin dosyası, olay kişileri, bildirim portreleri, kayıt/yükleme sonrası aynı kurgusal portre',
              ok_map and ok_cab and ok_us and ok_chn and ok_ev and ok_nt and fsrc[0] and fsrc[1], '%s kabine=%s abd=%s çin=%s olay=%s bildirim=%s kalıcı=%s' % (mp, ok_cab, ok_us, ok_chn, ok_ev, ok_nt, fsrc))
        # V0.8.7: beş yıllık plan ekranı — Temmuz 1955 taslağına kadar ilerle (taslak dosyası hariç kararlar varsayılanla)
        pv = pg.evaluate("""(function(){var s=CW.UI.s,g=0;while(!s.plan.draft&&g++<300&&s.phase==='play'){var k=0;while(s.decisions.length&&k++<40){var d=s.decisions.filter(function(x){return x.ev!=='plan_draft';})[0];if(!d)break;var r=CW.Events.choose(s,d.id,CW.Events.defaultIdx(s,d));if(!r.ok){var o=CW.Events.options(s,d),j=o.findIndex(function(x){return !x.why});if(j<0||!CW.Events.choose(s,d.id,j).ok)s.decisions=s.decisions.filter(function(x){return x!==d});}}CW.Turn.advance(s);}if(CW.UI.closeModal)CW.UI.closeModal();CW.UI.render();return [s.t,!!s.plan.draft,s.plan.cur?s.plan.cur.n:0];})()""")
        pg.evaluate("CW.UI.goLink('plan')"); pg.wait_for_timeout(300)
        txt = pg.evaluate("document.body.textContent")
        ok_p1 = pv[1] and 'Taslak: 6. beş yıllık plan' in txt and 'Gerçekleşen' in txt and pg.locator('[data-a=planAdopt]').count() == 1
        pg.locator('[data-a=planO][data-v=consumer]').click(); pg.wait_for_timeout(250)
        pg.locator('[data-a=planA][data-v="2"]').click(); pg.wait_for_timeout(250)
        pg.locator('[data-a=planAdopt]').click(); pg.wait_for_timeout(250)
        nx = pg.evaluate("(function(){var P=CW.UI.s.plan;return [P.next&&P.next.orient,P.next&&P.next.amb,CW.UI.s.decisions.some(function(d){return d.ev==='plan_draft'})];})()")
        ok_p2 = nx[0] == 'consumer' and nx[1] == 2 and not nx[2] and 'Onaylandı' in pg.evaluate("document.body.textContent")
        pg.evaluate("CW.UI.open('overview')"); pg.wait_for_timeout(250)
        ok_p3 = pg.locator('details.ovsec[data-k=plan]').count() == 1 and 'Ek: Beş yıllık planlar' in pg.evaluate("(function(){return CW.UI.bookChapters(CW.UI.s).map(function(c){return c[1]}).join('|')})()")
        check(tag + ' V0.8.7: beş yıllık plan ekranı (taslak, yönelim ve hedef seçimi, onay), Genel bakış özeti, kitap eki', ok_p1 and ok_p2 and ok_p3, '%s %s %s %s %s' % (pv, ok_p1, nx, ok_p2, ok_p3))
        # Gerçek kritik kararlar sonuçlanmadan arka plandaki ekonomi düğmesine tıklanamaz.
        # Kararlar silinmez; varsayılan geçerli seçenek gerçek UI işleyicisinden uygulanır.
        for pending_step in range(40):
            pending = pg.evaluate("""(function(){var s=CW.UI.s,d=s.decisions.filter(function(x){return x.critical;})[0];if(!d)return null;CW.UI.decision(d.id);return {id:d.id,idx:CW.Events.defaultIdx(s,d)};})()""")
            if pending is None:
                close_button = pg.locator('#modal.open [data-a=closeModal]')
                if close_button.count(): close_button.click()
                assert pg.locator('#modal.open').count() == 0, 'Karar penceresi geçerli kapanış olmadan açık kaldı'
                break
            pg.locator('#modal .opt[data-id="%s"][data-v="%s"]' % (pending['id'], pending['idx'])).click()
            pg.wait_for_timeout(150)
            assert not pg.evaluate("(function(id){return CW.UI.s.decisions.some(function(d){return d.id===id;});})", pending['id']), 'Kritik karar uygulanamadı: ' + pending['id']
        else:
            raise AssertionError('Kritik karar döngüsü 40 adımda sonuçlanmadı')
        # V0.9.2: yalnız kopya durum üzerinde gerçek panel üreticileri; oyun durumu değiştirilmez.
        audit = pg.evaluate("""(function(){var U=CW.UI,s=CW.deep(U.s),old=U.tab.eco;try{
          s.econ.debt=[{id:'TEST_BORC',kind:'dom',lender:'Kurgusal UI borcu',principal:10,rate:0.03,left:120}];s.econ.domDebt=10;s.econ.treasury=0;
          U.tab.eco='debt';var low=U.P.economy(s).html,node=document.createElement('div');node.innerHTML=low;
          var blocked=node.querySelector('[data-a=repay]').disabled;s.econ.treasury=10;node.innerHTML=U.P.economy(s).html;
          var paid=!node.querySelector('[data-a=repay]').disabled;
          var g=CW.KGB.init(s);g.spent=10;g.spendHist=[{t:s.t-2,amount:10},{t:s.t-1,amount:40},{t:s.t,amount:10}];
          var k=U.kgbPolicyBlock(s);U.tab.eco='sum';var total=U.P.economy(s).html;
          return [blocked&&paid&&low.indexOf('piyasa tasarruf kapasitesi')>=0&&low.indexOf('hazineden tam anapara')>=0,
            k.indexOf('Son ay toplam harcama')>=0&&k.indexOf('Üç aylık ortalama')>=0&&k.indexOf(CW.fmt(20,1)+' mn $/ay')>=0&&total.indexOf('Birlik toplamı')>=0&&total.indexOf('Kişi başı reel gelir')>=0];
        }finally{U.tab.eco=old;}})()""")
        check(tag + ' V0.9.2: borç ödemesi kaynak nedeni ve piyasa kapasitesi görünür', audit[0])
        check(tag + ' V0.9.2: KGB gerçek ortalama ve Birlik toplam kapsamı görünür', audit[1])
        # V0.8.8: Prezidyum hedefleri, seçenek karşılaştırması, oynanış günlüğü, sayfa içi onay
        pg.evaluate("(function(){var s=CW.UI.s;CW.UI.s.presidium.forEach(function(id){var c=s.chars[id];if(c&&c.goal)c.goal.since=-99;});CW.UI.tab.pol='pres';CW.UI.open('politics');})()"); pg.wait_for_timeout(300)
        t8 = pg.evaluate("document.body.textContent")
        ok_q1 = 'Kişisel hedef' in t8 and any(x in t8 for x in ['Liderliğe oynuyor', 'Kurumunu büyütmek istiyor', 'Kariyerini korumak istiyor', 'Onurlu emekliliği bekliyor', 'Rakibini düşürmek istiyor'])
        pg.evaluate("(function(){CW.UI.ecoCmp=null;CW.UI.tab.eco='brief';CW.UI.open('economy');})()"); pg.wait_for_timeout(300)
        nb8 = pg.locator('[data-a=ecoCmp]').count()
        if nb8: pg.locator('[data-a=ecoCmp]').first.click(); pg.wait_for_timeout(600)
        ok_q2 = nb8 == 1 and 'Seçenekler yan yana: 2 yıl sonra' in pg.evaluate("document.body.textContent") and 'Hiçbir şey yapmazsak' in pg.evaluate("document.body.textContent")
        # V0.12: gündemin ilk önerisi bir yasaysa satır yasa ekranını açar
        g12 = pg.evaluate("""(function(){var U=CW.UI,s=U.s,E=CW.Economy,old=E.brief;E.brief=function(){return {main:{text:'Büyüme yavaşladı'},options:[{id:'law:planning:1',nav:'laws',name:'Yasa öner: deneme (Merkez Komitesi desteği %50, 9 ay)'}],problems:[],lines:[]}};var d=s.decisions;s.decisions=[];
          try{U.renderBottom();}finally{E.brief=old;s.decisions=d;}var el=document.querySelector('#bAgenda [data-a=goLink][data-v=laws]');if(!el)return [0];var t=el.textContent;el.click();var r=[1,t.indexOf('9 ay')>0,U.cur&&U.cur.id==='politics',U.tab.pol];U.renderBottom();return r;})()""")
        check(tag + ' V0.12: gündemdeki yasa önerisi yasa ekranını açar', g12 == [1, True, True, 'laws'], str(g12))
        # V0.12: süren kriz gündemde satır olarak durur, tıklayınca dosyası açılır
        g14 = pg.evaluate("""(function(){var U=CW.UI,o=U.s,s=CW.deep(o);U.s=s;s.decisions=[];s.crisis=null;CW.Military.crisisCheck(s,'berlin');s.decisions=[];CW.Military.crisisAct(s,'hold');CW.Military.crisisAsk(s);U.renderBottom();var el=document.querySelector('#agCrisis'),r=[!!el,!!el&&el.textContent.indexOf('Tutumu koru')>0];
          if(el)el.click();r.push(s.decisions.length===1&&document.body.textContent.indexOf('Nükleer kriz: karar anı')>=0);U.closeModal();U.s=o;U.renderTop();U.renderBottom();return r;})()""")
        check(tag + ' V0.12: süren kriz gündemde durur ve dosyası açılır', g14 == [True, True, True], str(g14))
        # V0.12: liderin hedefi kadro kartında ve devir özetinde görünür
        g13 = pg.evaluate("""(function(){var U=CW.UI,s=U.s,k=s.lgoal;if(!k||k.id!==s.leaderId||k.st!=='on')CW.LeadGoal.start(s);var v=CW.LeadGoal.view(s);U.tab.pol='pres';U.open('politics');var c=document.createElement('div');c.innerHTML=U.cadreBlock(s);var a=c.querySelector('#goalLine'),d=s.devir;
          var r=[!!v,!!a&&a.textContent.indexOf(v.line)>0];U.handoverScene({id:s.leaderId,prev:'Deneme'});var g=document.querySelector('#goalScene');r.push(!!g&&g.textContent.indexOf(v.name)>0);U.sceneClose();return r;})()""")
        check(tag + ' V0.12: liderin hedefi kartta ve devir özetinde yazar', g13 == [True, True, True], str(g13))
        pg.evaluate("CW.UI.open('save')"); pg.wait_for_timeout(300)
        ok_q3 = pg.locator('[data-a=plogCopy]').count() == 1 and pg.locator('[data-a=plogSend]').count() == 1 and 'Oynanış günlüğü' in pg.evaluate("document.body.textContent")
        pg.locator('[data-a=plogToggle]').click(); pg.wait_for_timeout(200)
        off8 = pg.evaluate("CW.UI.s.plog.on"); pg.locator('[data-a=plogToggle]').click(); pg.wait_for_timeout(200)
        on8 = pg.evaluate("CW.UI.s.plog.on")
        pg.evaluate("(function(){var s=CW.UI.s;s.decisions=s.decisions.filter(function(d){return !d.critical;});CW.UI.render();})()"); pg.wait_for_timeout(200)
        pg.locator('[data-a=retire]').click(); pg.wait_for_timeout(250)
        ask1 = pg.locator('#ask.open').count() == 1 and pg.evaluate("CW.UI.s.phase") == 'play'
        pg.locator('#askNo').click(); pg.wait_for_timeout(200)
        ask2 = pg.locator('#ask.open').count() == 0 and pg.evaluate("CW.UI.s.phase") == 'play'
        check(tag + ' V0.8.8: Prezidyum kişisel hedefleri, seçenekleri yan yana karşılaştırma, oynanış günlüğü (aç/kapat), sayfa içi onay (Vazgeç)', ok_q1 and ok_q2 and ok_q3 and off8 is False and on8 is True and ask1 and ask2, '%s %s(%s) %s %s %s %s %s' % (ok_q1, ok_q2, nb8, ok_q3, off8, on8, ask1, ask2))
        # V0.8.6: tarih kitabı (sol menüden), bölümler, indirilecek HTML, gönüllü son ve devam
        pg.locator('#nav [data-a=book]').click(); pg.wait_for_timeout(250)
        nb = pg.locator('#book .mnav button').count()
        ok_b1 = pg.locator('#book.open').count() == 1 and nb >= 5 and 'Tarihin hükmü' in pg.evaluate("document.querySelector('#book article').textContent")
        pg.locator('#book .mnav button').nth(1).click(); pg.wait_for_timeout(150)
        ok_b2 = pg.locator('#book article .lghead').count() == 1 and 'Dönemin sayıları' in pg.evaluate("document.querySelector('#book article').textContent")
        bh = pg.evaluate("(function(){var h=CW.UI.bookHTML(CW.UI.s);return [h.length, h.indexOf('http')<0 || h.indexOf('http://www.w3.org')>=0, /<section>/.test(h)];})()")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        ok_b3 = pg.locator('#book.open').count() == 0
        pg.evaluate("(function(){var s=CW.UI.s;s.decisions=s.decisions.filter(function(d){return !d.critical;});CW.UI.closeModal();var r=CW.Legacy.retire(s);CW.UI.res(r);CW.UI.endScreen();})()"); pg.wait_for_timeout(250)
        ok_b4 = pg.locator('#end.open [data-a=book]').count() == 1 and 'Tarihin hükmü' in pg.evaluate("document.getElementById('end').textContent")
        pg.locator('#end [data-a=book]').click(); pg.wait_for_timeout(200)
        ok_b5 = pg.locator('#book.open').count() == 1 and 'Kampanya burada kapandı' in pg.evaluate("(function(){CW.UI.book('sonsoz');return document.querySelector('#book article').textContent;})()")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        pg.locator('#end [data-a=continue]').click(); pg.wait_for_timeout(200)
        ok_b6 = pg.evaluate("CW.UI.s.phase") == 'play' and pg.locator('#end.open').count() == 0
        check(tag + ' V0.8.6: tarih kitabı (menü, bölümler, Esc), indirilebilir tek dosya, gönüllü son, son ekranında karne ve kitap, devam', ok_b1 and ok_b2 and ok_b3 and bh[0] > 2000 and bh[2] and ok_b4 and ok_b5 and ok_b6, '%s %s %s %s %s %s %s' % (nb, ok_b1, ok_b2, ok_b3, bh, ok_b4, ok_b5) + ' devam=%s' % ok_b6)
        # Kayıt ve yükleme
        pg.locator('.nav[data-v=save]').click(); pg.wait_for_timeout(100)
        if pg.locator('#panel.open').count() == 0: pg.locator('.nav[data-v=save]').click(); pg.wait_for_timeout(100)
        pg.locator('#pbody .btn', has_text='Kaydet').first.click(); pg.wait_for_timeout(200)
        h0 = pg.evaluate("CW.Save.hash(CW.UI.s)")
        pg.locator('#pbody .btn', has_text='Yükle').first.click(); pg.wait_for_timeout(300)
        h1 = pg.evaluate("CW.Save.hash(CW.UI.s)")
        check(tag + ' tarayıcı yuvasına kayıt/yükleme aynı durumu verir', h0 == h1)
        # V0.10.4: büyük an sahneleri — her sahne sığar, fotoğraf gömülüdür, yılda bir gelir, dosya üstüne binmez, ayardan kapanır
        pg.evaluate("(function(){var U=CW.UI,s=U.s;s.decisions=[];U.closeModal();U.sceneClose();document.getElementById('review').hidden=true;s.mom={d:{},q:[],y:0};})()")
        shot_dir = os.path.join(os.path.dirname(__file__), '..', 'validation'); os.makedirs(shot_dir, exist_ok=True)
        SC = [('uydu', '', 54, 0, 0), ('insanli', '', 97, 1, 0), ('ay', '', 144, 0, 0), ('istasyon', '', 220, 1, 1), ('kuyruk', 'ms_noshort', 240, 0, 0), ('pc50', 'ms_pc50', 260, 0, 1), ('pc75', 'ms_pc75', 330, 1, 0), ('pc100', 'ms_pc100', 420, 0, 0), ('bati', 'FRA', 280, 0, 0), ('cin', 'ms_china', 143, 0, 0), ('nuke', 'ms_nukepar', 300, 0, 0), ('arms', 'ms_arms3', 400, 1, 0), ('birlik', 'ms_1991', 467, 1, 0)]
        bad_sc = []
        for (i_, v_, t_, c_, l_) in SC:
            pg.evaluate("(function(a){CW.UI.momentScene({id:a[0],v:a[1],t:a[2],cool:a[3],low:a[4],ten:50});})(%s)" % json.dumps([i_, v_, t_, c_, l_])); pg.wait_for_timeout(180)
            r_ = pg.evaluate("""(function(){var q=function(x){return document.querySelector('#scene '+x);},p=q('.mpaper'),h=q('.mhead'),im=q('.mphoto img'),f=q('.mbot'),g=q('.mgo').getBoundingClientRect(),m=q('.mscene');
              return {ok:p.scrollHeight<=p.clientHeight+1&&h.scrollWidth<=h.clientWidth+1&&m.scrollWidth<=m.clientWidth+1&&m.scrollHeight<=m.clientHeight+1&&g.bottom<=innerHeight&&g.right<=innerWidth&&im.naturalWidth===960&&im.src.indexOf('data:image/webp')===0, fs:parseFloat(getComputedStyle(h).fontSize), bf:parseFloat(getComputedStyle(p).fontSize), iw:im.naturalWidth, ph:[p.scrollHeight,p.clientHeight]};})()""")
            if not r_['ok'] or r_['fs'] < 24 or r_['bf'] < 12.5: bad_sc.append(i_ + ' ' + json.dumps(r_))
            pg.screenshot(path=os.path.join(shot_dir, 'sahne-%s-%s.png' % (i_, tag)))
        check(tag + ' V0.10.4: 13 büyük an sahnesi taşmadan sığar, fotoğraf gömülü', not bad_sc, '; '.join(bad_sc[:3]))
        pg.locator('#scene .mgo').click(); pg.wait_for_timeout(100)
        ok_m1 = pg.locator('#scene.open').count() == 0
        pg.evaluate("(function(){CW.MOMENT_IMG.ay='data:image/webp;base64,AAAA';CW.UI.momentScene({id:'ay',v:'',t:144,cool:0,low:0});})()"); pg.wait_for_timeout(250)
        ok_m2 = pg.locator('#scene .mscene.noimg').count() == 1 and not pg.locator('#scene .mphoto').is_visible() and pg.locator('#scene .mhead').is_visible()
        pg.screenshot(path=os.path.join(shot_dir, 'sahne-resimsiz-%s.png' % tag)); pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        r_ = pg.evaluate("""(function(){var U=CW.UI,s=U.s,o=[],on=function(){var e=document.getElementById('scene');return e.classList.contains('open')&&e.classList.contains('mom');};
          var t0=s.t,q=function(){s.mom={d:{},q:[{id:'uydu',t:t0,v:'',cool:0,low:0},{id:'insanli',t:t0,v:'',cool:0,low:0}],y:0};}; q();
          document.getElementById('modal').classList.add('open'); U.runHooks('postAdvance',{}); o.push(!on()&&s.mom.q.length===2); document.getElementById('modal').classList.remove('open');
          U.runHooks('postAdvance',{}); o.push(on()&&s.mom.q.length===1); U.sceneClose(); U.runHooks('postAdvance',{}); o.push(!on()&&s.mom.q.length===1);
          s.t+=12; U.runHooks('postAdvance',{}); o.push(on()&&s.mom.q.length===0); U.sceneClose(); q(); s.mom.y=0; U.showMoments=false; U.runHooks('postAdvance',{}); o.push(!on()&&s.mom.q.length===0); U.showMoments=true; s.t=t0; s.mom={d:{},q:[],y:0}; return o;})()""")
        check(tag + ' V0.10.4: tek tıkla geçilir, resimsiz açılır, dosya üstüne binmez, yılda bir gelir, ertelenen gelecek yıl gelir, ayardan kapanır', ok_m1 and ok_m2 and all(r_), str([ok_m1, ok_m2] + r_))
        pg.evaluate("CW.UI.open('overview')"); pg.wait_for_timeout(150); pg.evaluate("CW.UI.tab.ov='state';CW.UI.render()"); pg.wait_for_timeout(150)
        so = pg.evaluate("(function(){var a=[].slice.call(document.querySelectorAll('#pbody .soon'));if(a[0])a[0].scrollIntoView({block:'center'});return a.map(function(x){return x.textContent;});})()"); pg.wait_for_timeout(100)
        pg.screenshot(path=os.path.join(shot_dir, 'yaklasanlar-%s.png' % tag))
        ec = pg.evaluate("CW.UI.welfareBlock(CW.UI.s)")
        check(tag + ' V0.10.4: yaklaşan üç başarı ve ekonomi panelinde rafların sade dili', len(so) == 3 and 'Raflar %' in ec and 'dolu' in ec, ' | '.join(so)[:300])
        pg.evaluate("CW.UI.close()")
        # V0.11.1 (A): emir, paket, kuruluş, taslak satırı, önemliye kadar
        pg.evaluate("(function(){var U=CW.UI;U.closeModal();U.tab.dip='orders';U.ordF.ids={};U.open('diplomacy');})()"); pg.wait_for_timeout(120)
        pg.locator('#pbody [data-c=ordSel]').first.check(); pg.locator('[data-a=ordStart]').click(); pg.wait_for_timeout(150)
        n_o = pg.evaluate("CW.Orders.list(CW.UI.s).length"); has_o = 'Süren emirler' in pg.evaluate("document.getElementById('pbody').textContent")
        pg.screenshot(path=os.path.join(shot_dir, 'emirler-%s.png' % tag))
        check(tag + ' V0.11.1: yakınlaşma emri listeden verilir ve listelenir', n_o == 1 and has_o, str(n_o))
        pg.locator('#pbody .tab', has_text='Paketler').click(); pg.wait_for_timeout(120); pg.locator('[data-a=packAll]').click(); pg.wait_for_timeout(100); n_t = pg.evaluate("CW.UI.s.treaties.length")
        pg.screenshot(path=os.path.join(shot_dir, 'paketler-%s.png' % tag)); pg.locator('[data-a=packOffer]').click(); pg.wait_for_timeout(200)
        if pg.locator('#askYes').count(): pg.locator('#askYes').click(); pg.wait_for_timeout(200) # açık %3'ü aşıyorsa onay ister
        check(tag + ' V0.11.1: paket kabul edecek ülkelere tek tuşla imzalanır', pg.evaluate("CW.UI.s.treaties.length") > n_t + 1)
        pg.locator('#pbody .tab', has_text='Kuruluşlar').click(); pg.wait_for_timeout(120); pg.locator('[data-a=orgToggle]').first.click(); pg.wait_for_timeout(100)
        pg.screenshot(path=os.path.join(shot_dir, 'kuruluslar-%s.png' % tag)); check(tag + ' V0.11.1: kuruluş ekranı davet cevabını ve sebebini gösterir', pg.locator('#pbody .pick tr').count() > 3 and 'Sebebi' in pg.evaluate("document.querySelector('#pbody .pick').textContent"))
        pg.evaluate("(function(){var U=CW.UI;U.draft=null;U.draftBy={};U.tab.dos='neg';U.side('country',{id:'IND'});})()"); pg.wait_for_timeout(150); tp_ = pg.locator('#sbody [data-a=topic]:not([disabled])')
        tp_.first.click(); pg.wait_for_timeout(100); bir = pg.locator('#sbody [data-a=topic]', has_text='Eklendi').count(); bar = pg.evaluate("(function(){var b=document.querySelector('#sbody .dtray'),r=b.getBoundingClientRect(),k=[].slice.call(b.querySelectorAll('button')).pop().getBoundingClientRect();return [b.textContent,k.bottom<=r.bottom+1,r.bottom<=innerHeight];})()"); acik = pg.locator('#panel.open').count()
        pg.screenshot(path=os.path.join(shot_dir, 'taslak-%s.png' % tag)); pg.locator('#sbody [data-a=topic]', has_text='Eklendi').first.click(); pg.wait_for_timeout(100)
        check(tag + ' V0.11.1: Ekle ekranı değiştirmez, taslak satırı görünür, ikinci tıklama çıkarır', bir == 1 and acik == 0 and '1 madde' in bar[0] and ('Bütçe bedeli' in bar[0] or 'yükü yok' in bar[0]) and bar[1] and bar[2] and pg.locator('#sbody [data-a=topic]', has_text='Eklendi').count() == 0, str(bar))
        t0 = pg.evaluate("CW.UI.s.t"); pg.locator('#runBtn').click(); pg.wait_for_timeout(6000); un = pg.evaluate("[!!CW.UI.until, CW.UI.s.t, document.getElementById('modal').classList.contains('open') || !document.getElementById('review').hidden || document.getElementById('scene').classList.contains('open')]")
        if un[0]: pg.locator('#runBtn').click()
        check(tag + ' V0.11.1: önemliye kadar ilerler, durunca sebebini gösterir', un[0] or (un[2] and un[1] >= t0), str([t0] + un)); pg.evaluate("CW.UI.sceneClose()"); answer(); pg.evaluate("CW.UI.closeModal()")
        # V0.11.2: eksik yoksa kart yok; kalıcı eksikte tek kart, en çok üç çözüm, tek tuş çalışır
        mk = pg.evaluate("""() => { const U = CW.UI, s = U.s, Z = s.econ.res, m = Z && Z.metal, eski = m && JSON.stringify(m); if (!m) return ['', '', 0, 0, 0]; const ac = () => { U.close(); U.tab.eco = 'brief'; U.open('economy'); return document.querySelectorAll('#panel .needcard'); };
          m.m = 0; m.g = 0; if (Z.grain) Z.grain.m = 0; if (Z.uran) Z.uran.m = 0; const yok = ac().length; Object.assign(m, { g: 0.15, m: 14, need: 3, own: 2, im: 0.3, buy: 0.2 }); const v = ac(), t = v.length ? v[0].innerText : ''; const b = v.length ? v[0].querySelectorAll('.needfix button').length : 0; const r = v.length ? v[0].getBoundingClientRect().right <= document.documentElement.clientWidth + 1 : false; window.__metal = eski; return [yok, t, v.length, b, r]; }""")
        pg.screenshot(path=os.path.join(shot_dir, 'maleksigi-%s.png' % tag))
        check(tag + ' V0.11.2: eksik yoksa kart yok; varsa tek kart, neden, etki, bedel, süre ve en çok üç çözüm', mk[0] == 0 and mk[2] == 1 and 1 <= mk[3] <= 3 and mk[4] and all(x in mk[1] for x in ['Metal', 'karşılanamıyor', 'puan', 'Bedel', 'Süre', 'kapatır']), str(mk)[:500])
        nk = pg.evaluate("""() => { const s = CW.UI.s, n = CW.Loop.running(s).length, b = document.querySelector('#panel .needfix button:not([disabled])'); if (!b) return [n, n, 'düğme kapalı']; b.click(); const d = CW.Loop.running(s).length; const i = CW.Loop.running(s).filter(x => !x.id)[0], U = CW.UI; s.econ.res.metal.g = 0.15; if (i) i.late = 5.3; U.closeModal(); U.close(); { const kz = s.econ.treasury, kn = s.econ.res.metal.need, km = s.econ.res.metal.m; s.econ.treasury = 0; s.econ.res.metal.need += 1; s.econ.res.metal.m = 20; const bl = s.econ.budget.bal; s.econ.budget.bal = -1; window.__kasa = U.needBlock(s); s.econ.treasury = kz; s.econ.budget.bal = bl; s.econ.res.metal.need = kn; s.econ.res.metal.m = km; } U.tab.eco = 'proj'; U.open('economy'); window.__gec = document.querySelector('#pbody').innerText; if (i) i.late = 0; Object.assign(s.econ.res.metal, JSON.parse(window.__metal)); return [n, d, '']; }""")
        kt = pg.evaluate('window.__kasa || ""'); check(tag + ' V0.11.2: kart maden büyüklüğünü ve kasa uyarısını yazar', 'Kasa yetmiyor' in kt and 'katı)' in kt, kt[:400])
        gt = pg.evaluate('window.__gec || ""'); check(tag + ' V0.11.2: yatırım listesi gecikmeyi, yeni yatırım gecikmeli süresini yazar', '5 ay gecikti: metal yetmiyor' in gt and 'ay gecikmeyle: metal yetmiyor' in gt, gt[:300])
        check(tag + ' V0.11.2: karttaki tek tuş yatırımı başlatır', nk[1] == nk[0] + 1, str(nk)); pg.evaluate("CW.UI.closeModal()"); pg.evaluate("CW.UI.close()")
        # V0.11.1 (B-D): yatırım kartı, bütçe ayrımı, yardım dökümü, bedel satırı, derinlik, açık kaydırıcılar, boş seçimler
        pg.evaluate("(function(){var U=CW.UI,s=U.s,L=CW.Loop;U.stopAuto&&U.stopAuto();L.start(s,'factory');L.start(s,'oilfield');CW.Economy.computeBudget(s);U.draft=null;U.side('country',{id:'SU'});U.tab.eco='bud';U.open('economy');})()"); pg.wait_for_timeout(150)
        bt = pg.evaluate("[(document.querySelector('#pbody .split')||{}).textContent||'', !!document.querySelector('#pbody details.aidt'), ['emission','rate'].every(function(k){var e=document.querySelector('#pbody input[type=range][data-k='+k+']')||[].slice.call(document.querySelectorAll('#pbody input[type=range]')).filter(function(x){return Object.keys(x.dataset).some(function(d){return x.dataset[d]===k})})[0];return !!e&&e.offsetParent!==null&&!e.closest('details:not([open])')})]")
        by = pg.evaluate("(function(){var U=CW.UI,s=U.s,D=CW.Diplomacy,K=s.countries.IND,e=(document.querySelector('#pbody .ending')||{}).textContent||'';D.sign(s,{parties:['SU','IND'],clauses:[{type:'aid',from:'SU',to:'IND',amt:4000}],months:10,name:'k1'},null,1);U.close();U.open('economy');var e2=(document.querySelector('#pbody .ending')||{}).textContent||'';CW.Events.addDecision(s,{kind:'proposal',title:'k2',text:'',prop:{parties:['SU','IND'],clauses:[{type:'aid',from:'SU',to:'IND',amt:1000}],months:60,proposer:'IND',from:'IND',kind:'aid',name:'k2'},deadline:s.t+3,critical:false,cat:'diplomacy'});var d=s.decisions[s.decisions.length-1];U.decision(d.id);var w=(document.querySelector('#modal .warnline')||{}).textContent||'';s.decisions.pop();s.treaties.pop();U.closeModal();U.tab.files='dec';U.open('files');var q=document.querySelector('#pbody select[data-c=ruleOpt]'),v=q&&q.value,c=document.querySelector('#pbody input[data-c=ruleSet][data-v=renew]');if(c){c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}var i1=(CW.Rules.get(s,'renew')||{}).i;q=document.querySelector('#pbody select[data-c=ruleOpt]');if(q){q.value='0';q.dispatchEvent(new Event('change',{bubbles:true}))}var i0=(CW.Rules.get(s,'renew')||{}).i;CW.Rules.set(s,'renew',false);U.tab.eco='bud';U.open('economy');return [e,e2,w,v,i1,i0]})()")
        check(tag + ' V0.11.1: bitecek yardımlar, kesinti uyarısı ve uzatma kuralının seçimi', 'Bitecek yardımlar' in by[0] and 'Hindistan' in by[1] and 'Yardım kesintisi' in by[2] and '−' in by[2] and by[3] == '1' and by[4] == 1 and by[5] == 0, str(by)[:600])
        pg.screenshot(path=os.path.join(shot_dir, 'butce-%s.png' % tag)); check(tag + ' V0.11.1: bütçede kalıcı denge, geçici yük ve son bitiş ayrı; para basma ve faiz açıkta', 'Kalıcı denge' in bt[0] and 'geçici yük' in bt[0].lower() and 'bitiyor' in bt[0] and bt[2], str(bt)[:300])
        dp = pg.evaluate("(function(){var U=CW.UI,D=CW.Diplomacy,s=U.s,d={parties:['SU','IND'],clauses:[{type:'aid',from:'SU',to:'IND',amt:100}]};return [U.costLine(s,d),U.depthBlock(s,s.countries.IND),U.aidTable(s)]})()")
        check(tag + ' V0.11.1: imzadan önce yıllık bedel, ilişkinin derinliği ve eksikleri yazar', '₽' in dp[0] and 'yıl' in dp[0] and 'Anlaşmalar' in dp[1] and 'Eksik' in dp[1], str(dp)[:300])
        pg.evaluate("(function(){var U=CW.UI;U.close();U.s.decisions=[];U.s.loop.inv.forEach(function(i){if(i.st!=='on')i.left=0.01});U.until=null;U.advance();U.closeModal();U.sceneClose&&U.sceneClose();})()"); pg.wait_for_timeout(300)
        yk = pg.evaluate("[document.getElementById('review').hidden,document.getElementById('review').textContent]"); pg.screenshot(path=os.path.join(shot_dir, 'yatirim-karti-%s.png' % tag))
        check(tag + ' V0.11.1: biten yatırımlar tek kartta, getiri ve işe yaraması yazar', not yk[0] and ('yatırım bitti' in yk[1] or 'Biten yatırımlar' in yk[1]) and yk[1].count('Neye yaradı') >= 2, str(yk)[:900])
        pg.evaluate("(function(){var U=CW.UI;document.getElementById('review').hidden=true;U.closeModal();U.ordF.ids={IND:1};U.tab.dip='orders';U.open('diplomacy');})()"); pg.wait_for_timeout(150)
        bos = pg.evaluate("document.querySelectorAll('#pbody [data-c=ordSel]:checked').length"); pg.locator('#pbody .tab', has_text='Paketler').click(); pg.wait_for_timeout(120); bos2 = pg.evaluate("document.querySelectorAll('#pbody input[type=checkbox]:checked').length")
        check(tag + ' V0.11.1: emir ve paket ekranı seçimsiz başlar', bos == 0 and bos2 == 0, '%s %s' % (bos, bos2)); pg.evaluate("CW.UI.close()")
        nd = pg.evaluate("(function(){var U=CW.UI,s=U.s;U.side('country',{id:'EGY'});var a=document.querySelectorAll('.needline').length,t=(document.querySelector('.needline')||{}).textContent||'';U.side('country',{id:'POL'});var p=document.querySelectorAll('.needline').length;U.closeSide&&U.closeSide();return [a,t,p];})()")
        check(tag + ' V0.11.2: ülke ekranında kim kime muhtaç satırı var, uyduda yok', nd[0] == 1 and nd[1].startswith('Mısır') and nd[2] == 0, nd[1][:120])
        bl = pg.evaluate("(function(){var U=CW.UI;U.side('country',{id:'EGY'});var a=[document.querySelectorAll('.sizeline').length,document.querySelectorAll('.rivline').length,(document.querySelector('.sizeline')||{}).textContent||''];U.closeSide&&U.closeSide();return a;})()")
        check(tag + ' V0.11.5: ülke ekranında büyüklük ve rakip en çok birer satır', bl[0] <= 1 and bl[1] == 1, str(bl)[:200])
        # Otomatik oynatma birkaç ay
        pg.locator('#autoBtn').click(); pg.wait_for_timeout(4500); answer(); pg.locator('#autoBtn').click()
        t = pg.evaluate("CW.UI.s.t")
        check(tag + ' otomatik ilerleme çalışır ve durdurulur', t >= 2, 'ay ' + str(t))
        pg.screenshot(path=os.path.join(os.path.dirname(__file__), 'ui-%s.png' % tag))
        check(tag + ' JavaScript hatası yok', not errs, '; '.join(errs[:3]))
        check(tag + ' V0.8.5: çevrimdışı — dosya dışı ağ isteği yok', not netreq, '; '.join(netreq[:3]))
        b.close()

run(1366, 768)
run(1920, 1080)
txt = '\n'.join(r[0].ljust(6) + ' ' + r[1] + (' — ' + r[2] if r[2] else '') for r in results)
ok = sum(1 for r in results if r[0] == 'GEÇTİ')
txt += '\n\nToplam: %d geçti, %d kaldı\n' % (ok, len(results) - ok)
print(txt)
open(os.path.join(os.path.dirname(__file__), 'ui-results.txt'), 'w', encoding='utf-8').write(txt)
sys.exit(0 if ok == len(results) else 1)
