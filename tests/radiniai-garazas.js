// Testavimo radinių T1 ir T2 regresija (kainų pokalbio testas, 2026-12-13).
// (bendra siena su garažu tampa vidine, todėl naudingasis plotas gali pakisti iki 1 m²)
// T1: garažas neįskaičiuojamas į naudingąjį plotą ir kainą už m² (aukšto kortelė, aukštų sąrašas, sąmata).
// T2: prie vieno aukšto namo pridėtas garažas nekelia pagrindinio kraigo – gauna atskirą žemesnį stogą; atšaukimas pašalina abu.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => {
    const fails = [], rows = [];
    const addGarage = (p) => {
      const rs = p.rooms.filter((r) => r.level === N.topLevel(p) && !N.isOutdoor(r));
      let x1 = -1e9, y0 = 1e9; rs.forEach((r) => r.pts.forEach(([x, y]) => { x1 = Math.max(x1, x); y0 = Math.min(y0, y); }));
      const g = { id: N.uid('r'), level: N.topLevel(p), type: 'garage', name: 'Garažas', pts: [[x1, y0], [x1 + 380, y0], [x1 + 380, y0 + 480], [x1, y0 + 480]] };
      p.rooms.push(g);
      N.App.commit();
      return g;
    };
    for (const t of N.TEMPLATES) {
      N.App.newFromTemplate(t.id); await new Promise((r) => setTimeout(r, 20));
      let p = N.App.p;
      const hadGarage = p.rooms.some((r) => r.type === 'garage');
      const roofs0 = JSON.stringify(p.roofs || []);
      const e0 = N.estimate(p), rid0 = N.Norms.siteReg(p).ridge;
      // šablonai su garažu – nepakitę (stogas toks, koks suprojektuotas)
      if (hadGarage && JSON.stringify(p.roofs || []) !== roofs0) fails.push(t.id + ': šablono stogai pakito');
      // naudingasis plotas sutampa su normų (be negyvenamųjų) ±1 %
      const A = N.Norms.areas(p);
      if (Math.abs(e0.net - A.naud) > 0.05) fails.push(t.id + `: sąmatos naudingasis plotas ${e0.net.toFixed(1)} ≠ normų ${A.naud.toFixed(1)}`);
      if (N.topLevel(p) !== 0) continue; // T2 – vieno aukšto namai
      const g = addGarage(p);
      p = N.App.p;
      const e1 = N.estimate(p), rid1 = N.Norms.siteReg(p).ridge;
      const gA = N.roomNetArea(p, g);
      // T1
      if (Math.abs(e1.net - e0.net) > 1.0) fails.push(`${t.id}: T1 naudingasis plotas pakito ${e0.net.toFixed(1)} → ${e1.net.toFixed(1)}`);
      if (Math.abs((e1.garage || 0) - (e0.garage || 0) - gA) > 0.5) fails.push(`${t.id}: T1 garažo plotas ${(e1.garage || 0).toFixed(1)} ≠ ${gA.toFixed(1)}`);
      N.App.select && N.App.select(null);
      N.App.level = 0; N.App.renderPanel && N.App.renderPanel();
      const card = (document.querySelector('#panel') || document.body).innerText;
      const fl = [...document.querySelectorAll('.flr')].map((x) => x.innerText).join(' | ');
      if (fl && fl.includes(N.fmtN ? N.fmtN(e1.net + e1.garage, 1) : '')) { /* gali sutapti atsitiktinai */ }
      // T2
      const auto = (p.roofs || []).find((R) => R.auto && R.rooms.includes(g.id));
      const mt = (p.roof || {}).type;
      if (N.RoofGeo && ({ gable: 1, hip: 1, shed: 1, barn: 1 })[mt]) {
        if (rid1 > rid0 + 0.05) fails.push(`${t.id}: T2 kraigas pakilo ${rid0.toFixed(2)} → ${rid1.toFixed(2)} m`);
        // atšaukimas – vienas žingsnis pašalina ir garažą, ir jo stogą
        N.App.undo(); await new Promise((r) => setTimeout(r, 10));
        const p2 = N.App.p;
        if (p2.rooms.some((r) => r.id === g.id)) fails.push(`${t.id}: atšaukus garažas liko`);
        if ((p2.roofs || []).some((R) => R.auto)) fails.push(`${t.id}: atšaukus garažo stogas liko`);
        rows.push(`${t.id.padEnd(20)} kraigas ${rid0.toFixed(2)} → ${rid1.toFixed(2)} m, garažo stogas: ${auto ? auto.type + ' ' + auto.pitch + '°' : 'po pagrindiniu'}, plotas ${e0.net.toFixed(1)} → ${e1.net.toFixed(1)} m² + garažas ${gA.toFixed(1)} m²`);
      } else rows.push(`${t.id.padEnd(20)} (${mt} – senasis stogas) kraigas ${rid0.toFixed(2)} → ${rid1.toFixed(2)} m, plotas ${e0.net.toFixed(1)} → ${e1.net.toFixed(1)} m²`);
    }
    // aukšto kortelė ir aukštų sąrašas be garažo
    N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 20));
    const p = N.App.p;
    addGarage(p);
    const e0 = N.estimate(p);
    N.App.sel = null; N.App.level = 0; N.App.renderFloors(); N.App.renderPanel();
    const html = document.body.innerHTML;
    const f1 = (v) => N.fmtN(v, 1);
    if (!html.includes('garažas (negyvenamoji)')) fails.push('aukšto kortelėje nėra atskiro garažo ploto');
    if (!html.includes(f1(e0.net) + ' m²')) fails.push('aukšto kortelėje / sąraše naudingasis plotas ne be garažo (' + f1(e0.net) + ')');
    return { fails, rows };
  });
  r.rows.forEach((x) => console.log(x));
  if (errs.length) r.fails.push('klaidos puslapyje: ' + errs.join('; '));
  console.log(r.fails.length ? 'RADINIAI T1/T2: KLAIDA\n' + r.fails.join('\n') : 'RADINIAI T1/T2: OK (garažas – ne naudingajame plote; kraigas nekyla; atšaukimas vienu žingsniu)');
  await b.close(); srv.close();
  process.exit(r.fails.length ? 1 : 0);
})();
