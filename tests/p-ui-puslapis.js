// E1.1 / E1.2 / E1.5 / E1.6 (P, UI-SHELL): vienas puslapis – 3D pagrindinis vaizdas, 2D planas – keičiamo dydžio ir suskleidžiamas
// langelis (nesikerta su įrankių juosta, 3D mygtukais ir skydeliu), Planas / Vidus / Išorė / Aplinka – įrankių rinkiniai tame pačiame
// puslapyje (išdėstymas nesikeičia), Sąmata / Statyba / Dokumentai – stalčiai (uždaromi mygtuku, Esc, dar kartą paspaudus),
// „Lauke / Viduje“ → „1 aukštas · Virtuvė“, kainos ir laiko juostelė (= N.Core.derive(p).cost.total, P50 iš grafiko),
// kiekvienas mygtukas ir laukas turi pavadinimą (statinė index.html patikra + Chromium prieinamumo medis), matmenys – skaičiais.
// Ekrano nuotraukos – docs/reports/e1/. Paleidimas: node tests/p-ui-puslapis.js (paskutinė eilutė „P UI PUSLAPIS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'e1');
fs.mkdirSync(REP, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
const AX_ROLES = new Set(['button', 'textbox', 'spinbutton', 'combobox', 'checkbox', 'slider', 'radio', 'searchbox', 'switch', 'menuitem', 'tab', 'link', 'listbox']);

/* 1. Statinė patikra: kiekvienas index.html mygtukas – su tekstu arba aria-label; laukas – su aria-label arba <label> */
function staticCheck() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const bad = [];
  const re = /<button\b([^>]*)>([\s\S]*?)<\/button>/g;
  let m, n = 0;
  while ((m = re.exec(html))) {
    n++;
    const attrs = m[1], inner = m[2].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();
    if (!inner && !/aria-label="[^"]+"/.test(attrs)) bad.push(attrs.trim().slice(0, 60));
  }
  const inp = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)].filter((x) => !/type="(hidden|file)"/.test(x[2]) && !/aria-label="[^"]+"/.test(x[2]));
  return { n, bad, inp: inp.map((x) => x[0].slice(0, 60)) };
}

(async () => {
  const st = staticCheck();
  chk(st.n > 10 && !st.bad.length, `index.html: visi ${st.n} mygtukai turi matomą tekstą arba aria-label`, st.bad.join(' | '));
  chk(!st.inp.length, 'index.html: visi laukai turi aria-label', st.inp.join(' | '));
  chk(/<!-- E1 ui-start -->/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')), 'index.html: žymė „<!-- E1 ui-start -->“ kitų E1 dalių <script>/<link> eilutėms');

  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const cdp = await ctx.newCDPSession(pg);
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 2).join('')));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'http://localhost:' + srv.address().port + '/';
  await pg.goto(url); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await pg.waitForTimeout(1800);
  const click = async (sel, ms = 600) => { await pg.click(sel); await pg.waitForTimeout(ms); };
  const shot = (n) => pg.screenshot({ path: path.join(REP, n + '.png') });
  const R = (q) => pg.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const cs = getComputedStyle(e); if (e.hidden || cs.display === 'none') return null; const r = e.getBoundingClientRect(); return r.width ? { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) } : null; }, q);
  const ov = (a, c) => (a && c ? Math.max(0, Math.min(a.r, c.r) - Math.max(a.l, c.l)) * Math.max(0, Math.min(a.b, c.b) - Math.max(a.t, c.t)) : 0);
  const same = (a, c) => !!a && !!c && ['l', 't', 'r', 'b'].every((k) => Math.abs(a[k] - c[k]) <= 1);
  const geo = async () => ({ v3: await R('#v3'), cv: await R('#cv'), dock: await R('#dock'), floors: await R('#floors'), panel: await R('#panel'), bar: await R('#v3 .v3bar'), strip: await R('#pstrip') });
  const noOverlap = (g, also = []) => {
    const bad = [];
    for (const k of ['dock', 'floors', 'panel', 'bar', 'strip', ...also]) if (ov(g.cv, g[k]) > 0) bad.push(k);
    if (g.cv && g.v3 && (g.cv.l < g.v3.l || g.cv.r > g.v3.r || g.cv.b > g.v3.b || g.cv.t < g.v3.t)) bad.push('už 3D ribų');
    return bad;
  };

  /* 2. Vienas puslapis: įrankių rinkiniai nekeičia 3D ir 2D langelio vietos */
  const g0 = await geo();
  chk(g0.v3 && g0.cv && g0.v3.w > g0.cv.w && g0.v3.h > g0.cv.h && g0.v3.w * g0.v3.h > 0.4 * 1440 * 844, '3D – pagrindinis vaizdas, 2D planas – mažesnis langelis', JSON.stringify({ v3: g0.v3, cv: g0.cv }));
  chk(!noOverlap(g0).length, '2D langelis 3D viduje ir nesikerta su įrankiais, aukštais, 3D mygtukais, skydeliu ir kainos juostele', noOverlap(g0).join(', '));
  await shot('puslapis-planas');
  const moved = [];
  for (const z of ['in', 'out', 'site', 'plan']) {
    await click(`#steps [data-zone="${z}"]`, 700);
    const g = await geo();
    // EKRANAS (sprintas 2026-12-21): 3D zonose (Vidus / Išorė / Aplinka) 2D langelis suskleidžiamas į juostelę – leidžiama; 3D nejuda
    if (!same(g.v3, g0.v3) || !(same(g.cv, g0.cv) || (z !== 'plan' && g.cv && g.cv.h <= 40))) moved.push(z + ' ' + JSON.stringify({ v3: g.v3, cv: g.cv }));
    if (noOverlap(g).length) moved.push(z + ': dengiasi ' + noOverlap(g).join(','));
  }
  chk(!moved.length, 'Planas → Vidus → Išorė → Aplinka → Planas: 3D ir 2D langelis nepajuda ir nepakeičia dydžio', moved.join(' | '));
  chk(await pg.evaluate(() => N.App.step === 'plan' && typeof N.App.setStep === 'function' && document.querySelectorAll('#steps li[data-step]').length === 7), 'N.App.setStep ir #steps li[data-step] veikia kaip anksčiau');

  /* 3. 2D langelis: dydis tempiant, suskleidimas, prisiminimas */
  const rs = await R('#inRs');
  await pg.mouse.move(rs.l + rs.w / 2, rs.t + rs.h / 2); await pg.mouse.down(); await pg.mouse.move(rs.l + rs.w / 2 - 60, rs.t + rs.h / 2 + 50, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(400); // numatytas langelis mažesnis (kritikas 1440×900) – mažinama 60 × 50
  let g = await geo();
  chk(Math.abs(g.cv.w - (g0.cv.w - 60)) <= 3 && Math.abs(g.cv.h - (g0.cv.h - 50)) <= 3 && g.cv.l === g0.cv.l && g.cv.b === g0.cv.b, 'tempiant rankenėlę langelis mažėja (plotis −60, aukštis −50), kairys apatinis kampas lieka', JSON.stringify(g.cv));
  const svgW = await pg.evaluate(() => Math.round(document.querySelector('#svg').getBoundingClientRect().width));
  chk(Math.abs(svgW - g.cv.w) <= 3, 'planas (#svg) užpildo langelį po dydžio pakeitimo', svgW + ' / ' + g.cv.w);
  const ls1 = await pg.evaluate(() => JSON.parse(localStorage.getItem('nk-inset') || 'null'));
  chk(ls1 && Math.abs(ls1.w - g.cv.w) <= 3 && !ls1.off, 'langelio dydis įsimintas (localStorage „nk-inset“)', JSON.stringify(ls1));
  const rs2 = await R('#inRs');
  await pg.mouse.move(rs2.l + 5, rs2.t + 5); await pg.mouse.down(); await pg.mouse.move(1430, 70, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(400);
  g = await geo();
  chk(!noOverlap(g).length && g.cv.w > g0.cv.w, 'ištemptas iki krašto langelis apribojamas: lieka 3D viduje, neužlenda ant 3D mygtukų, skydelio ir įrankių', JSON.stringify(g.cv) + ' ' + noOverlap(g).join(','));
  await shot('puslapis-didelis-planas');
  await pg.keyboard.press('Escape');
  await pg.focus('#inRs'); for (let i = 0; i < 20; i++) await pg.keyboard.press('ArrowLeft'); for (let i = 0; i < 20; i++) await pg.keyboard.press('ArrowDown');
  await pg.waitForTimeout(300); g = await geo();
  chk(g.cv.w >= 260 && g.cv.w < 300 && g.cv.h >= 180 && g.cv.h < 220, 'rankenėlė valdoma ir rodyklėmis; mažiausias langelis 260 × 180', JSON.stringify(g.cv));
  await pg.evaluate(() => N.Shell.setInset({ w: 600, h: 440 })); await pg.waitForTimeout(300);
  const gS = await geo();
  await click('#inFold', 400);
  g = await geo();
  const fold = await pg.evaluate(() => ({ off: document.querySelector('#main').classList.contains('inoff'), ex: document.querySelector('#inFold').getAttribute('aria-expanded'), tx: document.querySelector('#inFold').textContent.trim(), ls: JSON.parse(localStorage.getItem('nk-inset')) }));
  chk(fold.off && g.cv.h <= 40 && fold.ex === 'false' && /Išskleisti/.test(fold.tx) && fold.ls.off, 'mygtukas „Suskleisti“ suskleidžia langelį į juostelę („Išskleisti“), būsena įsiminta', JSON.stringify({ cv: g.cv, fold }));
  chk(same(g.v3, g0.v3), 'suskleidus 3D vaizdas nepasikeičia');
  await shot('puslapis-suskleista');
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(1500);
  const re = await pg.evaluate(() => ({ off: document.querySelector('#main').classList.contains('inoff'), w: N.Shell.inset().w, h: N.Shell.inset().h }));
  chk(re.off && re.w <= 600 && re.h <= 440 && re.w >= 300, 'po perkrovimo langelis lieka suskleistas, dydis – tas pats arba apribotas iki ¼ 3D (EKRANAS)', JSON.stringify(re));
  await pg.keyboard.press('3'); await pg.waitForTimeout(400);
  g = await geo();
  chk(!(await pg.evaluate(() => document.querySelector('#main').classList.contains('inoff'))) && Math.abs(g.cv.w - gS.cv.w) <= 1 && Math.abs(g.cv.h - gS.cv.h) <= 1, 'klavišas „3“ išskleidžia langelį to paties dydžio', JSON.stringify(g.cv));
  const gA = await geo();

  /* 4. Stalčiai: Sąmata / Statyba / Dokumentai */
  await click('#steps [data-zone="site"]', 700);
  const dr = {};
  for (const [z, title, how] of [['cost', 'Sąmata', 'btn'], ['build', 'Statyba', 'esc'], ['docs', 'Dokumentai', 'again']]) {
    await click(`#steps [data-zone="${z}"]`, 900);
    const s = await pg.evaluate(() => ({ fold: !!(N.Shell && N.Shell.ins && N.Shell.ins.off), step: N.App.step, d: document.body.dataset.drawer || null, bar: !document.querySelector('#dbar').hidden, t: document.querySelector('#dtitle').textContent, pb: document.querySelector('#pb').textContent.length }));
    const gd = await geo();
    if (z === 'cost') await shot('puslapis-samata');
    if (how === 'btn') await click('#dclose', 600);
    if (how === 'esc') { await pg.mouse.click(5, 895); await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); }
    if (how === 'again') await click(`#steps [data-zone="${z}"]`, 600);
    const after = await pg.evaluate(() => ({ step: N.App.step, zone: document.body.dataset.zone, d: document.body.dataset.drawer || null, bar: !document.querySelector('#dbar').hidden }));
    dr[z] = { open: s.step === z && s.d === z && s.bar && s.t === title && s.pb > 50, still: same(gd.v3, gA.v3) && (z === 'build' || s.fold ? s.fold || same(gd.cv, gA.cv) : same(gd.cv, gA.cv)), /* EKRANAS: stalčiuose langelis gali būti suskleistas */ /* U2 (2026-12-21): „Statyboje“ 2D langelis suskleidžiamas – 3D nejuda */ closed: !after.d && !after.bar && after.step === 'ext' && after.zone === 'site', how };
  }
  chk(Object.values(dr).every((x) => x.open), 'Sąmata, Statyba, Dokumentai atsidaro kaip stalčiai su pavadinimu ir turiniu', JSON.stringify(dr));
  chk(Object.values(dr).every((x) => x.still), 'atidarius stalčių 3D ir 2D langelis nepajuda', JSON.stringify(dr));
  chk(Object.values(dr).every((x) => x.closed), 'stalčius uždaromas mygtuku „Uždaryti“, Esc ir dar kartą paspaudus – grįžtama į tą patį įrankių rinkinį (Aplinka)', JSON.stringify(dr));
  const drw = await geo(); await click('#steps [data-zone="cost"]', 700);
  const dg = await R('#panel');
  chk(dg && dg.w >= 480 && ov(dg, await R('#pstrip')) === 0 && ov(dg, await R('#cv')) === 0, 'stalčius platesnis už skydelį, neuždengia 2D langelio, kainos juostelė lieka matoma virš jo', JSON.stringify(dg));
  await click('#dclose', 500);
  void drw;

  /* 5. „Lauke / Viduje“ ir „1 aukštas · Virtuvė“ */
  /* KOKYBĖ e1228: laukiama žyma skaičiuojama iš KAMEROS vietos (etapo 6 užduotis), ne iš atidaryto įrankių rinkinio – iš viršaus žiūrint tai „Lauke“ */
  const W = () => pg.evaluate(() => ({ want: (() => { const c = N.App.v3.cam.position, x = c.x * 100, y = c.z * 100, h = c.y * 100; return N.App.p.levels.some((lv) => { const z0 = N.levelZ(N.App.p, lv.idx); return h >= z0 - 1 && h <= z0 + (lv.height || 280) && N.App.p.rooms.some((r) => r.level === lv.idx && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && N.G.inPoly([x, y], r.pts)); }) ? 'Viduje' : 'Lauke'; })(), io: document.querySelector('#whereIO').textContent, crumb: document.querySelector('#whereCrumb').textContent, cv: !document.querySelector('#whereCrumb').hidden, pop: !document.querySelector('#wherePop').hidden, step: N.App.step, zone: document.body.dataset.zone, sel: N.App.sel && N.App.sel.id }));
  await click('#steps [data-zone="plan"]', 500);
  let w = await W();
  const wIn = w.io === w.want && w.cv && /^1 aukštas/.test(w.crumb);
  await click('#steps [data-zone="out"]', 500); const wOut = (await W()).io === 'Lauke';
  await click('#steps [data-zone="site"]', 500); const wSite = (await W()).io === 'Lauke';
  await click('#steps [data-zone="in"]', 500); const wV = await W(); const wVid = wV.io === wV.want;
  chk(wIn && wOut && wSite && wVid, 'viršuje rodoma „Viduje / Lauke“ pagal kameros vietą su aukštu (Planas, Vidus) ir „Lauke · Išorė / Aplinka“', JSON.stringify({ wIn, wOut, wSite, wVid, planas: [w.io, w.want, w.crumb], vidus: [wV.io, wV.want] }));
  const kitchen = await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => /virtuv/i.test(q.name) && !N.isOutdoor(q)); return r ? { id: r.id, name: r.name } : null; });
  await pg.evaluate((id) => N.App.select({ kind: 'room', id }), kitchen.id); await pg.waitForTimeout(300);
  await click('#whereBtn', 400);
  w = await W();
  chk(w.pop && w.cv && w.crumb === '1 aukštas · ' + kitchen.name, `paspaudus – „1 aukštas · ${kitchen.name}“ ir pasirinkimų langas`, JSON.stringify(w));
  await shot('puslapis-kur-esu');
  const other = await pg.evaluate((k) => { const r = N.App.p.rooms.find((q) => q.id !== k && !N.isOutdoor(q) && q.level === 0); return { id: r.id, name: r.name }; }, kitchen.id);
  await click(`#wherePop [data-wroom="${other.id}"]`, 500);
  w = await W();
  chk(w.sel === other.id && w.crumb === '1 aukštas · ' + other.name, 'kambario mygtukas pažymi kitą kambarį ir atnaujina kelią', JSON.stringify(w));
  await click('#wherePop [data-wio="out"]', 700); w = await W();
  chk(w.io === 'Lauke' && (w.zone === 'out' || w.zone === 'site') && /Išorė|Aplinka/.test(w.crumb), '„Lauke“ perjungia į išorės įrankius', JSON.stringify(w));
  await click('#wherePop [data-wio="in"]', 700); w = await W();
  chk(w.io === 'Viduje' && w.zone === 'in' && /^1 aukštas/.test(w.crumb), '„Viduje“ grąžina į vidaus įrankius', JSON.stringify(w));
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); w = await W();
  chk(!w.pop && w.cv, 'Esc uždaro „Kur esu“ langą (kelias lieka matomas)', JSON.stringify(w));
  // kritikas 1 (6), kritikas 2 (7): „Vidus“ – 3D kamera kambaryje akių lygyje (dabartinis aukštas be stogo)
  await click('#steps [data-zone="plan"]', 500);
  await pg.evaluate(() => { const A = N.App; A.cutaway = false; if (A.v3) { A.v3.setCutaway(false); A.v3.fitView(); } });
  await click('#steps [data-zone="in"]', 700);
  const cam = await pg.evaluate(() => { const A = N.App, v = A.v3; if (!v) return null; const c = v.cam.position, r = A.p.rooms.find((q) => q.level === A.level && !N.isOutdoor(q) && N.G.inPoly([c.x * 100, c.z * 100], q.pts)); return { cut: A.cutaway && v.cutaway, focus: v.focus === A.level, inside: v.inside(), room: r ? r.name : null, eye: +(c.y - N.levelZ(A.p, A.level) / 100).toFixed(2), btn: document.querySelector('#v3cut').classList.contains('on') }; });
  chk(cam && cam.cut && cam.focus && cam.btn && cam.inside && cam.room && cam.eye > 1.3 && cam.eye < 2, '„Vidus“ perjungia 3D kamerą į vidų: tik šis aukštas be stogo, kamera kambaryje akių lygyje', JSON.stringify(cam));
  await click('#steps [data-zone="cost"]', 600); await click('#dclose', 600);
  const cam2 = await pg.evaluate(() => { const A = N.App, v = A.v3; return v ? { cut: A.cutaway && v.cutaway, step: A.step } : null; });
  chk(cam2 && cam2.cut && cam2.step === 'finish', 'uždarius stalčių grįžtama į Vidų, vaizdas lieka viduje', JSON.stringify(cam2));
  // pirmu asmeniu: juostoje ne „Planas“, o kur stovi figūrėlė
  const walkIn = await pg.evaluate(async () => {
    const A = N.App, r = A.p.rooms.find((q) => /virtuv/i.test(q.name)), c = N.labelPoint ? N.labelPoint(r.pts) : r.pts[0];
    A.startWalkAt([c[0], c[1]]); A.onWalk(c[0], c[1], 0, 0);
    await new Promise((ok) => setTimeout(ok, 400));
    const on = document.querySelector('#steps li.on');
    return { io: document.querySelector('#whereIO').textContent, crumb: document.querySelector('#whereCrumb').textContent, walk: document.body.dataset.walk, onBg: on ? getComputedStyle(on).backgroundColor : null, room: r.name };
  });
  const walkOut = await pg.evaluate(async () => { const A = N.App, s = A.p.site; A.onWalk(s.x + 50, s.y + 50, 0, 0); await new Promise((ok) => setTimeout(ok, 400)); const o = { io: document.querySelector('#whereIO').textContent, crumb: document.querySelector('#whereCrumb').textContent }; A.stopWalk(); await new Promise((ok) => setTimeout(ok, 300)); o.after = document.body.dataset.walk || null; return o; });
  chk(walkIn.walk === '1' && walkIn.io === 'Viduje' && walkIn.crumb === '1 aukštas · ' + walkIn.room && /rgba\(0, 0, 0, 0\)|transparent/.test(walkIn.onBg || 'transparent'), `pirmu asmeniu: „Viduje · ${walkIn.crumb}“, joks įrankių rinkinys („Planas“) nepažymėtas`, JSON.stringify(walkIn));
  chk(walkOut.io === 'Lauke' && !walkOut.after, 'figūrėlei išėjus į sklypą – „Lauke“; baigus vaikščioti žymė nuimama', JSON.stringify(walkOut));
  // kitas aukštas: dviejų aukštų šablonas
  const two = await pg.evaluate(() => { const t = N.TEMPLATES.find((x) => { try { const p = x.build(); return p.levels.filter((l) => l.idx >= 0).length >= 2 && p.rooms.some((r) => r.level === 1 && !N.isOutdoor(r)); } catch (e) { return false; } }); return t ? t.id : null; });
  if (two) {
    await pg.evaluate((id) => N.App.newFromTemplate(id), two); await pg.waitForTimeout(1800);
    await click('#steps [data-zone="plan"]', 500);
    await click('#whereBtn', 300); await click('#wherePop [data-wlv="1"]', 600);
    w = await W();
    const lv = await pg.evaluate(() => N.App.level);
    const r2 = await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => q.level === 1 && !N.isOutdoor(q) && q.pts.length >= 3); return { id: r.id, name: r.name }; });
    await click(`#wherePop [data-wroom="${r2.id}"]`, 500);
    const w2 = await W();
    chk(lv === 1 && /^2 aukštas/.test(w.crumb) && w2.crumb === '2 aukštas · ' + r2.name, `aukšto mygtukas perjungia į 2 aukštą („${w2.crumb}“, šablonas ${two})`, JSON.stringify({ lv, w, w2 }));
    await pg.keyboard.press('Escape');
    await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(1800);
  } else chk(false, 'yra dviejų aukštų šablonas aukšto perjungimui patikrinti');

  /* 6. Kainos ir laiko juostelė */
  await click('#steps [data-zone="plan"]', 500);
  await pg.waitForTimeout(1200);
  const P = () => pg.evaluate(() => { const D = N.Core.derive(N.App.p), f = N.buildForecast ? N.buildForecast(Object.assign({}, N.App.p), D.cost) : null; return { sum: document.querySelector('#psum').textContent, dur: document.querySelector('#pdur').textContent, exp: N.Core.money(D.cost.total), total: D.cost.total, data: +document.querySelector('#pstrip').dataset.total, expDur: f ? N.durText(f) : null, vis: !!document.querySelector('#pstrip').offsetParent, name: document.querySelector('#pstrip').textContent.replace(/\s+/g, ' ').trim() }; });
  let p1 = await P();
  chk(p1.vis && p1.sum === p1.exp && Math.abs(p1.data - p1.total) < 0.01, `kainos juostelė = N.Core.derive(p).cost.total (${p1.sum})`, JSON.stringify(p1));
  chk(/mėn/.test(p1.dur) && p1.dur === p1.expDur, `trukmė – P50 iš statybų grafiko (${p1.dur})`, JSON.stringify(p1));
  // pakeitimas: kambario plotis +1 m (skydelio skaičių laukas)
  const big = await pg.evaluate(() => { const r = N.App.p.rooms.find((q) => /virtuv/i.test(q.name)); N.App.select({ kind: 'room', id: r.id }); return r.id; });
  await pg.waitForTimeout(400);
  const fw = await pg.evaluate(() => { const e = document.querySelector('#f-rw'); return e ? { type: e.type, im: e.inputMode, v: parseFloat(String(e.value).replace(',', '.')), lab: e.labels && e.labels[0] ? e.labels[0].childNodes[0].textContent.trim() : '' } : null; });
  chk(fw && (fw.type === 'number' || /decimal|numeric/.test(fw.im)) && /,\s*(m|cm)$/.test(fw.lab) && isFinite(fw.v), `kambario plotis įvedamas skaičiumi, vienetas prie lauko („${fw && fw.lab}“)`, JSON.stringify(fw));
  const nv = /cm$/.test(fw.lab) ? String(fw.v + 100) : String(+(fw.v + 1).toFixed(2)).replace('.', ',');
  await pg.fill('#f-rw', nv); await pg.press('#f-rw', 'Enter'); await pg.waitForTimeout(1500);
  const p2 = await P();
  // K3/K1 (2026-12-21): seimos-100 virtuvės platinimas gali perstumti bendrą sieną (kaimyninis kambarys siaurėja) – kaina keičiasi, bet nebūtinai didėja
  chk(Math.abs(p2.total - p1.total) > 1 && p2.sum === p2.exp && Math.abs(p2.data - p2.total) < 0.01, `po pakeitimo juostelė atsinaujina (${p1.sum} → ${p2.sum})`, JSON.stringify(p2));
  chk(p2.dur === p2.expDur, 'po pakeitimo trukmė atsinaujina kartu', JSON.stringify(p2));
  void big;
  const t0 = await pg.evaluate(() => { const t = performance.now(); for (let i = 0; i < 50; i++) N.Shell.renderPrice(); return performance.now() - t; });
  chk(t0 < 25, `juostelė pigi: 50 perpiešimų be pakeitimo – ${t0.toFixed(1)} ms (talpykla pagal p._rev)`);
  chk(/Kaina/.test(p2.name) && /Trukmė/.test(p2.name), 'juostelės pavadinimas skaitomas (Kaina … Trukmė …)', p2.name);
  await click('#pstrip', 800);
  chk(await pg.evaluate(() => N.App.step === 'cost' && document.body.dataset.drawer === 'cost'), 'paspaudus juostelę – atsidaro Sąmata');
  await click('#dclose', 500);

  /* 7. Kiekvienas mygtukas ir laukas turi pavadinimą (Chromium prieinamumo medis + aria-label piktogramų mygtukams) */
  const audit = async (where) => {
    await pg.waitForTimeout(250);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const bad = nodes.filter((n) => !n.ignored && n.role && AX_ROLES.has(n.role.value) && !(n.name && String(n.name.value).trim()));
    const out = [];
    for (const n of bad.slice(0, 5)) {
      try { const r = await cdp.send('DOM.resolveNode', { backendNodeId: n.backendDOMNodeId }); const v = await cdp.send('Runtime.callFunctionOn', { objectId: r.object.objectId, functionDeclaration: 'function(){return this.outerHTML.slice(0,120)}', returnByValue: true }); out.push(n.role.value + ' ' + v.result.value); } catch (e) { out.push(n.role.value); }
    }
    const icon = await pg.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter((b) => b.offsetParent && !b.closest('[hidden]') && !(b.closest('details:not([open])') && !b.closest('summary')) && !/[\p{L}\p{N}]/u.test(b.innerText || '') && !b.getAttribute('aria-label') && !b.getAttribute('aria-labelledby')).map((b) => b.outerHTML.slice(0, 100)));
    const num = await pg.evaluate(() => [...document.querySelectorAll('#pb input, #wherePop input')].filter((e) => e.offsetParent && e.labels && e.labels[0] && /,\s*(cm|mm|m|m²|°)\s*$/i.test(e.labels[0].childNodes[0] ? e.labels[0].childNodes[0].textContent.trim() : '') && !(e.type === 'number' || e.type === 'range' || /decimal|numeric/.test(e.inputMode))).map((e) => e.id || e.outerHTML.slice(0, 80)));
    return { where, n: nodes.filter((x) => !x.ignored && x.role && AX_ROLES.has(x.role.value)).length, bad: bad.length, ex: out, icon, num };
  };
  const A = [];
  A.push(await audit('Planas'));
  for (const z of ['in', 'out', 'site', 'cost', 'build', 'docs']) { await click(`#steps [data-zone="${z}"]`, 900); A.push(await audit(z)); }
  await click('#steps [data-zone="plan"]', 500);
  await pg.evaluate(() => N.App.setTool('furniture')); A.push(await audit('baldai'));
  await pg.evaluate(() => { N.App.setTool('select'); N.App.select({ kind: 'item', id: N.App.p.items[0].id }); }); A.push(await audit('baldas'));
  await pg.evaluate(() => { N.App.select({ kind: 'opening', id: N.App.p.openings[0].id }); }); A.push(await audit('anga'));
  await pg.evaluate(() => { N.App.select(null); }); await click('#whereBtn', 300); A.push(await audit('kur esu')); await pg.keyboard.press('Escape');
  await click('#mbtn', 300); A.push(await audit('meniu')); await pg.keyboard.press('Escape'); await pg.mouse.click(700, 500);
  const axBad = A.filter((x) => x.bad), icBad = A.filter((x) => x.icon.length), nBad = A.filter((x) => x.num.length);
  chk(!axBad.length, `prieinamumo medis: visi mygtukai ir laukai turi pavadinimą (${A.length} būsenos, ${A.reduce((s, x) => s + x.n, 0)} elementų)`, JSON.stringify(axBad.map((x) => [x.where, x.bad, x.ex])));
  chk(!icBad.length, 'mygtukai tik su piktograma turi aria-label (AI agentas juos randa pagal pavadinimą)', JSON.stringify(icBad.map((x) => [x.where, x.icon.slice(0, 3)])));
  chk(!nBad.length, 'matmenų laukai (cm, m, °) – skaičių laukai (type=number arba skaitmenų klaviatūra)', JSON.stringify(nBad.map((x) => [x.where, x.num])));
  // AI agentas randa pagrindinius valdiklius pagal pavadinimą (Playwright getByRole)
  const byRole = await Promise.all([['button', /^Viduje|^Kur esu/], ['button', /Suskleisti/], ['button', /Kaina/], ['button', /^Projektas/], ['spinbutton', /Lubų aukštis/]].map(async ([r, n]) => (await pg.getByRole(r, { name: n }).count()) > 0));
  chk(byRole.every(Boolean), 'getByRole randa „Kur esu“, „Suskleisti“, kainos juostelę, „Projektas“ ir „Lubų aukštis, cm“', JSON.stringify(byRole));

  /* 7b. Kritikas 1: tereriai atskirai nuo € kainos (9), skaičius + žodis prie zonų (17), rami plano paletė (16), Dokumentai (20) */
  const wal = await pg.evaluate(() => { const w = document.querySelector('#wallet'), s = document.querySelector('#pstrip'), a = w.getBoundingClientRect(), b = s.getBoundingClientRect(); return { tx: w.innerText.replace(/\s+/g, ' ').trim(), inStrip: s.contains(w), euro: /€/.test(w.innerText), stripEuro: /€/.test(s.innerText), apart: a.bottom <= b.top || a.left >= b.right || a.right <= b.left }; });
  chk(/^Biudžet/i.test(wal.tx) && wal.stripEuro && !wal.inStrip && wal.apart, `biudžeto juosta pavadinta „${wal.tx}“ ir atskirta nuo € kainos juostelės`, JSON.stringify(wal));
  const zcw = await pg.evaluate(() => [...document.querySelectorAll('#steps .zc')].map((b) => ({ t: b.textContent, title: b.title })));
  chk(zcw.length >= 1 && zcw.every((x) => /^\d+ [a-ząčęėįšųūž]+/i.test(x.t) && x.title), 'prie zonų – skaičius su žodžiu („2 be kainos“, „1 tikrinti“), paaiškinimas užuominoje', JSON.stringify(zcw));
  const pal = await pg.evaluate(() => { const r = document.querySelector('#svg .room'); const f = r ? getComputedStyle(r).filter : ''; const hdr = getComputedStyle(document.querySelector('#hdr')).backgroundColor, dock = getComputedStyle(document.querySelector('#dock')).backgroundColor; const sat = (c) => { const m = c.match(/\d+/g).map(Number); const mx = Math.max(m[0], m[1], m[2]), mn = Math.min(m[0], m[1], m[2]); return mx ? (mx - mn) / mx : 0; }; return { f, hdr, dock, sh: sat(hdr), sd: sat(dock) }; });
  chk(/saturate\(0\.4/.test(pal.f) && pal.sh < 0.1 && pal.sd < 0.1, 'rami paletė: kambarių spalvos plane prislopintos, antraštė ir įrankių juosta neutralios (be sodrios mėlynos)', JSON.stringify(pal));
  await click('#steps [data-zone="docs"]', 900);
  const doc = await pg.evaluate(() => { const top = document.querySelector('#pb .doc-top'), h2 = [...document.querySelectorAll('#pb h2')].find((h) => /Brėžiniai/.test(h.textContent)); return { btn: top ? [...top.querySelectorAll('button')].map((b) => b.textContent.trim()) : [], above: !!(top && h2 && top.getBoundingClientRect().top < h2.getBoundingClientRect().top) }; });
  chk(doc.btn.slice(0, 3).join('|') === 'Išsaugoti|Palyginti variantus|Sąmata ir pirkinių sąrašas' && doc.above, 'Dokumentai: viršuje „Išsaugoti“, „Palyginti variantus“, „Sąmata ir pirkinių sąrašas“', JSON.stringify(doc));
  const ver = async (cls) => pg.evaluate((cls) => { document.body.classList.remove('v-simple', 'v-builder'); document.body.classList.add(cls); const vis = (q) => { const e = document.querySelector(q); return !!(e && getComputedStyle(e).display !== 'none'); }; return { pp: vis('#pb [data-docm="pp"]'), ifc: vis('#pb [data-docm="ifc"]'), zip: vis('#pb [data-docm="ppzip"]'), dxf: vis('#pb [data-docm="drawings"]'), mpp: vis('#menu [data-m="pp"]'), mifc: vis('#menu [data-m="ifc"]'), pdf: vis('#pb [data-docm="pdf"]'), save: vis('#pb [data-act="docsave"]') }; }, cls);
  const vs = await ver('v-simple'), vb = await ver('v-builder');
  chk(!vs.pp && !vs.ifc && !vs.zip && !vs.dxf && !vs.mpp && !vs.mifc && vs.pdf && vs.save, 'paprastoje versijoje PP, IFC / BIM, DXF paslėpti (ir meniu), PDF ir „Išsaugoti“ lieka', JSON.stringify(vs));
  chk(vb.pp && vb.ifc && vb.zip && vb.dxf && vb.mpp, 'statybininko versijoje PP, IFC, DXF matomi', JSON.stringify(vb));
  await shot('puslapis-dokumentai');
  await click('#dclose', 500);
  const vers0 = await pg.evaluate(() => (N.App.p.ui && N.App.p.ui.version) || null);
  await pg.evaluate((v) => { document.body.classList.remove('v-simple', 'v-builder'); if (N.UIStart && N.UIStart.paint) N.UIStart.paint(); else if (v) document.body.classList.add(v === 'builder' ? 'v-builder' : 'v-simple'); }, vers0);

  /* 8. Dizaino sistema: vienas kintamųjų rinkinys, vienas akcentas */
  const tok = await pg.evaluate(() => { const cs = getComputedStyle(document.documentElement); const v = (k) => cs.getPropertyValue(k).trim(); return { accent: v('--accent'), blue: v('--blue'), acc: v('--acc'), sp: v('--sp-4'), r: v('--r-lg'), sh: v('--shadow-2'), fs: v('--fs-md'), hdr: getComputedStyle(document.querySelector('#hdr')).backgroundColor, card: getComputedStyle(document.querySelector('.card')).backgroundColor, on: getComputedStyle(document.querySelector('#steps li.on')).color, dockOn: getComputedStyle(document.querySelector('#dock button.on')).color }; });
  chk(tok.accent && tok.sp && tok.r && tok.sh && tok.fs && tok.on === tok.dockOn && tok.hdr === tok.card, 'dizaino sistema: žetonai (akcentas, tarpai, spinduliai, šešėliai, šriftai), rami antraštė, tas pats akcentas aktyviam įrankiui ir rinkiniui', JSON.stringify(tok));

  /* 9. 1280 × 720: nesikerta ir telpa */
  await pg.setViewportSize({ width: 1280, height: 720 }); await pg.waitForTimeout(600);
  g = await geo();
  const hdrOver = await pg.evaluate(() => { const h = document.querySelector('#hdr'), st = document.querySelector('#steps'); return h.scrollWidth > h.clientWidth + 1 || st.scrollWidth > st.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1; });
  chk(!noOverlap(g).length && !hdrOver, '1280 × 720: 2D langelis nesikerta su įrankiais ir skydeliu, antraštė telpa', JSON.stringify({ cv: g.cv, bad: noOverlap(g), hdrOver }));
  await shot('puslapis-1280');

  const real = errs.filter((e) => !/favicon|404|fonts\.g/.test(e));
  chk(!real.length, 'be konsolės klaidų', real.slice(0, 3).join(' | '));
  console.log(failN ? `P UI PUSLAPIS: KLAIDA ${failN} iš ${okN + failN}` : `P UI PUSLAPIS: OK ${okN}/${okN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('P UI PUSLAPIS: KRITO ' + e.message); process.exit(2); });
