/* K, 2026-12-23: SĄMATOS PILNUMAS pagal KRITIKO ataskaitą (docs/kritika/kritika-2125.md): S3 – garažo lubos ir „betono“ grindys kainuojamos (NAM-LGA-01, NAM-GRB-01, 3 lygiai); S4 – angokraščiai (SAP-10), fasado pastoliai (PAR-09),
   atliekų išvežimas (PAR-10), galutinis valymas (PAR-11); S5 – cementinis tinkas / gruntas po plytelėmis, hidroizoliacija dušo zonoje iki 2 m; S9 – lietvamzdžių metrai atskirai (STD-27); S12 – virtuvės priešsienis (NAM-PRI-01).
   Pagrindinė patikra (su KOKYBE): KIEKVIENAM kambariui (visi šablonai) – grindų, sienų ir lubų eilutė > 0 €. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Kitchen && N.Core.KItems, null, { timeout: 60000 });
  const R = await pg.evaluate(() => {
    const out = { rooms: 0, miss: [], tpl: 0, codes: {}, lv: {} };
    const wet = (r) => (N.ROOM_TYPES[r.type] || {}).wet;
    N.TEMPLATES.forEach((t) => {
      const p = N.normalize(t.build()); const e = N.estimate(p); out.tpl++;
      const by = {}; e.lines.forEach((l) => { out.codes[l.id] = (out.codes[l.id] || 0) + 1; if (l.stage !== 'interior' || !l.b || !l.b.el) return; l.b.el.forEach((x) => { if (x.k !== 'room') return; const o = (by[x.id] = by[x.id] || { f: 0, w: 0, c: 0 }), id = l.id; if (/^NAM-GRB/.test(id) || (/^GRI-/.test(id) && !/^GRI-0[129]$/.test(id))) o.f += l.t; else if (/^LUB|^NAM-LGA/.test(id)) o.c += l.t; else if (/^(SAP|VON|TAP|PAN)/.test(id) && !/^(SAP-01|SAP-11|SAP-12|VON-07)$/.test(id)) o.w += l.t; }); });
      p.rooms.forEach((r) => { if ((N.isOutdoor && N.isOutdoor(r)) || (N.isSpace && N.isSpace(r))) return; out.rooms++; const o = by[r.id] || { f: 0, w: 0, c: 0 }; ['f', 'w', 'c'].forEach((k) => { if (!(o[k] > 0)) out.miss.push(t.id + ':' + (r.name || r.type) + ':' + k); }); });
    });
    // virtuvės priešsienis
    const p2 = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build()), K = N.Kitchen, r2 = p2.rooms.filter((q) => K.eligible(p2, q))[0]; K.generate(p2, r2, { auto: true });
    const pw = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build()), wallQ = (e) => e.lines.filter((l) => l.stage === 'interior' && /^SAP-02$/.test(l.id) && l.name.indexOf(' – ' + r2.name) > 0).reduce((a3, l) => a3 + l.qty, 0), w0 = wallQ(N.estimate(pw));
    const e2 = N.estimate(p2), tops = p2.items.filter((i) => i.kg === r2.id && i.km === 'top' && i.kr !== 'i'), len = tops.reduce((a, i) => a + i.len, 0), pri = e2.lines.filter((l) => /^NAM-PRI-01/.test(l.id));
    out.wall = [w0, wallQ(e2)]; out.pri = { len, qty: pri.reduce((a, l) => a + l.qty, 0), n: pri.length, id: pri[0] && pri[0].id };
    ['eco', 'opt', 'prem'].forEach((lv) => { p2.ui = Object.assign({}, p2.ui, { quality: lv }); const e = N.estimate(p2), S = { eco: 'E', opt: 'O', prem: 'P' }[lv]; out.lv[lv] = { pri: e.lines.filter((l) => l.id === 'NAM-PRI-01-' + S).reduce((a, l) => a + l.t, 0) }; });
    // garažo lygiai ir kt.
    const p3 = N.normalize(N.TEMPLATES.find((t) => t.id === 'su-garazu-120').build());
    ['eco', 'opt', 'prem'].forEach((lv) => { p3.ui = Object.assign({}, p3.ui, { quality: lv }); const e = N.estimate(p3), S = { eco: 'E', opt: 'O', prem: 'P' }[lv], sum = (id) => e.lines.filter((l) => l.id === id + '-' + S).reduce((a, l) => a + l.t, 0); out.lv[lv].grb = sum('NAM-GRB-01'); out.lv[lv].lga = sum('NAM-LGA-01'); });
    p3.ui = Object.assign({}, p3.ui, { quality: 'opt' }); const e3 = N.estimate(p3), ln = (c) => e3.lines.filter((l) => l.id === c);
    out.g = { rev: ln('SAP-10').reduce((a, l) => a + l.qty, 0), pasto: ln('PAR-09').reduce((a, l) => a + l.qty, 0), at: ln('PAR-10').reduce((a, l) => a + l.qty, 0), val: ln('PAR-11').reduce((a, l) => a + l.qty, 0), pipe: ln('STD-27').reduce((a, l) => a + l.qty, 0), gut: ln('STD-09').reduce((a, l) => a + l.qty, 0), dus: ln('VON-07').reduce((a, l) => a + l.qty, 0), tin: ln('SAP-11').reduce((a, l) => a + l.qty, 0), gr: ln('SAP-12').reduce((a, l) => a + l.qty, 0), pipes23: ln('STD-23').reduce((a, l) => a + l.qty, 0), gross: N.Core.areas(p3).bendr };
    out.win = p3.openings.filter((o) => o.kind === 'window').length;
    return out;
  });
  console.log('Sąmatos pilnumas');
  chk(R.rooms > 300 && R.miss.length === 0, `kiekvienam iš ${R.rooms} kambarių (${R.tpl} šablonų) – grindų, sienų ir lubų eilutė > 0 €${R.miss.length ? ': trūksta ' + R.miss.slice(0, 8).join(', ') : ''}`, R.miss.slice(0, 12));
  chk(R.lv.eco.grb > 0 && R.lv.eco.grb < R.lv.opt.grb && R.lv.opt.grb < R.lv.prem.grb, `betoninių grindų apdaila E < O < P (${Math.round(R.lv.eco.grb)} < ${Math.round(R.lv.opt.grb)} < ${Math.round(R.lv.prem.grb)} €)`);
  chk(R.lv.eco.lga > 0 && R.lv.eco.lga <= R.lv.opt.lga && R.lv.opt.lga < R.lv.prem.lga, `garažo lubos E ≤ O < P (${Math.round(R.lv.eco.lga)} ≤ ${Math.round(R.lv.opt.lga)} < ${Math.round(R.lv.prem.lga)} €; E virš gyvenamo aukšto pakeliamas į EI30)`);
  const g = R.g;
  chk(g.rev > 20 && g.rev < 200 && R.win >= 5, `angokraščiai ${g.rev.toFixed(1)} m (${R.win} langų + išorinės durys, ~5 m langui)`, g);
  chk(g.pasto > 50 && g.at > 0 && Math.abs(g.at - g.val) < 0.5 && g.at > g.gross * 0.9, `pastoliai ${g.pasto.toFixed(0)} m² fasado; atliekos ir valymas ${g.at.toFixed(0)} m² grindų`, g);
  chk(g.pipe > 5 && g.gut > 5 && Math.abs(g.pipe / g.pipes23 - Math.round(g.pipe / g.pipes23 * 10) / 10) < 1.5 && g.pipe / g.pipes23 > 3, `lietvamzdžių metrai atskirai nuo latakų: ${g.pipe.toFixed(1)} m (${g.pipes23} vnt.) ir ${g.gut.toFixed(1)} m latakų`, g);
  chk(g.dus > 0 && g.tin > 0 && g.gr > 0, `plytelių pagrindas: cementinis tinkas ${g.tin.toFixed(1)} m², gruntas ${g.gr.toFixed(1)} m²; dušo zonos hidroizoliacija iki 2 m ${g.dus.toFixed(1)} m²`, g);
  chk(R.pri.n >= 1 && Math.abs(R.pri.qty - R.pri.len / 100 * 0.6) < 0.1 && R.pri.id === 'NAM-PRI-01-O', `virtuvės priešsienis ${R.pri.qty.toFixed(1)} m² = ${(R.pri.len / 100).toFixed(1)} m stalviršio × 0,6 m`, R.pri);
  chk(R.wall[1] < R.wall[0] && Math.abs((R.wall[0] - R.wall[1]) - R.pri.len / 100 * 0.6) < 0.2, `virtuvės sienų dažų plotas sumažėja priešsienio plotu (${R.wall[0].toFixed(1)} → ${R.wall[1].toFixed(1)} m²)`, R.wall);
  chk(R.lv.eco.pri > 0 && R.lv.eco.pri < R.lv.opt.pri && R.lv.opt.pri < R.lv.prem.pri, `priešsienis E < O < P (${Math.round(R.lv.eco.pri)} < ${Math.round(R.lv.opt.pri)} < ${Math.round(R.lv.prem.pri)} €)`);
  chk(errs.length === 0, 'be JS klaidų', errs);
  console.log(`KAINOS PILNUMAS: ${bad ? 'KRENTA' : 'OK'} ${ok}/${ok + bad}`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
