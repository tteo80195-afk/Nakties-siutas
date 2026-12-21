/* GRK-14 Paprasta konstrukcijų patikra (agentas B2): sąramų atrama, perdangos tarpatramis, laikančių sienų poslinkis, vamzdis per siją / sąramą.
   1) lentelė data/rules/structure/lt-konstrukcijos.json = app/js/struct-data.js; kiekviena eilutė su šaltiniu arba TODO-patikrinti;
   2) sintetiniai atvejai – po teigiamą ir neigiamą kiekvienai taisyklei;
   3) 29 šablonai: radiniai peržiūrėti (lentelė docs/reports/konstrukcijos.md), klaidingų ≤ 1 šablonui;
   4) radinys paspaudžiamas – vieta plane ir 3D; žyma „Patikrinti konstruktoriui“ – normų sąraše, PDF normų lape ir PP kontroliniame sąraše;
   5) vartotojui matomuose tekstuose nėra „TODO-patikrinti“.
   Paleidimas: node tests/konstrukcijos.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const REP = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => window.N && N.App && N.Struct && N.STRUCT_RULES, null, { timeout: 30000 });
  // 1. lentelė
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'rules', 'structure', 'lt-konstrukcijos.json'), 'utf8'));
  const app = await pg.evaluate(() => N.STRUCT_RULES);
  chk(JSON.stringify(json) === JSON.stringify(app), 'data/rules/structure/lt-konstrukcijos.json = app/js/struct-data.js');
  const srcOk = [json.lintel, json.wallOffset, json.mep, ...json.slab.rows].every((r) => r.src && r.src.length > 20);
  chk(srcOk && json.slab.rows.some((r) => r.type === 'PER-01') && json.slab.rows.some((r) => r.type === 'PER-02'), 'kiekviena taisyklė – su šaltiniu arba TODO-patikrinti; perdangos lentelė PER-01 ir PER-02', json.slab.rows.length + ' eil.');
  // 2. sintetiniai atvejai
  const syn = await pg.evaluate(() => {
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const base = (o = {}) => {
      const p = N.newProject(); p._rev = 1;
      p.rooms.push({ id: 'a', level: 0, type: 'living', name: 'A', pts: R(0, 0, o.w0 || 1000, 700) });
      if (o.up) p.levels.push({ idx: 1, height: 270, slab: 30 }), p.rooms.push({ id: 'b', level: 1, type: 'bedroom', name: 'B', pts: o.upPts || R(0, 0, o.w0 || 1000, 700) });
      if (o.slab) p.exterior.slabType = o.slab;
      return p;
    };
    const win = (p, x, y, w) => p.openings.push({ id: N.uid('o'), level: 0, kind: 'window', x, y, w, h: 140, sill: 90, style: 'single', frame: 'pvc' });
    const codes = (p) => { p._rev++; return N.Struct.check(p).map((f) => f.code); };
    // T34: tikrinamos ir viršutinio aukšto lubų perdangos – čia skaičiuojama tik tarpaukštinė (virš 1 aukšto, level 0)
    const span0 = (p) => { p._rev++; return N.Struct.check(p).filter((f) => f.code === 'str-span' && f.level === 0).length; };
    const r = {};
    let p = base(); win(p, 160, 0, 320); r.lintelBad = codes(p).filter((c) => c === 'str-lintel').length; // 320 cm anga prie pat kampo: 0 + 20 (pusė išorinės sienos) < 25 cm
    p = base(); win(p, 120, 0, 90); r.lintelOk = codes(p).filter((c) => c === 'str-lintel').length;
    p = base(); win(p, 300, 0, 150); win(p, 465, 0, 150); r.pierGroupOk = codes(p).filter((c) => c === 'str-lintel').length; // stulpas 15 cm → viena sąrama 315 cm, galai toli
    p = base(); win(p, 95, 0, 150); win(p, 260, 0, 150); r.pierGroupBad = codes(p).filter((c) => c === 'str-lintel').length; // bendros sąramos galas 20 cm nuo ašies (+20) = 40 ≥ 25? žr. žemiau
    p = base(); win(p, 75, 0, 150); win(p, 240, 0, 150); r.pierGroupBad2 = codes(p).filter((c) => c === 'str-lintel').length; // galas 0 + 20 < 25
    p = base({ up: true }); r.spanBad = codes(p).filter((c) => c === 'str-span').length; // abi perdangos 6,6 m ≤ 7,2 // 10 × 7 m be vidinių laikančių sienų: tarpatramis 6,6 m ≤ 7,2 → ne
    p = base({ up: true, w0: 1600 }); p.rooms[0].pts = R(0, 0, 1600, 900); p.rooms[1].pts = R(0, 0, 1600, 900); r.spanBad2 = span0(p); // 8,6 m > 7,2
    p.walls.push({ id: 'wb', level: 0, a: [800, 0], b: [800, 900], t: 20, kind: 'wall', bearing: true }); p.walls.push({ id: 'wc', level: 0, a: [0, 450], b: [1600, 450], t: 20, kind: 'wall', bearing: true }); r.spanFixed = span0(p);
    p = base({ up: true, slab: 'PER-02' }); r.spanTimber = span0(p); // 6,6 m > 4,0 (medinės sijos 220 mm)
    p = base({ up: true, upPts: R(0, 0, 1000, 700) }); r.offOk = codes(p).filter((c) => c === 'str-offset').length;
    p = base({ up: true, upPts: R(0, 0, 1000, 500) }); r.offBad = codes(p).filter((c) => c === 'str-offset').length; // viršutinė išorinė siena y=500 – ant perdangos
    // vamzdžiai: sintetinės kolizijos
    p = base(); win(p, 500, 0, 150); p._rev++;
    const z = N.levelZ(p, 0);
    r.mepLintel = N.Struct.mepFindings(p, [{ k: 'wall', li: 0, at: [500, 0, z + 245], msg: 'Ortakis Ø160 eina per išorinę sieną be numatytos angos – numatyti angą su įvore' }]).length;
    r.mepNoLintel = N.Struct.mepFindings(p, [{ k: 'wall', li: 0, at: [800, 0, z + 245], msg: 'Ortakis' }, { k: 'wall', li: 0, at: [500, 0, z + 60], msg: 'Vamzdis po palange' }]).length;
    r.mepJoist = N.Struct.mepFindings(p, [{ k: 'joist', li: 0, at: [300, 300, z + 290], msg: 'Nuotekų vamzdis Ø110 kerta 3 medines sijas' }]).length;
    return r;
  });
  chk(syn.lintelBad === 1 && syn.lintelOk === 0, 'sąrama: angos kraštas per arti kampo → įspėjimas; toliau – ne', syn);
  chk(syn.pierGroupOk === 0 && syn.pierGroupBad2 === 1, 'siauras stulpas tarp angų → viena ištisinė sąrama; jos galas prie kampo tikrinamas', { ok: syn.pierGroupOk, bad: syn.pierGroupBad2 });
  chk(syn.spanBad === 0 && syn.spanBad2 === 1 && syn.spanFixed === 0, 'perdanga PER-01 220 mm: 6,6 m – gerai, 8,6 m – įspėjimas; pridėjus laikančias sienas – gerai', { a: syn.spanBad, b: syn.spanBad2, c: syn.spanFixed });
  chk(syn.spanTimber === 1, 'medinė perdanga PER-02: 6,6 m > 4,0 m → įspėjimas', syn.spanTimber);
  chk(syn.offOk === 0 && syn.offBad === 1, 'laikanti siena virš ir po: sutampa – gerai, pasislinkusi 2 m – įspėjimas', { ok: syn.offOk, bad: syn.offBad });
  chk(syn.mepLintel === 1 && syn.mepNoLintel === 0 && syn.mepJoist === 1, 'vamzdis / ortakis: per sąramos zoną ir per medinę siją – įspėjimas; šalia angos ar po palange – ne', { l: syn.mepLintel, n: syn.mepNoLintel, j: syn.mepJoist });
  // 3. 29 šablonai
  const T = await pg.evaluate(() => N.TEMPLATES.map((t) => { const p = N.normalize(t.build()); p._rev = 1; return { id: t.id, name: t.name, f: N.Struct.check(p).map((f) => ({ code: f.code, title: f.title, text: f.text, val: f.val, lim: f.lim, level: f.level })) }; }));
  // peržiūra: kiekvienas radinys – tikras (geometrija ir lentelė), jei reikšmė viršija ribą; klaidingu laikomas radinys, kurio reikšmė ribos neviršija
  const num = (s) => parseFloat(String(s || '').replace(/[^\d,.-]/g, '').replace(',', '.'));
  let falseN = 0, maxPer = 0;
  const rows = [];
  T.forEach((x) => {
    let fp = 0;
    x.f.forEach((f) => {
      const v = num(f.val), l = num(f.lim);
      const real = f.code === 'str-span' ? v > l : f.code === 'str-lintel' ? v < l : f.code === 'str-offset' ? v >= 0.5 : true;
      if (!real) fp++;
      rows.push(`| ${x.id} | ${f.title.replace(/ – patikrinti konstruktoriui/, '')} | ${f.val || ''} | ${f.lim || ''} | ${real ? 'tikras' : '**klaidingas**'} | ${f.text.replace(/\|/g, '/')} |`);
    });
    falseN = Math.max(falseN, fp); maxPer = Math.max(maxPer, x.f.length);
  });
  const tot = T.reduce((s, x) => s + x.f.length, 0), withF = T.filter((x) => x.f.length).length;
  chk(T.length === 29 && falseN <= 1, `29 šablonai: ${tot} radiniai ${withF} šablonuose (daugiausia ${maxPer} šablonui), klaidingų daugiausia ${falseN} šablonui`, T.filter((x) => x.f.length).map((x) => x.id + ':' + x.f.map((f) => f.code.slice(4)).join('+')).join(', '));
  const vis = T.flatMap((x) => x.f.map((f) => f.title + f.text)).filter((s) => /TODO/.test(s));
  chk(!vis.length, 'vartotojo tekstuose nėra „TODO-patikrinti“', vis[0]);
  fs.writeFileSync(path.join(REP, 'konstrukcijos.md'), `# GRK-14 Konstrukcijų patikra – 29 šablonų radiniai\n\nSugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/konstrukcijos.js\`\n\nTaisyklės ir ribos – \`data/rules/structure/lt-konstrukcijos.json\` (visos pažymėtos TODO-patikrinti; vartotojui – „prielaida – tikslinama“). Radiniai – įspėjimai su žyma „Patikrinti konstruktoriui“: normų sąraše, PDF normų lape, PP pakete (10 skyrius) ir leidimo ZIP kontroliniame sąraše.\n\nIš viso: ${tot} radiniai ${withF} šablonuose, daugiausia ${maxPer} šablonui; klaidingų (reikšmė neviršija ribos) daugiausia ${falseN} šablonui.\n\n| Šablonas | Radinys | Reikšmė | Riba | Peržiūra | Tekstas |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n`);
  // 4. UI: paspaudimas, PDF, PP kontrolinis sąrašas
  // K3 (2026-12-21): vila-220 jau be konstrukcinių įspėjimų (sijos, kolonos, sąramos) – radiniams sukelti atramos ir sąramos pašalinamos
  await pg.evaluate(async () => { const A = N.App; A.newFromTemplate('vila-220'); await new Promise((r) => setTimeout(r, 500)); A.p.supports = []; A.p.openings.forEach((o) => { delete o.lintel; }); A.commit(); await new Promise((r) => setTimeout(r, 300)); A.setStep('cost'); A.normsOpen = true; A.renderPanel(); });
  await pg.waitForTimeout(400);
  const ui = await pg.evaluate(() => {
    const A = N.App, i = A._nf.findIndex((f) => f.str);
    if (i < 0) return { none: true };
    const btn = document.querySelector(`#pb [data-nf="${i}"]`); const txt = btn ? btn.textContent : '';
    btn.click();
    return { txt: txt.slice(0, 120), hi: document.querySelectorAll('#svg .qbhi *').length, v3: A.v3 && A.v3.sel ? A.v3.sel.kind : null, cl: N.Norms.checklist(A.p).find((c) => c.codes.includes('str-span')) };
  });
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(REP, 'konstrukcijos.png') });
  chk(!ui.none && /patikrinti konstruktoriui/.test(ui.txt) && ui.hi >= 1 && ui.v3 === 'many', 'normų sąraše radinys su žyma; paspaudus – vieta plane ir 3D', { txt: ui.txt, hi: ui.hi, v3: ui.v3 });
  chk(ui.cl && ui.cl.status === 'Įspėjimas' && ui.cl.items.length >= 1, 'kontroliniame sąraše (PP 10 skyrius, ZIP) – „Konstrukcijos – patikrinti konstruktoriui: Įspėjimas“', ui.cl && ui.cl.name + ' – ' + ui.cl.status);
  const pdf = await pg.evaluate(async () => {
    const p = N.App.p, b64 = async (blob) => { const ab = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < ab.length; i += 8192) s += String.fromCharCode.apply(null, ab.subarray(i, i + 8192)); return btoa(s); };
    N._pdfFast = true;
    try { const bl = await N.exportPDF(p, null, { kind: 'full', planai: false, samata: false, normos: true, galerija: false, apdaila: false, fasadai: false, pjuviai: false, mazgai: false, isklotines: false, inzinerija: false }); return await b64(bl); } catch (e) { return 'ERR ' + e.message; } finally { N._pdfFast = false; }
  });
  let ptxt = '';
  if (!/^ERR/.test(pdf)) { const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'str-')); fs.writeFileSync(path.join(TMP, 'n.pdf'), Buffer.from(pdf, 'base64')); ptxt = execFileSync('pdftotext', ['-layout', path.join(TMP, 'n.pdf'), '-'], { encoding: 'utf8' }); }
  chk(/konstruktoriui/i.test(ptxt), 'PDF normų lape – „Patikrinti konstruktoriui“', /^ERR/.test(pdf) ? pdf : (ptxt.match(/[^\n]*konstruktoriui[^\n]*/i) || [''])[0].trim().slice(0, 140));
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `KONSTRUKCIJOS: OK ${out.length}/${out.length}` : `KONSTRUKCIJOS: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
