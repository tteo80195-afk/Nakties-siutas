/* Testuotojo scenarijai SCN-08 „Mažas namas“ ir SCN-10 „Atšaukimas (50 žingsnių)“.
   Playwright: tikri pelės paspaudimai, tempimai ir klaviatūra (N.* – tik būsenai skaityti ir plano vaizdo masteliui nustatyti).
   SCN-10: 50 mišrių žingsnių → 50 × Ctrl+Z → 50 × Ctrl+Y / Ctrl+Shift+Z. Po kiekvieno atšaukimo projektas lygus
   būsenai prieš tą žingsnį, o 2D planas, 3D scena ir sąmata – tokie pat kaip tada; po pakartojimų – galutinė būsena.
   SCN-08: naujokas nuo nulio braižo ~55 m² vieno aukšto namą (2 kambariai + WC + virtuvė): normos, sąmata už m²,
   automatinis stogas, A++ patikra ir ar UI elementai nesidengia.
   Paleidimas: node tests/scenarijai-08-10.js   (PHASES=10,08 – kurias dalis vykdyti; OUT=katalogas ataskaitai/nuotraukoms) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const PHASES = (process.env.PHASES || '10,08').split(',');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REPORT = { scn10: null, scn08: null };

async function openApp(b, vp) {
  const ctx = await b.newContext({ viewport: vp || { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|GPU stall|WebGL/.test(m.text())) errs.push('ERR ' + m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  return { ctx, pg, errs };
}

/* ---------- bendri pagalbininkai (pg) ---------- */
function helpers(pg) {
  const H = {};
  H.fitView = (x0, y0, x1, y1) => pg.evaluate(([x0, y0, x1, y1]) => { // vaizdo mastelis (vartotojas priartintų ratuku): laisva plano dalis tarp aukštų stulpelio ir mastelio mygtukų
    const pl = N.App.plan, r = pl.svg.getBoundingClientRect(), lc = document.querySelector('.lcol').getBoundingClientRect();
    const L = Math.max(r.left, lc.right) + 30, R = r.right - 80, T = r.top + 90, B = r.bottom - 120;
    const s = Math.min((R - L) / (x1 - x0), (B - T) / (y1 - y0));
    pl.view.s = s; pl.view.x = L - r.left + ((R - L) - (x1 - x0) * s) / 2 - x0 * s; pl.view.y = T - r.top + ((B - T) - (y1 - y0) * s) / 2 - y0 * s; pl.render();
  }, [x0, y0, x1, y1]);
  H.scr = (x, y) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, [x, y]);
  H.drag = async (a, b) => { const p = await H.scr(...a), q = await H.scr(...b); await pg.mouse.move(p[0], p[1]); await pg.mouse.down(); await pg.mouse.move(q[0], q[1], { steps: 8 }); await pg.mouse.up(); };
  H.clickAt = async (x, y, opt) => { const p = await H.scr(x, y); await pg.mouse.move(p[0], p[1]); await pg.mouse.click(p[0], p[1], opt || {}); };
  H.click = async (sel) => { await pg.waitForSelector(sel, { state: 'visible', timeout: 10000 }); await pg.click(sel); await pg.waitForTimeout(120); };
  H.tool = (t) => H.click(`#dock [data-tool="${t}"]`);
  // E1.4: vienu paspaudimu niekas nejuda – daiktas (siena, langas) pirma aktyvuojamas dukart paspaudus, tada tempiamas
  H.dragObj = async (a, b) => { const p = await H.scr(...a); await pg.mouse.dblclick(p[0], p[1]); await pg.waitForTimeout(600); await H.drag(a, b); };
  H.fill = async (sel, v) => { await pg.waitForSelector(sel, { state: 'visible' }); await pg.fill(sel, String(v)); await pg.press(sel, 'Tab'); await pg.waitForTimeout(150); };
  H.esc = async (n = 1) => { for (let i = 0; i < n; i++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(60); } };
  H.blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  return H;
}

/* Būsenos parašai: projektas (be _rev/updated/sim), 2D SVG, 3D scena, sąmata, aukštas. */
const SIG_FN = () => {
  const A = N.App, p = A.p;
  const { _rev, updated, sim, ...rest } = p;
  const json = JSON.stringify(rest);
  const canon = (o) => (Array.isArray(o) ? o.map(canon) : o && typeof o === 'object' ? Object.keys(o).sort().reduce((m, k) => ((m[k] = canon(o[k])), m), {}) : o);
  // 2D: kas nupiešta dabartiniame aukšte
  const svg = A.plan.svg;
  const ids = (k) => [...new Set([...svg.querySelectorAll(`[data-k="${k}"]`)].map((e) => e.dataset.id))].sort().join(",");
  const li = A.level;
  const want = {
    r: p.rooms.filter((r) => r.level === li).map((r) => r.id).sort().join(','),
    o: p.openings.filter((o) => o.level === li).map((o) => o.id).sort().join(','),
  };
  const diff = (a, b) => { const A = a ? a.split(',') : [], B = b ? b.split(',') : []; return A.filter((x) => !B.includes(x)).concat(B.filter((x) => !A.includes(x)).map((x) => '+' + x)).join(' '); };
  const d2 = { r: ids('r') === want.r, o: ids('o') === want.o, dr: diff(want.r, ids('r')), do: diff(want.o, ids('o')), items: [...svg.querySelectorAll('[data-k="i"]')].length, rooms: svg.querySelectorAll('[data-k="r"]').length };
  // 3D
  let d3 = null;
  const v = A.v3;
  if (v && v.root) {
    let meshes = 0, tri = 0;
    v.root.traverse((o) => { if (o.isMesh && o.geometry) { meshes++; const g = o.geometry; tri += g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0); } });
    const bb = new THREE.Box3().setFromObject(v.root);
    d3 = { same: v.p === p, meshes, tri, bb: bb.isEmpty() ? '∅' : [bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z].map((x) => x.toFixed(2)).join(',') };
  }
  const e = N.estimate(p);
  return {
    json, canon: JSON.stringify(canon(rest)), histOk: A.hist.last === json, histDiff: A.hist.last === json ? '' : (() => { const a = A.hist.last || '', i = [...json].findIndex((c, k) => c !== a[k]); return json.slice(Math.max(0, i - 80), i + 80) + ' ≠ ' + a.slice(Math.max(0, i - 80), i + 80); })(), u: A.hist.u.length, r: A.hist.r.length,
    d2, d3, est: Math.round(e.total), net: +e.net.toFixed(2), level: li, levelOk: p.levels.some((l) => l.idx === li),
    undoBtn: !document.querySelector('#undo').disabled, redoBtn: !document.querySelector('#redo').disabled,
    roofs: (p.roofs || []).length, nLevels: p.levels.length,
  };
};

/* ================= SCN-10 ================= */
async function scn10(b) {
  const { ctx, pg, errs } = await openApp(b, { width: 1920, height: 1080 });
  const H = helpers(pg);
  const t0 = Date.now();
  await H.click('#start [data-act="newblank"]');
  await pg.waitForTimeout(600);
  await H.fitView(-100, -100, 1500, 1300);
  // 3D sceną perstato atidėtai (120 ms) ir dalį modelių įkelia asinchroniškai – laukiama, kol scena nusistovi
  const sig = async () => {
    await pg.waitForTimeout(260);
    let s = await pg.evaluate(SIG_FN);
    for (let i = 0; i < 6; i++) { await pg.waitForTimeout(250); const s2 = await pg.evaluate(SIG_FN); if (s2.d3 && s.d3 && s2.d3.meshes === s.d3.meshes && s2.d3.bb === s.d3.bb) return s2; s = s2; }
    return s;
  };
  const S = [await sig()];
  const steps = [];
  const step = async (name, fn) => {
    const u0 = (await pg.evaluate(() => N.App.hist.u.length)), tS = Date.now();
    let err = null;
    await H.fitView(-100, -100, 1500, 1300);
    try { await fn(); } catch (e) { err = e.message.split('\n')[0]; }
    await pg.waitForTimeout(150);
    const s = await sig();
    steps.push({ i: steps.length + 1, name, commits: s.u - u0, err, roofs: s.roofs, levels: s.nLevels, est: s.est, ms: Date.now() - tS });
    S.push(s);
    if (err || s.u - u0 !== 1) { console.log('  ŽINGSNIS', steps.length, name, 'įrašų:', s.u - u0, err || ''); await pg.screenshot({ path: path.join(OUT, 'scn10-klaida-' + steps.length + '.png') }); }
    if (!s.d2.r || !s.d2.o) console.log('  2D≠projektas po žingsnio', steps.length, s.d2.dr, '|', s.d2.do);
  };
  const room = async (type, a, c) => { await H.tool('room'); await H.click(`#pb [data-rt="${type}"]`); await H.drag(a, c); await pg.waitForTimeout(150); };
  const place = async (grp, cat, at) => {
    await H.tool('furniture');
    if (!(await pg.isVisible(`#pb [data-cat="${cat}"]`))) await H.click(`#pb [data-cg="${grp}"]`);
    await H.click(`#pb [data-cat="${cat}"]`);
    await H.clickAt(...at);
    await pg.waitForTimeout(150); await H.esc(2);
  };
  const sel = async (x, y) => { await H.tool('select'); await H.clickAt(x, y); await pg.waitForTimeout(150); };
  const tab = async (k) => { if (await pg.isVisible(`#pb [data-extab="${k}"]`)) await H.click(`#pb [data-extab="${k}"]`); };
  // V2-E7 (MM): medžiagų sąrašai suskleisti į <details id="mp-…"> – naujokas pirmiausia atidaro santrauką (vienas paspaudimas, ne įrašas)
  const openMp = async (key) => { if (await pg.isVisible(`#pb #mp-${key} > summary`) && !(await pg.evaluate((k) => { const d = document.getElementById('mp-' + k); return !d || d.open; }, key))) { await H.click(`#pb #mp-${key} > summary`); await pg.waitForTimeout(150); } };
  const ctxMenuLevel = async (idx) => { await pg.click(`#flist [data-lv="${idx}"]`, { button: 'right' }); await pg.waitForTimeout(250); };

  // --- Planas, 1 aukštas
  await step('Kambarys: svetainė 6×5 m (tempiant)', () => room('living', [0, 0], [600, 500]));
  await step('Kambarys: virtuvė', () => room('kitchen', [600, 0], [1000, 500]));
  await step('Kambarys: miegamasis', () => room('bedroom', [0, 500], [500, 900]));
  await step('Kambarys: koridorius', () => room('corridor', [500, 500], [700, 900]));
  await step('Kambarys: vonia', () => room('bath', [700, 500], [1000, 700]));
  await step('Kambarys: antras miegamasis', () => room('bedroom', [700, 700], [1000, 900]));
  await step('Pertvara svetainėje (2 spustelėjimai, Esc)', async () => { await H.tool('wall'); await H.clickAt(150, 120); await pg.waitForTimeout(80); await H.clickAt(150, 360); await pg.waitForTimeout(120); await H.esc(); });
  await step('Lauko durys koridoriuje', async () => { await H.tool('door'); await H.clickAt(600, 900); });
  await step('Durys miegamasis–koridorius', async () => { await H.tool('door'); await H.clickAt(500, 700); });
  await step('Durys koridorius–vonia', async () => { await H.tool('door'); await H.clickAt(700, 600); });
  await step('Durys svetainė–virtuvė', async () => { await H.tool('door'); await H.clickAt(600, 250); });
  await step('Langas svetainėje (šiaurė)', async () => { await H.tool('window'); await H.clickAt(330, 0); });
  await step('Langas virtuvėje', async () => { await H.tool('window'); await H.clickAt(800, 0); });
  await step('Langas miegamajame (vakarai)', async () => { await H.tool('window'); await H.clickAt(0, 700); });
  await step('Langas antrame miegamajame (rytai)', async () => { await H.tool('window'); await H.clickAt(1000, 800); });
  await step('Baldas: sofa', () => place('Svetainė', 'sofa3', [350, 380]));
  await step('Baldas: lova', () => place('Miegamasis', 'bed160', [250, 700]));
  await step('Pasukti sofą (R)', async () => { await sel(350, 380); await pg.keyboard.press('r'); });
  await step('Ištrinti lovą (Delete)', async () => { await sel(250, 700); await pg.keyboard.press('Delete'); });
  await step('Pervadinti svetainę', async () => { await sel(480, 120); await H.fill('#f-name', 'Didžioji svetainė'); await H.esc(); });
  await step('Kambario tipas: miegamasis → vaikų', async () => { await sel(850, 850); await H.click('#pb [data-settype="kids"]'); });
  await step('Patraukti sieną tarp svetainės ir virtuvės', async () => { await H.tool('select'); await H.dragObj([600, 420], [630, 420]); });
  await step('Kopijuoti sofą (Ctrl+D)', async () => { await sel(350, 380); await pg.keyboard.press('Control+d'); });
  await step('Lango plotis 160 cm (skydelyje)', async () => { await sel(800, 0); await H.fill('#f-ow', 160); await H.esc(); });
  await step('Langas – pertempti', async () => { await H.tool('select'); await H.dragObj([330, 0], [250, 0]); });
  // --- Garažas (automatinis atskiras stogas; vieno aukšto name – garažas viršutiniame aukšte)
  await step('Garažas 4×6 m (automatinis garažo stogas)', () => room('garage', [1000, 0], [1400, 600]));
  await step('Garažo vartai', async () => { await H.tool('door'); await H.click('#pb [data-dt="garage"]'); await H.clickAt(1200, 600); await H.esc(); });
  // --- Aukštas
  await step('+ aukštas (kopijuoti kontūrą)', async () => { await H.click('#addUp'); await H.click('#dlg button[value="copy"]'); await pg.waitForTimeout(300); });
  await step('2 aukšte padalinti patalpą', async () => { await sel(300, 300); await H.click('#pb [data-act="splitv"]'); });
  await step('Laiptai 1 aukšte (koridoriuje)', async () => {
    await pg.click('#flist [data-lv="0"]'); await pg.waitForTimeout(300); await H.fitView(-100, -100, 1500, 1300);
    await H.tool('stairs'); await H.click('#pb [data-cat="stairs-straight"]'); await H.clickAt(600, 700); await pg.waitForTimeout(200); await H.esc(2);
  });
  // --- Išorė ir aplinka
  await step('Stogas: keturšlaitis', async () => { await H.click('#steps [data-step="ext"]'); await pg.waitForTimeout(400); await tab('roof'); await H.click('#pb [data-roof="hip"]'); });
  await step('Stogas: mansardinis', () => H.click('#pb [data-roof="mansard"]'));
  await step('Stogo nuolydis (→ klavišas)', async () => { await pg.focus('#f-pitch'); await pg.keyboard.press('ArrowRight'); await H.esc(); });
  await step('Stogo danga', async () => { await openMp('roof'); const c = await pg.evaluate(() => [...document.querySelectorAll('#pb [data-cover]')].map((b) => b.dataset.cover).find((x) => x !== N.App.p.roof.cover)); await H.click(`#pb [data-cover="${c}"]`); });
  await step('Fasadas', async () => { await tab('fac'); await openMp('facade'); const f = await pg.evaluate(() => [...document.querySelectorAll('#pb [data-facade]')].map((b) => b.dataset.facade).find((x) => x !== N.App.p.exterior.facade)); await H.click(`#pb [data-facade="${f}"]`); });
  await step('Langų rėmų spalva', async () => { const f = await pg.evaluate(() => [...document.querySelectorAll('#pb [data-frame]')].map((b) => b.dataset.frame).find((x) => x !== N.App.p.exterior.frame)); await H.click(`#pb [data-frame="${f}"]`); });
  await step('Cokolio spalva', async () => { const f = await pg.evaluate(() => [...document.querySelectorAll('#pb [data-plinth]')].map((b) => b.dataset.plinth).find((x) => x !== N.App.p.exterior.plinth)); await H.click(`#pb [data-plinth="${f}"]`); });
  await step('Pamatai (sąrašas)', async () => { const v = await pg.evaluate(() => [...document.querySelectorAll('#f-found option')].map((o) => o.value).find((x) => x !== N.App.p.exterior.foundation)); await pg.selectOption('#f-found', v); await pg.waitForTimeout(150); await H.esc(); });
  await step('Sklypo plotis 32 m', async () => { await tab('site'); await H.fill('#f-sw', 32); await H.esc(); });
  await step('Sklypo gylis 36 m', async () => { await H.fill('#f-sd', 36); await H.esc(); });
  await step('Tvora', async () => { const f = await pg.evaluate(() => [...document.querySelectorAll('#pb [data-fence]')].map((b) => b.dataset.fence).find((x) => x !== N.App.p.site.fence)); await H.click(`#pb [data-fence="${f}"]`); });
  await step('Šiaurės kryptis (→ klavišas)', async () => { await pg.focus('#f-north'); await pg.keyboard.press('ArrowRight'); await H.esc(); });
  await step('Terasa (zona tempiant)', async () => { await H.tool('zone'); await H.drag([0, 940], [500, 1200]); await pg.waitForTimeout(150); await H.esc(); });
  // --- Apdaila
  await step('Grindys svetainėje', async () => {
    await H.click('#steps [data-step="finish"]'); await pg.waitForTimeout(400); await H.fitView(-100, -100, 1500, 1300);
    await sel(480, 120);
    const f = await pg.evaluate(() => { const r = N.App.selObj(); return [...document.querySelectorAll('#pb [data-setfloor]')].map((b) => b.dataset.setfloor).find((x) => x !== r.floor && x !== N.ROOM_TYPES[r.type].floor); });
    await H.click(`#pb [data-setfloor="${f}"]`);
  });
  await step('Sienų spalva visam aukštui', async () => { await H.esc(); await pg.waitForTimeout(150); await H.click('#pb [data-allwall]:nth-child(3)'); });
  await step('Vonios plytelės iki 1,2 m', async () => { await sel(850, 600); await H.click('#pb [data-tileh="120"]'); });
  // --- Rūsys pridėti / ištrinti, 2 aukštą ištrinti
  await step('+ rūsys (pradėti tuščią)', async () => { await H.click('#steps [data-step="plan"]'); await pg.waitForTimeout(300); await H.click('#addDn'); await H.click('#dlg button[value="no"]'); await pg.waitForTimeout(300); });
  await step('Ištrinti tuščią rūsį (dešinysis pelės klavišas)', () => ctxMenuLevel(-1));
  await step('Ištrinti 2 aukštą (dialogas „Ištrinti“)', async () => { await ctxMenuLevel(1); await H.click('#dlg button[value="del"]'); await pg.waitForTimeout(300); });
  await step('Kambarys: WC prie garažo', async () => { await H.fitView(-100, -100, 1500, 1300); await room('wc', [1000, 600], [1200, 900]); });

  const nSteps = steps.length;
  const fwdMs = Date.now() - t0;
  const final = S[nSteps];
  await pg.screenshot({ path: path.join(OUT, 'scn10-galutine.png') });
  await H.blur(); await H.esc();

  // --- 50 × Ctrl+Z
  const undo = [];
  let viewedUpper = false;
  for (let k = 1; k <= nSteps; k++) {
    await pg.keyboard.press('Control+z');
    const s = await sig();
    const exp = S[nSteps - k];
    const r = {
      k, step: steps[nSteps - k].name,
      json: s.json === exp.json, canon: s.canon === exp.canon, hist: s.histOk,
      d2: s.d2.r && s.d2.o, d2items: s.level === exp.level ? s.d2.items === exp.d2.items : null,
      d3: !!(s.d3 && s.d3.same && exp.d3 && s.d3.meshes === exp.d3.meshes && s.d3.bb === exp.d3.bb), est: s.est === exp.est, levelOk: s.levelOk,
      got: { est: s.est, d3: s.d3 && s.d3.meshes, bb: s.d3 && s.d3.bb, lvl: s.level }, want: { est: exp.est, d3: exp.d3 && exp.d3.meshes, bb: exp.d3 && exp.d3.bb, lvl: exp.level },
    };
    undo.push(r);
    // naujokas atšaukimo metu pažiūri 2 aukštą, kai jis vėl atsiranda – tolesni atšaukimai jį ištrins
    if (!viewedUpper && s.nLevels >= 2 && (await pg.isVisible('#flist [data-lv="1"]'))) { await pg.click('#flist [data-lv="1"]'); await pg.waitForTimeout(200); viewedUpper = true; await H.blur(); }
    if (!(r.json && r.hist && r.d2 && r.d3 && r.est && r.levelOk)) console.log('  ATŠAUKIMAS', k, r.step, s.histDiff, JSON.stringify({ json: r.json, canon: r.canon, hist: r.hist, d2: r.d2, d3: r.d3, est: r.est, lvl: r.levelOk, got: r.got, want: r.want }));
  }
  const afterUndo = await pg.evaluate(SIG_FN);
  const extraUndo = afterUndo.undoBtn;
  // --- 50 × pakartoti: pakaitomis Ctrl+Y ir Ctrl+Shift+Z
  const redo = [];
  for (let k = 1; k <= nSteps; k++) {
    await pg.keyboard.press(k % 2 ? 'Control+y' : 'Control+Shift+z');
    const s = await sig();
    const exp = S[k];
    const r = { k, step: steps[k - 1].name, json: s.json === exp.json, canon: s.canon === exp.canon, hist: s.histOk, d2: s.d2.r && s.d2.o, d3: !!(s.d3 && s.d3.same && exp.d3 && s.d3.meshes === exp.d3.meshes && s.d3.bb === exp.d3.bb), est: s.est === exp.est, levelOk: s.levelOk };
    redo.push(r);
    if (!(r.json && r.hist && r.d2 && r.d3 && r.est && r.levelOk)) console.log('  PAKARTOJIMAS', k, r.step, JSON.stringify(r));
  }
  const afterRedo = await pg.evaluate(SIG_FN);
  await pg.screenshot({ path: path.join(OUT, 'scn10-po-pakartojimu.png') });
  const totalMs = Date.now() - t0;
  await ctx.close();
  const bad = (a, keys) => a.filter((r) => keys.some((k) => r[k] === false));
  const K = ['json', 'hist', 'd2', 'd3', 'est', 'levelOk'];
  const res = {
    steps, nSteps, oneCommitEach: steps.every((s) => s.commits === 1 && !s.err),
    undoEqualsStart: afterUndo.json === S[0].json, redoEqualsFinal: afterRedo.json === final.json, extraUndo, redoBtnAfter: afterRedo.redoBtn,
    undoBad: bad(undo, K), redoBad: bad(redo, K), undo, redo, errs: errs.slice(), fwdMs, totalMs,
    start: { est: S[0].est }, final: { est: final.est, net: final.net, roofs: final.roofs, d3: final.d3 && final.d3.meshes },
  };
  const gi = steps.findIndex((x) => /Garažas/.test(x.name));
  res.garageRoof = gi > 0 && steps[gi].roofs === steps[gi - 1].roofs + 1;
  res.ok = nSteps === 50 && res.garageRoof && res.oneCommitEach && res.undoEqualsStart && res.redoEqualsFinal && !res.undoBad.length && !res.redoBad.length && !errs.length && !extraUndo;
  REPORT.scn10 = res;
  console.log('SCN-10:', res.ok ? 'OK' : 'NEPAVYKO', `žingsnių ${nSteps}, po 1 įrašą: ${res.oneCommitEach}, atšaukus = pradžia: ${res.undoEqualsStart}, pakartojus = pabaiga: ${res.redoEqualsFinal}, blogi atšaukimai ${res.undoBad.length}, pakartojimai ${res.redoBad.length}, klaidų konsolėje ${errs.length}, ${(totalMs / 1000).toFixed(0)} s`);
  if (errs.length) console.log(errs.slice(0, 8).join('\n'));
}

/* ================= SCN-08 ================= */
const OVERLAP_FN = () => {
  // uždaryto <details> turinys nerodomas: naujesnis Chromium jį išdėsto (content-visibility), todėl turi stačiakampį – praleidžiamas (ne santrauka)
  const closedDet = (e) => { const d = e.closest('details:not([open])'); return !!d && !e.closest('summary'); };
  const vis = (e) => { if (!e || e.hidden || e.closest('[hidden]') || closedDet(e)) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? r : null; };
  const els = [
    ['aukštai', '#floors'], ['įrankiai', '#dock'], ['mastelis', '.zoomw .zoom'], ['užuomina', '#hint'], ['parinktys', '#opts'], ['mini juosta', '#mini'], ['tuščio plano kortelė', '#empty'],
    ['3D mygtukai', '#v3 .v3bar'], ['3D', '#v3'], ['planas', '#cv'], ['skydelis', '#panel'], ['pranešimas', '#toast.on'], ['gidas', '#mission'], ['antraštė', '#hdr'],
  ].map(([n, q]) => { const e = document.querySelector(q); const r = vis(e); return r && (q !== '#hint' || e.textContent.trim()) && (q !== '#opts' || e.innerHTML.trim()) ? { n, q, e, r } : null; }).filter(Boolean);
  const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const bad = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const A = els[i], B = els[j];
    if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
    // plano elementai yra plano sluoksnyje (#cv) – jie turi būti jo viduje, bet ne ant 3D ar skydelio
    const inCv = (x) => x.e.closest('#cv') && x.q !== '#cv';
    if ((inCv(A) && B.q === '#cv') || (inCv(B) && A.q === '#cv')) continue;
    // pranešimas dedamas plano viršuje (placeToast) – plane jis leistinas, bet ne ant mygtukų ar kortelių
    if ([A.q, B.q].includes('#toast.on') && [A.q, B.q].includes('#cv')) continue;
    if ((A.q === '#v3' && B.q === '#v3 .v3bar') || (B.q === '#v3' && A.q === '#v3 .v3bar')) continue;
    // E1.2 vienas puslapis: 3D – pagrindinis vaizdas, 2D plano langelis, užuomina, parinktys ir pranešimai plūduriuoja virš jo –
    // leidžiama, jei elementas visas 3D viduje (tarpusavyje ir su įrankiais / skydeliu jie vis tiek negali dengtis)
    const v3r = document.querySelector('#v3').getBoundingClientRect();
    const inV3 = (x) => x.r.left >= v3r.left - 1 && x.r.right <= v3r.right + 1 && x.r.top >= v3r.top - 1 && x.r.bottom <= v3r.bottom + 1;
    if ((A.q === '#v3' && inV3(B)) || (B.q === '#v3' && inV3(A))) continue;
    // E1.2: Sąmata / Statyba / Dokumentai – stalčius (platesnis skydelis) virš 3D; 2D langelio jis neuždengia (tikrinama toliau)
    if (document.body.dataset.drawer && [A.q, B.q].includes('#panel') && [A.q, B.q].includes('#v3')) continue;
    const a = ov(A.r, B.r);
    if (a > 4) bad.push(`${A.n} ∩ ${B.n} (${Math.round(a)} px²)`);
  }
  // plano sluoksnio kortelės – ne už plano ribų (neįlenda po 3D ar skydeliu)
  const cv = document.querySelector('#cv').getBoundingClientRect();
  els.filter((x) => x.e.closest('#cv') && x.q !== '#cv').forEach((x) => { if (x.r.right > cv.right + 1 || x.r.left < cv.left - 1 || x.r.bottom > cv.bottom + 1) bad.push(`${x.n} išlenda už plano ribų`); });
  // skydelio turinys netelpa horizontaliai, viewport'as slenka
  const pb = document.querySelector('#pb');
  if (pb.scrollWidth > pb.clientWidth + 2) bad.push(`skydelio turinys platesnis už skydelį (${pb.scrollWidth} > ${pb.clientWidth})`);
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('puslapis slenka horizontaliai');
  // mygtukai skydelyje neužlenda vienas ant kito
  const btns = [...pb.querySelectorAll('button')].map((e) => ({ e, r: vis(e) })).filter((x) => x.r && x.r.bottom > 0 && x.r.top < innerHeight);
  let bb = 0;
  for (let i = 0; i < btns.length && bb < 3; i++) for (let j = i + 1; j < btns.length; j++) { if (btns[i].e.contains(btns[j].e) || btns[j].e.contains(btns[i].e)) continue; if (ov(btns[i].r, btns[j].r) > 6) { bad.push(`skydelio mygtukai dengiasi: „${btns[i].e.textContent.trim().slice(0, 24)}“ ir „${btns[j].e.textContent.trim().slice(0, 24)}“`); bb++; break; } }
  return { n: els.length, bad };
};

async function scn08(b) {
  const VP = { width: 1440, height: 900 };
  const { ctx, pg, errs } = await openApp(b, VP);
  const H = helpers(pg);
  const t0 = Date.now();
  let actions = 0;
  const log = [], ui = [], checks = [];
  const act = (w) => { actions++; log.push(w); };
  const chk = (name, ok, info) => { checks.push({ name, ok: !!ok, info }); console.log('  ' + (ok ? 'OK ' : 'NE ') + name + (info ? ' – ' + info : '')); };
  const overlap = async (where) => { await pg.waitForTimeout(250); const r = await pg.evaluate(OVERLAP_FN); ui.push({ where, n: r.n, bad: r.bad }); if (r.bad.length) console.log('  UI dengiasi (' + where + '):', r.bad.join('; ')); };
  const norms = () => pg.evaluate(() => N.Norms.check(N.App.p).map((f) => ({ sev: f.severity, k: f.kind || f.cat || f.id, title: f.title, text: f.text, fix: f.fix, room: f.roomId ? (N.App.p.rooms.find((r) => r.id === f.roomId) || {}).name : null })));
  const V = [-150, -150, 1010, 830];
  const room = async (a, c, fixType) => {
    await H.fitView(...V); await H.tool('room'); act('Įrankis „Kambarys“'); await H.drag(a, c); act('Kambarys tempiant'); await pg.waitForTimeout(250);
    const got = await pg.evaluate(() => { const r = N.App.selObj(); return r ? { id: r.id, type: r.type, name: r.name } : null; });
    if (fixType && got && got.type !== fixType) { await H.click(`#pb [data-settype="${fixType}"]`); act(`Tipas „${fixType}“ (atspėta: ${got.type})`); }
    return got;
  };

  await H.click('#start [data-act="newblank"]'); act('Tuščias projektas'); await pg.waitForTimeout(600);
  await overlap('tuščias planas');
  // 1. Kambariai („Pagal dydį“ – tipas parenkamas automatiškai; naujokas pataiso, jei atspėta ne taip)
  const guesses = [];
  guesses.push(['Svetainė 5,2×4,2 m', await room([0, 0], [520, 420], 'living')]);
  await overlap('kambarys pažymėtas');
  guesses.push(['Virtuvė 3,4×3 m', await room([520, 0], [860, 300], 'kitchen')]);
  guesses.push(['Miegamasis 3,4×2,6 m (per mažas)', await room([520, 300], [860, 560], 'bedroom')]);
  guesses.push(['WC 1,7×2,6 m', await room([0, 420], [170, 680], 'wc')]);
  guesses.push(['Prieškambaris 3,5×2,6 m', await room([170, 420], [520, 680], 'hall')]);
  let nf = await norms();
  const has = (list, re, room) => list.find((f) => re.test(f.title) && (!room || f.room === room));
  chk('Normos: „Nėra lango“ svetainei, virtuvei, miegamajam', ['Svetainė', 'Virtuvė', 'Miegamasis'].every((r) => has(nf, /^Nėra lango/, r)), nf.filter((f) => /^Nėra lango/.test(f.title)).map((f) => f.title).join('; '));
  chk('Normos: „Nėra vonios“ (tik WC be dušo)', has(nf, /^Nėra vonios/), (has(nf, /^Nėra vonios/) || {}).fix);
  const small = has(nf, /^Maža patalpa/, 'Miegamasis');
  chk('Normos: maža patalpa – miegamasis < 9 m²', small && /9 m²/.test(small.text), small && small.text);
  chk('Normos: WC (4,4 m²) ir virtuvė (10,2 m²) – ne per maži', !has(nf, /^Maža patalpa/, 'WC') && !has(nf, /^Maža patalpa/, 'Virtuvė'));
  // pranešimas matomas ir pažymėto kambario skydelyje
  await H.tool('select'); await H.clickAt(690, 430); act('Pažymi miegamąjį');
  const roomInfo = await pg.evaluate(() => document.querySelector('#pb').innerText);
  chk('Kambario skydelyje – normų pranešimas apie plotą', /9 m²|9,0 m²/.test(roomInfo) || /Maža/.test(roomInfo), roomInfo.split('\n').filter((l) => /m²/.test(l)).slice(0, 3).join(' / '));
  await pg.screenshot({ path: path.join(OUT, 'scn08-1-normos-kambarys.png') });
  await overlap('miegamasis pažymėtas, normų pranešimai');
  // pataiso dydį skydelyje
  await H.fill('#f-rh', '3,8'); act('Miegamojo ilgis 3,8 m (skydelyje)'); await H.esc();
  nf = await norms();
  chk('Padidinus miegamąjį (3,4×3,8 m) įspėjimo nebelieka', !has(nf, /^Maža patalpa/, 'Miegamasis'));
  // 2. Durys ir langai
  await H.fitView(...V); await H.tool('door'); act('Įrankis „Durys“');
  for (const [x, y, w] of [[345, 680, 'lauko'], [345, 420, 'svetainė'], [170, 550, 'WC'], [520, 560, 'miegamasis'], [520, 150, 'virtuvė']]) { await H.clickAt(x, y); act('Durys: ' + w); await pg.waitForTimeout(150); }
  await overlap('durų įrankis');
  await H.tool('window'); act('Įrankis „Langas“');
  for (const [x, y, w] of [[260, 0, 'svetainė'], [690, 0, 'virtuvė'], [860, 500, 'miegamasis']]) { await H.clickAt(x, y); act('Langas: ' + w); await pg.waitForTimeout(150); }
  nf = await norms();
  const light1 = nf.filter((f) => /šviesos/.test(f.title));
  chk('Normos: svetainės langas automatiškai padidintas iki šviesos normos 1:8 (N.Norms.fitWindow) – įspėjimo nėra', !has(nf, /šviesos/, 'Svetainė'), light1.map((f) => f.title + ': ' + f.text + ' → ' + f.fix).join(' | '));
  await pg.screenshot({ path: path.join(OUT, 'scn08-2-langai.png') });
  // naujokas daro, ką sako patarimas: antras langas svetainėje, platesnis miegamojo langas
  await H.fitView(...V); await H.clickAt(0, 210); act('Antras langas svetainėje');
  await H.esc(); await H.tool('select'); await H.clickAt(860, 500); act('Pažymi miegamojo langą');
  if (await pg.isVisible('#f-ow')) { await H.fill('#f-ow', 150); act('Lango plotis 150 cm'); await H.esc(); }
  nf = await norms();
  chk('Pataisius langus šviesos pranešimų nebelieka', !nf.some((f) => /šviesos|Nėra lango/.test(f.title)), nf.filter((f) => /šviesos|lango/.test(f.title)).map((f) => f.title).join('; '));
  // 3. Dušas WC
  await H.fitView(...V); await H.tool('furniture'); act('Įrankis „Baldai“');
  if (!(await pg.isVisible('#pb [data-cat="shower"]'))) { await H.click('#pb [data-cg="Vonia"]'); act('Grupė „Vonia“'); }
  await H.click('#pb [data-cat="shower"]'); act("Dušo zona"); await H.clickAt(85, 620); act('Padeda WC'); await H.esc(2);
  nf = await norms();
  chk('Pridėjus dušą „Nėra vonios“ nebelieka', !has(nf, /^Nėra vonios/), (has(nf, /^Nėra vonios/) || {}).title);
  await overlap('baldų katalogas');
  // 4. Plotai, stogas, sąmata
  const st = await pg.evaluate(() => {
    const p = N.App.p, e = N.estimate(p), A = N.Norms.areas(p);
    let roofMeshes = 0; N.App.v3.root.traverse((o) => { if (o.isMesh && o.userData && o.userData.part === 'roof') roofMeshes++; });
    const roofSt = e.stages.find((s) => s.key === 'roof');
    return { rooms: p.rooms.map((r) => r.type + ' ' + (N.roomNetArea(p, r)).toFixed(1)), net: e.net, gross: e.gross, total: e.total, perM2: e.total / e.net, roof: p.roof.type, roofCost: roofSt ? roofSt.cost : 0, roofMeshes, levels: p.levels.length, lines: e.lines.length };
  });
  chk('Namas ~50–60 m², 1 aukštas, 2 kambariai + WC + virtuvė', st.levels === 1 && st.gross >= 50 && st.gross <= 66 && st.net >= 45, `naudingasis ${st.net.toFixed(1)} m², bendras ${st.gross.toFixed(1)} m²; ${st.rooms.join(', ')}`);
  chk('Stogas sukurtas automatiškai (3D ir sąmatoje)', st.roofMeshes > 0 && st.roofCost > 0, `tipas ${st.roof}, ${st.roofMeshes} 3D dalys, stogas ${Math.round(st.roofCost)} T`);
  await H.click('#steps [data-step="cost"]'); act('Atidaro „Sąmata“'); await pg.waitForTimeout(800);
  const costUi = await pg.evaluate(() => { const t = document.querySelector('#pb').innerText; const m = t.match(/([\d  ]+)\s*€ už naudingojo ploto m²/); /* T33: kainos eurais */ return { perM2: m ? +m[1].replace(/\D/g, '') : null, cls: (t.match(/Energinė klasė ([A-G+]+)/) || [])[1], txt: t.slice(0, 400) }; });
  chk('Sąmata už m² – protinga (1 100–3 500 T/m²)', st.perM2 >= 1100 && st.perM2 <= 3500 && costUi.perM2 && Math.abs(costUi.perM2 - st.perM2) < 2, `${Math.round(st.total).toLocaleString('lt')} T / ${st.net.toFixed(1)} m² = ${Math.round(st.perM2)} T/m² (skydelyje ${costUi.perM2})`);
  await pg.screenshot({ path: path.join(OUT, 'scn08-3-samata.png') });
  await overlap('sąmata');
  // 5. A++
  const en0 = await pg.evaluate(() => { const e = N.Norms.energy(N.App.p); return { cls: e.cls, passA: e.passA, blocks: e.blocks }; });
  nf = await norms();
  const enF = has(nf, /^Energinė klasė/);
  chk('A++ patikra: klasė rodoma, jei ne A++ – klaida su paaiškinimu', costUi.cls === en0.cls && (en0.passA ? !enF : enF && /A\+\+/.test(enF.text)), `klasė ${en0.cls}${enF ? ': ' + enF.text.slice(0, 160) : ''}`);
  await H.click('#pb [data-act="norms"]'); act('„Normos ir energija“ → Plačiau'); await pg.waitForTimeout(500);
  await overlap('normų skydelis');
  await pg.screenshot({ path: path.join(OUT, 'scn08-4-normos.png') });
  const applied = [];
  for (let i = 0; i < 8; i++) {
    const e = await pg.evaluate(() => N.Norms.energy(N.App.p));
    if (e.passA) break;
    const b1 = await pg.evaluate(() => { const bs = [...document.querySelectorAll('#pb [data-nimp]')]; const imp = N.Norms.improve(N.App.p); const best = imp.find((x) => x.to === 'A++') || imp.find((x) => x.gain > 0) || imp[0]; return best ? { key: best.key, name: best.name, vis: bs.some((b) => b.dataset.nimp === best.key) } : null; });
    if (!b1 || !b1.vis) break;
    await pg.click(`#pb [data-nimp="${b1.key}"]`); act('Taikyti: ' + b1.name); applied.push(b1.name); await pg.waitForTimeout(500);
  }
  const en1 = await pg.evaluate(() => { const e = N.Norms.energy(N.App.p); return { cls: e.cls, passA: e.passA }; });
  nf = await norms();
  chk('A++ pasiekiama mygtukais „Taikyti“, klaida dingsta', en1.passA && !has(nf, /^Energinė klasė/), `${en0.cls} → ${en1.cls} (${applied.join('; ') || 'nieko netaikyta'})`);
  const st2 = await pg.evaluate(() => { const e = N.estimate(N.App.p); return { total: e.total, perM2: e.total / e.net }; });
  chk('Po A++ patobulinimų sąmata už m² vis dar protinga', st2.perM2 >= 1100 && st2.perM2 <= 3800, `${Math.round(st2.perM2)} T/m² (+${Math.round(st2.total - st.total).toLocaleString('lt')} T)`);
  const rest = nf.filter((f) => f.sev === 'klaida');
  chk('Galutiniame projekte normų klaidų nėra', !rest.length, rest.map((f) => f.title).join('; '));
  const allMsgs = nf.map((f) => `[${f.sev}] ${f.title} — ${f.text} → ${f.fix}`);
  // Pranešimai: lietuviški, su skaičiais ir patarimu
  const sensible = (await pg.evaluate(() => N.Norms.check(N.App.p))).every((f) => f.title && f.text && f.fix && !/undefined|NaN|null/.test(f.title + f.text + f.fix));
  chk('Visi normų pranešimai turi pavadinimą, paaiškinimą ir patarimą (be undefined/NaN)', sensible);
  await H.click('#pb [data-act="normsback"]'); await pg.waitForTimeout(300);
  // 6. kiti skirsniai – UI dengimasis
  await H.click('#steps [data-step="ext"]'); act('„Išorė ir aplinka“'); await pg.waitForTimeout(600);
  await overlap('išorė – sklypas');
  if (await pg.isVisible('#pb [data-extab="roof"]')) { await H.click('#pb [data-extab="roof"]'); await overlap('išorė – stogas'); }
  await H.click('#steps [data-step="finish"]'); act('„Apdaila“'); await pg.waitForTimeout(600);
  await overlap('apdaila');
  await H.click('#steps [data-step="plan"]'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: path.join(OUT, 'scn08-5-planas.png') });
  await overlap('planas (pabaiga)');
  for (const vp of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }]) {
    await pg.setViewportSize(vp); await pg.waitForTimeout(700);
    await overlap(`planas ${vp.width}×${vp.height}`);
    await H.click('#steps [data-step="cost"]'); await pg.waitForTimeout(600);
    await overlap(`sąmata ${vp.width}×${vp.height}`);
    if (vp.width === 1280) await pg.screenshot({ path: path.join(OUT, 'scn08-6-1280.png') });
    await H.click('#steps [data-step="plan"]'); await pg.waitForTimeout(400);
  }
  await ctx.close();
  for (const vp of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }]) { // tuščias planas mažesniame ekrane: kortelė „Nubraižykite pirmą kambarį“ ir įrankiai
    const o = await openApp(b, vp);
    await o.pg.click('#start [data-act="newblank"]'); await o.pg.waitForTimeout(900);
    const r = await o.pg.evaluate(OVERLAP_FN); ui.push({ where: `tuščias planas ${vp.width}×${vp.height}`, n: r.n, bad: r.bad }); if (r.bad.length) console.log('  UI dengiasi (tuščias planas ' + vp.width + '):', r.bad.join('; '));
    if (vp.width === 1280) await o.pg.screenshot({ path: path.join(OUT, 'scn08-7-tuscias-1280.png') });
    errs.push(...o.errs); await o.ctx.close();
  }
  const uiBad = ui.filter((u) => u.bad.length);
  chk('UI elementai nesidengia (' + ui.length + ' būsenos)', !uiBad.length, uiBad.map((u) => u.where + ': ' + u.bad.join(', ')).join(' | '));
  chk('Konsolėje klaidų nėra', !errs.length, errs.slice(0, 3).join(' | '));
  const res = { ok: checks.every((c) => c.ok), checks, ui, guesses, actions, log, est: st, est2: st2, energy: [en0, en1], applied, msgs: allMsgs, light1, errs: errs.slice(), ms: Date.now() - t0 };
  REPORT.scn08 = res;
  console.log('SCN-08:', res.ok ? 'OK' : 'NEPAVYKO', `${actions} veiksmai, ${checks.filter((c) => c.ok).length}/${checks.length} patikrų, ${(res.ms / 1000).toFixed(0)} s`);
}

function writeReport() {
  const A = REPORT.scn10, B = REPORT.scn08, yes = (x) => (x ? 'taip' : '**ne**');
  const esc = (t) => String(t == null ? '' : t).replace(/\|/g, '/').replace(/\n/g, ' ');
  const gar = A.steps.findIndex((s) => /Garažas/.test(s.name));
  const L = [
    '# Testuotojo scenarijai SCN-08 „Mažas namas“ ir SCN-10 „Atšaukimas (50 žingsnių)“', '',
    `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/scenarijai-08-10.js\` (Playwright, programinis WebGL, laisvas prievadas).`,
    'Veiksmai atliekami tikrais pelės paspaudimais, tempimais ir klaviatūra; N.* naudojama tik būsenai perskaityti ir plano vaizdo masteliui nustatyti (vartotojas tą padarytų ratuku).', '',
    `**Rezultatas: SCN-10 – ${A.ok ? 'OK' : 'NEPAVYKO'}, SCN-08 – ${B.ok ? 'OK' : 'NEPAVYKO'}.**`, '',
    '## SCN-10: 50 mišrių žingsnių → 50 × Ctrl+Z → 50 × Ctrl+Y / Ctrl+Shift+Z', '',
    'Po kiekvieno žingsnio įrašoma būsena: projekto JSON (be _rev, updated, sim), 2D plane nupieštų kambarių ir angų ID, 3D scenos tinklų skaičius ir gaubiamoji dėžė, sąmatos suma.',
    'Po kiekvieno atšaukimo k tikrinama, kad visa tai lygu būsenai prieš atšaukiamą žingsnį (S[50−k]), o istorijos „dabartinė“ būsena sutampa su projektu (kitaip kitas veiksmas įrašytų fantominį žingsnį) ir rodomas aukštas egzistuoja.',
    'Atšaukimo metu naujokas vieną kartą spusteli vėl atsiradusį 2 aukštą – tolesni atšaukimai jį pašalina.', '',
    '| Patikra | Rezultatas |', '|---|---|',
    `| Žingsnių | ${A.nSteps} |`,
    `| Kiekvienas žingsnis – lygiai vienas istorijos įrašas | ${yes(A.oneCommitEach)} |`,
    `| Po 50 atšaukimų projektas = pradinis (JSON) | ${yes(A.undoEqualsStart)} |`,
    `| Po 50 pakartojimų projektas = galutinis (JSON) | ${yes(A.redoEqualsFinal)} |`,
    `| Atšaukimai, kur JSON / 2D / 3D / sąmata / aukštas nesutapo | ${A.undoBad.length} iš ${A.undo.length} |`,
    `| Pakartojimai, kur nesutapo | ${A.redoBad.length} iš ${A.redo.length} |`,
    `| „Atšaukti“ neaktyvus po 50 atšaukimų | ${yes(!A.extraUndo)} |`,
    `| Garažas sukūrė atskirą stogą tame pačiame žingsnyje, atšaukimas pašalina abu | ${yes(gar >= 0 && A.steps[gar].roofs === (gar ? A.steps[gar - 1].roofs : 0) + 1)} (stogų ${gar ? A.steps[gar - 1].roofs : 0} → ${gar >= 0 ? A.steps[gar].roofs : '?'}) |`,
    `| Klaidų konsolėje | ${A.errs.length} |`,
    `| Laikas | 50 žingsnių ${(A.fwdMs / 1000).toFixed(0)} s, viskas ${(A.totalMs / 1000).toFixed(0)} s |`, '',
    '| # | Žingsnis | Įrašų istorijoje | Aukštų | Stogų | Sąmata, T |', '|---|---|---|---|---|---|',
    ...A.steps.map((s) => `| ${s.i} | ${esc(s.name)}${s.err ? ' – ' + esc(s.err) : ''} | ${s.commits} | ${s.levels} | ${s.roofs} | ${s.est.toLocaleString('lt')} |`), '',
    ...(A.undoBad.length || A.redoBad.length ? ['Nesutapimai:', '', ...A.undoBad.map((r) => `- atšaukimas ${r.k} („${esc(r.step)}“): ${JSON.stringify(r.got)} ≠ ${JSON.stringify(r.want)}`), ...A.redoBad.map((r) => `- pakartojimas ${r.k} („${esc(r.step)}“)`), ''] : []),
    'Ekrano nuotraukos: scn10-galutine.png (po 50 žingsnių), scn10-po-pakartojimu.png (po 50 atšaukimų ir 50 pakartojimų – turi būti tas pats).', '',
    '## SCN-08: mažas namas nuo nulio (naujokas)', '',
    `Naujokas pradeda tuščią projektą ir „Pagal dydį“ režimu nubraižo 5 patalpas; jei tipas atspėtas ne taip – pataiso skydelyje. Tada seka normų pranešimus, kol klaidų nelieka. Iš viso **${B.actions} veiksmai**, ${(B.ms / 1000).toFixed(0)} s.`, '',
    '| Patalpa | Atspėtas tipas | Reikėjo |', '|---|---|---|',
    ...B.guesses.map(([n, g]) => { const want = { 'Svetainė': 'living', 'Virtuvė': 'kitchen', 'Miegamasis': 'bedroom', 'WC': 'wc', 'Prieškambaris': 'hall' }[n.split(' ')[0]]; return `| ${n} | ${g ? g.type + ' („' + g.name + '“)' : '–'} | ${want}${g && g.type === want ? ' ✓' : ' – pataisyta skydelyje'} |`; }), '',
    '| Patikra | Būsena | Duomenys |', '|---|---|---|',
    ...B.checks.map((c) => `| ${esc(c.name)} | ${c.ok ? 'OK' : '**NEPAVYKO**'} | ${esc(c.info)} |`), '',
    `Sąmata: ${Math.round(B.est.total).toLocaleString('lt')} T, naudingasis plotas ${B.est.net.toFixed(1)} m², statybinis ${B.est.gross.toFixed(1)} m² → **${Math.round(B.est.perM2).toLocaleString('lt')} T/m²**; po A++ patobulinimų ${Math.round(B.est2.perM2).toLocaleString('lt')} T/m². Stogas: ${B.est.roof}, ${Math.round(B.est.roofCost).toLocaleString('lt')} T.`,
    `Energinė klasė: ${B.energy[0].cls} → ${B.energy[1].cls} (${B.applied.join('; ') || '—'}).`, '',
    'Galutiniai normų pranešimai (įspėjimai ir patarimai):', '', ...(B.msgs.length ? B.msgs.map((m) => '- ' + esc(m)) : ['- nėra']), '',
    'UI dengimosi patikra (plūduriuojančios kortelės, plano sluoksnis, 3D, skydelis, pranešimas, skydelio mygtukai, horizontalus slinkimas):', '',
    '| Būsena | Elementų | Dengiasi |', '|---|---|---|', ...B.ui.map((u) => `| ${esc(u.where)} | ${u.n} | ${u.bad.length ? esc(u.bad.join('; ')) : '—'} |`), '',
    'Ekrano nuotraukos: scn08-1-normos-kambarys.png, scn08-2-langai.png, scn08-3-samata.png, scn08-4-normos.png, scn08-5-planas.png, scn08-6-1280.png, scn08-7-tuscias-1280.png.', '',
  ];
  fs.writeFileSync(path.join(OUT, 'scenarijai-08-10-rezultatai.md'), L.join('\n') + '\n');
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    if (PHASES.includes('10')) await scn10(b);
    if (PHASES.includes('08')) await scn08(b);
  } finally { await b.close(); srv.close(); }
  fs.writeFileSync(path.join(process.env.TMPJ || '/tmp', 'scenarijai-08-10.json'), JSON.stringify(REPORT, null, 1));
  if (REPORT.scn10 && REPORT.scn08) writeReport();
  const ok = (!REPORT.scn10 || REPORT.scn10.ok) && (!REPORT.scn08 || REPORT.scn08.ok);
  console.log('SCENARIJAI 08/10:', ok ? 'OK' : 'NEPAVYKO');
  process.exit(ok ? 0 : 1);
})();
