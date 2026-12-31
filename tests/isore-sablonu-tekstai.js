/* IŠORĖ (KOKYBĖ 12-28): šablono pavadinimo ir aprašo teiginiai sutampa su tuo, kas iš tikrųjų pastatoma – miegamųjų skaičius
   (iš viso ir pagal aukštus), garažas, balkonas, erkeris, dienos zonos aukštas, stogo tipas ir nuolydis; plotai, matmenys, forma, aukštų skaičius, rūsys, terasa,
   patalpos (kabinetas, pirtis, skalbykla ir kt.), atskiras butas, vidinis kiemas. Draudžiami nepatikrinami superlatyvai („mažiausias kataloge“) ir kūrėjų pastabos;
   pavadinimai ir aprašai nesikartoja. Tikrinami visi galerijos šablonai.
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

/** Papildomos taisyklės: skaičiai, forma, aukštai, rūsys, terasa, patalpos, butai, kiemas, superlatyvai. p – plano faktai (žr. žemiau). */
const BANNED = /vienintel|mažiaus|didžiaus|ilgiaus|tankiaus|kompaktiškiaus|žemiaus|kataloge|iš aprašymo|menuet|tymoteusz|šimtametr|\bkalvis|jamtin|TODO/i;
function check2(name, desc, p) {
  const out = [], raw = name + '. ' + desc, s = raw.toLowerCase().replace(/[„“"]/g, '');
  const has = (t) => p.rooms.some((r) => r[1] === t), named = (re) => p.rooms.some((r) => re.test(r[2])), near = (v, x, tol) => Math.abs(v - x) <= Math.max(1.2, x * tol);
  const bedA = p.rooms.filter((r) => r[1] === 'bedroom' || r[1] === 'kids').map((r) => r[3]);
  const b = BANNED.exec(raw) || /\bDVIEM\b/.exec(raw);
  const k = /dvivietč|dvivečiu|dvivet|su atriumu planas|su (mansarda|atriumu) su /i.exec(raw);
  if (k) out.push(`kalbos klaida „${k[0]}“`);
  if (b) out.push(`nepatikrinamas / kūrėjų tekstas „${b[0]}“`);
  // plotai
  for (const m of s.matchAll(/(\d+(?:,\d+|\.\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*m(?:²|2)/g)) {
    const a = +m[1].replace(',', '.'), z = m[2] ? +m[2].replace(',', '.') : a, pre = s.slice(Math.max(0, m.index - 38), m.index), post = s.slice(m.index + m[0].length, m.index + m[0].length + 14);
    let ok;
    if (/holas|holu/.test(pre)) ok = p.rooms.some((r) => r[1] === 'hall' && near(r[3], a, 0.08));
    else if (/koridori/.test(pre)) ok = p.rooms.some((r) => r[1] === 'corridor' && near(r[3], a, 0.08));
    else if (/erdv(ė|ės|ę)|kambarys/.test(pre) && !/miegam/.test(pre)) ok = p.rooms.some((r) => near(r[3], a, 0.08));
    else if (z < 40 && /(miegam|kambari)/.test(pre)) ok = bedA.length > 0 && bedA.every((v) => v >= a - 1.5 && v <= z + 1.5);
    else if (/teras/.test(pre + post)) ok = p.outdoor.some((r) => near(r[3], a, 0.1));
    else if (/užstatym|pėdsak|pagrindo|kvadrat/.test(pre + post)) ok = near(p.gross0, a, 0.08);
    else if (/gyv/.test(post)) ok = near(p.gyv, a, 0.08);
    else ok = [p.naud, p.bendr, p.gross0].some((v) => near(v, a, 0.08));
    if (!ok) out.push(`„${m[0]}“ – plane nėra tokio ploto (naud. ${p.naud}, gyv. ${p.gyv}, pėd. ${p.gross0})`);
  }
  // matmenys A×B ir „N m pločio“
  const ratio = Math.max(p.mw, p.mh) / Math.min(p.mw, p.mh), narrow = Math.min(p.mw, p.mh) / 100;
  for (const m of s.matchAll(/(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/g)) {
    const a = +m[1].replace(',', '.'), c = +m[2].replace(',', '.'), W = p.mw / 100, H = p.mh / 100, ok = (x, y) => Math.abs(a - x) <= 0.8 && Math.abs(c - y) <= 0.8;
    if (!ok(W, H) && !ok(H, W)) out.push(`matmenys ${m[0]}, namas ${W.toFixed(1)}×${H.toFixed(1)}`);
  }
  for (const m of s.matchAll(/(\d+(?:[.,]\d+)?) ?m(?= (?:pločio|kvadrate)\b)|\((\d+(?:[.,]\d+)?) m\) namas/g)) {
    const a = +(m[1] || m[2]).replace(',', '.');
    if (!/sklyp/.test(s.slice(m.index, m.index + 30)) && Math.abs(a - narrow) > 0.8) out.push(`plotis ${a} m, namas ${narrow.toFixed(1)} m`);
  }
  // forma
  if (/kvadratin/.test(s) && !/kvadratin\S* (kiem|met)/.test(s) && ratio > 1.2) out.push(`„kvadratinis“, namas ${(p.mw / 100).toFixed(1)}×${(p.mh / 100).toFixed(1)}`);
  const C = p.corners; // pirmo aukšto kontūro kampai [su garažu, be garažo]: 4 – stačiakampis, 6–8 – L, 8+ – T / U
  if (/(^|[^a-ząčęėįšųūž])l (formos|forma|planas|aplink)/.test(s) && !C.some((c) => c === 6 || c === 8) && !p.courtyard) out.push(`„L forma“, kontūras ${C.join('/')} kampų`);
  if (/(^|[^a-ząčęėįšųūž])u (formos|forma|planas)/.test(s) && !C.some((c) => c >= 8) && !p.courtyard) out.push(`„U forma“, kontūras ${C.join('/')} kampų`);
  if (/(^|[^a-ząčęėįšųūž])t (formos|forma)/.test(s) && !C.some((c) => c >= 8)) out.push(`„T forma“, kontūras ${C.join('/')} kampų`);
  if (/kryžiaus/.test(s)) out.push('„kryžiaus forma“ – plane jos nėra');
  if (/stačiakamp/.test(s) && !C.includes(4)) out.push(`„stačiakampis“, kontūras ${C.join('/')} kampų`);
  if (/pailg|ilgas (plokšč|namas|namelis|tūris|dviaukšt)|ilgesnis tūris/.test(s) && Math.max(p.W, p.H) / Math.min(p.W, p.H) < 1.35) out.push('„pailgas“, planas beveik kvadratinis');
  if (/siaur(as|a|am|o) (namas|namel|miesto|plokšč|dviaukšt|mansard|trijų|pailg|sklyp)|labai siaur/.test(s) && narrow > 9) out.push(`„siauras“, namas ${narrow.toFixed(1)} m pločio`);
  // aukštai, rūsys
  const lv = new Set(p.rooms.filter((r) => !p.outdoorTypes.includes(r[1])).map((r) => r[0]));
  if (/vienaaukšt|viename aukšte|vieno aukšto|1 aukšto|tik 1 aukšte/.test(s) && lv.has(1) && !/miegamieji viename aukšte/.test(s)) out.push('„vienaaukštis“, plane yra 2 aukštas');
  if (/dviaukšt|du aukštai|dviejų aukštų|2 aukšt/.test(s) && !lv.has(1)) out.push('„dviaukštis“, plane vienas aukštas');
  if (/trijų aukštų|triaukšt|trys aukštai/.test(s) && !lv.has(2)) out.push('„trys aukštai“, plane ne trys');
  if (/rūs/.test(s) && !/be rūsio/.test(s) && !lv.has(-1) && !/vyno rūs/.test(s)) out.push('„rūsys“, plane jo nėra');
  // lauko dalys
  const terr = p.outdoor.filter((r) => r[1] === 'terrace');
  if (/teras|verand/.test(s) && !terr.length && !p.roofTerr) out.push('„terasa“, plane jos nėra');
  if (/stogo teras|teras\S* ant (pirmo aukšto )?stog|terasos ant stog|2 a\. teras|antro aukšto teras|teras[a-ząčęėįšųūž]* mansard/.test(s) && !terr.some((r) => r[0] > 0) && !p.roofTerr) out.push('terasa viršuje / ant stogo, plane tik apačioje');
  if (/verand|pergol|stogel|dengta teras|stogine/.test(s) && !p.arch.length) out.push('stogelis / veranda / pergolė, plane jų nėra');
  if (/kopėč/.test(s) && p.stairs) out.push('„kopėčios“, plane laiptai');
  if (/kampiniais langais|kampiniai langai/.test(s)) out.push('„kampiniai langai“ – plane jų nėra');
  if (/stoglang/.test(s) && !p.rw) out.push('„stoglangiai“, plane jų nėra');
  // patalpos
  const ROOM = [[/kabinet|darbo kambar/, () => has('office') || named(/kabinet|darbo/i), 'kabinetas'], [/pirt/, () => has('sauna'), 'pirtis'], [/kino/, () => has('cinema'), 'kino kambarys'], [/sporto/, () => has('gym'), 'sporto salė'], [/skalbyk/, () => has('laundry'), 'skalbykla'], [/drabužin/, () => has('wardrobe'), 'drabužinė'], [/sandėl/, () => has('storage'), 'sandėlis'], [/katilin/, () => named(/katilin/i), 'katilinė'], [/poilsio kambar/, () => named(/poilsio/i), 'poilsio kambarys'], [/svečių (kambar|siuit|apartament)/, () => named(/svečių/i), 'svečių kambarys'], [/galerij/, () => named(/galerij/i), 'galerija'], [/atskira virtuv/, () => has('kitchen'), 'atskira virtuvė'], [/kaban/, () => false, 'kabana / tiltelis']];
  ROOM.forEach(([re, ok, n]) => { if (re.test(s) && !ok()) out.push(`„${n}“, plane nėra`); });
  if (/virtuvėl|atskiras (mini |mažas )?butas|mini butas|dvibut|dviejų šeimų|du pilni butai|du butai|du įėjimai/.test(s) && p.rooms.filter((r) => r[1] === 'kitchen' || /virtuv/i.test(r[2])).length < 2) out.push('atskiras butas, plane viena virtuvė');
  if (/atrium|vidin\S* kiem|aplink kiem|aplink kvadratinį kiem|su kiemu/.test(s) && !p.courtyard) out.push('vidinis kiemas / atriumas, plane jo nėra');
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
      // faktai papildomoms taisyklėms: plotai, pagrindinio aukšto matmenys (be garažo), forma, kiemas, priestatai, stoglangiai
      const a = N.Core.derive(p).areas, outT = p.rooms.filter((r) => N.isOutdoor(r)), g = p.rooms.filter((r) => !N.isOutdoor(r) && r.level === 0);
      const bb = (l) => { const xs = l.flatMap((r) => r.pts.map((q) => q[0])), ys = l.flatMap((r) => r.pts.map((q) => q[1])); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
      const [mw, mh] = bb(g.filter((r) => r.type !== 'garage')), [W, H] = bb(g);
      const hit = (x, y, dx, dy) => { for (let k = 50; k < 2000; k += 50) if (g.some((r) => N.G.inPoly([x + dx * k, y + dy * k], r.pts))) return true; return false; };
      const courtyard = outT.some((r) => r.type === 'terrace' && r.level === 0 && (() => { const c = bb([r]), x = Math.min(...r.pts.map((q) => q[0])) + c[0] / 2, y = Math.min(...r.pts.map((q) => q[1])) + c[1] / 2; return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => hit(x, y, dx, dy)).length >= 3; })());
      const num1 = (v) => Math.round(v * 10) / 10;
      const corners = [g, g.filter((r) => r.type !== 'garage')].map((l) => { const U = N.RoofGeo.unionOutline(l.map((r) => r.pts)), loops = U && U.length ? (Array.isArray(U[0][0]) ? U : [U]) : [];
        const big = loops.slice().sort((a2, b2) => Math.abs(N.G.area(b2)) - Math.abs(N.G.area(a2)))[0] || [];
        return big.filter((q, i) => { const o = big[(i + big.length - 1) % big.length], r = big[(i + 1) % big.length]; return Math.abs((q[0] - o[0]) * (r[1] - q[1]) - (q[1] - o[1]) * (r[0] - q[0])) > 500; }).length; });
      out.push({ roofTerr: p.roof.type === 'terrace' || !!(N.hasRoofTerrace && N.hasRoofTerrace(p)), corners, naud: num1(a.naud), bendr: num1(a.bendr), gyv: num1(a.gyv), gross0: num1(((a.levels.find((l) => l.li === 0) || {}).gross || 0)), mw, mh, W, H, courtyard,
        outdoor: outT.map((r) => [r.level, r.type, r.name, Math.round(N.G.area(r.pts) / 1e3) / 10]), outdoorTypes: [...new Set(outT.map((r) => r.type))], arch: (((p.exterior || {}).arch) || []).map((x) => x.type),
        stairs: (p.items || []).filter((i) => /stair/i.test(i.cat || i.kind || i.type || '')).length, rw: ((p.roof || {}).windows || []).length,
        id: t.id, name: t.name || '', desc: t.desc || '', rooms: p.rooms.map((r) => [r.level, r.type, r.name, Math.round(N.G.area(r.pts) / 1e3) / 10]), roof: [p.roof.type, p.roof.pitch], bay: (((p.exterior || {}).arch) || []).some((a) => a.type === 'bay') || p.rooms.some((r) => !N.isOutdoor(r) && r.pts.some((a, i) => { const b = r.pts[(i + 1) % r.pts.length]; return Math.abs(a[0] - b[0]) > 5 && Math.abs(a[1] - b[1]) > 5; })), balcony: p.rooms.some((r) => r.type === 'balcony' || /balkon/i.test(r.name || '')) || (((p.exterior || {}).arch) || []).some((a) => a.type === 'balcony') });
    }
    return out;
  }, only);
  const bad = plans.map((p) => ({ p, m: check(claims(p.name, p.desc), p).concat(check2(p.name, p.desc, p)) })).filter((x) => x.m.length);
  const dup = (k) => { const c = {}; plans.forEach((p) => { (c[p[k].trim().toLowerCase()] = c[p[k].trim().toLowerCase()] || []).push(p.id); }); return Object.values(c).filter((v) => v.length > 1); };
  dup('name').forEach((v) => bad.push({ p: plans.find((p) => p.id === v[0]), m: ['vienodas pavadinimas: ' + v.join(', ')] }));
  dup('desc').forEach((v) => bad.push({ p: plans.find((p) => p.id === v[0]), m: ['vienodas aprašas: ' + v.join(', ')] }));
  bad.forEach((x) => console.log(`  ✗ ${x.p.id}: ${x.m.join('; ')} – „${x.p.name}“ | ${x.p.desc.slice(0, 110)}`));
  console.log(`ISORE-SABLONU-TEKSTAI: šablonų ${plans.length}, tekstas neatitinka plano ${bad.length}`);
  if (A.log.err.length) { console.log('konsolės klaidos:', A.log.err.slice(0, 5)); bad.push(1); }
  console.log(`ISORE-SABLONU-TEKSTAI: ${plans.length && !bad.length ? 'OK' : 'KRENTA'}`);
  await A.close();
  process.exit(plans.length && !bad.length ? 0 : 1);
})();
module.exports = { claims, check, check2 };
