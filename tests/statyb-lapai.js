// STATYB e1228: inžinerijos lapai (statyb-inzinerija.js) – visi šablonai. Tikrinama PATI PDF byla (ne programos skaičiai): iš turinio srautų ištraukiamos
// linijos ir pamatuojamos milimetrais. 5 m (10 m) atkarpa ir namo išorinių sienų plotis × aukštis popieriuje turi atitikti užrašytą mastelį ±0,1 mm.
// Taip pat: lapų rinkinys pagal aukštus, ženklų, grandinių, kontūrų ir oro kiekių sumos = modelis (N.Eng.view), trasų ilgis = kabelio ilgis sąmatoje, žyma lieka.
// node tests/statyb-lapai.js [šablonas…]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', 'app'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const BAR = '0,0.01,0.01', WALL = '0.6,0.63,0.66'; // jsPDF spalvas apvalina iki 0,01 (#010203 ir #9aa0a8)
let n = 0, bad = 0; const ok = (c, s) => { n++; if (!c) { bad++; console.log('  KLAIDA: ' + s); } };
/** PDF puslapiai: { w, h mm, seg: [{col, pts}] } – tik tiesės (m/l/re/h) su spalva, be jokios PDF bibliotekos. */
function pdfPages(buf) {
  const s = buf.toString('latin1'), obj = {}; let m; const re = /(\d+) 0 obj([\s\S]*?)endobj/g; while ((m = re.exec(s))) obj[m[1]] = m[2];
  const stream = (o) => { const a = o.indexOf('stream'), b = o.lastIndexOf('endstream'); let i = a + 6; if (o[i] === '\r') i++; if (o[i] === '\n') i++; const d = Buffer.from(o.slice(i, b), 'latin1'); return /FlateDecode/.test(o.slice(0, a)) ? zlib.inflateSync(d, { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString('latin1') : d.toString('latin1'); };
  const kids = Object.values(obj).find((o) => /\/Type \/Pages/.test(o)), ids = [...kids.match(/\/Kids \[([^\]]*)\]/)[1].matchAll(/(\d+) 0 R/g)].map((q) => q[1]), K = 25.4 / 72;
  return ids.map((id) => {
    const o = obj[id], mb = o.match(/\/MediaBox \[([^\]]*)\]/)[1].trim().split(/\s+/).map(Number), t = stream(obj[o.match(/\/Contents (\d+) 0 R/)[1]]);
    let col = '', cur = [], st = []; const seg = [];
    t.split('\n').forEach((ln) => { const q = ln.trim().split(/\s+/), op = q[q.length - 1], v = q.slice(0, -1).map(Number);
      if (op === 'RG') col = v.join(','); else if (op === 'G') col = [v[0], v[0], v[0]].join(',');
      else if (op === 'm') { if (cur.length) st.push(cur); cur = [[v[0] * K, v[1] * K]]; } else if (op === 'l') cur.push([v[0] * K, v[1] * K]);
      else if (['S', 'B', 'f', 'B*', 'f*', 'n', 's', 'b'].includes(op)) { if (cur.length) st.push(cur); st.forEach((p) => seg.push({ col, pts: p, op })); cur = []; st = []; } });
    return { w: (mb[2] - mb[0]) * K, h: (mb[3] - mb[1]) * K, seg };
  });
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
  await new Promise((r) => srv.listen(0, r));
  // 4 puslapiai lygiagrečiai – visi šablonai per ~1 min.
  const br = await chromium.launch(), errs = [];
  const open = async () => { const pg = await br.newPage({ viewport: { width: 1440, height: 900 } }); pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (c) => { if (c.type() === 'error' && !/Failed to load resource/.test(c.text())) errs.push(c.text()); });
    await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.mepPdf && N.exportPDF, null, { timeout: 60000 }); await pg.evaluate(() => N.UIStart.setVersion('builder', true)); return pg; };
  const pg = await open();
  const want = process.argv.slice(2), all = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id || t.key)), T = want.length ? want : all;
  let worst = 0, sheets = 0; const bigA4 = [];
  const queue = T.slice(), one = async (pg) => { for (let t; (t = queue.shift()); ) {
    const R = await pg.evaluate(async (t) => {
      N.App.newFromTemplate(t); const p = N.App.p, S = N.Statyb, d = N.Eng.view(p); if (!S.isBuilder(p)) return { nb: 1 };
      const b = await S.mepPdf(p); if (!b) return { none: 1, L: S.mepSheets(p).length }; const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
      const L = S.sheetsPdf.last, lvs = p.levels.map((l) => l.idx).filter((i) => p.rooms.some((r) => r.level === i && !N.isOutdoor(r) && r.pts.length >= 3));
      const B = N.Eng.board(p, d), rows = (k) => L.filter((x) => x.kind === k).flatMap((x) => x.info.tables.find((q) => /Žiniaraštis/.test(q.t)).rows).reduce((q, r) => q + parseInt(r[2], 10), 0);
      const E = d.elec.filter((q) => lvs.includes(q.level)), light = (q) => ['light', 'pendant', 'spot', 'lwall', 'light-out', 'bollard', 'strip'].includes(q.t), sw = (q) => ['switch', 'switch2', 'switchd', 'dimmer', 'pir'].includes(q.t);
      const extra = d.circuits.filter((c) => c.kind === 'light').reduce((q, c) => q + (c.extra || []).filter((x) => lvs.includes(x.level)).length, 0);
      const pt = (a, k) => a.filter((q) => q.k === 'pt' && q.t === k), sum = (a) => a.reduce((q, x) => q + x, 0), info = (k) => (L.find((x) => x.kind === k) || {}).info || {};
      // trasų ilgis = kabelio ilgis (ta pati formulė kaip modelyje: (Σ + pradžia) × atsarga) – tikrinama, kad trasa pasiekia visus grandinės taškus
      const miss = d.circuits.filter((c) => { const seen = new Set(N.Eng.circuitRoute(p, d, c).flatMap((s) => [s.a.id, s.b.id])); return c.pts.some((id) => !seen.has(id) && d.elec.some((q) => q.id === id)); }).length;
      return { b64: btoa(s), lvs: lvs.length, L: L.map((x) => ({ kind: x.kind, S: x.S, fmt: x.fmt, no: x.noScale, plan: x.info && x.info.plan, bar: x.info && x.info.bar })), nList: S.mepSheets(p).length,
        el: [rows('mep-el1'), E.filter((q) => light(q) || sw(q) || q.t === 'panel').length + extra, rows('mep-el2'), E.filter((q) => !light(q) && !sw(q)).length], miss,
        circ: [info('mep-skydas').board.list.length, d.circuits.length, B.list.length], air: [info('mep-vedschema').sup || 0, sum(pt(d.vent, 'sup').map((q) => q.q)), info('mep-vedschema').ext || 0, sum(pt(d.vent, 'ext').map((q) => q.q))],
        loops: [info('mep-sildschema').loops, sum(pt(d.heat, 'loop').map((q) => q.n)) + pt(d.heat, 'rad').length], fx: [info('mep-stovai').fixtures, pt(d.plumb, 'fix').length], flag: S.sheetKit.FLAG,
        a4: await (async () => { const J4 = await S.jsPDF(), d4 = new J4.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), r4 = S.sheetPages(d4, p, await S.pdfFont(d4), { a4: true }); return { n: r4.length, big: r4.filter((x) => x.split).map((x) => x.kind + ' 1:' + x.S), pages: d4.getNumberOfPages() - 1, split: r4.filter((x) => x.split).length, bad: r4.filter((x) => x.fmt !== 'A4' || (!x.noScale && x.S > 200) || x.rk < 0.95).length }; })() };
    }, t);
    if (R.nb || R.none) { ok(false, `${t}: ${R.nb ? 'ne statybininko versija' : 'PDF tuščias, lapų ' + R.L}`); continue; }
    const P = pdfPages(Buffer.from(R.b64, 'base64')); sheets += P.length;
    ok(P.length === R.nList && R.L.length === R.nList && R.nList === R.lvs * 5 + 4, `${t}: lapų ${P.length}, turi būti ${R.lvs} aukštai × 5 + 4 schemos`);
    const FM = { A3: [420, 297], A2: [594, 420], A1: [841, 594] };
    P.forEach((pg_, i) => { const L = R.L[i]; ok(Math.abs(pg_.w - FM[L.fmt][0]) < 0.6 && Math.abs(pg_.h - FM[L.fmt][1]) < 0.6, `${t} ${L.kind}: puslapis ${pg_.w.toFixed(1)}×${pg_.h.toFixed(1)}, užrašyta ${L.fmt}`); if (L.no) return;
      const bar = pg_.seg.find((s) => s.col === BAR), bl = bar ? Math.hypot(bar.pts[1][0] - bar.pts[0][0], bar.pts[1][1] - bar.pts[0][1]) : 0, e1 = Math.abs(bl - (L.bar * 10) / L.S);
      const W = pg_.seg.filter((s) => s.col === WALL).flatMap((s) => s.pts), xs = W.map((q) => q[0]), ys = W.map((q) => q[1]), e2 = Math.abs(Math.max(...xs) - Math.min(...xs) - (L.plan.w * 10) / L.S), e3 = Math.abs(Math.max(...ys) - Math.min(...ys) - (L.plan.h * 10) / L.S);
      worst = Math.max(worst, e1, e2, e3); ok(e1 < 0.1 && e2 < 0.1 && e3 < 0.1, `${t} ${L.kind} 1:${L.S}: liniuotė ${bl.toFixed(2)} mm (${(L.bar * 10) / L.S}), sienos skiriasi ${e2.toFixed(2)} / ${e3.toFixed(2)} mm`);
      ok([50, 100].includes(L.S), `${t} ${L.kind}: mastelis 1:${L.S}`); });
    ok(R.el[0] === R.el[1] && R.el[2] === R.el[3], `${t}: elektros žiniaraštis ${R.el.join(' / ')} (lapai / modelis)`); ok(R.miss === 0, `${t}: ${R.miss} grandinių trasa nepasiekia visų taškų`);
    ok(R.circ[0] === R.circ[1] && R.circ[1] === R.circ[2], `${t}: skydo schemoje grandinių ${R.circ.join(' / ')}`); ok(R.air[0] === R.air[1] && R.air[2] === R.air[3], `${t}: oro kiekiai ${R.air.join(' / ')}`);
    ok(R.loops[0] === R.loops[1], `${t}: šildymo kontūrų ${R.loops.join(' / ')}`); ok(R.fx[0] === R.fx[1], `${t}: prietaisų stovų schemoje ${R.fx.join(' / ')}`); ok(/Neperžiūrėta specialisto/.test(R.flag), 'žyma');
    ok(R.a4.n === R.nList && R.a4.pages === R.nList + R.a4.split && !R.a4.bad, `${t}: bendrame A4 dokumente lapų ${R.a4.n} iš ${R.nList}, blogų ${R.a4.bad}`); if (R.a4.big.length) bigA4.push(t + ' ' + R.a4.big.join(', '));
  }
  };
  await Promise.all([pg].concat(await Promise.all(Array.from({ length: Math.min(4, T.length) - 1 }, open))).map(one));
  // bendras PDF (A4): statybininko versijoje – tie patys lapai tiksliu masteliu; paprastoje versijoje jų nėra
  // namas parenkamas tas pats kiekvieną kartą (anksčiau – kuris paskutinis baigtas lygiagrečiai, todėl patikrų skaičius svyravo 1000 / 1001)
  const X = await pg.evaluate(async () => { N.App.newFromTemplate('seimos-100'); const S = N.Statyb, out = {}; out.simple = (() => { const f = S.isBuilder; S.isBuilder = () => false; const k = S.mepSheets(N.App.p).length; S.isBuilder = f; return k; })();
    const J = await S.jsPDF(), doc = new J.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), lt = await S.pdfFont(doc), r = S.sheetPages(doc, N.App.p, lt, { a4: true }); out.L = r.map((x) => [x.fmt, x.S, x.noScale, x.info.bar, x.split]); out.b = btoa(doc.output()); return out; });
  const P4 = pdfPages(Buffer.from(X.b, 'base64')).slice(1); ok(X.simple === 0, 'paprastoje versijoje lapų: ' + X.simple); ok(P4.length === X.L.length + X.L.filter((x) => x[4]).length && P4.every((q) => Math.abs(q.w - 297) < 0.6), 'A4 lapų ' + P4.length);
  // padalyto lapo antras puslapis (ženklai ir žiniaraščiai) – be plano ir be liniuotės
  const own = X.L.flatMap((x, i) => (x[4] ? [i, -1] : [i]));
  P4.forEach((q, pi) => { const i = own[pi]; if (i < 0 || X.L[i][2]) return; const b = q.seg.find((s) => s.col === BAR), l = Math.abs(b.pts[1][0] - b.pts[0][0]), w = (X.L[i][3] * 10) / X.L[i][1]; ok(Math.abs(l - w) < 0.1, `A4 1:${X.L[i][1]}: ${l.toFixed(2)} ≠ ${w}`); });
  ok(!errs.length, 'konsolės klaidos: ' + errs.slice(0, 3).join(' | '));
  if (bigA4.length) console.log('A4 dokumente netilpę žiniaraščiai (atskirame lape): ' + bigA4.join('; '));
  await br.close(); srv.close();
  console.log(`STATYB LAPAI: ${bad ? 'KLAIDA ' + bad : 'OK'} ${n - bad}/${n} (${T.length} šablonai, ${sheets} lapai, didžiausias mastelio nuokrypis PDF ${worst.toFixed(3)} mm)`); process.exit(bad ? 1 : 0);
})();
