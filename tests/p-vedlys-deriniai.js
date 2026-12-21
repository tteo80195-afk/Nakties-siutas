// E5 (P): pradžios vedlio („Greitas namas“, N.TplPlus.wizard) visi deriniai be normų klaidų. Tikrinama per API (be 3D):
//  forma {stačiakampis, L, T, U, atriumas} × aukštai {1, 1 + mansarda, 2, 3} × rūsiai {0, 1, 2} × miegamieji {1–6} ×
//  plotas {mažas = 22 + 14·miegam., vidutinis = 60 + 25·miegam., didelis = 1,7 × vidutinis (≤ 400)} m² (antžeminių aukštų):
//  1) be išimčių; normų KLAIDŲ 0 (įspėjimai leistini); kambariai 2–150 m² (garažas ≤ 250 m², E12);
//  2) miegamųjų, aukštų ir rūsių skaičius – kaip pasirinkta;
//  3) plotas nedidinamas: antžeminis naudingasis plotas ±10 % nuo prašyto, o jei tiek neįmanoma – švelnus paaiškinimas
//     (r.note) ir mažiausias galimas namas (r.minArea); forma – pasirinkta arba artimiausia (U/atriumas → L → stačiakampis) su paaiškinimu;
//  4) mažas namas: vieno aukšto 1 miegamojo 36 m² ir U formos 60 m² (2 miegam.) – tikras mažas plotas (ne ~92 m²), < 25 m² – pranešimas.
// Paleidimas: node tests/p-vedlys-deriniai.js [--greitai]   (--greitai – kas 7-as derinys; paskutinė eilutė „VEDLYS-DERINIAI: OK n/n“)
// Tikrinamas generatorius (N.TplPlus.wizardRaw); vartotojo namas (N.TplPlus.wizard – tinkamas pasiūlymas, jei prašytas su įspėjimais) – tests/p-greitas-namas.js.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 600) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload();
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TplPlus.wizard, null, { timeout: 90000 });
  let combos = [];
  for (const form of ['rect', 'L', 'T', 'U', 'atrium']) for (const fl of ['1', '1.5', '2', '3']) for (const bas of [0, 1, 2]) for (const bed of [1, 2, 3, 4, 5, 6]) {
    const M = 60 + 25 * bed;
    for (const area of [22 + 14 * bed, M, Math.min(400, Math.round(1.7 * M))]) combos.push({ form, fl, bas, bed, area });
  }
  if (process.argv.includes('--greitai')) combos = combos.filter((c, i) => i % 7 === 0);
  const NEAR = { atrium: ['U', 'L', 'rect'], U: ['L', 'rect'], T: ['L', 'rect'], L: ['rect'], rect: [] };
  const res = [];
  const t0 = Date.now();
  for (let i = 0; i < combos.length; i += 12) {
    const part = await pg.evaluate((list) => list.map((o) => {
      try {
        const r = N.TplPlus.wizardRaw(o);
        const A = N.Core.areas(r.p);
        const ag = (A.levels || []).filter((l) => l.li >= 0).reduce((s, l) => s + l.naud, 0);
        return { o, err: r.errors.map((x) => x.code), now: N.Norms.check(r.p).filter((x) => x.severity === 'klaida').map((x) => x.code), ag: Math.round(ag * 10) / 10, m: r.meta, note: r.note, minArea: r.minArea, form: r.form, rb: r.roomBad };
      } catch (e) { return { o, ex: e.message }; }
    }), combos.slice(i, i + 12));
    res.push(...part);
    if ((i / 12) % 15 === 14) console.log(`  … ${res.length}/${combos.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  const S = (r) => `${r.o.form}/${r.o.fl}/${r.o.bas}r/${r.o.bed}m/${r.o.area}`;
  const ex = res.filter((r) => r.ex);
  chk(!ex.length, `Deriniai be išimčių (${res.length})`, ex.slice(0, 5).map((r) => S(r) + ' ' + r.ex).join(' | '));
  const ok = res.filter((r) => !r.ex);
  const ne = ok.filter((r) => r.err.length || r.now.length);
  chk(!ne.length, `Normų klaidų 0 visuose ${ok.length} deriniuose`, ne.slice(0, 8).map((r) => S(r) + ' ' + r.now.join(',')).join(' | '));
  const rb = ok.filter((r) => r.rb);
  chk(!rb.length, 'Kambariai 2–150 m² (garažas ≤ 250 m²)', rb.slice(0, 8).map(S).join(' | '));
  const mis = ok.filter((r) => r.m.bed !== r.o.bed || r.m.bas !== r.o.bas || r.m.fl !== r.o.fl);
  chk(!mis.length, 'Miegamieji, aukštai ir rūsiai – kaip pasirinkta', mis.slice(0, 8).map((r) => S(r) + ' → ' + JSON.stringify(r.m)).join(' | '));
  const areaBad = ok.filter((r) => { const dv = r.ag / r.o.area - 1; return Math.abs(dv) > 0.1 && !(r.note && (dv < 0 || (r.minArea && Math.abs(r.minArea - r.ag) < 2))); });
  chk(!areaBad.length, 'Plotas ±10 % nuo prašyto arba paaiškinimas ir mažiausias galimas namas', areaBad.slice(0, 8).map((r) => S(r) + ' → ' + r.ag).join(' | '));
  const formBad = ok.filter((r) => r.form !== r.o.form && !(r.note && (NEAR[r.o.form] || []).includes(r.form)));
  chk(!formBad.length, 'Forma – pasirinkta arba artimiausia su paaiškinimu', formBad.slice(0, 8).map((r) => S(r) + ' → ' + r.form).join(' | '));
  const within = ok.filter((r) => Math.abs(r.ag / r.o.area - 1) <= 0.1).length;
  const oneFl = ok.filter((r) => r.o.fl === '1' && r.o.bas === 0);
  const oneIn = oneFl.filter((r) => Math.abs(r.ag / r.o.area - 1) <= 0.1).length;
  console.log(`  plotas ±10 %: ${within}/${ok.length}; vieno aukšto be rūsio: ${oneIn}/${oneFl.length}; su paaiškinimu: ${ok.filter((r) => r.note).length}`);
  chk(oneIn >= oneFl.length * 0.9, `Vieno aukšto namai: ≥ 90 % derinių plotas ±10 % (${oneIn}/${oneFl.length})`);

  // --- 4) mažas namas ---
  const small = await pg.evaluate(() => [
    N.TplPlus.wizardRaw({ form: 'rect', fl: '1', bas: 0, bed: 1, area: 36 }), N.TplPlus.wizardRaw({ form: 'U', fl: '1', bas: 0, bed: 2, area: 60 }),
    N.TplPlus.wizardRaw({ form: 'rect', fl: '1', bas: 0, bed: 1, area: 22 }), N.TplPlus.wizardRaw({ form: 'rect', fl: '1.5', bas: 0, bed: 2, area: 62 }),
    N.TplPlus.wizardRaw({ form: 'rect', fl: '2', bas: 0, bed: 1, area: 50 }), N.TplPlus.wizardRaw({ form: 'rect', fl: '3', bas: 0, bed: 1, area: 70 }),
  ].map((r) => ({ a: r.area, note: r.note, form: r.form, min: r.minArea, err: r.errors.length, studio: r.p.wizard.compact, tiny: r.p.wizard.tiny, rb: r.roomBad, fl: r.meta.fl })));
  chk(Math.abs(small[0].a / 36 - 1) <= 0.1 && !small[0].err && small[0].studio, `Mažas vieno aukšto 1 miegamojo 36 m² → ${small[0].a} m² (kompaktiškas)`, JSON.stringify(small[0]));
  chk(small[1].a <= 66 && /artimiausios formos/.test(small[1].note) && ['L', 'rect'].includes(small[1].form), `U formos 60 m² → ${small[1].a} m², ${small[1].form} su paaiškinimu (ne ~92 m²)`, JSON.stringify(small[1]));
  chk(small[2].min > 22 && small[2].min < 40 && /Mažiausias/.test(small[2].note), `22 m² → pranešimas apie mažiausią (${small[2].min} m²)`, JSON.stringify(small[2]));
  chk(Math.abs(small[3].a / 62 - 1) <= 0.1 && !small[3].err, `1 aukštas + mansarda, 2 miegam., 62 m² → ${small[3].a} m²`, JSON.stringify(small[3]));
  // labai mažas daugiaaukštis (d.tiny): mažesni aukštų pėdsakai, sraigtiniai laiptai, be normų klaidų ir su paaiškinimu
  [[4, '2', 50], [5, '3', 70]].forEach(([i, fl, a]) => chk(Math.abs(small[i].a / a - 1) <= 0.1 && !small[i].err && !small[i].rb && small[i].tiny && small[i].fl === fl && /sraigtiniais/.test(small[i].note),
    `Labai mažas ${fl} aukštų 1 miegam. ${a} m² → ${small[i].a} m² (kompaktiškas, be normų klaidų)`, JSON.stringify(small[i])));

  const pe = errs.filter((e) => /PAGEERR/.test(e));
  chk(!pe.length, 'Be pageerror', pe.slice(0, 3).join(' | '));
  console.log(`VEDLYS-DERINIAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN} (${Math.round((Date.now() - t0) / 1000)} s)`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
