# V0.12.1 ekranları gerçek tarayıcıda: python3 tests/ui-v0121.py dist/soguk-savas.html <1366x768|1920x1080> [görüntü klasörü]
# Güç merkezi kartı ve haritası, makine satırı, büyük ulusal işler, yaşam standardı, geç dönem dosyaları; JS hatası ve yatay taşma aranır.
import sys, os
from pathlib import Path
from playwright.sync_api import sync_playwright
path = os.path.abspath(sys.argv[1]); W, H = [int(x) for x in sys.argv[2].split('x')]; out = sys.argv[3] if len(sys.argv) > 3 else None; bad = 0
KUR = """(()=>{const s=CW.UI.s,id='CHN',c=s.countries[id];s.decisions=[];s.crisis=null;s.t=12*54;s.econ.reserves=60000;s.econ.treasury=50;s.sci.lvl.computing=5;s.sci.us.computing=6.5;
c.gdp=s.us.gdp*1.6;c.sov=0.85;c.mil=90;c.suStatus='ally';c.flags.stSince=0;s.rel[id].SU.trust=80;s.rpow&&delete s.rpow.sc[id];
Object.keys(s.countries).filter(b=>s.countries[b].region==='asia'&&b!==id&&s.rel[b]).slice(0,6).forEach(b=>{const r=CW.Ties.ensure(s,b,id);if(r)r.tr=[60,60];});
for(let i=0;i<40&&!CW.Pole.cur(s);i++){s.t++;CW.Pole.month(s);}s.decisions=[];if(CW.Pole.cur(s)){CW.Pole.setPath(s,'share');['MMR','IDN','PAK'].forEach(x=>{CW.Pole.cur(s).al[x]={v:100,t:s.t,on:s.t};});}
const I=s.countries.IND;I.suStatus='strategic';I.loansFromSU=3;I.stab=0.3;s.rel.IND.SU.trust=45;for(let i=0;i<60;i++)CW.Mach.month&&CW.Mach.month(s);
CW.Grand.start(s,'net');CW.Grand.start(s,'sib');s.mapDirty=true;CW.UI.closeModal&&CW.UI.closeModal();CW.UI.render();return !!CW.Pole.cur(s)&&CW.Grand.running(s).length;})()"""
def check(name, ok, info=''):
    global bad; bad += 0 if ok else 1; print(('GEÇTİ' if ok else 'KALDI') + '  %dx%d ' % (W, H) + name + ('  — ' + str(info) if info != '' else ''))
with sync_playwright() as p:
    b = p.chromium.launch(args=["--enable-unsafe-swiftshader"]); pg = b.new_page(viewport={'width': W, 'height': H}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(Path(path).as_uri()); pg.wait_for_timeout(300); pg.locator('#seedIn').fill('1953'); pg.locator('button', has_text='Yönetimi devral').click(); pg.wait_for_timeout(400)
    for i in range(8):
        if pg.locator('#modal.open').count() == 0: break
        pg.locator('#modal .opt:not([disabled])').first.click(); pg.wait_for_timeout(200)
    check('kurulum: güç merkezi doğdu, iki büyük iş sürüyor', pg.evaluate(KUR) == 2)
    shot = lambda n: pg.screenshot(path='%s/%dx%d-%s.png' % (out, W, H, n)) if out else None
    tas = "(q)=>{const e=document.querySelector(q);if(!e)return 'yok';return e.scrollWidth-e.clientWidth}"
    TXT = lambda q: pg.evaluate("(q)=>{const e=document.querySelector(q);return e?e.textContent:''}", q)
    def ekran(ad, js, q, kelimeler):
        pg.evaluate(js); pg.wait_for_timeout(300); t = TXT(q); x = pg.evaluate(tas, q); eksik = [k for k in kelimeler if k not in t]
        check(ad, not eksik and x != 'yok' and x <= 2 and 'undefined' not in t and 'NaN' not in t, 'eksik %s, taşma %s' % (eksik, x) if eksik or x == 'yok' or x > 2 else ''); shot(ad.split(':')[0].replace(' ', '-'))
    ekran('yatirimlar: büyük ulusal işler', "CW.UI.tab.eco='proj';CW.UI.open('economy')", '#pbody', ['Ulusal bilgisayar ağı', 'Sibirya', 'ortak pazarı', 'Ay üssü', 'Tek planlama sistemi'])
    ekran('halk: yaşam standardı', "CW.UI.open('people')", '#pbody', ['Yaşam standardı', 'Temel ihtiyaçlar', 'Konut', 'Ürün çeşidi', 'Ulaşım', 'Sağlık ve eğitim'])
    ekran('diplomasi: güç merkezi ve dört yol', "CW.UI.poleOpen=1;CW.UI.tab.dip='list';CW.UI.open('diplomacy')", '#pbody', ['üçüncü güç merkezi', 'Yarış', 'ABD ile yakınlaş', 'Bölgelere ayır'])
    ekran('gucler: üç blokun payı', "CW.UI.tab.power='bal';CW.UI.open('power')", '#pbody', ['Çin'])
    pg.evaluate("CW.UI.close&&CW.UI.close()")
    for kip in ['influence', 'poles']:
        pg.evaluate("(m)=>CW.Map.setMode(m)", kip); pg.wait_for_timeout(400); lg = TXT('#legend'); f = pg.evaluate("[CW.Map.fillOf('CHN'),CW.Map.fillOf('MMR'),CW.MapColor?CW.MapColor.C.china:0]"); check('harita ' + kip + ': lejantta ad, güç merkezi kendi renginde', 'Çin Halk Cumhuriyeti (üçüncü güç merkezi)' in lg and 'yakın ülkeler' in lg and 'güç merkezi yok' not in lg and pg.evaluate(tas, '#legend') <= 2 and f[0] != f[1], '%s %s' % (f, lg[-160:])); shot('harita-' + kip)
    pg.evaluate("CW.Map.click('IND')"); pg.wait_for_timeout(300); t = TXT('#sbody'); x = pg.evaluate(tas, '#sbody'); check('ulke: makine satırı', 'makinesiyle çalışıyor' in t and x <= 2, 'taşma %s' % x); shot('ulke-hindistan')
    pg.evaluate("CW.Map.click('CHN')"); pg.wait_for_timeout(300); t = TXT('#sbody'); bas = TXT('#side'); check('ulke: güç merkezinin sebebi tek satır, başlıkta adı', ('eşit önder' in t or 'üçüncü güç merkezi' in t) and '(üçüncü güç merkezi)' in bas and 'bağımsız kutup' not in bas); shot('ulke-cin'); pg.evaluate("CW.UI.sideClose&&CW.UI.sideClose()")
    for ev, cid in [x for x in [('era_debt', 'IND'), ('era_nuke', 'IND'), ('era_air', 'SU'), ('era_old', 'SU'), ('era_split', pg.evaluate("(()=>{const s=CW.UI.s;return CW.Land&&Object.keys(s.countries).find(x=>s.countries[x].alive&&s.rel[x]&&s.countries[x].pop>=5&&CW.Land.part(s,x))||'IND'})()")), ('pole_birth', 'CHN')] if pg.evaluate("e=>!!CW.Events.DEFS[e]", x[0])]:
        pg.evaluate("([e,c])=>{const s=CW.UI.s;s.decisions=[];CW.Events.queue(s,e,e==='pole_birth'?{id:c}:{cid:c});CW.UI.decision(s.decisions[0].id);}", [ev, cid]); pg.wait_for_timeout(300)
        n = pg.locator('#modal .opt').count(); t = TXT('#modal'); r = pg.evaluate("()=>{const e=document.querySelector('#modal .opt');const m=e&&e.closest('#modal').firstElementChild.getBoundingClientRect();return m?[Math.round(m.left),Math.round(innerWidth-m.right)]:null}")
        check('dosya ' + ev + ': en az üç seçenek, ekrana sığar', n >= 3 and 'undefined' not in t and 'NaN' not in t and r and min(r) >= 0, '%d seçenek' % n); shot('dosya-' + ev); pg.evaluate("CW.UI.s.decisions=[];CW.UI.closeModal();")
    check('JS hatası yok', not errs, ' | '.join(errs[:3])); b.close()
sys.exit(1 if bad else 0)
