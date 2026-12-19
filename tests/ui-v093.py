"""V093 gerçek tarayıcı kontrolleri; tek Chromium, sıralı iki çözünürlük."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, json
results = []
def check(name, ok):
    results.append((name, bool(ok)))
    if not ok: raise AssertionError(name)
    print('GEÇTİ '+name, flush=True)
with sync_playwright() as p:
    for width, height in [(1366,768),(1920,1080)]:
        browser=p.chromium.launch()
        page=browser.new_page(viewport={"width":width,"height":height})
        errors=[]; requests=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        def route(r):
            if r.request.url.startswith(('file:','data:')): r.continue_()
            else: requests.append(r.request.url); r.abort()
        page.route('**/*',route)
        page.goto((Path(__file__).parent.parent/'dist/soguk-savas.html').resolve().as_uri())
        page.locator('#seedIn').fill('1953')
        page.get_by_role('button',name='Yönetimi devral').click()
        for _ in range(12):
            if not page.locator('#modal.open').count(): break
            page.locator('#modal .opt:not([disabled])').first.click()
        # Gerçek ilk aylık kapanış: kararlar ortak komutla uygulanır, KGB rapor periyodu işler.
        page.evaluate("""(()=>{const s=CW.UI.s,r=CW.Turn.advanceMonth(s,function(x){let n=0;while(x.decisions.length&&n++<40){const d=x.decisions[0],a=CW.Events.choose(x,d.id,CW.Events.defaultIdx(x,d));if(!a.ok)throw Error(a.msg);}});if(!r.ok)throw Error(r.msg);CW.UI.res(r);})()""")
        tag=str(width)+' '
        page.locator('.nav[data-v=diplomacy]').click()
        page.locator('#pbody .tab',has_text='Lider görüşmeleri').click()
        check(tag+'Lider masası açılır',page.locator('[data-a=geoOpen]').count()==1)
        page.locator('[data-c=geoCountry]').select_option('EGY')
        page.locator('#geoMode').select_option('summit')
        page.locator('[data-a=geoOpen]').click()
        check(tag+'Zirve görüşmesi gerçek duruma yazılır',page.evaluate("CW.UI.s.geo.talks.some(t=>t.country==='EGY'&&t.mode==='summit'&&t.status==='open')"))
        page.locator('#geoPackage').select_option('trade')
        page.locator('[data-a=geoSubmit]').click()
        check(tag+'Teklifin yanıtı görünür',page.locator('[data-talk] ol li').count()>0)
        page.locator('[data-a=geoAccept]').click()
        check(tag+'İmza gerçek ticaret anlaşması oluşturur',page.evaluate("CW.UI.s.treaties.some(t=>t.geo&&t.parties.includes('EGY')&&t.status==='active')"))
        page.locator('summary',has_text='KGB lider değerlendirmesi').click()
        check(tag+'KGB aralığı ve güveni görünür', 'güven' in page.locator('#pbody').inner_text())
        # Gizli kişilik gerçeğine UI erişmeye kalkarsa test hata verir.
        check(tag+'Arayüz gizli kişiliği doğrudan okumaz',page.evaluate("(()=>{const G=CW.Statesmanship,old=G.persona;G.persona=()=>{throw Error('gizli kişilik sızıntısı')};try{return CW.UI.leaderDesk(CW.UI.s).includes('KGB')}finally{G.persona=old}})()"))
        check(tag+'Artık geçerli olmayan ülke seçimi etkin lidere döner',page.evaluate("(()=>{const U=CW.UI,old=U.geoCountry;U.geoCountry='ZZZ';try{const html=U.leaderDesk(U.s);return !!html&&U.s.countries[U.geoCountry].alive}finally{U.geoCountry=old}})()"))
        # Açık kurgusal fixture: zorlayıcı üs talebi, düşük güven, pazarlık.
        page.evaluate("CW.UI.s.rel.EGY.SU.trust=0")
        page.locator('[data-a=geoOpen]').click()
        page.locator('#geoPackage').select_option('base')
        page.locator('[data-a=geoSubmit]').click()
        check(tag+'Liderin gerçek karşı teklifi masaya gelir',page.evaluate("CW.UI.s.geo.talks.filter(t=>t.status==='open').at(-1).answer.status==='counter'"))
        page.locator('[data-a=geoAccept]').click()
        check(tag+'Karşı tekliften sınırlı liman erişimi doğar',page.evaluate("CW.UI.s.countries.EGY.ports.includes('SU')"))
        page.evaluate("CW.UI.s.countries.EGY.bases.push('SU');CW.Military.crisisCheck(CW.UI.s,'base_EGY');CW.UI.render();CW.UI.checkDecisions()")
        page.locator('#modal .opt:not([disabled])',has_text='Gizli kanal').first.click()
        page.locator('[data-c=geoCountry]').select_option('USA')
        page.locator('#geoMode').select_option('crisis')
        page.locator('[data-a=geoOpen]').click()
        check(tag+'Mevcut kriz için lider kanalı açılır',page.locator('#geoDeal option').count()==4)
        page.locator('#geoDeal').select_option('face')
        page.locator('[data-a=geoResolve]').click()
        check(tag+'Kriz pazarlığı gerçek karar motoruna ulaşır',page.evaluate("CW.UI.s.geo.talks.filter(t=>t.mode==='crisis').at(-1).round===1"))
        page.locator('#pbody .tab',has_text='Anlaşma masası').click()
        page.locator('[data-c=cbType]').select_option('support')
        check(tag+'BM/kriz desteği düzenlenebilir',page.locator('#cbTopic option').count()==2)
        page.locator('[data-c=cbType]').select_option('limit_cooperation')
        check(tag+'Askerî ortak sınırlaması düzenlenebilir',page.locator('#cbTarget').count()==1)
        check(tag+'Koşullu taslakta madde kaldırmak bağımlıları temizler',page.evaluate("(()=>{const U=CW.UI;U.draft={parties:['SU','EGY'],clauses:[{type:'trade'},{type:'port',requires:0},{type:'support',requires:1},{type:'cultural'}]};U.pruneDraft((c,i)=>i===0);return U.draft.clauses.length===1&&U.draft.clauses[0].type==='cultural'})()"))
        page.locator('.nav[data-v=save]').click()
        page.locator('#pbody .btn',has_text='Kaydet').first.click()
        before=page.evaluate('CW.Save.hash(CW.UI.s)')
        page.locator('#pbody .btn',has_text='Yükle').first.click()
        check(tag+'Yeni görüşme ve kişilikler kayıt/yüklemede korunur',before==page.evaluate('CW.Save.hash(CW.UI.s)'))
        check(tag+'JavaScript hatası yok',not errors)
        check(tag+'Çevrimdışı ağ isteği yok',not requests)
        browser.close()
print('Toplam: %d geçti, %d kaldı'%(sum(ok for _,ok in results),sum(not ok for _,ok in results)))
