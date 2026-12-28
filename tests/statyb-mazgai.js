/* STATYB e1228: MAZGŲ BRĖŽINIAI (statyb-dokumentai.js, DR.kinds.mz). Kiekvieno sluoksnio storis matuojamas iš nubraižyto daugiakampio ir lyginamas su
   konstrukcijų redaktoriaus sluoksniu; U lape = U vienoje tiesoje (N.Statyb.facts); mastelis – iš PATIES PDF failo linijų (50 cm atkarpa); sluoksnių sąrašas – iš PDF teksto.
   29 šablonai + 12 konstrukcijų variantų (karkasas, CLT, plytos, plokštė, poliai, kiti stogai, rūsio sienos) + rankinis sluoksnio pakeitimas. node tests/statyb-mazgai.js (listen(0)) */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', 'app'), BAR = '0,0.01,0.01', TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mz-'));
let n = 0, bad = 0, sheets = 0, lays = 0, maxd = 0; const ok = (c, s, x) => { n++; if (!c) { bad++; console.log('  KLAIDA: ' + s, x === undefined ? '' : JSON.stringify(x)); } };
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
const srv = http.createServer((q, s) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); });
const VAR = [['seimos-100', 'wall', 'karkasas'], ['seimos-100', 'wall', 'clt'], ['seimos-100', 'wall', 'plytos'], ['kubas-160', 'wall', 'akyt'], ['seimos-100', 'wall', 'monolitas'], ['seimos-100', 'found', 'plokste'], ['seimos-100', 'found', 'poliniai'], ['seimos-100', 'roof', 'slaitinis-pir'], ['su-rusiu', 'base', 'blokai-xps'], ['su-rusiu', 'base', 'balta-vonia'], ['su-rusiu', 'slab', 'medine'], ['seimos-100', 'roof', '+50']];
srv.listen(0, async () => {
  const b = await chromium.launch(), errs = [];
  const open = async () => { const pg = await b.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.mzPdf && N.Statyb.facts, null, { timeout: 60000 }); await pg.evaluate(() => N.UIStart.setVersion('builder', true)); return pg; };
  const pages = await Promise.all([0, 1, 2, 3].map(open)), ids = await pages[0].evaluate(() => N.TEMPLATES.map((t) => t.id)), Q = ids.map((t) => [t]).concat(VAR);
  await Promise.all(pages.map(async (pg) => { let v; while ((v = Q.shift())) {
    const nm = v.join(' / ');
    const R = await pg.evaluate(async ([t, kind, pr]) => {
      N.App.newFromTemplate(t); const p = N.App.p, S = N.Statyb;
      if (pr === '+50') { const g = JSON.parse(JSON.stringify(S.get(p, kind).layers)); g.find((l) => l.main).t += 50; S.set(p, kind, g); p._rev = (p._rev || 0) + 1; } else if (kind) { S.applyPreset(p, kind, pr); p._rev = (p._rev || 0) + 1; }
      const sum = {}; S.summary(p).forEach((c) => { sum[c.kind] = { U: c.U, preset: c.preset, rows: c.rows.map((r) => ({ name: r.name, t: r.t, kind: r.kind })) }; });
      const L = S.mzSheets(p).map((s) => { const r = N.Drawings.kinds.mz.build(p, s.arg, 10); return { arg: s.arg, mz: r.info.mz, U: r.info.U, txt: r.out.a.filter((e) => e.t === 'tx').map((e) => e.s), nan: r.out.a.some((e) => (e.pts || [[e.x, e.y]]).some((q) => !isFinite(q[0]) || !isFinite(q[1]))) }; });
      const bl = await S.mzPdf(p), last = S.sheetsPdf.last, u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8000) s += String.fromCharCode(...u.subarray(i, i + 8000));
      // tie patys mazgai bendrame A4 dokumente (anksčiau lango ir dalies karnizų lapai ten tyliai dingdavo – netilpdavo užrašai)
      const J = await S.jsPDF(), d4 = new J.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), r4 = S.sheetPages(d4, p, await S.pdfFont(d4), { a4: true, list: S.mzSheets(p) }), a4 = { L: r4.map((x) => [x.num, x.S, x.fmt]), b: btoa(d4.output()) };
      return { sum, L, a4, last: last.map((x) => [x.num, x.S]), facts: S.facts(p).map((f) => [f.key, f.val]), pdf: btoa(s) };
    }, v);
    const F = Object.fromEntries(R.facts), base = !!R.sum.base; if (v[1] && v[2] !== '+50') ok(R.sum[v[1]].preset === v[2], `${nm}: variantas pritaikytas`, R.sum[v[1]].preset);
    ok(R.L.length === (base ? 4 : 3), `${nm}: lapų ${R.L.length}`); sheets += R.L.length;
    const NEED = { cokolis: ['wall', 'floor', 'found'], langas: ['wall'], karnizas: ['wall', 'roof'], rusys: ['wall', 'base', 'slab', 'floor'] };
    R.L.forEach((s) => { ok(!s.nan && !s.txt.some((x) => /undefined|NaN|null|—/.test(x)), `${nm} ${s.arg}: be tuščių dydžių`, s.txt.filter((x) => /undefined|NaN|null|—/.test(x)));
      NEED[s.arg].forEach((k) => R.sum[k].rows.forEach((r, i) => { const M = s.mz.filter((m) => m.k === k && m.i === i); if (k === 'found' && i === 0 && R.sum.found.preset === 'plokste') return; // plokštė braižoma kaip grindų sluoksnis
        ok(M.length >= 1, `${nm} ${s.arg}: nenubraižyta ${k} ${i + 1}. ${r.name}`);
        M.forEach((m) => { lays++; if (r.kind === 'mem') return; const [A, B, , D] = m.q, l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, d = Math.abs((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0])) / l * 10; maxd = Math.max(maxd, Math.abs(d - r.t)); ok(Math.abs(d - r.t) < 0.01 && l > 0.5, `${nm} ${s.arg}: ${r.name} storis ${d.toFixed(2)} ≠ ${r.t}`); }); }));
      const T = { wall: 'u-wall', floor: 'u-floor', roof: 'u-roof', base: 'u-base', baseFloor: 'u-baseFloor' };
      Object.keys(s.U).forEach((k) => { const w = s.U[k].toFixed(3).replace('.', ','); ok(s.txt.some((x) => x.includes('U = ' + w)), `${nm} ${s.arg}: lape nėra U ${k} ${w}`); if (T[k] && F[T[k]] != null) ok(w === F[T[k]].toFixed(3).replace('.', ','), `${nm} ${s.arg}: U ${k} ≠ pagrindiniai skaičiai`, [w, F[T[k]]]); }); });
    const f = path.join(TMP, nm.replace(/\W/g, '_') + '.pdf'), buf = Buffer.from(R.pdf, 'base64'); fs.writeFileSync(f, buf); const P = pdfPages(buf), tx = execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' }).replace(/\s+/g, ' ');
    ok(P.length === R.L.length, `${nm}: PDF lapų`, P.length); P.forEach((q, i) => { const bar = q.seg.find((x) => x.col === BAR), l = bar ? Math.hypot(bar.pts[1][0] - bar.pts[0][0], bar.pts[1][1] - bar.pts[0][1]) : 0, w = 500 / R.last[i][1]; ok(Math.abs(l - w) < 0.1, `${nm} ${R.last[i][0]}: 50 cm popieriuje ${l.toFixed(2)} mm ≠ ${w.toFixed(2)}`); });
    const Q4 = pdfPages(Buffer.from(R.a4.b, 'base64')).slice(1); ok(R.a4.L.length === R.L.length && Q4.length === R.L.length && R.a4.L.every((x) => x[2] === 'A4' && x[1] <= 40), `${nm}: A4 dokumente mazgų ${R.a4.L.length} iš ${R.L.length}`, R.a4.L);
    Q4.forEach((q, i) => { const bar = q.seg.find((x) => x.col === BAR), l = bar ? Math.hypot(bar.pts[1][0] - bar.pts[0][0], bar.pts[1][1] - bar.pts[0][1]) : 0, w = 500 / R.a4.L[i][1]; ok(Math.abs(l - w) < 0.1, `${nm} A4 ${R.a4.L[i][0]}: 50 cm popieriuje ${l.toFixed(2)} mm ≠ ${w.toFixed(2)}`); });
    ok(/Neperžiūrėta specialisto/.test(tx), `${nm}: žyma PDF`); ['wall', 'floor', 'roof', 'found'].forEach((k) => R.sum[k].rows.forEach((r) => ok(tx.includes(r.name.replace(/λ/g, 'lambda').replace(/\s+/g, ' ')), `${nm}: PDF tekste nėra „${r.name}“`)));
  } }));
  // langas programoje: mygtukai ir peržiūra
  const U = await pages[0].evaluate(async () => { N.App.newFromTemplate('su-rusiu'); N.Statyb.open(N.App, 'docs'); await new Promise((r) => setTimeout(r, 400)); const q = () => [...document.querySelectorAll('.statyb [data-sx="sheet"][data-g="mz"]')], a = q().length; q()[3].click(); await new Promise((r) => setTimeout(r, 500)); const o = { a, on: (q().find((x) => x.classList.contains('on')) || {}).textContent, svg: /Drenažo vamzdis/.test(document.querySelector('.statyb').textContent) }; document.getElementById('dlg').close('ok'); return o; });
  ok(U.a === 4 && U.on === 'MZ-4' && U.svg, 'skirtuke „Dokumentai“ – 4 mazgai, paspaudus rodomas rūsio mazgas', U); ok(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(bad ? `STATYB MAZGAI: KLAIDA ${bad} iš ${n}` : `STATYB MAZGAI: OK ${n}/${n} (${ids.length} šablonai + ${VAR.length} variantų, ${sheets} lapų, ${lays} sluoksnių, didžiausias storio nuokrypis ${maxd.toFixed(3)} mm)`); process.exit(bad ? 1 : 0);
});
