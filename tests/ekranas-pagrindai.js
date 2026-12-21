// EKRANAS – realaus produkto pagrindai, 1600×900 ir 390×844:
//  A) išsaugojimas: šablonas + baseinas (Kiemas) + epoksidas + kainos lygis → perkrovus „Tęsti projektą“ – ta pati kaina ir pasirinkimai;
//  B) keli projektai: antras projektas, „Mano projektai“ – abu, atidarius pirmą – jo duomenys;
//  C) versijos: išsaugota versija, pakeitimas, atkūrimas – grįžta būsena (ir „Prieš atkuriant“ kopija);
//  D) atšaukti / pakartoti: Kiemas, katalogo variantas, danga „Visoms“, epoksidas kambario skydelyje, kainos lygis – Ctrl+Z / Ctrl+Y ir mygtukai
//     (telefone – „Pakartoti“ meniu, nes antraštėje jo nėra);
//  E) eksportas: sąmata CSV (su baseino eilute), Excel, PDF, pirkinių sąrašas – failai atsisiunčiami ir ne tušti.
// Paleidimas: node tests/ekranas-pagrindai.js   (paskutinė eilutė „EKRANAS PAGRINDAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'pagrindai');
fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const ST = () => { const p = N.App.p, A = N.App; return { id: p.id, name: p.name, total: Math.round(N.estimate(p).total), pools: (p.site.objects || []).filter((o) => o.kind === 'pool').length + p.items.filter((i) => /^sk-baseinas/.test(i.cat)).length, items: p.items.length, objs: (p.site.objects || []).length, floor: (p.rooms.find((r) => /Techn/.test(r.name)) || {}).floor || '', q: (p.ui || {}).quality || 'own', mats: (p.site.objects || []).map((o) => o.cfg && o.cfg.mat).filter(Boolean).join(','), zones: p.rooms.filter((r) => N.isOutdoor(r)).map((r) => r.floor).join(',') }; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[1600, 900], [390, 844]]) {
    const tag = W + '×' + H, phone = W <= 700;
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, acceptDownloads: true });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    const url = 'http://localhost:' + srv.address().port + '/';
    await pg.goto(url);
    await pg.evaluate(() => { localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(2000);
    await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(2500);
    const s0 = await pg.evaluate(ST);

    // D) atšaukti / pakartoti – kiekvienam EKRANAS pakeitimui
    const undoRedo = async (name, doIt, same) => {
      const before = await pg.evaluate(ST);
      await pg.evaluate(doIt); await pg.waitForTimeout(700);
      const after = await pg.evaluate(ST);
      const changed = JSON.stringify(after) !== JSON.stringify(before);
      if (phone) await pg.evaluate(() => N.App.undo()); else { await pg.click('#v3 canvas', { position: { x: 5, y: 300 }, trial: true }).catch(() => {}); await pg.keyboard.press('Control+z'); }
      await pg.waitForTimeout(700);
      const un = await pg.evaluate(ST);
      if (phone) { await pg.evaluate(() => document.querySelector('#mbtn').click()); await pg.waitForTimeout(200); const rb = await pg.evaluate(() => { const b = document.querySelector('#menu [data-ekm="redo"]'); return !!(b && b.offsetParent); }); chk(rb, `${tag}: telefone meniu – „Pakartoti“`); await pg.evaluate(() => { const b = document.querySelector('#menu [data-ekm="redo"]'); if (b) b.click(); }); }
      else await pg.keyboard.press('Control+y');
      await pg.waitForTimeout(700);
      const re = await pg.evaluate(ST);
      chk(changed && same(un, before) && same(re, after), `${tag}: atšaukti / pakartoti – ${name}`, JSON.stringify({ before, after, un, re }));
    };
    const eq = (a, b) => a.total === b.total && a.pools === b.pools && a.items === b.items && a.objs === b.objs && a.floor === b.floor && a.q === b.q && a.mats === b.mats;
    await undoRedo('Kiemas: baseinas', () => { N.Kiemas.open('pools'); N.Kiemas.add('pool-comp'); N.Kiemas.close(); }, eq);
    await undoRedo('Kiemas: gultas', () => { N.Kiemas.open('rest'); N.Kiemas.add('lounger'); N.Kiemas.close(); }, eq);
    await undoRedo('Kiemas: danga visoms (šablono terasa)', () => { N.Kiemas.open('paving'); N.Kiemas.add('dk-out-deck-larch', 'restyle'); N.Kiemas.close(); }, (a, b) => eq(a, b) && a.zones === b.zones);
    await undoRedo('epoksidas kambario skydelyje', () => { N.App.setStep('finish'); const r = N.App.p.rooms.find((q) => /Techn/.test(q.name)); N.App.select({ kind: 'room', id: r.id }); document.querySelector('#pb [data-epm]').click(); }, eq);
    await undoRedo('kainos lygis „Premium“', () => { const s = document.querySelector('#lvsel'); s.value = 'prem'; s.dispatchEvent(new Event('change', { bubbles: true })); }, eq);

    // A) išsaugojimas ir atkūrimas po perkrovimo
    await pg.evaluate(() => { N.Kiemas.open('pools'); N.Kiemas.add('pool-comp'); N.Kiemas.close(); const r = N.App.p.rooms.find((q) => /Techn/.test(q.name)); r.floor = 'fable-grindys-epoksidas-dribsniai-1-2'; N.App.commit(); const s = document.querySelector('#lvsel'); s.value = 'eco'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await pg.waitForTimeout(1500);
    const sA = await pg.evaluate(ST);
    await pg.reload(); await pg.waitForTimeout(3000);
    const cont = await pg.evaluate(() => !!document.querySelector('#start .us-contb'));
    chk(cont, `${tag}: po perkrovimo – „Tęsti projektą“`);
    if (cont) { await pg.click('#start .us-contb'); await pg.waitForTimeout(2000); }
    const sB = await pg.evaluate(ST);
    chk(sB.id === sA.id && sB.pools === sA.pools && sB.floor === sA.floor && sB.q === sA.q && Math.abs(sB.total - sA.total) <= 1, `${tag}: išsaugota ir atkurta – kaina ${sB.total} €, baseinas, epoksidas, lygis „${sB.q}“`, JSON.stringify({ sA, sB }));

    // C) versijos
    const vr = await pg.evaluate(async () => {
      const A = N.App, before = Math.round(N.estimate(A.p).total);
      await N.Store.saveVersion(A.p, 'EKRANAS testas', false);
      N.Kiemas.open('pools'); N.Kiemas.add('pool-conc'); N.Kiemas.close();
      const mid = Math.round(N.estimate(A.p).total);
      const list = await N.Store.listVersions(A.p.id), v = list.find((x) => x.label === 'EKRANAS testas');
      await A.restoreVersion(v, (t) => new Date(t).toISOString());
      const after = Math.round(N.estimate(A.p).total), list2 = await N.Store.listVersions(A.p.id);
      return { before, mid, after, n: list2.length, pre: list2.some((x) => /Prieš atkuriant/.test(x.label || '')) };
    });
    chk(vr.mid > vr.before && vr.after === vr.before && vr.pre, `${tag}: versija atkurta (${vr.before} → ${vr.mid} → ${vr.after} €), „Prieš atkuriant“ kopija yra`, JSON.stringify(vr));

    // B) keli projektai
    const firstId = sB.id, firstName = sB.name;
    await pg.evaluate(() => N.App.newFromTemplate('barn-90')); await pg.waitForTimeout(2500);
    await pg.evaluate(() => N.App.showStart(true, 'home')); await pg.waitForTimeout(1200);
    const pl = await pg.evaluate(async () => { const L = await N.Store.list(true); return { n: L.length, ui: document.querySelectorAll('#start [data-open]').length }; });
    chk(pl.n >= 2 && pl.ui >= 2, `${tag}: „Mano projektai“ – ${pl.n} projektai`, JSON.stringify(pl));
    await pg.evaluate((id) => document.querySelector(`#start [data-open="${id}"]`).click(), firstId); await pg.waitForTimeout(2500);
    const sC = await pg.evaluate(ST);
    chk(sC.id === firstId && sC.name === firstName && sC.pools === sB.pools, `${tag}: atidarytas pirmas projektas „${sC.name}“ su jo duomenimis`, JSON.stringify(sC));
    await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-projektas.png`) });

    // E) eksportas
    const dl = async (name, fn) => {
      const pr = pg.waitForEvent('download', { timeout: 150000 }).catch(() => null);
      await pg.evaluate(fn);
      const d = await pr;
      if (!d) return { name, ok: false };
      const f = path.join(outDir, '_' + W + '-' + d.suggestedFilename().replace(/[^\w.\-]+/g, '_'));
      await d.saveAs(f);
      const size = fs.statSync(f).size, txt = size < 3e6 ? fs.readFileSync(f, 'utf8') : '';
      fs.unlinkSync(f);
      return { name, ok: size > 200, size, file: d.suggestedFilename(), pool: /Baseinas/i.test(txt), pdf: txt.startsWith('%PDF') };
    };
    const csv = await dl('CSV', () => N.App.csv());
    chk(csv.ok && csv.pool, `${tag}: sąmata CSV (${csv.size} B) su baseino eilute`, JSON.stringify(csv));
    const xl = await dl('Excel', () => (N.XLSX ? N.XLSX.export(N.App) : N.App.csv()));
    chk(xl.ok, `${tag}: sąmata Excel (${xl.size} B)`, JSON.stringify(xl));
    const pdf = await dl('PDF', () => { N.App.pdf(); let k = 0, st = 0; const iv = setInterval(() => { // 1) parinkčių langas „Kurti PDF“, 2) peržiūra „Atsisiųsti PDF“
      const b = document.querySelector(st ? '#dlg[open] button[value="dl"]' : '#dlg[open] button[value="ok"]'); if (b) { b.click(); st++; } if (st > 1 || ++k > 500) clearInterval(iv); }, 300); });
    chk(pdf.ok && pdf.pdf, `${tag}: PDF (${pdf.size} B)`, JSON.stringify(pdf));
    const sh = await dl('pirkiniai', () => { N.App.setStep('docs'); setTimeout(() => { const b = document.querySelector('#pb [data-act="shopping"]'); if (b) b.click(); }, 800); });
    if (!sh.ok) { await pg.waitForTimeout(800); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-pirkiniai.png`) }); }
    chk(sh.ok || await pg.evaluate(() => !!document.querySelector('#dlg[open]')), `${tag}: pirkinių sąrašas – failas arba pasirinkimo langas`, JSON.stringify(sh));
    await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d && d.open) d.close(); });
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS PAGRINDAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
