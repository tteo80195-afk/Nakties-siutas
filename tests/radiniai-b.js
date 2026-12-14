// Testuotojo radiniai T25, T28, T30, T31 (versija 1797215527-22f7, agentas B). Naudojimas: node tests/radiniai-b.js
//  T25: apšvietos (lx) įspėjimai iš inžinerijos patenka į normų suvestinę ir generatoriaus būseną; generatorius apšvietimą pataiso.
//  T28: sąmatoje vienas „bendrasis plotas“ (STR, kaip plotų lentelėje); kitas dydis vadinamas „plotas su sienomis“.
//  T30: prieš generatoriaus variantą ir stilių išsaugoma versija („Prieš variantą“, „Prieš stilių …“).
//  T31: pradžios ekrano mygtukas „Namas pagal norus“ (tikras paspaudimas su CSS) sukuria naują projektą ir atidaro generatorių.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);

  // ---------- T25 ----------
  const t25 = await pg.evaluate(() => {
    const r = {};
    const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build());
    r.before = N.Norms.check(p).filter((x) => x.code === 'lux').length; // be sugeneruotų planų – nerodoma
    p.eng = N.Eng.generate(p); p._rev = 1;
    // automatinis išdėstymas jau gali atitikti normą – svetainės šviestuvus sąmoningai susilpniname (200 lm)
    const liv = p.rooms.find((r) => r.type === 'living');
    (p.eng.elec || []).filter((q) => q.room === liv.id && ['light', 'pendant', 'spot', 'strip', 'lwall'].includes(q.t)).forEach((q) => { q.lm = 200; });
    p._rev = 2;
    const dark = N.Eng.lux(p, p.eng).filter((x) => !x.ok);
    const f = N.Norms.check(p).filter((x) => x.code === 'lux');
    r.dark = dark.length; r.found = f.length; r.sev = f.map((x) => x.severity); r.title = f[0] && f[0].title; r.text = f[0] && f[0].text; r.fx = f[0] && f[0].fx;
    r.label = f[0] ? N.Norms.fixLabel(p, f[0]) : null;
    const app = { p, commit() { p._rev++; }, renderAll() {}, render() {}, toast() {} };
    f.forEach((x) => N.Norms.applyFix(app, x));
    r.after = N.Norms.check(p).filter((x) => x.code === 'lux').length;
    const rule = N.Norms.RULE_LIST.find((c) => c[1].includes('lux'));
    r.src = rule && rule[2]; r.plain = rule && rule[4];
    // generatorius: kiekvienas variantas su sugeneruotais planais, apšvieta pagal normą
    const vs = N.Gen.variants({ area: [110, 130], bed: 3, bath: 2, storeys: '1', style: 'modern' }, null);
    r.gen = vs.map((v) => ({ eng: !!(v.p.eng && v.p.eng.v), lux: v.lux, luxF: N.Norms.check(v.p).filter((x) => x.code === 'lux').length, darkN: N.Eng.lux(v.p, v.p.eng).filter((x) => !x.ok).length }));
    return r;
  });
  chk(t25.before === 0, 'T25: be sugeneruotų inžinerinių planų apšvietos įspėjimų nerodoma', t25.before);
  chk(t25.dark > 0 && t25.found === t25.dark && t25.sev.every((s) => s === 'įspėjimas'), 'T25: per tamsios patalpos patenka į normų suvestinę (įspėjimai)', `${t25.found}/${t25.dark}: ${t25.title} – ${t25.text}`);
  chk(t25.fx && t25.fx.k === 'lux' && /apšviet/.test(t25.label || ''), 'T25: „Pataisyti“ prie apšvietos radinio', t25.label);
  chk(t25.after === 0, 'T25: po „Pataisyti“ apšvieta pagal normą', t25.after);
  chk(/STR 2\.02\.01:2004 215 p\., 15 lentelė/.test(t25.src || '') && /216\.1 p\./.test(t25.src) && /2026-12-31/.test(t25.src) && t25.plain && t25.plain.length > 30, 'T25: šaltinis – STR 2.02.01:2004 15 lentelė (patikrinta e-seime), galiojimas iki 2026-12-31', t25.src);
  chk(t25.gen.length === 3 && t25.gen.every((g) => g.eng && g.lux === 0 && g.luxF === 0 && g.darkN === 0), 'T25: generatoriaus variantai – inžineriniai planai sugeneruoti, apšvieta pagal normą', JSON.stringify(t25.gen));

  // ---------- T28 ----------
  const t28 = await pg.evaluate(() => {
    const A = N.App; A.newFromTemplate('erdvus-120');
    const ar = N.Norms.areas(A.p), e = N.estimate(A.p);
    const html = A.panelCost();
    const m = /<b>([\d,]+) m²<\/b><span>bendrasis plotas<\/span>/.exec(html);
    return { bend: ar.bend, gross: e.gross, shown: m && m[1], hasOld: /bendras plotas</i.test(html), wallsTitle: /Statybinis plotas \(pagal išorinį sienų kontūrą\) [\d,]+ m²/.test(html), table: /Bendrasis plotas/.test(JSON.stringify(N.Norms.areaTable(A.p))) };
  });
  chk(t28.shown === N_fmt(t28.bend) && !t28.hasOld, 'T28: sąmatos viršuje „bendrasis plotas“ = plotų lentelės bendrasis plotas', `${t28.shown} = ${t28.bend.toFixed(1)} (statybinis ${t28.gross.toFixed(1)})`);
  chk(t28.wallsTitle && Math.abs(t28.gross - t28.bend) > 1, 'T28/T32: kitas dydis pavadintas „statybinis plotas“ (N.Norms.areas.gross)', t28.gross.toFixed(1));
  const files = ['quantities.js', 'xlsx.js', 'export.js'].map((f) => fs.readFileSync(path.join(root, 'js', f), 'utf8'));
  chk(files.every((s) => !/'Bendras plotas/.test(s)) && files.every((s) => /Statybinis plotas/.test(s) && !/Plotas su sienomis/.test(s)), 'T28: eksportuose (CSV, XLSX, PDF) nebėra dviprasmio „Bendras plotas“');

  // ---------- T31 ----------
  await pg.evaluate(() => N.App.showStart(true)); await pg.waitForTimeout(800);
  const pe = await pg.evaluate(() => getComputedStyle(document.querySelector('#start [data-act="genwish"]')).pointerEvents);
  chk(pe !== 'none', 'T31: mygtukas paspaudžiamas (.btn.ghost nebėra pointer-events:none)', pe);
  const before31 = await pg.evaluate(() => N.App.p && N.App.p.id);
  await pg.click('#start [data-act="genwish"]', { timeout: 5000 }).catch((e) => chk(false, 'T31: paspaudimas', e.message.split('\n')[0]));
  await pg.waitForTimeout(800);
  const s31 = await pg.evaluate(() => ({ start: !document.querySelector('#start').hidden, dlg: !!(document.querySelector('#dlg') || {}).open, gen: !!document.querySelector('#dlg [data-gengo]'), id: N.App.p && N.App.p.id, rooms: N.App.p ? N.App.p.rooms.length : -1 }));
  chk(!s31.start && s31.dlg && s31.gen && s31.id !== before31 && s31.rooms === 0, 'T31: sukurtas naujas projektas ir atidarytas generatoriaus dialogas', JSON.stringify(s31));
  const closeBtn = await pg.$('#dlg button[value="close"], #dlg [value="no"], #dlg .x');
  await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d && d.open) d.close(); });

  // ---------- T30 ----------
  const t30 = await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('seimos-100');
    await new Promise((r) => setTimeout(r, 300));
    const pid = A.p.id, labels = async () => (await N.Store.listVersions(pid)).map((v) => v.label);
    const v0 = await labels();
    // generatorius per dialogą: sugeneruoti ir pasirinkti pirmą variantą
    N.Gen.open();
    const f = document.getElementById('dlgf');
    f.querySelector('[data-gengo]').click();
    for (let i = 0; i < 100 && !f.querySelector('[value^="pick:"]'); i++) await new Promise((r) => setTimeout(r, 100));
    const pick = f.querySelector('[value^="pick:"]');
    if (pick) pick.click();
    await new Promise((r) => setTimeout(r, 500));
    const v1 = await labels();
    const tpl1 = A.p.template;
    // stilius
    const key = Object.keys(N.STYLES).find((k) => k !== A.p.style);
    const btn = document.createElement('button'); btn.dataset.style = key;
    N.CatUI.click(A, btn);
    await new Promise((r) => setTimeout(r, 300));
    const v2 = await labels();
    return { v0, v1, v2, tpl1, style: N.STYLES[key].name, pidSame: A.p.id === pid };
  });
  chk(t30.tpl1 && /^gen-/.test(t30.tpl1) && t30.pidSame, 'T30: variantas pritaikytas tam pačiam projektui', t30.tpl1);
  chk(t30.v1.filter((l) => l === 'Prieš variantą').length === t30.v0.filter((l) => l === 'Prieš variantą').length + 1, 'T30: prieš variantą išsaugota versija „Prieš variantą“', JSON.stringify(t30.v1));
  chk(t30.v2.some((l) => l === 'Prieš stilių „' + t30.style + '“'), 'T30: prieš stilių išsaugota versija „Prieš stilių …“', JSON.stringify(t30.v2));

  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  if (errs.length) console.log('Konsolės klaidos:', errs.slice(0, 3).join(' | '));
  const ok = out.every((c) => c.ok) && !errs.length;
  console.log(ok ? `RADINIAI B (T25, T28, T30, T31): OK ${out.length}/${out.length}` : `RADINIAI B: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
function N_fmt(v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); }
