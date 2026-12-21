/* Kainų pokalbio 2026-12-14 prielaidos kaip parametrai: APL-ZEM-01 ≈ 16,5 €/m³, PER-03 ≈ 42 €/m², laikinas šildymas tik šildymo
   sezono mėnesiais (schedule-data temporaryHeating.heatMonths), medžiagų brangimas = medžiagos × metinis indeksas × pusė trukmės
   (priceDrift.annualPct); pagrindų tekstuose – „≈“ ir „prielaida“. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.APP_ROOT || path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0; const chk = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m); } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  const r = await pg.evaluate(() => {
    const D = N.SCHEDULE_DATA, hm = D.seasonRules.temporaryHeating.heatMonths.value, ann = D.priceDrift.annualPct.value / 100;
    const out = { apl: N.PRICES['APL-ZEM-01'], per3: N.PRICES['PER-03'], hm, ann, rows: [] };
    ['seimos-100', 'mansarda-130', 'vila-220', 'cabin-40', 'su-rusiu'].forEach((id) => {
      N.App.newFromTemplate(id); const p = N.App.p;
      const est = N.estimate(p), L = est.lines.filter((l) => l.stage === 'extras');
      const base = N.estimate(p, { extras: false });
      const ctx = N.Schedule.prepare(p, base, {});
      const x = N.Schedule.simulate(p, base, new Date(2026, 11, 13).getTime(), { ctx, events: false }).detail;
      // šildymo dienos – tik šildymo mėnesiais
      let offSeason = 0;
      const cal = x.cal; // kalendorius
      // kiekviena GRF-SIL eilutė: etapo heat dienos > 0 → patikrinama, kad bent viena jo diena šildymo mėnesį (sezonas)
      const sumDrift = L.filter((l) => l.id === 'GRF-BRA').reduce((s, l) => s + l.t, 0);
      const expDrift = x.stages.reduce((s, st) => s + st.base * ctx.matShare, 0) * ctx.drift * (x.finish / 365) / 2;
      const heat = L.filter((l) => l.id === 'GRF-SIL').reduce((s, l) => s + l.t, 0);
      const txt = L.filter((l) => /GRF-(SIL|BRA)/.test(l.id)).every((l) => /≈/.test(l.b.f) && /prielaida/.test(l.b.f));
      // šildymo sezono patikra: perskaičiuojama su tuščiu sezonu – šildymas turi dingti
      const keep = D.seasonRules.temporaryHeating.heatMonths.value; D.seasonRules.temporaryHeating.heatMonths.value = [6];
      const ctx2 = N.Schedule.prepare(p, base, {}); const x2 = N.Schedule.simulate(p, base, new Date(2026, 11, 13).getTime(), { ctx: ctx2, events: false }).detail;
      D.seasonRules.temporaryHeating.heatMonths.value = keep;
      out.rows.push({ id, heat: Math.round(heat), drift: Math.round(sumDrift), expDrift: Math.round(expDrift), years: +(x.finish / 365).toFixed(2), txt, heatDaysJuneOnly: x2.heatDays, heatDays: x.heatDays, matTotal: Math.round(base.totalM || 0) });
    });
    // APL-ZEM-01 eilutė sąmatoje naudoja naują kainą
    N.App.newFromTemplate('su-rusiu'); const l = N.estimate(N.App.p).lines.find((q) => q.id === 'APL-ZEM-01');
    out.aplLine = l ? { qty: l.qty, unit: +(l.t / l.qty).toFixed(2) } : null;
    return out;
  });
  console.log(JSON.stringify(r.rows));
  chk(r.apl.m + r.apl.d === 16.5 && r.apl.src === 'est', `APL-ZEM-01 = ${r.apl.m + r.apl.d} €/m³ (≈ 16,5, prielaida)`);
  chk(r.per3.m + r.per3.d === 42 && r.per3.src === 'est', `PER-03 = ${r.per3.m + r.per3.d} €/m² (≈ 42, prielaida)`);
  chk(JSON.stringify(r.hm) === '[10,11,12,1,2,3,4]' && r.ann > 0.019 && r.ann < 0.051, `parametrai: šildymo mėnesiai ${r.hm.join(',')}, metinis indeksas ${(r.ann * 100).toFixed(1)} % (2–5 %)`);
  chk(r.rows.every((o) => Math.abs(o.drift - o.expDrift) <= 2), 'brangimas = medžiagos × metinis indeksas × pusė trukmės (±2 €): ' + r.rows.map((o) => `${o.id} ${o.drift}/${o.expDrift} (${o.years} m.)`).join('; '));
  chk(r.rows.filter((o) => o.years <= 1.25).every((o) => o.drift >= 800 && o.drift <= 3500), 'brangimas vidutiniams namams (≤ 1,25 m.) ~1 000–3 000 €');
  chk(r.rows.every((o) => o.heatDaysJuneOnly <= o.heatDays && (o.heatDays === 0 || o.heatDaysJuneOnly < o.heatDays)), 'šildymas skaičiuojamas tik šildymo sezono mėnesiais (sezoną pakeitus į birželį – dienų mažiau / 0): ' + r.rows.map((o) => `${o.id} ${o.heatDays}→${o.heatDaysJuneOnly}`).join('; '));
  chk(r.rows.every((o) => o.txt), 'GRF-SIL / GRF-BRA pagrinduose „≈“ ir „prielaida“');
  chk(r.aplLine && Math.abs(r.aplLine.unit - 16.5 * 1.1) < 0.6, `APL-ZEM-01 sąmatos eilutė (su-rusiu): ${r.aplLine && r.aplLine.qty} m³ × ${r.aplLine && r.aplLine.unit} €`);
  chk(!errs.length, 'puslapio klaidų nėra ' + errs.slice(0, 2).join(' | '));
  console.log(`KAINŲ PRIELAIDOS: ${ok} ✓, ${bad} ✗`);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
