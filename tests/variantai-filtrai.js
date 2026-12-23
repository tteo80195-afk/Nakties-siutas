/* VARIANTAI: app/js/variantai-katalogas.js be naršyklės – įkėlimas iš data/katalogas, filtrai (lygis / kaina / stilius / tipas / paieška),
   aspektai, kainos tekstas, senumas, KatGfx eilutė. */
'use strict';
const fs = require('fs'), path = require('path');
const V = require('../app/js/variantai-katalogas.js');
const D = path.join(__dirname, '../data/katalogas');
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('KLAIDA: ' + m); } };
const docs = {};
fs.readdirSync(D).filter((f) => f.endsWith('.json')).forEach((f) => (docs[f] = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'))));
const c = V.init(docs);
ok(c.viso > 2900 && c.kategorijos >= 14, 'įkelta ' + JSON.stringify(c));
ok(Object.keys(V.byId).length === c.viso, 'id unikalūs įkėlus');

/* lygiai */
['langai', 'durys', 'virtuves', 'grindys'].forEach((k) => {
  const viso = V.filter(k, {}).length, f = V.facets(k);
  ok(f.viso === viso, k + ': aspektų viso ' + f.viso + ' ≠ ' + viso);
  ok(f.lygiai[1] > 0 && f.lygiai[2] > 0 && f.lygiai[3] > 0, k + ': trūksta lygio');
  [1, 2, 3].forEach((l) => ok(V.filter(k, { lygis: l }).length === f.lygiai[l], k + ': filtras lygis ' + l + ' ≠ aspektai'));
  const a = V.filter(k, { lygis: [1, 3] });
  ok(a.length === f.lygiai[1] + f.lygiai[3] && a.every((r) => r.kainosLygis === 1 || r.kainosLygis === 3), k + ': lygis [1,3]');
});
/* kaina: rikiavimas ir ribos */
const dur = V.filter('durys', { min: 200, max: 500 });
ok(dur.length > 0 && dur.every((r) => V.kaina(r) >= 200 && V.kaina(r) <= 500), 'durys 200–500 €');
ok(dur.every((r, i) => !i || V.kaina(dur[i - 1]) <= V.kaina(r)), 'rikiuota pagal kainą didėjančia tvarka');
const langaiVisi = V.filter('langai', {}), pirmasBeKainos = langaiVisi.findIndex((r) => V.kaina(r) == null);
ok(pirmasBeKainos < 0 || langaiVisi.slice(pirmasBeKainos).every((r) => V.kaina(r) == null), 'be kainos – sąrašo gale');
ok(V.filter('langai', { slepkBeKainos: true }).every((r) => V.kaina(r) != null), 'slepkBeKainos');
/* stilius: aspektai atsižvelgia į kitus filtrus, bet ne į savo */
const st = V.facets('stogai', {});
ok(Object.keys(st.stiliai).length >= 5, 'stogai: stilių aspektų ' + Object.keys(st.stiliai).length);
const sk = V.filter('stogai', { stiliai: ['scandi'] });
ok(sk.length === st.stiliai.scandi && sk.every((r) => r.stiliai.includes('scandi')), 'stogai: scandi filtras = aspektas');
const sk2 = V.facets('stogai', { stiliai: ['scandi'], lygis: 1 });
ok(sk2.stiliai.scandi === V.filter('stogai', { lygis: 1 }).filter((r) => (r.stiliai || []).includes('scandi')).length, 'aspektas: stilius nefiltruojamas savo filtru');
ok(sk2.viso === V.filter('stogai', { stiliai: ['scandi'], lygis: 1 }).length, 'aspektų viso = filtro rezultatas');
/* paieška (be diakritikų) */
ok(V.filter('virtuves', { q: 'shaker ąžuolas' }).length === V.filter('virtuves', { q: 'SHAKER azuolas' }).length && V.filter('virtuves', { q: 'shaker' }).length > 0, 'paieška be diakritikų');
ok(V.filter('baldai', { q: 'xyzneegzistuoja' }).length === 0, 'paieška be rezultatų');
/* šaltinis, patikra, senumas */
ok(V.filter('langai', { saltinis: 'procedurinis' }).every((r) => r.saltinis.tipas === 'procedurinis'), 'šaltinio filtras');
ok(V.filter('langai', { tikPatikrinta: true }).every((r) => r.saltinis.patikrinta), 'tikPatikrinta');
const informatoriaus = V.all('grindys').find((r) => r.saltinis.tipas === 'informatorius' && r.saltinis.data);
ok(!V.arSena(informatoriaus, informatoriaus.saltinis.data) && V.arSena(informatoriaus, '2099-01-01'), 'arSena pagal datą');
ok(V.filter('grindys', { now: '2099-01-01' }).every((r) => r.saltinis.tipas !== 'informatorius'), 'pasenę (> 90 d.): pagal nutylėjimą lieka tik kainyno kainos');
ok(V.filter('grindys', { now: '2099-01-01', rodykSenas: true }).some((r) => r.saltinis.tipas === 'informatorius'), 'rodykSenas: pasenę įrašai matomi tik peržiūrai');
ok(V.filter('grindys', {}).some((r) => r.saltinis.tipas === 'informatorius'), 'šviežios kainos rodomos');
const proc = V.all('langai').find((r) => r.saltinis.tipas === 'procedurinis');
ok(!V.arSena(proc, '2099-01-01'), 'kainyno (procedūrinio) varianto kaina nelaikoma sena pagal datą');
/* kainos tekstas */
const pri = V.all('virtuves').find((r) => r.kaina.tipas === 'prielaida');
ok(/prielaida – tikslinama/.test(V.kainaTekstas(pri)) && /€ \/ /.test(V.kainaTekstas(pri)), 'prielaidos kaina pažymėta: ' + V.kainaTekstas(pri));
ok(V.kainaTekstas(V.all('langai').find((r) => r.kaina.eur == null)) === 'kaina nenurodyta', 'be kainos');
const tikra = V.all('sviestuvai').find((r) => r.kaina.tipas === 'rinka');
ok(!/prielaida/.test(V.kainaTekstas(tikra, tikra.saltinis.data)) && /,\d\d €/.test(V.kainaTekstas(tikra, tikra.saltinis.data)), 'rinkos kaina: ' + V.kainaTekstas(tikra, tikra.saltinis.data));
const visiTekstai = V.all().map((r) => V.kainaTekstas(r) + ' ' + r.pavadinimas).join('\n');
ok(!/todo|fixme|patikrinti/i.test(visiTekstai), 'vartotojui rodomuose tekstuose nėra kūrėjų žymų');
/* KatGfx eilutė */
const row = V.toKatRow(proc);
ok(row.cat === 'windows' && /stiklų paketas/.test(row.name) && /profilis \d+ mm/.test(row.name) && /^\d+×\d+$/.test(row.dims) && /^#/.test(row.color), 'toKatRow langas: ' + JSON.stringify(row).slice(0, 200));
ok(V.toKatRow(V.all('laiptai').find((r) => r.saltinis.tipas === 'procedurinis')).cat === 'stairs', 'toKatRow laiptai');
ok(V.all().every((r) => { const x = V.toKatRow(r); return x.id && x.name && x.cat; }), 'visų įrašų KatGfx eilutė turi id, pavadinimą, kategoriją');
console.log(bad ? 'VARIANTAI filtrai: ' + bad + ' klaidų' : 'VARIANTAI filtrai: OK');
process.exit(bad ? 1 : 0);
