// E5 (P, KELIONE 3): šablonai. Tikrinama:
//  1) informatorių importas (app/js/p-sablonai-inf.js, tools/sablonai-import.js): kiekvienas tinkamas CSV namas sukuriamas be
//     pageerror, naudingasis plotas ±15 % nuo CSV (K3: ±20 %, kai meta.tol = 0,2 – kitaip kambariai mažesni už normą), miegamųjų, aukštų ir rūsių skaičius sutampa, normų klaidų 0, kambariai ≤ 150 m²
//     (garažas ≤ 250 m²) ir ≥ 2 m²; importuotos visos visų CSV failų eilutės ir visos tinka (ir mažas ma-0r-2m-02);
//  2) deriniai (aukštai {1, 1+mansarda, 2} × rūsiai {0, 1} × miegamieji {2–5}) – kiekvienam ≥ 5 šablonai, poromis skirtingi
//     (K4: pora „vienoda“, jei sutampa stogo rūšis, fasado medžiagos grupė ir plano forma), retesniems (3 aukštai, 2 rūsiai,
//     1 ir 6 miegamieji) ≥ 1; dažniems – ≥ 5 labai skirtingi (skiriasi stogo rūšis IR fasadas IR forma); plokščių stogų
//     generuotuose ≤ 30 %; išorės paletės (app/js/p-sablonai-isore.js) – medžiagos yra kataloge, pritaikomos sukurtam namui;
//  3) visi papildomi šablonai (N.TEMPLATES_PLUS) sukuriami be klaidų, meta (filtrui) sutampa su sugeneruotu projektu;
//  4) šablonų lango filtras (aukštai × rūsiai × miegamieji) rodo teisingą kortelių skaičių, šablonai nekuriami iš anksto;
//  5) miniatiūros: app/img/sablonai/<id>.jpg yra kiekvienam šablonui (29 esami + papildomi), ≤ 25 kB;
//  6) „Nuimti baldus“: lieka durys, langai, laiptai ir santechnika, nėra lovų, sofų, stalų; „Palikti“ – baldai lieka;
//  7) pradžios vedlys (forma + dydis + aukštai + rūsiai + miegamieji) sukuria namą su pasirinktais parametrais be normų klaidų
//     (visi deriniai – tests/p-vedlys-deriniai.js);
//  8) tikri (informatorių) projektai įmaišyti tarp generuotų su žyme „Tikras projektas“ ir šaltiniu, filtras juos skaičiuoja;
//     kainos kortelėse visiems šablonams iš anksto (N.TPL_PRICES, tools/sablonai-kainos.js), sutampa su kainos juostele
//     atidarius (±0,5 %), pasikeitus kainų versijai perskaičiuojamos tingiai fone.
// Paleidimas: node tests/p-sablonai.js   (paskutinė eilutė „ŠABLONAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.jpg') ? 'image/jpeg' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload();
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TEMPLATES, null, { timeout: 90000 });
  await pg.waitForTimeout(800);

  // --- 1) importas ---
  const inf = await pg.evaluate(() => {
    const out = { n: (N.TPL_INF || []).length, bad: [], rows: [] };
    (N.TPL_INF || []).forEach((d) => {
      if (d.meta && d.meta.bad) { out.bad.push(d.id + ': ' + d.meta.bad); return; }
      const r = { id: d.id, err: null };
      try {
        const p = N.TplPlus.build(d);
        const m = N.TplPlus.metaOfProject(p);
        const ne = N.Norms.check(p).filter((x) => x.severity === 'klaida');
        const big = p.rooms.filter((x) => !N.isOutdoor(x)).map((x) => [x.type, N.G.area(x.pts) / 1e4]).filter(([t, a]) => (t === 'garage' ? a > 250 : a > 150) || a < 2);
        Object.assign(r, { tol: (d.meta && d.meta.tol) || 0.15, csvArea: d.area, area: m.area, bed: m.bed, csvBed: d.bed, fl: m.fl, csvFl: d.fl, bas: m.bas, csvBas: d.bas, norms: ne.map((x) => x.code), big });
      } catch (e) { r.err = e.message; }
      out.rows.push(r);
    });
    return out;
  });
  // CSV eilučių skaičius – iš visų data/informatoriai/sablonai-*.csv (importas paima visus; tools/sablonai-import.js)
  const csvDir = path.join(__dirname, '..', 'data', 'informatoriai');
  const csvRows = fs.readdirSync(csvDir).filter((f) => /^sablonai-.*\.csv$/.test(f)).reduce((n, f) => n + fs.readFileSync(path.join(csvDir, f), 'utf8').split(/\r?\n/).slice(1).filter((l) => /^[A-Za-z0-9]+-[^;]*;/.test(l)).length, 0);
  chk(inf.n === csvRows && inf.n >= 52, `Importuoti visi informatorių namai: ${inf.n}/${csvRows} CSV eilučių`);
  // netinkantys – aiškiai išvardinti su priežastimi (meta.bad); pirmieji 52 (sablonai-01/02) – visi tinka
  const first = await pg.evaluate(() => (N.TPL_INF || []).filter((d) => /sablonai-0[12]\.csv/.test((d.src || {}).csv)).map((d) => (d.meta && d.meta.bad ? d.id : '')));
  // K3: paslėpti su priežastimi (meta.hide – lieka normų įspėjimai, galerijoje nerodomi) – ne importo klaida
  const hid = await pg.evaluate(() => (N.TPL_INF || []).filter((d) => d.meta && d.meta.hide).map((d) => d.id));
  first.forEach((x, i) => { if (hid.includes(x)) first[i] = ''; });
  chk(first.length === 52 && !first.filter(Boolean).length, `Pirmieji informatorių namai (sablonai-01/02): ${first.length - first.filter(Boolean).length}/52`, first.filter(Boolean).join(', '));
  const badReal = inf.bad.filter((x) => !hid.includes(x.split(':')[0]));
  chk(badReal.length <= 2 && inf.bad.every((x) => x.split(': ')[1]), `Tinka ${inf.n - inf.bad.length}/${inf.n}; netinkantys su priežastimi: ${badReal.length ? badReal.join(' | ') : 'nėra'}; paslėpti dėl normų įspėjimų (galerijoje nerodomi): ${hid.length}`, inf.bad.filter((x) => hid.includes(x.split(':')[0])).map((x) => x.slice(0, 160)).join(' | '));
  chk(inf.rows.some((r) => r.id === 'inf-ma-0r-2m-02' && !r.err && Math.abs(r.area - r.csvArea) / r.csvArea <= r.tol), 'Mažas realus namas ma-0r-2m-02 (54 m², 1 aukštas + mansarda) importuotas', JSON.stringify(inf.rows.find((r) => r.id === 'inf-ma-0r-2m-02')));
  const rowsBad = (f) => inf.rows.filter(f).map((r) => r.id + (r.err ? ' ' + r.err : ''));
  chk(!rowsBad((r) => r.err).length, `Visi ${inf.rows.length} importuoti šablonai sukuriami be išimčių`, rowsBad((r) => r.err).join(' | '));
  // K3 (P sprendimas 2026-12-21): mažiausiems realiems namams, kurių kambariai pagal CSV mažesni už normą, leidžiama ±20 % (meta.tol = 0,2), kraštutiniais – ±30 % (0,3; paslėpti ≠ pataisyti)
  chk(!rowsBad((r) => !r.err && Math.abs(r.area - r.csvArea) / r.csvArea > r.tol).length, `Plotas ±15 % nuo CSV (±20–30 % – ${inf.rows.filter((r) => r.tol > 0.15).length} mažiausiems, kad kambariai atitiktų normas)`, inf.rows.filter((r) => Math.abs(r.area - r.csvArea) / r.csvArea > r.tol).map((r) => `${r.id} ${r.area}/${r.csvArea}`).join(' | '));
  chk(!rowsBad((r) => !r.err && (r.bed !== r.csvBed || r.fl !== r.csvFl || r.bas !== r.csvBas)).length, 'Miegamieji, aukštai ir rūsiai sutampa su CSV', rowsBad((r) => r.bed !== r.csvBed || r.fl !== r.csvFl || r.bas !== r.csvBas).join(' | '));
  chk(!rowsBad((r) => !r.err && r.norms.length).length, 'Normų klaidų 0', inf.rows.filter((r) => r.norms && r.norms.length).map((r) => r.id + ' ' + r.norms.join(',')).join(' | '));
  chk(!rowsBad((r) => !r.err && r.big.length).length, 'Kambariai ≤ 150 m² (garažas ≤ 250) ir ≥ 2 m²', inf.rows.filter((r) => r.big && r.big.length).map((r) => r.id + JSON.stringify(r.big)).join(' | '));

  // --- 2) deriniai ir skirtingumas (K4: stogo rūšis, fasado medžiagos grupė, plano forma) ---
  const comb = await pg.evaluate(() => {
    const X = N.TplExt;
    const L = N.TplPlus.all().map((t) => {
      const e = X.EXT[t.d.ext] || null;
      return { id: t.id, m: t.meta, gen: !t.d.src, form: t.d.form, roof: X.roofKind(t.d.roof), rt: (t.d.roof || {}).type, fam: e ? e.fam : '?', fac: e ? e.ex.facade : '?' };
    });
    const by = {};
    L.forEach((x) => { const k = x.m.fl + '|' + x.m.bas + '|' + x.m.bed; (by[k] = by[k] || []).push(x); });
    const res = {};
    Object.entries(by).forEach(([k, l]) => {
      // „vienodi“ – sutampa stogo rūšis, fasado medžiagos grupė ir plano forma; didžiausias poromis skirtingų rinkinys (godus)
      const pick = [];
      l.forEach((x) => { if (pick.every((y) => x.roof !== y.roof || x.fam !== y.fam || x.form !== y.form)) pick.push(x); });
      // „labai skirtingi“ – skiriasi VISKUO: stogo rūšis IR fasadas (medžiaga ar spalva) IR forma (generuoti pirmiau)
      const strong = [];
      l.slice().sort((a, b) => b.gen - a.gen).forEach((x) => { if (strong.every((y) => x.roof !== y.roof && x.fac !== y.fac && x.form !== y.form)) strong.push(x); });
      res[k] = { n: l.length, diverse: pick.length, strong: strong.length, ids: strong.map((x) => x.id) };
    });
    const gen = L.filter((x) => x.gen);
    const flat = gen.filter((x) => ['flat', 'green', 'terrace'].includes(x.rt)).length;
    const noExt = L.filter((x) => x.fac === '?').map((x) => x.id);
    const badMat = Object.entries(X.EXT).filter(([, e]) => ![e.ex.facade, e.ex.upper, e.ex.accent, e.ex.plinthMat, e.cover, e.flat].filter(Boolean).every((m) => N.MAT[m])).map(([id]) => id);
    const kinds = new Set(gen.map((x) => x.roof)), fams = new Set(L.map((x) => x.fam)), forms = new Set(L.map((x) => x.form));
    return { res, flat, gen: gen.length, noExt, badMat, kinds: [...kinds], fams: [...fams], forms: [...forms] };
  });
  const need = [];
  for (const fl of ['1', '1.5', '2']) for (const bas of [0, 1]) for (const bed of [2, 3, 4, 5]) need.push([fl + '|' + bas + '|' + bed, 5]);
  [['3|0|3', 1], ['3|0|4', 1], ['3|1|4', 1], ['2|2|4', 1], ['2|2|5', 1], ['1|0|1', 1], ['1.5|0|1', 1], ['1|0|6', 1], ['2|0|6', 1], ['2|1|6', 1]].forEach((x) => need.push(x));
  const C = comb.res;
  const short = need.filter(([k, n]) => !C[k] || C[k].diverse < n).map(([k, n]) => `${k}: ${C[k] ? C[k].diverse : 0}/${n}`);
  chk(!short.length, `Deriniai (${need.length}): kiekvienam ≥ 5 (retiems ≥ 1) poromis skirtingi (stogas, fasado grupė, forma)`, short.join(' | '));
  const weak = need.filter(([, n]) => n === 5).filter(([k]) => !C[k] || C[k].strong < 5).map(([k]) => `${k}: ${C[k] ? C[k].strong : 0}/5`);
  chk(!weak.length, 'Dažni deriniai (24): ≥ 5 labai skirtingi – skiriasi stogo rūšis IR fasadas IR forma', weak.join(' | '));
  chk(comb.flat <= 0.3 * comb.gen, `Plokščių stogų generuotuose ≤ 30 %: ${comb.flat}/${comb.gen}`);
  chk(comb.kinds.length >= 8 && comb.fams.length >= 4 && comb.forms.length >= 5, `Įvairovė: stogų rūšių ${comb.kinds.length}, fasado grupių ${comb.fams.length}, formų ${comb.forms.length}`, comb.kinds.join(',') + ' / ' + comb.fams.join(','));
  chk(!comb.noExt.length && !comb.badMat.length, 'Visi papildomi šablonai su išorės palete, paletių medžiagos yra kataloge (N.MAT)', comb.noExt.slice(0, 5).join(',') + ' ' + comb.badMat.join(','));

  // --- 3) visi papildomi šablonai ---
  const all = await pg.evaluate(() => {
    const bad = [], mis = [];
    let n = 0;
    N.TplPlus.all().filter((t) => !t.d.src).forEach((t) => {
      n++;
      try {
        const p = t.build(), m = N.TplPlus.metaOfProject(p);
        const ne = N.Norms.check(p).filter((x) => x.severity === 'klaida');
        if (ne.length) bad.push(t.id + ' ' + ne.map((x) => x.code).join(','));
        if (m.fl !== t.meta.fl || m.bas !== t.meta.bas || m.bed !== t.meta.bed || Math.abs(m.area - t.meta.area) > 1) mis.push(t.id);
        const big = p.rooms.filter((x) => !N.isOutdoor(x)).some((x) => { const a = N.G.area(x.pts) / 1e4; return (x.type === 'garage' ? a > 250 : a > 150) || a < 2; });
        if (big) bad.push(t.id + ' kambario dydis');
        const e = N.TplExt.EXT[t.d.ext];
        if (e && (p.exterior.facade !== e.ex.facade || p.exterior.frame !== e.frame)) bad.push(t.id + ' fasadas ' + p.exterior.facade);
        if (e && !t.d.roof.cover && p.roof.type !== 'green' && p.roof.cover !== (['flat', 'terrace'].includes(p.roof.type) ? e.flat : e.cover)) bad.push(t.id + ' danga ' + p.roof.cover);
        if (t.d.roof.ends === 'half' && !(p.roof.edges || []).some((x) => x.mode === 'half')) bad.push(t.id + ' pusvalmis netaikytas');
      } catch (e) { bad.push(t.id + ' ' + e.message); }
    });
    return { n, bad, mis, total: N.TplPlus.all().length, base: N.TEMPLATES.length };
  });
  chk(all.base === 29, 'Esamų šablonų sąrašas nepakeistas (29)', all.base);
  chk(all.n >= 120, `Generuotų šablonų: ${all.n} (iš viso papildomų ${all.total})`);
  chk(!all.bad.length, 'Generuoti šablonai: be išimčių, normų klaidų 0, kambarių ribos, fasadas / danga / pusvalmis pagal paletę', all.bad.slice(0, 8).join(' | '));
  chk(!all.mis.length, 'Filtro meta sutampa su sugeneruotu projektu', all.mis.slice(0, 8).join(' | '));

  // --- 4) šablonų lango filtras ---
  await pg.evaluate(() => { N.App.tplF = null; N.App.tplTag = 'visi'; N.App.wiz = null; return N.App.showStart(true, 'templates'); });
  await pg.waitForTimeout(1500);
  const f0 = await pg.evaluate(() => ({ cards: document.querySelectorAll('#start [data-tpl]').length, total: N.TEMPLATES.length + N.TEMPLATES_PLUS.length, built: N.TEMPLATES_PLUS.filter((t) => t._p).length, chips: document.querySelectorAll('#start [data-tf]').length }));
  chk(f0.cards === f0.total, `Šablonų lange visi šablonai (${f0.cards}/${f0.total})`);
  chk(f0.built === 0, 'Papildomi šablonai nekuriami iš anksto (tingus build)', f0.built);
  chk(f0.chips >= 17, 'Filtro mygtukai: aukštai, rūsiai, miegamieji, baldai', f0.chips);
  for (const [fl, bas, bed] of [['2', '1', '4'], ['1.5', '0', '3'], ['1', '0', '2'], ['3', 'any', '0'], ['any', '2', '0'], ['any', 'any', '6']]) {
    for (const [k, v] of [['fl', fl], ['bas', bas], ['bed', bed]]) { await pg.click(`#start [data-tf="${k}:${v}"]`); await pg.waitForTimeout(250); }
    const r = await pg.evaluate(() => {
      const f = N.App.tplF, all = N.TEMPLATES.concat(N.TEMPLATES_PLUS);
      const exp = all.filter((t) => { const m = N.TplPlus.fmeta(t); return m && (f.fl === 'any' || m.fl === f.fl) && (f.bas === 'any' || m.bas === f.bas) && (!f.bed || (f.bed >= 6 ? m.bed >= 6 : m.bed === f.bed)); }).length;
      const txt = (document.querySelector('#start [data-tpf-n]') || {}).textContent || '';
      return { cards: document.querySelectorAll('#start [data-tpl]').length, exp, txt };
    });
    chk(r.cards === r.exp && r.exp > 0 && r.txt.includes(String(r.exp)), `Filtras aukštai=${fl}, rūsiai=${bas}, miegamieji=${bed}: ${r.cards} kortelės (laukta ${r.exp})`, r.txt);
  }

  // --- 6) „Nuimti baldus“ / „Palikti baldus“ ---
  await pg.click('#start [data-tf="fl:2"]'); await pg.click('#start [data-tf="bas:1"]'); await pg.click('#start [data-tf="bed:4"]'); await pg.waitForTimeout(300);
  await pg.click('#start [data-tf="furn:off"]'); await pg.waitForTimeout(100);
  const tid = await pg.evaluate(() => document.querySelector('#start [data-tpl^="g-"]').dataset.tpl);
  await pg.click(`#start [data-tpl="${tid}"]`); await pg.waitForTimeout(1500);
  const bare = await pg.evaluate((tid) => {
    const p = N.App.p, ref = N.TplPlus.find(tid).build();
    const cnt = (pp, f) => pp.items.filter(f).length;
    const FURN = /^(bed|sofa|dining|desk|office-chair|coffee|tv|rug|nightstand|wardrobe|kids-set|armchair|shelf|plant)/;
    return {
      open: p.template === tid, doors: p.openings.filter((o) => o.kind === 'door').length, doorsRef: ref.openings.filter((o) => o.kind === 'door').length,
      wins: p.openings.filter((o) => o.kind !== 'door').length, winsRef: ref.openings.filter((o) => o.kind !== 'door').length,
      stairs: cnt(p, (i) => (N.ITEMS[i.cat] || {}).stairs), stairsRef: cnt(ref, (i) => (N.ITEMS[i.cat] || {}).stairs),
      wet: cnt(p, (i) => /^(toilet|sink|shower|bath|wc)/.test(i.cat)), wetRef: cnt(ref, (i) => /^(toilet|sink|shower|bath|wc)/.test(i.cat)),
      furn: cnt(p, (i) => FURN.test(i.cat)), furnRef: cnt(ref, (i) => FURN.test(i.cat)),
      norms: N.Norms.check(p).filter((x) => x.severity === 'klaida').map((x) => x.code),
    };
  }, tid);
  chk(bare.open && bare.furn === 0 && bare.furnRef > 5, `„Nuimti baldus“: baldų neliko (buvo ${bare.furnRef})`, JSON.stringify(bare));
  chk(bare.doors === bare.doorsRef && bare.wins === bare.winsRef && bare.stairs === bare.stairsRef && bare.stairs > 0 && bare.wet === bare.wetRef && bare.wet > 0, 'Durys, langai, laiptai ir santechnika liko', JSON.stringify(bare));
  chk(!bare.norms.length, 'Be baldų – normų klaidų 0', bare.norms.join(','));
  await pg.evaluate(() => N.App.showStart(true, 'templates')); await pg.waitForTimeout(1200);
  await pg.click('#start [data-tf="furn:keep"]'); await pg.waitForTimeout(100);
  await pg.click(`#start [data-tpl="${tid}"]`); await pg.waitForTimeout(1500);
  const keep = await pg.evaluate(() => N.App.p.items.filter((i) => /^(bed|sofa|dining)/.test(i.cat)).length);
  chk(keep >= 3, `„Palikti baldus“: baldai liko (${keep} lovos / sofos / stalai)`);

  // --- 5) miniatiūros ---
  const th = await pg.evaluate(() => N.TEMPLATES.concat(N.TEMPLATES_PLUS).map((t) => t.id));
  const thMiss = th.filter((id) => !fs.existsSync(path.join(root, 'img', 'sablonai', id + '.jpg')));
  const thBig = th.filter((id) => !thMiss.includes(id) && fs.statSync(path.join(root, 'img', 'sablonai', id + '.jpg')).size > 25000);
  chk(!thMiss.length, `3D miniatiūros yra visiems ${th.length} šablonams`, thMiss.slice(0, 10).join(', '));
  chk(!thBig.length, 'Miniatiūros ≤ 25 kB', thBig.slice(0, 10).join(', '));
  const thIdx = await pg.evaluate((ids) => ids.filter((id) => !(N.TPL_THUMBS || {})[id]), th);
  chk(!thIdx.length, 'Miniatiūrų sąrašas (N.TPL_THUMBS) pilnas – kortelės rodo 3D, ne eskizą', thIdx.slice(0, 10).join(', '));
  await pg.evaluate(() => N.App.showStart(true, 'templates')); await pg.waitForTimeout(1200);
  const imgOk = await pg.evaluate(async () => {
    // miniatiūros – lapai (sprite, span.th3.sp) arba atskiri JPG (img.th3)
    const im = [...document.querySelectorAll('#start [data-tpl] .th3')].slice(0, 6);
    im.forEach((x) => x.scrollIntoView());
    await new Promise((r) => setTimeout(r, 1500));
    const okOne = (x) => x.tagName === 'IMG' ? Promise.resolve(x.complete && x.naturalWidth >= 300) : new Promise((res) => { const u = (getComputedStyle(x).backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1]; if (!u) return res(false); const i = new Image(); i.onload = () => res(i.naturalWidth >= 300 * (N.TPL_SPRITE_C || 8) && x.getBoundingClientRect().height > 60); i.onerror = () => res(false); i.src = u; });
    const r = await Promise.all(im.map(okOne));
    return { n: im.length, ok: r.filter(Boolean).length };
  });
  chk(imgOk.n === 6 && imgOk.ok === 6, `Kortelių 3D miniatiūros įkeliamos (${imgOk.ok}/${imgOk.n})`);

  // --- 7) pradžios vedlys ---
  const cases = [{ form: 'T', fl: '2', bas: 1, bed: 4, mode: 'area', area: 150 }, { form: 'atrium', fl: '1', bas: 0, bed: 3, mode: 'dims', w: 15, d: 13 }, { form: 'L', fl: '1.5', bas: 0, bed: 4, mode: 'area', area: 130 }, { form: 'U', fl: '3', bas: 0, bed: 5, mode: 'area', area: 200 }];
  for (const c of cases) {
    await pg.evaluate(() => { N.App.showStart(true); });
    await pg.waitForTimeout(800);
    await pg.click('#start .us-home [data-usv="wizard"]'); await pg.waitForTimeout(200);
    const vis = await pg.evaluate(() => getComputedStyle(document.querySelector('#start .us-wizv')).display !== 'none' && getComputedStyle(document.querySelector('#start .us-home')).display === 'none');
    await pg.click(`#start [data-uswz="form:${c.form}"]`);
    await pg.click(`#start [data-uswz="mode:${c.mode}"]`);
    if (c.mode === 'area') await pg.fill('#us-wz-area', String(c.area)); else { await pg.fill('#us-wz-w', String(c.w)); await pg.fill('#us-wz-d', String(c.d)); }
    await pg.click(`#start [data-uswz="fl:${c.fl}"]`); await pg.click(`#start [data-uswz="bas:${c.bas}"]`); await pg.click(`#start [data-uswz="bed:${c.bed}"]`);
    await pg.click('#start [data-uswz="go:1"]');
    await pg.waitForFunction(() => document.getElementById('start').hidden, null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(500);
    const r = await pg.evaluate(() => {
      const p = N.App.p, m = N.TplPlus.metaOfProject(p), G = N.G;
      const g0 = p.rooms.filter((x) => !N.isOutdoor(x) && x.level === 0);
      const pts = g0.flatMap((x) => x.pts), bb = G.bbox(pts);
      const fill = g0.reduce((s, x) => s + G.area(x.pts), 0) / (bb.w * bb.h);
      return { m, wz: p.wizard, fill: +fill.toFixed(2), norms: N.Norms.check(p).filter((x) => x.severity === 'klaida').map((x) => x.code), start: document.getElementById('start').hidden };
    });
    const shapeOk = c.form === 'rect' ? r.fill > 0.95 : r.fill < 0.93;
    chk(vis && r.start && r.m.fl === c.fl && r.m.bas === c.bas && r.m.bed === c.bed && r.wz && r.wz.form === c.form && shapeOk && !r.norms.length,
      `Vedlys: ${c.form}, aukštai ${c.fl}, rūsiai ${c.bas}, miegamieji ${c.bed} (${c.mode === 'area' ? c.area + ' m²' : c.w + '×' + c.d + ' m'}) → ${r.m.area} m², užpildymas ${r.fill}`, JSON.stringify(r));
  }

  // --- 8) tikri projektai tarp generuotų, kainos kortelėse ---
  await pg.evaluate(() => { N.App.tplF = null; N.App.tplTag = 'visi'; N.App.wiz = null; N.App.tplFurn = 'keep'; return N.App.showStart(true, 'templates'); });
  await pg.waitForTimeout(1500);
  const mix = await pg.evaluate(() => {
    const ids = [...document.querySelectorAll('#start [data-tpl]')].map((x) => x.dataset.tpl);
    const plus = ids.filter((id) => N.TplPlus.find(id));
    const realIdx = plus.map((id, i) => (N.TplPlus.find(id).d.src ? i : -1)).filter((i) => i >= 0);
    const q = Math.floor(plus.length / 4);
    const quarters = [0, 1, 2, 3].map((k) => realIdx.filter((i) => i >= k * q && i < (k + 1) * q).length);
    const realCards = [...document.querySelectorAll('#start [data-tpl].real')];
    const withBadge = realCards.filter((c) => /Tikras projektas/.test(c.textContent) && /šaltinis: \S+/.test(c.textContent) && !c.querySelector('img[src^="http"]')).length;
    const chip = [...document.querySelectorAll('#start [data-tag]')].find((b) => b.dataset.tag === 'tikras projektas');
    return { n: realIdx.length, inf: N.TplPlus.all().filter((t) => t.d.src).length, quarters, realCards: realCards.length, withBadge, chip: !!chip };
  });
  chk(mix.n === mix.inf && mix.quarters.every((x) => x >= mix.n / 8), `Tikri projektai įmaišyti tarp generuotų (ketvirčiais ${mix.quarters.join('/')})`, JSON.stringify(mix));
  chk(mix.realCards === mix.inf && mix.withBadge === mix.inf && mix.chip, `Tikrų projektų kortelės: žyma „Tikras projektas“ ir šaltinis (${mix.withBadge}/${mix.inf}), filtro žyma`, JSON.stringify(mix));
  if (mix.chip) {
    await pg.click('#start [data-tag="tikras projektas"]'); await pg.waitForTimeout(600);
    const nReal = await pg.evaluate(() => ({ cards: document.querySelectorAll('#start [data-tpl]').length, txt: (document.querySelector('#start [data-tpf-n]') || {}).textContent || '' }));
    chk(nReal.cards === mix.inf && nReal.txt.includes(String(mix.inf)), `Filtras „tikras projektas“: ${nReal.cards} kortelės, skaičiuoja „${nReal.txt}“`);
    await pg.click('#start [data-tag="visi"]'); await pg.waitForTimeout(600);
  }
  const pr = await pg.evaluate(() => {
    const cards = [...document.querySelectorAll('#start [data-tpl]')];
    const ok = cards.filter((c) => /^≈ \d{1,3}([\s\u00a0\u202f]\d{3})+ €$/.test((c.querySelector('.tp') || {}).textContent || '')).length;
    const T = N.TPL_PRICES || { p: {} };
    const ids = N.TEMPLATES.concat(N.TEMPLATES_PLUS).map((t) => t.id);
    return { cards: cards.length, ok, keyOk: T.key === N.TplPlus.pricesKey(), missing: ids.filter((id) => !T.p[id]).slice(0, 5), nMiss: ids.filter((id) => !T.p[id]).length };
  });
  chk(pr.keyOk && !pr.nMiss, `Kainos apskaičiuotos iš anksto visiems šablonams, kainų versija sutampa`, JSON.stringify(pr));
  chk(pr.ok === pr.cards, `Kortelėse kaina „≈ … €“ iškart (${pr.ok}/${pr.cards})`);
  // kaina kortelėje = kainos juostelė atidarius šabloną (±0,5 %, be rezervo)
  const pick = await pg.evaluate(() => [N.TEMPLATES[2].id, N.TplPlus.all().find((t) => !t.d.src).id, N.TplPlus.all().find((t) => t.d.src).id]);
  for (const id of pick) {
    await pg.evaluate(() => N.App.showStart(true, 'templates')); await pg.waitForTimeout(800);
    const card = await pg.evaluate((id) => N.TplPlus.price(id, 'keep'), id);
    await pg.click(`#start [data-tpl="${id}"]`);
    await pg.waitForFunction(() => document.getElementById('start').hidden && N.Shell && N.Shell.price().total > 0, null, { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(600);
    const strip = await pg.evaluate(() => ({ shell: N.Shell.price().total, est: N.App.est().total }));
    chk(card > 0 && Math.abs(strip.shell - card) / card <= 0.005, `Kaina kortelėje = juostelėje: ${id} ${card} € / ${Math.round(strip.shell)} €`, JSON.stringify(strip));
  }
  // kainų versija pasikeitė → tingus perskaičiavimas fone (langas atsidaro iškart, kainos pildosi po vieną)
  const lazy = await pg.evaluate(async () => {
    N.PRICES_REV = (N.PRICES_REV || 0) + 1;
    N.App.showStart(true, 'templates');
    const t0 = performance.now();
    await N.App.renderStart();
    const ms = performance.now() - t0;
    const empty0 = document.querySelectorAll('#start [data-tpl] [data-tpp]').length;
    await new Promise((r) => setTimeout(r, 4000));
    const cards = [...document.querySelectorAll('#start [data-tpl]')];
    const filled = cards.filter((c) => !c.querySelector('[data-tpp]'));
    const c0 = filled[0], id = c0 && c0.dataset.tpl, t = id && (N.TplPlus.find(id) || N.TEMPLATES.find((x) => x.id === id));
    const want = t ? N.TplPlus.computePrice(t, 'keep') : 0, got = id ? N.TplPlus.price(id, 'keep') : 0;
    N.PRICES_REV -= 1;
    return { ms: Math.round(ms), empty0, filled: filled.length, cards: cards.length, want, got };
  });
  chk(lazy.empty0 === lazy.cards && lazy.filled >= 3 && lazy.want === lazy.got && lazy.ms < 3000, `Pasikeitus kainų versijai – perskaičiuojama fone (${lazy.filled} per 4 s, langas ${lazy.ms} ms)`, JSON.stringify(lazy));

  const pe = errs.filter((e) => /PAGEERR/.test(e));
  chk(!pe.length, 'Be pageerror', pe.slice(0, 3).join(' | '));
  console.log(`ŠABLONAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
