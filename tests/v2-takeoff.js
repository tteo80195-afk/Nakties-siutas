/* V2-E4 (agentas S5): konstrukcinių dalių kiekių ištrauka core/takeoff.js (N.Core.takeoff) – sąmata ją tik įkainoja.
   29 šablonai:
   1) Σ N.Core.takeoff(p) eilučių, įkainotų per N.Core.PriceBook (ta pati formulė kaip estimate.js add), = Σ atitinkamų sąmatos eilučių,
      kiekviena takeoff eilutė sąmatoje yra (etapas, kodas, kiekis, pavadinimas, suma), ir sąmatos suma = takeoff dalis + likusios eilutės;
   2) sąmatos konstrukcinių etapų (pamatai, sienos ir perdangos, stogas, fasadas) eilutės – tik iš takeoff (išskyrus stogo langus ir angų eilutes, pvz. išorinės palangės LAN-08);
   3) kiekviena takeoff eilutė su pagrindimu (basis.f) – tas pats tekstas sąmatos eilutėje (GRK-13).
   4) sąmatos sumos kilmė: N.Core.takeoff + angos (core/openings.js) + baldai (core/takeoff-items.js) + aplinka (core/site.js) + priedai
      (core/price-summary.js) – siekis 100 % (ne core eilučių dalis < 0,01 %);
   + namas su rūsiu ir PAM-03: polių nėra (sąmatoje, N.Core.piles, pamatų plane).
   Paleidimas: node tests/v2-takeoff.js   (serveris listen(0)) */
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
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Core && N.Core.takeoff && N.Core.PriceBook, null, { timeout: 60000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });

  const res = await pg.evaluate(() => {
    const PB = N.Core.PriceBook;
    const price = (l) => {
      const pr = PB.get(l.code) || PB.missing(l.code, l.name);
      const mult = l.mult == null ? 1 : l.mult;
      const extra = pr.src === 'missing' ? 0 : (l.add || 0) * l.qty;
      return pr.m * mult * l.qty + pr.d * mult * l.qty + extra;
    };
    const ROOFWIN = new Set(Object.values(N.ROOF_WIN || {}).map((x) => x.price));
    const STRUCT = new Set(['found', 'shell', 'roof', 'facade']);
    const out = [];
    N.TEMPLATES.forEach((t) => {
      N.App.newFromTemplate(t.id);
      const p = N.App.p, e = N.estimate(p), T = N.Core.takeoff(p);
      const key = (l, code) => [l.stage, code, (+l.qty).toFixed(6), l.name || ''].join('|');
      const pool = new Map();
      e.lines.forEach((l, i) => { const k = key(l, l.id); (pool.get(k) || pool.set(k, []).get(k)).push(i); });
      const used = new Set(); let tkSum = 0, estSum = 0, miss = [], diff = [], basisBad = [];
      T.forEach((l) => {
        const k = [l.stage, l.code, (+l.qty).toFixed(6), (l.opts && l.opts.name) || ''].join('|');
        // sąmatos eilutės pavadinimas – opts.name arba kainyno pavadinimas
        let idx = (pool.get(k) || []).find((i) => !used.has(i));
        if (idx == null) idx = e.lines.findIndex((x, i) => !used.has(i) && x.stage === l.stage && x.id === l.code && Math.abs(x.qty - l.qty) < 1e-9 && (!l.name || x.name === l.name));
        if (idx == null || idx < 0) { miss.push(k); return; }
        used.add(idx);
        const E = e.lines[idx], v = price(l);
        tkSum += v; estSum += E.t;
        if (Math.abs(v - E.t) > 1e-6) diff.push([k, v, E.t]);
        if (l.basis && (!E.b || E.b.f !== l.basis.f)) basisBad.push(k);
      });
      const rest = e.lines.reduce((s, l, i) => s + (used.has(i) ? 0 : l.t), 0);
      const fromOpening = (l) => !!(l.b && l.b.el && l.b.el.length === 1 && l.b.el[0].k === 'opening'); // angų eilutės (core/openings.js), pvz. LAN-08 – etape „facade“
      const foreign = e.lines.filter((l, i) => !used.has(i) && STRUCT.has(l.stage) && !ROOFWIN.has(l.id) && !fromOpening(l)).map((l) => l.stage + ':' + l.id);
      // core modulių dalis sąmatos sumoje: likusios eilutės sutapdinamos su core/openings.js, core/takeoff-items.js, core/site.js ir priedais (core/price-summary.js)
      const k6 = (st, id, q) => [st, id, (+q).toFixed(6)].join('|');
      const cand = { openings: [], items: [], site: [] };
      const TX = N.Core.takeoff.ctx(p);
      TX.allLevels.forEach((li) => TX.geo[li].openings.forEach(({ o }) => N.Core.openingLines(o).forEach((x) => cand.openings.push(k6(x.stage, x.id, x.qty)))));
      if (N.Core.itemLines) p.items.forEach((it) => N.Core.itemLines(p, it).forEach((x) => cand.items.push(k6(x.stage, x.id, x.qty))));
      if (N.Core.site && N.Core.site.derive) N.Core.site.derive(p, { foot0: TX.foot0, built: TX.totalGross > 0 }).lines.forEach((x) => cand.site.push(k6('landscape', x.code, x.qty)));
      const share = { takeoff: tkSum, openings: 0, items: 0, site: 0, extras: 0, other: 0 }, other = [];
      e.lines.forEach((l, i) => {
        if (used.has(i)) return;
        if (l.stage === 'extras') { share.extras += l.t; return; }
        const k = k6(l.stage, l.id, l.qty);
        const src = ['openings', 'items', 'site'].find((s) => { const j = cand[s].indexOf(k); if (j >= 0) { cand[s].splice(j, 1); return true; } return false; });
        if (src) share[src] += l.t; else { share.other += l.t; other.push(l.stage + ':' + l.id); }
      });
      out.push({ id: t.id, share, other: other.slice(0, 6), n: T.length, tkSum, estSum, total: e.total, sub: e.base ? e.base.total : null, rest, sumAll: tkSum + rest, miss: miss.slice(0, 3), nMiss: miss.length, diff: diff.slice(0, 3), foreign: foreign.slice(0, 5), basisBad: basisBad.slice(0, 3), withBasis: T.filter((l) => l.basis).length });
    });
    return out;
  });
  const okT = res.filter((r) => r.n > 10 && !r.nMiss && !r.diff.length && Math.abs(r.tkSum - r.estSum) < 0.01 && Math.abs(r.sumAll - r.total) < 0.01);
  chk(okT.length === res.length && res.length >= 29, `Σ įkainotų takeoff eilučių = sąmatos eilutės ${okT.length}/${res.length} šablonų (pvz. ${res[0].id}: ${res[0].n} eil., ${res[0].tkSum.toFixed(2)} € = ${res[0].estSum.toFixed(2)} €; sąmata ${res[0].total.toFixed(2)} € = takeoff + kitos ${res[0].rest.toFixed(2)} €)`, res.filter((r) => !okT.includes(r)).slice(0, 3));
  const noForeign = res.filter((r) => !r.foreign.length);
  chk(noForeign.length === res.length, `konstrukcinių etapų sąmatos eilutės – tik iš N.Core.takeoff (be stogo langų ir angų eilučių core/openings.js): ${noForeign.length}/${res.length}`, res.filter((r) => r.foreign.length).slice(0, 3));
  // core modulių dalis: N.Core.takeoff + angos (core/openings.js), baldai (core/takeoff-items.js), aplinka (core/site.js), priedai (core/price-summary.js)
  const tot = res.reduce((a, r) => a + r.total, 0), S = {};
  ['takeoff', 'openings', 'items', 'site', 'extras', 'other'].forEach((k) => (S[k] = res.reduce((a, r) => a + r.share[k], 0)));
  const pc = (v) => ((v / tot) * 100).toFixed(2).replace('.', ',') + ' %';
  console.log(`    sąmatos sumos kilmė (29 šablonai): N.Core.takeoff ${pc(S.takeoff)}, angos ${pc(S.openings)}, baldai ${pc(S.items)}, aplinka ${pc(S.site)}, priedai ${pc(S.extras)}, ne core ${pc(S.other)}`);
  const minCore = Math.min(...res.map((r) => 1 - r.share.other / r.total));
  chk(S.other / tot < 1e-4 && minCore > 0.999, `iš core modulių – ${pc(tot - S.other)} sąmatos sumos (mažiausiai viename šablone ${(minCore * 100).toFixed(2).replace('.', ',')} %)`, res.filter((r) => r.other.length).map((r) => [r.id, r.share.other, r.other]).slice(0, 4));
  const bOK = res.filter((r) => !r.basisBad.length);
  chk(bOK.length === res.length && res.every((r) => r.withBasis > 5), `pagrindimas (GRK-13) takeoff eilutėse = sąmatos eilutėse: ${bOK.length}/${res.length} (pvz. ${res[0].withBasis} eil. su pagrindimu)`, res.filter((r) => r.basisBad.length).slice(0, 3));

  // namas su rūsiu: polių nėra
  const bs = await pg.evaluate(() => {
    const t = N.TEMPLATES.find((x) => x.id === 'su-rusiu'); if (!t) return null;
    N.App.newFromTemplate(t.id); const p = N.App.p; p.exterior.foundation = 'PAM-03'; N.App.commit();
    const e = N.estimate(p);
    return { pam03: e.lines.filter((l) => l.id === 'PAM-03').length, piles: N.Core.piles(p).list.length, basement: N.Core.piles(p).basement, plan: N.Drawings.contentSVG(p, 'found', 0).info.piles, pam05: e.lines.filter((l) => l.id === 'PAM-05').length };
  });
  chk(bs && bs.basement && bs.pam03 === 0 && bs.piles === 0 && !bs.plan && bs.pam05 > 0, `namas su rūsiu + PAM-03: polių sąmatoje ${bs && bs.pam03}, N.Core.piles ${bs && bs.piles}, pamatų plane ${bs && (bs.plan || 0)}; pamatai – rūsio sienos (PAM-05)`, bs);

  chk(!errs.length, 'be JS klaidų', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`V2 TAKEOFF: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
