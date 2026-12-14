// Mazgų sluoksnių testas: nubraižytų sluoksnių storiai = N.Layers ±1 mm. Paleisti: node tests/mazgai-sluoksniai.js [šablonai] (rezultatas – docs/reports/mazgai.md)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'); let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/`); await pg.waitForTimeout(1500);
  const tpls = (process.argv[2] || 'seimos-100,kubas-160,mansarda-130,seimos-100+karkasas,l-150+akytasis').split(',');
  const res = await pg.evaluate((tpls) => {
    const out = [];
    for (const t of tpls) {
      const [id, v] = t.split('+'); const tp = N.TEMPLATES.find((x) => x.id === id); const p = N.normalize(tp.build());
      if (v === 'karkasas') Object.assign(p.exterior, { structure: 'SIE-04', foundation: 'PAM-02', slabType: 'PER-02', insType: 'wool', insWall: 25, facade: 'fac-wood-natural' }), Object.assign(p.roof, { cover: 'roof-seam-graphite' });
      if (v === 'akytasis') Object.assign(p.exterior, { structure: 'SIE-02', foundation: 'PAM-03', insWall: 15, insRoof: 40, insFloor: 20 });
      const lv = p.levels.map((l) => l.idx);
      for (const k of N.Details.list(p)) {
        const r = N.Drawings.kinds.det.build(p, k, 10);
        const prims = r.out.a.filter((e) => e.meta);
        for (const [a, L] of Object.entries(r.info.layers)) {
          // sluoksnių sąrašas turi sutapti su N.Layers (bet kuriam aukštui)
          const fromModel = lv.some((li) => JSON.stringify(N.Layers[a](p, li)) === JSON.stringify(L));
          L.forEach((l, i) => {
            if (l.k === 'mem') return;
            const ps = prims.filter((e) => e.meta.a === a && e.meta.i === i);
            let th = null;
            ps.forEach((e) => { const pr = e.pts.map((q) => q[0] * e.meta.n[0] + q[1] * e.meta.n[1]); const d = Math.max(...pr) - Math.min(...pr); th = th == null ? d : Math.max(th, d); });
            out.push({ t, k, a, i: i + 1, n: l.n, exp: l.t * 10, got: th == null ? null : +(th * 10).toFixed(2), ok: th != null && Math.abs(th - l.t) * 10 <= 1, fromModel });
          });
        }
      }
    }
    return out;
  }, tpls);
  const bad = res.filter((x) => !x.ok || !x.fromModel);
  let md = '# Mazgų sluoksnių patikra\n\nData: ' + new Date().toISOString().slice(0, 10) + '. Testas: `node tests/mazgai-sluoksniai.js` (Playwright + Chromium).\n\n';
  md += 'Kiekvienam mazgui (M-1…M-5) nubraižyti sluoksnių daugiakampiai matuojami statmenai sluoksniui (projekcija į sluoksnio normalę) ir lyginami su projekto konstrukcijos sluoksniais `N.Layers` (siena, grindys ant grunto, perdanga, stogas – iš `N.insulOf`, konstrukcijos, fasado, pamatų, perdangos ir stogo tipų). Leistinas nuokrypis ±1 mm. Plėvelės (0 mm) braižomos linija ir netikrinamos. Stulpelis „N.Layers“ – ar mazgo sluoksnių sąrašas tiksliai sutampa su `N.Layers` rezultatu.\n\n';
  md += `**Rezultatas: ${res.length - bad.length} / ${res.length} sluoksnių sutampa, klaidų ${bad.length}.**\n\n`;
  for (const t of tpls) {
    md += `## ${t}\n\n| Mazgas | Konstrukcija | Nr. | Sluoksnis | Turi būti, mm | Nubraižyta, mm | N.Layers | ✓ |\n|---|---|---|---|---|---|---|---|\n`;
    res.filter((x) => x.t === t).forEach((x) => { md += `| ${x.k} | ${x.a} | ${x.i} | ${x.n} | ${x.exp.toFixed(1)} | ${x.got == null ? '—' : x.got.toFixed(1)} | ${x.fromModel ? 'taip' : 'NE'} | ${x.ok && x.fromModel ? '✓' : '✗'} |\n`; });
    md += '\n';
  }
  md += '## Pastabos\n\n';
  md += '- Variantai: `seimos-100+karkasas` – medinis karkasas (SIE-04), šiltinta pamatų plokštė (PAM-02), medinė perdanga (PER-02), akmens vata 250 mm, medinė dailylentė, falcinė skarda; `l-150+akytasis` – akytasis betonas (SIE-02), poliniai pamatai (PAM-03), šiltinimas: siena 150, stogas 400, grindys 200 mm. Taip patikrintos visos sluoksnių šakos.\n';
  md += '- Šiltinimo storiai ir rūšys imami iš `N.insulOf(p)` – to paties šaltinio, iš kurio skaičiuojama sąmata ir U vertės (`N.Norms.energy`). Pakeitus šiltinimą, mazgai persipiešia.\n';
  md += '- Plane išorinė siena braižoma `settings.extWall` storio (numatyta 400 mm), o pagal sluoksnius ji storesnė (pvz. 475 mm: tinkas 10 + EPS 200 + blokeliai 250 + tinkas 15). Mazgo lape tai pažymima („plane braižoma 400 mm – tikslinti“). Planų sienų storio nekeičiau – tai kitų modulių (3D, plotų) sritis.\n';
  md += '- Mastelis: A3 brėžinių lape ir A3 PDF – 1:10 (M-3 mansardai taip pat 1:10); A4 PDF lape mazgas netelpa 1:10, todėl 1:15–1:20.\n\n';
  fs.mkdirSync(path.join(__dirname, '..', 'docs', 'reports'), { recursive: true });
  if (process.argv[3] !== 'nowrite') fs.writeFileSync(path.join(__dirname, '..', 'docs', 'reports', 'mazgai.md'), md);
  console.log('checked', res.length, 'bad', bad.length); bad.slice(0, 20).forEach((x) => console.log(JSON.stringify(x)));
  console.log(errs.length ? errs.join('\n') : 'NO ERRORS');
  await b.close(); srv.close();
})();
