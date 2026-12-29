# V0.11: yeni harita denetimi ve ekran görüntüleri.
#   python3 tests/ui-harita.py [html]
# GitHub'da ekran kartı yok; WebGL 2 yazılımla (SwiftShader) çalışır. Bu yüzden kare hızı burada ÖLÇÜLMEZ (oyundaki "Harita hız testi").
import sys, os, json
from pathlib import Path
from playwright.sync_api import sync_playwright
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BOY = [(1366, 768), (1537, 864), (1920, 1080)]; arg = [a for a in sys.argv[1:] if not a.startswith('--')]; kisim = [a[2:] for a in sys.argv[1:] if a.startswith('--')]  # --islev, --1366x768 gibi parçalar GitHub'da aynı anda çalışır; parça yazılmazsa hepsi
html = os.path.abspath(arg[0]) if arg else os.path.join(root, 'dist', 'soguk-savas.html')
ZORLA = 'window.CW_HARITA_ZORLA=true;'  # yazılımla çizimde oyun normalde yedek haritayı açar; WebGL denetimi için zorlanır
out = os.path.join(root, 'validation'); os.makedirs(out, exist_ok=True)
res = []
def check(n, ok, info=''): res.append(ok); print(('GEÇTİ ' if ok else 'KALDI ') + n + (' — ' + str(info) if info != '' else ''), flush=True)
MODES = ['political', 'influence', 'diplomatic', 'economic', 'military', 'crisis', 'internal', 'risk', 'regional', 'poles']
START = "(function(){CW.UI.newGame('malenkov',1953);CW.UI.closeModal();})()"
SEE = "(function(lon,lat,R){var v=CW.MapGL.view(),r=Math.PI/180;['now','to'].forEach(function(k){v[k].lon=lon*r;v[k].lat=lat*r;v[k].R=R;});})"
# Her toprağın içinden bir nokta: önce o noktaya bakılır, sonra ekranın o noktası tıklanır
CLICK = """(function(){var G=CW.MapGL,M=CW.MapGeo,bad=[],n=0,see=%s,seen={};M.PC.forEach(function(p,i){if(p.t==='x')return;var q=M.inside(i);if(!q)return;seen[p.t]=1;n++;
 see(q[0],q[1],1500);var a=G.prj(q[0],q[1]),j=G.pick(a[0]+0,a[1]);if(j<0||M.PC[j].t!==p.t)bad.push(p.t+(p.r?'/'+p.r:'')+'→'+(j<0?'deniz':M.PC[j].t));});return {n:n,t:Object.keys(seen).length,bad:bad};})()""" % SEE
NAMES = """(function(){var G=CW.MapGL,M=CW.MapGeo,N=G.names(),K=G.keys(),o=[],n=0;Object.keys(N).forEach(function(k){var l=N[k].l;if(!l)return;n++;var out=0,tot=0;N[k].g.forEach(function(c){if(c.c===' ')return;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(d){var q=M.unrot(l,c.x+d[0]*c.w/2,l.y+d[1]*l.s*0.33),i=M.at(q[0],q[1]);tot++;if(i<0||K[i]!==k)out++;});});if(out)o.push([N[k].nm,out,tot]);});return {n:n,out:o.sort(function(a,b){return b[1]/b[2]-a[1]/a[2]})};})()"""
SNAP = "(function(){var N=CW.MapGL.names();return JSON.stringify(['POL','CSK','HUN'].map(function(k){return N[k]&&N[k].l}))+CW.MapGL.keys().join()+CW.Map.fillOf('SVK')})()"
# Çok anlaşmalı dünya: 30'ar SSCB ve ABD hattı ile üçüncü ülkelerin kendi hatları
COK = """(function(){var s=CW.UI.s,A=Object.keys(s.countries).filter(function(i){return i!=='SU'&&i!=='USA'&&s.countries[i].alive&&s.countries[i].terr.length}).sort(),n=0,add=function(a,b,l){s.treaties.push({id:'cok'+(n++),status:'active',parties:[a,b],clauses:[{type:'trade',from:a,to:b,lvl:l,live:true}]})};A.forEach(function(x,i){add(i%2?'SU':x,i%2?x:'USA',1+i%3);if(i%3===0)add(x,A[(i*11+5)%A.length],1)});for(var j=0;n<92;j++)add(A[j],A[j+1],1);return n})()"""
def fresh(b, W, H, init=ZORLA):
    pg = b.new_page(viewport={'width': W, 'height': H}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if init: pg.add_init_script(init)
    pg.goto(Path(html).as_uri()); pg.wait_for_timeout(300); pg.evaluate(START); pg.wait_for_timeout(400); return pg, errs
def islev(b):
    pg, errs = fresh(b, 1366, 768)
    check('WebGL 2 harita açılır', pg.evaluate("CW.Map.gl&&CW.MapGL.on&&!document.getElementById('mapgl').hidden"))
    pg.wait_for_function("CW.MapGL.relief", timeout=60000); check('kabartma yüklendi', True)
    pg.evaluate("CW.MapGL.jump()"); pg.wait_for_timeout(1500)
    f = pg.evaluate("CW.MapGL.frames"); pg.wait_for_timeout(1500); check('hareket yokken çizim yapılmaz', pg.evaluate("CW.MapGL.frames") == f, pg.evaluate("CW.MapGL.frames") - f)
    for T, ad in [(0, 'düz'), (1, 'küre')]:
        pg.evaluate("CW.MapGL.setT(%d);CW.MapGL.jump()" % T); r = pg.evaluate(CLICK); check('her toprağın içi doğru ülkeyi seçer (%s)' % ad, not r['bad'], '%d parça, %d toprak %s' % (r['n'], r['t'], r['bad'][:20]))
        t = pg.evaluate(SEE + "(-175,66,600)||(function(){var a=CW.MapGL.prj(-175,66),i=CW.MapGL.pick(a[0],a[1]);return i<0?'deniz':CW.MapGeo.PC[i].t})()"); check('Çukotka (180° ötesi) %s haritada SSCB' % ad, t == 'R_FEA', t)
    pg.evaluate("CW.MapGL.setT(0);CW.MapGL.fit();CW.MapGL.jump()")
    q = pg.evaluate("(function(){CW.Map.focus('TUR',5);CW.MapGL.jump();var a=CW.MapGL.prj(34,39),r=document.getElementById('mapgl').getBoundingClientRect();return [r.left+a[0],r.top+a[1]]})()"); pg.mouse.click(*q); pg.wait_for_timeout(200)
    check('fareyle tıklanan ülkenin dosyası açılır', 'Türkiye' in pg.locator('#side').inner_text()[:200])
    # V0.11.4: devredilen bölge yeni sahibinin adını, rengini ve dosyasını açar; geri verilince iz kalmaz
    t = pg.evaluate("""(function(){var s=CW.UI.s,L=CW.Land,M=CW.MapGeo,G=CW.MapGL,o={};L.move(s,'EGY_S','ISR',{quiet:true});L.move(s,'IND_K','PAK',{st:'butun',quiet:true});CW.Map.recolor();var i=M.RP.EGY_S,j=M.RP.IND_K,k=G.keys();o.key=k[i]+' '+k[j];o.renk=CW.MapColor.color(s,'IND_K','political')===CW.MapColor.color(s,'PAK','political');
 var q=M.inside(i);CW.Map.focus('ISR',5);G.jump();var a=G.prj(q[0],q[1]);o.pick=G.pick(a[0],a[1])===i;CW.Map.click('EGY','EGY_S');o.sel=CW.Map.sel;o.satir=(document.getElementById('regLine')||{}).innerText||'';o.ad=document.getElementById('side').innerText.slice(0,40);L.move(s,'EGY_S','EGY',{quiet:true});L.move(s,'IND_K','IND',{quiet:true});CW.Map.recolor();o.geri=G.keys()[i]+' '+G.keys()[j];return o})()""")
    check('devredilen bölgenin adı, rengi, tıklaması ve satırı doğru', t['key'] == 'reg:EGY_S PAK' and t['renk'] and t['pick'] and t['sel'] == 'EGY_S' and 'İsrail' in t['ad'] and 'işgal altında' in t['satir'] and t['geri'] == 'EGY IND', t)
    # V0.12: zorla el değiştiren bölge haritada işaretlidir; bildirimdeki bağlantı haritayı oraya götürür
    k = pg.evaluate("""(function(){var U=CW.UI,s=U.s,L=CW.Land,G=CW.MapGL,o={},st=s.countries.EGY.suStatus;s.countries.EGY.suStatus='ally';G.fit();G.jump();var once=G.markAt.length;L.move(s,'EGY_S','ISR',{st:'isgal',zor:1,why:'Deneme'});CW.Map.recolor();CW.Map.focus('EGY_S',5);G.jump();
 o.isaret=CW.MapLogic.marks(s,'political').filter(function(m){return m.kind==='land'&&m.t==='EGY_S'}).length;var n=s.notes.filter(function(x){return x.link==='map:EGY_S'})[0];o.bildirim=!!n;G.fit();G.jump();U.open('notes');var b=document.querySelector('#pbody [data-a=link][data-id="'+(n&&n.id)+'"]');o.dugme=b?b.textContent:'';if(b)b.click();G.jump();
 var a=CW.MapGeo.at0('EGY_S'),v=G.view().to;o.git=Math.abs(v.lon*180/Math.PI-a.lon)<3&&G.k()>3;o.kapali=!document.querySelector('#panel.open');o.sel=CW.Map.sel;o.cizim=G.markAt.length;L.move(s,'EGY_S','EGY',{quiet:true});s.countries.EGY.suStatus=st;s.land.mv=[];s.notes=s.notes.filter(function(x){return x!==n});CW.Map.recolor();G.fit();G.jump();return o})()""")
    check('V0.12: zorla geçen bölge işaretlenir, bildirim haritayı oraya götürür', k['isaret'] == 1 and k['bildirim'] and k['dugme'] == 'Haritada göster' and k['git'] and k['kapali'] and k['sel'] == 'EGY_S' and k['cizim'] >= 1, k)
    # V0.11.4 Parça 2: bölge masada istenir; anlaşma masası bölgenin adıyla açılır, cumhuriyet listede yoktur
    m = pg.evaluate("""(function(){var U=CW.UI,s=U.s,L=CW.Land,o={};L.move(s,'TUR_E','SU',{quiet:true});CW.Map.recolor();U.closeModal();CW.Map.click('TUR','TUR_E');o.dugme=!!document.querySelector('[data-a=landAsk]');U.H.landAsk({dataset:{v:'TUR_E'}});U.closeModal();o.metin=document.body.innerText;o.liste=U.landPieces(s,'SU','POL').indexOf('BLR')<0;U.draft=null;U.closeModal();L.move(s,'TUR_E','TUR',{quiet:true});CW.Map.recolor();return o})()""")
    check('bölge masada istenir ve anlaşma adıyla açılır', m['dugme'] and 'Kars' in m['metin'] and 'Anlaşma masası' in m['metin'] and m['liste'], [m['dugme'], m['liste'], len(m['metin'])])
    r = pg.evaluate("(function(){var v=CW.MapGL.view(),a=v.now.lon;return a})()"); pg.mouse.move(q[0], q[1]); pg.mouse.down(); pg.mouse.move(q[0] - 60, q[1], steps=4); pg.mouse.up(); pg.wait_for_timeout(200); check('sürükleyince harita kayar', pg.evaluate("CW.MapGL.view().now.lon") > r + 0.01)
    k0 = pg.evaluate("CW.MapGL.k()"); pg.mouse.wheel(0, -300)
    for _ in range(40): # V0.12: GitHub makinesi saniyede 1 kare çizebiliyor; sınır aynı, bekleme en çok 10 sn
        pg.wait_for_timeout(250)
        if pg.evaluate("CW.MapGL.k()") > k0 * 1.1: break
    check('tekerlek yakınlaştırır', pg.evaluate("CW.MapGL.k()") > k0 * 1.1, [k0, pg.evaluate("CW.MapGL.k()")])
    # Adlar
    r = pg.evaluate(NAMES); check('ülke adları yerleşti', r['n'] >= 140, r['n']); print('BİLGİ harfi sınırdan taşan adlar: %d / %d — %s' % (len(r['out']), r['n'], ', '.join('%s %d/%d' % tuple(x) for x in r['out'])), flush=True)
    check('adların en az %95\'i tamamen kendi sınırında', len(r['out']) <= r['n'] * 0.05, len(r['out']))
    a = pg.evaluate(SNAP); pg.evaluate("CW.UI.s.terr.SVK='POL';CW.Map.recolor();CW.MapGL.jump()"); c = pg.evaluate(SNAP); pg.evaluate("CW.UI.s.terr.SVK='CSK';CW.Map.recolor();CW.MapGL.jump()"); d = pg.evaluate(SNAP)
    check('toprak el değiştirince ad, renk ve sınır yenilenir; geri dönünce aynısı gelir', a != c and a == d)
    # Talep çerçevesi, savaş, hatlar
    n0 = pg.evaluate("(CW.Map.setMode('political'),CW.MapGL.claimed)"); pg.evaluate("CW.UI.s.wars.push({id:'tw',name:'Deneme',active:true,a:['IRQ'],b:['IRN'],terr:[{id:'IRN',ctrl:0.4}],suLevel:0});CW.Map.recolor()"); n1 = pg.evaluate("CW.MapGL.claimed"); z = pg.evaluate("CW.MapGL.fronts")
    n2 = pg.evaluate("(CW.Map.setMode('influence'),CW.MapGL.claimed)"); pg.evaluate("CW.Map.setMode('political');CW.Map.focus('IRQ',5);CW.MapGL.jump()"); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(out, 'harita-talep.png')); n3 = pg.evaluate("(CW.UI.s.wars.pop(),CW.Map.recolor(),CW.MapGL.claimed)")
    check('talep çerçevesi yalnız savaş sürerken ve Siyasi/Krizler sekmesinde', [n0, n1, n2, n3] == [0, 1, 0, 0], [n0, n1, n2, n3]); check('cephe çizgisi kontrol oranından çizilir', z >= 1, z)
    f0 = pg.evaluate("(CW.Map.select(null),CW.Map.setMode('economic'),CW.MapGL.flowCount())"); f1 = pg.evaluate("(function(){var s=CW.UI.s;s.treaties.push({id:'t1',status:'active',parties:['SU','IND'],clauses:[{type:'trade',from:'SU',to:'IND',lvl:1,live:true}]});CW.Map.recolor();var a=CW.MapGL.flowCount();CW.UI.H.ecoShow({dataset:{v:'trade'}});var b=CW.MapGL.flowCount();CW.UI.H.ecoShow({dataset:{v:'trade'}});s.treaties.pop();CW.Map.recolor();return [a,b,CW.MapGL.flowCount()]})()")
    check('ticaret hatları yalnız yürürlükteki anlaşmadan gelir, düğmeyle gizlenir', f1 == [f0 + 1, 0, f0], [f0, f1])
    r = pg.evaluate("(function(){var G=CW.MapGL,o=%s;CW.Map.setMode('economic');CW.MapGL.setT(0,true);G.fit();G.jump();var a=G.flowShown(),t=G.flowCount();CW.Map.focus('TUR',4);G.jump();var b=G.flowShown();CW.Map.select('IND');var c=G.flowShown(),d=CW.MapLogic.flows(CW.UI.s).filter(function(f){return f.a==='IND'||f.b==='IND'}).length;CW.Map.select(null);return [o,a,b,c,d,t]})()" % COK); check('çok anlaşmada uzaktan en çok 12 hat, yakınlaşınca artar, seçilince yalnız o ülkeninki', r[0] >= 90 and r[1] == 12 and r[2] > 12 and r[3] == r[4] and r[3] >= 1, r)
    # Harfler yalnız sahiplik/ad değişince kurulur; işaretler adların üstüne gelmez
    r = pg.evaluate("(function(){var G=CW.MapGL,n=G.letterBuilds;['political','military','risk','crisis'].forEach(function(m){CW.Map.setMode(m);G.jump()});CW.Map.focus('POL',6);G.jump();G.setT(1,true);G.jump();CW.UI.advanceCore();CW.UI.closeModal();G.setT(0,true);G.jump();var a=G.letterBuilds-n;CW.UI.s.countries.SU.name='Egemen Birlik';CW.Map.recolor();G.jump();var b=G.letterBuilds-n-a,ad=G.names().SU.nm;CW.UI.s.countries.SU.name='Sovyetler Birliği';CW.Map.recolor();G.jump();return [a,b,ad,G.names().SU.nm]})()"); check('harfler sekme, yakınlık, küre ve ay geçişinde yeniden kurulmaz; birlik adı değişince kurulur', r[0] == 0 and r[1] == 1 and r[2] == 'Egemen Birlik' and r[3] == 'Sovyetler Birliği', r)
    r = pg.evaluate("""(function(){var G=CW.MapGL,bad=[],n=0,s=CW.UI.s;['FRA','TUR','POL','EGY','CUB','IND'].forEach(function(k,i){s.countries[k].bases.push(i%2?'USA':'SU')});[0,1].forEach(function(T){G.setT(T,true);['military','risk','crisis','political'].forEach(function(m){CW.Map.setMode(m);[['fit',0],['TUR',1.8],['TUR',3],['POL',5],['IND',3],['CUB',6],['POL',10]].forEach(function(z){if(z[0]==='fit')G.fit();else CW.Map.focus(z[0],z[1]);G.jump();
      G.markAt.concat(G.capAt).forEach(function(a){n++;if(G.nameBox.some(function(b){return a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]}))bad.push([T,m,z[0],z[1]].join('/'))})})})});['FRA','TUR','POL','EGY','CUB','IND'].forEach(function(k){s.countries[k].bases.pop()});G.setT(0,true);return [n,bad.slice(0,6)]})()"""); check('başkent noktası, bayrak, üs ve risk işareti ülke adının üstüne binmez (düz ve küre)', r[0] > 200 and not r[1], r)
    r = pg.evaluate("""(function(){var G=CW.MapGL,s=CW.UI.s,t=s.t,n=0,kay=0,sig=0,bad=[];s.t=t+12*27;CW.Map.setMode('economic');[0,1].forEach(function(T){G.setT(T,true);[['fit',0],['USA',1.8],['TUR',3],['IRN',5],['SU',2],['CHN',3]].forEach(function(z){if(z[0]==='fit')G.fit();else CW.Map.focus(z[0],z[1]);G.jump();
      G.siteAt.forEach(function(a){n++;if(a[4]===1)kay++;if(a[4]===2){sig++;return}if(G.nameBox.some(function(b){return a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]}))bad.push([T,z[0],z[1]].join('/'))})})});s.t=t;G.setT(0,true);return [n,kay,sig,bad.slice(0,6)]})()"""); check('üretim simgesi ülke adının üstüne binmez, en yakın boş yere kayar (toplam, kayan, sığmayan)', r[0] > 100 and r[1] > 0 and r[2] * 20 <= r[0] and not r[3], r)
    pg.evaluate("CW.MapGL.bench(function(t){window.HIZ=t})"); pg.wait_for_function("window.HIZ", timeout=120000); t = pg.evaluate("window.HIZ").split('\n'); check('hız testi iki satır verir (adlar açık / kapalı); sayısı burada ölçü sayılmaz', len(t) == 2 and 'adlar açık' in t[0] and 'adlar kapalı' in t[1] and pg.evaluate("!CW.MapGL.noNames"), t)
    r = pg.evaluate("(function(){var s=CW.UI.s,a=CW.MapLogic.sites(s).length,t=s.t;s.t=t+12*40;var b=CW.MapLogic.sites(s).length;s.t=t;return [a,b,CW.MapLogic.sites(s).some(function(p){return p.yil>1953})]})()"); check('üretim merkezleri kendi yılından önce görünmez', r[0] < r[1] and not r[2], r)
    pg.evaluate("CW.Map.click('TUR','TUR_S')"); check('tıklanan bölge yan panelde tek satır', pg.locator('#regLine').count() == 1, pg.evaluate("document.getElementById('regLine')&&document.getElementById('regLine').textContent"))
    # Bağlam kaybı
    pg.evaluate("CW.MapGL.lose.loseContext()"); pg.wait_for_timeout(500); x = pg.evaluate("[CW.Map.gl,document.querySelectorAll('#map path.t').length]"); pg.evaluate("CW.UI.advanceCore&&CW.UI.advanceCore();CW.UI.closeModal();CW.Map.setMode('political')"); pg.evaluate("CW.MapGL.lose.restoreContext()"); pg.wait_for_timeout(2500)
    check('ekran kartı bağlantısı kopunca yedek harita, dönünce yeni harita', x[0] is False and x[1] >= 187 and pg.evaluate("CW.Map.gl&&CW.MapGL.on"), x)
    # Seçim hatırlanır
    pg.evaluate("CW.MapGL.setT(1)"); pg.reload(); pg.wait_for_timeout(300); pg.evaluate(START); check('küre seçimi yeniden açılışta hatırlanır', pg.evaluate("CW.MapGL.view().to.T") == 1 and 'harita' not in pg.evaluate("Object.keys(CW.UI.s).join()"))
    r = pg.evaluate("""(function(){var G=CW.MapGL,s=CW.UI.s;CW.Map.setMode('influence');var a=Object.keys(G.shades),L=CW.MapLogic;G.setT(0,true);CW.Map.focus('LAO',6);G.jump();return [a.length,a.every(function(k){return Math.abs(G.shades[k])<=0.08}),!!G.shades.SU,G.nameBox.length]})()"""); check('aynı renkteki komşular hafif tonla ayrılır, SSCB rengi değişmez', r[0] > 10 and r[1] and not r[2], r)
    pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(out, 'harita-kucuk-ulkeler.png'))
    check('JavaScript hatası yok (WebGL)', not errs, errs[:3]); pg.close()
    # WebGL kapalı
    pg, errs = fresh(b, 1366, 768, "(function(){var g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){return t==='webgl2'?null:g.apply(this,arguments)}})()")
    x = pg.evaluate("[CW.Map.gl,document.querySelectorAll('#map path.t').length,document.getElementById('proj').hidden]"); check('WebGL yoksa yedek SVG harita açılır, Düz/Küre gizlenir', x[0] is False and x[1] >= 187 and x[2], x)
    F = set()
    for m in MODES: pg.evaluate("CW.Map.setMode('%s')" % m); F.add(pg.evaluate("CW.Map.el.IND.getAttribute('fill')")); pg.wait_for_timeout(40)
    r = pg.evaluate("""(function(){var L=CW.MapLogic,h=0,n=0;Object.keys(CW.MAPDATA.cap).forEach(function(k){var a=CW.MAPDATA.cap[k],b=CW.MAPLL.cap[k];if(!b)return;var p=L.flat(b[0],b[1]);n++;h=Math.max(h,Math.hypot(p[0]-a[0],p[1]-a[1]))});var s=CW.UI.s;CW.Land.move(s,'EGY_S','ISR',{why:'savaş',st:'isgal'});CW.Map.setMode('political');CW.Map.recolor();var w=L.flatAt('EGY_S'),e=CW.MAPIDX.EGY.c,m=CW.Map.mkSpecs.filter(function(x){return x[1]==='land'})[0];return [n,h,m&&Math.hypot(m[0][0]-w[0],m[0][1]-w[1]),Math.hypot(w[0]-e[0],w[1]-e[1])]})()""")
    check('V0.12: yedek haritada el değiştiren bölgenin işareti kendi yerinde durur', r[0] > 50 and r[1] < 2 and r[2] is not None and r[2] < 0.01 and r[3] > 5, r)
    check('yedek haritada bütün sekmeler çalışır', len(F) >= 5, len(F)); pg.evaluate("CW.Map.setMode('influence');CW.Map.click('IND');CW.Map.focus('IND',4)"); pg.wait_for_timeout(300); check('yedek haritada seçim', 'Hindistan' in pg.locator('#side').inner_text()[:200]); pg.screenshot(path=os.path.join(out, 'harita-yedek.png'))
    pg.evaluate("(function(){for(var i=0;i<3;i++){CW.UI.advanceCore();CW.UI.closeModal();}})()"); check('JavaScript hatası yok (yedek)', not errs, errs[:3]); pg.close()
    # Yazılımla taklit edilen WebGL'de oyun donmasın diye yedek harita açılır
    pg, errs = fresh(b, 1366, 768, ''); check('ekran kartı hızlandırması yoksa yedek harita açılır', pg.evaluate("CW.Map.gl===false&&document.querySelectorAll('#map path.t').length>=187") and not errs, errs[:2]); pg.close()
def goruntu(b, boy):
    for W, H in boy:
        pg, errs = fresh(b, W, H); tag = '%dx%d' % (W, H); pg.wait_for_function("CW.MapGL.relief", timeout=60000)
        r = pg.evaluate("""(function(){CW.UI.side('ussr');var B=function(e){return e.getBoundingClientRect()},m=document.querySelectorAll('.mode'),bar=B(document.getElementById('modebar')),z=B(document.getElementById('zoom')),l=B(m[m.length-1]),N=document.querySelector('#bNews .blist'),nb=B(N),bn=[].filter.call(N.querySelectorAll('.bn'),function(x){return B(x).left<nb.right-2});
          return {n:m.length,last:l.right<=bar.right+1&&bar.right<=z.left,rows:Math.round((bar.height)/ (B(m[0]).height)),cut:bn.filter(function(x){return B(x).right>nb.right+1}).length,see:bn.length}})()""")
        check(tag + ' bütün harita sekmeleri görünür, düğmelerle çakışmaz', r['n'] == 10 and r['last'], r); check(tag + ' haberlerde yarım sütun yok', r['cut'] == 0, r['see'])
        pg.evaluate("CW.UI.s.treaties.push({id:'t1',status:'active',parties:['SU','IND'],clauses:[{type:'trade',from:'SU',to:'IND',lvl:1,live:true}]})"); pg.evaluate(COK); pg.wait_for_timeout(2500)
        for T, ad in [(0, 'duz'), (1, 'kure')]:
            for m in MODES:
                pg.evaluate("CW.MapGL.setT(%d,true);CW.Map.setMode('%s');CW.MapGL.fit();CW.MapGL.jump()" % (T, m)); pg.wait_for_timeout(600 if m == 'economic' else 150); pg.screenshot(path=os.path.join(out, 'harita-%s-%s-%s.png' % (ad, m, tag)))
            for ad2, js in [('yakin', "CW.Map.focus('TUR',3.5)"), ('secili', "CW.Map.select('IND');CW.MapGL.fit()")]:
                pg.evaluate("CW.MapGL.setT(%d,true);CW.Map.setMode('economic');%s;CW.MapGL.jump()" % (T, js)); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(out, 'harita-%s-cok-%s-%s.png' % (ad, ad2, tag)))
            pg.evaluate("CW.Map.select(null);CW.Map.setMode('military');CW.Map.focus('TUR',3.5);CW.MapGL.jump()"); pg.wait_for_timeout(200); pg.screenshot(path=os.path.join(out, 'harita-%s-askeri-yakin-%s.png' % (ad, tag)))
        pg.evaluate("CW.MapGL.setT(0,true);CW.Map.setMode('political');CW.Map.focus('AUT',9);CW.MapGL.jump()"); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(out, 'harita-yakin-%s.png' % tag)); check(tag + ' JavaScript hatası yok', not errs, errs[:2]); pg.close()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-unsafe-swiftshader']); boy = [x for x in BOY if not kisim or '%dx%d' % x in kisim]
    if not kisim or 'islev' in kisim: islev(b)
    if boy: goruntu(b, boy)
    b.close()
print('Toplam: %d geçti, %d kaldı' % (sum(res), len(res) - sum(res)))
sys.exit(0 if all(res) else 1)
