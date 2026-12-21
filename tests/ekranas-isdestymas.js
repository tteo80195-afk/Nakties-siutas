// EKRANAS: išdėstymas 1280×800, 1440×900, 1920×1080 (ir 390×844 pradžia).
//  – pradžia: vienas pagrindinis pasirinkimas (.ek-pri), kiti – nuorodos (ne kortelės), fone – namo vaizdas;
//  – 3D mygtukai vienoje eilutėje (Planas, Išorė, Statyba, Dokumentai), juosta neužlenda už stalčiaus, „Daugiau“ meniu veikia;
//  – 2D langelis ≤ ¼ 3D ploto (net tempiant didesnį), Planas / Dokumentai – atviras, Išorė / Statyba – suskleistas;
//  – kamera kadruoja laisvoje dalyje: atidarius stalčių kadras visas kairiau stalčiaus;
//  – Dokumentai: santrauka (vaizdas, plotas, kaina, trukmė, pasirinkimai), failai – po „Atsisiųsti“ (suskleista);
//  – kainos juostos elementai nepersidengia, antraštės „Kur esu“ ir pavadinimas nenukirpti.
// Paleidimas: node tests/ekranas-isdestymas.js  (paskutinė eilutė „EKRANAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 400) : '')); };

const BAR = () => {
  const bar = document.querySelector('#v3 .v3bar');
  const els = [...bar.children].filter((e) => e.offsetParent && getComputedStyle(e).display !== 'none');
  const R = els.map((e) => e.getBoundingClientRect());
  const tops = R.map((r) => Math.round(r.top));
  const right = Math.max(...R.map((r) => r.right));
  const pan = document.body.dataset.drawer ? document.querySelector('#panel').getBoundingClientRect() : null;
  const v3 = document.querySelector('#v3').getBoundingClientRect(), cv = document.querySelector('#cv').getBoundingClientRect();
  const fs = N.App.v3._fs, cx = fs ? v3.width / 2 + fs.dx : null;
  return { cx, panRel: pan ? pan.left - v3.left : null, n: els.length, ids: els.map((e) => e.id), oneRow: Math.max(...tops) - Math.min(...tops) <= 2, right, panLeft: pan ? pan.left : null, frac: (cv.width * cv.height) / (v3.width * v3.height), off: N.Shell.ins.off, fs: N.App.v3._fs };
};

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[1280, 800], [1440, 900], [1920, 1080], [390, 844]]) {
    const tag = W + '×' + H, phone = W <= 700;
    const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(2000);
    // pradžia
    const st = await pg.evaluate(() => {
      const s = document.querySelector('#start'), h = s.querySelector('.us-home');
      const pri = [...s.querySelectorAll('.ek-pri')].filter((e) => e.offsetParent);
      const others = [...s.querySelectorAll('.us-choices>button:not(.ek-pri)')].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().height));
      const bg = h ? getComputedStyle(h).backgroundImage : '';
      const r = pri[0] ? pri[0].getBoundingClientRect() : null;
      return { pri: pri.length, txt: pri[0] ? pri[0].querySelector('b').textContent : '', others, bg: /ekranas-pradzia/.test(bg), inView: r ? r.bottom <= innerHeight && r.top >= 0 : false };
    });
    chk(st.pri === 1 && /šablon/i.test(st.txt), `${tag}: pradžioje vienas pagrindinis pasirinkimas „${st.txt}“`, JSON.stringify(st));
    chk(st.others.length >= 2 && st.others.every((h) => h < 40), `${tag}: kiti keliai – nuorodos, ne kortelių siena`, JSON.stringify(st));
    chk(st.bg, `${tag}: pradžios fone – namo vaizdas`, JSON.stringify(st));
    chk(st.inView, `${tag}: pagrindinis mygtukas matomas be slinkimo`, JSON.stringify(st));
    if (phone) { chk(!errs.length, `${tag}: be klaidų`, errs.join(' | ')); await pg.close(); continue; }

    await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
    await pg.waitForTimeout(3000);
    for (const z of ['plan', 'out', 'build', 'docs']) {
      await pg.evaluate((z) => N.App.setStep(z), z); await pg.waitForTimeout(900);
      const r = await pg.evaluate(BAR);
      chk(r.oneRow, `${tag} ${z}: 3D mygtukai vienoje eilutėje (${r.n})`, JSON.stringify(r));
      if (r.panLeft != null) chk(r.right <= r.panLeft - 4, `${tag} ${z}: 3D juosta neužlenda už stalčiaus`, JSON.stringify(r));
      chk(r.frac <= 0.2501, `${tag} ${z}: 2D langelis ${(r.frac * 100).toFixed(0)} % 3D ploto (≤ 25 %)`, JSON.stringify(r));
      const fold = z === 'out' || z === 'build';
      chk(fold ? r.off : !r.off, `${tag} ${z}: 2D langelis ${fold ? 'suskleistas' : 'atviras'}`, JSON.stringify(r));
      if (z === 'build' || z === 'docs') chk(r.fs && r.cx != null && r.panRel != null && r.cx + r.fs.w / 2 <= r.panRel + 2, `${tag} ${z}: namas kadruojamas laisvoje dalyje kairiau stalčiaus`, JSON.stringify({ fs: r.fs, cx: r.cx, panRel: r.panRel }));
    }
    // ≤ ¼ net tempiant didesnį
    await pg.evaluate(() => N.App.setStep('plan')); await pg.waitForTimeout(500);
    const big = await pg.evaluate(() => { N.Shell.setInset({ w: 4000, h: 4000, off: false }, false); const v3 = document.querySelector('#v3').getBoundingClientRect(), cv = document.querySelector('#cv').getBoundingClientRect(); return (cv.width * cv.height) / (v3.width * v3.height); });
    chk(big <= 0.2501, `${tag}: išplėstas 2D langelis – ${(big * 100).toFixed(0)} % (≤ 25 %)`);
    // vartotojas išskleidė Išorėje – paliekama
    await pg.evaluate(() => N.App.setStep('out')); await pg.waitForTimeout(400);
    await pg.click('#inFold'); await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => !N.Shell.ins.off), `${tag}: Išorėje vartotojo išskleistas 2D langelis lieka atviras`);
    await pg.click('#inFold'); await pg.waitForTimeout(200);
    // „Daugiau“
    const mm = await pg.evaluate(() => {
      let hit = 0; const sun = document.querySelector('#v3sun'); if (sun) sun.addEventListener('click', () => hit++, { once: true });
      window.__hit = () => hit;
      document.querySelector('#ekMore').click();
      const pop = document.querySelector('#ekMorePop'); const items = [...pop.querySelectorAll('.ek-mi')];
      const r = pop.getBoundingClientRect();
      return { open: !pop.hidden, n: items.length, labels: items.map((i) => i.textContent.trim()), inView: r.right <= innerWidth && r.bottom <= innerHeight };
    });
    chk(mm.open && mm.n >= 5 && mm.inView, `${tag}: „Daugiau“ – ${mm.n} įrankiai (${mm.labels.join(', ').slice(0, 120)})`, JSON.stringify(mm));
    const sunI = mm.labels.findIndex((l) => /Paros|saul/i.test(l));
    if (sunI >= 0) {
      await pg.click(`#ekMorePop [data-ekm="${sunI}"]`); await pg.waitForTimeout(300);
      chk(await pg.evaluate(() => window.__hit() === 1 && document.querySelector('#ekMorePop').hidden), `${tag}: meniu punktas paspaudžia originalų mygtuką ir meniu užsidaro`);
      await pg.keyboard.press('Escape');
    }
    // Dokumentai – santrauka
    await pg.evaluate(() => { document.body.click(); N.App.setStep('docs'); }); await pg.waitForTimeout(1200);
    const ds = await pg.evaluate(() => {
      const s = document.querySelector('#pb .ek-sum'), d = document.querySelector('#pb details.ek-dl');
      const img = s && s.querySelector('.ek-img');
      return { sum: !!s, txt: s ? s.innerText : '', img: img ? getComputedStyle(img).backgroundImage.length > 40 : false, dl: !!d, open: d ? d.open : null, pdf: d ? !!d.querySelector('[data-docm="pdf"]') : false, picks: s ? s.querySelectorAll('.ek-picks>div').length : 0 };
    });
    chk(ds.sum && /m²/.test(ds.txt) && /€/.test(ds.txt) && /mėn/.test(ds.txt) && ds.picks >= 3, `${tag}: Dokumentai – santrauka (plotas, kaina, trukmė, ${ds.picks} pasirinkimai)`, JSON.stringify(ds));
    chk(ds.img, `${tag}: santraukoje – namo vaizdas`, JSON.stringify(ds));
    chk(ds.dl && ds.open === false && ds.pdf, `${tag}: failai – po „Atsisiųsti“ (suskleista)`, JSON.stringify(ds));
    // kainos juosta ir antraštė
    const ps = await pg.evaluate(() => {
      const it = [...document.querySelectorAll('#pstrip .ps-i, #pstrip .ps-go')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
      let ov = 0; for (let i = 0; i < it.length; i++) for (let j = i + 1; j < it.length; j++) ov += Math.max(0, Math.min(it[i].right, it[j].right) - Math.max(it[i].left, it[j].left) + 6) > 0 && Math.min(it[i].bottom, it[j].bottom) > Math.max(it[i].top, it[j].top) ? 1 : 0;
      const cut = [...document.querySelectorAll('#pstrip b, #pname, #whereIO, #steps li em')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.id || e.textContent);
      return { ov, cut };
    });
    chk(ps.ov === 0, `${tag}: kainos juostos elementai nesulimpa (tarpas ≥ 6 px)`, JSON.stringify(ps));
    chk(!ps.cut.length, `${tag}: antraštė ir kainos juosta nenukirptos`, JSON.stringify(ps));
    // grįžus: vienas pagrindinis mygtukas – „Tęsti projektą“, šablonas – antrinis
    await pg.reload(); await pg.waitForTimeout(2500);
    const rt = await pg.evaluate(() => {
      const c = document.querySelector('#start .us-contb'), p = document.querySelector('#start .ek-pri');
      const bg = (e) => (e ? getComputedStyle(e).backgroundColor : '');
      return { cont: !!(c && c.offsetParent), contBg: bg(c), priBg: bg(p), cls: document.querySelector('#start').classList.contains('ek-cont') };
    });
    chk(rt.cont && rt.cls && rt.contBg !== rt.priBg, `${tag}: grįžus vienas pagrindinis – „Tęsti projektą“, šablonas – antrinis`, JSON.stringify(rt));
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
