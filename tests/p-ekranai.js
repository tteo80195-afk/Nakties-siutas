// P (kritika D1, D2, D6, B7, D7, D9, D11, U1, U4, B6): ekranų išdėstymas telefone, planšetėje ir kompiuteryje.
// Atidaromas šablonas „seimos-100“ ekranuose 390×844, 1024×768, 1280×800, 1568×900 ir tikrinama:
//  – telefone #v3 matomas ≥ 60 % ekrano ploto; skydeliai – apatiniai lapai (2D planas, Įrankiai, Aukštai, Informacija),
//    vienu metu vienas, uždaromi × ir braukiant žemyn; „Kaina“ rodo sumą ir atidaro sąmatą; įrankis → 2D planas;
//  – jokie matomi skydeliai nepersidengia su 3D juosta (.v3bar / #v3cam) ir tarpusavyje (išskyrus atidarytą lapą);
//  – skirtukų tekstai neperpildyti (scrollWidth ≤ clientWidth + 1), planšetėje ir kompiuteryje visi skirtukai telpa;
//  – kainos juostos elementai (užrašas, suma, pokytis „+X €“, trukmė, „Sąmata ›“) nepersidengia;
//  – „Kur esu“ ir projekto pavadinimas: visas tekstas užuominoje, ≥ 1280 px – nenukirsti; suskleisto 2D langelio juosta be nukirpto teksto;
//  – „Statyba“ / „Dokumentai“ atsidaro slinkti į pradžią; „Dokumentuose“ vienas pirkinių sąrašo mygtukas;
//  – trūkumų žodis ant tamsaus skirtuko – kontrastas ≥ 4,5; šablonų galerijos „Rodoma n iš m“ neišlenda.
// Ekrano nuotraukos – docs/reports/ekranai/*.png.
// Paleidimas: node tests/p-ekranai.js  (paskutinė eilutė „EKRANAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const outDir = path.join(__dirname, '..', 'docs', 'reports', 'ekranai');
fs.mkdirSync(outDir, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };

// naršyklėje: matomų skydelių stačiakampiai ir persidengimai
const LAYOUT = () => {
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* begalinė */ } });
  const vis = (e) => { if (!e || e.hidden) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; const r = e.getBoundingClientRect(); const x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(innerWidth, r.right), y1 = Math.min(innerHeight, r.bottom); return x1 - x0 > 1 && y1 - y0 > 1 ? { x0, y0, x1, y1 } : null; };
  const ov = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const ids = { hdr: '#hdr', floors: '#floors', dock: '#dock', cv: '#cv', panel: '#panel', pstrip: '#pstrip', mbar: '#mbar', mshead: '#mshead' };
  const R = {};
  for (const [k, q] of Object.entries(ids)) { const r = vis(document.querySelector(q)); if (r) R[k] = r; }
  const bar = vis(document.querySelector('#v3 .v3bar')), cam = vis(document.querySelector('#v3cam')), v3 = vis(document.querySelector('#v3'));
  const sheet = document.body.dataset.ms || '';
  const sheetEl = { plan: 'cv', tools: 'dock', floors: 'floors', info: 'panel' }[sheet];
  const bad = [];
  const keys = Object.keys(R);
  for (let i = 0; i < keys.length; i++) {
    for (const [n, b] of [['v3bar', bar], ['v3cam', cam]]) if (b && ov(R[keys[i]], b) > 4) bad.push(keys[i] + '×' + n);
    for (let j = i + 1; j < keys.length; j++) {
      const a = keys[i], b = keys[j];
      if ((a === sheetEl && b === 'mshead') || (b === sheetEl && a === 'mshead')) { if (ov(R[a], R[b]) > 40) bad.push(a + '×' + b); continue; }
      if (ov(R[a], R[b]) > 4) bad.push(a + '×' + b);
    }
  }
  // telefone 3D dalis, kurios neuždengia jokie skydeliai (išskyrus atidarytą lapą)
  let v3a = 0;
  if (v3) { v3a = (v3.x1 - v3.x0) * (v3.y1 - v3.y0); for (const k of keys) if (k !== sheetEl && k !== 'mshead') v3a -= ov(v3, R[k]); }
  return { R, bad, sheet, v3frac: v3a / (innerWidth * innerHeight) };
};
const overflowed = () => [...document.querySelectorAll('#steps li')].filter((l) => l.offsetParent && l.scrollWidth > l.clientWidth + 1).map((l) => l.dataset.step + ' ' + l.scrollWidth + '/' + l.clientWidth);

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[390, 844], [1024, 768], [1280, 800], [1568, 900]]) {
    const tag = W + '×' + H, phone = W <= 700;
    const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(1500);
    // B6: šablonų galerijos skaitiklis
    await pg.evaluate(() => { N.App.tplF = null; N.App.tplTag = 'visi'; return N.App.showStart(true, 'templates'); });
    await pg.waitForTimeout(1200);
    const b6 = await pg.evaluate(() => {
      const n = document.querySelector('#start [data-tpf-n]'); if (!n) return { none: 1 };
      const r = n.getBoundingClientRect(), c = n.closest('.tpf').getBoundingClientRect();
      return { txt: n.textContent, inside: r.left >= c.left - 1 && r.right <= c.right + 1, full: n.scrollWidth <= n.clientWidth + 1 };
    });
    chk(b6.inside && b6.full, `${tag}: šablonų galerijos „${b6.txt}“ neišlenda už rėmelio ir nenukirstas (B6)`, JSON.stringify(b6));
    if (phone) await pg.screenshot({ path: path.join(outDir, `${W}x${H}-sablonai.png`) });
    await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
    await pg.waitForTimeout(2500);
    await pg.evaluate(() => { N.App.setLevel(0); N.App.setTool('select'); const r = N.App.p.rooms.find((q) => /Virtuv/.test(q.name)) || N.App.p.rooms[0]; N.App.select({ kind: 'room', id: r.id }); if (N.Shell) N.Shell.renderWhere(); });
    await pg.waitForTimeout(800);

    const L0 = await pg.evaluate(LAYOUT);
    chk(!L0.bad.length, `${tag}: skydeliai nepersidengia tarpusavyje ir su 3D juosta`, L0.bad.join(', ') + ' ' + JSON.stringify(L0.R));
    const of = await pg.evaluate(overflowed);
    chk(!of.length, `${tag}: skirtukų tekstai neperpildyti (D2)`, of.join(', '));
    if (!phone) {
      const st = await pg.evaluate(() => { const s = document.querySelector('#steps'); return s.scrollWidth + '/' + s.clientWidth; });
      const [sw, cw] = st.split('/').map(Number);
      chk(sw <= cw + 1, `${tag}: visi skirtukai telpa be slinkimo (D2)`, st);
    }
    // U4: „Kur esu“ ir projekto pavadinimas
    const u4 = await pg.evaluate(() => {
      const b = document.querySelector('#whereBtn'), c = document.querySelector('#whereCrumb'), n = document.querySelector('#pname');
      const full = document.querySelector('#whereIO').textContent + (c.textContent ? ' · ' + c.textContent : '');
      const cs = getComputedStyle(c);
      return { title: b.title, full, crumbCut: cs.display !== 'none' && c.scrollWidth > c.clientWidth + 1, crumbShown: cs.display !== 'none', nameCut: n.scrollWidth > n.clientWidth + 1, nameTitle: n.title, name: n.value };
    });
    chk(u4.title.startsWith(u4.full) && /·/.test(u4.full), `${tag}: „Kur esu“ visas tekstas užuominoje (U4)`, JSON.stringify(u4));
    chk(u4.nameTitle === u4.name, `${tag}: projekto pavadinimas užuominoje (U4)`, JSON.stringify(u4));
    if (W >= 1280) chk(u4.crumbShown && !u4.crumbCut && !u4.nameCut, `${tag}: „${u4.full}“ ir „${u4.name}“ nenukirsti (U4)`, JSON.stringify(u4));

    if (phone) {
      chk(L0.v3frac >= 0.6, `${tag}: 3D matomas ${(L0.v3frac * 100).toFixed(0)} % ekrano (≥ 60 %)`);
      chk(await pg.evaluate(() => !!document.querySelector('#mbar') && getComputedStyle(document.querySelector('#mbar')).display !== 'none' && document.querySelectorAll('#mbar button').length === 5), `${tag}: apatinė juosta su 5 mygtukais`);
      await pg.screenshot({ path: path.join(outDir, `${W}x${H}.png`) });
      for (const k of ['plan', 'tools', 'floors', 'info']) {
        await pg.click(`#mbar [data-ms="${k}"]`); await pg.waitForTimeout(400);
        const L = await pg.evaluate(LAYOUT);
        const el = { plan: 'cv', tools: 'dock', floors: 'floors', info: 'panel' }[k];
        const others = ['cv', 'dock', 'floors', 'panel'].filter((x) => x !== el && L.R[x]);
        const r = L.R[el], hh = r ? r.y1 - r.y0 : 0;
        chk(L.sheet === k && r && !others.length && hh <= H * 0.6 && hh > 150 && !L.bad.length && L.R.mshead, `${tag}: lapas „${k}“ atidarytas vienas, ${hh.toFixed(0)} px, nepersidengia`, JSON.stringify({ sheet: L.sheet, others, bad: L.bad, r }));
        if (k === 'plan') chk(await pg.evaluate(() => { const s = document.querySelector('#svg').getBoundingClientRect(); return s.width > 300 && s.height > 200; }), `${tag}: 2D planas lape matomas`);
        if (k === 'floors') chk(await pg.evaluate(() => document.querySelectorAll('#flist .flr, #flist [data-lv], #flist button').length > 0), `${tag}: aukštų sąrašas lape`);
        await pg.screenshot({ path: path.join(outDir, `${W}x${H}-${k}.png`) });
      }
      // dar kartą tas pats mygtukas – uždaro
      await pg.click('#mbar [data-ms="info"]'); await pg.waitForTimeout(250);
      chk(await pg.evaluate(() => !document.body.dataset.ms), `${tag}: tas pats mygtukas dar kartą – lapas uždarytas`);
      await pg.click('#mbar [data-ms="floors"]'); await pg.waitForTimeout(250);
      await pg.click('#msclose'); await pg.waitForTimeout(250);
      chk(await pg.evaluate(() => !document.body.dataset.ms), `${tag}: × uždaro lapą`);
      await pg.click('#mbar [data-ms="tools"]'); await pg.waitForTimeout(250);
      const hb = await pg.evaluate(() => { const r = document.querySelector('#mshead').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await pg.mouse.move(hb.x, hb.y); await pg.mouse.down(); await pg.mouse.move(hb.x, hb.y + 80, { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(250);
      chk(await pg.evaluate(() => !document.body.dataset.ms), `${tag}: braukiant galvutę žemyn – lapas uždarytas`);
      // įrankis → 2D planas
      await pg.click('#mbar [data-ms="tools"]'); await pg.waitForTimeout(250);
      await pg.click('#dock [data-tool="room"]'); await pg.waitForTimeout(400);
      chk(await pg.evaluate(() => document.body.dataset.ms === 'plan'), `${tag}: pasirinkus „Kambarys“ atsidaro 2D planas`);
      await pg.evaluate(() => { N.App.setTool('select'); N.Screens.sheet(null); });
      // „Kaina“
      const pr = await pg.evaluate(() => ({ m: document.querySelector('#mbPrice').textContent, s: document.querySelector('#psum').textContent }));
      chk(pr.m === pr.s && /€/.test(pr.m), `${tag}: „Kaina“ juostoje rodo sumą ${pr.m}`, JSON.stringify(pr));
      await pg.click('#mbCost'); await pg.waitForTimeout(800);
      const cs = await pg.evaluate(() => ({ dr: document.body.dataset.drawer, ms: document.body.dataset.ms, top: document.querySelector('#pb').scrollTop }));
      chk(cs.dr === 'cost' && cs.ms === 'info' && cs.top === 0, `${tag}: „Kaina“ atidaro sąmatą informacijos lape`, JSON.stringify(cs));
      const Lc = await pg.evaluate(LAYOUT);
      chk(!Lc.bad.length, `${tag}: atidarius sąmatą – nepersidengia`, Lc.bad.join(', '));
      await pg.screenshot({ path: path.join(outDir, `${W}x${H}-samata.png`) });
      await pg.click('#msclose'); await pg.waitForTimeout(400);
      chk(await pg.evaluate(() => !document.body.dataset.ms && !document.body.dataset.drawer), `${tag}: uždarius lapą uždaromas ir stalčius`);
    } else {
      await pg.screenshot({ path: path.join(outDir, `${W}x${H}.png`) });
      // U1: kainos juosta su pokyčiu
      await pg.evaluate(() => { const S = N.Shell; S._price.total = (S._price.total || 0) - 123456; S._price.key = 'x'; S.computePrice('x'); });
      await pg.waitForTimeout(300);
      const u1 = await pg.evaluate(() => {
        const st = document.querySelector('#pstrip'), sr = st.getBoundingClientRect();
        const els = [...st.querySelectorAll('.ps-k, b, .pdelta.on, .ps-go')].filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0);
        const rs = els.map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; });
        const bad = [];
        for (let i = 0; i < rs.length; i++) {
          const a = rs[i];
          if (a.x0 < sr.left - 1 || a.x1 > sr.right + 1 || a.y0 < sr.top - 1 || a.y1 > sr.bottom + 1) bad.push('už ribų: ' + a.t);
          for (let j = i + 1; j < rs.length; j++) { const c = rs[j]; if (Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0) > 0.5 && Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0) > 0.5) bad.push(a.t + ' × ' + c.t); }
        }
        const d = st.querySelector('.pdelta.on');
        return { bad, n: rs.length, delta: d ? d.textContent : '', texts: rs.map((r) => r.t) };
      });
      chk(!u1.bad.length && /\+/.test(u1.delta), `${tag}: kainos juostos elementai nepersidengia, pokytis „${u1.delta}“ atskirai (U1)`, JSON.stringify(u1));
      // D7: suskleistas ir išskleistas 2D langelis – juostos tekstas nenukirstas
      for (const off of [false, true]) {
        await pg.evaluate((off) => N.Shell.setInset({ off }), off); await pg.waitForTimeout(300);
        const d7 = await pg.evaluate(() => { const bar = document.querySelector('#inbar'); const cut = [...bar.querySelectorAll('.inb, .inttl, .inb>span')].filter((e) => e.offsetParent && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height > 30)).map((e) => e.textContent.trim()); return { cut, over: bar.scrollWidth > bar.clientWidth + 1 }; });
        chk(!d7.cut.length && !d7.over, `${tag}: ${off ? 'suskleisto' : 'išskleisto'} 2D langelio juosta be nukirpto teksto (D7)`, JSON.stringify(d7));
        const Lx = await pg.evaluate(LAYOUT);
        chk(!Lx.bad.length, `${tag}: 2D langelis ${off ? 'suskleistas' : 'išskleistas'} – nepersidengia`, Lx.bad.join(', '));
      }
      await pg.evaluate(() => N.Shell.setInset({ off: false })); await pg.waitForTimeout(200);
    }

    // D6 / B7: stalčiai atsidaro slinkti į pradžią
    const sc = [];
    for (const [a, z] of [['build', 'docs'], ['docs', 'build'], ['cost', 'docs']]) {
      await pg.evaluate((a) => N.App.setStep(a), a); await pg.waitForTimeout(700);
      await pg.evaluate(() => { const pb = document.querySelector('#pb'); pb.scrollTop = 600; });
      await pg.evaluate((z) => N.App.setStep(z), z); await pg.waitForTimeout(700);
      sc.push(z + ':' + await pg.evaluate(() => document.querySelector('#pb').scrollTop));
    }
    chk(sc.every((s) => s.endsWith(':0')), `${tag}: „Statyba“, „Dokumentai“, „Sąmata“ atsidaro nuo pradžios (D6, B7)`, sc.join(' '));
    // D11: vienas pirkinių sąrašo mygtukas Dokumentuose
    await pg.evaluate(() => N.App.setStep('docs')); await pg.waitForTimeout(700);
    const d11 = await pg.evaluate(() => [...document.querySelectorAll('#pb button')].map((x) => x.textContent.trim()).filter((s) => /pirkinių sąrašas/i.test(s)));
    chk(d11.length === 1, `${tag}: Dokumentuose vienas pirkinių sąrašo mygtukas (D11)`, d11.join(' | '));
    // D9: trūkumų žodis ant tamsaus (atidaryto) skirtuko
    const d9 = await pg.evaluate(() => {
      const li = document.querySelector('#steps li.dr.on'); if (!li) return { none: 1 };
      let z = li.querySelector('.zc'), made = false;
      if (!z) { z = document.createElement('b'); z.className = 'zc zc-p'; z.textContent = '2 klaidos'; li.appendChild(z); made = true; }
      const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const fg = rgb(getComputedStyle(z).color), bg = rgb(getComputedStyle(li).backgroundColor);
      const L1 = lum(fg), L2 = lum(bg), cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      if (made) z.remove();
      return { cr: Math.round(cr * 10) / 10, fg, bg };
    });
    chk(d9.cr >= 4.5, `${tag}: trūkumų žodis ant tamsaus skirtuko – kontrastas ${d9.cr} ≥ 4,5 (D9)`, JSON.stringify(d9));
    if (!phone) await pg.screenshot({ path: path.join(outDir, `${W}x${H}-dokumentai.png`) });
    await pg.evaluate(() => N.Shell.closeDrawer()); await pg.waitForTimeout(300);
    chk(!errs.length, `${tag}: be klaidų konsolėje`, errs.slice(0, 3).join(' | '));
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAI: ${failN ? 'KLAIDOS ' + failN + ', OK ' + okN : 'OK ' + okN + '/' + okN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
