/* CED-32: „Pastatyk savo pirmą namą“ – Playwright pereina vedlį kaip naujokas (tik spustelėjimai ir įvedimas,
   jokių N.* iškvietimų veiksmams), skaičiuoja veiksmus ir laiką. Rezultatas: docs/reports/misija.md, ekrano nuotraukos misija-*.png.
   Paleidimas: node tests/misija.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const PORT = 8131;
const REP = path.join(__dirname, '..', 'docs', 'reports');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(PORT);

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
  await shot('1-sklypas');
  // 1. sklypas
  await click('#steps [data-step="ext"]', 'Atidaro „Išorė ir aplinka“ (paryškinta)');
  await fill('#f-sw', '25', 'Sklypo plotis 25 m');
  await mark('1 sklypas');
  // 2. kambariai – paruoštas namas
  await shot('2-kambariai');
  await click('#mission [data-ms="btn"]', '„Rinktis paruoštą namą“');
  await click('#start [data-tpl="seimos-100"]', 'Pasirenka „Šeimos namas“');
  await mark('2 kambariai (+3 durys, 4 langai – jau yra šablone)');
  // 5. stogas
  await shot('5-stogas');
  await click('#steps [data-step="ext"]', 'Atidaro „Išorė ir aplinka“');
  await click('#pb [data-roof="hip"]', 'Keturšlaitis stogas');
  await mark('5 stogas');
  // 6. apdaila – kita fasado apdaila
  await shot('6-apdaila');
  const fac = await pg.evaluate(() => { const cur = N.App.p.exterior.facade; const b = [...document.querySelectorAll('#pb [data-facade]')].find((x) => x.dataset.facade !== cur); return b ? b.dataset.facade : null; });
  await click(`#pb [data-facade="${fac}"]`, 'Kita fasado apdaila');
  await mark('6 apdaila');
  // 7. kaina
  await click('#steps [data-step="cost"]', 'Atidaro „Sąmata“');
  await mark('7 kaina');
  await shot('8-3d');
  // 8. 3D
  await click('#v3walk', '„Vaikščioti“');
  await mark('8 pasivaikščiojimas');
  // 9. PDF
  await click('#mbtn', 'Meniu „Projektas“');
  await click('#menu [data-m="pdf"]', '„Atsisiųsti PDF“');
  await click('#pdf-kind [data-k="client"]', '„Pristatymas klientui“');
  const dl = pg.waitForEvent('download', { timeout: 90000 }).catch(() => null);
  await click('#dlg button[value="ok"]', '„Kurti PDF“');
  const d = await dl;
  await pg.waitForFunction(() => { const s = N.Mission.state(); return s && s.finished; }, null, { timeout: 30000 }).catch(() => {});
  await mark('9 PDF');
  await shot('9-baigta');
  const fin = await step();
  const total = (Date.now() - t0) / 1000;
  const card = await pg.evaluate(() => (document.querySelector('#mission') || {}).innerText || '');
  // tęsimas: perkrovus puslapį vidury gido – grįžtama į tą patį žingsnį
  const ctx2 = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg2 = await ctx2.newPage();
  await pg2.goto(`http://localhost:${PORT}/`); await pg2.waitForTimeout(1200);
  await pg2.evaluate(() => localStorage.setItem('nk-mission', JSON.stringify({ on: true, i: 4, done: ['site', 'rooms', 'doors', 'windows'], skipped: [], snap: {}, t0: Date.now() })));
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
    return { i: st ? st.i : null, step: N.App.step, tool: N.App.plan && N.App.plan.tool, walk: !!N.App.walking, focus: document.activeElement && document.activeElement.id, menu: !!(m && !m.hidden),
      hi: hEl ? (hEl.id ? '#' + hEl.id : hEl.dataset.tool ? 'tool ' + hEl.dataset.tool : hEl.dataset.m ? 'menu ' + hEl.dataset.m : hEl.dataset.step ? 'tab ' + hEl.dataset.step : hEl.dataset.facade ? 'facade' : hEl.className.replace(' ms-hi', '')) : null,
      hiVisible: !!vis, coverHi: ov(c, h), coverEmpty: ov(c, e), open: !!document.querySelector('#mission [data-ms="open"]'), card: c && c.map(Math.round) };
  });
  const t8 = [];
  await pg3.click('#start [data-msgo="start"]'); await pg3.waitForTimeout(800);
  // 2 žingsnis pradžios ekrane: kortelė – apačioje, o ekranas gauna tiek pat vietos
  const EXP = {
    site: (g) => g.step === 'ext' && g.focus === 'f-sw' && g.hi === '#f-sw',
    rooms: (g) => g.step === 'plan' && g.tool === 'room' && g.hi === 'tool room' && g.hiVisible,
    doors: (g) => g.tool === 'door' && g.hi === 'tool door' && g.hiVisible,
    windows: (g) => g.tool === 'window' && g.hi === 'tool window' && g.hiVisible,
    roof: (g) => g.step === 'ext' && g.hi === 'rt' && g.hiVisible,
    finish: (g) => g.step === 'ext' && g.hi === 'facade' && g.hiVisible,
    price: (g) => g.step === 'cost',
    walk: (g) => g.walk,
    pdf: (g) => g.menu && g.hi === 'menu pdf',
  };
  const ids = await pg3.evaluate(() => N.Mission.STEPS.map((s) => s.id));
  for (let k = 0; k < ids.length; k++) {
    const id = ids[k];
    const g0 = await G3();
    if (g0.i !== k) { t8.push([id, false, 'žingsnis ' + g0.i + ', laukta ' + k]); break; }
    if (id === 'rooms') { // pradžios ekrane
      await pg3.click('#mission [data-ms="btn"]'); await pg3.waitForTimeout(700);
      const dock = await pg3.evaluate(() => { const c = document.querySelector('#mission').getBoundingClientRect(), s = document.querySelector('#start'); return { docked: document.querySelector('#mission').classList.contains('ms-dock'), atBottom: innerHeight - c.bottom < 30, pad: parseFloat(getComputedStyle(s).paddingBottom), h: c.height }; });
      await pg3.screenshot({ path: path.join(REP, 'misija-t8-pradzia.png') });
      t8.push(['rooms (pradžios ekranas)', dock.docked && dock.atBottom && dock.pad >= dock.h, `kortelė apačioje: ${dock.atBottom ? 'taip' : 'ne'}, ekrano paraštė apačioje ${Math.round(dock.pad)} px ≥ kortelės ${Math.round(dock.h)} px`]);
    }
    await pg3.click('#mission [data-ms="open"]'); await pg3.waitForTimeout(900);
    const g = await G3();
    if (id === 'rooms' || id === 'site' || id === 'roof') await pg3.screenshot({ path: path.join(REP, 'misija-t8-' + id + '.png') });
    const pass = g0.open && EXP[id](g) && !g.coverHi && !g.coverEmpty;
    t8.push([id, pass, `po „Atidaryti“: skiltis ${g.step}, įrankis ${g.tool}${g.walk ? ', vaikščiojama' : ''}${g.menu ? ', meniu atidarytas' : ''}; paryškinta ${g.hi || '—'}${g.hiVisible ? ' (matoma)' : ''}; kortelė uždengia paryškintą: ${g.coverHi ? 'TAIP' : 'ne'}, tuščio plano kortelę: ${g.coverEmpty ? 'TAIP' : 'ne'}; kortelė ${JSON.stringify(g.card)}`]);
    if (id === 'walk') { await pg3.keyboard.press('Escape'); await pg3.waitForTimeout(400); }
    const g2 = await G3();
    if (g2.i === k) { await pg3.click('#mission [data-ms="skip"]'); await pg3.waitForTimeout(400); }
  }
  const t8fail = t8.filter((r) => !r[1]).length + (t8.length < ids.length + 1 ? 1 : 0);
  await b.close(); srv.close();

  let fail = errs.length + (fin && fin.fin ? 0 : 1) + (resumed.includes('5 iš 9') ? 0 : 1) + (afterSkip === 5 ? 0 : 1) + (!paused.card && paused.on === false ? 0 : 1) + t8fail;
  const L = ['# „Pastatyk savo pirmą namą“ – vedlio patikra (CED-32)', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/misija.js\``, '',
    'Vedlys: 9 žingsniai paprasta kalba (sklypas → kambariai → durys → langai → stogas → apdaila → kaina → 3D pasivaikščiojimas → PDF), be taškų ir lygių.',
    'Kiekvieno žingsnio atlikimas atpažįstamas iš projekto būsenos (tikrinama kas 0,6 s), reikiamas mygtukas paryškinamas pulsuojančiu rėmeliu. Galima praleisti, grįžti, užverti („×“ – tęsti vėliau);',
    'būsena saugoma localStorage („nk-mission“). Pasiūlymas – pradžios ekrane ir meniu „Projektas“ → „Pastatyk savo pirmą namą (gidas)“. Jei 2 žingsnyje renkamasi šabloną, 1 žingsnio sklypo dydis perkeliamas.', '',
    '## Automatinis naujoko perėjimas', '',
    `Pasiūlymas pradžios ekrane matomas: ${startVisible ? 'taip' : 'ne'}. Iš viso: **${actions} veiksmai** (spustelėjimai ir įvedimai), **${total.toFixed(1)} s** (įskaitant PDF su 4 vaizdais programiniu WebGL).`,
    `Baigta: ${fin && fin.fin ? 'taip' : 'ne'}; atlikta ${fin ? fin.done.length : 0} iš 9, praleista ${fin ? fin.skipped.length : 0}. PDF atsisiųstas: ${d ? 'taip (' + d.suggestedFilename() + ')' : 'ne'}.`, '',
    '| # | Veiksmas | Spaudžiama | Tuo metu paryškinta |', '|---|---|---|---|',
    ...log.map(([n, w, s, h]) => `| ${n} | ${w} | \`${s.replace(/\|/g, '\\|')}\` | ${h} |`), '',
    '| Etapas | Laikas nuo pradžios, s | Veiksmų | Dabartinis žingsnis (0–9) |', '|---|---|---|---|', ...stepLog.map((r) => `| ${r.join(' | ')} |`), '',
    'Paskutinė kortelė: „' + card.replace(/\n+/g, ' / ') + '“', '',
    '## Tęsimas, praleidimas, užvėrimas', '',
    `- Perkrovus puslapį su išsaugota būsena (5 žingsnis) kortelė atsidaro ten pat: „${resumed}“.`,
    `- „Praleisti“ → žingsnis ${afterSkip + 1} (laukta 6).`,
    `- „×“ (tęsti vėliau) → kortelė ${paused.card ? 'liko' : 'paslėpta'}, būsena on=${paused.on}.`, '',
    '## T8: „Atidaryti“ kiekviename žingsnyje ir kortelės vieta', '',
    'Testuotojo radinys T8: žingsniai liepė atidaryti skiltį, bet jos neatidarydavo; „Kaina“ turėjo tik „Praleisti“ ir „Atgal“; kortelė uždengdavo „Nubraižykite pirmą kambarį“ ir pradžios ekraną.',
    'Dabar kiekvienas žingsnis turi „Atidaryti …“ (perjungia skiltį ar įrankį, paslenka iki valdiklio, paryškina jį), o kortelė dedama automatiškai ten, kur neuždengia paryškinto valdiklio, tuščio plano kortelės, įrankių ir 3D mygtukų (pirmiausia 3D lango apatinis kampas). Pradžios ekrane kortelė – apačioje, ekranas gauna tiek pat vietos.', '',
    '| Žingsnis | Būsena | Patikra |', '|---|---|---|', ...t8.map(([n, ok, w]) => `| ${n} | ${ok ? 'OK' : '**NEPAVYKO**'} | ${w.replace(/\|/g, '/')} |`), '',
    'Ekrano nuotraukos: misija-t8-pradzia.png, misija-t8-site.png, misija-t8-rooms.png, misija-t8-roof.png.', '',
    '## Dar nepadaryta', '',
    '- Žmonių bandymas (5 naujokai) – laukia; įrašyta „Ryte savininkui“. Automatinis perėjimas parodo tik, kad kelias veikia ir kiek veiksmų minimaliai reikia, ne ar tekstai suprantami.',
    '- Naujokas, kuris piešia kambarius pats (be šablono), atliks daugiau veiksmų: 3 kambariai, 2 durys, 3 langai ≈ 10–14 papildomų veiksmų.', '',
    fail ? `**KLAIDŲ: ${fail}**` + (errs.length ? '\n\n' + errs.join('\n') : '') : '**Rezultatas: vedlys baigtas, klaidų 0.**'];
  fs.writeFileSync(path.join(REP, 'misija.md'), L.join('\n') + '\n');
  console.log(L.slice(9).join('\n'));
  process.exit(fail ? 1 : 0);
})();
