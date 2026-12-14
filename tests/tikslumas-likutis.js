/* TIKSLUMAS (TK radiniai, likutis): tinkavimas, rūsio sienos, pamatų ir plokštės betonas žiniaraštyje, lietvamzdžiai, HST kaina.
   Kontroliniai skaičiavimai su iš anksto žinomu (rankiniu) atsakymu – rankiniai etalonai tests/etalonai/<id>.js (tests/golden/projects):
   TK-706  Tinkavimas (SAP-01) = Σ per grynojo kontūro kraštines prie MŪRINIŲ sienų (kraštinės ilgis × aukštis; pastogėje – iki nuožulnių lubų)
           − angos TOSE sienose, × N.EST_RULES.plasterShare 0,5. Rankiniai: mansarda 60,39, l-virtuve 43,47, l-istriza 42,14 m².
           Vidaus durys GK pertvaroje tinkavimo nekeičia (anksčiau atimdavo VISAS angas × mūrinių kraštinių dalis);
           išorinio lango plotis +20 cm (1,50 × 1,50 → 1,70 × 1,50) – tinkavimas −0,5 × 0,30 = −0,15 m².
   TK-705  Rūsys: išorinės sienos – monolitinis g/b PAM-05 (netinkuojamos), vidinės – mūrinės SIE-06 (tinkuojamos, kaip sąmatos eilutė).
           Rankinis rusys: 80,33 m²; vien rūsio patalpos 0,5 × 79,32 = 39,66 m²; 1 a. sienos – medinis karkasas SIE-04 → lieka tik rūsys 39,66.
   TK-704  Dalinis rūsys: 1 a. juostinių pamatų (be rūsio) gilinimo iki −1,70 betonas žiniaraštyje: 18 × 0,61 + 18 × (0,69 − 0,61) = 12,42 m³.
   TK-703  Monolitinės plokštės (po plokščiu stogu) betonas ir armatūra žiniaraštyje – iš D.slabs (perdangos storis − grindų sluoksniai):
           du-aukstai-poslinkis 28 m² × 0,22 = 6,16 m³ (0,22 m³/m²), betonas iš viso 32,36 m³, armatūra 1 654,34 kg;
           1 a. perdanga 30 → 35 cm: žiniaraščio betonas +28 × 0,05 = +1,40 m³ = D.slabs pokytis (vienas šaltinis).
   TK-701  Lietvamzdžiai (STD-23): uždaras keturšlaičio karnizas – vienas latako ruožas: l-istriza ⌈47,6 ÷ 10⌉ = 5 (buvo 6 – 3 ruožai);
           dvišlaitis du-aukstai-poslinkis – 2 karnizai po 9,4 m → 2.
   TK-311  HST (LAN-05) kaina priklauso nuo rėmo: kainų lape LAN-05 – be profilio (laikoma PVC, prielaida – tikslinama), kitam rėmui medžiagų
           dalis × rėmų kainų santykis (rėmo kodas ÷ LAN-01): du-aukstai-poslinkis HST 3,0 × 2,3 m: PVC 6,9 × (610 + 60) = 4 623 €,
           aliuminis 6,9 × (610 × 1,6 + 60) = 7 148,40 € (HST riba ×1,6 – rinkos duomenys: Al lift-and-slide ~1,5–2 × PVC); angų žiniaraštis pasikeičia tiek pat.
   Paleidimas: node tests/tikslumas-likutis.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const PDIR = path.join(__dirname, 'golden', 'projects');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const near = (a, b, tol) => typeof a === 'number' && Math.abs(a - b) <= tol;
const rel = (a, b, r) => typeof a === 'number' && Math.abs(a - b) <= Math.abs(b) * r;
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const proj = (id) => JSON.parse(fs.readFileSync(path.join(PDIR, id + '.json'), 'utf8'));

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.estimate && N.BOM && N.Core && N.Core.facade && N.OpenSched, null, { timeout: 60000 });
  await pg.evaluate(() => {
    window.__ld = (json) => { N.App.setProject(N.normalize(JSON.parse(JSON.stringify(json))), true); return N.App.p; };
    window.__sum = (E, id, f) => E.lines.filter((l) => l.id === id && (!f || f(l))).reduce((s, l) => s + l.qty, 0);
    window.__bom = (p, name) => { const r = N.BOM(p, N.estimate(p)).find((x) => x.name === name); return r ? r.raw : 0; };
  });

  /* ---------- TK-706: tinkavimas ---------- */
  for (const [id, hand] of [['mansarda', 60.39], ['l-virtuve', 43.47], ['l-istriza', 42.14]]) {
    const v = await pg.evaluate((j) => { const p = __ld(j); return __sum(N.estimate(p), 'SAP-01'); }, proj(id));
    chk(rel(v, hand, 0.01), `TK-706: ${id} tinkavimas (SAP-01) = rankinis ${hand} m² (±1 %)`, { programa: v, rankinis: hand });
  }
  const d706 = await pg.evaluate((j) => {
    const p0 = __ld(j), a0 = __sum(N.estimate(p0), 'SAP-01');
    const ext = (o) => { const g = N.levelGeom(N.App.p, o.level).openings.find((x) => x.o.id === o.id); return g && g.wall && g.wall.ext; };
    const door = N.App.p.openings.find((o) => o.kind === 'door' && !ext(o));
    const win = N.App.p.openings.find((o) => o.kind === 'window' && o.w === 150 && o.h === 150 && ext(o));
    const p1 = __ld(j); p1.openings.find((o) => o.id === door.id).w += 20; p1._rev = (p1._rev || 0) + 1;
    const a1 = __sum(N.estimate(p1), 'SAP-01');
    const p2 = __ld(j); p2.openings.find((o) => o.id === win.id).w += 20; p2._rev = (p2._rev || 0) + 1;
    const a2 = __sum(N.estimate(p2), 'SAP-01');
    return { a0, a1, a2, door: !!door, win: !!win };
  }, proj('l-istriza'));
  chk(d706.door && near(d706.a1, d706.a0, 0.051), 'TK-706: vidaus durys GK pertvaroje +20 cm – tinkavimas nepasikeičia', d706);
  chk(d706.win && near(d706.a2 - d706.a0, -0.15, 0.051), 'TK-706: išorinis langas 1,50 → 1,70 m (h 1,50) – tinkavimas −0,5 × 0,30 = −0,15 m²', d706);

  /* ---------- TK-705: rūsio sienos; TK-704: juostinių pamatų betonas ---------- */
  const r = await pg.evaluate((j) => {
    const p = __ld(j), E = N.estimate(p);
    const all = __sum(E, 'SAP-01'), bas = __sum(E, 'SAP-01', (l) => l.level < 0), conc = __bom(p, 'Betonas C25/30');
    const p2 = __ld(j); p2.exterior = Object.assign({}, p2.exterior, { structure: 'SIE-04' }); p2._rev = (p2._rev || 0) + 1;
    const E2 = N.estimate(p2);
    return { all, bas, conc, wood: __sum(E2, 'SAP-01'), woodBas: __sum(E2, 'SAP-01', (l) => l.level < 0) };
  }, proj('rusys'));
  chk(rel(r.all, 80.33, 0.01), 'TK-705: rusys tinkavimas = rankinis 80,33 m² (1 a. išorinės + rūsio vidinės SIE-06; rūsio g/b išorinės – ne)', r);
  chk(near(r.bas, 39.66, 0.25), 'TK-705: rūsio patalpų tinkavimas = 0,5 × 79,32 = 39,66 m² (tik vidinės mūrinės sienos)', r);
  chk(near(r.wood, r.woodBas, 0.051) && near(r.woodBas, 39.66, 0.25), 'TK-705: 1 a. medinis karkasas (SIE-04) – tinkuojamas tik rūsys 39,66 m²', r);
  chk(rel(r.conc, 12.42, 0.005), 'TK-704: dalinis rūsys – juostinių pamatų betonas žiniaraštyje 18 × 0,61 + 18 × 0,08 = 12,42 m³', r);

  /* ---------- TK-703: monolitinės plokštės betonas ---------- */
  const s = await pg.evaluate((j) => {
    const one = (p) => { const D = N.Core.Structure.derive(p).slabs.filter((d) => d.mono); return { conc: __bom(p, 'Betonas C25/30'), reb: __bom(p, 'Armatūra A500'), sc: D.reduce((a, d) => a + d.concrete, 0), sa: D.reduce((a, d) => a + d.area, 0) }; };
    const A = one(__ld(j));
    const p2 = __ld(j); p2.levels.find((l) => l.idx === 0).slab = 35; p2._rev = (p2._rev || 0) + 1;
    const B = one(p2);
    return { A, B };
  }, proj('du-aukstai-poslinkis'));
  chk(near(s.A.sc / s.A.sa, 0.22, 0.0005) && rel(s.A.conc, 32.36, 0.005), 'TK-703: plokščio stogo plokštė 0,22 m³/m² (300 − 80 mm), žiniaraščio betonas 32,36 m³', s.A);
  chk(rel(s.A.reb, 1654.34, 0.005), 'TK-703: žiniaraščio armatūra 1 654,34 kg (plokštė 6,16 m³ × 90 kg/m³)', s.A);
  chk(near(s.B.conc - s.A.conc, 1.4, 0.01) && near(s.B.conc - s.A.conc, s.B.sc - s.A.sc, 1e-6), 'TK-703: 1 a. perdanga 30 → 35 cm – žiniaraščio betonas +1,40 m³ = D.slabs pokytis (vienas šaltinis)', { d: s.B.conc - s.A.conc, dD: s.B.sc - s.A.sc });

  /* ---------- TK-701: lietvamzdžiai ---------- */
  const g1 = await pg.evaluate((j) => { const p = __ld(j), g = N.Core.facade.gutters(p); return { n: __sum(N.estimate(p), 'STD-23'), runs: g.runs.length, closed: g.runs.every((x) => x.closed), eave: g.eave, pts: g.points.filter((q) => q.kind === 'pipe').length }; }, proj('l-istriza'));
  chk(g1.n === 5 && g1.runs === 1 && g1.closed && near(g1.eave, 47.6, 0.01) && g1.pts === 5, 'TK-701: l-istriza – vienas uždaras ruožas 47,6 m, ⌈47,6 ÷ 10⌉ = 5 lietvamzdžiai (ir 5 taškai vandens žemėlapiui)', g1);
  const g2 = await pg.evaluate((j) => { const p = __ld(j); return __sum(N.estimate(p), 'STD-23'); }, proj('du-aukstai-poslinkis'));
  chk(g2 === 2, 'TK-701: dvišlaitis (du-aukstai-poslinkis) – 2 atviri karnizai po 9,4 m → 2 lietvamzdžiai', g2);

  /* ---------- TK-311: HST kaina pagal rėmą ---------- */
  const h = await pg.evaluate((j) => {
    const one = (fr) => { const p = __ld(j); p.openings.filter((o) => o.style === 'hst').forEach((o) => (o.frame = fr)); p._rev = (p._rev || 0) + 1;
      const E = N.estimate(p); return { t: E.lines.filter((l) => l.id === 'LAN-05').reduce((a, l) => a + l.t, 0), total: E.total, sched: N.OpenSched.marks(p).total }; };
    return { pvc: one('pvc'), alu: one('alu'), pvcA: one('pvcA') };
  }, proj('du-aukstai-poslinkis'));
  chk(near(h.pvc.t, 6.9 * 670, 0.01), 'TK-311: HST PVC 6,9 m² × (610 + 60) = 4 623 € (kainų lapo LAN-05)', h.pvc);
  chk(near(h.alu.t, 6.9 * (610 * 1.6 + 60), 0.05), 'TK-311: HST aliuminis 6,9 × (610 × min(455 ÷ 185; 1,6 rinkos riba) + 60) = 7 148,40 € – profilis keičia kainą, riba pagal rinkos duomenis', h.alu);
  chk(near(h.pvcA.t, 6.9 * (610 * 230 / 185 + 60), 0.05), 'TK-311: HST PVC A++ 6,9 × (610 × 230 ÷ 185 + 60) = 5 655,34 €', h.pvcA);
  chk(near(h.alu.sched - h.pvc.sched, h.alu.t - h.pvc.t, 0.05), 'TK-311: angų žiniaraščio suma pasikeičia tiek pat kaip sąmatos HST eilutė', { dSched: h.alu.sched - h.pvc.sched, dLine: h.alu.t - h.pvc.t });

  chk(!errs.length, 'Puslapio klaidų nėra', errs.slice(0, 3));
  await b.close(); srv.close();
  out.forEach((o) => console.log(`${o.ok ? 'OK ' : 'KLAIDA'} ${o.name}${o.ok ? '' : ' · ' + o.info}`));
  const bad = out.filter((o) => !o.ok).length;
  console.log(`\nTIKSLUMAS-LIKUTIS: ${out.length - bad}/${out.length}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
