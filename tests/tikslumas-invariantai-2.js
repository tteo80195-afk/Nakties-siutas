/* TIKSLUMAS: invariantai, 2 dalis (ARCHITEKTURA-v2 testų strategija) – generatoriaus sėklos, lokalumas ir geometrija.
   Papildo tests/tikslumas-invariantai.js (7 invariantai su DOM ir eksportais); čia – tik modelio lygmuo (be DOM eksporto), todėl
   galima paleisti daug projektų: 29 šablonai (N.TEMPLATES), tests/golden/projects/*.json (be „_“) ir 50 generatoriaus sėklų.
   Generatorius „Namas pagal norus“ (app/js/generator.js, N.Gen.variants(programa) → 3 variantai) pats atsitiktinumo neturi, todėl sėkla s = 1…50
   (fiksuotas LCG) sukuria programą (plotas, miegamieji, vonios, aukštai, garažas, kabinetas, virtuvė, skalbykla, stilius, sklypas), o variantas –
   (s − 1) mod 3 (kompaktiškas / subalansuotas / erdvus).
   Invariantai:
     I-KAINA     Σ eilučių t = Σ etapų = E.total; Σ m + Σ d = total; kiekvienos eilutės m + d = t; bazė (E.base.total) = Σ ne-„extras“;
                 total = bazė + Σ „extras“; priedų eilutės – pavadinimas, kiekis × vieneto kaina, pagrindimas; N.Price.summary – tie patys du skaičiai.
     I-PLOTAS    N.Core.areas: naudingasis = Σ patalpų roomArea (gyv + pag), bendrasis = Σ visų patalpų roomArea, aukštų sumos;
                 roomArea = netArea − dalis žemiau 1,6 m (0 ≤ roomArea ≤ netArea); sąmatos E.net = naudingasis, E.gross = statybinis.
     I-KIEKIS    rozetės / jungikliai / šviestuvai / dūmų detektoriai inžineriniame plane = ELE eilutės; poliai (PAM-03) sąmatoje = pamatų plane;
                 langai ir durys angų žiniaraštyje = sąmatoje; laiptai.
     I-BEKAINOS  kodas be kainos lieka eilute (src 'missing'); projekto kodai turi kainyno įrašą; priedai – vieneto kaina ir pagrindimas.
     I-NORMOS    kiekvienos taisyklės būsena ∈ {atitinka, neatitinka, nepatikrinta, netaikoma}; etiketė „Atitinka“ – tik kai būsena atitinka.
     I-DETERM    du N.estimate – tas pats; sumaišius p.rooms / p.items – tos pačios sumos (TK-303 žinomas); generatorius du kartus – tas pats projektas.
     I8-LOKAL    pakeitus vieno elemento konfigūraciją (vieno kambario grindų ar sienų medžiaga, vieno lango profilis, vienų vidaus durų tipas,
                 vieno daikto spalva ir dydis) keičiasi tik eilutės su b.el nuoroda į tą elementą ir LEIDŽIAMI PRIKLAUSOMI AGREGATAI:
                   1) etapo „extras“ eilutės (GRF-*, N.Core.extrasLines): GRF-NIE (darbai, kurių nėra sąmatoje – % nuo bazės), GRF-MIT (priemonės),
                      GRF-BRA (medžiagų brangimas pagal grafiką – kiekvienam grafiko etapui), GRF-SIL/ZIE/GEO/KIT (grafiko priedai) – visi skaičiuojami
                      iš sąmatos bazės ir grafiko trukmės, todėl keičiasi pasikeitus bet kuriai kainai;
                   2) sumos: E.total, E.base.total, etapų sumos (stages[].cost), E.totalM / totalD / hours.
                 Visos kitos eilutės (be nuorodos į elementą) turi likti identiškos (kiekis ±1e-9, suma ±1e-6 €); daikto spalva (be KAT varianto
                 kainos) – nekeičia nė vienos eilutės. Pakeitimas turi pakeisti bent vieną elemento eilutę (kitaip – kaina neįskaičiuota).
     I9-GEOM     geometrija nepriklausomai nuo kiekių modulių (tolerancija ±0,05 m² vienai eilutei – sąmatos kiekiai apvalinami iki 0,1):
                   grindys  – GRI-01 ir grindų dangos eilutė kiekvienai patalpai = grynasis plotas (N.Core.areas.netPolygon plotas − laiptų anga);
                   sienos   – vidaus sienų apdaila (dažai / tapetai + plytelės + atskirai dažytos sienos) patalpai = grynasis perimetras × aukštis
                              − angos (pastogėje – Σ sienų profilių iki nuožulnių lubų per grynąjį kontūrą) [žinomas TK-103: dabar ašių perimetras];
                              ribos: grynasis ≤ apdaila ≤ ašių perimetras × aukštis − angos (galioja ir prieš, ir po TK-103);
                   isorines – išorinių sienų eilutė aukštui = Σ išorinių sienų ilgis × (aukštas + perdanga) − išorinės angos (pastogėje – iki stogo);
                   fasadas  – Σ „Fasadas:“ eilučių = Σ išorinių sienų bendrasis plotas − angos + frontonai (N.RoofGeo.quantities) − cokolio dalis
                              virš grindų; pastogėje – N.Attic.extAreas(…).facade − angos;
                   perdanga – tarpaukštinė = aukštesnio aukšto plotas iki ašių − laiptų anga; viršutinio aukšto lubos / plokščio stogo plokštė = aukšto
                              plotas iki ašių; žemesnio aukšto dalis be aukštesnio = jo plotas, neuždengtas aukštesniu (gardelė 5 cm).
   Kiekvienam invariantui – bent viena TYČINĖ mutacija (programos funkcija laikinai sugadinama naršyklėje), kurią testas turi pagauti.
   Būsenos: ok; known (žinomas radinys – KNOWN: TK-303, TK-103); tk (šio testo radinys TK-31x); bad (KLAIDA – naujas neužregistruotas); na.
   Paleidimas: node tests/tikslumas-invariantai-2.js [--only=šablonas1,gen-07,…] [--seeds=50] [--tk-known]
   Ataskaita: docs/reports/tikslumas-invariantai-2.md (+ .json). HTTP serveris – listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || path.join(__dirname, '..', 'app');
const PDIR = path.join(__dirname, 'golden', 'projects');
const REP = process.env.REP || path.join(__dirname, '..', 'docs', 'reports');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const SEEDS = +((process.argv.find((a) => a.startsWith('--seeds=')) || '').slice(8) || 50);
const TK_KNOWN = process.argv.includes('--tk-known');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => {
  let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);

const INVS = ['I-KAINA', 'I-PLOTAS', 'I-KIEKIS', 'I-BEKAINOS', 'I-NORMOS', 'I-DETERM', 'I8-LOKAL', 'I9-GEOM'];

/* Žinomi radiniai (taiso kiti agentai). */
const KNOWN = [
  { re: /^determ\.tvarka$/, t: 'TK-303', why: 'sąmata priklauso nuo p.rooms / p.items tvarkos (inžinerinių trasų pradžia – pirmoji tinkamo tipo patalpa; tests/tikslumas-invariantai.js)' },
];
/* Šio testo radiniai (TK-31x). Užpildoma po paleidimo; hipotezės – failas:eilutė. */
const TK = [
  { id: 'TK-310', re: /^geom\.perdanga$/, proj: /du-aukstai-poslinkis/, title: 'Žemesnio aukšto dalies be aukštesnio aukšto perdanga = aukštų plotų skirtumas, ne neuždengtas plotas: kai viršutinis aukštas iškyšuliu išsikiša už apatinio, perdanga po plokščiu stogu per maža (du-aukstai-poslinkis: 14 m² vietoj 28 m²; plokščias stogas STO-04 virš tos pačios dalies – 28 m²)',
    hyp: 'app/js/core/structure.js:593 (slabsD): `const tot = A(li) - A(li + 1) > 1 ? A(li) - A(li + 1) : 0` – ploto skirtumas lygus neuždengtam plotui tik kai aukštesnis aukštas visas telpa ant žemesnio. du-aukstai-poslinkis: 1 a. 70 m² (x 0…10 m), 2 a. 56 m² (x 4…12 m), 2 m × 7 m = 14 m² 2 a. iškyšulys virš lauko; neuždengta 1 a. dalis (x 0…4 m) = 28 m², o perdanga – 70 − 56 = 14 m². Tas pats stogų modelis (N.RoofGeo.exposed(p, 0) = 28 m², takeoff.js:249 STO-04 28 m²) ir N.coverRects(levelPolys(0), levelPolys(1)) duoda 28 m². Taisymas: tot = N.RoofGeo.exposed(p, li)[0].area (arba Σ N.coverRects(N.levelPolys(p, li), N.levelPolys(p, li + 1))), kaip partArea jau daro šlaitiniams stogams. Sąmatos poveikis: +14 m² PER-01 (~+1,1 t €). Nepataisyta – core/structure.js keičia S1.' },
  { id: 'TK-311', re: /^lokal\.langas$/, title: 'HST (pakeliamas-stumdomas) lango profilis nekeičia kainos: stiliaus kodas LAN-05 (670 €/m²) užgožia rėmo kodą – PVC A++ ir aliuminis kainuoja tiek pat',
    hyp: 'app/js/core/openings.js:31 (openingLines): `id: st.price || fr.price` – stiliui su savo kodu (N.WIN_STYLES.hst.price = LAN-05) rėmo (N.WIN_FRAMES) kaina ignoruojama, nors pavadinimas („Aliuminis langas, stumdomas terasos (HST)“) ir Uw (C.winU) imami iš rėmo. sklypas s0w1 240×230: pvcA → alu – sąmata 144 386,65 € nepakito. Šablonuose HST stiliaus langų 28 iš 344. Taisymas: HST kainą skaičiuoti kaip rėmo kainą × HST daugiklį (LAN-05 / LAN-01 ≈ 3,6 – prielaida) arba LAN-05 laikyti PVC baze ir taikyti rėmų santykį (fr.price kaina / LAN-01). Kainodaros sprendimas – kainų agentui. IŠTAISYTA 2026-12-14: LAN-05 – PVC bazė, kitam rėmui medžiagų dalis × rėmų kainų santykis (prielaida – tikslinama; tests/tikslumas-likutis.js), sklypas s0w1 pvcA → alu: HST eilutė +4 095 € (5,52 × 610 × (455 − 230) ÷ 185), suma +4 233 €.' },
];
/* Patikrinta, ne defektas. */
const NOTES = [
  { id: 'Pastaba I8', title: 'Daikto matmenys keičia inžinerinio plano trasas (kabeliai, įvadas, tranšėjos) – leidžiamas priklausomas agregatas, bet be pagrindimo nuorodos',
    text: 'Pakeitus vieno baldo dydį (spintos, lovos) keičiasi etapo „mep“ eilutės be b.el: ELE-40/41 kabeliai (±1–2 m), ELE-66, o gen-11 (spinta prieškambaryje 200×55 → 100×60) – ir įvado kabelis ELE-70 20,1 → 14,2 m bei lauko tranšėjos PAM-04 32,6 → 30,7 m³, INZ-84, PAR-06: N.Eng planas elektros skydą ir taškus išdėsto ant laisvų sienų, apeidamas baldus, todėl skydo vieta (ir įvado trasa) priklauso nuo baldų. Tai suprojektuota priklausomybė, todėl I8 ją leidžia tik daikto matmenų pakeitimui (grindų, sienų, langų, durų ir spalvos pakeitimams „mep“ turi likti identiškas – taip ir yra 88/88). Trūkumas – atsekamumas: šių eilučių pagrindime (b.el) nėra nuorodos į baldą ar skydo vietą, todėl vartotojas nemato, kodėl pasikeitė įvado kaina. Siūlymas – engineering.js trasų eilutėms pridėti b.el su skydo / taško padėtimi.' },
  { id: 'TK-312', title: 'Generatorius „Namas pagal norus“ lūždavo (TypeError) programai su 1 miegamuoju sparne, atvira virtuve ir be kabineto – IŠTAISYTA',
    text: 'Sėkla 42: {plotas 85–115 m², 1 miegamasis, 1 vonia, 1 aukštas, 2 vietų garažas, atvira virtuvė, skalbykla, skandinaviškas, sklypas 26 × 42 m}. N.Gen.variants mesdavo „Reduce of empty array with no initial value“ (app/js/generator.js fill, buvusi 201 eil.): bandant formą su miegamuoju sparne (wingRoom) viršutinė juosta lieka tuščia, fill() iš tuščio sąrašo ieško didžiausio kambario (pool.reduce be pradinės reikšmės) – vartotojui visas „Namas pagal norus“ dialogas nepateikdavo nė vieno varianto. Taisymas (vieno failo, trivialus): fill() tuščiai juostai grąžina sąrašą nekeistą (xs / star tuščią juostą jau toleravo). Buvo → tapo: išimtis → 3 variantai (kompaktiškas 100,4 m², L formos 101,8 m², „visi kambariai į pietus“ 79,8 m²; 1 miegamasis, 1 vonia). Regresijos testas – sėkla gen-42 šiame teste (visi invariantai ok); kitų programų elgesys nepasikeitė (pakeitimas veikia tik tuščią juostą).' },
];

/* ======================= Generatoriaus programos iš sėklos ======================= */
function program(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const bed = 1 + Math.floor(r() * 5);
  const lo = 55 + bed * 22 + Math.floor(r() * 25);
  const q = {
    area: [lo, lo + 15 + Math.floor(r() * 20)], bed, bath: Math.max(1, Math.min(3, Math.round(bed / 2 + r()))),
    storeys: pick(['1', '1', '1.5', '2', 'any']), garage: pick([0, 0, 0, 1, 2]), office: r() < 0.3, open: r() < 0.75, utility: r() < 0.8,
    style: pick(['modern', 'classic', 'scandi', 'barn']),
  };
  if (r() < 0.3) q.plot = { w: 22 + Math.floor(r() * 16), d: 30 + Math.floor(r() * 15) };
  return { prog: q, idx: (seed - 1) % 3 };
}

/* ======================= Naršyklės pusė ======================= */
function pageLib() {
  const INV = (window.INV2 = {});
  const A = N.App;
  const norm = (s) => String(s == null ? '' : s).replace(/[   ]/g, ' ').replace(/\s+/g, ' ').trim();
  const r2 = (v) => Math.round(v * 100) / 100;
  const f2 = (v) => (v == null || !isFinite(v) ? String(v) : (Math.round(v * 100) / 100).toFixed(2));
  const clone = (p) => N.normalize(JSON.parse(JSON.stringify(p)));
  INV.clone = clone;
  const gen = (g) => { const vs = N.Gen.variants(g.prog); const v = vs[g.idx] || vs[0]; return { v, p: N.normalize(N.clone(v.p)) }; };

  INV.load = (src) => {
    if (src.tpl) A.newFromTemplate(src.tpl);
    else if (src.gen) { const { v, p } = gen(src.gen); A.setProject(p, true); INV._genInfo = { name: v.name, form: v.form, fl: v.fl, area: v.area, errors: v.errors.map((e) => e.code) }; }
    else A.setProject(N.normalize(JSON.parse(JSON.stringify(src.json))), true);
    A._est = null;
    return A.p;
  };
  INV.refresh = () => { A._est = null; A._simModel = null; if (A.p) A.p._rev = (A.p._rev || 0) + 1; };

  const elRef = (l, k, id) => !!(l.b && l.b.el && l.b.el.some((e) => e.k === k && e.id === id));
  const lkey = (l) => [l.stage, l.id, l.name, l.sub || '', l.level == null ? '' : l.level].join('|');
  const G = () => N.G;

  /* ---------- I8: lokalumas ---------- */
  // Leidžiami priklausomi agregatai: etapo „extras“ eilutės (GRF-*) – skaičiuojamos iš bazės ir grafiko (N.Core.extrasLines)
  // (tik keičiant daikto matmenis) – ir inžinerinio plano eilutės be b.el (etapas „mep“: kabeliai, vamzdžiai, ortakiai), nes N.Eng planas taškus ir trasas
  // išdėsto pagal baldų padėtį ir matmenis
  const AGG0 = (l) => l.stage === 'extras';
  const AGGM = (l) => l.stage === 'mep' && !(l.b && l.b.el && l.b.el.length);
  INV.locality = (p0, E0, kind, mutate, opts = {}) => {
    const agg = new Set();
    const AGG = (l) => { const ok = AGG0(l) || (opts.mep && AGGM(l)); if (ok) agg.add(l.id); return ok; };
    const q = clone(p0);
    const ref = mutate(q);
    if (!ref) return { st: 'na', msg: 'projekte nėra tinkamo elemento' };
    q._rev = (q._rev || 0) + 1;
    const E1 = N.estimate(q);
    const own = (l) => elRef(l, ref.k, ref.id);
    const leak = [], ownCh = [];
    const m = new Map();
    E0.lines.forEach((l) => { if (own(l)) return; const k = lkey(l); m.set(k, (m.get(k) || []).concat([l])); });
    E1.lines.forEach((l) => {
      if (own(l)) return;
      const k = lkey(l), a = m.get(k);
      if (!a || !a.length) { if (!AGG(l)) leak.push(`+ ${l.stage}:${l.id} „${l.name}“ ${r2(l.qty)}`); return; }
      const x = a.shift();
      if ((Math.abs(x.qty - l.qty) > 1e-9 || Math.abs(x.t - l.t) > 1e-6) && !AGG(l)) leak.push(`${l.stage}:${l.id} „${l.name}“ ${r2(x.qty)} → ${r2(l.qty)}, ${f2(x.t)} → ${f2(l.t)} €`);
    });
    m.forEach((a) => a.forEach((x) => { if (!AGG(x)) leak.push(`− ${x.stage}:${x.id} „${x.name}“ ${r2(x.qty)}`); }));
    const sig = (E) => E.lines.filter(own).map((l) => [l.stage, l.id, r2(l.qty), r2(l.t)].join(':')).sort().join(';');
    const changed = sig(E0) !== sig(E1);
    const anyChange = Math.abs(E0.total - E1.total) > 1e-6 || E0.lines.length !== E1.lines.length;
    let st, msg = '';
    if (opts.none) { // spalva: nė viena eilutė neturi keistis
      const allSame = JSON.stringify(E0.lines.map((l) => [lkey(l), l.qty, r2(l.t)])) === JSON.stringify(E1.lines.map((l) => [lkey(l), l.qty, r2(l.t)]));
      st = allSame ? 'ok' : 'bad'; if (!allSame) msg = `${ref.what}: pakeitus tik spalvą pasikeitė sąmata ${f2(E0.total)} → ${f2(E1.total)} €; ${leak.slice(0, 4).join('; ')}`;
    } else {
      st = !leak.length && changed ? 'ok' : 'bad';
      if (leak.length) msg = `${ref.what}: pasikeitė nesusietos eilutės (${leak.length}): ${leak.slice(0, 5).join('; ')}${leak.length > 5 ? ' …' : ''}`;
      else if (!changed) msg = `${ref.what}: pakeitimas nepakeitė nė vienos elemento eilutės (b.el ${ref.k} ${ref.id}); suma ${f2(E0.total)} → ${f2(E1.total)} €${anyChange ? ' (pasikeitė kitos)' : ''}`;
    }
    return { st, msg, what: ref.what, d: r2(E1.total - E0.total), agg: [...agg].sort() };
  };
  INV.changes = (p) => {
    const T = (r) => N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
    const indoor = (q) => q.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
    const pickRoom = (q, f) => indoor(q).filter(f).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0];
    const isTile = (id) => { const m = N.MAT[id]; return m && ['tile', 'marble', 'stone'].includes(m.tex); };
    return [
      ['grindys', (q) => { const r = pickRoom(q, (r) => { const m = N.MAT[r.floor || T(r).floor]; return m && m.price && !T(r).wet; }); if (!r) return null;
        const cur = r.floor || T(r).floor; r.floor = isTile(cur) ? 'fl-walnut' : 'tile-grey-big'; return { k: 'room', id: r.id, what: `patalpa „${r.name || T(r).name}“: grindys ${cur} → ${r.floor}` }; }],
      ['sienos', (q) => { const r = pickRoom(q, (r) => { const m = N.MAT[r.wall || T(r).wall]; return m && m.price && !T(r).wet; }); if (!r) return null;
        const cur = r.wall || T(r).wall, pc = N.MAT[cur].price; const alt = Object.values(N.MAT).find((m) => m.group === N.MAT[cur].group && m.price && m.price !== pc);
        if (!alt) return null; r.wall = alt.id; return { k: 'room', id: r.id, what: `patalpa „${r.name || T(r).name}“: sienos ${cur} → ${alt.id}` }; }],
      ['langas', (q) => { const o = q.openings.find((o) => o.kind === 'window' && !(N.katWindow && N.katWindow(o))); if (!o) return null;
        const cur = o.frame || 'pvc'; o.frame = cur === 'alu' ? 'wood' : 'alu'; return { k: 'opening', id: o.id, what: `langas ${o.id} ${o.w}×${o.h}: profilis ${cur} → ${o.frame}` }; }],
      ['durys', (q) => { const o = q.openings.find((o) => o.kind === 'door' && !(N.DOOR_TYPES[o.type] || {}).ext && (N.DOOR_TYPES[o.type] || { price: 1 }).price); if (!o) return null;
        const cur = o.type || 'int-flat'; o.type = cur === 'int-oak' ? 'int-enamel' : 'int-oak'; return { k: 'opening', id: o.id, what: `vidaus durys ${o.id}: ${cur} → ${o.type}` }; }],
      ['daiktas-spalva', (q) => { const it = q.items.find((it) => { const c = N.ITEMS[it.cat]; return c && c.price && !c.stairs && !c.outdoor && !c.kat && !/^ELE-0[234]$/.test(c.price); }); if (!it) return null;
        const cur = it.color; it.color = cur === '#123456' ? '#654321' : '#123456'; return { k: 'item', id: it.id, what: `daiktas ${it.cat}: spalva ${cur || '–'} → ${it.color}` }; }, { none: true }],
      ['daiktas-dydis', (q) => { // pirmenybė baldams be inžinerinių jungčių; dydis keičiamas kaip kataloge (catalog-ui.js: size, w, d, h)
        const ok = (it) => { const c = N.ITEMS[it.cat]; return c && c.price && c.sizes && c.sizes.length > 1 && !c.stairs && !c.outdoor; };
        const PREF = ['sofaL', 'sofa3', 'bed160', 'wardrobe', 'dining6', 'desk', 'coffee', 'armchair', 'bed90', 'hall-wardrobe'];
        const it = PREF.map((k) => q.items.find((x) => x.cat === k && ok(x))).find(Boolean) || q.items.find(ok); if (!it) return null;
        const c = N.ITEMS[it.cat], cur = it.size, cm = (N.itemSize(it) || {}).mult || 1;
        const alt = c.sizes.find((s) => s.k !== cur && ((s.w && s.w !== it.w) || (s.d && s.d !== it.d)) && (s.mult || 1) !== cm) || c.sizes.find((s) => s.k !== cur && ((s.w && s.w !== it.w) || (s.d && s.d !== it.d))) || c.sizes.find((s) => s.k !== cur);
        it.size = alt.k; if (alt.w) it.w = alt.w; if (alt.d) it.d = alt.d; if (alt.h) it.h = alt.h; return { k: 'item', id: it.id, what: `daiktas ${it.cat}: dydis ${cur || 'numatytas'} → ${alt.k}` }; }, { mep: true }],
    ];
  };

  /* ---------- I9: geometrija ---------- */
  INV.geom = (p, E, put) => {
    const Gm = N.G, near = (a, b, tol) => isFinite(a) && isFinite(b) && Math.abs(a - b) <= tol + 1e-9;
    const bldg = (w) => !!w && w.kind !== 'fence' && w.kind !== 'rail';
    const indoor = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
    const RT = (r) => N.ROOM_TYPES[r.type] || N.ROOM_TYPES.room;
    const stairHole = (li, inside) => p.items.filter((it) => (it.level || 0) === li - 1 && (N.ITEMS[it.cat] || {}).stairs && inside([it.x, it.y]))
      .reduce((s, it) => { const d = N.itemDims(it); return s + (d.w * d.d) / 1e4; }, 0);
    const AK = N.Attic && N.Attic.info(p);
    const integ = (pr) => { let s = 0; for (let i = 1; i < pr.length; i++) s += ((pr[i].top + pr[i - 1].top) / 2) * (pr[i].s - pr[i - 1].s); return s; };
    const perim = (pts) => pts.reduce((s, a, i) => s + Gm.dist(a, pts[(i + 1) % pts.length]), 0) / 100;
    const out = { rooms: [], fac: [], slab: [] };

    // grindys ir sienos kiekvienai patalpai
    { const badF = [], badM = [], badW = [], badR = []; let nW = 0;
      indoor.forEach((r) => {
        const nm = r.name || RT(r).name, own = E.lines.filter((l) => elRef(l, 'room', r.id));
        const np = N.Core.areas.netPolygon(p, r);
        const hole = stairHole(r.level, (pt) => Gm.inPoly(pt, r.pts));
        const ref = np ? Math.max(0, Gm.absArea(np) / 1e4 - hole) : N.Core.areas.netArea(p, r);
        const g1 = own.filter((l) => l.id === 'GRI-01'), q1 = g1.reduce((s, l) => s + l.qty, 0);
        if (!(g1.length === 1 && near(q1, ref, 0.05)) && !(ref < 0.05 && !g1.length)) badF.push(`${nm} GRI-01 ${g1.length ? r2(q1) : 'nėra'} ≠ ${f2(ref)} m²`);
        const fm = N.MAT[r.floor || RT(r).floor];
        if (fm && fm.price) { const fl = own.filter((l) => l.id === fm.price && norm(l.name) === norm(fm.name + ' – ' + nm)); const q = fl.reduce((s, l) => s + l.qty, 0);
          if (!(fl.length === 1 && near(q, ref, 0.05)) && !(ref < 0.05 && !fl.length)) badM.push(`${nm} danga ${fm.price} ${fl.length ? r2(q) : 'nėra'} ≠ ${f2(ref)} m²`); }
        // sienos
        const L = N.getLevel(p, r.level) || { height: 280 }, h = L.height / 100;
        const g = N.levelGeom(p, r.level);
        let op = 0;
        g.openings.forEach(({ o, wall, along }) => {
          if (!wall || !(wall.rooms || []).includes(r.id)) return;
          const Lw = Gm.dist(wall.a, wall.b) || 1, t = (along || 0) / Lw;
          const qq = [wall.a[0] + (wall.b[0] - wall.a[0]) * t, wall.a[1] + (wall.b[1] - wall.a[1]) * t];
          if (r.pts.some((a, k) => Gm.proj(a, r.pts[(k + 1) % r.pts.length], qq).d < 2)) op += (o.w * o.h) / 1e4;
        });
        const perA = perim(r.pts), perN = np ? perim(np) : null;
        const attic = !!(AK && r.level === AK.li);
        let axisW, netW;
        if (attic) {
          const AS = N.Attic.roomSurf(p, r); axisW = AS ? AS.wall : perA * h;
          netW = np ? np.reduce((s, a, i) => { const c = np[(i + 1) % np.length], Lw = Gm.dist(a, c); return Lw < 1 ? s : s + integ(N.Attic.wallProfile(p, a, c, 0, AK.H, 0, Lw, 'ceil')); }, 0) / 1e4 : null;
        } else { axisW = perA * h; netW = perN != null ? perN * h : null; }
        const wm = N.MAT[r.wall || RT(r).wall], cm = N.MAT[r.ceil || 'ceil-gk-white'];
        const wl = own.filter((l) => /^Sienų plytelės:/.test(l.name) || /\(viena siena\)$/.test(l.name) || (wm && wm.price && l.id === wm.price && norm(l.name) === norm(wm.name + ' – ' + nm)));
        if (wm && cm && wm.name === cm.name) return; // dažai ir lubos tuo pačiu pavadinimu – eilučių neatskirsime
        if (!wm || !wm.price) return;
        const got = wl.reduce((s, l) => s + l.qty, 0), tol = 0.05 * Math.max(1, wl.length);
        const expA = Math.max(0, axisW - op), expN = netW != null ? Math.max(0, netW - op) : null;
        nW++;
        out.rooms.push({ id: r.id, nm, attic, perA: r2(perA), perN: perN != null ? r2(perN) : null, op: r2(op), got: r2(got), expN: expN != null ? r2(expN) : null, expA: r2(expA) });
        if (expN != null && !near(got, expN, tol)) badW.push(`${nm}${attic ? ' (pastogė)' : ''}: apdaila ${r2(got)} ≠ grynasis ${f2(expN)} m² (perimetras ${f2(perN)} vs ašių ${f2(perA)} m, angos ${f2(op)} m²)`);
        // ribos: tarp grynojo ir ašių kontūro (pastogėje grynasis gali būti didesnis – vidinis paviršius arčiau kraigo, nuožulnios lubos aukščiau)
        const lo = Math.min(expA, expN != null ? expN : 0), hi = Math.max(expA, expN != null ? expN : expA);
        if (!(got >= lo - tol && got <= hi + tol)) badR.push(`${nm}${attic ? ' (pastogė)' : ''}: apdaila ${r2(got)} m² ∉ [${f2(lo)}; ${f2(hi)}] (grynasis ${f2(expN)}, ašių ${f2(expA)})`);
      });
      put('I9-GEOM', 'geom.grindys', !badF.length, `GRI-01 ≠ grynasis plotas (${badF.length}/${indoor.length}): ` + badF.slice(0, 5).join('; '));
      put('I9-GEOM', 'geom.grindys.danga', !badM.length, `grindų dangos eilutė ≠ grynasis plotas (${badM.length}): ` + badM.slice(0, 5).join('; '));
      put('I9-GEOM', 'geom.sienos.grynasis', nW ? !badW.length : null, `sienų apdaila ≠ grynasis perimetras × aukštis − angos (${badW.length}/${nW}): ` + badW.slice(0, 4).join('; ') + (badW.length > 4 ? ' …' : ''));
      put('I9-GEOM', 'geom.sienos.ribos', nW ? !badR.length : null, `sienų apdaila už ribų (${badR.length}/${nW}): ` + badR.slice(0, 4).join('; '));
    }

    // išorinės sienos ir fasadas
    const ground = N.groundLevels(p);
    if (ground.length) {
      const top = N.topLevel(p), g0 = ground[0];
      const ex = p.exterior || {}, struct = ex.structure || 'SIE-01';
      const RQ = N.RoofGeo ? N.RoofGeo.quantities(p) : null, MQ = RQ && RQ.main, R = p.roof || {};
      let gable = RQ ? ((MQ && MQ.gable) || 0) + (RQ.parts || []).reduce((s, q) => s + (q.gable || 0), 0) : 0;
      if (!MQ && ['gable', 'barn'].includes(R.type)) {
        const pitch = ((N.RoofGeo && N.RoofGeo.effPitch ? N.RoofGeo.effPitch(R) : R.pitch || 35) * Math.PI) / 180;
        N.coverRects(N.levelPolys(p, top)).forEach((q) => { const s = Math.min(q[2] - q[0], q[3] - q[1]) / 100; gable += 2 * ((s / 2) * (s / 2) * Math.tan(pitch)); });
      }
      const plH = N.Core.facade && N.Core.facade.cfg ? N.Core.facade.cfg(p).plinthH : 45, plExt = plH - 45;
      const badS = [], badF = [];
      let sumG = 0, sumE = 0, nL = 0;
      ground.forEach((li, k) => {
        const L = N.getLevel(p, li) || { height: 280, slab: 30 };
        const h = (L.height + (k < ground.length - 1 ? L.slab : 25)) / 100;
        const g = N.levelGeom(p, li);
        const ext = g.walls.filter((w) => bldg(w) && w.ext);
        const len = ext.reduce((s, w) => s + Gm.dist(w.a, w.b), 0) / 100;
        const ops = g.openings.filter((x) => x.wall && bldg(x.wall) && x.wall.ext);
        const open = ops.reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
        const attic = !!(AK && AK.li === li);
        // TK-102: išorinio paviršiaus ilgis – nepriklausomai: kiekvienos išorinės sienos ašis pastumiama per t/2 į lauką, galai – iki gretimos
        // sienos pastumtos linijos sankirtos (kampuose), laisvas galas – be pratęsimo
        const polysL = N.levelPolys(p, li), tH = (p.settings.extWall || 40) / 2;
        const inB = (q) => polysL.some((P) => Gm.inPoly(q, P));
        const offL = (w) => { const L = Gm.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; let n = [-u[1], u[0]];
          const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]; if (inB([m[0] + n[0] * 5, m[1] + n[1] * 5])) n = [-n[0], -n[1]];
          return { u, L, o: [w.a[0] + n[0] * tH, w.a[1] + n[1] * tH] }; };
        const xLine = (A, B) => { const d = A.u[0] * B.u[1] - A.u[1] * B.u[0]; if (Math.abs(d) < 1e-6) return null; const t = ((B.o[0] - A.o[0]) * B.u[1] - (B.o[1] - A.o[1]) * B.u[0]) / d; return t; };
        const outerOf = (w) => { const A = offL(w); let s0 = 0, s1 = A.L;
          ext.forEach((v) => { if (v === w) return; const B = offL(v);
            const touch = (pt) => Gm.dist(pt, v.a) < 1 || Gm.dist(pt, v.b) < 1;
            if (touch(w.a)) { const t = xLine(A, B); if (t != null) s0 = t; }
            if (touch(w.b)) { const t = xLine(A, B); if (t != null) s1 = t; } });
          return Math.max(0, s1 - s0) / 100; };
        const lenOut = ext.reduce((s2, w) => s2 + outerOf(w), 0);
        // išorinių sienų eilutė
        const sl = E.lines.filter((l) => l.stage === 'shell' && l.sub === 'shell:' + li && l.id === struct && norm(l.name) === norm((N.STRUCTURES[struct] || 'Išorinės sienos') + ' – ' + N.levelName(li)));
        // TK-251: mūras ašimis su frontonais (viršutinio aukšto frontonų trikampiai – tas pats plotas kaip fasade)
        const grossW = attic ? N.Attic.extAreas(p, 99999).wall : len * h + (li === top ? gable : 0); // TK-251: pastogėje – iki stogo su frontonais
        const expS = Math.max(0, grossW - open), gotS = sl.reduce((s, l) => s + l.qty, 0);
        if (!(sl.length <= 1 && near(gotS, expS, 0.05))) badS.push(`${N.levelName(li)}: ${struct} ${r2(gotS)} ≠ ${f2(grossW)} − angos ${f2(open)} = ${f2(expS)} m²`);
        // fasadas
        let expF;
        if (attic) expF = N.Attic.extAreas(p, 99999).facade * (len > 0 ? lenOut / len : 1) - open; // TK-102: pastogės fasadas išoriniu paviršiumi (ašinis profilis × išorinio ir ašinio ilgio santykis – apytiksliai)
        else {
          expF = lenOut * h - open + (li === top ? gable : 0); // TK-102: išorinio paviršiaus ilgiu
          if (li === g0 && plExt > 0) expF -= ext.reduce((s, w) => s + outerOf(w) * (plExt / 100), 0) - ops.reduce((s, x) => { const y0 = Math.max(0, x.o.sill || 0); return s + (x.o.w * Math.max(0, Math.min(plExt, y0 + x.o.h) - y0)) / 1e4; }, 0);
        }
        const fl = E.lines.filter((l) => l.stage === 'facade' && /^Fasadas:/.test(l.name) && l.level === li);
        const gotF = fl.reduce((s, l) => s + l.qty, 0);
        sumG += gotF; sumE += expF; nL += Math.max(1, fl.length);
        out.fac.push({ li, len: r2(len), h: r2(h), open: r2(open), gable: li === top && !attic ? r2(gable) : 0, attic, exp: r2(expF), got: r2(gotF) });
        // pastogės fasado išorinis paviršius vertinamas apytiksliai (santykiu) – tolerancija 2,5 %
        if (!near(gotF, Math.max(0, expF), attic ? Math.max(0.05, 0.025 * expF) : 0.05 * Math.max(1, fl.length))) badF.push(`${N.levelName(li)}${attic ? ' (pastogė)' : ''}: „Fasadas:“ Σ ${r2(gotF)} ≠ ${attic ? `pastogės fasadas iki stogo ${f2(expF + open)}` : `${f2(lenOut)} m (išorinis) × ${f2(h)} m = ${f2(lenOut * h)}`} − angos ${f2(open)}${li === top && !attic && gable ? ` + frontonai ${f2(gable)}` : ''}${li === g0 && plExt > 0 ? ' − cokolis virš grindų' : ''} = ${f2(expF)} m²`);
      });
      put('I9-GEOM', 'geom.isorines', !badS.length, 'išorinių sienų eilutė ≠ bendrasis (ašimis) + frontonai − angos: ' + badS.join('; '));
      put('I9-GEOM', 'geom.fasadas', !badF.length, `fasadas (Σ ${f2(sumG)} ≠ ${f2(sumE)} m²): ` + badF.join('; '), { a: r2(sumG), b: r2(sumE) });

      // perdangos
      const axis = (li) => p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3).reduce((s, r) => s + Gm.absArea(r.pts), 0) / 1e4;
      const polys = (li) => N.levelPolys(p, li);
      const inL = (li) => (pt) => polys(li).some((P) => Gm.inPoly(pt, P));
      const uncovered = (li) => { // gardelė 5 cm: aukšto li patalpos, neuždengtos aukšto li + 1 patalpomis
        const P = polys(li), Q = polys(li + 1); if (!P.length) return 0;
        const bb = Gm.bbox([].concat(...P)), st = 5; let n = 0;
        for (let x = bb.x0 + st / 2; x < bb.x1; x += st) for (let y = bb.y0 + st / 2; y < bb.y1; y += st) if (P.some((q) => Gm.inPoly([x, y], q)) && !Q.some((q) => Gm.inPoly([x, y], q))) n++;
        return (n * st * st) / 1e4;
      };
      const PER = (l) => /^PER-/.test(l.id);
      const bad = [];
      const lvls = p.levels.map((l) => l.idx).filter((i) => polys(i).length).sort((a, b) => a - b);
      ground.forEach((i) => { if (i <= 0 || !lvls.includes(i - 1)) return;
        const ls = E.lines.filter((l) => PER(l) && l.sub === 'slab:' + i), got = ls.reduce((s, l) => s + l.qty, 0);
        const hl = stairHole(i, inL(i)), exp = axis(i) - hl;
        out.slab.push({ kind: 'mid', li: i, axis: r2(axis(i)), hole: r2(hl), exp: r2(exp), got: r2(got) });
        if (!near(got, exp, 0.05)) bad.push(`perdanga po ${N.levelName(i).toLowerCase()}: ${r2(got)} ≠ plotas iki ašių ${f2(axis(i))} − laiptų anga ${f2(hl)} = ${f2(exp)} m²`); });
      if (lvls.includes(-1)) { const ls = E.lines.filter((l) => PER(l) && l.stage === 'found' && /virš rūsio/.test(l.name)), got = ls.reduce((s, l) => s + l.qty, 0);
        const hl = stairHole(0, inL(0)), exp = axis(-1) - hl;
        out.slab.push({ kind: 'mid', li: -1, axis: r2(axis(-1)), hole: r2(hl), exp: r2(exp), got: r2(got) });
        if (!near(got, exp, 0.05)) bad.push(`perdanga virš rūsio: ${r2(got)} ≠ ${f2(axis(-1))} − ${f2(hl)} = ${f2(exp)} m²`); }
      ground.forEach((li) => {
        if (AK && AK.li === li) return; // pastogės lubos – sąvaržos stogo kainoje
        const ls = E.lines.filter((l) => PER(l) && l.sub === 'shell:' + li), got = ls.reduce((s, l) => s + l.qty, 0);
        if (!lvls.includes(li + 1)) {
          const exp = axis(li);
          out.slab.push({ kind: 'top', li, exp: r2(exp), got: r2(got) });
          if (!near(got, exp, 0.05 * Math.max(1, ls.length))) bad.push(`${N.levelName(li)} lubos / plokščio stogo plokštė: Σ ${r2(got)} ≠ plotas iki ašių ${f2(exp)} m²`);
        } else {
          const unc = uncovered(li), app = axis(li) - axis(li + 1);
          out.slab.push({ kind: 'part', li, unc: r2(unc), diff: r2(app), got: r2(got) });
          if (!(near(got, unc, 0.15 + 0.05 * ls.length) || (unc <= 1.05 && got === 0))) bad.push(`${N.levelName(li)} dalis be aukštesnio aukšto: Σ ${r2(got)} ≠ neuždengtas plotas ${f2(unc)} m² (plotų skirtumas ${f2(app)} m²)`);
        }
      });
      put('I9-GEOM', 'geom.perdanga', !bad.length, bad.join('; '));
    }
    return out;
  };

  /* ---------- visi invariantai vienam projektui ---------- */
  INV.run = (p, o = {}) => {
    const only = o.only ? new Set(o.only) : null;
    const want = (inv) => !only || only.has(inv);
    const R = [];
    const put = (inv, id, ok, msg, extra) => R.push(Object.assign({ inv, id, st: ok === null ? 'na' : ok ? 'ok' : 'bad', msg: ok ? '' : msg }, extra || {}));
    const near = (a, b, tol) => isFinite(a) && isFinite(b) && Math.abs(a - b) <= tol + 1e-9;
    const E = N.estimate(p);
    const Ar = N.Core.areas(p);
    const XL = E.lines.filter((l) => l.stage === 'extras');
    const base = E.base && E.base.total != null ? E.base.total : E.subtotal;
    const info = { total: r2(E.total), base: r2(base), naud: r2(Ar.naud), lines: E.lines.length, levels: N.groundLevels(p).length };

    if (want('I-KAINA')) {
      const sL = E.lines.reduce((a, l) => a + l.t, 0), sS = E.stages.reduce((a, s) => a + s.cost, 0);
      const sM = E.lines.reduce((a, l) => a + l.m, 0), sD = E.lines.reduce((a, l) => a + l.d, 0);
      put('I-KAINA', 'kaina.balansas', near(sL, E.total, 0.01) && near(sS, E.total, 0.01) && near(sM + sD, E.total, 0.01), `Σ eilučių ${f2(sL)}, Σ etapų ${f2(sS)}, Σ m + Σ d ${f2(sM + sD)}, total ${f2(E.total)}`);
      const badL = E.lines.filter((l) => !isFinite(l.t) || !near(l.m + l.d, l.t, 1e-6));
      put('I-KAINA', 'kaina.eilutes', !badL.length, 'eilutės, kur m + d ≠ t: ' + badL.slice(0, 5).map((l) => l.id).join(', '));
      const sNon = E.lines.filter((l) => l.stage !== 'extras').reduce((a, l) => a + l.t, 0), sX = XL.reduce((a, l) => a + l.t, 0);
      const sB = E.stages.filter((s) => s.key !== 'extras').reduce((a, s) => a + s.cost, 0);
      put('I-KAINA', 'kaina.baze', near(base, sNon, 0.01) && near(sB, base, 0.01) && near(E.total, base + sX, 0.01), `bazė ${f2(base)}, Σ ne-extras eilučių ${f2(sNon)}, Σ ne-extras etapų ${f2(sB)}; total ${f2(E.total)} ≠ bazė + Σ extras ${f2(base + sX)}`);
      const bad = XL.filter((l) => !norm(l.name) || !(l.qty > 0) || !isFinite(l.unitPrice) || !near(l.qty * l.unitPrice, l.t, 0.01) || !(l.b && norm(l.b.f)) || (l.sub === 'other' && Math.abs(l.t) > 1));
      put('I-KAINA', 'kaina.priedai', !bad.length, 'priedų eilutės be pavadinimo, kiekio × vieneto kainos ar pagrindimo: ' + bad.map((l) => `${l.id} „${l.name}“ ${f2(l.t)} €`).join('; '));
      const PS = N.Price ? N.Price.summary(p, { est: E }) : null;
      const sA = PS ? PS.base + PS.adds.reduce((a, x) => a + x.amount, 0) : NaN;
      put('I-KAINA', 'kaina.suvestine', PS ? near(PS.base, base, 0.01) && near(PS.total, E.total, 0.01) && near(sA, PS.total, 0.01) : null, `N.Price.summary bazė ${PS && f2(PS.base)} + priedai = ${f2(sA)}, iš viso ${PS && f2(PS.total)} ≠ sąmata ${f2(base)} / ${f2(E.total)}`);
    }

    if (want('I-PLOTAS')) {
      const ra = N.Core.areas.roomArea;
      const indoor = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
      const cls = (r) => N.Core.areas.classOf(r);
      const sN = indoor.filter((r) => cls(r) !== 'neg').reduce((s, r) => s + ra(p, r), 0), sB = indoor.reduce((s, r) => s + ra(p, r), 0);
      put('I-PLOTAS', 'plotas.naud', near(sN, Ar.naud, 0.01) && near(sB, Ar.bend, 0.01), `naudingasis ${f2(Ar.naud)} ≠ Σ patalpų roomArea (gyv + pag) ${f2(sN)}; bendrasis ${f2(Ar.bend)} vs Σ visų ${f2(sB)}`);
      const badL = Ar.levels.filter((l) => !near(l.rooms.filter((x) => x.cls !== 'neg').reduce((s, x) => s + x.area, 0), l.naud, 0.01) || !near(l.rooms.reduce((s, x) => s + x.area, 0), l.bend, 0.01));
      const sLv = Ar.levels.reduce((s, l) => s + l.naud, 0);
      put('I-PLOTAS', 'plotas.aukstai', !badL.length && near(sLv, Ar.naud, 0.01), `aukštų plotai nesutampa su patalpų suma: ${badL.map((l) => l.name).join(', ')}; Σ aukštų naud. ${f2(sLv)} vs ${f2(Ar.naud)}`);
      const badR = indoor.filter((r) => { const a = ra(p, r), n = N.Core.areas.netArea(p, r), lw = N.Core.areas.lowArea(p, r); return !(a >= -1e-9 && a <= n + 1e-9 && near(a, n - Math.min(n, lw), 0.01)); });
      put('I-PLOTAS', 'plotas.patalpa', !badR.length, 'roomArea ≠ netArea − dalis žemiau 1,6 m: ' + badR.slice(0, 5).map((r) => `${r.name} ${f2(ra(p, r))} / ${f2(N.Core.areas.netArea(p, r))}`).join('; '));
      put('I-PLOTAS', 'plotas.samata', near(E.net, Ar.naud, 0.01) && near(E.gross, Ar.build, 0.01), `sąmatos naudingasis ${f2(E.net)} / statybinis ${f2(E.gross)} ≠ N.Core.areas ${f2(Ar.naud)} / ${f2(Ar.build)}`);
    }

    if (want('I-KIEKIS')) {
      const sumQ = (ids, lines = E.lines) => lines.filter((l) => ids.includes(l.id)).reduce((a, l) => a + l.qty, 0);
      { const q = clone(p); q.exterior.foundation = 'PAM-03';
        const nE = sumQ(['PAM-03'], N.estimate(q).lines);
        const out = N.Drawings.primsFor(q, 'found', 0, 100);
        const nP = out.a.filter((e) => e.t === 'pl' && e.pts.length === 20 && e.f === '#ffffff' && e.st === 'view').length;
        put('I-KIEKIS', 'kiekis.poliai', nE === nP, `poliai: sąmatoje PAM-03 ${nE} vnt., pamatų plane ${nP} vnt.`, { a: nE, b: nP }); }
      { let d = null; try { const EQ = N.Eng && N.Eng.quantities(p); d = EQ && EQ.data; } catch (e) { d = null; }
        if (!d) put('I-KIEKIS', 'kiekis.elektra', null, '');
        else {
          const E0 = d.elec || [];
          const usr = (pr) => p.items.filter((it) => (N.ITEMS[it.cat] || {}).price === pr).length;
          [['rozetės', (q) => q.t === 'socket', ['ELE-02', 'ELE-57', 'ELE-58'], usr('ELE-02')],
            ['jungikliai', (q) => ['switch', 'switchd', 'switch2'].includes(q.t), ['ELE-03'], usr('ELE-03')],
            ['šviestuvai', (q) => ['light', 'pendant', 'spot', 'lwall', 'light-out', 'bollard'].includes(q.t), ['ELE-04', 'ELE-50', 'ELE-52', 'ELE-53', 'ELE-54'], usr('ELE-04')],
            ['dūmų detektoriai', (q) => q.t === 'smoke' || q.t === 'smokeco', ['ELE-23', 'ELE-65'], 0],
          ].forEach(([nm, f, ids, u]) => { const plan = E0.filter(f).length + u, est = sumQ(ids);
            put('I-KIEKIS', 'kiekis.' + nm.split(' ')[0], near(plan, est, 0.01), `${nm}: plane ${plan} vnt. (iš jų baldų sąraše ${u}), sąmatoje (${ids.join(', ')}) ${r2(est)} vnt.`, { a: plan, b: est }); });
        } }
      { const OS = N.OpenSched.marks(p);
        const ol = E.lines.filter((l) => l.id !== 'SIE-07' && l.b && l.b.el && l.b.el.length === 1 && l.b.el[0].k === 'opening');
        const doorIds = new Set(Object.values(N.DOOR_TYPES).map((d) => d.price).filter(Boolean));
        const nWin = ol.filter((l) => l.id === 'LAN-06').length, nDoor = ol.filter((l) => doorIds.has(l.id)).length;
        const sumT = ol.reduce((a, l) => a + l.t, 0);
        put('I-KIEKIS', 'kiekis.angos', nWin === OS.win && nDoor === OS.door && near(sumT, OS.total, 0.01), `angų žiniaraštis: langai ${OS.win}, durys ${OS.door}, ${f2(OS.total)} €; sąmatoje: langai ${nWin}, durys ${nDoor}, ${f2(sumT)} €`); }
      { const st = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs);
        const sl = E.lines.filter((l) => l.b && l.b.el && l.b.el.length === 1 && l.b.el[0].k === 'item' && st.some((it) => it.id === l.b.el[0].id));
        const n = sl.filter((l) => l.id !== 'LAI-04').length, rail = sl.filter((l) => l.id === 'LAI-04').length;
        put('I-KIEKIS', 'kiekis.laiptai', n === st.length && rail === st.length, `laiptai: plane ${st.length}, sąmatoje ${n} laiptų ir ${rail} turėklų eilučių`); }
    }

    if (want('I-BEKAINOS')) {
      const PB = N.Core.PriceBook, og = PB.get; const asked = new Map();
      PB.get = function (id) { const r = og.apply(this, arguments); if (!asked.has(id)) asked.set(id, !!r); return r; };
      let E2; try { E2 = N.estimate(clone(p)); } finally { PB.get = og; }
      const lost = [...asked].filter(([, ok]) => !ok).map(([id]) => id).filter((id) => !E2.lines.some((l) => l.id === id && l.src === 'missing'));
      put('I-BEKAINOS', 'bekainos.add', !lost.length, 'kodai be kainos, eilutė tyliai dingo: ' + lost.join(', '));
      const ids = new Set(E.lines.filter((l) => l.stage !== 'extras').map((l) => l.id));
      p.items.forEach((it) => { const c = N.ITEMS[it.cat]; if (c && c.price) ids.add(c.price); });
      p.rooms.forEach((r) => ['floor', 'wall', 'ceil'].forEach((k) => { const m = N.MAT[r[k]]; if (m && m.price) ids.add(m.price); }));
      const miss = [...ids].filter((id) => !og.call(PB, id));
      put('I-BEKAINOS', 'bekainos.projekto-kodai', !miss.length, 'projekte naudojami kodai be kainos: ' + miss.join(', '));
      const xb = XL.filter((l) => !(isFinite(l.unitPrice) && l.qty > 0 && near(l.qty * l.unitPrice, l.t, 0.01) && l.b && norm(l.b.f) && l.src !== 'missing'));
      put('I-BEKAINOS', 'bekainos.priedai', !xb.length, 'priedų eilutės be vieneto kainos ar pagrindimo: ' + xb.map((l) => l.id).join(', '));
    }

    if (want('I-NORMOS')) {
      const OK = ['atitinka', 'neatitinka', 'nepatikrinta', 'netaikoma'];
      let cl = null, err = null;
      try { cl = N.Norms.checklist(p); } catch (e) { err = e; }
      const st = (c) => String(c.state || c.status3 || c.status || '').toLowerCase();
      const bad = cl ? cl.filter((c) => !OK.includes(st(c))) : [];
      put('I-NORMOS', 'normos.busenos', cl && !bad.length, err ? 'N.Norms.checklist klaida: ' + err.message : `${bad.length} iš ${cl.length} taisyklių būsena ne iš {${OK.join(', ')}}: ` + bad.slice(0, 4).map((c) => `${c.name} (${st(c)})`).join('; '));
      const lie = cl ? cl.filter((c) => /^atitinka$/i.test(String(c.status || '')) && st(c) !== 'atitinka') : [];
      put('I-NORMOS', 'normos.etikete', cl ? !lie.length : null, 'rodoma „Atitinka“, nors būsena kita: ' + lie.map((c) => `${c.name} (${st(c)})`).join('; '));
      if (cl) { const d = {}; cl.forEach((c) => (d[st(c)] = (d[st(c)] || 0) + 1)); info.norms = d; }
    }

    if (want('I-DETERM')) {
      const E2 = N.estimate(p);
      const sig = (e) => JSON.stringify(e.lines.map((l) => [l.stage, l.id, r2(l.qty), r2(l.t)]));
      put('I-DETERM', 'determ.kartojimas', sig(E) === sig(E2) && E.total === E2.total, `du N.estimate kvietimai: ${f2(E.total)} ≠ ${f2(E2.total)} arba skiriasi eilutės`);
      let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const sh = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const js = JSON.parse(JSON.stringify(p)); sh(js.rooms); sh(js.items);
      const q = N.normalize(js); const E3 = N.estimate(q); const A3 = N.Core.areas(q);
      const byId = (e) => { const o = {}; e.lines.forEach((l) => (o[l.stage + ':' + l.id] = (o[l.stage + ':' + l.id] || 0) + l.qty)); return o; };
      const a = byId(E), b = byId(E3); const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      const dq = [...keys].filter((k) => !near(a[k] || 0, b[k] || 0, 0.01)).map((k) => `${k} ${r2(a[k] || 0)} → ${r2(b[k] || 0)}`);
      put('I-DETERM', 'determ.tvarka', near(E.total, E3.total, 0.01) && !dq.length, `sumaišius patalpas ir daiktus: suma ${f2(E.total)} → ${f2(E3.total)}; kiekiai ${dq.slice(0, 5).join('; ')}${dq.length > 5 ? ' …' : ''}`, { a: r2(E.total), b: r2(E3.total) });
      put('I-DETERM', 'determ.plotai', near(Ar.naud, A3.naud, 0.01) && near(Ar.bend, A3.bend, 0.01) && near(Ar.build, A3.build, 0.01), `sumaišius: naud. ${f2(Ar.naud)} → ${f2(A3.naud)}, bendr. ${f2(Ar.bend)} → ${f2(A3.bend)}, statyb. ${f2(Ar.build)} → ${f2(A3.build)}`);
      if (o.gen) {
        const { p: p2 } = gen(o.gen);
        const geo = (x) => JSON.stringify({ r: x.rooms.map((r) => [r.type, r.level, r.pts]), o: x.openings.map((q) => [q.kind, q.level, q.x, q.y, q.w, q.h]), i: x.items.map((q) => [q.cat, q.level, Math.round(q.x), Math.round(q.y)]) });
        const E4 = N.estimate(p2);
        put('I-DETERM', 'determ.generatorius', geo(p) === geo(p2) && near(E4.total, E.total, 0.01), `ta pati programa antrą kartą: ${geo(p) === geo(p2) ? 'tas pats planas' : 'kitas planas'}, suma ${f2(E.total)} → ${f2(E4.total)}`);
      }
    }

    if (want('I8-LOKAL')) {
      INV.changes(p).forEach(([k, f, opt]) => { const r = INV.locality(p, E, k, f, opt); R.push({ inv: 'I8-LOKAL', id: 'lokal.' + k, st: r.st, msg: r.msg, what: r.what, d: r.d, agg: r.agg }); });
    }
    if (want('I9-GEOM')) info.geom = INV.geom(p, E, put);
    R.info = info;
    return R;
  };
  INV.runOut = (p, o) => { const R = INV.run(p, o); return { res: R.slice(), info: R.info, gen: o && o.gen ? INV._genInfo : null }; };

  /* ---------- Mutacijos ---------- */
  INV.mutate = (name, src) => {
    const restore = [];
    const patch = (obj, key, fn) => { const o = obj[key]; restore.push(() => (obj[key] = o)); obj[key] = fn(o); };
    const p = INV.load(src);
    let only;
    try {
      if (name === 'kaina') { patch(N, 'estimate', (o) => function (...a) { const E = o.apply(this, a); if (E.stages[0]) E.stages[0] = Object.assign({}, E.stages[0], { cost: E.stages[0].cost + 5 }); return E; }); only = ['I-KAINA']; }
      else if (name === 'plotas') { patch(N.Core, 'areas', (o) => Object.assign(function () { const R = o.apply(this, arguments); return Object.assign({}, R, { naud: R.naud + 0.3 }); }, o)); only = ['I-PLOTAS']; }
      else if (name === 'kiekis') { patch(N.Eng, 'quantities', (o) => function (...a) { const Q = o.apply(this, a); if (Q) { const l = Q.lines.find((x) => x.id === 'ELE-02' && x.qty >= 1); if (l) l.qty -= 1; } return Q; }); only = ['I-KIEKIS']; }
      else if (name === 'bekainos') { patch(N.Core.PriceBook, 'get', (o) => function (id) { return id === 'PAR-01' ? null : o.apply(this, arguments); });
        patch(N, 'estimate', (o) => function () { const E = o.apply(this, arguments); return Object.assign({}, E, { lines: E.lines.filter((x) => x.src !== 'missing') }); }); only = ['I-BEKAINOS']; }
      else if (name === 'normos') { patch(N.Norms, 'checklist', (o) => function () { const L = o.apply(this, arguments); return L.map((c, i) => (i === 0 ? Object.assign({}, c, { state: 'gerai', status: 'Gerai' }) : c)); }); only = ['I-NORMOS']; }
      else if (name === 'determ') { let k = 0; patch(N, 'estimate', (o) => function () { const E = o.apply(this, arguments); return Object.assign({}, E, { total: E.total + ++k * 0.05 }); }); only = ['I-DETERM']; }
      else if (name === 'determ-gen') { let k = 0; patch(N.Gen, 'variants', (o) => function () { const L = o.apply(this, arguments); k++; L.forEach((v) => { const r = v.p.rooms[0]; if (r) r.pts = r.pts.map((pt) => [pt[0] + k * 10, pt[1]]); }); return L; }); only = ['I-DETERM']; }
      else if (name === 'lokal-grindys') { // tyčinis nutekėjimas: grindjuosčių kiekis visose patalpose priklauso nuo plytelėmis išklotų patalpų skaičiaus
        patch(N.Core.takeoff, 'interior', (o) => function (pp, X) { const L = o.apply(this, arguments); const nT = pp.rooms.filter((r) => { const m = N.MAT[r.floor]; return m && m.tex === 'tile'; }).length; L.forEach((l) => { if (l.code === 'GRI-09') l.qty = +(l.qty + 0.1 * nT).toFixed(1); }); return L; }); only = ['I8-LOKAL']; }
      else if (name === 'lokal-daiktas') { // tyčinis nutekėjimas: kiekvieno daikto eilučių kaina priklauso nuo visų projekto daiktų dydžių
        patch(N.Core, 'itemLines', (o) => function (pp, it) { const L = o.apply(this, arguments); const hsh = pp.items.reduce((s, x) => s + (x.size ? String(x.size).split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) : 0), 0);
          const k = 1 + ((hsh % 13) + 1) / 500; return L.map((l) => Object.assign({}, l, { mult: (l.mult == null ? 1 : l.mult) * k, m: l.m * k, d: l.d * k, t: l.t * k })); }); only = ['I8-LOKAL']; }
      else if (name === 'geom-grindys') { const id0 = p.rooms.find((r) => !N.isOutdoor(r) && r.pts.length >= 3).id; // grindų plotas patalpai +0,3 m² (pvz., neatimta pusė sienos)
        patch(N.Core.areas, 'roomNetArea', (o) => function (pp, r) { const v = o.apply(this, arguments); return r && r.id === id0 ? v + 0.3 : v; }); only = ['I9-GEOM']; }
      else if (name === 'geom-fasadas') { // pirmo aukšto fasade neatimamos angos
        patch(N.Core.facade, 'takeoff', (o) => function (pp, X) { const L = o.apply(this, arguments); const g0 = N.groundLevels(pp)[0], g = N.levelGeom(pp, g0);
          const op = g.openings.filter((x) => x.wall && x.wall.ext).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
          const l = L.find((x) => x.stage === 'facade' && /^Fasadas:/.test(x.opts.name || '') && x.level === g0); if (l) l.qty = +(l.qty + op).toFixed(1); return L; }); only = ['I9-GEOM']; }
      else if (name === 'geom-sienos') { // vienoje patalpoje sienų apdailai neatimamos angos (+2 m²)
        patch(N.Core.takeoff, 'interior', (o) => function () { const L = o.apply(this, arguments); const l = L.find((x) => x.stage === 'interior' && /^SAP-0[23]$/.test(x.code) && !/\(viena siena\)/.test(x.opts.name || '')); if (l) l.qty = +(l.qty + 2).toFixed(1); return L; }); only = ['I9-GEOM']; }
      else if (name === 'geom-perdanga') { // tarpaukštinėje perdangoje neatimama laiptų anga
        patch(N.Core.Structure, 'slabLines', (o) => function (pp, add, B) { return o.call(this, pp, (st, code, q, opts) => { if (opts && /^slab:/.test(opts.sub || '')) { const li = +opts.sub.slice(5); const h = pp.items.filter((it) => (it.level || 0) === li - 1 && (N.ITEMS[it.cat] || {}).stairs).reduce((s, it) => { const d = N.itemDims(it); return s + (d.w * d.d) / 1e4; }, 0); q = +(q + h).toFixed(1); } return add(st, code, q, opts); }, B); }); only = ['I9-GEOM']; }
      INV.refresh();
      return INV.run(A.p, { only, gen: src.gen }).slice();
    } finally { restore.reverse().forEach((f) => f()); INV.refresh(); }
  };
  return true;
}

/* ======================= Node pusė ======================= */
const fmt = (v) => (typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v));
function classify(r) {
  if (r.st !== 'bad') return r;
  const k = KNOWN.find((x) => x.re.test(r.id));
  if (k) return Object.assign(r, { st: 'known', known: k.t });
  const t = TK.find((x) => x.re.test(r.id) && (!x.proj || x.proj.test(r.proj || '')));
  if (t) return Object.assign(r, { st: TK_KNOWN ? 'known' : 'tk', known: t.id });
  return r;
}
// [vardas, invariantas, aprašas, pagauti turi šie patikrinimai, projektas ('gen' – 1 sėkla, 'two' – dviejų aukštų šablonas su laiptais)]
const MUTS = [
  ['kaina', 'I-KAINA', 'N.estimate: pirmo etapo suma +5 € (eilutės nepakeistos)', /^kaina\.(balansas|baze)$/, 'gen'],
  ['plotas', 'I-PLOTAS', 'N.Core.areas: naudingasis plotas +0,3 m² (nebeatitinka Σ patalpų)', /^plotas\.(naud|aukstai|samata)$/, 'gen'],
  ['kiekis', 'I-KIEKIS', 'N.Eng.quantities: ELE-02 kiekis −1 (dingsta rozetė)', /^kiekis\.rozetės$/, 'gen'],
  ['bekainos', 'I-BEKAINOS', 'PAR-01 be kainos ir N.estimate išmeta eilutes be kainos (T49 regresas)', /^bekainos\.add$/, 'gen'],
  ['normos', 'I-NORMOS', 'N.Norms.checklist: pirmos taisyklės būsena „gerai“ (ne iš 4 leidžiamų)', /^normos\.busenos$/, 'gen'],
  ['determ', 'I-DETERM', 'N.estimate: kiekvienas kvietimas – vis kita suma (+0,05 €)', /^determ\.kartojimas$/, 'gen'],
  ['determ-gen', 'I-DETERM', 'N.Gen.variants: kiekvienas kvietimas paslenka pirmą patalpą +10 cm (generatorius nedeterministinis)', /^determ\.generatorius$/, 'gen'],
  ['lokal-grindys', 'I8-LOKAL', 'grindjuostės GRI-09 visose patalpose + 0,1 m × plytelėmis išklotų patalpų skaičius (vieno kambario grindys keičia kitų kiekius)', /^lokal\.grindys$/, 'two'],
  ['lokal-daiktas', 'I8-LOKAL', 'N.Core.itemLines: daikto kaina priklauso nuo visų daiktų dydžių (vieno daikto dydis keičia kitų daiktų kainas)', /^lokal\.daiktas-dydis$/, 'two'],
  ['geom-grindys', 'I9-GEOM', 'N.Core.areas.roomNetArea vienai patalpai +0,3 m² (grindų kiekis ≠ grynasis plotas)', /^geom\.grindys/, 'two'],
  ['geom-fasadas', 'I9-GEOM', 'pirmo aukšto fasado eilutėje neatimamos išorinės angos', /^geom\.fasadas$/, 'two'],
  ['geom-sienos', 'I9-GEOM', 'vienos patalpos sienų dažymui neatimamos angos (+2 m²)', /^geom\.sienos\.grynasis$/, 'two'], // TK-103 ištaisytas – tikrinama griežta lygybė
  ['geom-perdanga', 'I9-GEOM', 'tarpaukštinėje perdangoje neatimama laiptų anga', /^geom\.perdanga$/, 'two'],
];

(async () => {
  const t0 = Date.now();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('dialog', (d) => d.dismiss().catch(() => {}));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Gen, null, { timeout: 60000 });
  await pg.evaluate(pageLib);
  const tpl = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const gp = fs.existsSync(PDIR) ? fs.readdirSync(PDIR).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort() : [];
  const seeds = Array.from({ length: SEEDS }, (_, i) => i + 1);
  const projects = tpl.map((id) => ({ name: id, kind: 'šablonas', src: { tpl: id } }))
    .concat(gp.map((f) => ({ name: 'projektas:' + f.replace(/\.json$/, ''), kind: 'projektas', src: { json: JSON.parse(fs.readFileSync(path.join(PDIR, f), 'utf8')) } })))
    .concat(seeds.map((s) => ({ name: 'gen-' + String(s).padStart(2, '0'), kind: 'generatorius', seed: s, src: { gen: program(s) } })))
    .filter((x) => !ONLY.length || ONLY.includes(x.name) || ONLY.includes(x.name.replace(/^projektas:/, '')));
  const all = [];
  for (const P of projects) {
    let out;
    try {
      out = await pg.evaluate((src) => { const p = INV2.load(src); return INV2.runOut(p, { gen: src.gen }); }, P.src);
    } catch (e) { out = { res: [{ inv: 'I-KAINA', id: 'vykdymas', st: 'bad', msg: 'testo vykdymo klaida: ' + String(e.message || e).slice(0, 300) }], info: {} }; }
    out.res.forEach((r) => { r.proj = P.name; classify(r); });
    all.push(Object.assign({ name: P.name, kind: P.kind, seed: P.seed, prog: P.src.gen }, out));
    const nb = out.res.filter((r) => r.st === 'bad' || r.st === 'tk').length, nk = out.res.filter((r) => r.st === 'known').length;
    process.stdout.write(`${P.name}: ${out.res.filter((r) => r.st === 'ok').length} ok, ${nk} žinomi, ${nb} nauji${nb ? ' – ' + out.res.filter((r) => r.st === 'bad' || r.st === 'tk').map((r) => r.id).join(', ') : ''}\n`);
  }
  // mutacijos
  const genP = projects.find((x) => x.kind === 'generatorius') || { name: 'gen-01', src: { gen: program(1) } };
  const twoName = ['dviaukstis-180', 'dviaukstis-terasa', 'su-rusiu'].find((id) => tpl.includes(id)) || tpl[0];
  const twoP = { name: twoName, src: { tpl: twoName } };
  const baseOf = async (P) => { const f = all.find((x) => x.name === P.name); if (f) return f.res; const o = await pg.evaluate((src) => { const p = INV2.load(src); return INV2.runOut(p, { gen: src.gen }); }, P.src); return o.res; };
  const muts = [];
  for (const [nm, inv, desc, re, on] of MUTS) {
    const P = on === 'gen' ? genP : twoP;
    const base0 = new Map((await baseOf(P)).map((r) => [r.id, r.st]));
    let R = [];
    try { R = await pg.evaluate(({ nm, src }) => INV2.mutate(nm, src), { nm, src: P.src }); } catch (e) { R = [{ inv, id: 'vykdymas', st: 'bad', msg: String(e.message || e) }]; }
    const caught = R.filter((r) => r.st === 'bad' && re.test(r.id) && base0.get(r.id) === 'ok');
    muts.push({ nm, inv, desc, proj: P.name, caught: caught.length > 0, ids: caught.map((r) => r.id), msg: caught.length ? caught[0].msg : (R.find((r) => re.test(r.id)) || {}).msg || 'patikrinimas nerastas / bazėje ne ok' });
  }
  await b.close(); srv.close();

  /* suvestinė */
  const cell = (rs) => { if (!rs.length) return '–'; if (rs.some((r) => r.st === 'bad')) return 'KLAIDA'; if (rs.some((r) => r.st === 'tk')) return 'TK'; if (rs.some((r) => r.st === 'known')) return 'žinomas'; if (rs.every((r) => r.st === 'na')) return '–'; return 'ok'; };
  const table = all.map((P) => [P.name, ...INVS.map((iv) => cell(P.res.filter((r) => r.inv === iv)))]);
  const flat = all.flatMap((P) => P.res);
  const bad = flat.filter((r) => r.st === 'bad'), tk = flat.filter((r) => r.st === 'tk'), known = flat.filter((r) => r.st === 'known');
  const mutMiss = muts.filter((m) => !m.caught);
  const W = Math.max(...table.map((r) => r[0].length), 10);
  const line = (r) => r[0].padEnd(W) + ' | ' + r.slice(1).map((c, i) => c.padEnd(Math.max(INVS[i].length, 7))).join(' | ');
  console.log('\n' + line(['Projektas', ...INVS]));
  table.forEach((r) => console.log(line(r)));
  console.log('\nMutacijos:');
  muts.forEach((m) => console.log(`  ${m.caught ? 'PAGAUTA ' : 'NEPAGAUTA'} ${m.inv} (${m.proj}) – ${m.desc}${m.caught ? ' → ' + [...new Set(m.ids)].join(', ') : ' – ' + m.msg}`));
  const groups = (arr) => { const g = {}; arr.forEach((r) => { (g[r.id] = g[r.id] || []).push(r); }); return g; };
  if (bad.length) { console.log('\nNauji pažeidimai:'); Object.entries(groups(bad)).forEach(([id, rs]) => console.log(`  ${id} (${rs.length}): ${rs.slice(0, 3).map((r) => r.proj + ' – ' + r.msg).join('\n      ')}`)); }
  if (tk.length) { console.log('\nRadiniai TK-31x:'); Object.entries(groups(tk)).forEach(([id, rs]) => console.log(`  ${rs[0].known} ${id} (${rs.length} proj.): ${rs[0].proj} – ${rs[0].msg}`)); }
  const knownG = groups(known); Object.entries(knownG).forEach(([id, rs]) => console.log(`  žinomas ${rs[0].known} ${id}: ${rs.length} proj.`));

  /* ataskaita */
  const esc = (s) => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
  const byKind = (k) => all.filter((P) => P.kind === k);
  const cnt = (rs, st) => rs.filter((r) => r.st === st).length;
  const invSum = INVS.map((iv) => { const rs = flat.filter((r) => r.inv === iv); const pr = all.filter((P) => P.res.some((r) => r.inv === iv && r.st === 'ok') && !P.res.some((r) => r.inv === iv && (r.st === 'bad' || r.st === 'tk' || r.st === 'known'))).length;
    return `| ${iv} | ${rs.length} | ${cnt(rs, 'ok')} | ${cnt(rs, 'na')} | ${cnt(rs, 'known')} | ${cnt(rs, 'tk')} | ${cnt(rs, 'bad')} | ${pr}/${all.length} |`; });
  const md = ['# Tikslumo invariantai, 2 dalis: generatoriaus sėklos, lokalumas, geometrija', '',
    `Sugeneruota ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC (\`node tests/tikslumas-invariantai-2.js\`), ${((Date.now() - t0) / 1000).toFixed(0)} s. Projektai: ${all.length} (${byKind('šablonas').length} šablonai, ${byKind('projektas').length} auksiniai projektai, ${byKind('generatorius').length} generatoriaus sėklų).`, '',
    `**Suvestinė:** patikrinimų ${flat.length}: ${cnt(flat, 'ok')} ok, ${cnt(flat, 'na')} netaikoma, ${known.length} žinomi radiniai (${Object.entries(knownG).map(([id, rs]) => `${rs[0].known} ${id} – ${rs.length}`).join(', ') || 'nėra'}), ${tk.length} radiniai TK-31x, ${bad.length} nauji neužregistruoti pažeidimai. Mutacijų pagauta ${muts.length - mutMiss.length}/${muts.length}.`, '',
    'Papildo `tests/tikslumas-invariantai.js` (7 invariantai su DOM, PDF, XLSX, CSV, IFC, DXF). Čia – modelio lygmuo (be DOM eksporto). Tolerancijos: sumos ±0,01 €; plotai ±0,01 m²; sąmatos kiekiai (apvalinami iki 0,1) – ±0,05 m² vienai eilutei; neuždengta žemesnio aukšto dalis (gardelė 5 cm) – ±0,15 m².', '',
    '## Invariantai (visi projektai)', '', '| Invariantas | Patikrinimų | ok | netaikoma | žinomi | TK-31x | KLAIDA | Projektai be pažeidimų |', '|---|---:|---:|---:|---:|---:|---:|---:|', ...invSum, '',
    '## Invariantai × projektai', '', '| Projektas | ' + INVS.join(' | ') + ' |', '|---|' + INVS.map(() => '---').join('|') + '|',
    ...table.map((r) => '| ' + r.map(esc).join(' | ') + ' |'), '',
    'Žymėjimas: ok – visi patikrinimai sutampa; žinomas – tik žinomi radiniai (TK-303, TK-103); TK – šio testo radinys (žr. žemiau); KLAIDA – naujas neužregistruotas pažeidimas; – – netaikoma.', '',
    '## Generatoriaus sėklos', '', 'Programa iš sėklos s (LCG, `program(s)` šiame faile), variantas (s − 1) mod 3. `N.Gen.variants(programa)`; projektas – `N.normalize(N.clone(v.p))`, kaip `N.Gen.apply`.', '',
    '| Sėkla | Programa | Variantas | Plotas, m² | Aukštai | Sąmata, € | Normų klaidos generatoriuje |', '|---|---|---|---:|---:|---:|---|',
    ...byKind('generatorius').map((P) => { const q = P.prog.prog, g = P.gen || {}; return `| ${P.seed} | ${q.area[0]}–${q.area[1]} m², ${q.bed} mieg., ${q.bath} vonios, aukštai ${q.storeys}, garažas ${q.garage}, ${q.office ? 'kabinetas, ' : ''}${q.open ? 'atvira virtuvė' : 'atskira virtuvė'}, ${q.style}${q.plot ? `, sklypas ${q.plot.w}×${q.plot.d} m` : ''} | ${esc(g.name || '')} (${g.form || ''}, ${g.fl || ''}) | ${fmt(P.info.naud)} | ${P.info.levels} | ${fmt(P.info.total)} | ${(g.errors || []).join(', ') || '–'} |`; }), '',
    '## Kas tikrinama', '',
    '- **I-KAINA:** Σ eilučių t = Σ etapų = `E.total`; Σ m + Σ d = total; kiekvienos eilutės m + d = t; bazė `E.base.total` = Σ ne-„extras“ eilučių = Σ ne-„extras“ etapų; total = bazė + Σ „extras“; priedų eilutės – pavadinimas, kiekis × vieneto kaina = suma, pagrindimas; `N.Price.summary` bazė + priedai = iš viso = sąmata.',
    '- **I-PLOTAS:** `N.Core.areas(p).naud` = Σ `roomArea` (gyvenamosios + pagalbinės), `bend` = Σ visų patalpų; aukštų sumos; kiekvienai patalpai `roomArea` = `netArea` − dalis žemiau 1,6 m; sąmatos `E.net` = naudingasis, `E.gross` = statybinis.',
    '- **I-KIEKIS:** poliai (projektas perjungtas į PAM-03) – sąmata = pamatų planas (`N.Drawings.primsFor`); rozetės, jungikliai, šviestuvai, dūmų detektoriai – `N.Eng.quantities` planas + baldų sąrašas = ELE eilutės; angų žiniaraštis (`N.OpenSched.marks`) – langų, durų skaičius ir suma = sąmatos angų eilutės; laiptai ir turėklai.',
    '- **I-BEKAINOS:** kodas be kainos lieka eilute (`src: \'missing\'`); projekto kodai (add() eilutės, daiktų ir apdailos kainos) – kainyne; priedų eilutės – vieneto kaina ir pagrindimas.',
    '- **I-NORMOS:** `N.Norms.checklist` būsenos ∈ {atitinka, neatitinka, nepatikrinta, netaikoma}; etiketė „Atitinka“ – tik kai būsena atitinka.',
    '- **I-DETERM:** du `N.estimate` – tas pats; sumaišius `p.rooms` / `p.items` – ta pati suma ir kiekiai (žinomas TK-303) ir plotai; generatoriaus sėkloms – ta pati programa antrą kartą duoda tą patį planą (patalpos, angos, daiktai) ir sumą.',
    '- **I8-LOKAL:** šešios konfigūracijos pakeitimų rūšys (didžiausia tinkama patalpa / pirmas tinkamas elementas): vieno kambario grindų medžiaga (plytelės ↔ riešutas), vieno kambario sienų medžiaga (kito kodo tos pačios grupės medžiaga), vieno lango profilis (alu ↔ medis), vienų vidaus durų tipas (ąžuolo imitacija ↔ emalė), vieno daikto spalva (sąmata nesikeičia visai), vieno daikto dydis. Pakeistas projektas lyginamas su pradiniu eilutė su eilute (raktas: etapas, kodas, pavadinimas, sub, aukštas). Leidžiama keistis: (a) eilutėms su `b.el` nuoroda į pakeistą elementą (`room` / `opening` / `item` id); (b) **priklausomiems agregatams** – tik etapo „extras“ eilutėms (`N.Core.extrasLines`: GRF-NIE darbai, kurių nėra sąmatoje, – % nuo bazės; GRF-MIT priemonės; GRF-BRA medžiagų brangimas kiekvienam grafiko etapui; GRF-SIL, GRF-ZIE, GRF-GEO, GRF-KIT – grafiko priedai) ir sumoms (`E.total`, `E.base.total`, etapų sumos, valandos). Bet kuri kita pasikeitusi, atsiradusi ar dingusi eilutė – pažeidimas. Pakeitimas turi pakeisti bent vieną elemento eilutę.',
    '- **I9-GEOM:** etalonai skaičiuojami šiame teste tiesiai iš geometrijos (`r.pts`, `N.levelGeom` sienos ir angos, `N.Core.areas.netPolygon`, `N.Attic.wallProfile`, `N.RoofGeo.quantities` frontonai), ne per `core/takeoff.js` / `core/facade.js` / `core/structure.js`: grindys (GRI-01 ir dangos eilutė = grynasis plotas − laiptų anga), sienų apdaila (= grynasis perimetras × aukštis − angos, pastogėje – Σ sienų profilių iki nuožulnių lubų per grynąjį kontūrą; ribos – tarp grynojo ir ašių perimetro), išorinės sienos (ilgis × (aukštas + perdanga) − angos), fasadas (Σ „Fasadas:“ = bendrasis − angos + frontonai − cokolio dalis virš grindų; pastogėje – `N.Attic.extAreas(p, ∞).facade` − angos), perdangos (tarpaukštinė = aukštesnio aukšto plotas iki ašių − laiptų anga; viršutinio aukšto lubos / plokščio stogo plokštė = aukšto plotas iki ašių; žemesnio aukšto dalis be aukštesnio = neuždengtas plotas, gardelė 5 cm).', '',
    '## Mutacijos', '', '| Invariantas | Projektas | Tyčinis gedimas | Pagauta | Kuo |', '|---|---|---|---|---|',
    ...muts.map((m) => `| ${m.inv} | ${m.proj} | ${esc(m.desc)} | ${m.caught ? 'taip' : '**NE**'} | ${esc([...new Set(m.ids)].join(', '))}${m.msg ? ': ' + esc(m.msg).slice(0, 200) : ''} |`), '',
    '## Radiniai TK-31x', ''];
  if (!TK.length) md.push('Nėra.', '');
  TK.forEach((t) => {
    const rs = flat.filter((r) => r.known === t.id && (r.st === 'tk' || r.st === 'known'));
    md.push(`### ${t.id}. ${t.title}`, '', `- Paveikti projektai: ${rs.length ? rs.length + ' (' + rs.slice(0, 10).map((r) => r.proj).join(', ') + (rs.length > 10 ? ', …' : '') + ')' : 'šiame paleidime nepasikartojo'}.`);
    rs.slice(0, 3).forEach((r) => md.push(`- Pavyzdys (${r.proj}): ${esc(r.msg)}`));
    md.push(`- Hipotezė: ${t.hyp}`, '');
  });
  if (NOTES.length) { md.push('## Patikrinta, ne defektas', ''); NOTES.forEach((x) => md.push(`### ${x.id}. ${x.title}`, '', x.text, '')); }
  md.push('## Žinomi radiniai (taiso kiti agentai)', '');
  KNOWN.forEach((k) => { const rs = known.filter((r) => r.known === k.t); md.push(`- **${k.t}** – ${k.why}. Pasikartoja: ${rs.length} proj.${rs[0] ? `; pvz. ${rs[0].proj}: ${esc(rs[0].msg).slice(0, 400)}` : ''}`); });
  md.push('');
  // geometrijos lentelės
  md.push('### Fasadas: sąmata vs geometrija (Σ visų aukštų)', '', '| Projektas | Σ „Fasadas:“, m² | Geometrija, m² | Skirtumas, m² |', '|---|---:|---:|---:|');
  flat.filter((r) => r.id === 'geom.fasadas' && r.a != null).forEach((r) => md.push(`| ${r.proj} | ${fmt(r.a)} | ${fmt(r.b)} | ${fmt(r.a - r.b)} |`));
  md.push('');
  const sw = all.map((P) => { const rs = ((P.info.geom || {}).rooms || []).filter((x) => x.expN != null); const g = rs.reduce((s, x) => s + x.got, 0), n = rs.reduce((s, x) => s + x.expN, 0); return { P, g, n }; }).filter((x) => x.n > 0);
  md.push('### Sienų apdaila: sąmata vs grynasis perimetras (TK-103, Σ patalpų)', '', '| Projektas | Sąmata, m² | Grynasis, m² | Skirtumas, % |', '|---|---:|---:|---:|');
  sw.forEach((x) => md.push(`| ${x.P.name} | ${fmt(x.g)} | ${fmt(x.n)} | ${fmt(((x.g - x.n) / x.n) * 100)} |`));
  md.push('', '### I8: pastebėti priklausomi agregatai pagal pakeitimo rūšį', '', '| Pakeitimas | Patikrinta projektų | ok | Pasikeitę leidžiami agregatai (kodai, visi projektai) | Vidutinis sumos pokytis, € |', '|---|---:|---:|---|---:|');
  ['grindys', 'sienos', 'langas', 'durys', 'daiktas-spalva', 'daiktas-dydis'].forEach((k) => { const rs = flat.filter((r) => r.id === 'lokal.' + k && r.st !== 'na'); const ag = new Set(); rs.forEach((r) => (r.agg || []).forEach((x) => ag.add(x)));
    const dd = rs.filter((r) => isFinite(r.d)); md.push(`| ${k} | ${rs.length} | ${rs.filter((r) => r.st === 'ok').length} | ${[...ag].sort().join(', ') || '–'} | ${dd.length ? fmt(dd.reduce((s, r) => s + r.d, 0) / dd.length) : '–'} |`); });
  md.push('', '## Nauji neužregistruoti pažeidimai', '');
  if (!bad.length) md.push('Nėra.', '');
  Object.entries(groups(bad)).forEach(([id, rs]) => { md.push(`- **${id}** (${rs.length} proj.)`); rs.slice(0, 6).forEach((r) => md.push(`  - ${r.proj}: ${esc(r.msg)}`)); });
  md.push('');
  if (errs.length) md.push(`Puslapio klaidų: ${errs.length} (pirma: ${esc(errs[0])}).`, '');
  fs.mkdirSync(REP, { recursive: true });
  fs.writeFileSync(path.join(REP, 'tikslumas-invariantai-2.md'), md.join('\n'));
  fs.writeFileSync(path.join(REP, 'tikslumas-invariantai-2.json'), JSON.stringify({ table, muts, results: all.map((P) => Object.assign({}, P, { info: Object.assign({}, P.info, { geom: P.info.geom ? { fac: P.info.geom.fac, slab: P.info.geom.slab } : undefined }) })) }));
  console.log(`\nINVARIANTAI-2: ${all.length} projektai, ${cnt(flat, 'ok')} ok, ${known.length} žinomi, ${tk.length} TK-31x, ${bad.length} nauji; mutacijos ${muts.length - mutMiss.length}/${muts.length}${errs.length ? ` · puslapio klaidų ${errs.length}: ${errs[0]}` : ''}`);
  const code = bad.length || tk.length || mutMiss.length ? 1 : 0;
  console.log(`exit ${code}: nauji ${bad.length}, TK ${tk.length}${TK_KNOWN ? ' (laikomi žinomais)' : ''}, nepagautų mutacijų ${mutMiss.length}`);
  process.exit(code);
})().catch((e) => { console.error(e); process.exit(2); });
