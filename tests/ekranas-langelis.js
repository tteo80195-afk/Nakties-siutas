/* EKRANAS (VIDUS e1228): 2D langelio „+ − ⛶“ nedengia plano; 1280 px įrankių juostos – vienoje eilutėje ir niekas neišlenda.
   (1) garažo šablonai 1280×800 / 1440×900 / 1920×1080: mygtukų stačiakampis nekerta jokios patalpos, mygtukai veikia;
   (2) suskleistame langelyje ir vaikščiojant paslėpti, telefone (390) – savo vietoje;
   (3) 1280×800: antraštėje Pagalba ir Meniu matomi (planas, vaikščiojimas su ilgais vardais), 3D juosta viena eilutė ir nenukirsta
       (planas, vaikščiojimas, apkeistas vaizdas), vaikščiojant 2D langelio antraštė – viena eilutė.
   node tests/ekranas-langelis.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-langelis');

const buttons = (pg) => pg.evaluate(() => {
  const svg = document.querySelector('#svg').getBoundingClientRect(), V = N.App.plan.view, li = N.App.level;
  const rooms = N.App.p.rooms.filter((q) => q.level === li && !N.isOutdoor(q));
  const P = rooms.map((q) => q.pts.map((v) => [svg.left + V.x + v[0] * V.s, svg.top + V.y + v[1] * V.s]));
  const btn = ['#zin', '#zout', '#zfit'].map((q) => document.querySelector(q));
  const vis = btn.filter((b) => { const r = b.getBoundingClientRect(); return r.width >= 20 && r.height >= 20 && r.right <= innerWidth && r.bottom <= innerHeight; });
  let hit = null;
  for (const b of vis) {
    const r = b.getBoundingClientRect();
    for (let x = r.left + 1; x < r.right; x += 3) for (let y = r.top + 1; y < r.bottom; y += 3) {
      // matoma plano dalis – tik SVG ribose
      if (x < svg.left || x > svg.right || y < svg.top || y > svg.bottom) continue;
      const i = P.findIndex((poly) => N.G.inPoly([x, y], poly));
      if (i >= 0) { hit = rooms[i].name; break; }
    }
  }
  // ant plano, bet ne ant antraštės juostos
  const bar = document.querySelector('#inbar').getBoundingClientRect();
  const onBar = vis.every((b) => { const r = b.getBoundingClientRect(); return r.top >= bar.top - 1 && r.bottom <= bar.bottom + 1; });
  const clickable = vis.every((b) => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && (e === b || b.contains(e)); });
  return { n: vis.length, hit: onBar ? null : hit, clickable };
});
const bars = (pg) => pg.evaluate(() => {
  const out = (sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; });
  const head = out('#hdr .hr > *').filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.id || e.className);
  const bar = document.querySelector('#v3 .v3bar'), B = bar.getBoundingClientRect(), V = document.querySelector('#v3').getBoundingClientRect();
  const kids = out('#v3 .v3bar > *'), mids = [];
  kids.forEach((c) => { const r = c.getBoundingClientRect(), m = r.top + r.height / 2; if (!mids.some((u) => Math.abs(u - m) < 14)) mids.push(m); });
  const cut = kids.filter((c) => c.getBoundingClientRect().right > Math.min(V.right, innerWidth) + 0.5).map((c) => c.id || c.className);
  const c = document.querySelector('#hdr .whereb .crumb');
  return { head, rows: mids.length, cut, scroll: document.documentElement.scrollWidth, title: document.querySelector('#inTitle').offsetHeight, crumbCut: c.scrollWidth > c.clientWidth + 1 };
});

(async () => {
  for (const [W, H] of [[1280, 800], [1440, 900], [1920, 1080]]) {
    const A = await L.open({ viewport: { width: W, height: H } }), pg = A.pg, bad = [];
    for (const id of ['su-garazu-180', 'su-garazu-120', 'vila-220']) {
      await pg.evaluate((id) => N.App.newFromTemplate(id), id);
      await pg.waitForTimeout(1500);
      const r = await buttons(pg);
      if (r.n !== 3 || r.hit || !r.clickable) bad.push(`${id}: matomų ${r.n}, dengia „${r.hit}“, paspaudžiami ${r.clickable}`);
    }
    R.chk(!bad.length, `(1) ${W}×${H}: „+ − ⛶“ nedengia plano (blogų šablonų ${bad.length} iš 3)`, 'EKRANAS', bad.join(' | '));
    const s0 = await pg.evaluate(() => N.App.plan.view.s);
    await pg.click('#zin'); await pg.waitForTimeout(300);
    R.chk(await pg.evaluate((s0) => N.App.plan.view.s > s0 * 1.1, s0), `(1) ${W}×${H}: „+“ priartina`, 'EKRANAS');
    if (W === 1280) {
      await pg.click('#inFold'); await pg.waitForTimeout(400);
      R.chk((await buttons(pg)).n === 0, '(2) suskleistame langelyje mygtukų nėra', 'EKRANAS');
      await pg.click('#inFold'); await pg.waitForTimeout(400);
      R.chk((await buttons(pg)).n === 3, '(2) išskleidus – vėl yra', 'EKRANAS');
      // patalpos vardas kelyje (planas, pasirinkta patalpa): viskas telpa, „Šeimos namas“ nenukirstas
      await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(1500);
      await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => /svetaine/.test(q.name || '')); N.App.select({ kind: 'room', id: r.id }); }); await pg.waitForTimeout(900);
      const sel = await bars(pg), nameCut = await pg.evaluate(() => { const n = document.querySelector('.pname'); return n.scrollWidth > n.clientWidth + 1; });
      R.chk(!sel.head.length && sel.scroll <= 1280 && !sel.crumbCut && !nameCut, `(3) 1280 pasirinkta patalpa: antraštė telpa (puslapio plotis ${sel.scroll}), kelias ir pavadinimas nenukirsti`, 'EKRANAS', JSON.stringify({ sel, nameCut }));
      // ilgiausias šablono vardas ir ilgas patalpos vardas
      await pg.evaluate(() => N.App.newFromTemplate('su-garazu-180')); await pg.waitForTimeout(1500);
      let b = await bars(pg);
      R.chk(!b.head.length && b.scroll <= 1280 && !b.crumbCut, '(3) 1280 planas: antraštė telpa, kelias nenukirstas', 'EKRANAS', JSON.stringify(b));
      R.chk(b.rows === 1 && !b.cut.length, '(3) 1280 planas: 3D juosta viena eilutė, nenukirsta', 'EKRANAS', JSON.stringify(b));
      await pg.evaluate(() => [...document.querySelectorAll('#v3 .v3bar button')].find((x) => x.textContent.includes('Trečiu')).click()); await pg.waitForTimeout(1500);
      await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => /svetaine/.test(q.name || '')); const c = N.G.bbox(r.pts); N.App.v3.walkStart(c.x0 + c.w / 2, c.y0 + c.h / 2, 0, r.id); }); await pg.waitForTimeout(1500);
      b = await bars(pg);
      R.chk(!b.head.length && b.scroll <= 1280, `(3) 1280 vaikščiojant: Pagalba ir Meniu matomi (puslapio plotis ${b.scroll})`, 'EKRANAS', JSON.stringify(b));
      R.chk(!b.crumbCut, '(3) 1280 vaikščiojant: „aukštas · kambarys“ nenukirstas', 'EKRANAS', JSON.stringify(b));
      R.chk(b.rows === 1 && !b.cut.length, '(3) 1280 vaikščiojant: 3D juosta viena eilutė, nenukirsta', 'EKRANAS', JSON.stringify(b));
      R.chk(b.title <= 20, `(3) 1280 vaikščiojant: 2D langelio antraštė – viena eilutė (${b.title} px)`, 'EKRANAS');
      R.chk((await buttons(pg)).n === 0, '(2) vaikščiojant mygtukų nėra', 'EKRANAS');
      await pg.evaluate(() => N.App.stopWalk()); await pg.waitForTimeout(1000);
      // iš „Vidus“ žingsnio (siauras langelis)
      await pg.click('li[data-step="finish"]'); await pg.waitForTimeout(900);
      if (await pg.evaluate(() => N.Shell.inset().off)) { await pg.click('#inFold'); await pg.waitForTimeout(700); } // „Vidus“ langelį suskleidžia – išskleidžiame kaip vartotojas
      const f = await buttons(pg);
      R.chk(f.n === 3 && !f.hit && f.clickable, `(1) 1280 „Vidus“ (siauras langelis): mygtukai matomi ir nedengia plano`, 'EKRANAS', JSON.stringify(f));
      await pg.evaluate(() => [...document.querySelectorAll('#v3 .v3bar button')].find((x) => x.textContent.includes('Trečiu')).click()); await pg.waitForTimeout(1800);
      b = await bars(pg);
      R.chk(b.title <= 20, `(3) 1280 vaikščiojant iš „Vidus“: antraštė – viena eilutė (${b.title} px)`, 'EKRANAS');
      await pg.evaluate(() => N.App.stopWalk()); await pg.waitForTimeout(800);
      await pg.click('li[data-step="plan"]'); await pg.waitForTimeout(600);
      await pg.evaluate(() => N.Shell.setSwap(true)); await pg.waitForTimeout(1200);
      b = await bars(pg);
      R.chk(b.rows === 1 && !b.cut.length, '(3) 1280 apkeistas vaizdas: 3D juosta viena eilutė, nenukirsta', 'EKRANAS', JSON.stringify(b));
      const sw = await buttons(pg);
      R.chk(sw.n === 3 && sw.clickable, '(2) apkeistame vaizde mygtukai matomi ir paspaudžiami', 'EKRANAS', JSON.stringify(sw));
      await pg.evaluate(() => N.Shell.setSwap(false));
    }
    R.chk(!A.log.err.length, `${W}×${H}: be klaidų konsolėje`, 'EKRANAS', A.log.err.slice(0, 3).join(' | '));
    await A.close();
  }
  { const A = await L.open({ viewport: { width: 390, height: 844 } }), pg = A.pg;
    await pg.evaluate(() => N.App.newFromTemplate('su-garazu-180')); await pg.waitForTimeout(1500);
    R.chk(await pg.evaluate(() => !!document.querySelector('#cv > .zoomw #zin') && !document.querySelector('#ekZbar')), '(2) telefone (390) mygtukai savo vietoje', 'EKRANAS');
    R.chk(!A.log.err.length, '390: be klaidų konsolėje', 'EKRANAS', A.log.err.slice(0, 3).join(' | '));
    await A.close(); }
  R.summary();
})().catch((e) => { console.log('EKRANAS-LANGELIS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
