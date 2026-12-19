/* Testuotojo radiniai T10, T15, T18, T19 – regresijos testas (tik spustelėjimai ir klaviatūra, kaip naujoko).
   T10: Tab iš „Plotis“ pereina į „Ilgis“ (ir sklypo „Plotis“ → „Gylis“), reikšmė išsaugoma; Enter išsaugo ir palieka fokusą;
        Ctrl+A be fokuso lauke nežymi viso puslapio.
   T15: kopijavimo / trynimo juosta rodoma tik kai kas nors pažymėta (atidarius šabloną – paslėpta).
   T18: pranešimas („✓ Langai“) neuždengia 3D mygtukų („Vaikščioti“) ir įrankių; mygtukas nerašo „Pataisyti: Taikyti: …“.
   T19: pridėjus aukštą (ir rūsį) įrankių juosta lieka toje pačioje vietoje.
   Paleidimas: node tests/tab-fokusas.js (laisvas prievadas). Išvestis: docs/reports/tab-fokusas.md */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const REP = path.join(__dirname, '..', 'docs', 'reports');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForTimeout(1500);
  const res = [];
  const ok = (id, name, pass, info) => { res.push([id, name, !!pass, info || '']); console.log((pass ? 'OK  ' : 'FAIL') + ' ' + id + ' ' + name + (info ? ' – ' + info : '')); };
  const act = () => pg.evaluate(() => document.activeElement && document.activeElement.id);
  const rect = (sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; }, sel);
  const over = (a, c) => !!(a && c && a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t);
  // spustelėjimas plane ant kambario centro (plano koordinatės → ekranas)
  const clickRoom = async (pred) => {
    const xy = await pg.evaluate((src) => {
      const f = new Function('r', 'return ' + src);
      const r = N.App.p.rooms.find((q) => q.level === N.App.level && !N.isOutdoor(q) && f(q));
      if (!r) return null;
      const c = N.labelPoint(r.pts), v = N.App.plan.view, cv = document.querySelector('#cv').getBoundingClientRect();
      return [cv.left + v.x + c[0] * v.s, cv.top + v.y + c[1] * v.s, r.id];
    }, pred);
    if (!xy) return null;
    await pg.mouse.click(xy[0], xy[1]); await pg.waitForTimeout(400);
    return xy[2];
  };

  /* --- šablonas pradžios ekrane --- */
  await pg.click('#start [data-act="templates"]'); await pg.waitForTimeout(800); // E1.3: šablonų sąrašas – per „Pradėti nuo šablono“
  await pg.click('#start [data-tpl="seimos-100"]'); await pg.waitForTimeout(1800);

  /* --- T15: juosta tik su žymėjimu --- */
  ok('T15', 'atidarius šabloną juosta paslėpta', !(await rect('#mini')), JSON.stringify(await rect('#mini')));
  const rid = await clickRoom('r.type === "living"');
  const sel1 = await pg.evaluate(() => N.App.sel && N.App.sel.kind);
  ok('T15', 'pažymėjus kambarį juosta rodoma', sel1 === 'room' && !!(await rect('#mini')), 'sel=' + sel1);
  await pg.click('#pname'); // (bet kur už plano) – tada naujas šablonas su pažymėtu kambariu
  await clickRoom('r.type === "living"');
  await pg.evaluate(() => N.App.showStart(true, 'templates')); await pg.waitForTimeout(400);
  await pg.click('#start [data-tpl="l-150"]'); await pg.waitForTimeout(1800);
  ok('T15', 'pažymėjus kambarį ir atidarius kitą šabloną juosta paslėpta', !(await rect('#mini')) && !(await pg.evaluate(() => N.App.sel)), JSON.stringify(await rect('#mini')));
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(500); await pg.click('#steps [data-step="plan"]'); await pg.waitForTimeout(500);
  ok('T15', 'perjungus skiltį juosta paslėpta', !(await rect('#mini')));

  /* --- T10: kambario Plotis → Ilgis --- */
  await clickRoom('N.App.rectRoom(r)');
  const hasRw = await pg.$('#f-rw');
  if (hasRw) {
    const w0 = await pg.evaluate(() => { const r = N.App.selObj(); return Math.round(N.G.bbox(r.pts).w); });
    await pg.click('#f-rw', { clickCount: 3 }); await pg.keyboard.type(String((w0 + 20) / 100).replace('.', ',')); await pg.keyboard.press('Tab'); // E1: kambario dydis metrais await pg.waitForTimeout(500);
    const a1 = await act();
    const w1 = await pg.evaluate(() => { const r = N.App.selObj(); return r ? Math.round(N.G.bbox(r.pts).w) : null; });
    ok('T10', 'Tab iš kambario „Plotis“ → „Ilgis“', a1 === 'f-rh', 'fokusas ' + a1);
    ok('T10', 'kambario plotis išsaugotas po Tab', w1 === w0 + 20, w0 + ' → ' + w1 + ' cm');
    const h0 = await pg.evaluate(() => Math.round(N.G.bbox(N.App.selObj().pts).h));
    const u0 = await pg.evaluate(() => N.App.hist.u.length);
    await pg.keyboard.type(String((h0 + 10) / 100).replace('.', ',')); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
    const h1 = await pg.evaluate(() => Math.round(N.G.bbox(N.App.selObj().pts).h)), u1 = await pg.evaluate(() => N.App.hist.u.length);
    ok('T10', 'Enter išsaugo „Ilgis“, fokusas lieka, vienas atšaukimo žingsnis', h1 === h0 + 10 && (await act()) === 'f-rh' && u1 - u0 === 1, h0 + ' → ' + h1 + ' cm, žingsnių +' + (u1 - u0) + ', fokusas ' + (await act()));
    await pg.keyboard.down('Shift'); await pg.keyboard.press('Tab'); await pg.keyboard.up('Shift'); await pg.waitForTimeout(300);
    ok('T10', 'Shift+Tab grįžta į „Plotis“', (await act()) === 'f-rw', 'fokusas ' + (await act()));
  } else ok('T10', 'kambario matmenų laukai', false, 'nėra #f-rw');

  /* --- T10: sklypo Plotis → Gylis --- */
  await pg.keyboard.press('Escape');
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(600);
  if (await pg.$('#f-sw')) {
    await pg.evaluate(() => document.querySelector('#f-sw').scrollIntoView({ block: 'center' }));
    await pg.click('#f-sw', { clickCount: 3 }); await pg.keyboard.type('31'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(500);
    ok('T10', 'Tab iš sklypo „Plotis“ → „Gylis“', (await act()) === 'f-sd', 'fokusas ' + (await act()));
    ok('T10', 'sklypo plotis išsaugotas', (await pg.evaluate(() => N.App.p.site.w)) === 3100, String(await pg.evaluate(() => N.App.p.site.w)));
    await pg.keyboard.type('42'); await pg.keyboard.press('Tab'); await pg.waitForTimeout(500);
    ok('T10', 'antras Tab – toliau, gylis išsaugotas', (await pg.evaluate(() => N.App.p.site.d)) === 4200 && !!(await act()), 'd=' + (await pg.evaluate(() => N.App.p.site.d)) + ', fokusas ' + (await act()));
  } else ok('T10', 'sklypo laukai', false, 'nėra #f-sw');
  // Ctrl+A be fokuso lauke
  await pg.evaluate(() => document.activeElement && document.activeElement.blur());
  await pg.mouse.click(300, 600); await pg.keyboard.press('Control+A'); await pg.waitForTimeout(200);
  const selLen = await pg.evaluate(() => String(window.getSelection()).length);
  ok('T10', 'Ctrl+A be fokuso nežymi viso puslapio', selLen === 0, 'pažymėta simbolių: ' + selLen);

  /* --- T18: pranešimas neuždengia mygtukų --- */
  await pg.click('#steps [data-step="plan"]'); await pg.waitForTimeout(500);
  const covers = [];
  for (const msg of ['✓ Langai', '✓ Kaina', 'Šablonas „Šeimos namas“ atidarytas. Keiskite kambarius, kaip norite.']) {
    await pg.evaluate((m) => N.App.toast(m), msg); await pg.waitForTimeout(350);
    const tr = await rect('#toast');
    const hits = [];
    for (const s of ['#v3walk', '.v3bar', '#floors', '#dock', '#steps']) if (over(tr, await rect(s))) hits.push(s);
    covers.push(msg.slice(0, 12) + (hits.length ? ' → ' + hits.join(', ') : ' → nieko'));
    ok('T18', `pranešimas „${msg.slice(0, 24)}“ neuždengia mygtukų`, !hits.length, hits.join(', ') || 'laisva vieta');
  }
  await pg.screenshot({ path: path.join(REP, 'tab-fokusas-pranesimas.png') });
  // „Pataisyti: Taikyti:“ – energijos patobulinimų mygtukai normų skydelyje
  const dbl = await pg.evaluate(() => {
    const app = N.App; app.setStep('cost'); app.normsOpen = true; app.renderPanel();
    const txt = [...document.querySelectorAll('#pb .nfix')].map((x) => x.textContent);
    app.normsOpen = false; app.setStep('plan');
    // tiesiogiai: radinys su „improve“ pataisymu
    const p = app.p, f = (N.Norms.check(p) || []).find((q) => q.fx && q.fx.k === 'improve');
    return { n: txt.length, bad: txt.filter((s) => /Pataisyti:\s*Taikyti/.test(s)), improve: !!f };
  });
  ok('T18', 'mygtukuose nėra „Pataisyti: Taikyti:“', !dbl.bad.length, `mygtukų ${dbl.n}, pasikartojančių ${dbl.bad.length}`);

  /* --- T19: įrankiai nepasislenka pridėjus aukštą --- */
  const r0 = await rect('[data-tool="room"]');
  const pos = [['pradžia', r0]];
  for (const [btn, name] of [['#addUp', '+ aukštas'], ['#addDn', '+ rūsys'], ['#addUp', '+ aukštas (3)'], ['#addDn', '+ rūsys (2)']]) {
    if (await pg.isDisabled(btn)) continue;
    await pg.click(btn); await pg.waitForTimeout(500);
    const d = await pg.$('#dlg[open] button[value="no"]'); if (d) { await d.click(); await pg.waitForTimeout(400); } // „Pradėti tuščią“
    pos.push([name, await rect('[data-tool="room"]')]);
  }
  const lv = await pg.evaluate(() => N.App.p.levels.length);
  const moved = pos.filter(([, r]) => !r || Math.abs(r.t - r0.t) > 0.5 || Math.abs(r.l - r0.l) > 0.5);
  ok('T19', `įrankis „Kambarys“ toje pačioje vietoje (${lv} aukštai)`, r0 && !moved.length, pos.map(([n, r]) => n + ': ' + (r ? Math.round(r.t) : '—')).join('; '));
  await pg.screenshot({ path: path.join(REP, 'tab-fokusas-aukstai.png') });

  ok('—', 'be konsolės klaidų', !errs.length, errs.slice(0, 3).join(' | '));
  const pass = res.filter((r) => r[2]).length;
  const md = `# Testuotojo radiniai T10, T15, T18, T19 – regresijos testas

Paleidimas: \`node tests/tab-fokusas.js\` (Playwright, 1440×900; veiksmai – spustelėjimai ir klaviatūra). Data: ${new Date().toISOString().slice(0, 10)}.

**Rezultatas: ${pass}/${res.length}.**

| Radinys | Patikra | Būsena | Pastaba |
|---|---|---|---|
${res.map((r) => `| ${r[0]} | ${r[1]} | ${r[2] ? 'OK' : '**NEPAVYKO**'} | ${String(r[3]).replace(/\|/g, '/')} |`).join('\n')}

Pranešimo vietos: ${covers.join('; ')}.

Ekrano nuotraukos: \`tab-fokusas-pranesimas.png\` (pranešimas plano viršuje tarp aukštų stulpelio ir 3D), \`tab-fokusas-aukstai.png\` (5 aukštai, įrankiai vietoje).

Ką taisyta:
- T10 – \`app.js\`: Tab skydelyje įsimena kitą lauką; jei „change“ perpiešia skydelį, fokusas perkeliamas į naują to lauko kopiją (anksčiau naršyklė fokusavo ištrintą elementą ir fokusas dingdavo). Enter – naršyklės „change“ (vienas atšaukimo žingsnis). Ctrl+A be fokuso lauke nieko nežymi.
- T15 – \`app.js\`: \`renderAll()\` kviečia \`renderMini()\`, todėl nuėmus žymėjimą (šablonas, skilties keitimas) juosta paslepiama.
- T18 – \`app.js\`: pranešimas dedamas plano viršuje tarp aukštų stulpelio ir 3D lango; jei ten užimta – ekrano viršuje ar apačioje, kur neuždengia mygtukų. \`norms.js\`: „Taikyti: …“ be „Pataisyti:“ priešdėlio.
- T19 – \`app.css\`: aukštų sąrašas fiksuoto aukščio (3 aukštai, daugiau – slenkama), todėl įrankių juosta po juo nebejuda.
`;
  fs.writeFileSync(path.join(REP, 'tab-fokusas.md'), md);
  console.log(`\n${pass}/${res.length}`);
  await b.close(); srv.close();
  process.exit(pass === res.length ? 0 : 1);
})();
