#!/usr/bin/env node
/* E5: generuoti šablonai dažniausiems filtrų deriniams (KELIONE 3: „kiekvienam deriniui – bent 5 labai skirtingi“).
   Deriniai: aukštai {1, 1 + mansarda, 2} × rūsiai {0, 1} × miegamieji {2, 3, 4, 5} – po 5; retesni (3 aukštai, 2 rūsiai,
   1 ir 6 miegamieji) – po 2. Penkių viename derinyje forma (stačiakampis, L, T, U, atriumas), stogas ir išdėstymas
   (garažas, atskira virtuvė, kabinetas, veidrodinis – dienos zona rytuose) parenkami lotyniškojo kvadrato principu, todėl
   bet kurie du skiriasi visais trimis. K4: be to – išorės paletė (app/js/p-sablonai-isore.js: fasado medžiaga ir spalva,
   viršutinio aukšto apdaila, cokolis, rėmų spalva, stogo danga), derinyje – skirtingų fasado grupių; stogų rūšys derinyje
   skirtingos (ir pusvalminis), plokščių ≤ 30 %. Kiekvienas sukalibruojamas naršyklėje (plotas, normos – tools/sablonai-lib.js).
   Paleidimas: node tools/sablonai-gen.js [--dry]   → app/js/p-sablonai-gen.js (patikra – node tests/p-sablonai.js) */
const L = require('./sablonai-lib');
const X = require('../app/js/p-sablonai-isore.js'); // K4: išorės paletės (fasadas, rėmai, stogo danga)

const FORMS = ['rect', 'L', 'T', 'U', 'atrium'];
// K4: kiekviename derinyje 5 skirtingos stogo rūšys; plokščių (flat, green) – ne daugiau kaip 1 iš 5 ir tik dalyje derinių (≤ 30 %)
const HALF = (pitch) => ({ type: 'gable', pitch, ends: 'half' }); // pusvalminis (isore-stogai.js ISO-STOGAS-PUSVALMIS)
const ROOFS = {
  1: (c) => [{ type: 'gable', pitch: 35 }, { type: 'hip', pitch: 25 }, [{ type: 'flat', pitch: 2 }, HALF(38), { type: 'green', pitch: 2 }, { type: 'butterfly', pitch: 10 }][c % 4], { type: 'shed', pitch: 12 }, { type: 'barn', pitch: 45 }],
  1.5: () => [{ type: 'gable', pitch: 42 }, { type: 'mansard', pitch: 45 }, { type: 'barn', pitch: 45 }, { type: 'hip', pitch: 40 }, HALF(45)],
  2: (c) => [{ type: 'hip', pitch: 25 }, [{ type: 'flat', pitch: 2 }, { type: 'green', pitch: 2 }][c % 2], { type: 'gable', pitch: 32 }, { type: 'shed', pitch: 10 }, [HALF(35), { type: 'butterfly', pitch: 10 }, { type: 'barn', pitch: 40 }][c % 3]],
  3: () => [{ type: 'flat', pitch: 2 }, { type: 'gable', pitch: 30 }, { type: 'hip', pitch: 22 }, { type: 'shed', pitch: 8 }, { type: 'green', pitch: 2 }],
};
const LAYS = [{ garage: 1 }, { open: false }, { mirror: true }, { office: true, garage: 2 }, { mirror: true, open: false }];
const STYLE = { flat: 'modern', green: 'modern', shed: 'modern', butterfly: 'modern', hip: 'classic', mansard: 'classic', barn: 'barn' };
// K4: paletės derinyje – skirtingų fasado grupių (tinkas, medis, klinkeris, fibrocementas), tinkančios stogui
const EXT_N = {};
function assignExt(group, c) {
  const usedIds = [], usedFams = [];
  // pirmiausia ribotesni stogai (mansardinis, barnhouse…), kad jiems liktų tinkama paletė
  const lim = (d) => X.IDS.filter((id) => X.EXT[id].roofs.includes(X.roofKind(d.roof))).length;
  group.slice().sort((a, b) => lim(a) - lim(b)).forEach((d, j) => {
    const id = X.pick(X.roofKind(d.roof), c * 5 + j * 3, usedIds, usedFams.length >= 4 ? [] : usedFams, null, EXT_N);
    EXT_N[id] = (EXT_N[id] || 0) + 1;
    d.ext = id; usedIds.push(id); usedFams.push(X.EXT[id].fam);
  });
}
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
  for (const fl of [1, 1.5, 2]) for (const bas of [0, 1]) for (const bed of [2, 3, 4, 5]) { const g = []; for (let i = 0; i < 5; i++) g.push(desc(fl, bas, bed, i, c)); assignExt(g, c); list.push(...g); c++; }
  const RARE = [[3, 0, 3], [3, 0, 4], [3, 1, 4], [2, 2, 4], [2, 2, 5], [1, 0, 1], [1.5, 0, 1], [1, 0, 6], [2, 0, 6], [2, 1, 6]];
  RARE.forEach(([fl, bas, bed]) => { const g = []; for (let i = 0; i < 2; i++) g.push(desc(fl, bas, bed, i, c)); assignExt(g, c); list.push(...g); c++; });
  console.log('aprašų: ' + list.length);
  if (process.argv.includes('--dry')) { // tik aprašų statistika (be kalibravimo)
    const cnt = (f) => list.reduce((o, d) => { const k = f(d); o[k] = (o[k] || 0) + 1; return o; }, {});
    console.log('stogai', cnt((d) => X.roofKind(d.roof)), '\nfasadai', cnt((d) => X.EXT[d.ext].fam), '\npaletės', cnt((d) => d.ext));
    return;
  }
  let res = await L.calibrate(list);
  // K4: netinkančiam – formų sukeitimas su kitu to paties derinio šablonu (stogai ir paletės lieka, todėl derinyje formos,
  // stogai ir fasadai vis tiek poromis skirtingi); tik jei nepavyksta – kita forma (žemiau)
  const strip = (d, form) => { const x = Object.assign({}, d, { form }); delete x.meta; delete x.s; delete x.knee; delete x.compact; return x; };
  for (const bd of res.filter((d) => d.meta.bad)) {
    const cur = res.find((d) => d.id === bd.id);
    if (!cur.meta.bad) continue;
    const grp = res.filter((d) => d.id !== bd.id && d.id.replace(/-\d+$/, '') === bd.id.replace(/-\d+$/, '') && !d.meta.bad);
    for (const y of grp) {
      const [a, b] = await L.calibrate([strip(cur, y.form), strip(y, cur.form)], () => {});
      if (!a.meta.bad && !b.meta.bad) { res[res.findIndex((d) => d.id === a.id)] = a; res[res.findIndex((d) => d.id === b.id)] = b; console.log(`formos sukeistos: ${a.id} ↔ ${b.id}`); break; }
    }
  }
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
