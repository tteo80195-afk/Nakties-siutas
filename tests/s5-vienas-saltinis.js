/* S5: vieno šaltinio pataisos iš kodo inventoriaus (docs/ARCHITEKTURA-inventorius.md, D5/D7/D9/D16/D21).
   1) Langų ir durų kaina (core/openings.js): angų žiniaraštis (N.OpenSched) = sąmatos „Langai ir durys“ eilutės (N.Core.openingLines) – 3 šablonai;
      lango Uw – viena funkcija N.Core.winU: žiniaraštis, energinis naudingumas (el.windows) ir šilumos nuostoliai (Eng, EN 12831).
   2) Pakuotės – viena lentelė (N.ORDERS_DATA.packs) ir viena funkcija (N.Packs): medžiagų žiniaraščio (N.BOM, CSV) pakuočių skaičius =
      užsakymų tiekėjams (N.Orders, CSV) pakuočių skaičius kiekvienai medžiagai, kurią užsako vienas užsakymas.
   3) Stogo mediena ir plėvelė: medžiagų žiniaraščio m³ = sąmatos STK-01 m³ (N.RoofGeo.structure), plėvelė = STK-04, lotos = STK-02;
      STO normos 1 m² (gegnės ir mūrlotas, grebėstai) – tik senesniems (legacy) stogams be stogo modelio konstrukcijos.
   4) Šiltinta pamatų plokštė (PAM-02) jau su grindinio šildymo vamzdžiais: pirmo aukšto patalpoms GRI-02 neskaičiuojamas, vamzdis žiniaraštyje – vieną kartą.
   Paleidimas: node tests/s5-vienas-saltinis.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };
const TPL = ['seimos-100', 'keturslaitis-140', 'kubas-160'];

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1000);
  await pg.waitForFunction(() => window.N && N.App && N.OpenSched && N.Packs && N.Orders && N.openingLines, null, { timeout: 60000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  const core = await pg.evaluate(() => ({ lines: N.openingLines === N.Core.openingLines, cost: N.openingCost === N.Core.openingCost, u: N.Norms.U.winOf === N.Core.winU, tbl: N.Norms.U.win === N.Core.U_WIN }));
  chk(core.lines && core.cost && core.u && core.tbl, 'core/openings.js: N.Core.openingLines / openingCost / winU / U_WIN – vieninteliai; N.openingLines, N.Norms.U.winOf ir N.Norms.U.win – tik apvalkalai', core);
  const open = (id) => pg.evaluate(async (id) => { N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 500)); return N.App.p.name; }, id);

  for (const id of TPL) {
    await open(id);
    console.log(`— ${id}`);
    const r = await pg.evaluate(() => {
      const p = N.App.p, e = N.estimate(p), M = N.OpenSched.marks(p), win = (o) => N.Norms.U.winOf(o);
      // 1. kainos: kiekvienai angai ir iš viso
      const byO = {};
      // tik vienos angos eilutės (sąramų eilutė SIE-07 apima visas išorės angas – ne angos kaina)
      e.lines.forEach((l) => { const el = (l.b && l.b.el) || []; if (el.length === 1 && el[0].k === 'opening') byO[el[0].id] = (byO[el[0].id] || 0) + l.t; });
      const estOpen = Object.values(byO).reduce((a, v) => a + v, 0);
      let maxD = 0, nO = 0;
      M.list.forEach((x) => { nO++; maxD = Math.max(maxD, Math.abs(N.openingCost(x.o) - (byO[x.o.id] || 0))); });
      // 1. U: žiniaraštis, energija, šilumos nuostoliai
      const exts = [];
      N.groundLevels(p).concat(p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length)).forEach((li) => N.levelGeom(p, li).openings.forEach((x) => { if (x.o.kind === 'window' && x.wall && x.wall.ext) exts.push(x.o); }));
      const aSum = exts.reduce((s, o) => s + (o.w * o.h) / 1e4, 0), uaSum = exts.reduce((s, o) => s + ((o.w * o.h) / 1e4) * win(o), 0);
      const E = N.Norms.energy(p);
      const schedU = M.list.filter((x) => x.o.kind === 'window').every((x) => Math.abs(M.of(x.o).U - win(x.o)) < 1e-12);
      const d = N.Eng.forEstimate(p), LS = d && d.sum && d.sum.heat && d.sum.heat.loss;
      // santraukoje (lossSum) dalys suapvalintos iki 1 W, plotai – iki 0,01 m²: leistina paklaida pagal patalpų skaičių
      let hlA = 0, hlUA = 0, tolUA = 0, tolA = 0;
      (LS ? LS.rooms : []).forEach((R) => { const dT = R.ti - LS.te; hlA += R.area.win; tolA += 0.005; if (dT > 0) { hlUA += R.parts.win / dT; tolUA += 0.5 / dT; } });
      const uVals = [...new Set(exts.map((o) => win(o).toFixed(3)))];
      return { estOpen, schedTotal: M.total, maxD, nO, schedU, aSum, uaSum, eA: E.el.windows.a, eUA: E.el.windows.ua, hlA, hlUA, tolA, tolUA, uVals, nWin: exts.length };
    });
    chk(r.nO > 3 && Math.abs(r.estOpen - r.schedTotal) < 0.01 && r.maxD < 1e-6, `angų žiniaraščio suma ${r.schedTotal.toFixed(2)} € = sąmatos langų ir durų eilutės ${r.estOpen.toFixed(2)} € (${r.nO} angos, didžiausias skirtumas angai ${r.maxD.toExponential(1)} €)`, r);
    chk(r.schedU && Math.abs(r.eA - r.aSum) < 1e-6 && Math.abs(r.eUA - r.uaSum) < 1e-6, `Uw: žiniaraštis = N.Norms.U.winOf; energija Σ A·U ${r.eUA.toFixed(3)} = ${r.uaSum.toFixed(3)} W/K (${r.nWin} išorės langai, Uw ${r.uVals.join(' / ')})`, r);
    chk(r.hlUA > 0 && Math.abs(r.hlA - r.aSum) <= r.tolA + 1e-9 && Math.abs(r.hlUA - r.uaSum) <= r.tolUA + 1e-9, `Uw šilumos nuostoliuose (EN 12831): Σ A·U ${r.hlUA.toFixed(3)} = ${r.uaSum.toFixed(3)} W/K (±${r.tolUA.toFixed(3)} dėl apvalinimo santraukoje), langų plotas ${r.hlA.toFixed(2)} m²`, r);

    // 2. pakuotės
    const k = await pg.evaluate(() => {
      const p = N.App.p, e = N.App.est(), bom = N.BOM(p, e), O = N.Orders.orders(N.App), T = N.Packs.table();
      const byMat = {};
      O.list.forEach((o) => o.lines.forEach((l) => { if (!l.material) return; const m = byMat[l.material] || (byMat[l.material] = { packs: 0, orders: new Set(), codes: new Set(), labels: new Set() }); m.orders.add(o.id); m.codes.add(l.code); if (l.packs) { m.packs += l.packs; m.labels.add(l.packName.split(' – ')[0]); } }));
      const rows = [], skipped = [];
      Object.entries(byMat).forEach(([mat, m]) => {
        const br = bom.find((x) => x.name === mat);
        const from = br ? br.from.split(', ').sort().join(',') : '';
        if (!br || m.orders.size !== 1 || from !== [...m.codes].sort().join(',')) { skipped.push(mat); return; }
        rows.push({ mat, bom: br.packs, ord: m.packs, size: T[mat].size, bomStr: br.pack, label: [...m.labels][0], sameLabel: [...m.labels][0] === N.Packs.label(T[mat]) });
      });
      const csv = N.estimateCSV(p), ocsv = N.Orders.csv(N.App);
      rows.forEach((x) => { x.inCsv = csv.includes(x.bomStr); x.inOcsv = ocsv.includes(x.ord + ' × ' + x.label); });
      // R nebeturi savų pakuočių: kiekviena BOM pakuotė – iš lentelės
      const ownPacks = bom.filter((x) => x.packs != null && !T[x.name]).map((x) => x.name);
      return { rows, skipped, ownPacks };
    });
    const eq = k.rows.filter((x) => x.bom === x.ord && x.sameLabel && x.inCsv && x.inOcsv);
    chk(k.rows.length >= 2 && eq.length === k.rows.length && !k.ownPacks.length, `pakuotės: žiniaraštis (CSV) = užsakymai (CSV) ${eq.length}/${k.rows.length} medžiagų: ${k.rows.map((x) => `${x.mat} ${x.bom}=${x.ord}`).join('; ')}`, k);
  }

  // 3. stogo mediena ir plėvelė
  console.log('— stogo mediena');
  for (const id of ['seimos-100', 'keturslaitis-140', 'barn-90', 'mansarda-130']) {
    await open(id);
    const r = await pg.evaluate(() => {
      const p = N.App.p, e = N.estimate(p), bom = N.BOM(p, e);
      const sum = (code) => e.lines.filter((l) => l.id === code).reduce((a, l) => a + l.qty, 0);
      const raw = (name) => (bom.find((x) => x.name === name) || { raw: 0 }).raw;
      const RQ = N.RoofGeo.quantities(p);
      // T64: mansardinis ir drugelio stogas turi konstrukcijos modelį (RoofGeo.legacyFaces) – „legacy be modelio“ lieka tik be structure() įrašo
      return { legacy: !RQ.main && !N.RoofGeo.structure(p).roofs.some((x) => x.id === 'main'), stk1: sum('STK-01'), stk2: sum('STK-02'), stk3: sum('STK-03'), stk4: sum('STK-04'), timber: raw('Stogo mediena C24 (gegnės, briaunos, slėniai)'), lotos: raw('Lotos 25×50'), kontr: raw('Kontrlotos 25×50'), membrane: raw('Difuzinė plėvelė'), old: raw('Gegnės ir mūrlotas C24'), oldBat: raw('Grebėstai 50×32'), stoTag: e.lines.filter((l) => /^STO-0[1-3,5]/.test(l.id) && l.tag === 'stk').length };
    });
    if (!r.legacy) chk(r.stk1 > 0.5 && Math.abs(r.timber - r.stk1) < 1e-9 && Math.abs(r.lotos - r.stk2) < 1e-9 && Math.abs(r.kontr - r.stk3) < 1e-9 && Math.abs(r.membrane - r.stk4) < 1e-9 && r.old === 0 && r.oldBat === 0 && r.stoTag >= 1, `${id}: žiniaraščio mediena ${r.timber.toFixed(2)} m³ = sąmatos STK-01 ${r.stk1.toFixed(2)} m³; plėvelė ${r.membrane.toFixed(1)} = STK-04 ${r.stk4.toFixed(1)} m²; lotos ${r.lotos} = STK-02; STO normų 1 m² gegnėms ir grebėstams nebėra`, r);
    else chk(r.stk1 === 0 && r.old > 0 && r.stoTag === 0, `${id}: senesnis (legacy) stogas be konstrukcijos modelio – mediena iš STO normų 1 m² (${r.old.toFixed(2)} m³), STK eilučių nėra`, r);
  }

  // 4. PAM-02 ir grindinis šildymas
  console.log('— šiltinta pamatų plokštė ir grindinis šildymas');
  for (const id of ['seimos-100', 'dviaukstis-180']) {
    await open(id);
    const r = await pg.evaluate(() => {
      const p = N.App.p, PIPE = 'Grindinio šildymo vamzdis 16 mm';
      const run = (fnd) => {
        p.exterior.foundation = fnd; p._rev++;
        const e = N.estimate(p), g0 = N.groundLevels(p)[0], bom = N.BOM(p, e);
        const gri = (f) => e.lines.filter((l) => l.id === 'GRI-02' && f(l)).reduce((a, l) => a + l.qty, 0);
        return { g0: gri((l) => l.level === g0), up: gri((l) => l.level !== g0), pam02: e.lines.filter((l) => l.id === 'PAM-02').reduce((a, l) => a + l.qty, 0), pipe: (bom.find((x) => x.name === PIPE) || { raw: 0 }).raw, total: e.total };
      };
      const f0 = p.exterior.foundation;
      const a = run('PAM-01'), c = run('PAM-02');
      p.exterior.foundation = f0; p._rev++;
      return { a, c, floors: N.groundLevels(p).length };
    });
    chk(r.a.g0 > 10 && r.c.g0 === 0 && Math.abs(r.c.up - r.a.up) < 1e-9 && Math.abs(r.c.pipe - 6.7 * (r.c.pam02 + r.c.up)) < 1e-6, `${id} (${r.floors} aukšt.): su PAM-02 pirmo aukšto GRI-02 ${r.c.g0} m² (su PAM-01 – ${r.a.g0.toFixed(1)} m²), viršutinių aukštų ${r.c.up.toFixed(1)} m² lieka; vamzdis ${r.c.pipe.toFixed(0)} m = 6,7 × (ŠPP ${r.c.pam02} + ${r.c.up.toFixed(1)}) – vieną kartą`, r);
  }

  chk(!errs.length, 'be JS klaidų', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`S5 VIENAS ŠALTINIS: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
