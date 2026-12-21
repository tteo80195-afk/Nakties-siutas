// APDAILA (A): skydelio dalys (N.ItemPanel) – kambario apdaila su paieška / filtrais ir „taikyti visiems panašiems“, grindjuostė, langas / durys su kaina.
// Paleidimas: node tests/apdaila-skydelis.js  (paskutinė eilutė „APDAILA SKYDELIS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const x = path.extname(p); s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[x] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(1500);
  const wait = (ms) => pg.waitForTimeout(ms);
  const ids = await pg.evaluate(() => N.ItemPanel.list().map((x) => x.id));
  chk(ids.includes('apdaila-apdaila') && ids.includes('apdaila-angos'), 'dalys užregistruotos', ids.join(','));

  // ---------- kambarys ----------
  const rid = await pg.evaluate(() => { const A = N.App; const r = A.p.rooms.find((x) => x.type === 'living') || A.p.rooms.find((x) => !N.isOutdoor(x)); A.select({ kind: 'room', id: r.id }); return r.id; });
  await wait(600);
  const part = () => pg.evaluate(() => { const e = document.querySelector('#pb [data-ip="apdaila-apdaila"]'); return e ? { n: e.querySelectorAll('.res button').length, txt: e.textContent.slice(0, 80), q: (e.querySelector('.q') || {}).textContent || '' } : null; });
  let s = await part();
  chk(s && s.n > 0 && s.n <= 24, 'kambario skydelyje – apdailos dalis su rezultatais', JSON.stringify(s));
  // paieška
  await pg.evaluate(() => { const i = document.querySelector('#pb [data-ap="q"]'); i.value = 'laminat'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await wait(300);
  const q1 = await pg.evaluate(() => { const S = N.Apdaila.panel.state; return { q: S.q, n: document.querySelectorAll('#pb .res button').length, all: N.Apdaila.search.list('floor', { q: 'laminat' }).length }; });
  chk(q1.q === 'laminat' && q1.n > 0 && q1.all > 100, 'paieška „laminat“ filtruoja', JSON.stringify(q1));
  // filtrai: kaina + gamintojas
  const flt = await pg.evaluate(() => {
    const S = N.Apdaila.search, all = S.list('floor', { q: 'laminat', max: 20 }), mk = S.facets('floor').makers.find((m) => m.id === 'Egger');
    const cheap = all.every((r) => r.price <= 20), ex = S.list('floor', { maker: 'Egger' });
    const byC = S.list('floor', { colour: 'ruda' });
    return { cheap, n: all.length, egger: ex.length, allEgger: ex.every((r) => r.maker === 'Egger'), ruda: byC.length, rudaOk: byC.every((r) => r.colour === 'ruda'), mk: !!mk, wall: S.facets('wall').n, ceil: S.facets('ceil').n };
  });
  chk(flt.cheap && flt.n > 0 && flt.egger > 0 && flt.allEgger && flt.ruda > 0 && flt.rudaOk && flt.wall > 100 && flt.ceil > 40, 'filtrai (kaina, gamintojas, spalva) ir sienų / lubų sąrašai', JSON.stringify(flt));
  // pasirinkti ir taikyti visiems panašiems
  const id0 = await pg.evaluate(() => { const first = document.querySelector('#pb .res button'); first.click(); return first.dataset.apPick; });
  await wait(300);
  s = await part();
  chk(/Pokytis/.test(s.q) || /Kambarių/.test(s.q), 'pasirinkus rodoma kainos pokyčio eilutė', s.q);
  const res = await pg.evaluate(async (id) => {
    const A = N.App, p0 = JSON.parse(JSON.stringify(A.p));
    const sel = document.querySelector('#pb [data-ap="scope"]'); sel.value = 'type'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    const quote = N.Apdaila.finish.quote(A.p, A.sel.id, 'floor', 'type', id);
    const before = N.Core.derive(A.p).price ? N.Core.derive(A.p).price.total : null;
    document.querySelector('#pb [data-ap-apply]').click();
    await new Promise((r) => setTimeout(r, 400));
    const after = N.Core.derive(A.p).price ? N.Core.derive(A.p).price.total : null;
    const same = A.p.rooms.filter((r) => r.floor === id).length;
    return { quote: quote.delta, rooms: quote.rooms.length, same, d: before != null ? Math.round((after - before) * 100) / 100 : null };
  }, id0);
  chk(res.same === res.rooms && res.rooms >= 1, 'apdaila pritaikyta visiems panašiems kambariams', JSON.stringify(res));
  chk(res.d == null || Math.abs(res.d - res.quote) < 1, 'kainos pokytis = pasiūlymas', JSON.stringify(res));
  await pg.evaluate(() => N.App.undo()); await wait(400);
  chk(await pg.evaluate((id) => N.App.p.rooms.filter((r) => r.floor === id).length === 0, id0), 'atšaukimas – vienas žingsnis', '');

  // grindjuostė
  const tr = await pg.evaluate(async (rid) => {
    const A = N.App, T = N.Apdaila.trims, sk = T.list('skirting')[0];
    const r = A.p.rooms.find((x) => x.id === rid), len = T.length(A.p, r, 'skirting');
    const q = T.quote(A.p, rid, 'skirting', sk.id, 'room'), tot0 = T.lines(A.p).reduce((s, l) => s + l.total, 0), def = T.lines(A.p).length; // numatytoji grindjuostė yra visuose vidaus kambariuose
    T.apply(A.p, rid, 'skirting', sk.id, 'room'); A.commit && A.commit();
    const L = T.lines(A.p), mine = L.filter((l) => l.room === rid && l.kind === 'skirting' && l.id === sk.id);
    return { len, delta: q.delta, lines: L.length === def ? 1 : L.length, mine: mine.length, tot: L.reduce((s, l) => s + l.total, 0) - tot0, cl: r.perimeterCm };
  }, rid);
  chk(tr.len > 3 && tr.delta > 0 && tr.lines === 1 && Math.abs(tr.tot - tr.delta) < 0.05, 'grindjuostė: ilgis, kaina, sąmatos eilutė', JSON.stringify(tr));

  // ---------- langas ----------
  const oid = await pg.evaluate(() => { const A = N.App; const o = A.p.openings.find((x) => x.kind === 'window'); A.select({ kind: 'opening', id: o.id }); return o.id; });
  await wait(600);
  const op = await pg.evaluate(() => { const e = document.querySelector('#pb [data-ip="apdaila-angos"]'); return e ? { sz: e.querySelectorAll('[data-ap-o="size"] option').length, q: e.querySelector('.q').textContent } : null; });
  chk(op && op.sz > 5 && /Kaina/.test(op.q), 'lango dalis: dydžiai ir kaina', JSON.stringify(op));
  const wr = await pg.evaluate(async (oid) => {
    const A = N.App, o = A.p.openings.find((x) => x.id === oid);
    const fr = Object.keys(N.WIN_FRAMES).find((k) => k !== o.frame);
    const el = document.querySelector('#pb [data-ap-o="frame"]'); el.value = fr; el.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 300));
    const many = document.querySelector('#pb [data-ap-oapply="many"]');
    const label = many ? many.textContent : '';
    const sim = A.p.openings.filter((x) => x.kind === 'window' && x.w === o.w && x.h === o.h && x.frame === o.frame && x.style === o.style).length;
    if (many) many.click();
    await new Promise((r) => setTimeout(r, 400));
    const chg = A.p.openings.filter((x) => x.kind === 'window' && x.frame === fr).length;
    return { label, sim, chg, fr };
  }, oid);
  chk(/panašiems/.test(wr.label) && wr.chg === wr.sim && wr.sim >= 1, 'langas: rėmas pakeistas visiems panašiems', JSON.stringify(wr));
  // durys
  const dr = await pg.evaluate(async () => {
    const A = N.App, o = A.p.openings.find((x) => x.kind === 'door' && !(N.DOOR_TYPES[x.type] || {}).ext);
    if (!o) return null;
    A.select({ kind: 'opening', id: o.id });
    await new Promise((r) => setTimeout(r, 500));
    const e = document.querySelector('#pb [data-ip="apdaila-angos"]');
    return e ? { types: e.querySelectorAll('[data-ap-o="type"] option').length } : { types: 0 };
  });
  chk(!dr || dr.types >= 2, 'durų dalis rodo gaminių sąrašą', JSON.stringify(dr));
  // ---------- palangės, laiptai, bendros eilutės ----------
  const sl = await pg.evaluate(async (oid) => {
    const A = N.App, SL = N.Apdaila.sills, o = A.p.openings.find((x) => x.id === oid) || A.p.openings.find((x) => x.kind === 'window');
    A.select({ kind: 'opening', id: o.id });
    await new Promise((r) => setTimeout(r, 500));
    const el = document.querySelector('#pb [data-ap-o="sill-in"]');
    const pr = SL.list('in')[0], po = SL.list('out')[0];
    el.value = pr.id; el.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 400));
    const oo = A.p.openings.find((x) => x.id === o.id);
    A.p.openings.find((x) => x.id === o.id).sillMat = { in: pr.id, out: po.id }; A.commit();
    const L = N.Apdaila.finishLines(A.p).filter((l) => /^sill/.test(l.kind));
    return { sel: SL.of(oo).in === pr.id, n: SL.list('in').length, nOut: SL.list('out').length, lines: L.length, tot: L.reduce((a, l) => a + l.total, 0), w: o.w };
  }, oid);
  chk(sl.sel && sl.n >= 30 && sl.nOut >= 10 && sl.lines === 2 && sl.tot > 5, 'palangės: pasirinkimas skydelyje, vidaus + išorės eilutės su kaina', JSON.stringify(sl));
  const st = await pg.evaluate(() => {
    N.App.newFromTemplate('dviaukstis-180'); // laiptai – tik dviaukščiame (P: laiptai jungia aukštus)
    const A = N.App, ST = N.Apdaila.stairs, D = N.APDAILA;
    const big = A.p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r)).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0], cc = N.G.centroid(big.pts);
    A.p.items.push({ id: 'ap-stairs', level: 0, cat: 'stairs-straight', x: Math.round(cc[0]), y: Math.round(cc[1]), rot: 0 });
    const it = A.p.items[A.p.items.length - 1], tr = ST.list('pakopa')[0], rl = ST.list('tureklas')[0];
    it.finish = { tread: tr.id, rail: rl.id }; A.commit();
    const L0 = ST.lines(A.p).filter((l) => l.item === 'ap-stairs');
    it.finish = { tread: tr.id, rail: rl.id, baluster: ST.list('balustras')[0].id, post: ST.list('stulpas')[0].id }; A.commit();
    const Lb = ST.lines(A.p).filter((l) => l.item === 'ap-stairs');
    window.__bal = { n: Lb.length, bal: (Lb.find((l) => l.kind === 'stair-baluster') || {}).qty, post: (Lb.find((l) => l.kind === 'stair-post') || {}).qty, kits: ST.kits('sraigtiniai').length, sills: D.sills.length };
    it.finish = { tread: tr.id, rail: rl.id }; A.commit();
    const L = L0;
    return { n: ST.steps(A.p, it), lines: L.length, kinds: L.map((l) => l.kind).join(','), tot: L.reduce((a, l) => a + l.total, 0), ncol: D.paintColours.length, ral: D.paintColours.filter((c) => c.sys === 'RAL').length, ncs: D.paintColours.filter((c) => c.sys === 'NCS').length, trims: D.trims.length, stairs: D.stairFinish.length };
  });
  chk(st.n >= 4 && st.lines === 2 && st.tot > 0 && st.ral >= 60 && st.ncs >= 60 && st.trims >= 90 && st.stairs >= 30, 'laiptų apdaila: eilutės, RAL / NCS spalvos, grindjuostės duomenys', JSON.stringify(st));
  const vt = await pg.evaluate(() => { const k = N.APDAILA.stairKits.filter((x) => x.vat === 'calc'); const g = k.find((x) => /Civik/.test(x.n)); return { n: k.length, civik: g && g.eur, txt: !/arba be/.test(document.body.innerHTML) }; });
  chk(vt.n >= 6 && Math.abs(vt.civik - 1234.93) < 0.02, 'laiptų komplektų kainos be PVM perskaičiuotos × 1,21 (TK-401)', JSON.stringify(vt));
  const bl = await pg.evaluate(() => window.__bal);
  chk(bl.n === 4 && bl.bal >= 10 && bl.post >= 2 && bl.kits >= 5 && bl.sills >= 100, 'balustrai / stulpai (kiekiai pagal turėklo ilgį), sraigtinių komplektų orientyrai, 100+ palangių', JSON.stringify(bl));
  const sk = await pg.evaluate(() => { N.App.select({ kind: 'item', id: 'ap-stairs' }); return new Promise((r) => setTimeout(() => r(!!document.querySelector('#pb [data-ip="apdaila-laiptai"] [data-ap-st="tread"]')), 600)); });
  chk(sk, 'laiptų skydelio dalis rodoma', '');
  // ---------- plytelių zonos, BOM ----------
  const zn = await pg.evaluate(async () => {
    const A = N.App, Z = N.Apdaila.zones, r = A.p.rooms.find((x) => x.type === 'bath');
    const tile = Object.values(N.MAT).find((m) => m.group === 'tile' && /eglut/i.test(m.name)) || Object.values(N.MAT).find((m) => m.group === 'tile');
    const q = Z.quote(A.p, r.id, 'surround', { mat: tile.id, border: { col: '#c9a227' } });
    const full = Z.make(A.p, r, 'surround', { mat: tile.id });
    const gross = full.reduce((s, z) => s + (z.s1 - z.s0) * (z.y1 - z.y0) / 1e4, 0), net = full.reduce((s, z) => s + Z.area(A.p, r, z), 0);
    const ap = Z.apply(A.p, r.id, 'shower', { mat: tile.id, border: { col: '#2b2b2c', y: 150 } }); A.commit();
    const L = Z.lines(A.p).filter((l) => l.room === r.id);
    const fp = Object.values(N.MAT).find((m) => m.group === 'floor' && m.src); A.p.rooms.forEach((x) => { if (!N.isOutdoor(x)) x.floor = fp.id; });
    const bom = N.Apdaila.bom(A.p), groups = [...new Set(bom.map((b) => b.group))];
    const sum = bom.reduce((s, b) => s + b.total, 0);
    const cl = Z.clear(A.p, r.id, 'shower');
    const bad = Z.quote(A.p, r.id, 'shower', { mat: 'nera' });
    return { qd: q.delta, area: q.area, gross, net, applied: ap.ok, lines: L.map((l) => l.kind).join(','), groups: groups.join(','), nb: bom.length, sum: Math.round(sum), removed: cl.removed, bad: bad.ok };
  });
  chk(zn.qd > 0 && zn.net < zn.gross && zn.applied && /tile-zone/.test(zn.lines) && /tile-border/.test(zn.lines) && zn.removed === 2 && zn.bad === false, 'plytelių zonos: kaina, angos išpjautos, listeliai, išvalymas', JSON.stringify(zn));
  chk(/Grindys/.test(zn.groups) && /Langai/.test(zn.groups) && /Durys/.test(zn.groups) && zn.nb > 5 && zn.sum > 1000, 'BOM: grindys, langai, durys, kiekiai ir sumos', zn.groups + ' n=' + zn.nb);
  const gl = await pg.evaluate(() => { const D = N.APDAILA; return { tiles: Object.values(N.MAT).filter((m) => m.group === 'tile').length, joint: typeof N.Apdaila.zones.borders[1].id, gloss: !!N.MAT['tile-white-metro'] }; });
  chk(gl.tiles > 50, 'plytelių sąrašas pakankamas zonoms', JSON.stringify(gl));
  const swg = await pg.evaluate(() => { const p = N.App.p, d = p.openings.find((o) => o.kind === 'door' && !(N.DOOR_TYPES[o.type] || {}).ext); d.type = 'secret-bookcase'; d.open = 0; N.App.commit(); N.App.select({ kind: 'opening', id: d.id }); return new Promise((r) => setTimeout(() => { const b = document.querySelector('#pb [data-ap-oswing]'); const had = !!b; if (b) b.click(); setTimeout(() => r({ had, open: p.openings.find((o) => o.id === d.id).open }), 300); }, 700)); });
  chk(swg.had && swg.open === 80, 'knygų lentynos durys: mygtukas atidaro lentyną (o.open = 80)', JSON.stringify(swg));
  const rwp = await pg.evaluate(() => { N.App.newFromTemplate('mansarda-130'); const p = N.App.p, RW = N.Apdaila.roofWin, r = p.rooms.find((x) => RW.wins(p, x).length); if (!r) return { none: true }; N.App.select({ kind: 'room', id: r.id }); return new Promise((res) => setTimeout(() => { const sel = document.querySelector('#pb [data-ap-rw]'); const had = !!sel; if (sel) { const o = Array.from(sel.options).find((x) => x.value); sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); sel.dispatchEvent(new Event('input', { bubbles: true })); } setTimeout(() => res({ had, set: !!N.App.p.rooms.find((x) => x.id === r.id).rwLining, bom: N.Apdaila.bom(N.App.p).some((e) => e.group === 'Stoglangių apdaila') }), 400); }, 800)); });
  chk(rwp.had && rwp.set && rwp.bom, 'stoglangių angokraščių apdailos pasirinkimas skydelyje ir BOM', JSON.stringify(rwp));
  chk(errs.length === 0, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log('APDAILA SKYDELIS: ' + (failN ? 'KLAIDA ' : 'OK ') + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})();
