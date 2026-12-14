/* V2-E4 „vienas kiekis visur“ (agentas S5): medžiagų žiniaraštis (N.BOM, CSV), užsakymai tiekėjams (N.Orders) ir rangovų paketai
   kiekius ima tik iš N.Core.takeoff (D.takeoff) per N.BOM_LINES, neperskaičiuoja. 29 šablonai:
   1) kiekviena N.BOM_LINES eilutė, kilusi iš takeoff, turi tą patį kodą ir kiekį kaip D.takeoff eilutė (ta pati tvarka), neatitikimų nėra;
   2) Σ N.BOM_LINES = sąmatos suma (±0,05 €);
   3) žiniaraščio kiekvienos medžiagos bazinis kiekis = Σ (eilutės kiekis × sąnaudos 1 vienetui × daugiklis), išskyrus du žinomus receptus
      (N.BOM_LINE_MATS): PAM-01 betonas – iš pamatų modelio (TK-106, tas pats skerspjūvis kaip pjūviuose), monolitinės plokštės (tag 'mono')
      betonas ir armatūra – iš D.slabs (TK-703: storis ir armatūra iš plokštės modelio), PAM-02 vamzdis – tik su grindiniu šildymu (T54);
      pakuotės = ⌈kiekis ÷ pakuotė⌉;
      vienetiniai gaminiai – Σ eilučių kiekių;
   4) užsakymų eilučių kiekiai = N.BOM_LINES kiekiai, užsakymų suma = sąmatos medžiagos.
   Paleidimas: node tests/v2-bom.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 900)); } };

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(800);
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.BOM_LINES && N.BOM_REC && N.Orders && N.Core.derive, null, { timeout: 60000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });

  const res = await pg.evaluate(() => {
    const out = [];
    const UNIT_RE = /^(LAN|DUR|VON|VIR|BAL|APL|INZ|ELE|LAI|STD-10|STD-14)/;
    N.TEMPLATES.forEach((t) => {
      N.App.newFromTemplate(t.id);
      const p = N.App.p, est = N.App.est(), D = N.Core.derive(p), TL = D.takeoff.lines;
      const BL = N.BOM_LINES(p, est);
      // 1) takeoff eilutės
      const fromT = BL.filter((l) => l.origin === 'takeoff');
      let seqBad = 0;
      fromT.forEach((l, i) => { const tl = TL[i]; if (!tl || tl.code !== l.id || Math.abs(tl.qty - l.qty) > 1e-12) seqBad++; });
      const mism = BL.filter((l) => l.mismatch).length;
      // 2) suma
      const sum = BL.reduce((a, l) => a + l.t, 0);
      // 3) žiniaraštis: lūkesčiai iš eilučių
      const exp = new Map();
      // receptai (ne „kiekis × norma“): PAM-01 betonas iš pamatų modelio (TK-106), PAM-02 grindinio vamzdis tik su grindiniu šildymu (T54)
      let recipes = 0, foreign = [];
      BL.forEach((l) => {
        const { rec, scale } = N.BOM_REC(l);
        if (!rec) { if (UNIT_RE.test(l.id) && !['ELE-01', 'INZ-01'].includes(l.id)) { const k = l.name + '|' + l.unit; exp.set(k, (exp.get(k) || 0) + l.qty); } return; }
        const mats = N.BOM_LINE_MATS(p, l);
        rec.forEach(([name, unit, per]) => {
          const m = mats.find((x) => x.name === name && x.unit === unit);
          if (!m) { if (!(l.id === 'PAM-02' && /vamzdis/.test(name))) foreign.push(l.id + ':' + name + ' (praleista)'); return; }
          if (Math.abs(m.norm - per * l.qty * scale) > 1e-9) foreign.push(l.id + ':' + name + ' (norma)');
          if (Math.abs(m.qty - m.norm) > 1e-9) { if ((m.rule === 'strip' && l.id === 'PAM-01') || (m.rule === 'mono' && l.tag === 'mono')) recipes++; else foreign.push(l.id + ':' + name + ' (' + m.rule + ')'); }
          const k = name + '|' + unit; exp.set(k, (exp.get(k) || 0) + m.qty);
        });
      });
      const bom = N.BOM(p, est);
      let qBad = [], pBad = [];
      bom.forEach((r) => {
        const e = exp.get(r.name + '|' + r.unit);
        if (e == null || Math.abs(e - r.raw) > 1e-6 * Math.max(1, Math.abs(e))) qBad.push([r.name, r.raw, e]);
        const pk = N.Packs.of(r.name, r.unit);
        if (pk && r.packs !== Math.ceil(r.raw / pk.size - 1e-9)) pBad.push([r.name, r.packs, r.raw, pk.size]);
      });
      const missing = [...exp.entries()].filter(([k, v]) => v > 1e-6 && !bom.some((r) => r.name + '|' + r.unit === k)).map(([k]) => k);
      // 4) užsakymai
      const O = N.Orders.orders(N.App), oq = O.list.flatMap((o) => o.lines.map((l) => [l.code, l.qty]));
      const blq = BL.filter((l) => l.m > 0.005).map((l) => [l.id, l.qty]);
      const oBad = oq.length !== blq.length || oq.some(([c, q]) => !blq.some(([c2, q2]) => c2 === c && Math.abs(q2 - q) < 1e-12));
      const oSum = O.list.reduce((a, o) => a + o.sum, 0);
      out.push({ id: t.id, recipes, foreign: foreign.slice(0, 4), nT: fromT.length, nTL: TL.length, seqBad, mism, sum, total: est.total, rows: bom.length, qBad: qBad.slice(0, 3), nQ: qBad.length, pBad: pBad.slice(0, 3), missing: missing.slice(0, 3), packed: bom.filter((r) => r.packs).length, oBad, oSum, mat: O.materials });
    });
    return out;
  });
  const r0 = res[0];
  const s1 = res.filter((r) => r.nT === r.nTL && r.nT > 50 && !r.seqBad && !r.mism);
  chk(s1.length === res.length && res.length >= 29, `N.BOM_LINES: takeoff eilutės = D.takeoff (kodas, kiekis, tvarka) ${s1.length}/${res.length} (pvz. ${r0.id}: ${r0.nT} = ${r0.nTL} eil.)`, res.filter((r) => !s1.includes(r)).slice(0, 3));
  const s2 = res.filter((r) => Math.abs(r.sum - r.total) <= 0.05);
  chk(s2.length === res.length, `Σ N.BOM_LINES = sąmatos suma ±0,05 € ${s2.length}/${res.length} (pvz. ${r0.id}: ${r0.sum.toFixed(2)} = ${r0.total.toFixed(2)} €)`, res.filter((r) => !s2.includes(r)).map((r) => [r.id, r.sum, r.total]).slice(0, 3));
  const s3 = res.filter((r) => !r.nQ && !r.pBad.length && !r.missing.length && r.packed > 5 && !r.foreign.length);
  chk(s3.length === res.length, `žiniaraštis: bazinis kiekis = Σ takeoff kiekis × sąnaudos × daugiklis (receptai – tik PAM-01 betonas iš pamatų modelio TK-106, monolitinės plokštės betonas ir armatūra iš D.slabs TK-703 ir PAM-02 vamzdis su grindiniu šildymu T54), pakuotės = ⌈kiekis ÷ pakuotė⌉ ${s3.length}/${res.length} (pvz. ${r0.id}: ${r0.rows} medžiagų, ${r0.packed} su pakuotėmis, receptų ${r0.recipes})`, res.filter((r) => !s3.includes(r)).slice(0, 3));
  const s4 = res.filter((r) => !r.oBad && Math.abs(r.oSum - r.mat) < 0.01);
  chk(s4.length === res.length, `užsakymai tiekėjams: eilučių kiekiai = N.BOM_LINES, suma = sąmatos medžiagos ${s4.length}/${res.length}`, res.filter((r) => !s4.includes(r)).slice(0, 3));
  chk(!errs.length, 'be JS klaidų', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`V2 BOM: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
