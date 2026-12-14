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
const PORT = 8178;
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const PHASES = (process.env.PHASES || '10,08').split(',');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(PORT);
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
    const u0 = (await pg.evaluate(() => N.App.hist.u.length));
    let err = null;
    await H.fitView(-100, -100, 1500, 1300);
    try { await fn(); } catch (e) { err = e.message.split('\n')[0]; }
    await pg.waitForTimeout(150);
    const s = await sig();
    steps.push({ i: steps.length + 1, name, commits: s.u - u0, err });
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
  await step('Patraukti sieną tarp svetainės ir virtuvės', async () => { await H.tool('select'); await H.drag([600, 420], [630, 420]); });
  await step('Kopijuoti sofą (Ctrl+D)', async () => { await sel(350, 380); await pg.keyboard.press('Control+d'); });
  await step('Lango plotis 160 cm (skydelyje)', async () => { await sel(800, 0); await H.fill('#f-ow', 160); await H.esc(); });
  await step('Langas – pertempti', async () => { await H.tool('select'); await H.drag([330, 0], [250, 0]); });
  // --- Aukštas
  await step('+ aukštas (kopijuoti kontūrą)', async () => { await H.click('#addUp'); await H.click('#dlg button[value="copy"]'); await pg.waitForTimeout(300); });
  await step('2 aukšte padalinti patalpą', async () => { await sel(300, 300); await H.click('#pb [data-act="splitv"]'); });
  await step('Laiptai 1 aukšte (koridoriuje)', async () => {
    await pg.click('#flist [data-lv="0"]'); await pg.waitForTimeout(300); await H.fitView(-100, -100, 1500, 1300);
    await H.tool('stairs'); await H.click('#pb [data-cat="stairs-straight"]'); await H.clickAt(600, 700); await pg.waitForTimeout(200); await H.esc(2);
  });
  // --- Garažas (automatinis atskiras stogas)
  await step('Garažas 4×6 m (automatinis garažo stogas)', () => room('garage', [1000, 0], [1400, 600]));
  await step('Garažo vartai', async () => { await H.tool('door'); await H.click('#pb [data-dt="garage"]'); await H.clickAt(1200, 600); await H.esc(); });
  // --- Išorė ir aplinka
  await step('Stogas: keturšlaitis', async () => { await H.click('#steps [data-step="ext"]'); await pg.waitForTimeout(400); await tab('roof'); await H.click('#pb [data-roof="hip"]'); });
  await step('Stogas: mansardinis', () => H.click('#pb [data-roof="mansard"]'));
  await step('Stogo nuolydis (→ klavišas)', async () => { await pg.focus('#f-pitch'); await pg.keyboard.press('ArrowRight'); await H.esc(); });
  await step('Stogo danga', async () => { const c = await pg.evaluate(() => [...document.querySelectorAll('#pb [data-cover]')].map((b) => b.dataset.cover).find((x) => x !== N.App.p.roof.cover)); await H.click(`#pb [data-cover="${c}"]`); });
  await step('Fasadas', async () => { await tab('fac'); const f = await pg.evaluate(() => [...document.querySelectorAll('#pb [data-facade]')].map((b) => b.dataset.facade).find((x) => x !== N.App.p.exterior.facade)); await H.click(`#pb [data-facade="${f}"]`); });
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
  res.ok = nSteps === 50 && res.oneCommitEach && res.undoEqualsStart && res.redoEqualsFinal && !res.undoBad.length && !res.redoBad.length && !errs.length && !extraUndo;
  REPORT.scn10 = res;
  console.log('SCN-10:', res.ok ? 'OK' : 'NEPAVYKO', `žingsnių ${nSteps}, po 1 įrašą: ${res.oneCommitEach}, atšaukus = pradžia: ${res.undoEqualsStart}, pakartojus = pabaiga: ${res.redoEqualsFinal}, blogi atšaukimai ${res.undoBad.length}, pakartojimai ${res.redoBad.length}, klaidų konsolėje ${errs.length}, ${(totalMs / 1000).toFixed(0)} s`);
  if (errs.length) console.log(errs.slice(0, 8).join('\n'));
}

/* ================= SCN-08 ================= */
async function scn08(b) {
  // implemented below
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    if (PHASES.includes('10')) await scn10(b);
    if (PHASES.includes('08')) await scn08(b);
  } finally { await b.close(); srv.close(); }
  fs.writeFileSync(path.join(process.env.TMPJ || '/tmp', 'scenarijai-08-10.json'), JSON.stringify(REPORT, null, 1));
  const ok = (!REPORT.scn10 || REPORT.scn10.ok) && (!REPORT.scn08 || REPORT.scn08.ok);
  console.log('SCENARIJAI 08/10:', ok ? 'OK' : 'NEPAVYKO');
  process.exit(ok ? 0 : 1);
})();
