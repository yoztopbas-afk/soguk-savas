// Özgün kısa siyasi model özetleri. Kaynak ve lisans notları: docs/V094_LIDER_KAYNAKLARI.md.
// KALİBRASYON: tercih listeleri tarihsel tanı, psikolojik ölçüm veya otomatik veto değildir.
(function () {
  'use strict';
  var rows = [
    ['Mao Zedong','Devrimci bağımsızlık ve Çin ağırlığı','Dış askerî denetim ve eşitsiz ortaklık','mil_aid,support','base,limit_cooperation','china'],
    ['Deng Xiaoping','Modernleşme ve dış ekonomik açılım','Egemenliğin devri ve güvenlik kuşatması','trade,tech,credit','base,limit_cooperation','deng'],
    ['Josip Broz Tito','Bağlantısız sosyalizm ve iki blokla ticaret','Bir büyük gücün askerî vesayeti','trade,credit,nonaggression','base,limit_cooperation','tito'],
    ['Cemal Abdünnasır','Ulusal kalkınma ve Arap siyasi ağırlığı','Sömürgeci denetim ve dayatılan üsler','credit,tech,mil_aid','base,limit_cooperation','suez'],
    ['Enver Sedat','Toprakların geri alınması ve pazarlıkla güvenlik','Dış politika seçeneklerinin tek merkeze bağlanması','nonaggression,security_guarantee,trade','limit_cooperation','camp'],
    ['Fidel Castro','Devrimin güvenliği ve dış dayanışma','Rejim güvenliğinin pazarlık dışına itilmesi','security_guarantee,mil_aid,support','limit_cooperation','cuba'],
    ['Jawaharlal Nehru','Bağlantısızlık ve barışçı kalkınma','Büyük güçlerin üs ve blok dayatması','trade,tech,nonaggression','base,limit_cooperation','bandung'],
    ['Indira Gandhi','Stratejik hareket alanı ve ulusal güvenlik','Bölgesel güvenlikte dış dayatma','security_guarantee,tech,mil_aid','base,limit_cooperation','indira'],
    ['Ho Şi Minh','Ulusal bağımsızlık ve Vietnam birliği','Sömürgeci vesayet ve kalıcı bölünme','mil_aid,support,credit','base,limit_cooperation','vietnam'],
    ['Kim İl-sung','Yönetimin güvenliği ve büyük güçler arasında özerklik','Dış denetim ve askerî bağımlılığın dayatılması','mil_aid,aid,security_guarantee','base,limit_cooperation','kim'],
    ['Enver Hoca','İdeolojik bağımsızlık ve yönetimin korunması','Parti çizgisine dış müdahale','aid,mil_aid','base,limit_cooperation','hoxha'],
    ['Charles de Gaulle','Fransız stratejik özerkliği ve Avrupa ağırlığı','Entegre dış askerî komutanın dayatılması','trade,nonaggression','base,limit_cooperation','elysee'],
    ['Konrad Adenauer','Batı güvenliği ve Avrupa uzlaşması','Batı bağlarının tek taraflı çözülmesi','trade,security_guarantee','neutrality,limit_cooperation','elysee'],
    ['Willy Brandt','Doğu ile normalleşme ve güvenlik diyaloğu','Tek taraflı baskı ve güvenlik bağlarının dayatmayla sökülmesi','trade,cultural,nonaggression','base','ostpolitik'],
    ['Adnan Menderes','Batı güvenliği içinde ekonomik kaynak ve kalkınma','Yardımın kesilmesi ve güvenliğin zayıflaması','credit,aid,trade','neutrality','menderes'],
    ['İsmet İnönü','İhtiyatlı güvenlik ve diplomatik hareket alanı','Güvencelerin tek taraflı koşullandırılması','nonaggression,trade','base,limit_cooperation','inonu'],
    ['Süleyman Demirel','Kalkınma, kaynak çeşitliliği ve güvenlik bağları','Ulusal güvenlikte dış dayatma','credit,tech,trade','limit_cooperation','demirel'],
    ['Bülent Ecevit','Ulusal hareket alanı ve Kıbrıs güvenliği','Dış baskıyla siyasi hareket alanının kapatılması','trade,nonaggression','limit_cooperation,base','ecevit'],
    ['Dwight D. Eisenhower','Ekonomik dayanıklılık, caydırıcılık ve ittifaklar','Müttefik güvenliğinin aşınması','nonaggression,armscontrol','base','eisenhower'],
    ['John F. Kennedy','Kriz yönetimi ve müttefiklere güvence','Doğrudan stratejik tehdit ve dayatılmış geri çekilme','nonaggression,armscontrol','base','kennedy'],
    ['Lyndon B. Johnson','Çevreleme ve müttefik taahhütleri','Çevreleme politikasının tek taraflı çözülmesi','security_guarantee,nonaggression','limit_cooperation','lbjohnson'],
    ['Richard Nixon','Güç dengesi, Çin açılımı ve kontrollü yumuşama','Karşılıksız stratejik taviz','trade,armscontrol,nonaggression','limit_cooperation','nixon'],
    ['Jimmy Carter','Haklar, arabuluculuk ve silah sınırlama','Güvenliği ve uzlaşmayı bozan müdahale','cultural,armscontrol,nonaggression','base','carter'],
    ['Ronald Reagan','Caydırıcılık ve güç konumundan müzakere','Karşılıksız askerî geri çekilme','armscontrol,nonaggression','limit_cooperation','reagan'],
    ['George H. W. Bush','Koalisyon güvenliği ve ihtiyatlı geçiş yönetimi','Müttefiklerin güvenliğinin zayıflaması','nonaggression,trade,armscontrol','limit_cooperation','bush'],
    ['Bill Clinton','Ekonomik işbirliği ve çok taraflı güvenlik','Krizlerde diplomatik hareket alanının kapanması','trade,cultural,nonaggression','limit_cooperation','clinton'],
    ['George W. Bush','Ulusal güvenlik ve tehditlere karşı hareket serbestisi','Güvenlik politikasının dışarıdan sınırlandırılması','security_guarantee,nonaggression','limit_cooperation','gwbush']
  ];
  CW.LEADER_PROFILES = {};
  rows.forEach(function (r) { CW.LEADER_PROFILES[r[0]] = {priority:r[1],redLine:r[2],welcome:r[3].split(','),sensitive:r[4].split(','),source:r[5]}; });
})();
