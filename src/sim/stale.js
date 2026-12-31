// V0.12.2: konusu kalmayan dosya. Dosya masada beklerken ülke bizden kopabilir, ortadan kalkabilir, toprak el değiştirebilir
// ya da anlaşma bitebilir. Böyle bir dosyanın cevabı da kalmaz: sessizce kapanır, bedeli ve cezası yoktur.
// CW.Stale.why yalnız okur; CW.Stale.sweep dosyayı kapatır (ay başında, ay sonunda, her karardan ve oyuncu eyleminden sonra).
(function () {
  var S = CW.Stale = {}, Ev = CW.Events;
  // Dosya metninde ve etkisinde adı geçen ülkeler: bağlamdaki alan adları
  var F = { satellite_trouble: ['c'], cia_op: ['c'], africa_new_state: ['c'], kgb_proposal: ['id'], pole_birth: ['id'], riv_choice: ['a', 'b'], recl_choice: ['a', 'b'], cq_abandon: ['by'] };
  // Adı sabit dosyalar: konu ülkesi yoksa dosya da yoktur
  var NAMED = { korea_armistice: ['CHN'], turkey_claims: ['TUR'], austria_treaty: ['AUT'], iran_coup: ['IRN'], guatemala: ['GTM'], poland_october: ['POL'], hungary_crisis: ['HUN'], suez: ['EGY'], cominform: ['YUG'], sino_tension: ['CHN'], great_leap: ['CHN'], cuba_revolution: ['CUB'], cuba_missiles: ['CUB'], berlin: ['DDR'], prague: ['CSK'], afghan_request: ['AFG'], iraq_revolution: ['IRQ'], cuba_unrest: ['CUB'], cuba_sugar_oil: ['CUB'], poland_strikes: ['POL'], china_reform_partner: ['CHN'], us_china_opening: ['CHN'], china_nuke_request: ['CHN'], china_border_clash: ['CHN'], china_normalization: ['CHN'], cn_india: ['CHN', 'IND'], cq_chn_equal: ['CHN'], gbr_trade: ['GBR'], jpn_kuril: ['JPN'], fra_gaulle: ['FRA'], rou_line: ['ROU'], cub_export: ['CUB'], mex_line: ['MEX'], brd_ostpolitik: ['BRD'], jpn_siberia: ['JPN'], ita_pci: ['ITA'], can_grain: ['CAN'], cub_subsidy: ['CUB'] };
  var GONE = 'Dosyanın konusu ortadan kalktı', lives = function (s, id) { var c = s.countries[id], o = !c && s.orgs && s.orgs[id]; return id === 'SU' || !!(c && c.alive && s.rel[id]) || !!(o && o.active); }; // V0.12.3: konu bir kuruluş da olabilir (Avrupa Topluluğu)
  var RANK = function (s, id) { return CW.Diplomacy.RANK[(s.countries[id] || {}).suStatus] || 0; };
  var sat = function (k) { return function (s, x) { return (s.countries[x[k]] || {}).suStatus === 'satellite' ? null : 'Ülke artık uydumuz değil'; }; };
  var bloc = function (s, x) { return CW.Bloc.gone(s, x); }, none = function (L) { return L && L.length ? null : GONE; };
  var RULE = {
    bl_ask: bloc, bl_demand: bloc, bl_react: bloc, bl_end: bloc,
    sat_crisis: function (s, x) { return s.sats && s.sats[x.cid] ? sat('cid')(s, x) : GONE; }, satellite_trouble: sat('c'), cq_sat_aid: sat('cid'), cq_sat_crush: sat('cid'),
    rival_offer: function (s, x) { return RANK(s, x.cid) > 0 ? null : 'Ülke artık ortağımız değil'; },
    rival_dossier: function (s, x) { return none((x.ids || []).filter(function (id) { return lives(s, id) && RANK(s, id) > 0; })); },
    pole_birth: function (s, x) { var C = CW.Pole.cur(s); return C && C.id === x.id ? null : GONE; },
    recl_choice: function (s, x) { return CW.Land.owner(s, x.id) === x.b ? null : 'Toprak el değiştirdi'; },
    peace_conf: function (s, x) { var o = (s.occ || []).filter(function (y) { return y.id === x.occ; })[0]; return o && !o.done && lives(s, o.by) && lives(s, o.from) ? null : GONE; },
    treaty_renew: function (s, x) { return none(CW.Renew.items(s, x)); },
    treaty_breach: function (s, x) { var t = s.treaties.filter(function (y) { return y.id === x.treaty; })[0]; return t && t.status === 'active' && t.clauses[x.index] ? null : 'Anlaşma artık yürürlükte değil'; },
    need_renew: function (s, x) { return none(CW.Needs.renewList(s, x)); },
    order_need: function (s, x) { return none(CW.Orders.list(s).filter(function (o) { return o.id === x.oid; })); },
    order_ask: function (s, x) { return none(CW.Orders.list(s).filter(function (o) { return o.id === x.oid; })); },
    plant_old: function (s, x) { return CW.Plant.get(s, x.p) ? null : 'Tesis artık bizim değil'; },
    crisis_turn: function (s) { return s.crisis ? null : 'Kriz sona erdi'; },
    org_item: function (s, x) { if (x.x && !lives(s, x.x)) return GONE; if (x.k === 'autonomy') return sat('x')(s, x); return x.k === 'condemn' && x.w && !s.wars.some(function (w) { return w.id === x.w && w.active; }) ? 'Savaş sona erdi' : null; }
  };
  // Cumhuriyet dosyaları: Birlik'ten ayrılmış cumhuriyetin talebi kalmaz
  var mem = function (s, id) { var r = s.reps && s.reps[id]; return !!r && r.status === 'member'; }, rep = function (s, x) { return mem(s, x.rep) ? null : 'Cumhuriyet artık Birlik üyesi değil'; };
  ['rep_insurgency', 'rep_voice', 'secession', 'republic_demand'].forEach(function (k) { RULE[k] = rep; }); RULE.rep_dispute = function (s, x) { return mem(s, x.a) && mem(s, x.b) ? null : 'Cumhuriyet artık Birlik üyesi değil'; };
  S.RULE = RULE; S.NAMED = NAMED;
  // Dosyanın konusu olan ülkeler (test ve arayüz de buradan okur)
  S.who = function (dec) { var x = dec.ctx || {}, o = []; if (dec.kind === 'proposal') o = (dec.prop && dec.prop.parties || []).filter(function (i) { return i !== 'SU'; }); else { if (x.cid) o.push(x.cid); (F[dec.ev] || []).forEach(function (k) { if (x[k]) o.push(x[k]); }); o = o.concat(NAMED[dec.ev] || []); } return o.filter(function (i, n) { return o.indexOf(i) === n; }); };
  // Dosya neden geçersiz? Geçerliyse null. Durumu değiştirmez.
  S.why = function (s, dec) {
    if (dec.kind === 'war') return s.wars.some(function (w) { return w.id === dec.war && w.active; }) ? null : 'Savaş artık sürmüyor';
    if (dec.kind === 'postwar') return none((dec.friends || []).filter(function (f) { return lives(s, f); }));
    if (dec.kind === 'event' && !Ev.DEFS[dec.ev]) return null; // tanımı bulunmayan dosya kayıt onarımının işidir
    var out = S.who(dec).filter(function (id) { return !lives(s, id); })[0]; if (out) return CW.cname(s, out) + ' artık bağımsız bir devlet değil';
    return dec.kind === 'event' && RULE[dec.ev] ? RULE[dec.ev](s, dec.ctx || {}) : null;
  };
  // Metni ya da seçenekleri üretilemeyen dosya (bozuk kayıt). Yalnız kayıt açılırken bakılır, kopya üzerinde dener.
  S.broken = function (s, dec) {
    if (dec.kind !== 'event' || !Ev.DEFS[dec.ev]) return null;
    try { var d = Ev.DEFS[dec.ev], x = dec.ctx || {}; if (d.titleFn) d.titleFn(s, x); if (typeof d.text === 'function') d.text(s, x); Ev.options(s, dec); return null; } catch (e) { return 'Dosya okunamıyor: ' + e.message; }
  };
  var drop = S.drop = function (s, dec) {
    s.decisions = s.decisions.filter(function (d) { return d !== dec; }); s.notes = s.notes.filter(function (n) { return n.link !== 'decision:' + dec.id; });
    var p = s.blocs && s.blocs.pc; if (dec.ev === 'bl_ask' && p && p.cid === dec.ctx.cid && p.k === dec.ctx.k) delete s.blocs.pc; // bekleyen istek de düşer
  };
  S.sweep = function (s) { if (!s.decisions.length) return 0; var L = s.decisions.filter(function (d) { return S.why(s, d); }); L.forEach(function (d) { drop(s, d); }); return L.length; };
  // Eski kayıtta takılı kalan dosyalar
  S.clean = function (s, fixed) {
    var c = CW.deep(s), L = s.decisions.filter(function (d, i) { return S.why(s, d) || S.broken(c, c.decisions[i]); }); L.forEach(function (d) { drop(s, d); });
    if (L.length && fixed) fixed.push('Konusu kalmayan dosya kapatıldı: ' + L.map(function (d) { return d.title; }).join(', '));
  };
})();
