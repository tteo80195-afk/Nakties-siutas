/* TIKSLUMAS – architekto B8 ir dvigubo skaičiavimo patikra (node tests/tikslumas-dubliai.js).
   Rankiniai atsakymai:
   B8  PAM-04 („Rūsio iškasa ir grunto išvežimas“, lapas 24 €/m³) – TIK rūsio iškasai (etapas found). Reljefo žemės darbai šlaite
       (prep) ir lauko tinklų tranšėjos (mep) – APL-ZEM-01 (iškasa ir grunto išvežimas, 24 €/m³ – ta pati kaina, todėl suma nekinta).
       sklypas.json: iškasa paruošiamuosiuose = aikštelė 14,738 + po namu iki −45 cm 49,795 = 64,53 m³ (etalonas sklypas), PAM-04 – 0.
       Statybininko savas rūsio iškasos įkainis (PAM-04 50 €/m³) namo be rūsio sumos nekeičia (Δ = 0 €); namui su rūsiu
       Δ (sąmata be grafiko priedų) = rūsio iškasos tūris × (50 − 24) €; su-rusiu: 366,1 × 26 = 9 518,6 €.
   D1  Grafiko „Darbai, kurių nėra sąmatoje“ (GRF-NIE) – tik etapams be sąmatos etapų (estStages = []): K07 + K12 (karkasas) =
       0,5 + 0,5 = 1 %, M13 (mūras) = 1 % sąmatos be priedų; etapai su sąmatos etapais (K01 paruošiamieji, K11 aplinka …) priedo neturi.
   D2  Aplinka – vienas šaltinis: etapo „landscape“ eilučių tiek, kiek N.Core.site.derive (lauko daiktai neįkainojami antrą kartą
       per N.Core.itemLines); kitų etapų eilutėse nėra aplinkos kodų (APL-/AUG-/DNG-/TER-/TVR-), aplinkoje – namo PAR-/PAM-04. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const PDIR = path.join(__dirname, 'golden', 'projects');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const near = (a, b, tol) => typeof a === 'number' && Math.abs(a - b) <= tol;
const proj = (id) => JSON.parse(fs.readFileSync(path.join(PDIR, id + '.json'), 'utf8'));

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.estimate && N.Terrain && N.Core && N.Core.site, null, { timeout: 60000 });

  const r = await pg.evaluate((sk) => {
    const load = (id) => { let c = 0; const u0 = N.uid; N.uid = (pre = '') => pre + 'g' + (c++).toString(36).padStart(5, '0'); try { N.App.newFromTemplate(id); } finally { N.uid = u0; } return N.App.p; };
    const sum = (E, f) => E.lines.filter(f).reduce((s, l) => s + l.qty, 0);
    const res = { pamOutside: [], trench: [], nie: {}, land: [], foreign: [] };
    const SD = N.SCHEDULE_DATA.stages;
    N.TEMPLATES.forEach((t) => {
      const p = load(t.id), E = N.estimate(p);
      E.lines.filter((l) => l.id === 'PAM-04' && l.stage !== 'found').forEach((l) => res.pamOutside.push(t.id + ':' + l.stage));
      res.trench.push({ id: t.id, zem: sum(E, (l) => l.stage === 'mep' && l.id === 'APL-ZEM-01'), pam: sum(E, (l) => l.stage === 'mep' && l.id === 'PAM-04') });
      // D1
      const base = E.lines.filter((l) => l.stage !== 'extras').reduce((s, l) => s + l.t, 0);
      const nie = E.lines.filter((l) => l.id === 'GRF-NIE');
      const names = nie.map((l) => l.name);
      res.nie[t.id] = { base, nie: nie.reduce((s, l) => s + l.t, 0), names, mapped: nie.map((l) => (l.b && l.b.f) || '') };
      // D2
      const S = N.Core.site.derive(p, {}).lines.length, L = E.lines.filter((l) => l.stage === 'landscape').length;
      res.land.push({ id: t.id, site: S, est: L });
      E.lines.forEach((l) => {
        if (l.stage !== 'landscape' && /^(APL-(?!ZEM-01)|AUG-|DNG-|TER-|TVR-)/.test(l.id)) res.foreign.push(t.id + ' ' + l.stage + ':' + l.id);
        if (l.stage === 'landscape' && /^(PAR-0[1-5]|PAM-0[1-7])$/.test(l.id)) res.foreign.push(t.id + ' landscape:' + l.id);
      });
    });
    // B8: sklypas (šlaitas)
    N.App.setProject(N.normalize(sk), true);
    const p = N.App.p, E = N.estimate(p);
    res.sk = { zem: sum(E, (l) => l.stage === 'prep' && l.id === 'APL-ZEM-01'), pam: sum(E, (l) => l.id === 'PAM-04'), name: (E.lines.find((l) => l.stage === 'prep' && l.id === 'APL-ZEM-01') || {}).name };
    // B8: savas rūsio iškasos įkainis neturi paveikti namo be rūsio
    const P0 = Object.assign({}, N.PRICES['PAM-04']);
    const tot = (id) => { const q = load(id), E = N.estimate(q); return { t: E.lines.filter((l) => l.stage !== 'extras').reduce((s, l) => s + l.t, 0), v: sum(E, (l) => l.stage === 'found' && l.id === 'PAM-04') }; }; // sąmata be grafiko priedų
    const a1 = tot('kompaktiskas-110'), r1 = tot('su-rusiu');
    // savininko sprendimas 2026-12-20: rinka +10 % taikoma lapo / įvertinimo kainoms, bet ne statybininko saviems įkainiams (src 'own', pricebook.js)
    N.PRICES['PAM-04'] = Object.assign({}, P0, { m: 0, d: 50, src: 'own' }); N.PRICES_REV = (N.PRICES_REV || 0) + 1;
    const a2 = tot('kompaktiskas-110'), r2 = tot('su-rusiu');
    N.PRICES['PAM-04'] = P0; N.PRICES_REV++;
    res.own = { dNo: a2.t - a1.t, dBas: r2.t - r1.t, vBas: r1.v, p0: P0.m + P0.d, mk: N.Core.PriceBook.market.price };
    res.noEst = SD.filter((s) => !(s.estStages || []).length).map((s) => s.id + ':' + s.paymentShare);
    return res;
  }, proj('sklypas'));

  // B8
  chk(r.pamOutside.length === 0, 'B8: PAM-04 (rūsio iškasa) naudojamas tik etape „pamatai ir rūsys“ visuose 29 šablonuose', r.pamOutside.slice(0, 5));
  chk(r.trench.every((x) => x.pam === 0 && x.zem > 0), 'B8: lauko tinklų tranšėjų kasimas – APL-ZEM-01 (mep), ne PAM-04', r.trench.slice(0, 3));
  // savininko sprendimas 2026-12-20 (D3-B): po namu augalinį sluoksnį 0,25 m jau nuima PAR-04 → − 10,4 × 8,4 × 0,25 = 21,84 m³ (tests/etalonai/sklypas.js)
  chk(near(r.sk.zem, 42.69, 0.33) && r.sk.pam === 0, 'B8: sklypas – žemės darbai šlaite APL-ZEM-01 = 14,74 + 49,80 − 21,84 (D3-B) = 42,69 m³, PAM-04 = 0', r.sk);
  chk(near(r.own.dNo, 0, 0.005), 'B8: savas rūsio iškasos įkainis PAM-04 50 €/m³ – namo be rūsio (kompaktiskas-110) suma nekinta (Δ = 0 €; anksčiau keitėsi tranšėjų kaina)', r.own);
  chk(near(r.own.dBas, r.own.vBas * (50 - r.own.p0 * r.own.mk), 0.05), `B8: namui su rūsiu (su-rusiu) sąmata be priedų Δ = rūsio iškasa 366,1 m³ × (50 savas − 24 × ${r.own.mk} rinka) € = ${(r.own.vBas * (50 - r.own.p0 * r.own.mk)).toFixed(1)} €`, r.own);
  // D1
  chk(JSON.stringify(r.noEst) === JSON.stringify(['K07:0.5', 'K12:0.5', 'M13:1']), 'D1: grafiko etapai be sąmatos etapų – tik K07, K12, M13 (sandarumo bandymai, sertifikatas, deklaracija – sąmatoje tokių eilučių nėra)', r.noEst);
  const badNie = [];
  Object.entries(r.nie).forEach(([id, x]) => {
    const pct = x.base ? (x.nie / x.base) * 100 : 0;
    if (!(near(pct, 1, 0.001))) badNie.push(id + ' ' + pct.toFixed(3) + ' %');
    if (x.names.some((n) => /Paruošiam|Aplinka|Žemės darbai|Inžinerin|Geolog/.test(n))) badNie.push(id + ' ' + x.names.join('; '));
  });
  chk(badNie.length === 0, 'D1: GRF-NIE = 1,0 % sąmatos be priedų (K07 + K12 = 0,5 + 0,5 arba M13 = 1) visuose šablonuose; etapams su sąmatos eilutėmis priedo nėra', badNie.slice(0, 5));
  // D2
  const badLand = r.land.filter((x) => x.site !== x.est);
  chk(badLand.length === 0, 'D2: aplinkos eilutės – vienas šaltinis N.Core.site.derive (lauko daiktai neįkainojami dar kartą baldų etape)', badLand.slice(0, 3));
  chk(r.foreign.length === 0, 'D2: aplinkos kodų nėra namo etapuose, namo paruošiamųjų / pamatų kodų – aplinkoje', r.foreign.slice(0, 5));
  chk(errs.length === 0, 'Puslapyje klaidų nėra', errs.slice(0, 3));

  await b.close(); srv.close();
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'KLAIDA ') + c.name + (c.ok ? '' : ' – ' + c.info)));
  const bad = out.filter((c) => !c.ok).length;
  console.log(`TIKSLUMAS-DUBLIAI: ${out.length - bad}/${out.length}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
