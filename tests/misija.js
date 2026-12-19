/* CED-32: „Pastatyk savo pirmą namą“ – Playwright pereina vedlį kaip naujokas (tik spustelėjimai ir įvedimas,
   jokių N.* iškvietimų veiksmams), skaičiuoja veiksmus ir laiką. Rezultatas: docs/reports/misija.md, ekrano nuotraukos misija-*.png.
   Paleidimas: node tests/misija.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const REP = path.join(__dirname, '..', 'docs', 'reports');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForTimeout(1500);

  let actions = 0;
  const log = [];
  const t0 = Date.now();
  const step = () => pg.evaluate(() => { const s = N.Mission.state(); return s ? { i: s.i, done: s.done.slice(), skipped: s.skipped.slice(), on: s.on, fin: !!s.finished } : null; });
  const hiOf = () => pg.evaluate(() => { const e = document.querySelector('.ms-hi'); return e ? (e.id ? '#' + e.id : e.getAttribute('data-step') ? 'tab ' + e.getAttribute('data-step') : e.getAttribute('data-tool') ? 'tool ' + e.getAttribute('data-tool') : e.getAttribute('data-m') ? 'menu ' + e.getAttribute('data-m') : e.className.split(' ')[0]) : '–'; });
  // naujokas spaudžia tai, kas paryškinta (arba aiškiai pavadinta kortelėje)
  const click = async (sel, why) => { await pg.waitForSelector(sel, { state: 'visible', timeout: 15000 }); const h = await hiOf(); await pg.click(sel); actions++; log.push([actions, why, sel, h]); await pg.waitForTimeout(700); };
  const fill = async (sel, v, why) => { await pg.waitForSelector(sel, { state: 'visible' }); await pg.fill(sel, v); await pg.press(sel, 'Tab'); actions++; log.push([actions, why, sel + ' = ' + v, await hiOf()]); await pg.waitForTimeout(700); };
  const shot = (n) => pg.screenshot({ path: path.join(REP, 'misija-' + n + '.png') });
  const stepLog = [];
  const mark = async (name) => { const s = await step(); stepLog.push([name, ((Date.now() - t0) / 1000).toFixed(1), actions, s ? s.i : '–']); };

  const startVisible = await pg.isVisible('#start .ms-offer');
  await shot('0-pasiulymas');
  await click('#start [data-msgo="start"]', 'Pradėti gidą pradžios ekrane');
  await mark('pradėta');
  await shot('1-sveiki');
  await click('#mission [data-ms="ok"]', '„Toliau“ (sveiki)');
  // 2. nuo ko pradėti – paruoštas namas
  await shot('2-pradzia');
  await click('#start [data-tpl="seimos-100"]', 'Pasirenka „Šeimos namas“');
  await mark('2 pasirinktas šablonas');
  // 3. sklypas (skiltis atsidaro pati)
  await shot('3-sklypas');
  await fill('#f-sw', '25', 'Sklypo plotis 25 m');
  await mark('3 sklypas');
  // 4. sienos: kambario įrankis jau parinktas – tempiama pele šalia namo
  await pg.waitForFunction(() => N.Mission.state().i === 3, null, { timeout: 10000 }).catch(() => {});
  await shot('4-sienos');
  { const box = await pg.evaluate(() => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(); const P = A.p.rooms.filter((q) => !N.isOutdoor(q) && q.level === A.level).flatMap((q) => q.pts); const bb = N.G.bbox(P);
      let S = (x, y) => [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s];
      // E1.2: planas – langelis šalia 3D; jei tempimo vieta už langelio ribų, vaizdas atitolinamas (kaip vartotojas ratuku)
      if (S(bb.x0 + 500, bb.y1 + 550)[1] > r.bottom - 20) { const ex = { x0: bb.x0 - 50, y0: bb.y0 - 50, x1: bb.x1 + 50, y1: bb.y1 + 650 }; const s = Math.min((r.width - 90) / (ex.x1 - ex.x0), (r.height - 90) / (ex.y1 - ex.y0)); pl.view.s = s; pl.view.x = 20 - ex.x0 * s; pl.view.y = 44 - ex.y0 * s; pl.render(); S = (x, y) => [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }
      return [S(bb.x0 + 100, bb.y1 + 250), S(bb.x0 + 500, bb.y1 + 550)]; });
    await pg.mouse.move(box[0][0], box[0][1]); await pg.mouse.down(); await pg.mouse.move(box[1][0], box[1][1], { steps: 8 }); await pg.mouse.up(); actions++; log.push([actions, 'Nubrėžia kambarį (4 sienos)', 'tempimas plane', await hiOf()]); await pg.waitForTimeout(900); }
  await click('#mission [data-ms="ok"]:not([disabled])', '„Toliau“ (sienos nubrėžtos)');
  await mark('4 sienos');
  // 5. kambariai: spustelėja kambarį plane
  { const c = await pg.evaluate(() => { // laisva kambario vieta (ne baldas, ne kortelė)
      const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect();
      for (const q of A.p.rooms.filter((x) => !N.isOutdoor(x) && x.level === A.level)) {
        const bb = N.G.bbox(q.pts);
        for (let fy = 0.15; fy < 0.9; fy += 0.1) for (let fx = 0.15; fx < 0.9; fx += 0.1) {
          const X = r.left + pl.view.x + (bb.x0 + bb.w * fx) * pl.view.s, Y = r.top + pl.view.y + (bb.y0 + bb.h * fy) * pl.view.s;
          const e = document.elementFromPoint(X, Y), g = e && e.closest('[data-k]');
          if (g && g.dataset.k === 'r' && g.dataset.id === q.id) return [X, Y];
        }
      }
      return [0, 0]; });
    await pg.mouse.click(c[0], c[1]); actions++; log.push([actions, 'Spustelėja kambarį', 'plane', await hiOf()]); await pg.waitForTimeout(900); }
  await click('#mission [data-ms="ok"]:not([disabled])', '„Toliau“ (kambarys pasirinktas)');
  await mark('5 kambariai');
  // 6. langai ir durys – „Parodyk už mane“
  await click('#mission [data-ms="demo"]', '„Parodyk už mane“ (langas)');
  await pg.waitForSelector('#mission [data-ms="ok"]:not([disabled])', { timeout: 10000 });
  await click('#mission [data-ms="ok"]:not([disabled])', '„Toliau“ (langas įdėtas)');
  await mark('6 langai ir durys');
  // 7. stogas
  await shot('7-stogas');
  await click('#pb [data-roof="hip"]', 'Keturšlaitis stogas');
  await mark('7 stogas');
  // 8. perspėjimai, 9. kaina
  await click('#mission [data-ms="ok"]', '„Toliau“ (perspėjimai)');
  await mark('8 perspėjimai');
  await click('#mission [data-ms="ok"]', '„Toliau“ (kaina ir statyba)');
  await mark('9 kaina');
  // 10. PDF – meniu atsidaro pats
  await click('#menu [data-m="pdf"]', '„Atsisiųsti PDF“');
  await click('#pdf-kind [data-k="client"]', '„Pristatymas klientui“');
  const dl = pg.waitForEvent('download', { timeout: 90000 }).catch(() => null);
  await click('#dlg button[value="ok"]', '„Kurti PDF“');
  const d = await dl;
  await pg.waitForFunction(() => { const s = N.Mission.state(); return s && s.finished; }, null, { timeout: 30000 }).catch(() => {});
  await mark('10 PDF');
  await shot('9-baigta');
  const fin = await step();
  const total = (Date.now() - t0) / 1000;
  const card = await pg.evaluate(() => (document.querySelector('#mission') || {}).innerText || '');
  // tęsimas: perkrovus puslapį vidury gido – grįžtama į tą patį žingsnį
  const ctx2 = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg2 = await ctx2.newPage();
  await pg2.goto(`http://localhost:${PORT}/`); await pg2.waitForTimeout(1200);
  await pg2.evaluate(() => localStorage.setItem('nk-mission', JSON.stringify({ on: true, i: 4, done: ['welcome', 'start', 'site', 'walls'], skipped: [], snap: {}, t0: Date.now(), chosen: true })));
  await pg2.reload(); await pg2.waitForTimeout(2500);
  const resumed = await pg2.evaluate(() => { const c = document.querySelector('#mission'); return c ? c.innerText.split('\n').slice(0, 4).join(' | ') : 'nėra'; });
  await pg2.screenshot({ path: path.join(REP, 'misija-tesimas.png') });
  await pg2.click('#mission [data-ms="skip"]'); await pg2.waitForTimeout(300);
  const afterSkip = await pg2.evaluate(() => N.Mission.state().i);
  await pg2.click('#mission [data-ms="pause"]'); await pg2.waitForTimeout(300);
  const paused = await pg2.evaluate(() => ({ card: !!document.querySelector('#mission'), on: JSON.parse(localStorage.getItem('nk-mission')).on }));

  /* T8 (testuotojo radinys): kiekviename žingsnyje „Atidaryti“ perjungia skiltį / įrankį ir paryškina valdiklį;
     kortelė neuždengia paryškinto valdiklio ir tuščio plano kortelės; pradžios ekrane – apačioje, ekranui pridedama vietos. */
  const ctx3 = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg3 = await ctx3.newPage();
  pg3.on('pageerror', (e) => errs.push('PAGEERR(T8): ' + e.message));
  await pg3.goto(`http://localhost:${PORT}/`); await pg3.evaluate(() => localStorage.clear()); await pg3.reload(); await pg3.waitForTimeout(1500);
  const G3 = () => pg3.evaluate(() => {
    const R = (e) => { if (!e || e.hidden || e.closest('[hidden]')) return null; const b = e.getBoundingClientRect(); return b.width ? [b.left, b.top, b.right, b.bottom] : null; };
    const ov = (a, b) => !!(a && b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
    const c = R(document.querySelector('#mission')), hEl = document.querySelector('.ms-hi'), h = R(hEl), e = R(document.querySelector('#empty'));
    const vis = h && h[1] >= 0 && h[3] <= innerHeight && h[0] >= 0 && h[2] <= innerWidth;
    const st = N.Mission.state(), m = document.querySelector('#menu');
    return { i: st ? st.i : null, step: N.App.step, norms: !!N.App.normsOpen, tpl: !!document.querySelector('#st-tpl') && !document.querySelector('#start').hidden, tool: N.App.plan && N.App.plan.tool, walk: !!N.App.walking, focus: document.activeElement && document.activeElement.id, menu: !!(m && !m.hidden),
      hi: hEl ? (hEl.id ? '#' + hEl.id : hEl.dataset.tool ? 'tool ' + hEl.dataset.tool : hEl.dataset.m ? 'menu ' + hEl.dataset.m : hEl.dataset.step ? 'tab ' + hEl.dataset.step : hEl.dataset.facade ? 'facade' : hEl.className.replace(' ms-hi', '')) : null,
      hiVisible: !!vis, coverHi: ov(c, h), coverEmpty: ov(c, e), open: !!document.querySelector('#mission [data-ms="open"]'), card: c && c.map(Math.round) };
  });
  const t8 = [];
  await pg3.click('#start [data-msgo="start"]'); await pg3.waitForTimeout(800);
  // 2 žingsnis pradžios ekrane: kortelė – apačioje, o ekranas gauna tiek pat vietos
  const EXP = {
    welcome: () => true,
    start: (g) => g.tpl,
    site: (g) => g.step === 'ext' && g.focus === 'f-sw' && g.hi === '#f-sw',
    walls: (g) => g.step === 'plan' && g.tool === 'room' && g.hi === 'tool room' && g.hiVisible,
    rooms: (g) => g.step === 'plan' && g.tool === 'select',
    openings: (g) => g.tool === 'window' && g.hi === 'tool window' && g.hiVisible,
    roof: (g) => g.step === 'ext' && g.hi === 'rt' && g.hiVisible,
    warnings: (g) => g.step === 'cost' && g.norms && g.hiVisible,
    price: (g) => g.step === 'cost' && !g.norms,
    pdf: (g) => g.menu && g.hi === 'menu pdf',
  };
  const ids = await pg3.evaluate(() => N.Mission.STEPS.map((s) => s.id));
  for (let k = 0; k < ids.length; k++) {
    const id = ids[k];
    const g0 = await G3();
    if (g0.i !== k) { t8.push([id, false, 'žingsnis ' + g0.i + ', laukta ' + k]); break; }
    if (id === 'start') { // pradžios ekrane
      await pg3.waitForTimeout(700);
      const dock = await pg3.evaluate(() => { const c = document.querySelector('#mission').getBoundingClientRect(), s = document.querySelector('#start'); return { docked: document.querySelector('#mission').classList.contains('ms-dock'), atBottom: innerHeight - c.bottom < 30, pad: parseFloat(getComputedStyle(s).paddingBottom), h: c.height }; });
      await pg3.screenshot({ path: path.join(REP, 'misija-t8-pradzia.png') });
      t8.push(['start (pradžios ekranas)', dock.docked && dock.atBottom && dock.pad >= dock.h, `kortelė apačioje: ${dock.atBottom ? 'taip' : 'ne'}, ekrano paraštė apačioje ${Math.round(dock.pad)} px ≥ kortelės ${Math.round(dock.h)} px`]);
    }
    if (id !== 'welcome') { await pg3.click('#mission [data-ms="open"]'); await pg3.waitForTimeout(900); }
    const g = await G3();
    if (id === 'walls' || id === 'site' || id === 'roof') await pg3.screenshot({ path: path.join(REP, 'misija-t8-' + id + '.png') });
    const pass = (g0.open || id === 'welcome') && EXP[id](g) && !g.coverHi && !g.coverEmpty;
    t8.push([id, pass, `po „Atidaryti“: skiltis ${g.step}, įrankis ${g.tool}${g.walk ? ', vaikščiojama' : ''}${g.menu ? ', meniu atidarytas' : ''}; paryškinta ${g.hi || '—'}${g.hiVisible ? ' (matoma)' : ''}; kortelė uždengia paryškintą: ${g.coverHi ? 'TAIP' : 'ne'}, tuščio plano kortelę: ${g.coverEmpty ? 'TAIP' : 'ne'}; kortelė ${JSON.stringify(g.card)}`]);
    const g2 = await G3();
    if (g2.i === k) { await pg3.click(await pg3.$('#mission [data-ms="skip"]') ? '#mission [data-ms="skip"]' : '#mission [data-ms="ok"]'); await pg3.waitForTimeout(500); }
  }
  const t8fail = t8.filter((r) => !r[1]).length + (t8.length < ids.length + 1 ? 1 : 0);
  await b.close(); srv.close();

  let fail = errs.length + (fin && fin.fin ? 0 : 1) + (resumed.includes('5 iš 10') ? 0 : 1) + (afterSkip === 5 ? 0 : 1) + (!paused.card && paused.on === false ? 0 : 1) + t8fail;
  const L = ['# „Pastatyk savo pirmą namą“ – vedlio patikra (CED-32)', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/misija.js\``, '',
    'Vedlys (pirmo paleidimo gidas): 10 žingsnių paprasta kalba (sveiki → nuo ko pradėti → sklypas → sienos → kambariai → langai ir durys → stogas ir 3D → perspėjimai → kaina ir statyba → paketas statybininkui), be taškų ir lygių. 4–6 žingsniai laukia veiksmo (yra „Parodyk už mane“).',
    'Kiekvieno žingsnio atlikimas atpažįstamas iš projekto būsenos (tikrinama kas 0,6 s), reikiamas mygtukas paryškinamas pulsuojančiu rėmeliu. Galima praleisti, grįžti, užverti („×“ – tęsti vėliau);',
    'būsena saugoma localStorage („nk-mission“). Pasiūlymas – pradžios ekrane, meniu „Projektas“ → „Pirmo paleidimo gidas“ ir „Pagalba“ → „Pirmo paleidimo gidas“. Enter – toliau, Esc – praleisti gidą.', '',
    '## Automatinis naujoko perėjimas', '',
    `Pasiūlymas pradžios ekrane matomas: ${startVisible ? 'taip' : 'ne'}. Iš viso: **${actions} veiksmai** (spustelėjimai ir įvedimai), **${total.toFixed(1)} s** (įskaitant PDF su 4 vaizdais programiniu WebGL).`,
    `Baigta: ${fin && fin.fin ? 'taip' : 'ne'}; atlikta ${fin ? fin.done.length : 0} iš 10, praleista ${fin ? fin.skipped.length : 0}. PDF atsisiųstas: ${d ? 'taip (' + d.suggestedFilename() + ')' : 'ne'}.`, '',
    '| # | Veiksmas | Spaudžiama | Tuo metu paryškinta |', '|---|---|---|---|',
    ...log.map(([n, w, s, h]) => `| ${n} | ${w} | \`${s.replace(/\|/g, '\\|')}\` | ${h} |`), '',
    '| Etapas | Laikas nuo pradžios, s | Veiksmų | Dabartinis žingsnis (0–10) |', '|---|---|---|---|', ...stepLog.map((r) => `| ${r.join(' | ')} |`), '',
    'Paskutinė kortelė: „' + card.replace(/\n+/g, ' / ') + '“', '',
    '## Tęsimas, praleidimas, užvėrimas', '',
    `- Perkrovus puslapį su išsaugota būsena (5 žingsnis) kortelė atsidaro ten pat: „${resumed}“.`,
    `- „Praleisti“ → žingsnis ${afterSkip + 1} (laukta 6).`,
    `- „×“ (tęsti vėliau) → kortelė ${paused.card ? 'liko' : 'paslėpta'}, būsena on=${paused.on}.`, '',
    '## T8: „Atidaryti“ kiekviename žingsnyje ir kortelės vieta', '',
    'Testuotojo radinys T8: žingsniai liepė atidaryti skiltį, bet jos neatidarydavo; „Kaina“ turėjo tik „Praleisti“ ir „Atgal“; kortelė uždengdavo „Nubraižykite pirmą kambarį“ ir pradžios ekraną.',
    'Dabar kiekvienas žingsnis turi „Atidaryti …“ (perjungia skiltį ar įrankį, paslenka iki valdiklio, paryškina jį), o kortelė dedama automatiškai ten, kur neuždengia paryškinto valdiklio, tuščio plano kortelės, įrankių ir 3D mygtukų (pirmiausia 3D lango apatinis kampas). Pradžios ekrane kortelė – apačioje, ekranas gauna tiek pat vietos.', '',
    '| Žingsnis | Būsena | Patikra |', '|---|---|---|', ...t8.map(([n, ok, w]) => `| ${n} | ${ok ? 'OK' : '**NEPAVYKO**'} | ${w.replace(/\|/g, '/')} |`), '',
    'Ekrano nuotraukos: misija-t8-pradzia.png, misija-t8-site.png, misija-t8-walls.png, misija-t8-roof.png.', '',
    '## Dar nepadaryta', '',
    '- Žmonių bandymas (5 naujokai) – laukia; įrašyta „Ryte savininkui“. Automatinis perėjimas parodo tik, kad kelias veikia ir kiek veiksmų minimaliai reikia, ne ar tekstai suprantami.',
    '- Naujokas, kuris piešia kambarius pats (be šablono), atliks daugiau veiksmų: 3 kambariai, 2 durys, 3 langai ≈ 10–14 papildomų veiksmų.', '',
    fail ? `**KLAIDŲ: ${fail}**` + (errs.length ? '\n\n' + errs.join('\n') : '') : '**Rezultatas: vedlys baigtas, klaidų 0.**'];
  fs.writeFileSync(path.join(REP, 'misija.md'), L.join('\n') + '\n');
  console.log(L.slice(9).join('\n'));
  process.exit(fail ? 1 : 0);
})();
