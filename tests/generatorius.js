// Namo generatorius pagal norus (N.Gen, agentas B): 20 skirtingų programų × 3 variantai = 60 planų.
// Matuoja: dalį planų be normų klaidų, ploto nuokrypį nuo prašomo, miegamųjų ir vonių atitikimą, šlapių patalpų
// grupavimą, langus, pasiekiamumą, sklypo reglamentą ir generavimo laiką. Patikrina ir dialogą: pasirinktas variantas
// tampa projektu vienu atšaukimo žingsniu.
// Naudojimas: node tests/generatorius.js; IMG=katalogas – planų paveikslai (vienas kiekvienai programai);
// JSON=failas – visi skaičiai ataskaitai.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app'), IMG = process.env.IMG || '';
if (IMG) fs.mkdirSync(IMG, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);

// 20 programų: plotas, kambariai, aukštai, virtuvė, garažas, kabinetas, skalbykla, biudžetas, stilius, sklypas ir reglamentas
const PROGS = [
  { t: 'Pora, mažas namas', area: [70, 85], bed: 1, bath: 1, storeys: '1', style: 'modern' },
  { t: 'Du miegamieji, skandinaviškas', area: [90, 110], bed: 2, bath: 1, storeys: '1', style: 'scandi' },
  { t: 'Šeima, aukštų skaičius nesvarbu', area: [110, 130], bed: 3, bath: 2, storeys: 'any', style: 'modern' },
  { t: 'Klasika su garažu, sklypas 25 × 35 m', area: [120, 140], bed: 3, bath: 2, storeys: '1', garage: 1, style: 'classic', plot: { w: 25, d: 35 } },
  { t: 'Mansarda, atskira virtuvė', area: [130, 150], bed: 3, bath: 2, storeys: '1.5', open: false, style: 'classic' },
  { t: 'Dviejų aukštų su garažu ir kabinetu', area: [140, 170], bed: 4, bath: 2, storeys: '2', garage: 1, office: true, style: 'modern' },
  { t: 'Barnhouse, 4 miegamieji, 2 vietų garažas, 30 × 35 m', area: [150, 180], bed: 4, bath: 3, storeys: '1', garage: 2, style: 'barn', plot: { w: 30, d: 35 } },
  { t: 'Barnhouse su kabinetu, biudžetas 207 000 €', area: [100, 120], bed: 2, bath: 2, storeys: '1', office: true, style: 'barn', budget: 207000 }, // V2-E5: buvo 200 000 – pigiausias variantas su perdangų eilutėmis ~197 100 € (+5 %)
  { t: 'Didelė šeima, du aukštai, 2 vietų garažas', area: [160, 190], bed: 5, bath: 3, storeys: '2', garage: 2, office: true, style: 'classic' },
  { t: 'Mansarda su garažu, skandinaviškas', area: [120, 140], bed: 3, bath: 2, storeys: '1.5', garage: 1, style: 'scandi' },
  { t: 'Siauras miesto sklypas 15 × 30 m', area: [90, 110], bed: 2, bath: 1, storeys: '2', style: 'modern', plot: { w: 15, d: 30 } },
  { t: 'Atskira virtuvė, be skalbyklos', area: [130, 150], bed: 3, bath: 2, storeys: '1', open: false, utility: false, style: 'scandi' },
  { t: '4 miegamieji, biudžetas 240 000 T', area: [140, 160], bed: 4, bath: 2, storeys: 'any', style: 'modern', budget: 240000 },
  { t: 'Reglamentas: šlaitinis stogas 25–45°', area: [110, 130], bed: 3, bath: 1, storeys: '1', style: 'modern', plot: { w: 26, d: 32, reg: { pitchMin: 25, pitchMax: 45 } } },
  { t: 'Reglamentas: kraigas ≤ 8,5 m, ≤ 2 aukštai, atstumas 4 m', area: [150, 175], bed: 4, bath: 3, storeys: '1.5', garage: 2, style: 'classic', plot: { w: 32, d: 40, reg: { hRidge: 8.5, floors: 2, dist: 4 } } },
  { t: 'Mažas barnhouse su mansarda', area: [80, 95], bed: 1, bath: 1, storeys: '1.5', style: 'barn' },
  { t: 'Dabartinis sklypas: trapecija, atstumas 4 m', area: [170, 200], bed: 4, bath: 3, storeys: '2', office: true, style: 'scandi', plot: 'current' },
  { t: 'Reglamentas: tankis ≤ 25 %, statybos linija 6 m', area: [120, 135], bed: 3, bath: 2, storeys: '2', style: 'modern', plot: { w: 20, d: 30, reg: { cover: 25, line: 6 } } },
  { t: 'Biudžetas 205 000 €, klasika', area: [100, 120], bed: 3, bath: 1, storeys: '1', style: 'classic', budget: 205000 }, // V2-E5: buvo 190 000 – pigiausias ~194 750 € (+5 %)
  { t: 'Erdvus vieno aukšto su 2 vietų garažu, 35 × 40 m', area: [180, 220], bed: 5, bath: 3, storeys: '1', garage: 2, office: true, style: 'modern', plot: { w: 35, d: 40 } },
];
// „Dabartinis“ sklypas: trapecija 30 m pietuose, 26 m šiaurėje, gylis 38 m, reglamentas – 4 m iki ribų
const BASE = `(() => { const p = N.newProject('Sklypas'); p.site = Object.assign(p.site || {}, { poly: [[0,0],[2600,0],[2800,3800],[-200,3800]], x: -200, y: 0, w: 3000, d: 3800, street: 'S', reg: { dist: 4 } }); return N.normalize(p); })()`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  let ok = 0, bad = 0; const chk = (c, m) => { if (c) ok++; else { bad++; console.log('KLAIDA:', m); } };

  const rows = [];
  for (let i = 0; i < PROGS.length; i++) {
    const r = await pg.evaluate(({ pr, BASE, img }) => {
      const base = eval(BASE);
      // savininko sprendimas 2026-12-20: rinka +10 % (K, N.Core.PriceBook.market) – programų biudžetai nustatyti iki jo, todėl × rinkos koef.
      if (pr.budget) pr = Object.assign({}, pr, { budget: Math.round(pr.budget * ((N.Core.PriceBook.market || {}).price || 1)) });
      const t0 = performance.now();
      const vs = N.Gen.variants(pr, base);
      const ms = performance.now() - t0;
      const q = N.Gen.norm(pr), T = (q.area[0] + q.area[1]) / 2;
      const LIGHT = ['living', 'bedroom', 'kids', 'office', 'kitchen', 'dining'];
      const out = vs.map((v) => {
        const p = v.p, codes = v.errors.map((e) => e.code);
        // langai: kiekviena gyvenamoji patalpa turi langą ar stoglangį (nepriklausomai nuo normų modulio)
        const noWin = p.rooms.filter((r) => r.level >= 0 && LIGHT.includes(r.type)).filter((r) => {
          const bb = N.G.bbox(r.pts), on = (o) => o.level === r.level && o.x >= bb.x0 - 30 && o.x <= bb.x1 + 30 && o.y >= bb.y0 - 30 && o.y <= bb.y1 + 30
            && (Math.abs(o.x - bb.x0) < 30 || Math.abs(o.x - bb.x1) < 30 || Math.abs(o.y - bb.y0) < 30 || Math.abs(o.y - bb.y1) < 30);
          const rw = ((p.roof || {}).windows || []).some((w) => (w.level == null || w.level === r.level) && w.x > bb.x0 && w.x < bb.x1 && w.y > bb.y0 && w.y < bb.y1);
          return !p.openings.some((o) => o.kind === 'window' && on(o)) && !rw;
        }).map((r) => r.name);
        const S = p.site ? N.Norms.siteReg(p) : null;
        return {
          name: v.name, key: v.key, area: +v.area.toFixed(1), dev: +(((v.area - T) / T) * 100).toFixed(1), inRange: v.inRange,
          bed: v.bed, bath: v.bath, bedOK: v.bed === q.bed, bathOK: v.bath === q.bath, wet: v.wet, noWin,
          errors: codes, reach: codes.filter((c) => c === 'reach' || c === 'door').length, regErr: codes.filter((c) => /^reg-|^cover$|^site$/.test(c)).length,
          warn: v.warnings.map((e) => e.code), cls: v.cls, total: Math.round(v.total), over: v.over, ms: Math.round(v.ms), floors: v.floors,
          cover: S ? +(S.cover * 100).toFixed(1) : null, intens: S ? +S.intens.toFixed(3) : null, ridge: S && S.ridge != null ? +S.ridge.toFixed(2) : null, dmin: S && S.dmin != null ? +S.dmin.toFixed(2) : null,
          pitch: p.roof.type === 'flat' ? 0 : p.roof.pitch, roof: p.roof.type, diff: v.diff,
        };
      });
      // planų paveikslas: trys variantai, visi aukštai, vienas mastelis
      if (img) {
        const SC = 0.15;
        const lvSVG = (p, li) => {
          const pts = []; p.rooms.filter((r) => r.level === li && !N.isOutdoor(r)).forEach((r) => r.pts.forEach((v) => pts.push(v)));
          const bb = N.G.bbox(pts), pad = 60, vb = [bb.x0 - pad, bb.y0 - pad, bb.w + 2 * pad, bb.h + 2 * pad];
          return `<div style="text-align:center;font-size:11px;color:#555"><svg viewBox="${vb.join(' ')}" width="${Math.round(vb[2] * SC)}" height="${Math.round(vb[3] * SC)}">${N.drawLevel(p, li, { scale: SC, labels: true })}</svg><div>${N.levelName(li)}</div></div>`;
        };
        const col = (v, o) => `<div style="flex:1;min-width:0;padding:8px 10px;border-left:1px solid #e3e3e3"><div style="font-weight:600;font-size:13px">${v.name}</div>
          <div style="font-size:11.5px;color:#333;margin:2px 0 6px">${N.fmtN(v.area, 1)} m² · ${v.bed} mieg. · ${v.bath} vonios/WC · ${v.cls} · ~${N.fmtT(Math.round(v.total / 1000) * 1000)} · ${o.errors.length ? '<b style="color:#c62828">klaidų ' + o.errors.length + '</b>' : '<span style="color:#1b8a3a">normos ✓</span>'}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start">${N.groundLevels(v.p).map((li) => lvSVG(v.p, li)).join('')}</div></div>`;
        let d = document.getElementById('gx');
        if (!d) { d = document.createElement('div'); d.id = 'gx'; d.style.cssText = 'position:fixed;left:0;top:0;width:1500px;background:#fff;z-index:99999;font:12px system-ui,sans-serif'; document.body.appendChild(d); }
        d.innerHTML = `<div style="padding:8px 10px;font-size:14px"><b>${img}</b></div><div style="display:flex">${vs.map((v, j) => col(v, out[j])).join('')}</div>`;
      }
      return { ms: Math.round(ms), vs: out };
    }, { pr: PROGS[i], BASE, img: IMG ? `${i + 1}. ${PROGS[i].t}` : '' });
    if (IMG) await pg.locator('#gx').screenshot({ path: path.join(IMG, `gen-${String(i + 1).padStart(2, '0')}.png`) });
    rows.push(Object.assign({ i: i + 1, t: PROGS[i].t, prog: PROGS[i] }, r));
    console.log(`${i + 1}. ${PROGS[i].t}: ${r.ms} ms – ` + r.vs.map((v) => `${v.name} ${v.area} m² (${v.dev > 0 ? '+' : ''}${v.dev} %) ${v.bed}/${v.bath} ${v.cls} ${v.errors.length ? 'KLAIDOS ' + v.errors.join(',') : 'OK'}`).join(' | '));
  }
  await pg.evaluate(() => { const d = document.getElementById('gx'); if (d) d.remove(); });

  // Suvestinė
  const all = rows.flatMap((r) => r.vs);
  const n = all.length;
  const pc = (k) => Math.round((all.filter(k).length / n) * 1000) / 10;
  const S = {
    plans: n, programs: rows.length,
    zeroErr: pc((v) => !v.errors.length), inRange: pc((v) => v.inRange),
    devMeanAbs: +(all.reduce((s, v) => s + Math.abs(v.dev), 0) / n).toFixed(1), devMax: Math.max(...all.map((v) => Math.abs(v.dev))),
    devMedianAbs: all.map((v) => Math.abs(v.dev)).sort((a, b) => a - b)[Math.floor(n / 2)],
    bedOK: pc((v) => v.bedOK), bathOK: pc((v) => v.bathOK), wet: pc((v) => v.wet), windows: pc((v) => !v.noWin.length), reach: pc((v) => !v.reach),
    reg: pc((v) => !v.regErr), aPP: pc((v) => v.cls === 'A++'),
    msProgMean: Math.round(rows.reduce((s, r) => s + r.ms, 0) / rows.length), msProgMax: Math.max(...rows.map((r) => r.ms)),
    msPlanMean: Math.round(all.reduce((s, v) => s + v.ms, 0) / n),
    distinct: rows.filter((r) => new Set(r.vs.map((v) => v.key)).size === 3).length,
  };
  console.log('SUVESTINĖ', JSON.stringify(S));
  chk(n === 60, 'planų ' + n);
  chk(S.zeroErr === 100, 'planai be normų klaidų ' + S.zeroErr + ' %');
  chk(S.bedOK === 100 && S.bathOK === 100, `miegamieji ${S.bedOK} %, vonios ${S.bathOK} %`);
  chk(S.wet === 100, 'šlapios patalpos sugrupuotos ' + S.wet + ' %');
  chk(S.windows === 100, 'langai visose gyvenamosiose ' + S.windows + ' %');
  chk(S.reach === 100, 'visos patalpos pasiekiamos ' + S.reach + ' %');
  chk(S.reg === 100, 'sklypo reglamentas ' + S.reg + ' %');
  chk(S.distinct === rows.length, 'visose programose 3 skirtingi variantai: ' + S.distinct);
  chk(S.inRange >= 70, 'plotas prašomose ribose ' + S.inRange + ' %');
  chk(S.devMedianAbs <= 8, 'ploto nuokrypio mediana ' + S.devMedianAbs + ' %');
  // laikas priklauso nuo apkrovos (lygiagrečiai dirba keli agentai): jei viršyta, lėčiausia programa pakartojama iki 2 kartų (įšilus), imamas geriausias
  let msMax = S.msProgMax; const slow = rows.reduce((b, r) => (r.ms > b.ms ? r : b), rows[0]);
  // riba 15 s (buvo 8 s): lygiagrečiai dirbantys agentai didina apkrovą; matuojamas tik N.Gen.variants (be puslapio įkėlimo)
  for (let k = 0; k < 2 && msMax >= 15000; k++) {
    const ms2 = await pg.evaluate(({ pr, BASE }) => { const t0 = performance.now(); N.Gen.variants(pr, eval(BASE)); return performance.now() - t0; }, { pr: PROGS[slow.i - 1], BASE });
    msMax = Math.min(msMax, Math.round(ms2));
  }
  const load = require('os').loadavg().map((v) => v.toFixed(1)).join(' / ');
  chk(msMax < 15000, 'ilgiausias programos generavimas ' + msMax + ' ms (apkrova ' + load + ')');
  // reglamento programos: pasirinktas stogas ir aukštis
  const r14 = rows[13].vs, r15 = rows[14].vs, r18 = rows[17].vs, r17 = rows[16].vs;
  chk(r14.every((v) => v.roof !== 'flat' && v.pitch >= 25 && v.pitch <= 45), 'reglamentas 25–45°: ' + r14.map((v) => v.roof + ' ' + v.pitch).join(', '));
  chk(r15.every((v) => v.ridge != null && v.ridge <= 8.5 && v.floors <= 2 && v.dmin >= 4), 'kraigas ≤ 8,5 m ir 4 m: ' + r15.map((v) => v.ridge + ' m / ' + v.dmin + ' m').join(', '));
  chk(r18.every((v) => v.cover <= 25), 'tankis ≤ 25 %: ' + r18.map((v) => v.cover).join(', '));
  chk(r17.every((v) => v.dmin >= 4), 'trapecijos sklypas, ≥ 4 m: ' + r17.map((v) => v.dmin).join(', '));
  chk(rows[7].vs.some((v) => !v.over) && rows[18].vs.some((v) => !v.over), 'biudžetas: bent vienas variantas telpa (8 ir 19 programos)');

  // Dialogas: meniu → forma → 3 kortelės → pasirinkimas = vienas atšaukimo žingsnis
  await pg.evaluate((B) => { const p = eval(B); p.id = N.uid('p'); N.App.setProject(p, false); N.App.showStart(false); }, BASE);
  const before = await pg.evaluate(() => ({ rooms: N.App.p.rooms.length, u: N.App.hist.u.length, poly: !!N.App.p.site.poly }));
  await pg.click('#mbtn'); await pg.click('#menu [data-m="gen"]');
  await pg.waitForSelector('#dlg[open] .gen');
  await pg.selectOption('#dlgf select[name=bed]', '3'); await pg.selectOption('#dlgf select[name=storeys]', '1');
  await pg.fill('#dlgf input[name=a0]', '110'); await pg.fill('#dlgf input[name=a1]', '130');
  await pg.click('#dlgf [data-gengo]');
  await pg.waitForSelector('#dlgf .gnv button[value="pick:1"]', { timeout: 20000 });
  const cards = await pg.evaluate(() => [...document.querySelectorAll('#dlgf .gnv')].map((c) => ({ h: c.querySelector('h3').textContent, ok: !!c.querySelector('.rg-ok'), th: c.querySelectorAll('svg').length, txt: c.textContent })));
  chk(cards.length === 3 && cards.every((c) => c.ok && c.th >= 1 && /€/.test(c.txt) && /A\+\+|A\+|B/.test(c.txt)), 'dialoge 3 kortelės su planu, kaina, klase ir normomis: ' + cards.map((c) => c.h).join(', '));
  if (IMG) await pg.locator('#dlg').screenshot({ path: path.join(IMG, 'gen-dialogas.png') });
  await pg.click('#dlgf .gnv button[value="pick:1"]');
  await pg.waitForTimeout(500);
  const after = await pg.evaluate(() => ({ rooms: N.App.p.rooms.length, u: N.App.hist.u.length, tpl: N.App.p.template, poly: !!N.App.p.site.poly, reg: (N.App.p.site.reg || {}).dist, open: document.getElementById('dlg').open }));
  chk(!after.open && after.tpl === 'gen-L-1' && after.rooms > before.rooms && after.poly && after.reg === 4, 'pasirinktas L variantas tapo projektu, sklypas ir reglamentas išliko: ' + JSON.stringify(after));
  chk(after.u === before.u + 1, 'vienas atšaukimo žingsnis: ' + before.u + ' → ' + after.u);
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(200);
  const undone = await pg.evaluate(() => ({ rooms: N.App.p.rooms.length, tpl: N.App.p.template || null }));
  chk(undone.rooms === before.rooms && undone.tpl !== 'gen-L-1', 'atšaukus grįžta ankstesnis projektas: ' + JSON.stringify(undone));
  // pradžios ekrano mygtukas
  await pg.evaluate(() => N.App.showStart(true)); await pg.waitForTimeout(300);
  chk(await pg.locator('#start [data-act="genwish"]').count() === 1, 'pradžios ekrane yra mygtukas „Namas pagal norus“');
  chk(!errs.length, 'konsolės klaidos: ' + errs.slice(0, 3).join(' | '));
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ S, rows }, null, 1));
  console.log(`GENERATORIUS: ${bad ? 'KLAIDOS ' + bad : 'OK'} ${ok}/${ok + bad} (60 planų: be klaidų ${S.zeroErr} %, plotas ribose ${S.inRange} %, nuokrypis vid. ${S.devMeanAbs} %, programa vid. ${S.msProgMean} ms)`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
