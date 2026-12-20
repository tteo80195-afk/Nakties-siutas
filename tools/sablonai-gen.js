#!/usr/bin/env node
/* E5: generuoti šablonai dažniausiems filtrų deriniams (KELIONE 3: „kiekvienam deriniui – bent 5 labai skirtingi“).
   Deriniai: aukštai {1, 1 + mansarda, 2} × rūsiai {0, 1} × miegamieji {2, 3, 4, 5} – po 5; retesni (3 aukštai, 2 rūsiai,
   1 ir 6 miegamieji) – po 2. Penkių viename derinyje forma (stačiakampis, L, T, U, atriumas), stogas ir išdėstymas
   (garažas, atskira virtuvė, kabinetas, veidrodinis – dienos zona rytuose) parenkami lotyniškojo kvadrato principu, todėl
   bet kurie du skiriasi visais trimis. Kiekvienas sukalibruojamas naršyklėje (plotas, normos – tools/sablonai-lib.js).
   Paleidimas: node tools/sablonai-gen.js   → app/js/p-sablonai-gen.js (patikra – node tests/p-sablonai.js) */
const L = require('./sablonai-lib');

const FORMS = ['rect', 'L', 'T', 'U', 'atrium'];
const ROOFS = {
  1: (c) => [{ type: 'gable', pitch: 35 }, { type: 'hip', pitch: 25 }, { type: 'flat', pitch: 2 }, { type: 'shed', pitch: 12 }, [{ type: 'butterfly', pitch: 10 }, { type: 'green', pitch: 2 }, { type: 'barn', pitch: 45 }][c % 3]],
  1.5: () => [{ type: 'gable', pitch: 42 }, { type: 'mansard', pitch: 45 }, { type: 'barn', pitch: 45 }, { type: 'hip', pitch: 40 }, { type: 'gable', pitch: 48, overhang: 20 }],
  2: (c) => [{ type: 'hip', pitch: 25 }, { type: 'flat', pitch: 2 }, { type: 'gable', pitch: 32 }, { type: 'shed', pitch: 10 }, [{ type: 'green', pitch: 2 }, { type: 'butterfly', pitch: 8 }][c % 2]],
  3: () => [{ type: 'flat', pitch: 2 }, { type: 'gable', pitch: 30 }, { type: 'hip', pitch: 22 }, { type: 'shed', pitch: 8 }, { type: 'green', pitch: 2 }],
};
const LAYS = [{ garage: 1 }, { open: false }, { mirror: true }, { office: true, garage: 2 }, { mirror: true, open: false }];
const STYLE = { flat: 'modern', green: 'modern', shed: 'modern', butterfly: 'modern', hip: 'classic', mansard: 'classic', barn: 'barn' };
const BASE = { 1: 62, 2: 86, 3: 112, 4: 138, 5: 160, 6: 188 };
const FLK = { 1: 1, 1.5: 1.06, 2: 1.12, 3: 1.3 };
const FORM_N = { rect: 'Stačiakampis', L: 'L formos', T: 'T formos', U: 'U formos' };
const FL_N = { 1: 'vienaaukštis', 1.5: 'su mansarda', 2: 'dviaukštis', 3: 'triaukštis' };
const BED_W = (n) => n + (n === 1 ? ' miegamasis' : n < 10 ? ' miegamieji' : ' miegamųjų');

function desc(fl, bas, bed, i, c) {
  const form = FORMS[(i + c) % 5];
  const roof = ROOFS[fl](c)[(i * 2 + c) % 5];
  const lay = LAYS[(i * 3 + c) % 5];
  const style = STYLE[roof.type] || (c % 2 ? 'classic' : 'scandi');
  const area = Math.round(BASE[bed] * FLK[fl] * (bas === 2 ? 1.8 : bas ? 1.45 : 1) * (0.92 + 0.04 * i));
  const fn = form === 'atrium' ? FL_N[fl].charAt(0).toUpperCase() + FL_N[fl].slice(1) + ' su atriumu' : FORM_N[form] + ' ' + FL_N[fl];
  const name = fn + (bas === 2 ? ' su 2 rūsiais' : bas ? ' su rūsiu' : '') + ', ' + BED_W(bed);
  return Object.assign({
    id: `g-${String(fl).replace('.', '')}-${bas}-${bed}-${i + 1}`, name, fl: String(fl), bas, bed, area, form, roof, style,
    garage: 0, open: true, office: false, mirror: false, bath: bed >= 4 ? 3 : bed === 3 ? 2 : 1, v: (i + c) % 3,
  }, lay);
}

(async () => {
  const list = [];
  let c = 0;
  for (const fl of [1, 1.5, 2]) for (const bas of [0, 1]) for (const bed of [2, 3, 4, 5]) { for (let i = 0; i < 5; i++) list.push(desc(fl, bas, bed, i, c)); c++; }
  const RARE = [[3, 0, 3], [3, 0, 4], [3, 1, 4], [2, 2, 4], [2, 2, 5], [1, 0, 1], [1.5, 0, 1], [1, 0, 6], [2, 0, 6], [2, 1, 6]];
  RARE.forEach(([fl, bas, bed]) => { for (let i = 0; i < 2; i++) list.push(desc(fl, bas, bed, i, c)); c++; });
  console.log('aprašų: ' + list.length);
  let res = await L.calibrate(list);
  // netinkantiems – kita forma tame pačiame derinyje (stogas ir išdėstymas lieka, todėl skirtingumas išlieka)
  for (let pass = 0; pass < 3; pass++) {
    const bad = res.filter((d) => d.meta.bad);
    if (!bad.length) break;
    console.log(`kita forma ${pass + 1}: ${bad.length}`);
    const alt = await L.calibrate(bad.map((d) => { const x = Object.assign({}, d, { form: FORMS[(FORMS.indexOf(d.form) + 1 + pass) % 5] }); delete x.meta; delete x.s; delete x.knee; return x; }), () => {});
    alt.forEach((a) => { if (!a.meta.bad) res[res.findIndex((d) => d.id === a.id)] = a; });
  }
  const bad = res.filter((d) => d.meta.bad);
  bad.forEach((d) => console.log('NETINKA ' + d.id + ': ' + d.meta.bad));
  res = res.filter((d) => !d.meta.bad);
  L.writeData('app/js/p-sablonai-gen.js', 'TPL_GEN', res, 'E5: generuoti šablonai (aukštai × rūsiai × miegamieji, po 5 skirtingus) – tools/sablonai-gen.js.');
  console.log(`ĮRAŠYTA app/js/p-sablonai-gen.js: ${res.length} (netiko ${bad.length})`);
})();
