/* VARIANTAI: aprėptis – kiekvienai iš 14 kategorijų (langai, durys, stogai, fasadai, grindys, sienos, lubos, laiptai, turėklai, virtuvės, vonios,
   šviestuvai, baldai, aplinka) ≥ 3 kainos lygiai ir ≥ 10 skirtingų vizualių variantų (importuoti produktai + procedūriniai + nuorodos į medžiagas).
   Be to: procedūrinių variantų kaina – tik iš kainyno (kodas egzistuoja), jokių parduotuvių nuotraukų (pbr tik CC0 rinkiniai iš docs/licencijos.md),
   generatorius atkuriamas (tools/variantai-gen.js = įrašyti failai; kainų nuokrypis tik įspėjamas). */
'use strict';
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '../data/katalogas');
const KAT = ['langai', 'durys', 'stogai', 'fasadai', 'grindys', 'sienos', 'lubos', 'laiptai', 'turekliai', 'virtuves', 'vonios', 'sviestuvai', 'baldai', 'aplinka'];
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('KLAIDA: ' + m); } };
const lic = fs.readFileSync(path.join(__dirname, '../docs/licencijos.md'), 'utf8');
const rd = (f) => (fs.existsSync(path.join(D, f)) ? JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).irasai : []);
const eilutes = [];
KAT.forEach((k) => {
  const a = rd(k + '.json').concat(rd(k + '-variantai.json'));
  const sig = new Set(a.map((r) => [r.vizualas.gen, r.vizualas.spalva, r.vizualas.paviršius, r.vizualas.medziaga, JSON.stringify(r.vizualas.parametrai || {}), r.saltinis.tipas === 'informatorius' ? r.pavadinimas : ''].join('|')));
  const t = [0, 0, 0]; a.forEach((r) => { if (r.kainosLygis) t[r.kainosLygis - 1]++; });
  ok(sig.size >= 10, k + ': vizualių variantų ' + sig.size + ' < 10');
  ok(t.every((x) => x >= 3), k + ': kainos lygiai 1/2/3 = ' + t.join('/') + ' (reikia ≥ 3 kiekviename)');
  eilutes.push(k.padEnd(10) + String(a.length).padStart(5) + ' įr.  vizualių ' + String(sig.size).padStart(4) + '  lygiai ' + t.join('/'));
  a.forEach((r) => {
    if (r.saltinis.tipas !== 'procedurinis') return;
    ok(r.kaina.sudetis && r.kaina.sudetis.length > 0, r.id + ': procedūrinis variantas be kainyno kodų');
    ok(r.kaina.tipas === 'rinka' || r.ispejimai.includes('kaina-prielaida'), r.id + ': prielaida be įspėjimo');
    ok(!r.vizualas.pbr || lic.includes(r.vizualas.pbr), r.id + ': PBR „' + r.vizualas.pbr + '“ neįrašytas docs/licencijos.md');
    ok(r.vizualas.modelis == null, r.id + ': išorinis modelis be licencijos įrašo');
  });
});
/* generatorius = failai (struktūra); kainų nuokrypis – tik pranešimas */
const G = require('../tools/variantai-gen.js').sukurk({ procedurinis: true });
let kainuNuokrypis = 0;
Object.keys(G).forEach((k) => {
  const nauji = JSON.parse(G[k]).irasai, seni = rd(k + '-variantai.json');
  const strip = (r) => JSON.stringify(Object.assign({}, r, { kaina: Object.assign({}, r.kaina, { eur: 0, pastaba: '' }), kainosLygis: 0 }));
  ok(nauji.length === seni.length && nauji.every((r, i) => strip(r) === strip(seni[i])), k + '-variantai.json pasenęs – node tools/variantai-gen.js');
  nauji.forEach((r, i) => { if (seni[i] && r.kaina.eur !== seni[i].kaina.eur) kainuNuokrypis++; });
});
const ap = require('../tools/variantai-gen.js').rasykProgramai(true);
ok(ap.length === 0, 'app/data/katalogas pasenęs (' + ap.join(', ') + ') – node tools/variantai-gen.js');
if (kainuNuokrypis) console.log('PRANEŠIMAS: ' + kainuNuokrypis + ' variantų kaina ≠ dabartinis kainynas – paleisti node tools/variantai-gen.js');
eilutes.forEach((e) => console.log(e));
console.log(bad ? 'VARIANTAI aprėptis: ' + bad + ' klaidų' : 'VARIANTAI aprėptis: OK (14/14 kategorijų: ≥ 3 lygiai, ≥ 10 vizualių variantų)');
process.exit(bad ? 1 : 0);
