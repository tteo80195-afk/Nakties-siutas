/* ARCHITEKTURA-v2 E1 invariantas (agentas S2, T42–T75 radiniai): trūkstama kaina niekada tyliai neišmeta elemento iš sąmatos.
   1) 29 šablonai: kiekvienas daiktas su kainos kodu, kiekviena vidaus patalpa ir kiekviena anga duoda bent vieną sąmatos eilutę
      (b.el), Σ eilučių = suma, visų eilučių kiekis > 0 ir suma baigtinė; trūkstamų kainų eilučių skaičius parodomas;
   2) projektas su netikru kodu (daiktas FAKE-99, grindų danga FAKE-98): eilutės lieka su kiekiu, 0 €, src 'missing';
      suma = projekto suma be tų kainų (niekas neišmetama ir neišgalvojama); sąmatos skydelyje – „Trūksta kainos: X – kiekis Y“;
      GRK-06 (N.PriceUnc.summary) – nepatikrintų ir trūkstamų sąraše; statybininko PDF prielaidose; XLSX – „TRŪKSTA KAINOS“.
   Paleidimas: node tests/kaina-nedingsta.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const norm = (s) => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ');
(async () => {
  // statinė patikra: kiekvienas sąmatos eilučių kūrėjas naudoja PriceBook.missing (estimate.js add, core/takeoff-items.js, renovacija.js)
  const src = (f) => fs.readFileSync(path.join(root, 'js', f), 'utf8');
  const makers = ['estimate.js', 'core/takeoff-items.js', 'renovacija.js'];
  chk(makers.every((f) => /PriceBook\.missing\(/.test(src(f))) && !/const pr = N\.PRICES\[id\];\s*if \(!pr/.test(src('renovacija.js')), 'eilučių kūrėjai (estimate.js, takeoff-items.js, renovacija.js) – trūkstama kaina → PriceBook.missing, ne return', makers);
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1000);
  await pg.waitForFunction(() => window.N && N.App && N.Core && N.Core.PriceBook && N.PriceUnc, null, { timeout: 30000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });

  const T = await pg.evaluate(() => N.TEMPLATES.map((tp) => {
    const p = N.normalize(tp.build()), e = N.estimate(p), U = Object.assign({ recup: true, heat: 'INZ-02' }, p.utilities || {});
    const has = (k, id) => e.lines.some((l) => l.b && (l.b.el || []).some((x) => x.k === k && x.id === id));
    const ELE = { 'ELE-02': 1, 'ELE-03': 1, 'ELE-04': 1 };
    const items = p.items.filter((it) => { const c = N.ITEMS[it.cat]; return c && c.price && !c.stairs && !ELE[c.price] && !(it.cat === 'recup' && U.recup) && !(it.cat === 'heatpump-in' && (!U.heat || U.heat === 'INZ-02' || U.heat === 'INZ-31')); });
    const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
    const ops = [];
    N.groundLevels(p).concat(p.levels.map((l) => l.idx).filter((i) => i < 0)).forEach((i) => { try { N.levelGeom(p, i).openings.forEach((x) => { if (N.Core.openingLines(x.o).length) ops.push(x.o.id); }); } catch (er) {} });
    const sum = e.lines.reduce((a, l) => a + l.t, 0);
    return {
      id: tp.id, n: e.lines.length, missing: e.lines.filter((l) => l.src === 'missing').map((l) => l.id + ' ' + l.name),
      itemsBad: items.filter((it) => !has('item', it.id)).map((it) => it.cat), roomsBad: rooms.filter((r) => !has('room', r.id)).map((r) => r.name), opsBad: [...new Set(ops)].filter((id) => !has('opening', id)),
      nItems: items.length, nRooms: rooms.length, nOps: new Set(ops).size,
      sumOk: Math.abs(sum - e.total) < 1e-6, qtyOk: e.lines.every((l) => l.qty > 0 && isFinite(l.t)),
    };
  }));
  const bad = T.filter((x) => x.itemsBad.length || x.roomsBad.length || x.opsBad.length || !x.sumOk || !x.qtyOk);
  chk(T.length === 29 && !bad.length, `29 šablonai: kiekvienas daiktas (${T.reduce((a, x) => a + x.nItems, 0)}), patalpa (${T.reduce((a, x) => a + x.nRooms, 0)}) ir anga (${T.reduce((a, x) => a + x.nOps, 0)}) – su sąmatos eilute; Σ eilučių = suma`, bad.slice(0, 3));
  const miss = T.filter((x) => x.missing.length);
  console.log(`  trūkstamų kainų eilutės šablonuose: ${miss.length ? miss.map((x) => x.id + ': ' + x.missing.join(', ')).join(' | ') : 'nėra'}`);

  // netikras kodas
  const F = await pg.evaluate(async () => {
    const A = N.App;
    A.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 500));
    const p = A.p, room = p.rooms.find((r) => !N.isOutdoor(r) && r.pts.length >= 3 && r.type === 'bedroom') || p.rooms.find((r) => !N.isOutdoor(r) && r.pts.length >= 3);
    const e0 = N.estimate(p);
    N.ITEMS['vk-fake'] = { name: 'Bandomasis baldas', grp: 'Svetainė', w: 100, d: 50, h: 80, price: 'FAKE-99', sym: 'box', hidden: true };
    N.MAT['vk-fake-floor'] = Object.assign({}, N.MAT[room.floor] || Object.values(N.MAT).find((m) => m.price), { id: 'vk-fake-floor', name: 'Bandomoji grindų danga', short: 'Bandomoji', price: 'FAKE-98' });
    const cx = room.pts.reduce((a, q) => a + q[0], 0) / room.pts.length, cy = room.pts.reduce((a, q) => a + q[1], 0) / room.pts.length;
    const oldFloorLines = e0.lines.filter((l) => l.stage === 'interior' && l.b && (l.b.el || []).some((x) => x.k === 'room' && x.id === room.id) && N.MAT[room.floor || ''] && l.id === N.MAT[room.floor].price);
    const oldFloor = oldFloorLines.reduce((a, l) => a + l.t, 0);
    room.floor = 'vk-fake-floor';
    p.items.push({ id: 'vk-fake-it', cat: 'vk-fake', level: room.level, x: cx, y: cy, rot: 0 });
    p._rev++;
    const e = N.estimate(p);
    const fk = e.lines.filter((l) => /^FAKE-/.test(l.id));
    const U = N.PriceUnc.summary(e);
    A.setStep('cost'); A.normsOpen = false; A.renderPanel();
    const warn = [...document.querySelectorAll('#pb .pmiss')].map((x) => x.textContent);
    const S = N.Price.summary(p);
    // statybininko PDF (vidinė kalkuliacija) – prielaidų lapas; XLSX
    const P = N.Pro, save = JSON.stringify(P.s);
    P.s.on = true; P.s.markup = 10; p._rev++;
    const b64 = async (blob) => { const ab = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < ab.length; i += 8192) s += String.fromCharCode.apply(null, ab.subarray(i, i + 8192)); return btoa(s); };
    N._pdfFast = true;
    let pdf = null;
    try { pdf = await b64(await N.exportPDF(p, null, { kind: 'full', offer: 'cost', planai: false, samata: true, normos: false, galerija: false, apdaila: false, fasadai: false, pjuviai: false, mazgai: false, isklotines: false, inzinerija: false })); } catch (er) { pdf = 'ERR ' + er.message; } finally { N._pdfFast = false; }
    const xl = new TextDecoder().decode(N.XLSX.build(p));
    P.s = JSON.parse(save); p._rev++;
    // atstatoma
    p.items = p.items.filter((it) => it.id !== 'vk-fake-it'); delete N.ITEMS['vk-fake']; delete N.MAT['vk-fake-floor'];
    return {
      fk: fk.map((l) => ({ id: l.id, qty: l.qty, t: l.t, src: l.src, name: l.name, unit: l.unit })), area: N.roomNetArea(p, room),
      total0: e0.subtotal, total: e.subtotal, oldFloor, sumOk: Math.abs(e.lines.reduce((a, l) => a + l.t, 0) - e.total) < 1e-6,
      unc: U.missing.map((l) => l.id), uncUn: U.unchecked.filter((x) => x.st === 'missing').length, warn, uncText: N.Price.uncText(S), pdf, xl: /TRŪKSTA KAINOS/.test(xl),
    };
  });
  const it = F.fk.find((l) => l.id === 'FAKE-99'), fl = F.fk.find((l) => l.id === 'FAKE-98');
  chk(it && it.qty === 1 && it.t === 0 && it.src === 'missing' && fl && Math.abs(fl.qty - F.area) < 0.11 && fl.t === 0 && fl.src === 'missing', `netikras kodas: eilutės lieka – FAKE-99 ${it && it.qty} ${it && it.unit}, FAKE-98 ${fl && fl.qty} m² (patalpa ${F.area.toFixed(1)} m²), 0 €, src „missing“`, F.fk);
  chk(F.sumOk && Math.abs(F.total - (F.total0 - F.oldFloor)) < 0.01, `suma = Σ eilučių; sąmata be priedų = ankstesnė be pakeistos grindų dangos kainos (${Math.round(F.total0)} − ${Math.round(F.oldFloor)} = ${Math.round(F.total)}) – niekas neišmetama ir neišgalvojama`);
  chk(F.warn.length === 2 && F.warn.some((w) => /Trūksta kainos: Bandomasis baldas – kiekis 1 vnt/.test(norm(w))) && F.warn.some((w) => /Trūksta kainos: Bandomoji grindų danga.* – kiekis 14,\d/.test(norm(w))), 'sąmatos skydelyje – „Trūksta kainos: X – kiekis Y“', F.warn);
  chk(F.unc.includes('FAKE-99') && F.unc.includes('FAKE-98') && F.uncUn === 2 && /Trūksta kainų: 2 eil\./.test(F.uncText), 'GRK-06: trūkstamos kainos – nepatikrintų sąraše ir neapibrėžtumo tekste', F.uncText);
  let txt = '';
  if (!/^ERR/.test(F.pdf)) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kn-')); fs.writeFileSync(path.join(d, 'a.pdf'), Buffer.from(F.pdf, 'base64')); txt = norm(execFileSync('pdftotext', [path.join(d, 'a.pdf'), '-'], { encoding: 'utf8' })); }
  const sec = txt.slice(txt.indexOf('Prielaidų ir nepatikrintų kainų sąrašas'));
  chk(/FAKE-99/.test(sec) && /FAKE-98/.test(sec) && /Trūksta kainos: Bandomasis baldas – kiekis 1 vnt/.test(sec), 'statybininko PDF – prielaidų lape trūkstamos kainos su kiekiu', /^ERR/.test(F.pdf) ? F.pdf : sec.slice(0, 160));
  chk(F.xl, 'XLSX – eilutės kainos šaltinis „TRŪKSTA KAINOS (0 €)“');
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `KAINA NEDINGSTA: OK ${out.length}/${out.length}` : `KAINA NEDINGSTA: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
