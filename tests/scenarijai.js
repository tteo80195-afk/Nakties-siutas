/* Naujoko scenarijai SCN-01–07 ir SCN-09 (kainų pokalbio „Testavimo radiniai“): Playwright atlieka juos kaip naujokas –
   tik tikri spustelėjimai, tempimai ir klaviatūra (N.* – tik būsenai skaityti ir ekrano koordinatėms apskaičiuoti), pradedant nuo gido.
   Kiekvienam scenarijui: pavyko / nepavyko (kiekvienas laukiamas rezultatas atskirai), veiksmų skaičius ir riba, laikas,
   konsolės klaidos, uždengimai (spaudžiamą vietą uždengia kitas elementas). SCN-01 – ir naujoko laikas su gidu (veiksmai × 3–5 s).
   Rezultatas: docs/reports/scenarijai.md (+ ekrano nuotraukos docs/reports/scenarijai/).
   Paleidimas: node tests/scenarijai.js [SCN-01,SCN-04 …]  (OUT=katalogas – kitur rašyti ataskaitą) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const IMG = path.join(REP, 'scenarijai');
fs.mkdirSync(IMG, { recursive: true });
const ONLY = (process.argv[2] || '').split(',').filter(Boolean);
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
const URL0 = () => `http://localhost:${srv.address().port}/`;

/* ---------- Pagalbininkai: veiksmų skaičiavimas, uždengimų paieška ---------- */
function helpers(pg, S) {
  const pause = (ms) => pg.waitForTimeout(ms);
  const note = (label, how) => { S.actions++; S.log.push(`${S.actions}. ${label}${how ? ' — ' + how : ''}`); };
  // ar spaudžiamą vietą uždengia kitas elementas (kortelė, pranešimas, skydelis)
  const cover = (sel, xy) => pg.evaluate(([sel, xy]) => {
    const desc = (e) => (e ? (e.id ? '#' + e.id : '') + (e.className && e.className.baseVal == null ? '.' + String(e.className).trim().split(/\s+/).slice(0, 2).join('.') : '') || e.tagName.toLowerCase() : '—');
    let x, y, el = null;
    if (sel) { el = document.querySelector(sel); if (!el) return { miss: true }; el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } else [x, y] = xy;
    const top = document.elementFromPoint(x, y);
    const ok = sel ? !!top && (top === el || el.contains(top) || top.contains(el) && top.tagName === 'LABEL') : !!top && !!top.closest('#svg');
    return ok ? null : { by: desc(top && (top.closest('#mission,#toast,.card,dialog,#pb,#dock,#floors,.zoomw,#bottom,#mini,.v3bar,header') || top)), at: [Math.round(x), Math.round(y)] };
  }, [sel, xy]);
  const rec = (label, c) => { if (c && !c.miss) S.overlaps.push(`${label}: uždengia ${c.by}`); };
  const click = async (sel, label, o = {}) => {
    await pg.waitForSelector(sel, { state: 'visible', timeout: o.timeout || 15000 });
    rec(label, await cover(sel));
    await pg.click(sel, { timeout: 15000 });
    note(label); await pause(o.wait || 450);
  };
  const fill = async (sel, v, label) => { await pg.waitForSelector(sel, { state: 'visible', timeout: 15000 }); rec(label, await cover(sel)); await pg.fill(sel, String(v)); await pg.press(sel, 'Tab'); note(label, String(v).split('\n')[0] + (String(v).includes('\n') ? ' …' : '')); await pause(450); };
  const key = async (k, label) => { await pg.keyboard.press(k); note(label || k); await pause(350); };
  // plano koordinatės (cm) → ekranas
  const scr = (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
  const drag = async (a, b, label) => {
    const A = await scr(a), B = await scr(b);
    rec(label, await cover(null, A)); rec(label + ' (pabaiga)', await cover(null, B));
    await pg.mouse.move(A[0], A[1]); await pg.mouse.down(); await pg.mouse.move(B[0], B[1], { steps: 8 }); await pg.mouse.up();
    note(label); await pause(450);
  };
  // jei vietą uždengia kortelė ar minižemėlapis – naujokas pastumia planą (tarpas + vilkti) ir spusteli
  const panTo = async (w) => {
    const c = await pg.evaluate(([x, y]) => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), I = A.insets; return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s, r.left + I.l + (r.width - I.l - I.r) * 0.45, r.top + I.t + (r.height - I.t - I.b) * 0.4]; }, w);
    await pg.mouse.move(c[0], c[1]); await pg.keyboard.down('Space'); await pg.mouse.down(); await pg.mouse.move(c[2], c[3], { steps: 6 }); await pg.mouse.up(); await pg.keyboard.up('Space');
    note('Pastumti planą (tarpas + vilkti), nes vietą uždengė kortelė'); await pause(300);
  };
  const clickAt = async (w, label) => {
    let A = await scr(w); const c = await cover(null, A);
    if (c && !c.miss) {
      rec(label, c);
      if (/#mini/.test(c.by)) { const F = await pg.evaluate(() => { const A = N.App, r = A.plan.svg.getBoundingClientRect(), I = A.insets; return [r.left + I.l + 30, r.top + I.t + 60]; }); await pg.mouse.click(F[0], F[1]); note('Spusteli tuščią plano vietą, kad dingtų pasirinkto elemento juosta'); await pause(300); }
      if (process.env.SCN_DEBUG) await pg.screenshot({ path: path.join(IMG, 'dbg-' + S.actions + '.png') });
      const c2 = await cover(null, A);
      if (c2 && !c2.miss) { await panTo(w); A = await scr(w); }
    }
    await pg.mouse.click(A[0], A[1]); note(label); await pause(500);
  };
  // laisva kambario vieta (ne baldas, ne kortelė): ieškoma tinkle
  const roomSpot = (sel) => pg.evaluate((sel) => {
    const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect();
    const q = A.p.rooms.find((x) => x.level === A.level && (sel.id ? x.id === sel.id : sel.type ? x.type === sel.type : true));
    if (!q) return null;
    const bb = N.G.bbox(q.pts);
    for (let fy = 0.3; fy < 0.95; fy += 0.08) for (let fx = 0.2; fx < 0.9; fx += 0.08) {
      const X = r.left + pl.view.x + (bb.x0 + bb.w * fx) * pl.view.s, Y = r.top + pl.view.y + (bb.y0 + bb.h * fy) * pl.view.s;
      const e = document.elementFromPoint(X, Y), g = e && e.closest('[data-k]');
      if (g && g.dataset.k === 'r' && g.dataset.id === q.id) return [X, Y];
    }
    return null;
  }, sel);
  const clickRoom = async (sel, label) => {
    for (let k = 0; k < 2; k++) {
      const xy = await roomSpot(sel); if (!xy) throw new Error('nerasta laisvos vietos kambaryje: ' + JSON.stringify(sel));
      await pg.mouse.click(xy[0], xy[1]); note(k ? label + ' (dar kartą)' : label); await pause(500);
      const ok = await pg.evaluate((sel) => { const A = N.App, s = A.sel, r = s && s.kind === 'room' && A.p.rooms.find((q) => q.id === s.id); return !!r && (sel.id ? r.id === sel.id : sel.type ? r.type === sel.type : true); }, sel);
      if (ok) return;
    }
    throw new Error('nepavyko pažymėti kambario: ' + JSON.stringify(sel));
  };
  // planas turi tilpti matomoje dalyje: naujokas spaudžia „Nutolinti“, kol telpa
  const fitView = async (bb) => {
    for (let k = 0; k < 6; k++) {
      const ok = await pg.evaluate((bb) => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), I = A.insets; const sx = (x) => r.left + pl.view.x + x * pl.view.s, sy = (y) => r.top + pl.view.y + y * pl.view.s; const L = r.left + I.l, R = r.right - I.r, T = r.top + I.t, B = r.bottom - I.b; return sx(bb[0]) > L && sx(bb[2]) < R && sy(bb[1]) > T && sy(bb[3]) < B; }, bb);
      if (ok) return;
      await click('#zout', 'Nutolinti planą', { wait: 300 });
      // nutolinus – pastumti, kad planas būtų viduryje (tarpas + vilkti, kaip naujokas)
      const c = await pg.evaluate((bb) => { const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect(), I = A.insets; const cx = r.left + pl.view.x + (bb[0] + bb[2]) / 2 * pl.view.s, cy = r.top + pl.view.y + (bb[1] + bb[3]) / 2 * pl.view.s; return [cx, cy, r.left + I.l + (r.width - I.l - I.r) / 2, r.top + I.t + (r.height - I.t - I.b) / 2]; }, bb);
      if (Math.hypot(c[0] - c[2], c[1] - c[3]) > 40) { await pg.mouse.move(c[0], c[1]); await pg.keyboard.down('Space'); await pg.mouse.down(); await pg.mouse.move(c[2], c[3], { steps: 6 }); await pg.mouse.up(); await pg.keyboard.up('Space'); note('Pastumti planą (tarpas + vilkti)'); await pause(300); }
    }
  };
  const shot = (n) => pg.screenshot({ path: path.join(IMG, n + '.png') });
  return { pause, note, click, fill, key, drag, clickAt, clickRoom, fitView, scr, shot };
}

/* ---------- Bendros dalys ---------- */
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y1]];
// SCN-01 namas (ašimis): 11,6 × 9,6 m → su 40 cm išorinėmis sienomis 12 × 10 m; garažas 6 × 3,5 m (5,8 × 3,5 ašimis) prie dešinės sienos
const HOUSE = [R(0, 0, 700, 550), R(700, 0, 1160, 400), R(700, 400, 1160, 550), R(0, 550, 400, 960), R(400, 550, 780, 960), R(780, 550, 1160, 740), R(780, 740, 1160, 960)];
const GARAGE = R(1160, 0, 1740, 350);
const WINDOWS = [[350, 0], [930, 0], [0, 755], [590, 960]]; // svetainė, 3 miegamieji – išorinių sienų viduriai
const ENTRANCE = [970, 960]; // prieškambario išorinė siena

/** Naujoko kelias per gidą iki tuščio lapo; grąžina, kai gidas – sienų žingsnyje (kambario įrankis parinktas). */
async function guideToBlank(pg, h) {
  await h.click('#start [data-msgo="start"]', 'Pradžios ekrane „Pradėti“ (gidas)');
  await h.click('#mission [data-ms="ok"]', 'Gidas: „Toliau“ (Sveiki)');
  await h.click('#mission [data-ms="btn"]', 'Gidas: „Tuščias lapas“', { wait: 900 });
  await pg.waitForFunction(() => N.Mission.state() && N.Mission.state().i === 2, null, { timeout: 10000 });
  await h.click('#mission [data-ms="ok"]', 'Gidas: „Toliau“ (sklypas – vėliau)', { wait: 900 });
  await pg.waitForFunction(() => N.Mission.state() && N.Mission.state().i === 3 && N.App.plan.tool === 'room', null, { timeout: 10000 });
}
/** SCN-01 namas. withGuide – gido žingsniai (sienos → kambariai → langai); kitaip – įrankiai patys.
    withGuide (SCN-01, agentas B2): garažo tipas parenkamas iš karto jo skydelyje (ką tik nubrėžtas kambarys pažymėtas), prieškambaris – gido
    žingsnyje „Kambariai“, virtuvę su svetaine ir lauko duris
    pasiūlo „Pataisyti visus“ (fixNorms); SCN-02 – kaip anksčiau (tipai ir lauko durys rankomis, jo veiksmai neskaičiuojami). */
async function drawHouse(pg, h, withGuide) {
  if (!withGuide) {
    if (await pg.evaluate(() => N.App.step !== 'plan')) await h.click('#steps [data-step="plan"]', '„Planas“');
    await h.click('#dock [data-tool="room"]', 'Įrankis „Kambarys“');
  }
  await h.fitView([-100, -100, 1840, 1060]);
  for (const [k, [a, b]] of HOUSE.entries()) await h.drag(a, b, `Nubrėžia kambarį ${k + 1} (${(b[0] - a[0]) / 100}×${(b[1] - a[1]) / 100} m)`);
  await h.drag(GARAGE[0], GARAGE[1], 'Nubrėžia garažą 5,8×3,5 m prie namo');
  if (withGuide) await h.click('#pb [data-settype="garage"]', 'Ką tik nubrėžtas – tipas „Garažas“');
  if (process.env.SCN_DEBUG) console.log('   kambariai', await pg.evaluate(() => N.App.p.rooms.map((r) => r.type + ' ' + JSON.stringify(N.G.bbox(r.pts))).join(' | ')));
  if (withGuide) {
    await h.click('#mission [data-ms="ok"]:not([disabled])', 'Gidas: „Toliau“ (sienos nubrėžtos)', { wait: 800 });
    await pg.waitForFunction(() => N.Mission.state().i === 4, null, { timeout: 10000 });
  } else await h.click('#dock [data-tool="select"]', 'Įrankis „Žymėti“');
  if (!withGuide) {
    await h.clickRoom({ type: 'living' }, 'Spusteli didžiausią kambarį');
    await h.click('#pb [data-settype="kitchen"]', 'Tipas „Virtuvė“ (virtuvė su svetaine)');
    const gid = await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => N.G.bbox(q.pts).x0 >= 1159); return r && r.id; });
    await h.clickRoom({ id: gid }, 'Spusteli garažą');
    await h.click('#pb [data-settype="garage"]', 'Tipas „Garažas“');
  }
  const hid = await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => { const b = N.G.bbox(q.pts); return b.x0 >= 779 && b.y0 >= 739 && b.x1 <= 1161; }); return r && r.type !== 'hall' ? r.id : null; });
  if (hid) { await h.clickRoom({ id: hid }, 'Spusteli mažą kambarį prie įėjimo'); await h.click('#pb [data-settype="hall"]', 'Tipas „Prieškambaris“'); }
  if (withGuide) {
    await h.click('#mission [data-ms="ok"]:not([disabled])', 'Gidas: „Toliau“ (kambariai)', { wait: 900 });
    await pg.waitForFunction(() => N.Mission.state().i === 5 && N.App.plan.tool === 'window', null, { timeout: 10000 });
  } else await h.click('#dock [data-tool="window"]', 'Įrankis „Langas“');
  for (const [k, w] of WINDOWS.entries()) await h.clickAt(w, `Langas ${k + 1} išorinėje sienoje`);
  if (withGuide) return;
  await h.click('#dock [data-tool="door"]', 'Įrankis „Durys“');
  await h.clickAt(ENTRANCE, 'Lauko durys');
}
/** Naujokas taiso normų klaidas: „Sąmata“ → „Pataisyti visus“ (agentas B2: trūkstamos durys, langai pagal šviesos poreikį,
    virtuvė su svetaine – vienas mygtukas, vienas atšaukimo žingsnis). Langai jau dedami pakankamo dydžio (1:8), todėl „Padidinti langus“ nebereikia. */
async function fixNorms(pg, h) {
  await h.click('#steps [data-step="cost"]', '„Sąmata“');
  await h.click('#pb [data-act="nfixall"]', '„Pataisyti visus“ (normų skydelio santraukoje)', { wait: 900 });
  if (process.env.SCN_DEBUG) console.log('   pataisyta', await pg.evaluate(() => JSON.stringify(N.App._fixAll && N.App._fixAll.done.map((d) => d.lab))));
}
const state = (pg) => pg.evaluate(() => {
  const A = N.App, p = A.p, G = N.G, ch = N.Norms.check(p);
  const ar = N.Norms.areas(p);
  const heated = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && !(N.ROOM_TYPES[r.type] || {}).garage);
  const e = p.settings.extWall / 2;
  // šildomas bendrasis plotas: šildomų patalpų kontūras pagal išorinius sienų kraštus (stačiakampis planas – gaubiantysis)
  const bb = G.bbox(heated.flatMap((r) => r.pts));
  const grossHeated = ((bb.w + 2 * e) * (bb.h + 2 * e)) / 1e4;
  const gar = p.rooms.find((r) => (N.ROOM_TYPES[r.type] || {}).garage);
  const M = N.RoofGeo.model(p);
  // V2-E9: dengimo patikra – N.RoofGeo.covers (šlaitai, plokšti stogai ir atviros žemesnių aukštų dalys; taškas ant kraigo linijos – uždengtas).
  // Anksčiau tikrinta tik šlaitų vidus, todėl garažo centras ant atskiro dvišlaičio stogo kraigo rodė „virš garažo: ne“.
  const inRoof = (pt) => (N.RoofGeo.covers ? N.RoofGeo.covers(p, pt) : M.roofs.some((rf) => (rf.faces || []).some((f) => { const P = (f.pts || []).map((q) => [q[0], q[1]]); return P.length > 2 && G.inPoly(pt, P); })));
  const est = N.estimate(p);
  return {
    ops: p.openings.map((o) => o.kind[0] + Math.round(o.x) + ',' + Math.round(o.y)).join(' '), rooms: p.rooms.filter((r) => !N.isOutdoor(r)).map((r) => r.type), grossHeated: +grossHeated.toFixed(1), stats: N.templateStats(p),
    garageCls: gar ? ((ar.levels[0].rooms.find((x) => x.id === gar.id) || {}).cls || '') : null, garageInStats: gar ? N.templateStats(p).area : null,
    roofHouse: inRoof(G.centroid(heated[0].pts)), roofGarage: gar ? inRoof(G.centroid(gar.pts)) : false,
    errors: ch.filter((x) => x.severity === 'klaida').map((x) => x.title), warnings: ch.filter((x) => x.severity === 'įspėjimas').map((x) => x.title),
    estLines: est.lines.length, estTotal: Math.round(est.total), c1card: /C1/.test(N.Norms.ui.panel(A)),
  };
});

/* ---------- Scenarijai ---------- */
const SCN = [
  { id: 'SCN-01', title: 'Pirmas namas 120 m² su garažu', limit: 25, run: async (pg, h, S) => {
    await guideToBlank(pg, h);
    await drawHouse(pg, h, true);
    S.drawn = S.actions;
    await fixNorms(pg, h);
    await h.pause(800);
    await h.shot('scn01');
    const s = await state(pg);
    S.info = s;
    return [
      ['Šildomas bendrasis plotas 120 m² ± 3 %', Math.abs(s.grossHeated - 120) <= 3.6, `${s.grossHeated} m² (naudingasis ${s.stats.area} m², miegamųjų ${s.stats.bedrooms})`],
      ['Garažas – nešildoma zona, į šildomą plotą neįskaičiuojamas', s.garageCls && s.garageCls !== 'gyv' && s.garageCls !== 'pag', `garažo klasė „${s.garageCls}“, naudingasis plotas be garažo ${s.garageInStats} m²`],
      ['Stogas automatiškai per abu tūrius', s.roofHouse && s.roofGarage, `virš namo: ${s.roofHouse ? 'taip' : 'ne'}, virš garažo: ${s.roofGarage ? 'taip' : 'ne'}`],
      ['0 kritinių STR klaidų', s.errors.length === 0, s.errors.length ? s.errors.join('; ') : '0 klaidų' + (s.warnings.length ? `, įspėjimų ${s.warnings.length}` : '')],
      ['Sąmata sugeneruota (> 0 eilučių, suma su PVM)', s.estLines > 0 && s.estTotal > 0, `${s.estLines} eilučių, ${s.estTotal.toLocaleString('lt-LT')} T`],
      ['Energinės klasės kortelė rodo C1', s.c1card, s.c1card ? 'yra' : 'nėra'],
    ];
  } },
  { id: 'SCN-02', title: 'Sklypas su nuolydžiu (LKS-94)', limit: 15, note: 'be SCN-01 dalies', run: async (pg, h, S) => {
    await h.click('#start [data-msgo="start"]', 'Pradžios ekrane „Pradėti“ (gidas)');
    await h.click('#mission [data-ms="ok"]', 'Gidas: „Toliau“');
    await h.click('#mission [data-ms="btn"]', 'Gidas: „Tuščias lapas“', { wait: 900 });
    await h.click('#mission [data-ms="quit"]', 'Gidas: „Praleisti gidą“ (namas – kaip SCN-01)');
    const a0 = S.actions;
    await drawHouse(pg, h, false);
    S.excluded = S.actions - a0; // SCN-01 dalis neskaičiuojama
    // 4 kampai ir 6 aukščio taškai (nuolydis 8 % per 30 m į rytus), NTR išrašo formatu: Nr. X Y Z
    const z = (e) => (100 + 0.08 * (e - 581200)).toFixed(2);
    const C = [[6061240, 581200], [6061240, 581230], [6061200, 581230], [6061200, 581200]];
    const H = [[6061232, 581206], [6061232, 581224], [6061220, 581206], [6061220, 581224], [6061208, 581206], [6061208, 581224]];
    const txt = C.concat(H).map(([x, y], i) => `${i + 1} ${x.toFixed(2)} ${y.toFixed(2)} ${z(y)}`).join('\n');
    await h.click('#steps [data-step="ext"]', '„Išorė ir aplinka“');
    await h.click('#pb [data-lks="1"]', '„Ribų taškai LKS-94“');
    await h.fill('#lks-t', txt, 'Įklijuoja 4 kampus ir 6 aukščio taškus');
    await h.click('#dlg button[value="ok"]', '„Toliau“', { wait: 800 });
    await h.click('#dlg button[value="ok"]', '„Importuoti“', { wait: 1200 });
    if (await pg.$('#dlg[open] button[value="keep"]')) await h.click('#dlg button[value="keep"]', '„Palikti“ (aplinkos elementai)');
    await h.shot('scn02-sklypas');
    const s = await pg.evaluate(() => {
      const A = N.App, p = A.p, s = p.site, P = N.sitePolygon(p);
      const bb = N.G.bbox(P);
      const est = N.estimate(p);
      const earth = est.lines.filter((l) => l.unit === 'm³' && /grunt|žem|kasim|užpyl|iškas|planir/i.test(l.name)).map((l) => `${l.name} ${l.qty} m³`);
      // pjūvis, kertantis namą (pirmas tinkamas)
      let svg = '';
      for (const sc of N.Drawings.sectionsFor(p) || []) { const c = N.Drawings.contentSVG(p, 'sect', sc); if (c && c.svg && !/nekerta namo/.test(c.svg)) { svg = c.svg; break; } }
      const texts = [...svg.matchAll(/<text[^>]*>([^<]{2,60})/g)].map((m) => m[1]);
      const plan = A.plan.svg.innerHTML;
      return { n: P.length, w: Math.round(bb.w), d: Math.round(bb.h), north: s.north || 0, z0: s.z0, pts: (s.points || []).length, slope: s.slope,
        earth, plinth: texts.some((x) => /grindys|žemė/i.test(x)), marks: texts.filter((x, i, arr) => /grindys|žemė|±0/i.test(x) || /grindys|žemė|±0/i.test(arr[i + 1] || '')).join(' · '), z0txt: s.z0 != null && texts.some((x) => x.includes(s.z0.toFixed(2).replace('.', ','))),
        bdist: N.siteBoundaryDist(p), dist: /Mažiausias atstumas nuo namo iki ribos|Iki sklypo ribos tik/.test(document.querySelector('#pb').textContent), lines: [...A.plan.svg.querySelectorAll('.sdist text')].map((t) => t.textContent) };
    });
    S.info = s;
    return [
      ['Sklypas nubrėžtas tiksliai (kampai ± 10 mm)', s.n === 4 && Math.abs(s.w - 3000) <= 1 && Math.abs(s.d - 4000) <= 1, `${s.n} kampai, ${s.w / 100} × ${s.d / 100} m (laukta 30 × 40 m)`],
      ['Šiaurė teisinga', s.north === 0, `šiaurės kryptis ${s.north}° (LKS-94 X ašis – plano viršus)`],
      ['±0,000 susietas su absoliutine altitude', s.z0 != null && s.z0 > 99 && s.z0 < 104, `±0,000 = ${s.z0 != null ? s.z0.toFixed(2) + ' m' : '—'}; aukščio taškų ${s.pts}`],
      ['Cokolio aukštis matomas pjūvyje', s.plinth, s.plinth ? 'pjūvio žymės: ' + s.marks + (s.z0txt ? ' (su absoliutiniu aukščiu)' : '') : 'nerasta'],
      ['Žemės darbų kiekis (m³) sąmatoje', s.earth.length > 0, s.earth.join('; ') || 'nėra m³ eilučių'],
      ['Atstumų iki ribų linijos rodomos', s.dist && s.lines.length >= 4, `plane ${s.lines.length} linijos (${s.lines.join(', ')}); skydelyje „Sklypas“ ${s.dist ? 'mažiausias atstumas ' + (s.bdist / 100).toFixed(1) + ' m' : 'nerodoma'}`],
    ];
  } },
  { id: 'SCN-03', title: 'PDF klientui', limit: 6, needs: 'SCN-01', run: async (pg, h, S) => {
    // PDF sukuriamas (blob), bet nesiunčiamas: perimamas N.exportPDF rezultatas (programa rodo peržiūrą, atsisiunčia tik paspaudus)
    await pg.evaluate(() => {
      window.__pdf = null;
      const ex = N.exportPDF;
      N.exportPDF = async function (...a) { const b = await ex.apply(this, a); window.__pdf = b; window.__pdfName = (a[2] && a[2].kind) || 'full'; return b; };
      const ac = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__pdfName = this.download; return; } return ac.call(this); };
    });
    const t0 = Date.now();
    await h.click('#mbtn', 'Meniu „Projektas“');
    await h.click('#menu [data-m="pdf"]', '„Atsisiųsti PDF“');
    await h.click('#pdf-kind [data-k="client"]', '„Pristatymas klientui“');
    await h.click('#dlg button[value="ok"]', '„Kurti PDF“', { wait: 300 });
    await pg.waitForFunction(() => !!window.__pdf, null, { timeout: 120000 });
    const sec = (Date.now() - t0) / 1000;
    const s = await pg.evaluate(async () => {
      const b = window.__pdf, buf = new Uint8Array(await b.arrayBuffer());
      let txt = ''; for (let i = 0; i < buf.length; i += 65536) txt += String.fromCharCode.apply(null, buf.subarray(i, i + 65536));
      const pages = (txt.match(/\/Type\s*\/Page[^s]/g) || []).length;
      const imgs = (txt.match(/\/Subtype\s*\/Image/g) || []).length;
      return { size: b.size, pages, imgs, name: window.__pdfName || '', keys: (txt.match(/\b[a-z]+(\.[a-z]+){2,}\b/g) || []).filter((k) => /^(glossary|onboarding|app|ui)\./.test(k)).slice(0, 5) };
    });
    // PDF turinio sąrašas – iš PDF kūrimo (eksportas registruoja dalis), jei nepasiekiama – pagal puslapių skaičių
    const parts = await pg.evaluate(() => (N.exportPDF && N.exportPDF.lastParts) || null);
    S.info = Object.assign(s, { sec, parts });
    return [
      ['PDF sukurtas ≤ 20 MB', s.size > 0 && s.size <= 20 * 1024 * 1024, `${(s.size / 1048576).toFixed(1)} MB, ${s.pages} psl., ${s.imgs} paveikslai (${s.name})`],
      ['Lapai: titulinis, planas su eksplikacija, 4 fasadai, ≥ 2 renderiai, kaina su PVM ir data', parts ? ['cover', 'plan', 'elev', 'render', 'price'].every((k) => parts.some((x) => x.startsWith(k))) : s.pages >= 6 && s.imgs >= 2, parts ? parts.join(', ') : `puslapių ${s.pages}, paveikslų ${s.imgs} (dalių sąrašo eksportas nepateikia)`],
      ['Nėra i18n raktų tekste', !s.keys.length, s.keys.join(', ') || 'nerasta'],
      ['Generavimas < 30 s', sec < 30, sec.toFixed(1) + ' s'],
    ];
  } },
  { id: 'SCN-04', title: 'Dviaukštis 160 m² su laiptais', limit: 20, run: async (pg, h, S) => {
    await h.click('#start [data-msgo="start"]', 'Pradžios ekrane „Pradėti“ (gidas)');
    await h.click('#mission [data-ms="ok"]', 'Gidas: „Toliau“');
    await h.click('#mission [data-ms="btn"]', 'Gidas: „Tuščias lapas“', { wait: 900 });
    await h.click('#mission [data-ms="quit"]', 'Gidas: „Praleisti gidą“');
    await h.click('#steps [data-step="plan"]', '„Planas“');
    await h.click('#dock [data-tool="room"]', 'Įrankis „Kambarys“');
    await h.fitView([-100, -100, 1000, 1000]);
    await h.drag([0, 0], [900, 900], '1 aukštas: kontūras 9 × 9 m');
    await h.click('#addUp', '„+ aukštas“', { wait: 900 });
    if (await pg.$('#dlg[open] button[value="copy"]')) await h.click('#dlg button[value="copy"]', '„Kopijuoti kontūrą“ (2 aukštas)', { wait: 900 });
    if (await pg.evaluate(() => N.getLevel(N.App.p, N.App.level).height !== 280)) {
      if (!(await pg.$('#pb #f-lh'))) await h.click('#dock [data-tool="select"]', 'Įrankis „Žymėti“ (aukšto nustatymai)');
      if (!(await pg.$('#pb #f-lh'))) await h.click('#flist [data-lv="1"]', '„2 aukštas“ (aukšto nustatymai)');
      await h.fill('#pb #f-lh', '280', '2 aukšto lubų aukštis 280 cm');
    }
    else { await h.click('#dock [data-tool="room"]', 'Įrankis „Kambarys“'); await h.drag([0, 0], [900, 900], '2 aukštas: kontūras 9 × 9 m'); }
    await h.click('#flist [data-lv="0"]', '„1 aukštas“', { wait: 700 });
    await h.click('#dock [data-tool="stairs"]', 'Įrankis „Laiptai“');
    await h.click('#pb [data-cat="stairs-straight"]', '„Tiesūs laiptai“');
    await h.clickAt([150, 450], 'Padeda laiptus prie sienos');
    await h.key('Escape', 'Esc – baigti dėti');
    await h.pause(600);
    await h.shot('scn04');
    const s = await pg.evaluate(() => {
      const A = N.App, p = A.p, st = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs);
      const g = st ? N.stairGeom(st, p) : null;
      const up = p.rooms.filter((r) => r.level === 1 && !N.isOutdoor(r));
      const netUp = up.reduce((s, r) => s + N.roomNetArea(p, r), 0), axUp = up.reduce((s, r) => s + Math.abs(N.G.area(r.pts)) / 1e4, 0);
      const dn = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).reduce((s, r) => s + N.roomNetArea(p, r), 0);
      const est = N.estimate(p);
      const dm = st ? N.itemDims(st) : null;
      return { levels: p.levels.length, h: p.levels.map((l) => l.height), st: !!st, g, netUp: +netUp.toFixed(1), netDn: +dn.toFixed(1), axUp: +axUp.toFixed(1), hole: dm ? +(dm.w * dm.d / 1e4).toFixed(2) : 0,
        lai: est.lines.filter((l) => /^LAI-/.test(l.id)).map((l) => `${l.id} ${l.name} ${l.qty} ${l.unit}`), rail: g && g.rail ? JSON.stringify(g.rail).slice(0, 80) : null };
    });
    S.info = s;
    const g = s.g || {};
    return [
      ['2 aukštai po ~80 m², aukšto aukštis 2 800 mm', s.levels === 2 && s.h.every((x) => x === 280) && Math.abs(s.netDn - 80) < 8, `aukštų ${s.levels}, aukščiai ${s.h.join(', ')} cm, 1 a. ${s.netDn} m², 2 a. ${s.netUp} m²`],
      ['Pakopos pagal STR (h 15–19 cm, b ≥ 25 cm, 2h + b = 60–65 cm)', s.st && g.h >= 15 && g.h <= 19 && g.b >= 25 && g.rule >= 60 && g.rule <= 65, s.st ? `${g.n} pakopos, h ${g.h} cm, b ${g.b} cm, 2h + b = ${g.rule} cm` : 'laiptų nėra'],
      ['Anga perdangoje atimta iš 2 aukšto ploto', s.st && s.netUp < s.netDn - s.hole * 0.8, `2 a. ${s.netUp} m², 1 a. ${s.netDn} m², laiptų anga ${s.hole} m²`],
      ['Turėklai yra', !!s.rail && s.lai.some((x) => /LAI-04/.test(x)), s.rail ? 'turėklai: ' + s.lai.filter((x) => /LAI-04/.test(x)).join('') : 'nėra'],
      ['Laiptai sąmatoje (LAI eilutė)', s.lai.length > 0, s.lai.join('; ') || 'nėra'],
    ];
  } },
  { id: 'SCN-05', title: 'Statybos leidimo paketas', limit: 5, needs: 'SCN-02', run: async (pg, h, S) => {
    // PDF sukuriamas (blob), bet nesiunčiamas: perimamas N.exportPDF rezultatas (programa rodo peržiūrą, atsisiunčia tik paspaudus)
    await pg.evaluate(() => {
      window.__pdf = null;
      const ex = N.exportPDF;
      N.exportPDF = async function (...a) { const b = await ex.apply(this, a); window.__pdf = b; window.__pdfName = (a[2] && a[2].kind) || 'full'; return b; };
      const ac = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__pdfName = this.download; return; } return ac.call(this); };
    });
    await h.click('#mbtn', 'Meniu „Projektas“');
    const zip = await pg.$('#menu [data-m="ppzip"], #menu [data-m="permit"]');
    await h.click('#menu [data-m="pp"]', '„Statybos leidimo paketas (PP)“', { wait: 1200 });
    if (await pg.$('#dlg[open] button[value="ok"]')) await h.click('#dlg button[value="ok"]', '„Kurti PDF“', { wait: 300 });
    await pg.waitForFunction(() => !!window.__pdf, null, { timeout: 180000 });
    const s = await pg.evaluate(async () => {
      const b = window.__pdf, buf = new Uint8Array(await b.arrayBuffer());
      let txt = ''; for (let i = 0; i < buf.length; i += 65536) txt += String.fromCharCode.apply(null, buf.subarray(i, i + 65536));
      return { type: b.type, size: b.size, name: window.__pdfName, pages: (txt.match(/\/Type\s*\/Page[^s]/g) || []).length };
    });
    S.info = Object.assign(s, { zipMenu: !!zip });
    return [
      ['ZIP su PP/ (B1–B11), DXF/, IFC/, Kontrolinis-sarasas.pdf', /zip/.test(s.type), `sukurtas ${s.name} (${s.type}, ${(s.size / 1048576).toFixed(1)} MB, ${s.pages} psl.) – ZIP paketo funkcijos programoje nėra; DXF ir IFC – atskiri meniu punktai`],
      ['Antraštinės lentelės su tuščiais PV laukais, užrašas „juodraštis, pasirašo projekto vadovas“', null, 'neautomatizuota šiame teste (tikrina tests/pp-paketas.js, agentas A)'],
      ['IFC atsidaro IfcOpenShell', null, 'neautomatizuota (IfcOpenShell aplinkoje nėra)'],
    ];
  } },
  { id: 'SCN-06', title: 'A++ nepasiekta → pataisoma', limit: 3, needs: 'SCN-01', run: async (pg, h, S) => {
    // įvestis: oro šilumos siurblys, be PV (nustatoma skiltyje „Išorė ir aplinka → Inžinerija“; neįskaičiuojama)
    const a0 = S.actions;
    await h.click('#steps [data-step="ext"]', '„Išorė ir aplinka“');
    await h.click('#pb .extnav [data-extab="eng"]', 'Skirtukas „Inžinerija“');
    const pv = await pg.$('#pb [data-solar="0"], #pb #fe-pv, #pb [data-pv="0"]');
    if (pv) { const tag = await pv.evaluate((e) => e.tagName); if (tag === 'SELECT') { await pg.selectOption('#pb #fe-pv', '0'); h.note('Saulės elektrinė: nėra'); } else await h.click('#pb [data-solar="0"], #pb [data-pv="0"]', 'Saulės elektrinė: nėra'); }
    S.excluded = S.actions - a0;
    const before = await pg.evaluate(() => { const e = N.Norms.calc ? N.Norms.calc.energy(N.App.p) : null; const p = N.App.p; return { u: JSON.stringify(p.utilities || {}), cls: (N.Norms.check(p).find((x) => x.code === 'energy') || {}).title || null }; });
    await h.click('#steps [data-step="cost"]', '„Sąmata“');
    await h.click('#pb [data-act="norms"]', '„Normos ir energija – Plačiau“');
    const card = await pg.evaluate(() => { const f = [...document.querySelectorAll('#pb .nf')].find((b) => /A\+\+|energ/i.test(b.textContent)); return f ? f.textContent.replace(/\s+/g, ' ').slice(0, 300) : ''; });
    const fixSel = await pg.evaluate(() => { const f = [...document.querySelectorAll('#pb .nf')].find((b) => /A\+\+|energ/i.test(b.textContent)); if (!f) return null; const i = f.dataset.nf; const b = document.querySelector(`#pb [data-nfix="${i}"]`); return b ? `#pb [data-nfix="${i}"]` : null; });
    if (fixSel) await h.click(fixSel, 'Priima pasiūlymą (1 paspaudimas)', { wait: 900 });
    const s = await pg.evaluate(() => {
      const p = N.App.p, ch = N.Norms.check(p), en = ch.find((x) => /A\+\+|energ/i.test(x.title));
      const est = N.estimate(p);
      return { solar: (p.utilities || {}).solar, enErr: en ? en.severity + ': ' + en.title : null, pv: est.lines.filter((l) => /saulės elektrin|fotovolt|\bPV\b/i.test(l.name)).map((l) => `${l.name} ${Math.round(l.t)} T`) };
    });
    S.info = Object.assign(s, { before, card, fixSel });
    return [
      ['Kortelė rodo, kuri sąlyga netenkinama ir kiek trūksta', /AEI|atsinaujin|C1|C2|Kers/i.test(card), card || 'A++ kortelės nėra (pradinė klasė: ' + (before.cls || 'A++ jau pasiekta') + ')'],
      ['Pasiūlymas „Pridėti PV“ priimamas 1 paspaudimu', !!fixSel, fixSel ? 'mygtukas yra' : 'mygtuko nėra'],
      ['Po to visos A++ sąlygos tenkinamos', !s.enErr, s.enErr || 'energinės klasės pažeidimų nėra'],
      ['PV kaina sąmatoje', s.pv.length > 0, s.pv.join('; ') || 'nėra'],
    ];
  } },
  { id: 'SCN-07', title: 'Namas per arti sklypo ribos', limit: 2, needs: 'SCN-02', run: async (pg, h, S) => {
    // įvestis: SCN-02 sklypas pastumtas taip, kad iki ribos liktų 2,0 m (importo dialoge „Pastumti į dešinę, m“; neįskaičiuojama)
    const a0 = S.actions;
    const dx = await pg.evaluate(() => { const p = N.App.p, P = N.sitePolygon(p), bb = N.G.bbox(p.rooms.filter((r) => !N.isOutdoor(r) && r.level === 0).flatMap((r) => r.pts)), sb = N.G.bbox(P), e = p.settings.extWall / 2; return ((bb.x0 - e - 200) - sb.x0) / 100; });
    await h.click('#steps [data-step="ext"]', '„Išorė ir aplinka“');
    await h.click('#pb .extnav [data-extab="site"]', 'Skirtukas „Sklypas“');
    await h.click('#pb [data-lks="1"]', '„Ribų taškai LKS-94“');
    await h.fill('#lks-t', '1 6061240.00 581200.00\n2 6061240.00 581230.00\n3 6061200.00 581230.00\n4 6061200.00 581200.00', 'Įklijuoja ribų taškus');
    await h.click('#dlg button[value="ok"]', '„Toliau“', { wait: 800 });
    const cur = await pg.evaluate(() => +document.querySelector('#sv-dx').value || 0);
    await h.fill('#sv-dx', (cur + dx).toFixed(2), 'Pastumti sklypą (namas 2,0 m nuo ribos)');
    await h.click('#dlg button[value="ok"]', '„Importuoti“', { wait: 1200 });
    if (await pg.$('#dlg[open] button[value="keep"]')) await h.click('#dlg button[value="keep"]', '„Palikti“ (aplinkos elementai)');
    S.excluded = S.actions - a0;
    const w = await pg.evaluate(() => { const f = N.Norms.check(N.App.p).find((x) => x.code === 'boundary' || /ribos/i.test(x.title)); return f ? { sev: f.severity, title: f.title, text: f.text, fix: f.fix, fx: f.fx || null } : null; });
    // perspėjimas – „Sklypas“ skydelyje (ten naujokas jau yra) ir normų sąraše (raudonas); pasiūlymai – abiejose vietose
    const btns = await pg.evaluate(() => { const w = document.querySelector('#pb .warn [data-sfit], #pb .warn [data-sconsent]'); const box = w ? w.closest('.warn') : null; return box ? { txt: box.textContent.replace(/\s+/g, ' ').slice(0, 200), fixes: [...box.querySelectorAll('button')].map((b) => b.textContent.trim()) } : null; });
    await h.shot('scn07');
    let after = w ? w.sev : null;
    const fix = btns && btns.fixes.find((t) => /Pastumti/i.test(t));
    if (fix) { await h.click('#pb [data-sfit]', `„${fix}“ (Sklypas skydelyje)`, { wait: 900 }); after = await pg.evaluate(() => { const f = N.Norms.check(N.App.p).find((x) => x.code === 'boundary'); return f ? f.severity : null; }); }
    const d2 = await pg.evaluate(() => N.siteBoundaryDist(N.App.p));
    S.info = { dx, w, btns, after, d2 };
    return [
      ['Raudonas STR perspėjimas su norma ir šaltiniu', !!w && w.sev === 'klaida' && /STR 2\.02\.12/.test(w.text), w ? `${w.sev}: „${w.title}“ – ${w.text.slice(0, 160)}; skydelyje „Sklypas“: ${btns ? btns.txt : '—'}` : 'perspėjimo nėra'],
      ['Du pasiūlymai: „Pastumti iki normos“ ir „Reikia kaimyno sutikimo“', !!btns && btns.fixes.some((t) => /Pastumti/i.test(t)) && btns.fixes.some((t) => /sutikim/i.test(t)), btns ? (btns.fixes.join(' / ') || 'mygtukų nėra; patarimas: ' + (w && w.fix)) : 'kortelės nėra'],
      ['Pasirinkus „Pastumti“, perspėjimas dingsta', !!fix && !after, fix ? (after ? 'liko: ' + after : `dingo; iki ribos dabar ${(d2 / 100).toFixed(1)} m`) : 'nėra ką spausti'],
    ];
  } },
  { id: 'SCN-09', title: 'Elektros planas ir kaina', limit: 7, limitNote: '1 generavimas + 2 × 3 pakeitimai', needs: 'SCN-01', run: async (pg, h, S) => {
    await h.click('#steps [data-step="finish"]', '„Apdaila“');
    await h.click('#dock [data-tool="eng"]', 'Įrankis „Inžinerija“', { wait: 800 });
    await h.click('#pb [data-eng="gen"]', '„Generuoti elektros, vandens ir vėdinimo planus“', { wait: 1500 });
    const q = await pg.evaluate(() => {
      const p = N.App.p, E = (p.eng && p.eng.elec) || [], G = N.G;
      const rooms = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r));
      const inR = (r, t) => E.filter((e) => t.test(e.t) && G.inPoly([e.x, e.y], r.pts)).length;
      const per = rooms.map((r) => ({ n: r.name, sw: inR(r, /^sw|switch|^w\d|dim/), li: inR(r, /light|lamp|^l\d|ceil|spot/), so: inR(r, /socket|s400/) }));
      const sock = E.find((e) => e.t === 'socket');
      return { per, n: E.length, sock: sock ? { id: sock.id, x: sock.x, y: sock.y } : null, types: [...new Set(E.map((e) => e.t))].join(',') };
    });
    const cnt = () => pg.evaluate(() => { const p = N.App.p, E = (p.eng && p.eng.elec) || []; const est = N.estimate(p); const ele = est.lines.filter((l) => /ELE-0[1-3]|rozet/i.test(l.id + ' ' + l.name)); const so = E.filter((e) => e.t === 'socket' || e.t === 's400'); return { sock: so.length, sockN: so.reduce((s, e) => s + (e.n || 1), 0), est: ele.map((l) => `${l.id} ${l.name} ${l.qty}`).join('; '), estSock: ele.filter((l) => /rozet/i.test(l.name)).reduce((s, l) => s + l.qty, 0) }; });
    const c0 = await cnt();
    // pašalinti vieną rozetę: spustelėti ją plane ir Delete
    if (q.sock) { await h.clickAt([q.sock.x, q.sock.y], 'Spusteli rozetę'); await h.key('Delete', 'Delete – pašalinti rozetę'); }
    const c1 = await cnt();
    // pridėti dvi: simbolių paletėje „Dviguba rozetė“, tada spustelėti ant sienų
    const t0 = Date.now();
    if (!(await pg.$('#pb .engpal[open]'))) await h.click('#pb .engpal summary', '„Simbolių biblioteka – dėti rankiniu būdu“');
    await h.click('#pb [data-engsym="socket2"]', '„Dviguba rozetė“');
    await h.clickAt([200, 2], 'Rozetė prie sienos');
    await h.clickAt([500, 2], 'Dar viena rozetė');
    const c2 = await cnt();
    const ms = Date.now() - t0;
    // perskaičiavimo trukmė po pakeitimo: sąmata + inžinerijos kiekiai (tai, ką programa daro po kiekvieno pakeitimo)
    const calc = await pg.evaluate(() => { const p = N.App.p; const t = performance.now(); for (let k = 0; k < 5; k++) { p._rev = (p._rev || 0) + 1; N.estimate(p); } return Math.round((performance.now() - t) / 5); });
    await h.shot('scn09');
    S.info = { q, c0, c1, c2 };
    const bad = q.per.filter((r) => !(r.sw >= 1 && r.li >= 1));
    return [
      ['Kiekviename kambaryje ≥ 1 jungiklis ir ≥ 1 šviestuvas', !bad.length, bad.length ? 'trūksta: ' + bad.map((r) => `${r.n} (jung. ${r.sw}, šv. ${r.li})`).join('; ') : `${q.per.length} kambariai OK`],
      ['Rozetės pagal kambario tipą', q.per.filter((r) => r.so > 0).length >= q.per.length - 2, q.per.map((r) => `${r.n}: ${r.so}`).join(', ')],
      ['Simbolių skaičius = ELE kiekiai sąmatoje (po redagavimo)', c2.sock === c2.estSock || c2.sockN === c2.estSock, `rozečių simbolių plane ${c0.sock} → ${c1.sock} → ${c2.sock} (lizdų ${c0.sockN} → ${c1.sockN} → ${c2.sockN}); sąmatoje ${c0.estSock} → ${c1.estSock} → ${c2.estSock} (${c2.est})`],
      ['Pakeitimai pereina į sąmatą (tiek pat, kiek plane)', c1.estSock - c0.estSock === c1.sock - c0.sock && c2.estSock - c1.estSock === c2.sock - c1.sock, `plane ${c1.sock - c0.sock}, ${c2.sock - c1.sock >= 0 ? '+' : ''}${c2.sock - c1.sock}; sąmatoje ${c1.estSock - c0.estSock}, ${c2.estSock - c1.estSock >= 0 ? '+' : ''}${c2.estSock - c1.estSock}`],
      ['Po redagavimo kiekiai atsinaujina < 300 ms', calc < 300, `sąmatos ir inžinerijos kiekių perskaičiavimas ${calc} ms (vidurkis iš 5)`],
    ];
  } },
];

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const results = [];
  const carry = {}; // projektai, kuriuos naudoja kiti scenarijai (SCN-01 → 03, 06, 09; SCN-02 → 05, 07)
  for (const sc of SCN) {
    if (ONLY.length && !ONLY.includes(sc.id)) continue;
    const S = { id: sc.id, actions: 0, excluded: 0, log: [], overlaps: [], errs: [] };
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => S.errs.push('PAGEERR: ' + e.message));
    pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated/.test(m.text())) S.errs.push(m.text().slice(0, 200)); });
    await pg.goto(URL0(), { timeout: 90000 });
    await pg.evaluate(() => localStorage.clear());
    if (sc.needs && carry[sc.needs]) { await pg.evaluate((j) => { localStorage.setItem('nk-scn', j); }, carry[sc.needs]); }
    await pg.reload({ timeout: 90000 }); await pg.waitForTimeout(1500);
    if (sc.needs) {
      if (!carry[sc.needs]) { results.push({ sc, S, checks: [['Paleidžiama po ' + sc.needs, false, sc.needs + ' nepavyko ar nebuvo paleistas']], sec: 0 }); await ctx.close(); continue; }
      // ankstesnio scenarijaus projektas atidaromas kaip naujokas: „Mano projektai“ (įkeliama iš JSON – neįskaičiuojama)
      await pg.evaluate(() => { const p = JSON.parse(localStorage.getItem('nk-scn')); N.App.setProject(N.normalize(p), true); N.App.showStart(false); N.App.setStep('plan'); N.App.plan.fit(); });
      await pg.waitForTimeout(800);
    }
    const h = helpers(pg, S);
    const t0 = Date.now();
    let checks;
    try { checks = await sc.run(pg, h, S); } catch (e) { checks = [['Scenarijus įvykdytas iki galo', false, String(e.message || e).split('\n')[0].slice(0, 200)]]; await h.shot(sc.id.toLowerCase().replace('-', '') + '-klaida').catch(() => {}); }
    const sec = (Date.now() - t0) / 1000;
    if (['SCN-01', 'SCN-02'].includes(sc.id)) carry[sc.id] = await pg.evaluate(() => JSON.stringify(N.App.p)).catch(() => null);
    results.push({ sc, S, checks, sec });
    const counted = S.actions - S.excluded;
    console.log(`${sc.id} ${sc.title}: ${checks.every((c) => c[1] !== false) && counted <= sc.limit && !S.errs.length ? 'PAVYKO' : 'NEPAVYKO'} · veiksmų ${counted}/${sc.limit}${S.excluded ? ` (+${S.excluded} įvesties)` : ''} · ${sec.toFixed(1)} s · klaidų ${S.errs.length} · uždengimų ${S.overlaps.length}`);
    checks.forEach(([n, ok, d]) => console.log(`   ${ok === null ? '–' : ok ? '✓' : '✗'} ${n}: ${d}`));
    S.overlaps.forEach((o) => console.log('   ⚠ ' + o));
    S.errs.slice(0, 3).forEach((o) => console.log('   ! ' + o));
    await ctx.close();
  }
  await b.close(); srv.close();

  /* ---------- Ataskaita ---------- */
  const ok = (r) => r.checks.every((c) => c[1] !== false) && r.S.actions - r.S.excluded <= r.sc.limit && !r.S.errs.length;
  const L = ['# Naujoko scenarijai (SCN-01–07, SCN-09)', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/scenarijai.js\``, '',
    'Scenarijai – iš kainų pokalbio dokumento skilties „Testavimo radiniai“. Playwright atlieka juos kaip naujokas: tik spustelėjimai, tempimai ir klavišai (N.* – tik būsenai tikrinti ir koordinatėms apskaičiuoti), pradedant nuo gido pradžios ekrane. „Uždengimas“ – kai spaudžiamą vietą dengia kitas elementas (kortelė, pranešimas, skydelis). SCN-08 ir SCN-10 – agento D.', '',
    '| Scenarijus | Rezultatas | Veiksmai / riba | Laikas | Konsolės klaidos | Uždengimai |', '|---|---|---|---|---|---|',
    ...results.map((r) => `| ${r.sc.id} ${r.sc.title} | ${ok(r) ? 'PAVYKO' : '**NEPAVYKO**'} | ${r.S.actions - r.S.excluded} / ${r.sc.limit}${r.S.excluded ? ` (+${r.S.excluded} įvesties)` : ''} | ${r.sec.toFixed(1)} s | ${r.S.errs.length} | ${r.S.overlaps.length} |`), ''];
  const r1 = results.find((r) => r.sc.id === 'SCN-01');
  if (r1) {
    const n = r1.S.actions;
    L.push('## SCN-01 su gidu – naujoko laikas', '', `Veiksmų: ${n}. Tipiškas naujoko veiksmas trunka 3–5 s (perskaityti kortelę, rasti mygtuką, spustelėti), todėl laikas ≈ **${Math.round(n * 3 / 60 * 10) / 10}–${Math.round(n * 5 / 60 * 10) / 10} min** (tikslas ≤ 10 min) – ${n * 5 <= 600 ? 'tikslas pasiektas' : 'tikslas nepasiektas'}. Automatinis perėjimas truko ${r1.sec.toFixed(0)} s.`, '');
  }
  L.push('## Rasta ir pataisyta (agentas C2)', '',
    '- **SCN-01 – veiksmų per daug (43, riba 25).** Naujokas pats turi: nubrėžti 8 patalpas, pakeisti 3 tipus, įdėti 4 langus, 4 kartus „Padidinti langus“ (numatytas langas per mažas 1:8 santykiui), 7 duris (be durų į kiekvieną patalpą – STR klaida). Siūlymai: vienas mygtukas „Pataisyti visas“ normų skydelyje; „Pridėti trūkstamas duris“ (durys į koridorių ar gretimą patalpą); didesnis numatytas langas gyvenamiesiems kambariams; garažą atpažinti pagal dydį ir vietą prie namo. Su gidu – 43 × 3–5 s ≈ 2–4 min. (tikslas ≤ 10 min. pasiektas).',
    '- **Pataisyta: pasirinkimo juosta uždengdavo kitą sieną** (SCN-01: įdėjus duris, plaukiojanti juosta „pasukti / kopijuoti / trinti“ uždengdavo vietą, kur dedamos kitos durys, todėl spustelėjimas pataikydavo į juostą). Dabar juosta nerodoma, kol parinktas durų, lango ar braižymo įrankis (app.js renderMini).',
    '- **Pastebėta (nepataisyta): prisitraukimas per stiprus, kai planas nutolintas** – 12 px tolerancija esant 0,17 px/cm mastui yra ~70 cm, todėl 3,5 m gylio garažas prisitraukia prie 4,0 m (gretimos patalpos kampo). Siūlymas: tolerancija ne daugiau kaip ~25 cm arba prisitraukimo žymė, kurią matytų naujokas.',
    '- **Pataisyta: LKS-94 aukščio taškai virsdavo ribos kampais** (SCN-02: 4 kampai + 6 aukščio taškai → 8 kampų sklypas, namas „už ribų“). Dabar taškai su Z sklypo viduje – tik aukščio taškai, ribos kampai – iškilojo apvalkalo viršūnės (survey.js coordsToDXF).',
    '- **Pataisyta: importuojant neišsaugodavo ±0,000 absoliutinio aukščio** – brėžiniai ir PP jo laukė (p.site.z0), bet importas jo nerašė. Dabar išsaugomas (survey.js apply).',
    '- **Pataisyta: importo dialogo laukeliai „Pastumti …, m“ priimdavo tik 0,5 m kartotinius** (naršyklė neleisdavo importuoti 4,1 m); dabar bet koks skaičius (survey.js step="any").',
    '- **Pridėta: atstumų iki sklypo ribų linijos plane** (Išorė ir aplinka, 4 kryptys nuo namo, raudona – arčiau nei 3 m; siteui.js).',
    '- **Pridėta: laiptų anga perdangoje atimama iš viršutinio aukšto ploto** (SCN-04; model.js roomNetArea ir norms.js netArea). Agento B rankinis plotų skaičiavimas (nb4/hand-eval.js) papildytas ta pačia taisykle.',
    '- **Pridėta: „Arti sklypo ribos“ – raudona klaida su šaltiniu (STR 2.02.12:2026 10 p.) ir du pasiūlymai** „Pastumti iki normos“ (sklypas pastumiamas, namas lieka vietoje) ir „Bus kaimyno sutikimas“ – normų skydelyje ir skiltyje „Sklypas“ (norms.js, siteplan.js). Leidimo kontroliniame sąraše (A7) sutikimo pažymėjimas dar nerodomas – agentui A.',
    '- **SCN-03 PDF per ilgai (> 30 s)** šioje aplinkoje be GPU ir su 10–17 apkrova; su tikra GPU nematuota.',
    '- **SCN-05: ZIP leidimo paketo funkcijos nėra** – yra PP PDF (21 psl.), DXF ir IFC atskirais meniu punktais. Reikia sprendimo: ZIP su PP/, DXF/, IFC/ ir kontroliniu sąrašu (agentas A).',
    '- **SCN-09: sąmatoje viena rozetė daugiau nei plane** (pastovus +1; pakeitimai pereina teisingai: −1, +2). Agentui E.',
    '- **SCN-09 veiksmų 9 (riba 7):** inžinerijos įrankis yra tik skiltyse „Apdaila“ ir „Išorė“, o simbolių biblioteka – suskleistame bloke.', '');
  results.forEach((r) => {
    L.push(`## ${r.sc.id} ${r.sc.title}`, '', `Riba: ${r.sc.limit} veiksmų${r.sc.note ? ' (' + r.sc.note + ')' : ''}. Atlikta: ${r.S.actions - r.S.excluded}${r.S.excluded ? `, dar ${r.S.excluded} – įvesties paruošimas (neskaičiuojama)` : ''}. Laikas ${r.sec.toFixed(1)} s.`, '',
      '| Laukiamas rezultatas | | Faktas |', '|---|---|---|', ...r.checks.map(([n, o, d]) => `| ${n} | ${o === null ? '–' : o ? '✓' : '✗'} | ${String(d).replace(/\|/g, '/')} |`), '');
    if (r.S.overlaps.length) L.push('Uždengimai:', '', ...r.S.overlaps.map((o) => '- ' + o), '');
    if (r.S.errs.length) L.push('Konsolės klaidos:', '', ...r.S.errs.slice(0, 5).map((o) => '- `' + o + '`'), '');
    L.push('<details><summary>Veiksmai</summary>', '', ...r.S.log.map((x) => '- ' + x), '', '</details>', '');
  });
  fs.writeFileSync(path.join(REP, 'scenarijai.md'), L.join('\n') + '\n');
  fs.writeFileSync(path.join(IMG, 'rezultatai.json'), JSON.stringify(results.map((r) => ({ id: r.sc.id, ok: ok(r), actions: r.S.actions - r.S.excluded, excluded: r.S.excluded, limit: r.sc.limit, sec: r.sec, errs: r.S.errs, overlaps: r.S.overlaps, checks: r.checks, info: r.S.info })), null, 1));
  console.log(results.every(ok) ? 'SCENARIJAI: visi pavyko' : `SCENARIJAI: pavyko ${results.filter(ok).length} iš ${results.length}`);
})().catch((e) => { console.error(e); process.exit(2); });
