/* CED-29: fono mastelis dviem taškais. Playwright įkelia bandomąjį planą su žinomu 10,00 m matmeniu,
   pele spusteli du taškus, įveda „10,00“ ir tikrina mastelio paklaidą (≤ 0,5 %).
   Atvejai: PNG (raštas be prisitraukimo), PDF tipo mastelis neteisingas, DXF su prisitraukimu prie linijų galų.
   Paleidimas: node tests/fono-mastelis.js  → docs/reports/fono-mastelis.md, ekrano nuotraukos docs/reports/fono-mastelis-*.png */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const REP = path.join(__dirname, '..', 'docs', 'reports');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

// bandomasis DXF: 10 000 mm matmens linija su žymėmis + kontūras (INSUNITS nenurodytas → vienetai spėjami)
function testDXF() {
  const L = [];
  const line = (x1, y1, x2, y2) => L.push('0', 'LINE', '8', '0', '10', x1, '20', y1, '30', '0', '11', x2, '21', y2, '31', '0');
  line(0, 0, 10000, 0); line(10000, 0, 10000, 7000); line(10000, 7000, 0, 7000); line(0, 7000, 0, 0); // kontūras 10 × 7 m
  line(0, -1500, 10000, -1500); line(0, -1300, 0, -1700); line(10000, -1300, 10000, -1700); // matmens linija
  line(4000, 0, 4000, 7000); // pertvara
  L.push('0', 'TEXT', '8', '0', '10', '4600', '20', '-1400', '30', '0', '40', '350', '1', '10,00 m');
  return ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\n');
}

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text()); });
  await pg.goto(`http://localhost:${PORT}/`); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const tp = N.TEMPLATES.find((x) => x.id === 'seimos-100'); const p = N.normalize(tp.build()); p.rooms = []; p.walls = []; p.openings = []; p.items = []; N.App.setProject(p, true); N.App.showStart(false); });
  await pg.waitForTimeout(500);

  // pagalbinės: fono pikselio (arba DXF vieneto) taškas ekrane
  const screenOf = (k) => pg.evaluate((k) => {
    const P = N.App.plan, bg = P.bg, r = P.svg.getBoundingClientRect();
    const wx = bg.src === 'dxf' ? bg.x + (k[0] - bg.vx) * bg.cmPerPx : bg.x + k[0] * bg.cmPerPx;
    const wy = bg.src === 'dxf' ? bg.y + (k[1] - bg.vy) * bg.cmPerPx : bg.y + k[1] * bg.cmPerPx;
    return [r.left + P.view.x + wx * P.view.s, r.top + P.view.y + wy * P.view.s, P.view.s];
  }, k);
  const realDist = (A, B) => pg.evaluate(([A, B]) => { const bg = N.App.plan.bg; return Math.hypot(B[0] - A[0], B[1] - A[1]) * bg.cmPerPx; }, [A, B]);
  const typeLen = async (txt) => {
    await pg.waitForSelector('#d-len');
    await pg.fill('#d-len', txt);
    await pg.click('dialog button[value="ok"], .dlg button[value="ok"], button[value="ok"]');
    await pg.waitForTimeout(300);
  };
  const rows = [];

  // --- 1. PNG: 1600×1000 px, matmuo nuo x=250 iki x=1450 (1200 px = 10,00 m) ---
  const png = await pg.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1600, 1000);
    x.strokeStyle = '#111'; x.lineWidth = 3; x.strokeRect(250, 200, 1200, 600); x.beginPath(); x.moveTo(730, 200); x.lineTo(730, 800); x.stroke();
    x.lineWidth = 2; x.beginPath(); x.moveTo(250, 900); x.lineTo(1450, 900); x.moveTo(250, 870); x.lineTo(250, 930); x.moveTo(1450, 870); x.lineTo(1450, 930); x.stroke();
    x.font = '36px Arial'; x.fillStyle = '#111'; x.textAlign = 'center'; x.fillText('10,00 m', 850, 885);
    return c.toDataURL('image/png');
  });
  fs.writeFileSync('/tmp/fono-test.png', Buffer.from(png.split(',')[1], 'base64'));
  await pg.setInputFiles('#file', '/tmp/fono-test.png');
  await pg.waitForTimeout(900);
  const tool1 = await pg.evaluate(() => N.App.plan.tool);
  const t0 = Date.now();
  let A = await screenOf([250, 900]), B = await screenOf([1450, 900]);
  await pg.mouse.click(Math.round(A[0]), Math.round(A[1]));
  await pg.mouse.move(Math.round(B[0]), Math.round(B[1]), { steps: 4 });
  await pg.screenshot({ path: path.join(REP, 'fono-mastelis-1.png') });
  await pg.mouse.click(Math.round(B[0]), Math.round(B[1]));
  await typeLen('10,00');
  const d1 = await realDist([250, 900], [1450, 900]);
  rows.push({ c: 'PNG (nuotrauka), pradinis mastelis spėtas 15 m pločiui', tool: tool1, clicks: 2, pxPerM: (A[2] * 100).toFixed(1), got: d1, ms: Date.now() - t0 });
  // patikra kita kryptimi: kontūro aukštis 600 px = 5,00 m
  const h1 = await realDist([250, 200], [250, 800]);

  // --- 2. Tas pats fonas, mastelis sugadintas (kaip PDF 1:50 vietoj 1:100), kalibruojama tempiant liniją ---
  await pg.evaluate(() => { const bg = N.App.plan.bg; bg.cmPerPx *= 0.5; N.App.plan.fit(); N.App.setTool('calib'); });
  await pg.waitForTimeout(300);
  A = await screenOf([250, 900]); B = await screenOf([1450, 900]);
  const t2 = Date.now();
  await pg.mouse.move(Math.round(A[0]), Math.round(A[1])); await pg.mouse.down(); await pg.mouse.move(Math.round(B[0]), Math.round(B[1]), { steps: 6 }); await pg.mouse.up();
  await typeLen('10 m');
  const d2 = await realDist([250, 900], [1450, 900]);
  rows.push({ c: 'PNG, mastelis ×0,5 (kaip neteisingas PDF), tempiama linija', tool: 'calib', clicks: 1, pxPerM: (A[2] * 100).toFixed(1), got: d2, ms: Date.now() - t2 });

  // --- 3. DXF be vienetų, spustelima 6 px šalia linijų galų – prisitraukia ---
  fs.writeFileSync('/tmp/fono-test.dxf', testDXF());
  await pg.evaluate(() => { N.App.plan.bg = null; });
  await pg.setInputFiles('#file', '/tmp/fono-test.dxf');
  await pg.waitForTimeout(900);
  const before = await pg.evaluate(() => { const bg = N.App.plan.bg; return { cm: bg.cmPerPx, segs: (bg.segs || []).length / 4 }; });
  await pg.evaluate(() => { const bg = N.App.plan.bg; bg.cmPerPx *= 1.37; N.App.plan.fit(); N.App.setTool('calib'); }); // tarsi vienetai atspėti neteisingai
  await pg.waitForTimeout(300);
  // DXF y apverstas SVG koordinatėse: taškas (0,-1500) → (0, 1500)
  A = await screenOf([0, 1500]); B = await screenOf([10000, 1500]);
  const t3 = Date.now();
  await pg.mouse.move(Math.round(A[0]) + 5, Math.round(A[1]) + 1, { steps: 3 });
  const snapA = await pg.evaluate(() => N.App.plan.calibSnap && N.App.plan.calibSnap.k);
  await pg.mouse.click(Math.round(A[0]) + 5, Math.round(A[1]) + 1);
  await pg.mouse.move(Math.round(B[0]) - 6, Math.round(B[1]) - 1, { steps: 4 });
  const snapB = await pg.evaluate(() => N.App.plan.calibSnap && N.App.plan.calibSnap.k);
  const snap = [snapA, snapB].map((x) => x || 'ne').join(' / ');
  await pg.screenshot({ path: path.join(REP, 'fono-mastelis-dxf.png') });
  await pg.mouse.click(Math.round(B[0]) - 6, Math.round(B[1]) - 1);
  await typeLen('10,00');
  const d3 = await realDist([0, 1500], [10000, 1500]);
  rows.push({ c: `DXF be vienetų (${before.segs} atkarpos), mastelis sugadintas ×1,37, spustelėta 5–6 px šalia galų (prisitraukė: ${snap || 'ne'})`, tool: 'calib', clicks: 2, pxPerM: (A[2] * 100).toFixed(1), got: d3, ms: Date.now() - t3 });
  const w3 = await realDist([0, 0], [0, 7000]); // kontūro aukštis 7,00 m
  await pg.screenshot({ path: path.join(REP, 'fono-mastelis-po.png') });
  await b.close(); srv.close();

  let fail = errs.length;
  const L = ['# Fono mastelis dviem taškais (CED-29)', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/fono-mastelis.js\``, '',
    'Kelias: Planas → „Įkelti plano brėžinį (JPG, PNG, PDF, DXF)“ arba šoninio skydelio „Fono brėžinys → Nustatyti mastelį“. Spustelimi du taškai (arba tempiama linija),',
    'įvedamas tikrasis ilgis metrais („10“, „10,00“, „10 m“, „1000 cm“), fonas perskaičiuojamas nuo pirmojo taško. Taškai neapvalinami pagal tinklelį;',
    'DXF fone prisitraukia prie linijų galų (mėlynas kvadratas) ir prie linijų (žalias), Alt – be prisitraukimo.', '',
    '| Atvejis | Veiksmai | Mastelis ekrane, px/m | Tikslas | Gauta | Paklaida | Laikas |', '|---|---|---|---|---|---|---|'];
  rows.forEach((r) => {
    const err = (Math.abs(r.got - 1000) / 1000) * 100;
    if (!(err <= 0.5)) fail++;
    L.push(`| ${r.c} | ${r.clicks === 2 ? '2 spustelėjimai' : 'tempimas'} + įvestas ilgis | ${r.pxPerM} | 10,00 m | ${(r.got / 100).toFixed(3)} m | ${err.toFixed(3)} % | ${(r.ms / 1000).toFixed(1)} s |`);
  });
  const eh = (Math.abs(h1 - 500) / 500) * 100, ew = (Math.abs(w3 - 700) / 700) * 100;
  if (eh > 0.5 || ew > 0.5) fail++;
  L.push('', `Patikra kita kryptimi: PNG kontūro aukštis ${(h1 / 100).toFixed(3)} m (turi būti 5,00 m, paklaida ${eh.toFixed(3)} %), DXF kontūro aukštis ${(w3 / 100).toFixed(3)} m (7,00 m, ${ew.toFixed(3)} %).`,
    `Įkėlus nuotrauką įrankis įsijungia pats: \`${tool1}\`.`, '',
    'Ekrano nuotraukos: `fono-mastelis-1.png` (pirmasis taškas pažymėtas, linija seka pelę), `fono-mastelis-dxf.png` (prisitraukimas prie DXF linijos galo), `fono-mastelis-po.png` (po kalibravimo).', '',
    'Pastaba: nuotraukų paklaidą lemia spustelėjimo tikslumas (±0,5 ekrano px). Kuo labiau priartinta, tuo tiksliau; DXF su prisitraukimu paklaida ~0.', '',
    fail ? `**KLAIDŲ: ${fail}**` + (errs.length ? '\n\n' + errs.join('\n') : '') : '**Rezultatas: visi atvejai ≤ 0,5 %, klaidų 0.**');
  fs.writeFileSync(path.join(REP, 'fono-mastelis.md'), L.join('\n') + '\n');
  console.log(L.slice(8).join('\n'));
  process.exit(fail ? 1 : 0);
})();
