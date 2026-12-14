/* T24 (testuotojo radinys): pakeitus stogą iš plokščio į šlaitinį likdavo 2° nuolydis (plane „Šlaitas 5°“, slankiklis 2°) – čerpės prateka,
   plotas ir kaina neteisingi. Patikra kiekvienam šablonui ir kiekvienam šlaitiniam tipui (tikri paspaudimai „Išorė ir aplinka“ → „Stogas“):
   – pirmiausia „Plokščias“, tada tipas: nuolydis ≥ dangos minimumo (jei tipo ribos leidžia; kitaip rodomas įspėjimas), plano užrašai = slankiklis;
   – įspėjimas, kai nuolydis mažesnis už dangos minimumą, ir mygtukas „Nustatyti N°“.
   Paleidimas: node tests/stogo-nuolydis.js [šablonas…] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { if (!c) { fails.push(m); console.log('FAIL ' + m); } };

srv.listen(0, async () => {
  const PORT = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|WebGL|GL Driver/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const tpls = process.argv.slice(2).length ? process.argv.slice(2) : await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const types = await pg.evaluate(() => Object.entries(N.ROOF_TYPES).filter(([, v]) => v.pitched).map(([k]) => k));
  const st = await pg.evaluate(() => ({ range: N.RoofGeo.PITCH_RANGE, cmin: N.RoofGeo.COVER_MIN }));
  const read = () => pg.evaluate(() => {
    const p = N.App.p, sl = document.querySelector('#f-pitch'), pv = document.querySelector('#pv');
    const labs = [...document.querySelectorAll('#svg text.r-elab')].filter((t) => { const e = t.previousElementSibling; return !e || !e.dataset || !e.dataset.roof || e.dataset.roof === 'main'; }).map((t) => t.textContent).filter((x) => /^(Šlaitas|Pusvalmis) \d+°$/.test(x)).map((x) => +x.match(/(\d+)°/)[1]);
    const cm = N.RoofGeo.coverMin(p.roof.cover), rg = N.RoofGeo.pitchRange(p.roof.type);
    const e = N.estimate(p), roof = e.stages.find((s) => s.key === 'roof');
    return { type: p.roof.type, pitch: p.roof.pitch, cover: p.roof.cover, slider: sl ? +sl.value : null, pv: pv ? +pv.textContent.replace(/\D/g, '') : null, labs, edgesCfg: (p.roof.edges || []).some((x) => x.pitch != null),
      min: cm ? cm.min : 0, max: rg ? rg.max : 90, warn: !!document.querySelector('#pitchwarn'), roofCost: roof ? Math.round(roof.cost) : 0 };
  });
  // 3D šiai patikrai nereikalingas: kad 29 šablonai × 6 tipai užtruktų minutes, o ne pusvalandį, 3D vaizdas atjungiamas (plane, skydelyje ir sąmatoje – tas pats kodas)
  if (!process.env.WITH3D) await pg.evaluate(() => { N.App._v3off = N.App.v3; N.App.v3 = null; });
  let n = 0, t0 = Date.now();
  const rows = [], flatT = [];
  for (const tpl of tpls) {
    if (await pg.evaluate((t) => { N.App.newFromTemplate(t); return N.App.p.roof.type === 'flat' || (N.ROOF_TYPES[N.App.p.roof.type] || {}).flat; }, tpl)) flatT.push(tpl);
    await pg.waitForTimeout(900);
    await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(400);
    if (await pg.isVisible('#pb [data-extab="roof"]')) await pg.click('#pb [data-extab="roof"]');
    await pg.waitForTimeout(200);
    for (const type of types) {
      await pg.click('#pb [data-roof="flat"]'); await pg.waitForTimeout(60);
      await pg.click(`#pb [data-roof="${type}"]`); await pg.waitForTimeout(120);
      const r = await read();
      n++;
      const okMin = r.slider >= r.min || (r.max < r.min && r.warn);
      ok(okMin, `${tpl} plokščias → ${type}: nuolydis ${r.slider}° < dangos ${r.cover} minimumo ${r.min}°${r.warn ? ' (įspėjimas yra)' : ''}`);
      ok(r.slider === r.pv && r.slider === Math.round(Math.max(st.range[type][0], Math.min(st.range[type][1], r.pitch))), `${tpl} → ${type}: slankiklis ${r.slider}°, užrašas ${r.pv}°, projekte ${r.pitch}°`);
      if (!r.edgesCfg) ok(r.labs.every((x) => x === r.slider), `${tpl} → ${type}: plano užrašai ${r.labs.join(', ')}° ≠ slankiklis ${r.slider}°`);
      // iš plokščio: tipo numatytasis nuolydis (keturšlaitis 30°), bet ne mažiau dangos minimumo
      const [lo, hi, def] = st.range[type], exp = Math.max(lo, Math.min(hi, Math.max(def, r.min)));
      ok(r.slider === exp, `${tpl} plokščias → ${type}: ${r.slider}° (laukta ${exp}°)`);
      // T62: tikrinamas kiekvienas šlaitas – mansardos viršutinis šlaitas visada 18° (keraminėms čerpėms 22° – įspėjimas ir prie bet kokio slankiklio)
      ok(r.warn === (r.slider < r.min || (type === 'mansard' && 18 < r.min)), `${tpl} → ${type}: įspėjimas ${r.warn ? 'rodomas' : 'nerodomas'}, nuolydis ${r.slider}°, minimumas ${r.min}°`);
      if (tpl === tpls[0] || type === 'hip') rows.push(`${tpl.padEnd(18)} ${type.padEnd(10)} ${String(r.slider).padStart(2)}° (min ${r.min}°, ${r.cover}) užrašai [${[...new Set(r.labs)].join(',')}] stogas ${r.roofCost} T`);
    }
  }
  // įspėjimas ir „Nustatyti N°“: čerpės ir 10° (tikri veiksmai – slankiklis klaviatūra)
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(900);
  await pg.click('#steps [data-step="ext"]'); await pg.waitForTimeout(400);
  if (await pg.isVisible('#pb [data-extab="roof"]')) await pg.click('#pb [data-extab="roof"]');
  await pg.click('#pb [data-roof="gable"]'); await pg.waitForTimeout(200);
  await pg.evaluate(() => document.querySelectorAll('#pb details').forEach((d) => { if (d.querySelector('[data-cover]')) d.open = true; })); // E7: dangos sąrašas suskleistas (MatPicker)
  await pg.click('#pb [data-cover="roof-concrete-graphite"]'); await pg.waitForTimeout(200);
  await pg.focus('#f-pitch'); await pg.keyboard.press('Home'); await pg.waitForTimeout(300);
  const low = await read();
  ok(low.slider === 5 && low.warn && low.labs.every((x) => x === 5), `čerpės 5°: įspėjimas rodomas (${low.warn}), užrašai ${low.labs.join(',')}`);
  const wtxt = await pg.evaluate(() => (document.querySelector('#pitchwarn') || {}).textContent || '');
  await pg.click('#pitchwarn [data-act="pitchmin"]'); await pg.waitForTimeout(300);
  const fixed = await read();
  ok(fixed.slider === fixed.min && !fixed.warn, `„Nustatyti ${low.min}°“ → ${fixed.slider}°, įspėjimo nebėra`);
  const real = errs;
  ok(!real.length, 'konsolėje klaidų nėra: ' + real.slice(0, 3).join(' | '));
  console.log(rows.join('\n'));
  console.log('Plokščio stogo šablonai (T24 scenarijus): ' + (flatT.join(', ') || '—'));
  console.log('Įspėjimas: ' + wtxt.trim());
  console.log(`Patikrinta ${n} perjungimų (${tpls.length} šablonų × ${types.length} tipų), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(fails.length ? `STOGO NUOLYDIS: ${fails.length} KLAIDOS` : `STOGO NUOLYDIS: OK (${n} perjungimų)`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
