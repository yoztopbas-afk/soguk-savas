"""Tek tarayıcı/worker; iki çözünürlükte gerçek kontrol akışları. Diplomatik kabul için etiketli kurgusal fixture."""
from pathlib import Path
from playwright.sync_api import sync_playwright
results=[]
def check(name,ok):
 results.append((name,bool(ok)))
 if not ok: raise AssertionError(name)
 print('GEÇTİ '+name,flush=True)
with sync_playwright() as p:
 for width,height in [(1366,768),(1920,1080)]:
  browser=p.chromium.launch()
  page=browser.new_page(viewport={'width':width,'height':height})
  page.set_default_timeout(6000)
  errors=[];requests=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   if r.request.url.startswith(('file:','data:')):r.continue_()
   else:requests.append(r.request.url);r.abort()
  page.route('**/*',route)
  page.goto((Path(__file__).parent.parent/'dist/soguk-savas.html').resolve().as_uri())
  page.locator('#seedIn').fill('1953');page.get_by_role('button',name='Yönetimi devral').click()
  for _ in range(12):
   if not page.locator('#modal.open').count():break
   page.locator('#modal .opt:not([disabled])').first.click()
  tag=str(width)+' '
  page.evaluate("CW.UI.s.rel.CHN.SU.trust=80;CW.Map.click('CHN')")
  page.locator('#sbody .tab',has_text='Müzakere').click()
  check(tag+'Harita denetleyicisinden ülke müzakeresi açılır','Çin' in page.locator('#stitle').inner_text())
  page.locator('#sbody [data-a=topic]:not([disabled])').first.click()
  check(tag+'V0.11.1: Ekle ekranı değiştirmez, taslak satırı dolar',page.locator('#panel.open').count()==0 and page.locator('#sbody [data-a=topic]',has_text='Eklendi').count()==1)
  page.locator('#sbody [data-a=dosDesk]').click()
  page.locator('[data-a=dRemC]').first.click()
  page.locator('[data-c=cbType]').select_option('org_join')
  page.locator('#cbFrom').select_option('CHN');page.locator('#cbOrg').select_option('COMECON')
  page.locator('#cbPhase').select_option('6')
  page.locator('[data-a=cbAdd]').click()
  check(tag+'COMECON gecikmeli taslağı editörden oluşturulur',page.evaluate("CW.UI.draft.clauses.some(c=>c.type==='org_join'&&c.phase===6)"))
  page.locator('[data-a=dPropose]').click()
  check(tag+'İmza gerçek bekleyen taahhüt oluşturur',page.evaluate("CW.Diplomacy.membership(CW.UI.s,'COMECON','CHN').status==='waiting'"))
  check(tag+'Anlaşma kartı vade beklediğini gösterir','Tarih bekleniyor' in page.locator('#pbody').inner_text())
  page.evaluate("CW.UI.side('country',{id:'CHN'})");page.locator('#sbody .tab',has_text='Müzakere').click()
  check(tag+'İmzalı katılım için ikinci davet devre dışıdır',page.locator('[data-a=orgInv2][data-k=COMECON]').is_disabled())
  page.locator('.nav[data-v=diplomacy]').click()
  page.locator('#pbody .tab',has_text='Kuruluşlar').click()
  check(tag+'Kuruluş görünümü bekleyen katılımı gösterir','Bekleyen katılımlar' in page.locator('#pbody').inner_text())
  page.evaluate("(()=>{const s=CW.UI.s;s.t=6;const t=s.treaties.find(t=>t.clauses.some(c=>c.type==='org_join'&&c.from==='CHN'));CW.Diplomacy.tickTreaty(s,t);CW.UI.render();})()")
  check(tag+'Vadesinde motor üyeliği uygular ve görünüm aynı üyeliği okur',page.evaluate("CW.isMember(CW.UI.s,'COMECON','CHN')&&CW.Diplomacy.membership(CW.UI.s,'COMECON','CHN').status==='active'"))
  page.locator('#pbody .tab',has_text='Lider görüşmeleri').click()
  page.locator('[data-c=geoCountry]').select_option('EGY');page.locator('[data-a=geoOpen]').click()
  page.locator('[data-a=geoEdit]').click()
  check(tag+'Lider kanalı ortak özel taslak editörünü açar',page.locator('[data-a=geoDraftSubmit]').count()==1)
  page.locator('[data-c=cbType]').select_option('aid');page.locator('#cbAmt').fill('100');page.locator('[data-a=cbAdd]').click()
  page.locator('[data-c=cbType]').select_option('port');page.locator('#cbFrom').select_option('EGY');page.locator('#cbTo').select_option('SU');page.locator('#cbRequires').select_option('0');page.locator('[data-a=cbAdd]').click()
  page.locator('#dSecret').check()
  page.evaluate("CW.UI.s.rel.EGY.SU.trust=80")
  page.locator('[data-a=geoDraftSubmit]').click()
  check(tag+'Özel koşullu teklif lider kanalına iletilir',page.evaluate("CW.UI.s.geo.talks.some(t=>t.country==='EGY'&&t.answer&&t.answer.draft.secret)"))
  page.locator('[data-a=geoAccept]').click()
  check(tag+'Gizli imza gerçek ödeme ve sınırlı liman hakkı doğurur',page.evaluate("CW.UI.s.treaties.some(t=>t.secret&&t.clauses.some(c=>c.type==='aid'&&c.delivered>0))&&CW.UI.s.countries.EGY.ports.includes('SU')"))
  page.locator('#pbody .tab',has_text='Anlaşmalar').click()
  check(tag+'Oyuncu kendi gizli anlaşmasını açıkça etiketli görür','gizli' in page.locator('#pbody').inner_text())
  # Kontrollü kurgusal ihlal: gerçek üyelik sürdürme sözleşmesi ve gerçek ayrılma komutu.
  page.evaluate("(()=>{const s=CW.UI.s,r=CW.Diplomacy.sign(s,{parties:['SU','POL'],clauses:[{type:'org_maintain',from:'POL',org:'COMECON'},{type:'aid',from:'SU',to:'POL',amt:12}],months:24});if(!r.ok)throw Error(r.msg);CW.Diplomacy.leaveOrg(s,'COMECON','POL',true);s.t++;CW.Diplomacy.tickTreaty(s,s.treaties.find(t=>t.id===r.treaty));CW.UI.render();})()")
  # Noncritical event dosyası açılmadıysa karttan aynı ortak yanıt kullanılabilir.
  if page.locator('#modal.open').count():page.locator('#modal .opt:not([disabled])').first.click()
  response=page.locator('[data-a=treatyRespond]').first
  key=response.get_attribute('data-v')+'_'+response.get_attribute('data-k')
  page.locator('#breach_'+key).select_option('suspend');response.click()
  check(tag+'İhlale yanıt düğmesi gelecekteki yardımı askıya alır',page.evaluate("CW.UI.s.treaties.some(t=>t.clauses.some(c=>c.type==='aid'&&c.suspended))"))
  # Kurgusal ret fixture'ı: farklı iki davetli, biri ekonomik anlaşmaya açık, diğeri üs tavizini reddeder.
  page.evaluate("(()=>{const U=CW.UI;U.s.rel.FRA.SU.trust=-100;U.s.rel.IND.SU.trust=80;U.draft={parties:['SU','IND','FRA'],clauses:[{type:'trade',from:'SU',to:'IND',lvl:2},{type:'base',from:'FRA',to:'SU'}],months:12};U.geoTalk=null;U.tab.dip='editor';U.render();})()")
  page.locator('[data-a=dConference]').click();page.locator('[data-a=dConferenceRound]').click()
  check(tag+'Konferans ret ve gerçek kısmi anlaşma üretir',page.evaluate("CW.UI.s.geo.conferences.at(-1).status==='partial'"))
  check(tag+'Konferans katılımcı sonucu ekranda görünür','kısmi uzlaşma' in page.locator('#pbody').inner_text())
  page.locator('.nav[data-v=save]').click();page.locator('#pbody .btn',has_text='Kaydet').first.click()
  before=page.evaluate('CW.Save.hash(CW.UI.s)');page.locator('#pbody .btn',has_text='Yükle').first.click()
  check(tag+'Üyelik, konferans, gizlilik ve ihlal yanıtı kayıt döngüsünde korunur',before==page.evaluate('CW.Save.hash(CW.UI.s)'))
  check(tag+'JavaScript hatası yok',not errors)
  check(tag+'Çevrimdışı ağ isteği yok',not requests)
  check(tag+'Gövde yatay taşma üretmez',page.evaluate('document.documentElement.scrollWidth<=window.innerWidth'))
  browser.close()
print('Toplam: %d geçti, %d kaldı'%(sum(ok for _,ok in results),sum(not ok for _,ok in results)))
