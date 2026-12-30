/* IŠORĖ (KOKYBĖ 12-28): šablono pavadinimo ir aprašo teiginiai sutampa su tuo, kas iš tikrųjų pastatoma – miegamųjų skaičius
   (iš viso ir pagal aukštus), garažas, balkonas, erkeris, dienos zonos aukštas, stogo tipas ir nuolydis (plotai tekstuose – netikrinami). Tikrinami visi galerijos šablonai.
   node tests/isore-sablonu-tekstai.js            (IDS=id1,id2 – tik nurodyti) */
const L = require('./kokybe/lib.js');

const NUM = { 1: /^(1|vienas|viena|vieno|vienu|vienam|vieną)$/, 2: /^(2|du|dvi|dviejų|dviem|abu)$/, 3: /^(3|trys|trijų|trimis|tris)$/, 4: /^(4|keturi|keturių|keturiais|keturis)$/, 5: /^(5|penki|penkių|penkiais|penkis)$/, 6: /^(6|šeši|šešių|šešiais|šešis)$/ };
const num = (w) => +(Object.keys(NUM).find((k) => NUM[k].test(w)) || 0);
const W = '[a-ząčęėįšųūž0-9]+';
// N_RE – tik nuo žodžio pradžios („kiekvienas miegamasis“ – ne „vienas“)
const N_RE = '(?<![a-ząčęėįšųūž0-9])(1|2|3|4|5|6|vienas|viena|vieno|vienu|vienam|vieną|du|dvi|dviejų|dviem|abu|trys|trijų|trimis|tris|keturi|keturių|keturiais|keturis|penki|penkių|penkiais|penkis|šeši|šešių|šešiais|šešis)';
const DOWN = '(?:apačioje|parteryje|pirmame aukšte|pirmo aukšto)', UP = '(?:viršuje|mansardoje|palėpėje|po stogu|antrame aukšte)', CEL = '(?:rūsyje)';
const PLACE = `(${DOWN}|${UP}|${CEL})`;
const placeOf = (w) => (new RegExp('^' + DOWN).test(w) ? 'down' : new RegExp('^' + CEL).test(w) ? 'cellar' : 'up');
const all = (re, s) => [...s.matchAll(new RegExp(re, 'g'))];

/** Teiginiai iš teksto: { total, down, up, cellar (skaičiai), noDown, noUp, guestDown, garage, noGarage, garage2, garageBelow, balcony, roof, pitch } */
function claims(name, desc) {
  const c = {};
  for (const part of [name, desc]) {
    let s = part.toLowerCase().replace(/[„“"]/g, '');
    if (/svečių (kambarys|apartamentai)( ir skalbykla)? (apačioje|parteryje)|kambarys apačioje/.test(s) && !/miegam\S* apačioje/.test(s)) c.guestDown = true;
    // „du vaikų kambariai ir tėvų miegamasis“
    all(`${N_RE} vaikų kambariai ir tėvų miegamasis`, s).forEach((m) => { c.total = num(m[1]) + 1; });
    // „N miegamieji … apačioje / viršuje / rūsyje“, „+ N viršuje“, „, du mansardoje“, „vienas palėpėje“
    const used = [];
    const take = (m, n, where) => { c[placeOf(where)] = n; used.push([m.index, m.index + m[0].length]); };
    all(`${N_RE}(?: (?:${W} )?miegam${W})? ${PLACE}`, s).forEach((m) => take(m, num(m[1]), m[2]));
    all(`${PLACE} tik ${N_RE} (?:${W} )?kambar${W}`, s).forEach((m) => take(m, num(m[2]), m[1]));
    all(`visi ${N_RE}? ?(?:miegam${W} )?${PLACE}`, s).forEach((m) => { c.noDown = !/apačioje|parteryje/.test(m[2]); if (m[1]) c.total = num(m[1]); });
    // „miegamieji viršuje“ be skaičiaus – visi (išskyrus svečių kambarį apačioje)
    all(`miegamieji (?:yra )?${PLACE}`, s).forEach((m) => { if (used.some(([a, b]) => m.index >= a && m.index < b)) return; c[placeOf(m[1]) === 'down' ? 'noUp' : 'noDown'] = true; });
    // bendras skaičius: „N (žodis) miegam…“, po kurio nėra aukšto
    all(`${N_RE} (?:(?:${W}) )?(?:miegam${W})(?! ${PLACE})`, s).forEach((m) => {
      if (used.some(([a, b]) => m.index >= a && m.index < b)) return;
      if (/^ (zon|sparn|etap)/.test(s.slice(m.index + m[0].length)) || /pirmas etapas – pilnas $/.test(s.slice(0, m.index))) return; // ne viso namo skaičius
      const n = num(m[1]); if (n && !(c.total > n)) c.total = n;
    });
    if (/\bbe garažo/.test(s)) c.noGarage = true;
    else if (/garaž/.test(s)) c.garage = true;
    if (/(dvivie\S*|dvigub\S*|2 vietų|dviejų (automobilių|vietų)) garaž|garaž\S* (dviem|2) automobil/.test(s)) c.garage2 = true;
    if (/garažas (po namu|rūsyje)|garaž\S* rūsyje|požemin\S* garaž/.test(s)) c.garageBelow = true;
    if (/(\d)-as miegamasis/.test(s) && /rūsyje/.test(s)) c.cellarMin = 1;
    if (/pusė miegamųjų – rūsyje/.test(s)) c.cellarMin = 1;
    if (/balkon/.test(s) && !/be balkon/.test(s)) c.balcony = true;
    if (/erker/.test(s) && !/be erker/.test(s)) c.bay = true;
    const lv = /(?:dienos zona|svetainė)(?: yra)? (apačioje|viršuje)/.exec(s);
    if (lv) c.living = lv[1] === 'viršuje' ? 'up' : 'down';
    const roof = /žalias plokščias/.test(s) ? 'green' : /plokšči(as|astog|u stog)|plokščias stogas|po plokščiu/.test(s) ? 'flat' : /keturšlait/.test(s) ? 'hip' : /dvišlait/.test(s) ? 'gable' : /vienšlait/.test(s) ? 'shed' : /drugelio/.test(s) ? 'butterfly' : /barnhouse stog/.test(s) ? 'barn' : /laužt/.test(s) ? 'mansard' : null;
    if (roof) c.roof = c.roof && c.roof !== roof ? c.roof + '/' + roof : roof;
    const p = /(\d{2})° (?:\S+ )?stog|stogas? (\d{2})°/.exec(s) || /(\d{2})° stačiu stogu|stačiu (\d{2})° stogu/.exec(s);
    if (p) c.pitch = +(p[1] || p[2]);
  }
  return c;
}

/** Neatitikimų sąrašas (tekstas → planas). */
function check(c, p) {
  const bed = { down: 0, up: 0, cellar: 0 };
  p.rooms.forEach(([li, type]) => { if (type === 'bedroom' || type === 'kids') bed[li < 0 ? 'cellar' : li > 0 ? 'up' : 'down']++; });
  const total = bed.down + bed.up + bed.cellar, plan = `plane ${bed.down} apačioje + ${bed.up} viršuje${bed.cellar ? ' + ' + bed.cellar + ' rūsyje' : ''}`, out = [];
  if (c.total && c.total !== total) out.push(`miegamųjų ${c.total}, ${plan}`);
  for (const k of ['down', 'up', 'cellar']) if (c[k] != null && c[k] !== bed[k]) out.push(`${{ down: 'apačioje', up: 'viršuje', cellar: 'rūsyje' }[k]} ${c[k]}, ${plan}`);
  if (c.noDown && bed.down > (c.guestDown ? 1 : 0)) out.push(`„miegamieji viršuje“, ${plan}`);
  if (c.noUp && bed.up > 0) out.push(`„miegamieji apačioje“, ${plan}`);
  if (c.guestDown && !bed.down) out.push(`„kambarys apačioje“, ${plan}`);
  if (c.cellarMin && !bed.cellar) out.push(`„miegamasis rūsyje“, ${plan}`);
  const gar = p.rooms.filter((r) => r[1] === 'garage');
  if (c.garage && !gar.length) out.push('garažas, plane jo nėra');
  if (c.noGarage && gar.length) out.push('„be garažo“, plane garažas yra');
  if (c.garage2 && gar.length && gar.reduce((a, r) => a + r[3], 0) < 28) out.push('dvivietis garažas, plane ' + Math.round(gar.reduce((a, r) => a + r[3], 0)) + ' m²');
  if (c.garageBelow && !gar.some((r) => r[0] < 0)) out.push('garažas rūsyje / po namu, plane ne rūsyje');
  if (c.balcony && !p.balcony) out.push('balkonas, plane jo nėra');
  if (c.bay && !p.bay) out.push('erkeris, plane jo nėra');
  if (c.living && !p.rooms.some((r) => r[1] === 'living' || r[1] === 'kitchen' ? (r[0] > 0) === (c.living === 'up') : false)) out.push(`dienos zona ${c.living === 'up' ? 'viršuje' : 'apačioje'}, plane ne ten`);
  if (c.roof) {
    const t = p.roof[0], pitch = p.roof[1] || 0, ok = c.roof.split('/').some((r) => r === t || (r === 'flat' && (t === 'green' || t === 'terrace')) || (r === 'barn' && t === 'gable') || (r === 'gable' && t === 'barn'));
    if (!ok) out.push(`stogas „${c.roof}“, plane ${t} ${pitch}°`);
  }
  if (c.pitch && Math.abs(c.pitch - p.roof[1]) > 2) out.push(`nuolydis ${c.pitch}°, plane ${p.roof[1]}°`);
  return out;
}

if (require.main === module) (async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } }), pg = A.pg;
  pg.setDefaultTimeout(0);
  const only = process.env.IDS ? process.env.IDS.split(',') : null;
  const plans = await pg.evaluate(async (only) => {
    const out = [], list = N.TplPlus.all(), extra = N.TEMPLATES.filter((t) => !list.some((q) => q.id === t.id));
    for (const t of list.concat(extra)) {
      if (only && !only.includes(t.id)) continue;
      N.App.newFromTemplate(t.id);
      await new Promise((r) => setTimeout(r, 30));
      const p = N.App.p;
      out.push({ id: t.id, name: t.name || '', desc: t.desc || '', rooms: p.rooms.map((r) => [r.level, r.type, r.name, Math.round(N.G.area(r.pts) / 1e3) / 10]), roof: [p.roof.type, p.roof.pitch], bay: (((p.exterior || {}).arch) || []).some((a) => a.type === 'bay') || p.rooms.some((r) => !N.isOutdoor(r) && r.pts.some((a, i) => { const b = r.pts[(i + 1) % r.pts.length]; return Math.abs(a[0] - b[0]) > 5 && Math.abs(a[1] - b[1]) > 5; })), balcony: p.rooms.some((r) => r.type === 'balcony' || /balkon/i.test(r.name || '')) || (((p.exterior || {}).arch) || []).some((a) => a.type === 'balcony') });
    }
    return out;
  }, only);
  const bad = plans.map((p) => ({ p, m: check(claims(p.name, p.desc), p) })).filter((x) => x.m.length);
  bad.forEach((x) => console.log(`  ✗ ${x.p.id}: ${x.m.join('; ')} – „${x.p.name}“ | ${x.p.desc.slice(0, 110)}`));
  console.log(`ISORE-SABLONU-TEKSTAI: šablonų ${plans.length}, tekstas neatitinka plano ${bad.length}`);
  console.log(`ISORE-SABLONU-TEKSTAI: ${plans.length && !bad.length ? 'OK' : 'KRENTA'}`);
  await A.close();
  process.exit(plans.length && !bad.length ? 0 : 1);
})();
module.exports = { claims, check };
