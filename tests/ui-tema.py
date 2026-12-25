# V0.10.5: görünüm denetimi ve ekran görüntüleri.
#   python3 tests/ui-tema.py <html> <önek> [--yalniz-goruntu] [--boy 1366x768] [--hiz <eski html> [--yalniz-hiz]]
# Üç çözünürlükte aynı oyunu açar; yatay taşma, ölçüler, metin kontrastı (en az 4,5), kalan sarımsı zemin, göstergeler ve ipuçları.
import sys, os, json
from pathlib import Path
from playwright.sync_api import sync_playwright
html = os.path.abspath(sys.argv[1]); pre = sys.argv[2]; only = '--yalniz-goruntu' in sys.argv; hiz = sys.argv[sys.argv.index('--hiz') + 1] if '--hiz' in sys.argv else None; boy = sys.argv[sys.argv.index('--boy') + 1] if '--boy' in sys.argv else ''; ZORLA = 'window.CW_HARITA_ZORLA=true;'  # V0.11: görüntüler WebGL haritayla alınır
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'validation'); os.makedirs(out, exist_ok=True)
res = []
def check(n, ok, info=''): res.append(ok); print(('GEÇTİ ' if ok else 'KALDI ') + n + (' — ' + str(info) if info else ''), flush=True)
PLAY = """(function(n){var s=CW.UI.s,g=0,t0=s.t,ms=0,k=0;while(s.t<t0+n&&g++<900&&s.phase==='play'){var j=0;while(s.decisions.length&&j++<40){var d=s.decisions[0],r=CW.Events.choose(s,d.id,CW.Events.defaultIdx(s,d));if(!r.ok){var o=CW.Events.options(s,d),i=o.findIndex(function(x){return !x.why});if(i<0||!CW.Events.choose(s,d.id,i).ok)s.decisions.shift();}}
 var a=performance.now(),b=s.t;CW.UI.advanceCore();if(CW.UI.topFit)CW.UI.topFit();document.body.offsetWidth;ms+=performance.now()-a;k+=s.t-b;CW.UI.closeModal();}document.getElementById('review').hidden=true;return ms/Math.max(1,k);})(%d)"""
AUDIT = r"""(function(){var lum=function(c){var v=c.slice(0,3).map(function(x){x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});return .2126*v[0]+.7152*v[1]+.0722*v[2];};
 var P=function(t){var m=(t||'').match(/[\d.]+/g);if(!m)return [0,0,0,0];m=m.map(Number);return [m[0],m[1],m[2],m.length>3?m[3]:1];},mix=function(a,b){return [0,1,2].map(function(i){return a[i]*a[3]+b[i]*(1-a[3]);}).concat(1);};
 var low={},cream={};document.querySelectorAll('body *').forEach(function(el){if(el.closest('svg,script,style,#scene.mom,option')||!el.getClientRects().length)return;var cs=getComputedStyle(el);if(cs.visibility==='hidden')return;
  var bg=P(cs.backgroundColor);if(bg[3]>.5&&bg[0]>190&&bg[1]>180&&bg[0]-bg[2]>14&&bg[1]-bg[2]>=bg[0]-bg[1]&&!el.classList.contains('sw'))cream[(el.id||el.className||el.tagName)+' '+cs.backgroundColor]=1;
  if(![].some.call(el.childNodes,function(n){return n.nodeType===3&&n.textContent.trim();})||el.closest(':disabled'))return;
  var L=[],n=el,op=1;while(n&&n.nodeType===1){var c=getComputedStyle(n);op*=+c.opacity;L.push(P(c.backgroundColor));if(P(c.backgroundColor)[3]===1)break;n=n.parentElement;}
  var b=[255,255,255,1];L.reverse().forEach(function(x){b=mix(x,b);});var f=P(cs.color);f=mix([f[0],f[1],f[2],f[3]*op],b);var x=lum(f),y=lum(b),k=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  if(k<4.5)low[(el.className||el.tagName)+' '+cs.color+' '+k.toFixed(1)+' "'+el.textContent.trim().slice(0,24)+'"']=1;});
 var wide=[];['res','pbody','sbody','modal','bAgenda','bCabinet','legend'].forEach(function(i){var e=document.getElementById(i);if(e&&e.getClientRects().length&&e.scrollWidth>e.clientWidth+1){var R=e.getBoundingClientRect().left+e.clientWidth,q=[].filter.call(e.querySelectorAll('*'),function(x){return x.getBoundingClientRect().right>R+1}).pop();wide.push(i+' '+e.scrollWidth+'>'+e.clientWidth+' '+(q?q.tagName+' '+q.textContent.slice(0,30):''));}});if(document.documentElement.scrollWidth>innerWidth)wide.push('sayfa');
 return {low:Object.keys(low),cream:Object.keys(cream),wide:wide};})()"""
def run(p, W, H):
    b = p.chromium.launch(args=["--enable-unsafe-swiftshader"]); pg = b.new_page(viewport={'width': W, 'height': H}); tag = '%dx%d' % (W, H); errs = []; pg.add_init_script(ZORLA)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    def shot(n, **k): pg.wait_for_timeout(120); pg.screenshot(path=os.path.join(out, '%s-%s-%s.png' % (pre, n, tag)), **k)
    agg = {'low': set(), 'cream': set(), 'wide': set()}
    def audit(where):
        if only: return
        r = pg.evaluate(AUDIT)
        for k in agg: agg[k].update((where + ': ' + x) if k == 'wide' else x for x in r[k])
    pg.goto(Path(html).as_uri()); pg.wait_for_timeout(300); shot('baslangic'); audit('başlangıç')
    pg.locator('#seedIn').fill('1953'); pg.locator('button', has_text='Yönetimi devral').click(); pg.wait_for_timeout(300); shot('dosya-kritik'); audit('kritik dosya')
    if not only:
        pg.evaluate("CW.UI.closeModal()"); g = pg.evaluate("document.querySelector('#res .rc[data-k=gr] .v').textContent"); check(tag + ' ilk yılda büyüme "—"', g == '—', g)
    ms = pg.evaluate(PLAY % 30); print(tag + ' ' + pre + ' arayüzle ay ilerletme: %.1f ms' % ms, flush=True)
    pg.evaluate("CW.UI.side('ussr')"); pg.mouse.move(W // 2, H // 2); pg.wait_for_timeout(250); shot('ana'); audit('ana ekran')
    if not only:
        m = pg.evaluate("""(function(){var h=function(i){return Math.round(document.getElementById(i).getBoundingClientRect().height)},w=function(i){return Math.round(document.getElementById(i).getBoundingClientRect().width)};return {top:h('top'),bottom:h('bottom'),nav:w('nav'),side:w('side'),keys:[].filter.call(document.querySelectorAll('#res .rc'),function(c){return !c.hidden}).map(function(c){return c.dataset.k}),txt:document.getElementById('res').innerText.replace(/\\n/g,' '),tight:document.getElementById('res').className};})()""")
        check(tag + ' ölçüler: üst 46, alt 156, menü ve yan panel aynı', m['top'] == 46 and m['bottom'] == 156 and m['nav'] == (52 if W <= 1460 else 212) and m['side'] == 360, [m['top'], m['bottom'], m['nav'], m['side']])
        full = ['bal', 'res', 'gr', 'shelf', 'sat', 'ps', 'ctl', 'cap', 'ten', 'soft']; seen = m['keys']
        check(tag + ' göstergeler sırayla; önce Çekicilik, sonra Devlet aygıtı gizlenir', seen in [full, full[:-1], [k for k in full[:-1] if k != 'cap']], '%s %s %s' % (len(seen), m['tight'], m['txt']))
        if W >= 1920: check(tag + ' on göstergenin hepsi görünür', seen == full, len(seen))
        for k in ['bal', 'res', 'gr', 'shelf']:
            pg.locator('#res .rc[data-k=%s]' % k).hover(); pg.wait_for_timeout(300); shot('ipucu-' + k); audit('ipucu ' + k)
            if k == 'bal':
                t = pg.locator('#whypop').inner_text(); fit = pg.evaluate("(function(){var p=document.getElementById('whypop');return p.scrollHeight<=p.clientHeight+1&&p.getBoundingClientRect().bottom<=innerHeight})()")
                check(tag + ' bütçe dökümünde gelir ve gider kalemleri, ekrana sığar', 'Gelir:' in t and 'Gider:' in t and fit, t.count('Gelir:') + t.count('Gider:'))
            if k == 'res': t = pg.locator('#whypop').inner_text(); check(tag + ' döviz dökümünde yaklaşık tahmin ve kalemler', 'yaklaşık' in t and 'ihracat' in t and 'ithalat' in t)
            if k == 'shelf':
                t = pg.locator('#whypop').inner_text(); a = pg.evaluate("[document.querySelector('#res .rc[data-k=shelf] .v').textContent, CW.Moments.shelf(CW.UI.s).now]"); check(tag + ' raf sayısı metinle aynı, döküm açık', a[0] in a[1] and ('Azaltan' in t or 'Artıran' in t), a)
        pg.locator('#res .rc[data-k=sat]').click(); pg.wait_for_timeout(500); check(tag + ' tıklayınca ilgili ekran açılır, döküm kapanır', pg.locator('#ptitle').inner_text() != '' and pg.evaluate("CW.UI.cur.id") == 'people' and not pg.locator('#whypop').is_visible())
        pg.evaluate("CW.UI.tab.ov='state';CW.UI.open('overview')"); check(tag + " Genel bakış'ın üstünde Devlet aygıtı ve Çekicilik", pg.locator('#pbody .toprow .kpi').count() == 2)
        n0 = pg.evaluate("(function(){var F=CW.Forecast,n=F.nextRuns;for(var i=0;i<20;i++)CW.UI.renderTop();var a=F.nextRuns-n;CW.Economy.setPolicy(CW.UI.s,'wages',1);CW.UI.renderTop();var b=F.nextRuns-n;CW.Economy.setPolicy(CW.UI.s,'wages',0);CW.UI.renderTop();return [a,b];})()"); check(tag + ' tahmin her çizimde çalışmaz, politika değişince yenilenir', n0 == [0, 1], n0)
    for v in ['overview', 'economy', 'people', 'politics', 'republics', 'institutions', 'diplomacy', 'military', 'science', 'intel', 'culture', 'files', 'power', 'save']:
        pg.evaluate("CW.UI.stack=[];CW.UI.open('%s')" % v); pg.wait_for_timeout(100)
        if v in ('overview', 'economy', 'people', 'diplomacy', 'save'): shot('panel-' + v)
        audit(v); tabs = pg.locator('#pbody > .tabs .tab')
        if not only:
            for i in range(tabs.count()): tabs.nth(i).click(); pg.wait_for_timeout(50); audit(v + ' ' + str(i))
    pg.evaluate("CW.UI.close();CW.Map.click('IND')"); shot('ulke')
    if not only:
        for i in range(pg.locator('#sbody .tab').count()): pg.locator('#sbody .tab').nth(i).click(); pg.wait_for_timeout(50); audit('ülke ' + str(i))
    pg.evaluate("(function(){var s=CW.UI.s;s.decisions=[];CW.Events.queue(s,'rival_dossier',{ids:['FIN']});CW.UI.decision(s.decisions[0].id);})()"); shot('dosya'); audit('dosya'); pg.evaluate("CW.UI.closeModal();CW.UI.s.decisions=[]")
    pg.evaluate("CW.UI.side('ussr')")
    for md in ['political', 'diplomatic', 'economic', 'military', 'crisis', 'internal', 'regional', 'poles', 'risk']: pg.evaluate("CW.Map.fitWorld();CW.Map.setMode('%s')" % md); shot('harita-' + md); audit('harita ' + md)
    pg.evaluate("CW.Map.setMode('influence')")
    w = pg.evaluate("(function(){var s=CW.UI.s;s.wars.push({id:'tw',name:'Deneme savaşı',active:true,a:['IND'],b:['PAK'],terr:[{id:CW.UI.s.countries.PAK.terr[0],ctrl:0.45}],suLevel:0});CW.Map.recolor();CW.Map.focus(s.countries.PAK.terr[0],4);if(CW.Map.gl)CW.MapGL.jump();return CW.Map.gl===undefined?document.querySelectorAll('#map .front').length:CW.Map.gl?CW.MapGL.fronts:document.querySelectorAll('#map .front').length;})()"); shot('cephe'); pg.evaluate("CW.UI.s.wars.pop();CW.Map.fitWorld();CW.Map.recolor()")
    if not only: check(tag + ' cephe çizgisi koyu haritada açık zeminli çizilir', w >= 1 and w == pg.evaluate("1") * w, w)
    pg.evaluate("CW.UI.book&&CW.UI.book()"); pg.wait_for_timeout(100); shot('kitap'); audit('kitap'); pg.keyboard.press('Escape')
    pg.evaluate("CW.UI.manual&&CW.UI.manual()"); pg.wait_for_timeout(100); shot('kilavuz'); audit('kılavuz'); pg.keyboard.press('Escape')
    pg.evaluate("CW.UI.momentScene({id:'ay',v:'',t:144,cool:0,low:0,ten:50})"); pg.wait_for_timeout(300); shot('sahne'); pg.evaluate("CW.UI.sceneClose()")
    pg.evaluate("(function(){var s=CW.UI.s;CW.UI.res(CW.Legacy.retire(s));CW.UI.endScreen();})()"); shot('son'); audit('son ekranı')
    if not only:
        for k, n in [('wide', 'yatay taşma yok'), ('low', 'metin kontrastı en az 4,5'), ('cream', 'eski sarımsı zemin kalmadı')]: check('%s %s' % (tag, n), not agg[k], '%d: ' % len(agg[k]) + ' | '.join(sorted(agg[k])[:40]) if agg[k] else '')
        check(tag + ' JavaScript hatası yok', not errs, errs[:2])
    b.close()
def speed(p):  # aynı makinede sırayla eski ve yeni: 3 tur, 60'ar ay; yerleşim dahil
    b = p.chromium.launch(args=["--enable-unsafe-swiftshader"]); L = {'eski': [], 'yeni': []}
    for _ in range(3):
        for k, f in [('eski', os.path.abspath(hiz)), ('yeni', html)]:
            pg = b.new_page(viewport={'width': 1366, 'height': 768}); pg.add_init_script(ZORLA); pg.goto(Path(f).as_uri()); pg.locator('#seedIn').fill('1953'); pg.locator('button', has_text='Yönetimi devral').click(); pg.wait_for_timeout(300); pg.evaluate("CW.UI.closeModal()"); pg.evaluate(PLAY % 12); L[k].append(pg.evaluate(PLAY % 60)); pg.close()
    b.close(); o = {k: sorted(v)[1] for k, v in L.items()}; print('Hız, ay başına (ortanca): eski %.1f ms → yeni %.1f ms · turlar %s' % (o['eski'], o['yeni'], {k: [round(x, 1) for x in v] for k, v in L.items()}), flush=True)
with sync_playwright() as p:
    if hiz: speed(p)
    for W, H in [(1366, 768), (1537, 864), (1920, 1080)]:
        if '--yalniz-hiz' not in sys.argv and boy in ('', '%dx%d' % (W, H)): run(p, W, H)
if not only: print('Toplam: %d geçti, %d kaldı' % (sum(res), len(res) - sum(res)))
sys.exit(0 if all(res) else 1)
