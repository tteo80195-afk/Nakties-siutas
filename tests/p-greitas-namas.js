// Kritikas P1 (P): „Greitas namas“ tyliai nekeičia užsakymo. Anksčiau 40 m² + 6 miegamieji → be pranešimo sukurtas 72 m² namas,
// miegamieji 5–6 m², dauguma kambarių su įspėjimais. Dabar prieš kuriant (N.TplPlus.wizardPlan) – jei toks namas netelpa be pastabų,
// pasakoma „6 miegamiesiems … reikia bent X m²“ ir pasiūloma mygtukais: kitas miegamųjų skaičius (kiek telpa), mažiausias tinkamas
// didesnis plotas (X m²), o per dideliam namui (kambarys > 150 m², per tamsu) – didžiausias tinkamas mažesnis plotas.
// Tikrinama:
//  1) kombinacijų tinklelis: forma {stačiakampis, L, T, U, atriumas} × aukštai {1, 1 + mansarda, 2, 3} × miegamieji {1, 3, 6} ×
//     plotas {40, 90, 160, 300} m² (ir keli su rūsiu): kiekvienas derinys arba kuriamas be kambarių įspėjimų (plotas, plotis, šviesa,
//     evakuacija, laiptai, aukštis; normų klaidų 0) ir be apsaugų pranešimų, arba grąžina bent vieną pasiūlymą, o kiekvienas pasiūlymas
//     pats kuriamas be įspėjimų (patikrinama iš naujo po N.normalize). Konstrukciniai (str-*) ir energinės klasės įspėjimai – ne šio testo dalykas;
//  2) per sąsają: 40 m² + 6 miegam. + 1 aukštas → „Sukurti namą“ – namas NEsukuriamas, rodoma „reikia bent … m²“ su mygtuku;
//     paspaudus pasiūlymą – namas sukuriamas be kambarių įspėjimų; 0 klaidų konsolėje.
// Paleidimas: node tests/p-greitas-namas.js   (paskutinė eilutė „GREITAS-NAMAS: OK n/n“; trukmė ~3–8 min)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 600) : '')); };
(async () => {
  const t0 = Date.now();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => {
    const RC = ['area', 'width', 'light', 'escape', 'stairspiral', 'height', 'attic', 'doorw', 'vent'];
    // nepriklausoma patikra: projektas po N.normalize – normų klaidos ir kambarių įspėjimai, apsaugos
    window.__bad = (p) => {
      const q = N.normalize(N.clone(p));
      const w = N.Norms.check(q).filter((x) => x.severity === 'klaida' || (x.severity === 'įspėjimas' && RC.includes(x.code))).map((x) => x.code + ' ' + x.title);
      return w.concat(N.Apsaugos.check(q).map((i) => 'apsauga ' + i.msg));
    };
  });

  // 1. tinklelis
  const combos = [];
  for (const form of ['rect', 'L', 'T', 'U', 'atrium']) for (const fl of ['1', '1.5', '2', '3']) for (const bed of [1, 3, 6]) for (const area of [40, 90, 160, 300]) combos.push({ form, fl, bed, area, bas: 0 });
  [['rect', '1', 3, 120, 1], ['L', '2', 4, 180, 1], ['U', '1.5', 2, 140, 2]].forEach(([form, fl, bed, area, bas]) => combos.push({ form, fl, bed, area, bas }));
  const bad = [], none = [], stat = { ok: 0, offer: 0, beds: 0, bigger: 0, smaller: 0 };
  for (let i = 0; i < combos.length; i += 20) {
    const part = await pg.evaluate((list) => list.map((o) => {
      try {
        const pl = N.TplPlus.wizardPlan(o);
        if (pl.ok) return { o, ok: true, bad: __bad(pl.r.p), area: pl.r.area };
        const props = [pl.beds, pl.bigger, pl.smaller].filter(Boolean).map((q) => Object.assign({}, o, { bed: q.bed, area: q.area }));
        const pr = props.map((q) => { const p2 = N.TplPlus.wizardPlan(q); return { q, ok: p2.ok, bad: p2.ok ? __bad(p2.r.p) : ['pasiūlymas netinka'], bed: p2.r.meta.bed }; });
        return { o, ok: false, beds: pl.beds, bigger: pl.bigger, smaller: pl.smaller, pr };
      } catch (e) { return { o, err: e.message }; }
    }), combos.slice(i, i + 20));
    part.forEach((x) => {
      const k = JSON.stringify(x.o);
      if (x.err) return bad.push(k + ' KLAIDA ' + x.err);
      if (x.ok) { stat.ok++; if (x.bad.length) bad.push(k + ' sukurtas su: ' + x.bad.slice(0, 3).join('; ')); return; }
      stat.offer++; if (x.beds) stat.beds++; if (x.bigger) stat.bigger++; if (x.smaller) stat.smaller++;
      if (!x.pr.length) none.push(k);
      x.pr.forEach((p) => { if (!p.ok || p.bad.length || p.bed !== p.q.bed) bad.push(k + ' → pasiūlymas ' + JSON.stringify(p.q) + ': ' + p.bad.slice(0, 3).join('; ')); });
    });
    console.log(`  … ${Math.min(i + 20, combos.length)}/${combos.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  console.log(`  be pastabų iškart: ${stat.ok}, su pasiūlymu: ${stat.offer} (kitas miegamųjų sk. ${stat.beds}, didesnis plotas ${stat.bigger}, mažesnis ${stat.smaller})`);
  chk(!bad.length, `Tinklelis ${combos.length} derinių: joks sukurtas namas (ir joks pasiūlymas) neturi kambarių įspėjimų ar apsaugų pranešimų`, bad.length + ': ' + bad.slice(0, 6).join(' | '));
  chk(!none.length, 'Kiekvienas netinkamas derinys turi bent vieną pasiūlymą', none.slice(0, 6).join(' | '));
  chk(stat.offer > 0 && stat.ok > 0, 'Tinklelyje yra ir iškart kuriamų, ir su pasiūlymu', JSON.stringify(stat));

  // 1b. BAIGTA „Greitas namas be įspėjimų“ (kokybe-ribos C): vartotojo namas (N.TplPlus.wizard – prašytas arba pirmas tinkamas
  // pasiūlymas su paaiškinimu) įprastiems deriniams – be JOKIŲ normų klaidų ir įspėjimų (ir konstrukcijų, energinės klasės, užstatymo)
  const std = [];
  for (const form of ['rect', 'L', 'T', 'U']) for (const [fl, bed, area] of [['1', 3, 110], ['1.5', 3, 140], ['2', 4, 180], ['1', 2, 40]]) std.push({ form, fl, bed, area, bas: 0 });
  std.push({ form: 'rect', fl: '2', bed: 4, area: 160, bas: 1 }, { form: 'row', fl: '3', bed: 3, area: 180, bas: 0 }, { form: 'atrium', fl: '1.5', bed: 6, area: 180, bas: 2 });
  const sw = await pg.evaluate((list) => list.map((o) => {
    const r = N.TplPlus.wizard(o), p = N.normalize(N.clone(r.p));
    const w = N.Norms.check(p).filter((x) => x.severity === 'klaida' || x.severity === 'įspėjimas').map((x) => x.code);
    const dA = Math.abs(r.area - o.area) / o.area;
    return { k: `${o.form}/${o.fl}/${o.bas}r/${o.bed}m/${o.area}`, w, area: r.area, noteOk: dA <= 0.15 || !!r.note };
  }), std);
  const swBad = sw.filter((x) => x.w.length || !x.noteOk);
  chk(!swBad.length, `Vartotojo namas (${std.length} įprastų derinių): 0 normų klaidų ir įspėjimų, plotas ±15 % arba paaiškinimas`, swBad.map((x) => x.k + ' → ' + x.area + ' m² ' + x.w.join(',') + (x.noteOk ? '' : ' be paaiškinimo')).join(' | '));

  // 2. sąsaja: kritiko scenarijus
  await pg.evaluate(() => {
    N.App.showStart(true); N.UIStart.view('wizard');
    Object.assign(N.UIStart.wz, { form: 'rect', mode: 'area', area: 40, fl: '1', bas: 0, bed: 6 });
    const sec = document.querySelector('#start .us-wizv'), nx = document.createElement('div'); nx.innerHTML = N.UIStart.wizardHTML(); sec.replaceWith(nx.firstElementChild);
  });
  const pid0 = await pg.evaluate(() => N.App.p && N.App.p.id);
  await pg.click('#start [data-uswz="go:1"]');
  await pg.waitForFunction(() => document.querySelector('[data-uswz-offer]') || document.getElementById('start').hidden, null, { timeout: 60000 });
  const o1 = await pg.evaluate(() => ({ txt: (document.querySelector('[data-uswz-offer]') || {}).textContent || '', btns: [...document.querySelectorAll('[data-uswz^="pick:"]')].map((b) => b.dataset.uswz + ' ' + b.textContent), start: !document.getElementById('start').hidden, pid: N.App.p && N.App.p.id }));
  chk(o1.start && o1.pid === pid0 && /6 miegamiesiems.*reikia bent \d+ m²/.test(o1.txt) && o1.btns.some((x) => /^pick:\d+_6 /.test(x)), '40 m² + 6 miegam. – namas nesukurtas, pasakyta „reikia bent X m²“ ir pasiūlymas mygtuku', JSON.stringify(o1));
  await pg.click('#start [data-uswz^="pick:"][data-uswz$="_6"]');
  await pg.waitForFunction(() => document.getElementById('start').hidden, null, { timeout: 60000 });
  await pg.waitForTimeout(500);
  const o2 = await pg.evaluate(() => ({ bed: N.TplPlus.metaOfProject(N.App.p).bed, bad: __bad(N.App.p), area: N.App.p.wizard && N.App.p.wizard.area, mins: N.App.p.rooms.filter((r) => r.type === 'bedroom' || r.type === 'kids').map((r) => N.G.absArea(r.pts) / 1e4) }));
  chk(o2.bed === 6 && !o2.bad.length && o2.mins.every((a) => a >= 9), 'Paspaudus „X m² – 6 miegam.“ – namas su 6 miegamaisiais ≥ 9 m², be kambarių įspėjimų', JSON.stringify(o2));

  chk(!errs.length, '0 klaidų konsolėje', errs.slice(0, 5).join(' | '));
  console.log(`GREITAS-NAMAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN} (${Math.round((Date.now() - t0) / 1000)} s)`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
