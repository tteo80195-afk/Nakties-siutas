// Elektros planas = sąmata (agentas E, SCN-09 radinys „sąmatoje viena rozetė daugiau nei plane“): visiems šablonams kiekvienai
// elektros pozicijai – kiek simbolių plane, tiek vienetų sąmatoje (Eng.quantities). Plano simboliai: automatiniai ir rankiniai
// inžinerijos taškai (p.eng.elec) ir kataloge įdėti elektros daiktai (rozetė, jungiklis, šviestuvas). Dviguba rozetė ar ×4 blokas –
// vienas simbolis ir vienas vienetas (kaina – daugikliu). LED juosta – metrais (tikrinamas ilgis). Taip pat – po rankinio pakeitimo
// (pridėta rozetė, ištrintas jungiklis) skaičiai sutampa.
// Naudojimas: node tests/elektra-samata.js [šablonai]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  const only = process.argv[2] ? process.argv[2].split(',') : null;
  const rows = await pg.evaluate((only) => {
    const E = N.Eng;
    // kuriai sąmatos eilutei priklauso plano simbolis (raktas – pavadinimas)
    const lineOf = (q) => {
      if (q.t === 'panel') return null;
      if (q.t === 'ded') return 'Galios išvadai prietaisams (kaitlentė, orkaitė, SM ir kt.)';
      const pr = E.priceOf(q);
      if (pr) return q.t === 'strip' ? null : pr[3];
      if (q.t !== 'socket') return null;
      const n = q.n || 1;
      return n === 1 ? 'Rozetės viengubos' : n === 2 ? 'Rozetės dvigubos' : `Rozetės: blokai po ${n} lizdus`;
    };
    const check = (p, tag) => {
      const d = E.forEstimate(p), Q = E.quantities(p);
      const plan = {};
      (d.elec || []).forEach((q) => { const k = lineOf(q); if (k) plan[k] = (plan[k] || 0) + 1; });
      p.items.forEach((it) => { const c = N.ITEMS[it.cat] || {}; const k = c.price === 'ELE-02' ? 'Rozetės viengubos' : c.price === 'ELE-03' ? 'Jungikliai' : c.price === 'ELE-04' ? ((c.mult || 1) === 1 ? 'Šviestuvai' : 'Šviestuvai: ' + c.name.toLowerCase()) : null; if (k) plan[k] = (plan[k] || 0) + 1; });
      const est = {};
      Q.lines.forEach((l) => { if (plan[l.name] != null || /^(ELE-0[234]|ELE-2[13]|ELE-4[7]|ELE-5[0-9]|ELE-6[0-5])$/.test(l.id)) est[l.name] = (est[l.name] || 0) + l.qty; });
      const keys = [...new Set(Object.keys(plan).concat(Object.keys(est)))].filter((k) => !/Tinklo|spinta|kabel/i.test(k));
      const bad = keys.filter((k) => (plan[k] || 0) !== (est[k] || 0)).map((k) => `${k}: plane ${plan[k] || 0}, sąmatoje ${est[k] || 0}`);
      const stripL = (d.elec || []).filter((q) => q.t === 'strip').reduce((s, q) => s + Math.max(0.5, (q.len || 300) / 100), 0);
      const stripE = Q.lines.filter((l) => l.id === 'ELE-51').reduce((s, l) => s + l.qty, 0);
      if (Math.abs(stripL - stripE) > 0.11) bad.push(`LED juostos: plane ${stripL.toFixed(1)} m, sąmatoje ${stripE} m`);
      // tai, ką mato vartotojas: pilna sąmata (N.estimate) – visos rozečių eilutės kartu = rozečių simbolių plane (SCN-09)
      p._rev = (p._rev || 0) + 1;
      const S = N.estimate(p);
      const sockPlan = (d.elec || []).filter((q) => q.t === 'socket').length + p.items.filter((it) => (N.ITEMS[it.cat] || {}).price === 'ELE-02').length;
      const sockEst = S.lines.filter((l) => /^Rozet/i.test(l.name)).reduce((s, l) => s + l.qty, 0);
      if (sockPlan !== sockEst) bad.push(`N.estimate rozetės: plane ${sockPlan}, sąmatoje ${sockEst}`);
      return { tag, keys: keys.length, sock: sockPlan, bad };
    };
    const out = [];
    N.TEMPLATES.filter((t) => !only || only.includes(t.id)).forEach((t) => {
      const p = N.normalize(t.build()); p._rev = 1;
      p.eng = E.generate(p);
      const r = check(p, t.id);
      // rankiniai pakeitimai: pridėta dviguba rozetė ir vienguba IP44, ištrintas vienas jungiklis
      const R = p.rooms.find((x) => x.level === 0);
      if (R) {
        const c = N.G.centroid(R.pts);
        p.eng.elec.push({ id: 'tst1', k: 'pt', t: 'socket', n: 2, z: 30, level: 0, x: c[0], y: c[1], room: R.id, user: true });
        p.eng.elec.push({ id: 'tst2', k: 'pt', t: 'socket', n: 1, ip: true, z: 30, level: 0, x: c[0] + 20, y: c[1], room: R.id, user: true });
        const sw = p.eng.elec.find((q) => q.t === 'switch');
        if (sw) E.remove(p, sw.id);
      }
      const r2 = check(p, t.id + ' po pakeitimų');
      r.bad = r.bad.concat(r2.bad.map((x) => 'po pakeitimų – ' + x));
      out.push(r);
    });
    return out;
  }, only);
  let fails = 0;
  rows.forEach((r) => { console.log(`${r.bad.length ? 'FAIL' : 'OK  '} ${r.tag}: ${r.keys} pozicijų, rozečių ${r.sock}${r.bad.length ? ' – ' + r.bad.slice(0, 4).join(' | ') : ''}`); if (r.bad.length) fails++; });
  if (errs.length) { console.log('KONSOLĖS KLAIDOS: ' + errs.slice(0, 3).join(' | ')); fails++; }
  console.log(fails ? `ELEKTRA = SĄMATA: KLAIDA (${fails} iš ${rows.length})` : `ELEKTRA = SĄMATA OK (${rows.length}/${rows.length} šablonų: kiekvienos elektros pozicijos simbolių plane = vienetų sąmatoje, taip pat po rankinių pakeitimų)`);
  await b.close(); srv.close();
  process.exit(fails ? 1 : 0);
})();
