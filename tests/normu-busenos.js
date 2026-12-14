// N1: normų taisyklių trys būsenos – atitinka / neatitinka / nepatikrinta (+ netaikoma, kai taisyklė šiam namui negalioja).
// Tikrinama:
//  – tuščias projektas: visos taisyklės „nepatikrinta“ su priežastimi „trūksta duomenų: …“, nė viena „atitinka“;
//  – minimalūs projektai: kiekviena taisyklė be įrodymo – „nepatikrinta“ arba „neatitinka“; „atitinka“ – tik su įrodymu (kiek patikrinta);
//  – 2 aukšto miegamasis be langų → evakuacinio lango taisyklė „neatitinka“ (klaida), taip pat visuose šablonuose pašalinus langus;
//  – tuščios aibės: šviesa be langų, vėdinimas be drėgnų patalpų, apšvieta be inžinerinių planų, sklypas be duomenų, šiaurė, nežinoma medžiaga;
//  – 29 šablonai: būsenų sąrašas (spausdinamas), suvestinė = rodomos eilutės (skydelis, ataskaita HTML/CSV, PDF normų lapas, PP, leidimo ZIP).
// Paleidimas: node tests/normu-busenos.js  (išvestis – paskutinė eilutė „NORMŲ BŪSENOS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' | ')));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);

  // ---------- 1. Tuščias projektas ----------
  const e0 = await pg.evaluate(() => {
    const p = N.normalize(N.newProject('tuščias')); p._rev = 1;
    const cl = N.Norms.checklist(p);
    return { n: cl.length, states: [...new Set(cl.map((c) => c.state))], bad: cl.filter((c) => c.state !== 'nepatikrinta' || !/^trūksta duomenų: /.test(c.reason)).map((c) => c.codes[0] + ':' + c.state), k: N.Norms.stateCounts(cl) };
  });
  chk(e0.n >= 39 && !e0.bad.length && e0.k.atitinka === 0 && e0.k.nepatikrinta === e0.n, `tuščias projektas: ${e0.n} taisyklių – visos „nepatikrinta“ su priežastimi, 0 „atitinka“`, JSON.stringify(e0.bad.length ? e0.bad : e0.k));

  // ---------- 2. Minimalūs projektai ----------
  const MIN = await pg.evaluate(() => {
    const room = (id, type, level, x0, y0, w, d) => ({ id, type, level, name: (N.ROOM_TYPES[type] || {}).name, pts: [[x0, y0], [x0 + w, y0], [x0 + w, y0 + d], [x0, y0 + d]] });
    const S = (p) => { p._rev = (p._rev || 0) + 1; const cl = N.Norms.checklist(p); const by = {}; cl.forEach((c) => { by[c.codes[0]] = { s: c.state, r: c.reason, b: c.basis }; }); return { by, cl: cl.map((c) => ({ code: c.codes[0], state: c.state, reason: c.reason, basis: c.basis })), f: N.Norms.check(p).map((f) => f.code + '/' + f.severity + '/' + (f.roomId || '')) }; };
    const out = {};
    // a) vienas kambarys be angų
    const a = N.normalize(N.newProject('min-a'));
    a.rooms.push(room('r1', 'living', 0, 0, 0, 500, 400));
    out.a = S(a);
    // b) du aukštai: apačioje svetainė, viršuje miegamasis be langų
    const bp = N.normalize(N.newProject('min-b'));
    bp.levels.push({ idx: 1, height: 270, slab: 30 });
    bp.rooms.push(room('r1', 'living', 0, 0, 0, 500, 400), room('r2', 'bedroom', 1, 0, 0, 500, 400));
    out.b = S(bp);
    return out;
  });
  const prop = (res) => res.cl.filter((c) => c.state === 'atitinka' && !/: [1-9]\d*$/.test(c.basis)).map((c) => c.code);
  const a = MIN.a.by;
  chk(!prop(MIN.a).length && !prop(MIN.b).length, 'minimalūs projektai: kiekviena „atitinka“ turi įrodymą (kiek elementų patikrinta)', prop(MIN.a).concat(prop(MIN.b)).join(','));
  chk(['light', 'entrance', 'kitchen', 'bath'].every((k) => a[k].s === 'neatitinka'), 'vienas kambarys be angų: šviesa, įėjimas, virtuvė, vonia – „neatitinka“', JSON.stringify(['light', 'entrance', 'kitchen', 'bath'].map((k) => k + ':' + a[k].s)));
  const needU = ['doorh', 'doorw', 'access', 'door', 'vent', 'lux', 'str-mep', 'site', 'boundary', 'cover', 'reg-intens', 'fire'];
  chk(needU.every((k) => a[k].s === 'nepatikrinta' && /^trūksta duomenų: /.test(a[k].r)), 'be durų, drėgnų patalpų, inžinerijos ir sklypo duomenų – „nepatikrinta“ su priežastimi (' + needU.join(', ') + ')', JSON.stringify(needU.filter((k) => a[k].s !== 'nepatikrinta').map((k) => k + ':' + a[k].s)));
  chk(a.vent.r.includes('nėra drėgnų patalpų') && a.lux.r.includes('inžineriniai planai') && a.site.r.includes('30 × 24'), 'priežastys aiškios: vėdinimas be patalpų, apšvieta be planų, numatytasis sklypas', [a.vent.r, a.lux.r, a.site.r].join(' | '));
  chk(Object.values(a).every((c) => c.s !== 'atitinka' || c.b), 'vienas kambarys: nė vienos „atitinka“ be įrodymo');
  const bb = MIN.b.by;
  chk(bb.escape.s === 'neatitinka' && MIN.b.f.includes('escape/klaida/r2'), '2 aukšto miegamasis be langų (minimalus) → evakuacinis langas „neatitinka“ (klaida)', bb.escape.s + ' ' + MIN.b.f.join(','));

  // ---------- 3. 2 aukšto miegamasis be langų šablonuose ----------
  const esc = await pg.evaluate(() => {
    const G = N.G, near = (r, o) => r.pts.some((q, i) => G.proj(q, r.pts[(i + 1) % r.pts.length], [o.x, o.y]).d < 2);
    const res = [];
    N.TEMPLATES.forEach((t) => {
      const p = N.normalize(t.build()); p._rev = 1;
      const beds = p.rooms.filter((r) => ['bedroom', 'kids'].includes(r.type) && r.level >= 1 && !N.isOutdoor(r));
      if (!beds.length) return;
      const before = N.Norms.checklist(p).find((c) => c.codes.includes('escape')).state;
      const bed = beds[0];
      p.openings = p.openings.filter((o) => !(o.kind === 'window' && o.level === bed.level && near(bed, o)));
      if (N.roofWindows && p.roof) { const rw = N.roofWindows(p); if (rw.some((w) => G.inPoly([w.x, w.y], bed.pts))) { /* stoglangiai – kaip langai */ (p.roof.windows || []).splice(0); } }
      p._rev++;
      const f = N.Norms.check(p).filter((x) => x.code === 'escape' && x.roomId === bed.id);
      const live = N.Norms.roomChecks(p, bed.level).some((x) => x.code === 'escape' && x.roomId === bed.id);
      const st = N.Norms.checklist(p).find((c) => c.codes.includes('escape')).state;
      res.push({ id: t.id, before, after: st, sev: f.map((x) => x.severity).join(','), live, noWin: f.some((x) => /langų nėra/.test(x.val || '')) });
    });
    return res;
  });
  const escBad = esc.filter((r) => r.after !== 'neatitinka' || !r.sev || !r.live);
  chk(esc.length >= 5 && !escBad.length, `šablonai su 2 aukšto miegamaisiais (${esc.length}): pašalinus langus – „neatitinka“, radinys rodomas ir plane gyvai`, JSON.stringify(escBad.slice(0, 3)));
  chk(esc.filter((r) => r.noWin).every((r) => r.sev.includes('klaida')), 'be langų – klaida (ne įspėjimas): ' + esc.filter((r) => r.noWin).length + ' šablonai');
  console.log('     evakuacinis langas prieš → po: ' + esc.map((r) => `${r.id} ${r.before}→${r.after}`).join('; '));

  // ---------- 4. Kitos tuščios aibės ir trūkstami duomenys ----------
  const T = await pg.evaluate(() => {
    const st = (p, code) => { p._rev = (p._rev || 0) + 1; return N.Norms.checklist(p).find((c) => c.codes.includes(code)); };
    const tp = (id) => { const p = N.normalize(N.TEMPLATES.find((t) => t.id === id).build()); p._rev = 1; return p; };
    const o = {};
    // šviesa su 0 langų: visi langai pašalinti
    let p = tp('seimos-100'); p.openings = p.openings.filter((x) => x.kind !== 'window');
    o.light0 = st(p, 'light').state; o.sun0 = st(p, 'sun').state;
    // šiaurė: nenurodyta → nepatikrinta; nurodyta → patikrinta
    p = tp('seimos-100'); o.sunNo = st(p, 'sun'); p.site.north = 0; o.sunYes = st(p, 'sun').state;
    // apšvieta: be planų – nepatikrinta; sugeneravus – atitinka arba neatitinka
    p = tp('seimos-100'); o.luxNo = st(p, 'lux').state; p.eng = N.Eng.generate(p); o.luxYes = st(p, 'lux'); o.mepYes = st(p, 'str-mep').state;
    // apšvietos skaičiavimas krenta → nepatikrinta (ne atitinka)
    const L0 = N.Eng.lux; N.Eng.lux = () => { throw new Error('bandymas'); }; o.luxErr = st(p, 'lux'); N.Eng.lux = L0;
    // konstrukcijų patikra krenta → nepatikrinta
    const S0 = N.Struct.check; N.Struct.check = () => { throw new Error('bandymas'); }; p = tp('cabin-40'); o.strErr = st(p, 'str-lintel'); N.Struct.check = S0;
    // nežinoma medžiaga → energija ne „atitinka“
    p = tp('cabin-40'); o.enOk = st(p, 'energy').state; p.exterior.structure = 'SIE-99'; o.enBad = st(p, 'energy');
    // sklypas: numatytasis → nepatikrinta; įvestas → patikrinta
    p = N.normalize(N.TEMPLATES.find((t) => t.id === 'cabin-40').build()); p.site = Object.assign(p.site, { w: 3000, d: 2400, poly: null, reg: {} }); delete p.site.points;
    o.siteDef = ['site', 'boundary', 'cover', 'reg-intens'].map((k) => st(p, k).state);
    p.site.w = 3200; o.siteSet = ['site', 'boundary', 'cover', 'reg-intens'].map((k) => st(p, k).state);
    // dūmtraukis: modelyje nebraižomas – visada nepatikrinta (dujų katilas)
    p = tp('cabin-40'); p.utilities = Object.assign({}, p.utilities, { heat: 'INZ-22' }); o.chim = st(p, 'chimney');
    // laiptai: 2 aukštai be laiptų → laiptai neatitinka, jų geometrija nepatikrinta
    p = tp('dviaukstis-180'); p.items = p.items.filter((it) => !(N.ITEMS[it.cat] || {}).stairs); o.stairs = st(p, 'stairs').state; o.stairw = st(p, 'stairw');
    // garažo durys be EI 30 (patarimas) – neatitinka: durys tarp garažo ir namo pakeičiamos paprastomis vidaus durimis
    p = tp('su-garazu-180');
    const plain = Object.keys(N.DOOR_TYPES).find((k) => { const d = N.DOOR_TYPES[k]; return !d.fire && !/^ext|garage/.test(k) && !['garage', 'opening'].includes(d.style); });
    const gar = p.rooms.find((r) => r.type === 'garage');
    N.levelGeom(p, gar.level).openings.forEach((x) => { if (x.o.kind === 'door' && x.wall && !x.wall.ext && (x.wall.rooms || []).includes(gar.id)) x.o.type = plain; });
    o.gar = st(p, 'garage'); o.plain = plain;
    // sklypo reglamentas įvestas: reglamento taisyklės taikomos, „atitinka“ – su įrodymu
    p = tp('cabin-40'); p.site.reg = { hRidge: 12, hEave: 9, floors: 3, dist: 1, line: 0.5, pitchMin: 0, pitchMax: 60, green: 1 };
    p._rev++; o.reg = N.Norms.checklist(p).filter((c) => c.codes.some((k) => /^reg-/.test(k))).map((c) => c.codes[0] + ':' + c.state + ':' + c.basis);
    return o;
  });
  chk(T.reg.length === 7 && T.reg.every((x) => /:(neatitinka:|atitinka:.+: [1-9])/.test(x)), 'įvedus sklypo reglamentą – 7 reglamento taisyklės patikrintos (atitinka su įrodymu arba neatitinka)', T.reg.join(' | '));
  chk(T.light0 === 'neatitinka', 'šviesa su 0 langų – „neatitinka“', T.light0);
  chk(T.sunNo.state === 'nepatikrinta' && /šiaurės/.test(T.sunNo.reason) && T.sunYes !== 'nepatikrinta', 'insoliacija: nenurodyta šiaurė – „nepatikrinta“, nurodžius – patikrinta (' + T.sunYes + ')', T.sunNo.reason);
  chk(T.luxNo === 'nepatikrinta' && ['atitinka', 'neatitinka'].includes(T.luxYes.state) && (T.luxYes.state !== 'atitinka' || /: [1-9]/.test(T.luxYes.basis)) && T.mepYes !== 'nepatikrinta', `apšvieta: be inžinerinių planų – „nepatikrinta“, sugeneravus – „${T.luxYes.state}“ (${T.luxYes.basis}); kolizijos – ${T.mepYes}`);
  chk(T.luxErr.state === 'nepatikrinta' && /nepavyko/.test(T.luxErr.reason), 'apšvietos skaičiavimo klaida – „nepatikrinta“, ne „atitinka“', T.luxErr.reason);
  chk(T.strErr.state === 'nepatikrinta' && /nepavyko/.test(T.strErr.reason), 'konstrukcijų patikros klaida – „nepatikrinta“', T.strErr.reason);
  chk(T.enBad.state !== 'atitinka' && (T.enBad.state === 'neatitinka' || /SIE-99/.test(T.enBad.reason)), `nežinoma sienų konstrukcija – energija „${T.enBad.state}“ (buvo „${T.enOk}“)`, T.enBad.reason);
  chk(T.siteDef.every((s) => s === 'nepatikrinta') && T.siteSet.every((s) => s !== 'nepatikrinta'), 'sklypas: numatytasis 30 × 24 m – „nepatikrinta“; įvedus dydį – patikrinta (' + T.siteSet.join(',') + ')', T.siteDef.join(','));
  chk(T.chim.state === 'nepatikrinta', 'dūmtraukis (modelyje nebraižomas) – „nepatikrinta“', T.chim.state + ' ' + T.chim.reason);
  chk(T.stairs === 'neatitinka' && T.stairw.state === 'nepatikrinta', '2 aukštai be laiptų: laiptai „neatitinka“, jų geometrija „nepatikrinta“', T.stairs + ' / ' + T.stairw.state);
  chk(T.gar.items.length >= 1 && T.gar.state === 'neatitinka', 'garažo durys be EI 30 (patarimas) – „neatitinka“, ne „atitinka“ (' + T.gar.items.length + ' radiniai, durys ' + T.plain + ')', T.gar.state);

  // ---------- 5. 29 šablonai: būsenų sąrašas ir invariantai ----------
  const TP = await pg.evaluate(() => N.TEMPLATES.map((t) => {
    const p = N.normalize(t.build()); p._rev = 1;
    const cl = N.Norms.checklist(p), k = N.Norms.stateCounts(cl);
    const inv = cl.filter((c) => !['atitinka', 'neatitinka', 'nepatikrinta', 'netaikoma'].includes(c.state) || (c.state === 'nepatikrinta' && !/^trūksta duomenų: ./.test(c.reason)) || (c.state === 'atitinka' && !/: [1-9]\d*$/.test(c.basis)) || (c.state === 'neatitinka' && !c.items.length) || !c.label).map((c) => c.codes[0] + ':' + c.state);
    const sum = k.atitinka + k.neatitinka + k.nepatikrinta + k.netaikoma === cl.length && k.taikoma === cl.length - k.netaikoma;
    return { id: t.id, k, inv, sum, U: cl.filter((c) => c.state === 'nepatikrinta').map((c) => c.codes[0]), X: cl.filter((c) => c.state === 'neatitinka').map((c) => c.codes[0]) };
  }));
  console.log('     šablonas: atitinka / neatitinka / nepatikrinta / netaikoma; nepatikrinta [kodai]; neatitinka [kodai]');
  TP.forEach((r) => console.log(`     ${r.id.padEnd(20)} ${r.k.atitinka} / ${r.k.neatitinka} / ${r.k.nepatikrinta} / ${r.k.netaikoma}; U [${r.U.join(', ')}]; X [${r.X.join(', ')}]`));
  chk(TP.length === 29 && TP.every((r) => !r.inv.length && r.sum), `29 šablonai: kiekviena taisyklė – viena iš būsenų, nepatikrinta su priežastimi, atitinka su įrodymu, suvestinė = taisyklių skaičius`, JSON.stringify(TP.filter((r) => r.inv.length || !r.sum).slice(0, 2)));
  chk(TP.every((r) => r.U.includes('lux') && r.U.includes('str-mep')), 'šablonai be sugeneruotų inžinerinių planų: apšvieta ir kolizijos – „nepatikrinta“ (ne „atitinka“)');

  // ---------- 6. Suvestinė = rodomos eilutės: skydelis, ataskaita HTML ir CSV, PDF normų lapas, ZIP prielaidos ----------
  await pg.addScriptTag({ url: '/vendor/jspdf.umd.min.js' }).catch(() => {});
  const UI = [];
  for (const id of ['seimos-100', 'dviaukstis-180', 'su-garazu-180', 'miesto-3', 'klasika-mansarda']) {
    UI.push(await pg.evaluate(async (id) => {
      const A = N.App;
      A.newFromTemplate(id); A.commit(); A.setStep('cost'); A.normsOpen = false; A.renderPanel();
      await new Promise((r) => setTimeout(r, 60));
      const blockTxt = (document.querySelector('#pb [data-act="norms"]') || {}).textContent || '';
      A.normsOpen = true; A.renderPanel();
      await new Promise((r) => setTimeout(r, 60));
      const pb = document.getElementById('pb'), p = A.p;
      const cl = N.Norms.checklist(p), k = N.Norms.stateCounts(cl), sc = N.Norms.summaryCounts(p);
      const sum = pb.querySelector('[data-nsum]'), stEl = pb.querySelector('[data-nstate]');
      const html = N.Norms.reportHTML(p), dv = new DOMParser().parseFromString(html, 'text/html');
      const hs = {}; dv.querySelectorAll('[data-state]').forEach((e) => { hs[e.dataset.state] = (hs[e.dataset.state] || 0) + 1; });
      const csv = N.Norms.reportCSV(p), csvRows = csv.split('\r\n').filter((l) => /^\d+;/.test(l));
      const csvU = csvRows.filter((l) => l.split(';').some((c) => c === 'Nepatikrinta')).length;
      // PDF normų lapas: surenkami doc.text tekstai
      let pdf = null;
      if (window.jspdf) {
        const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' }), texts = [];
        const t0 = doc.text.bind(doc); doc.text = (t, ...r) => { texts.push(Array.isArray(t) ? t.join(' ') : String(t)); return t0(t, ...r); };
        N.Norms.pdfPage(doc, p, (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, ''));
        const all = texts.join('\n');
        pdf = { u: texts.filter((s) => s === 'Nepatikrinta').length, sum: /Taikoma \d+ taisykl\S*: atitinka \d+, neatitinka \d+, nepatikrinta (\d+)/.exec(all), head: /nepatikrinta taisykliu: (\d+)/.exec(all) };
      }
      const zipA = N.PermitZip ? N.PermitZip.assumptions(p, null) : '';
      const zm = /## Nepatikrintos normų taisyklės \((\d+)\)/.exec(zipA), zl = zm ? zipA.split(zm[0])[1].split('\n## ')[0].split('\n').filter((l) => /^- /.test(l)).length : 0;
      A.normsOpen = false;
      return { id, k, sc, nsum: sum ? +sum.dataset.nsum : -1, rows: pb.querySelectorAll('.nf').length, unc: pb.querySelectorAll('.nf.nk-u').length, nstate: stEl ? +stEl.dataset.nstate : -1, stTxt: stEl ? stEl.textContent : '', hs, csvN: csvRows.length, csvU, n: cl.length, pdf: pdf && { u: pdf.u, sum: pdf.sum && +pdf.sum[1], head: pdf.head && +pdf.head[1] }, zip: zm ? +zm[1] : 0, zl, blockTxt };
    }, id));
  }
  const uiBad = UI.filter((r) => r.nsum !== r.rows || r.unc !== r.k.nepatikrinta || r.sc.nepatikrinta !== r.k.nepatikrinta || r.nstate !== r.k.taikoma);
  chk(!uiBad.length, 'skydelis: suvestinės skaičius = rodomos eilutės, „Nepatikrinta“ eilučių = nepatikrintų taisyklių (' + UI.map((r) => r.id + ' ' + r.unc).join(', ') + ')', JSON.stringify(uiBad.slice(0, 2)));
  chk(UI.every((r) => r.k.nepatikrinta === 0 || /nepatikrint/.test(r.blockTxt)), 'sąmatos bloke rodoma, kiek taisyklių nepatikrinta: „' + (UI[0] || {}).blockTxt + '“');
  chk(UI.every((r) => new RegExp('atitinka ' + r.k.atitinka + ', neatitinka ' + r.k.neatitinka + ', nepatikrinta ' + r.k.nepatikrinta).test(r.stTxt)), 'skydelio ataskaitoje – trys būsenos: „' + (UI[0] || {}).stTxt + '“');
  const hBad = UI.filter((r) => (r.hs.atitinka || 0) !== r.k.atitinka || (r.hs.neatitinka || 0) !== r.k.neatitinka || (r.hs.nepatikrinta || 0) !== r.k.nepatikrinta || (r.hs.netaikoma || 0) !== r.k.netaikoma);
  chk(!hBad.length, 'ataskaita HTML: kiekvienos būsenos eilučių = suvestinė', JSON.stringify(hBad.slice(0, 2).map((r) => [r.id, r.hs, r.k])));
  chk(UI.every((r) => r.csvN === r.n && r.csvU === r.k.nepatikrinta), 'ataskaita CSV (leidimo ZIP „07 Normų patikra.csv“): visos taisyklės, „Nepatikrinta“ eilučių = suvestinė', JSON.stringify(UI.map((r) => [r.csvN, r.csvU, r.k.nepatikrinta])));
  chk(UI.every((r) => r.pdf && r.pdf.u === r.k.nepatikrinta && r.pdf.sum === r.k.nepatikrinta && r.pdf.head === r.k.nepatikrinta), 'PDF normų lapas: „Nepatikrinta“ būsenų = suvestinė (antraštėje ir sąraše)', JSON.stringify(UI.map((r) => r.pdf)));
  chk(UI.every((r) => r.zip === r.k.nepatikrinta && r.zl === r.k.nepatikrinta), 'leidimo ZIP prielaidų sąraše – nepatikrintos taisyklės su priežastimis', JSON.stringify(UI.map((r) => [r.zip, r.zl])));

  // ---------- 7. PP paketas: 3 būsenos kontroliniame sąraše ----------
  const pp = await pg.evaluate(async () => {
    const A = N.App;
    A.newFromTemplate('seimos-100'); A.commit();
    const texts = [];
    let J = null;
    try {
      if (!window.jspdf) return { skip: 'nėra jsPDF' };
      J = window.jspdf.jsPDF;
      const Wrap = function (...a) { const d = new J(...a); const t0 = d.text.bind(d); d.text = (t, ...r) => { texts.push(Array.isArray(t) ? t.join(' ') : String(t)); return t0(t, ...r); }; return d; };
      Object.assign(Wrap, J); Wrap.API = J.API;
      window.jspdf.jsPDF = Wrap;
      await N.exportPDF(A.p, A.v3, { kind: 'pp', frames: 1, renderW: 500 });
    } catch (e) { return { err: e.message, n: texts.length }; } finally { if (J) window.jspdf.jsPDF = J; }
    const all = texts.join(' ').replace(/\s+/g, ' ');
    const k = N.Norms.stateCounts(N.Norms.checklist(A.p));
    const m = /taikoma (\d+), atitinka (\d+), neatitinka (\d+), nepatikrinta \(tr.ksta duomen.\) (\d+)/.exec(all);
    return { n: texts.length, m: m && m.slice(1).map(Number), k, nep: (all.match(/[–-] ?Nepatikrinta/g) || []).length, any: (all.match(/Nepatikrinta/g) || []).length, ctx: (/.{60}Nepatikrinta.{60}/.exec(all) || [''])[0] };
  });
  if (pp.skip) console.log('     PP praleista: ' + pp.skip);
  else chk(pp.m && pp.m[3] === pp.k.nepatikrinta && pp.m[1] === pp.k.atitinka && pp.m[2] === pp.k.neatitinka && pp.nep === pp.k.nepatikrinta, `PP paketas: suvestinė „taikoma ${pp.m && pp.m[0]}, atitinka ${pp.m && pp.m[1]}, neatitinka ${pp.m && pp.m[2]}, nepatikrinta ${pp.m && pp.m[3]}“ = N.Norms; „– Nepatikrinta“ eilučių ${pp.nep}`, JSON.stringify(pp));

  const real = errs.filter((e) => !/favicon|404/.test(e));
  chk(!real.length, 'be konsolės klaidų', real.slice(0, 3).join(' | '));
  console.log(failN ? `NORMŲ BŪSENOS: KLAIDA ${failN} iš ${okN + failN}` : `NORMŲ BŪSENOS: OK ${okN}/${okN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('NORMŲ BŪSENOS: KRITO ' + e.message); process.exit(2); });
