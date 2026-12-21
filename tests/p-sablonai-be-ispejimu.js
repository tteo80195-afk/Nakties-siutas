// K3 (kritikas: „Paruoštas šablonas jau turi konstrukcinių problemų“): kiekvienas šablonas – 29 baziniai (N.TEMPLATES) ir visi
// papildomi (N.TPL_INF + N.TPL_GEN, N.TplPlus.all()) – atidaromas taip, kaip vartotojo (N.App.newFromTemplate(id)), ir tikrinama:
// Tikrinami vartotojui rodomi šablonai; paslėpti (meta.hide, priežastis meta.bad – tools/sablonai-lib.js) tik išvardinami.
//  1) atidarant nėra klaidų (pageerror, console.error) – klaidos priskiriamos šablonui, kurį tuo metu atidarinėjome;
//  2) N.Norms.check(N.App.p) neturi nė vieno „klaida“ ar „įspėjimas“ lygio radinio (normos, konstrukcijos: str-span tarpatramis,
//     str-offset siena be atramos, str-bigopen didelė anga, str-rafter gegnės, str-lintel sąrama ir kt.; patarimai – leidžiami).
//     Radęs – KRENTA ir išvardina šabloną + radinio kodą ir tekstą;
//  3) (kritikas 31 B2) mansardoje nė vienas baldas neaukštesnis už nuožulnias lubas toje vietoje (N.TplPlus.roofClash: viršus
//     z + aukštis lyginamas su N.Attic.ceilAt daikto pagrindo kampuose) – „baldai neišlenda per stogą“;
//  4) (Kokybė) kolona (p.supports kind 'column') nestovi gyvenamojo kambario (svetainė, miegamasis, vaikų, virtuvė, valgomasis,
//     kabinetas) viduje toliau nei 30 cm nuo sienos, nestovi ant laiptų pėdsako / angoje ir nekerta baldo;
//  5) apsaugų pranešimų nėra (N.Apsaugos.check – pvz. „Garažas uždėtas ant Techninė patalpa“).
// Baziniai šablonai, kurių pataisymas keičia auksinius (tests/golden.js), surašyti WAIT – „laukia P sprendimo“: jų radiniai
// spausdinami, bet nekrenta; jei toks šablonas jau švarus – pranešama, kad jį reikia išbraukti iš WAIT. Naujas bazinis
// šablonas su radiniais, kurio nėra WAIT, – krenta.
// Pataisos saugomos šablonų aprašuose (d.fix, d.mw – tools/sablonai-lib.js polishOne / fitOne, pergeneruojama
// node tools/sablonai-import.js --no-git --no-fetch ir node tools/sablonai-gen.js), ne taikomos atidarant.
// Paleidimas: node tests/p-sablonai-be-ispejimu.js [--only=id1,id2]   (paskutinė eilutė „ŠABLONAI BE ĮSPĖJIMŲ: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.jpg') ? 'image/jpeg' : p.endsWith('.json') ? 'application/json' : 'text/html' }); s.end(d); }); }).listen(0);
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
// Laukia P sprendimo – baziniai, kurių radiniai dar spausdinami be kritimo (tuščias – visi tikrinami griežtai)
const WAIT = []; // P sprendimas (2026-12-21): baziniai pataisyti (app/js/p-sablonai-baziniai.js, docs/golden-changes.md „K3“)
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 1500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1300, height: 850 }, deviceScaleFactor: 1 });
  let cur = '(įkėlimas)';
  const errs = [];
  pg.on('pageerror', (e) => errs.push(cur + ': PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(cur + ': ' + m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload();
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TEMPLATES && N.Norms, null, { timeout: 90000 });
  await pg.waitForTimeout(800);
  // tik vartotojui rodomi šablonai (N.TplPlus.all()); paslėpti su priežastimi (meta.hide – lieka normų įspėjimai) – tik pranešama
  const all = await pg.evaluate(() => ({ base: N.TEMPLATES.map((t) => t.id), plus: N.TplPlus.all().map((t) => t.id), hidden: (N.TPL_INF || []).concat(N.TPL_GEN || []).filter((d) => d.meta && d.meta.hide).map((d) => d.id + ' – ' + d.meta.bad) }));
  const ids = all.base.concat(all.plus).filter((id) => !ONLY.length || ONLY.includes(id));
  console.log(`Šablonų: ${all.base.length} baziniai + ${all.plus.length} papildomi = ${all.base.length + all.plus.length}`);
  if (all.hidden.length) console.log(`Paslėpti su priežastimi (galerijoje ir vedlyje nerodomi): ${all.hidden.length}\n  ` + all.hidden.map((x) => x.slice(0, 200)).join('\n  '));
  if (!ONLY.length) chk(all.base.length >= 29 && all.plus.length + all.hidden.length >= 290 && all.hidden.length <= 15, `Visi šablonai rasti (rodomi ${all.base.length + all.plus.length}, paslėpti ${all.hidden.length} ≤ 15)`);

  const bad = [], wait = [], clean = [], nerr = [];
  const t0 = Date.now();
  for (const id of ids) {
    cur = id;
    const e0 = errs.length;
    let r;
    try {
      r = await pg.evaluate((id) => {
        N.App.newFromTemplate(id);
        const p = N.App.p;
        if (!p || p.template !== id) return { err: 'šablonas neatsidarė' };
        // Kokybė: kolona (p.supports kind 'column') ne laisvame gyvenamojo kambario plote (> 30 cm nuo sienos) ir nekerta baldo
        const LIVE = ['living', 'bedroom', 'kids', 'kitchen', 'dining', 'office'], G = N.G;
        const SOFT = /rug|carpet|light|lamp|chandelier|pendant|curtain|blind|smoke|socket|switch/i;
        const colBad = (p.supports || []).filter((c) => c.kind === 'column').flatMap((c) => {
          const xy = [c.x, c.y], out = [];
          const room = p.rooms.find((r) => r.level === c.level && LIVE.includes(r.type) && r.pts && r.pts.length >= 3 && G.inPoly(xy, r.pts));
          if (room && !N.levelGeom(p, c.level).walls.some((w) => w.kind !== 'fence' && G.proj(w.a, w.b, xy).d <= (w.t || 12) / 2 + 30)) out.push(`[kolona kambaryje] ${room.name} (${c.level}): ${Math.round(c.x)}, ${Math.round(c.y)}`);
          if (p.items.some((it) => (N.ITEMS[it.cat] || {}).stairs && (it.level === c.level || it.level === c.level - 1) && N.stairHoleParts(it, 0).some((pp) => G.inPoly(xy, pp)))) out.push(`[kolona laiptuose] (${c.level}): ${Math.round(c.x)}, ${Math.round(c.y)}`);
          const hw = ((N.Core.Structure.colRow(c, p) || {}).bMm || 100) / 20;
          p.items.filter((it) => it.level === c.level && !SOFT.test(it.cat) && !(N.ITEMS[it.cat] || {}).ceiling && !(N.ITEMS[it.cat] || {}).stairs).forEach((it) => {
            const dm = N.itemDims(it), P = G.itemPts(it, dm.w, dm.d), xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
            if (Math.min(...xs) < c.x + hw - 1 && Math.max(...xs) > c.x - hw + 1 && Math.min(...ys) < c.y + hw - 1 && Math.max(...ys) > c.y - hw + 1) out.push(`[kolona kerta baldą] ${it.cat} (${c.level}): ${Math.round(c.x)}, ${Math.round(c.y)}`);
          });
          return out;
        });
        // apsaugos (N.Apsaugos.check): kambarys ant kambario (overlap), angos ir kt. – tos pačios, kaip tests/p-apsaugos.js
        const aps = N.Apsaugos && N.Apsaugos.check ? N.Apsaugos.check(p).map((x) => `[apsauga ${x.code || ''}] ${String(x.msg || x.text || x.title || '').slice(0, 140)}`) : [];
        const roof = N.TplPlus.roofClash(p).map((c) => `[baldas per stogą] ${c.it.cat}: viršus ${Math.round(c.top)} cm, lubos toje vietoje ${Math.round(c.ceil)} cm`);
        return { f: N.Norms.check(p).filter((x) => x.severity === 'klaida' || x.severity === 'įspėjimas').map((x) => `[${x.severity} ${x.code}] ${x.title}: ${String(x.text || '').slice(0, 160)}`).concat(roof, colBad, aps) };
      }, id);
    } catch (e) { r = { err: e.message.slice(0, 300) }; }
    await pg.waitForTimeout(30);
    if (errs.length > e0 || r.err) nerr.push(id + ': ' + (r.err || '') + errs.slice(e0).join(' | '));
    const isBase = all.base.includes(id);
    if (!r.f || !r.f.length) { if (isBase && WAIT.includes(id)) clean.push(id); continue; }
    const line = id + ' (' + r.f.length + '): ' + r.f.join(' ‖ ');
    if (isBase && WAIT.includes(id)) wait.push(line); else bad.push(line);
  }
  cur = '(pabaiga)';
  console.log(`Atidaryta ${ids.length} šablonų per ${Math.round((Date.now() - t0) / 1000)} s`);
  wait.forEach((l) => console.log('LAUKIA P SPRENDIMO ' + l.slice(0, 600)));
  if (clean.length) console.log('PASTABA: šie WAIT šablonai jau be įspėjimų – išbraukite iš WAIT: ' + clean.join(', '));
  bad.forEach((l) => console.log('  ĮSPĖJIMAI ' + l.slice(0, 1200)));
  chk(!nerr.length, 'Atidarant šablonus nėra klaidų (pageerror, console.error)', nerr.slice(0, 10).join(' || '));
  chk(!bad.length, `Šablonai be normų ir konstrukcijų klaidų ir įspėjimų: ${ids.length - bad.length - wait.length}/${ids.length - wait.length}` + (wait.length ? ` (laukia P sprendimo: ${wait.length})` : ''), bad.map((l) => l.split(' (')[0]).join(', '));
  console.log(`ŠABLONAI BE ĮSPĖJIMŲ: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
