// Vartotojui matomi tekstai (agentas E, nepriklausomo audito „UI tekstų valymas“): naršoma kaip naujokas per pagrindinius
// skydelius (pradžia ir filtrai, šablonas, 5 žingsniai, Išorės kortelės, sąmatos „Plačiau“, patalpos ir virtuvės skydelis,
// baldų katalogas, durų ir langų įrankiai, meniu, gidas, normos, inžinerija) ir surenkamas matomas tekstas bei title / aria-label /
// placeholder (taip pat inžinerijos įrankis su išskleistais blokais; „sąmata plačiau“ – normų skydelis). Klaida, jei randama:
//  – kūrėjų žymekliai: TODO, FIXME, „TODO-patikrinti“ (vietoje jų – „prielaida – tikslinama“);
//  – vidiniai kodai „(KAT)“;
//  – trupmena su tašku skaičiuje prie matavimo vieneto (33.5 m – turi būti 33,5 m);
//  – neteisinga daugiskaita po skaičiaus (21 taisyklių, 2 taisyklių, 10 taisyklės…) pagal LT taisyklę (N.plural);
//  – „Nebeberodyti“, filtro eilutė „Stogas“ su „Reikia garažo“.
// Naudojimas: node tests/ui-tekstai.js  (OUT=katalogas – surinktas tekstas ui-tekstai.txt)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const OUT = process.env.OUT || '/tmp/ui-tekstai'; fs.mkdirSync(OUT, { recursive: true });
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', glb: 'model/gltf-binary', wasm: 'application/wasm' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); s.end(d); }); }).listen(0);

// daiktavardžiai po skaičiaus: [vns. vard., dgs. vard., dgs. kilm.]
const NOUNS = [
  ['taisyklė', 'taisyklės', 'taisyklių'], ['patalpa', 'patalpos', 'patalpų'], ['kolizija', 'kolizijos', 'kolizijų'], ['klaida', 'klaidos', 'klaidų'],
  ['įspėjimas', 'įspėjimai', 'įspėjimų'], ['variantas', 'variantai', 'variantų'], ['kambarys', 'kambariai', 'kambarių'], ['langas', 'langai', 'langų'],
  ['šviestuvas', 'šviestuvai', 'šviestuvų'], ['rozetė', 'rozetės', 'rozečių'], ['difuzorius', 'difuzoriai', 'difuzorių'], ['lapas', 'lapai', 'lapų'],
  ['modulis', 'moduliai', 'modulių'], ['baldas', 'baldai', 'baldų'], ['žingsnis', 'žingsniai', 'žingsnių'], ['punktas', 'punktai', 'punktų'],
  ['savaitė', 'savaitės', 'savaičių'], ['diena', 'dienos', 'dienų'], ['grandinė', 'grandinės', 'grandinių'], ['stovas', 'stovai', 'stovų'],
  ['apvadas', 'apvadai', 'apvadų'], ['apėjimas', 'apėjimai', 'apėjimų'], ['šablonas', 'šablonai', 'šablonų'], ['prielaida', 'prielaidos', 'prielaidų'],
  ['pažeidimas', 'pažeidimai', 'pažeidimų'], ['patikra', 'patikros', 'patikrų'], ['aukštas', 'aukštai', 'aukštų'], ['darbas', 'darbai', 'darbų'],
];
const form = (n) => (n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2);
const UNIT = '(?:m²|m³|m|cm|mm|km|kW|kWh|W|°C|%|T|€|l\\/s|m³\\/h|ha|a|kg|t|h|s|min|val\\.|d\\.)';

function scan(text) {
  const bad = [];
  const lines = text.split('\n');
  lines.forEach((ln) => {
    const L = ln.trim();
    if (!L) return;
    if (/TODO|FIXME/.test(L)) bad.push(['TODO', L]);
    if (/\(KAT\)|\bKAT\)/.test(L)) bad.push(['KAT', L]);
    if (/Nebeberodyti/i.test(L)) bad.push(['žodis', L]);
    // trupmena su tašku prie vieneto (ne normų punktai „6.4 p.“, ne lentelės „2.6 lentelė“, ne versijos „r150“)
    const re = new RegExp('(?<![\\d.,:\\-/A-Za-z])(\\d+\\.\\d+)(?![\\d.])\\s?' + UNIT + '(?![\\wąčęėįšųūž])', 'g');
    let m;
    while ((m = re.exec(L))) { const pre = L.slice(Math.max(0, m.index - 6), m.index); if (/(STR|EN|ISO|RSN|HD|LST|D1-)\s?$/.test(pre)) continue; bad.push(['taškas', L]); break; }
    // daugiskaita po skaičiaus
    NOUNS.forEach((W) => {
      const rx = new RegExp('(?<![\\d.,])(\\d{1,4})\\s(' + W.join('|') + ')(?![\\wąčęėįšųūž])', 'g');
      let k;
      while ((k = rx.exec(L))) {
        const n = +k[1], f = W.indexOf(k[2]), pre = L.slice(Math.max(0, k.index - 4), k.index);
        if (/iš\s$|\/\s?$/.test(pre)) continue; // „20 iš 21 …“, „3/5 …“ – kitas linksnis
        if (f !== form(n) && !(f === 1 && form(n) === 0 && /(nuo|iki|be|dėl)\s$/.test(L.slice(Math.max(0, k.index - 5), k.index)))) bad.push(['daugiskaita', L.slice(Math.max(0, k.index - 20), k.index + 30)]);
      }
    });
  });
  return bad;
}

(async () => {
  if (process.argv[2] === '--self') { // savitikra be naršyklės
    const t = ['Patikrinta 21 taisyklių', 'Patikrinta 21 taisyklė', '2 taisyklės', '12 taisyklių', 'Sklypo gylis 33.5 m', 'gylis 33,5 m', 'STR 2.01.02 lentelė 2.6', 'LST EN 1997-1, 6.4 p.', 'PVC biudžetinis (KAT)', 'TODO-patikrinti', '20 iš 21 taisyklių'];
    t.forEach((x) => console.log(JSON.stringify(x), '→', JSON.stringify(scan(x).map((b) => b[0]))));
    process.exit(0);
  }
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('dialog', (d) => d.dismiss().catch(() => {}));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(2500);
  const parts = [];
  const grab = async (where) => {
    const t = await pg.evaluate(() => document.body.innerText + '\n' + [...document.querySelectorAll('svg text')].map((e) => e.textContent).join('\n') + '\n' + [...document.querySelectorAll('input[type=text],input:not([type])')].filter((e) => e.offsetParent !== null).map((e) => (/^\d+[.,]\d+$/.test(e.value) ? e.value + ' m' : e.value)).join('\n') + '\n' + [...document.querySelectorAll('[title],[aria-label],[placeholder]')].filter((e) => e.offsetParent !== null || e.closest('#panel,#pb,.modal,dialog')).map((e) => [e.title, e.getAttribute('aria-label'), e.placeholder].filter(Boolean).join(' · ')).join('\n'));
    parts.push({ where, t });
  };
  const click = async (sel, wait = 900) => { const el = pg.locator(sel).first(); if (await el.count()) { await el.click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(wait); return true; } return false; };
  await grab('pradžia');
  // filtrai pradžioje: eilutė „Stogas“ neturi turėti „Reikia garažo“
  const filt = await pg.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.children.length < 40 && /^\s*Stogas\b/.test(e.firstChild && e.firstChild.textContent || '') && /Reikia garažo/.test(e.textContent)).length);
  // gidas: pasiūlymas pradžios ekrane → pirmas žingsnis (žymimasis langelis „Daugiau nerodyti…“)
  if (await click('.ms-offer button', 1200)) { await grab('gidas'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); if (await pg.locator('[data-tpl="seimos-100"]').count() === 0) { await pg.evaluate(() => N.App.showStart && N.App.showStart()); await pg.waitForTimeout(800); } }
  await pg.evaluate(() => N.App.showStart(true, 'templates')); await pg.waitForTimeout(800); // E1.3: šablonų sąrašas – atskiras pradžios ekrano vaizdas
  await pg.click('[data-tpl="seimos-100"]').catch(() => {}); await pg.waitForTimeout(4500);
  await grab('šablonas');
  await pg.evaluate(() => { N.App.p.site.d = 3350; N.App.commit(); }); // sklypo gylis 33,5 m – laukelyje turi būti kablelis
  for (const st of ['finish', 'ext', 'cost', 'build']) { await click(`[data-step="${st}"]`, 1500); await grab('žingsnis ' + st); }
  await click('[data-step="ext"]', 800);
  for (const t of ['relief', 'roof', 'fac', 'eng']) { await click(`[data-extab=${t}]`, 1200); await grab('išorė ' + t); }
  await click('[data-step="cost"]', 800);
  if (await pg.locator('#panel button:visible', { hasText: /Plačiau/ }).count()) { await pg.locator('#panel button:visible', { hasText: /Plačiau/ }).first().click().catch(() => {}); await pg.waitForTimeout(1000); await grab('sąmata plačiau'); }
  // inžinerijos įrankis: sugeneruoti planai ir visi išskleisti blokai (apšvieta, vėdinimas, šildymas, tranšėjos)
  await click('[data-step="finish"]', 1000);
  if (await click('#dock [data-tool="eng"]', 1000)) {
    await click('#pb [data-eng="gen"]', 2000);
    await pg.evaluate(() => document.querySelectorAll('#pb details, #panel details').forEach((d) => (d.open = true))); await pg.waitForTimeout(400);
    await grab('inžinerija');
    await pg.keyboard.press('Escape');
  }
  await click('[data-step="plan"]', 800);
  // patalpos skydelis (virtuvė) ir virtuvės planuotojas
  await pg.evaluate(() => { const A = N.App, r = A.p.rooms.find((q) => N.Kitchen && N.Kitchen.eligible(A.p, q)) || A.p.rooms[0]; A.select({ kind: 'room', id: r.id }); });
  await pg.waitForTimeout(900); await grab('patalpa');
  if (await pg.locator('#panel button:visible', { hasText: /Suplanuoti virtuvę/ }).count()) { await pg.locator('#panel button:visible', { hasText: /Suplanuoti virtuvę/ }).first().click().catch(() => {}); await pg.waitForTimeout(1500); await grab('virtuvė'); }
  // durų ir langų įrankiai, baldų katalogas
  for (const tl of ['door', 'window', 'furniture']) { await pg.keyboard.press('Escape'); await click(`#dock [data-tool="${tl}"]`, 1200); await grab('įrankis ' + tl); }
  await pg.keyboard.press('Escape');
  // langas pažymėtas
  await pg.evaluate(() => { const A = N.App, o = A.p.openings.find((x) => x.kind === 'window'); if (o) A.select({ kind: 'opening', id: o.id }); }); await pg.waitForTimeout(800); await grab('langas');
  // meniu
  for (const m of ['drawings', 'pro', 'versions', 'gen']) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); if (await click('#mbtn', 400)) { await click(`[data-m="${m}"]`, 1800); await grab('meniu ' + m); } }
  await pg.keyboard.press('Escape');
  // gidas
  if (await click('#help, [data-act="help"], button[title*="Pagalba"]', 1000)) await grab('pagalba');
  const all = parts.map((x) => '### ' + x.where + '\n' + x.t).join('\n');
  fs.writeFileSync(path.join(OUT, 'ui-tekstai.txt'), all);
  const found = [];
  parts.forEach((x) => scan(x.t).forEach(([k, l]) => { if (!found.some((f) => f.k === k && f.l === l)) found.push({ k, l, where: x.where }); }));
  if (filt) found.push({ k: 'filtras', l: 'eilutėje „Stogas“ yra „Reikia garažo“', where: 'pradžia' });
  const by = {}; found.forEach((f) => (by[f.k] = (by[f.k] || 0) + 1));
  found.slice(0, 40).forEach((f) => console.log(`FAIL [${f.k}] ${f.where}: ${f.l.slice(0, 160)}`));
  if (errs.length) console.log('KONSOLĖS KLAIDOS: ' + errs.slice(0, 3).join(' | '));
  const chars = all.length;
  console.log(found.length || errs.length ? `UI TEKSTAI: KLAIDA (${Object.entries(by).map(([k, n]) => k + ' ' + n).join(', ')}${errs.length ? ', konsolė ' + errs.length : ''})` : `UI TEKSTAI OK (${parts.length} vaizdų, ${Math.round(chars / 1000)} tūkst. simbolių: be TODO, be „(KAT)“, skaičiai su kableliu, daugiskaita pagal skaičių)`);
  await b.close(); srv.close();
  process.exit(found.length || errs.length ? 1 : 0);
})();
