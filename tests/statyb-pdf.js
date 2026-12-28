/* STATYBININKAS: bendras PDF – naujoko radiniai R21, R23, R24 (docs/etapas/RADINIAI-0835.md).
   R21 paprastoje versijoje PDF dialogas pirmiausia siūlo trumpą kliento PDF, statybininko – pilną paketą;
   R23 joks lapo tekstas nelipa ant poraštės ir neišeina už lapo (pilnas PDF, abi versijos, A4 ir A3);
   R24 šabloninio namo mazguose nėra raudonų įspėjimų dėl nuostolio, kuris jau įskaičiuotas į atitinkančią energinę klasę
       (o namui, kuris A++ nepasiekia, įspėjimas lieka).
   Paleidimas: node tests/statyb-pdf.js [šablonas,šablonas…]   (KADRAI=<katalogas> – įrašo PDF failus) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.APP_ROOT || path.join(__dirname, '..', 'app');
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  KRINTA: ' + m); } };
(async () => {
  const srv = http.createServer((q, s) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
  }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.pdfPages && N.exportPDF && N.pdfDialog && N.Details && N.PDFPreview !== null, null, { timeout: 60000 });
  await pg.evaluate(() => { N._pdfFast = true; N.App.newFromTemplate('seimos-100'); });

  // ---- R21
  const dlg = async (ver, stored, pick, val) => pg.evaluate(async ([ver, stored, pick, val]) => {
    N.UIStart.setVersion(ver, true);
    if (stored) localStorage.setItem('pdfOpts', JSON.stringify(stored)); else if (stored === null) localStorage.removeItem('pdfOpts');
    const pr = N.pdfDialog(N.App);
    const bs = [...document.querySelectorAll('#pdf-kind button')], on = bs.find((x) => x.classList.contains('on'));
    const shown = on.dataset.k, first = bs[0].dataset.k, secs = getComputedStyle(document.querySelector('#pdf-secs-f')).display !== 'none', n = bs.length;
    if (pick) document.querySelector(`#pdf-kind [data-k="${pick}"]`).click();
    document.querySelector('#dlg').close(val || 'ok');
    const r = await pr;
    return { shown, first, secs, n, kind: r && r.kind };
  }, [ver, stored, pick, val]);
  const old = { format: 'a4', kind: 'full' }; // taip įrašydavo ankstesnė numatytoji parinktis
  let r = await dlg('simple', null); t(r.shown === 'client' && r.first === 'client' && !r.secs && r.kind === 'client' && r.n === 3, 'R21 paprasta, pirmą kartą: ' + JSON.stringify(r));
  r = await dlg('simple', old); t(r.shown === 'client' && r.kind === 'client', 'R21 paprasta su sena įsiminta „full“: ' + JSON.stringify(r));
  r = await dlg('builder', null); t(r.shown === 'full' && r.secs && r.kind === 'full', 'R21 statybininko, pirmą kartą: ' + JSON.stringify(r));
  r = await dlg('simple', undefined); t(r.shown === 'client', 'R21 paprasta po statybininko versijos: ' + JSON.stringify(r));
  r = await dlg('simple', undefined, 'full'); t(r.kind === 'full', 'R21 paprastoje pilną paketą vis dar galima pasirinkti: ' + JSON.stringify(r));
  r = await dlg('builder', undefined); t(r.shown === 'full', 'R21 statybininko po paprastos: ' + JSON.stringify(r));

  // ---- R24
  const w = await pg.evaluate(() => {
    const res = [];
    const red = (o) => JSON.stringify(o, (k, v) => (typeof v === 'function' ? undefined : v)).includes('#d4351c');
    for (const T of N.TEMPLATES) {
      let p; try { p = T.make ? T.make() : (N.App.newFromTemplate(T.id), N.App.p); } catch (e) { N.App.newFromTemplate(T.id); p = N.App.p; }
      const e = N.Norms.energy(p); if (!e) continue;
      for (const k of N.Details.list(p)) {
        const K = N.Drawings.kinds.det, bd = K.build(p, k, 10), no = K.notes(p, k, bd.info);
        res.push({ id: T.id, k, pass: !!e.passA, psi: N.Norms.U.psiFound[e.found.id], fnd: e.found.id, warn: no.filter((x) => x.startsWith('⚠')), red: red(bd.out), txt: no.join(' ') });
      }
    }
    return res;
  });
  const okH = w.filter((x) => x.pass && (x.k === 'found' || x.k === 'door'));
  console.log('R24: mazgų ' + w.length + ', namų ' + new Set(w.map((x) => x.id)).size + ', raudonų žymų brėžinyje ' + w.filter((x) => x.red).length + ', „⚠“ eilučių ' + w.filter((x) => x.warn.length).length + ' (iš jų A++ namuose ties pamatu ir durimis: ' + okH.filter((x) => x.warn.length || x.red).length + ')');
  [...new Set(w.filter((x) => x.warn.length).map((x) => x.k + ' | ' + x.fnd + ' | ' + x.pass + ' | ' + x.warn[0]))].forEach((x) => console.log('   ' + x));
  t(okH.length > 10, 'R24 per mažai patikrintų mazgų: ' + okH.length);
  okH.forEach((x) => t(!x.warn.length && !x.red, `R24 ${x.id} / ${x.k}: raudonas įspėjimas A++ name – ${x.warn[0] || 'žyma brėžinyje'}`));

  // tas pats namas be pakankamo šiltinimo (A++ nepasiekia) – raudonas įspėjimas privalo likti
  const w2 = await pg.evaluate(() => {
    N.App.newFromTemplate('seimos-100'); const p = N.App.p;
    Object.assign(p.exterior, { insWall: 5, insRoof: 10, insFloor: 5 }); p._rev = (p._rev || 0) + 1;
    const e = N.Norms.energy(p), K = N.Drawings.kinds.det;
    return { pass: !!e.passA, cls: e.cls, n: ['found', 'door'].map((k) => { const bd = K.build(p, k, 10); return K.notes(p, k, bd.info).some((x) => x.startsWith('⚠')) && JSON.stringify(bd.out).includes('#d4351c'); }) };
  });
  t(!w2.pass && w2.n.every(Boolean), 'R24 neatitinkančiam namui įspėjimas dingo: ' + JSON.stringify(w2));
  console.log('R24: neapšiltintas namas (' + w2.cls + ') – įspėjimai liko: ' + JSON.stringify(w2.n));

  // ---- R23
  const ids = (process.argv[2] || 'seimos-100,su-garazu-180,su-rusiu').split(',');
  for (const id of ids) for (const [ver, format] of [['simple', 'a4'], ['builder', 'a4'], ['builder', 'a3']]) {
    const o = await pg.evaluate(async ([id, ver, format, keep]) => {
      N.UIStart.setVersion(ver, true); N.App.newFromTemplate(id);
      const blob = await N.exportPDF(N.App.p, null, { kind: 'full', galerija: false, format });
      if (!window.pdfjsLib) await N.App.loadScript('vendor/pdf.min.js', () => window.pdfjsLib);
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
      const u8 = new Uint8Array(await blob.arrayBuffer());
      let s64 = ''; if (keep) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); s64 = btoa(s); }
      const d = await pdfjsLib.getDocument({ data: u8 }).promise, bad = [], mm = 25.4 / 72, noLt = [];
      for (let i = 2; i <= d.numPages; i++) {
        const P = await d.getPage(i), [, , pw, ph] = P.view, big = pw * mm > 300, tc = await P.getTextContent();
        const lineY = 9, foot = 5; // poraštės linija ir tekstas mm nuo apačios (export.js)
        for (const it of tc.items) {
          if (!it.str.trim()) continue;
          if (/\b(Rozete|sviestuvas|pasiulymas|nuotekio|Grandines|Saltas|Karstas|sildymo|Silumos|Ivadas|sroves|dumu)\b/.test(it.str)) noLt.push(i + ': ' + it.str.slice(0, 50));
          const [a, b2, , , x, y] = it.transform, yb = y * mm, x0 = x * mm, hor = Math.abs(b2) < 0.01 * Math.abs(a);
          const x1 = hor ? (x + it.width) * mm : x0, up = hor ? 0 : it.width * mm * Math.sign(b2);
          const isFoot = Math.abs(yb - foot) < 0.06;
          const lo = Math.min(yb, yb + up);
          if (!isFoot && lo < lineY + 0.3) bad.push({ i, y: +lo.toFixed(1), s: it.str.slice(0, 60), w: 'poraštė' });
          else if (x0 < 3 || x1 > pw * mm - 3 || Math.max(yb, yb + up) > ph * mm - 3) bad.push({ i, x0: +x0.toFixed(1), x1: +x1.toFixed(1), y: +yb.toFixed(1), s: it.str.slice(0, 60), w: 'už lapo' });
        }
      }
      return { n: d.numPages, bad, s64, noLt };
    }, [id, ver, format, !!process.env.KADRAI]);
    if (o.s64) fs.writeFileSync(path.join(process.env.KADRAI, `${id}-${ver}-${format}.pdf`), Buffer.from(o.s64, 'base64'));
    console.log(`R23: ${id} ${ver} ${format}: ${o.n} psl., tekstų ant poraštės ar už lapo ${o.bad.length}`);
    o.bad.slice(0, 14).forEach((x) => console.log('   ' + JSON.stringify(x)));
    t(!o.noLt.length, `${id} ${ver} ${format}: tekstai be lietuviškų raidžių: ${o.noLt.slice(0, 4).join(' | ')}`);
    t(!o.bad.length, `R23 ${id} ${ver} ${format}: ${o.bad.length} tekstų ant poraštės ar už lapo`);
  }
  t(!errs.length, 'puslapio klaidos: ' + errs.slice(0, 3).join(' | '));
  console.log((bad ? 'KRINTA' : 'OK') + ': statyb-pdf ' + ok + '/' + (ok + bad));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
