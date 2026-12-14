/* GRK-09: 3 SINTETINIAI kadastro (NTR) žemės sklypo planai bandymams – tikrų NTR planų repozitorijoje nėra (asmens duomenys),
   todėl jie sugeneruoti pagal tipinį išrašo plano išdėstymą: sklypo riba su numeruotais ribos taškais, kraštinių ilgiai,
   gretimų sklypų ribos ir kadastro numeriai (sąlyginiai), gatvė, ploto užrašas, specialiųjų sąlygų zonos punktyras,
   koordinačių lentelė LKS-94, šiaurės rodyklė, mastelis ir mastelio liniuotė. Visuose – žyma „SINTETINIS PAVYZDYS“.
     ntr-1.pdf – vektorinis PDF (A4, M 1:500), 4 kampai, juoda riba;
     ntr-2.jpg – telefono nuotrauka (A4, M 1:500, ~180 dpi, netolygus apšvietimas, triukšmas, suliejimas), 6 kampai (L forma), raudona riba;
     ntr-3.jpg – skenuotas (A4, M 1:1000, 300 dpi, pilkas popierius, JPEG), 5 kampai.
   Tiesa (LKS-94 koordinatės, mastelis, popieriaus padėtis) – tests/objs/ntr/ntr-tiesa.json.
   Paleidimas: node tests/ntr-planai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = path.join(__dirname, 'objs', 'ntr');
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);

const PLANS = [
  { id: 'ntr-1', file: 'ntr-1.pdf', kind: 'pdf', S: 500, color: '#111111', street: 2, kad: '0000/0001:101', pts: [[6061200.00, 581200.00], [6061238.45, 581203.12], [6061235.90, 581234.70], [6061197.30, 581229.85]] },
  { id: 'ntr-2', file: 'ntr-2.jpg', kind: 'photo', S: 500, dpi: 180, color: '#c8102e', street: 0, kad: '0000/0002:202', pts: [[6054010.00, 498500.00], [6054046.20, 498501.40], [6054045.10, 498524.80], [6054030.50, 498524.30], [6054029.80, 498541.60], [6054008.90, 498540.70]] },
  { id: 'ntr-3', file: 'ntr-3.jpg', kind: 'scan', S: 1000, dpi: 300, color: '#151515', street: 3, kad: '0000/0003:303', pts: [[6172300.00, 455100.00], [6172352.40, 455112.30], [6172345.80, 455165.10], [6172301.20, 455170.60], [6172288.70, 455138.20]] },
];

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.waitForTimeout(800);
  const truth = [];
  for (const P of PLANS) {
    const r = await pg.evaluate(async (P) => {
      // ---- plano elementai popieriaus mm (A4 stačias 210 × 297) ----
      const Wmm = 210, Hmm = 297, k = 1000 / P.S; // m → mm
      const X = P.pts.map((q) => q[0]), Y = P.pts.map((q) => q[1]);
      const xMax = Math.max(...X), yMin = Math.min(...Y), yMax = Math.max(...Y), xMin = Math.min(...X);
      const wmm = (yMax - yMin) * k, hmm = (xMax - xMin) * k;
      const ox = (Wmm - wmm) / 2, oy = 62 + (120 - hmm) / 2;
      const M = (q) => [ox + (q[1] - yMin) * k, oy + (xMax - q[0]) * k];
      const pm = P.pts.map(M);
      const E = [];
      const L = (a, b, w, col, dash) => E.push({ t: 'l', a, b, w, col: col || '#111', dash });
      const T = (x, y, s, h, o) => E.push(Object.assign({ t: 't', x, y, s, h, al: 'left' }, o || {}));
      const C = (x, y, r, w) => E.push({ t: 'c', x, y, r, w });
      // antraštė
      T(105, 16, 'ŽEMĖS SKLYPO PLANAS (NTR IŠRAŠO PRIEDAS)', 4.2, { al: 'center', b: true });
      T(105, 22, 'SINTETINIS PAVYZDYS – NE TIKRI DUOMENYS', 3, { al: 'center', col: '#a00' });
      T(18, 32, 'Kadastro Nr. ' + P.kad + ' (sąlyginis)', 3);
      T(18, 37.5, 'Koordinačių sistema LKS-94, aukščių – LAS-07', 2.6);
      T(18, 43, 'Mastelis M 1:' + P.S, 3, { b: true });
      // centroidas ir plotas
      let A = 0, cx = 0, cy = 0;
      pm.forEach((p, i) => { const q = pm[(i + 1) % pm.length], f = p[0] * q[1] - q[0] * p[1]; A += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f; });
      cx /= 3 * A; cy /= 3 * A;
      let Am = 0; P.pts.forEach((p, i) => { const q = P.pts[(i + 1) % P.pts.length]; Am += p[1] * q[0] - q[1] * p[0]; });
      Am = Math.abs(Am) / 2;
      const ccw = A < 0; // y žemyn
      // gretimų sklypų ribos – nuo kampų į išorę
      pm.forEach((p, i) => {
        const prev = pm[(i - 1 + pm.length) % pm.length], next = pm[(i + 1) % pm.length];
        const u1 = [p[0] - prev[0], p[1] - prev[1]], u2 = [p[0] - next[0], p[1] - next[1]];
        const n1 = Math.hypot(...u1), n2 = Math.hypot(...u2);
        const cr = (p[0] - prev[0]) * (next[1] - p[1]) - (p[1] - prev[1]) * (next[0] - p[0]), sg = cr * A > 0 ? 1 : -1; // įgaubtame kampe – į kitą pusę
        const d = [sg * (u1[0] / n1 + u2[0] / n2), sg * (u1[1] / n1 + u2[1] / n2)], nd = Math.hypot(...d) || 1;
        const ext = 22 + (i % 2) * 8;
        L([p[0] + (d[0] / nd) * 1.2, p[1] + (d[1] / nd) * 1.2], [p[0] + (d[0] / nd) * ext, p[1] + (d[1] / nd) * ext], 0.18);
      });
      // gatvė
      { const a = pm[P.street], b2 = pm[(P.street + 1) % pm.length], len = Math.hypot(b2[0] - a[0], b2[1] - a[1]);
        let n = [-(b2[1] - a[1]) / len, (b2[0] - a[0]) / len];
        if ((a[0] + n[0] * 5 - cx) * n[0] + (a[1] + n[1] * 5 - cy) * n[1] < 0) n = [-n[0], -n[1]];
        const u = [(b2[0] - a[0]) / len, (b2[1] - a[1]) / len];
        for (const off of [5, 17]) L([a[0] + n[0] * off - u[0] * 15, a[1] + n[1] * off - u[1] * 15], [b2[0] + n[0] * off + u[0] * 15, b2[1] + n[1] * off + u[1] * 15], 0.25);
        const m = [(a[0] + b2[0]) / 2 + n[0] * 11, (a[1] + b2[1]) / 2 + n[1] * 11];
        let rs = -Math.atan2(u[1], u[0]) * 180 / Math.PI; if (rs > 90) rs -= 180; if (rs < -90) rs += 180;
        T(m[0], m[1] + 1, 'Gatvė', 2.8, { al: 'center', it: true, rot: rs });
      }
      // gretimų sklypų numeriai
      pm.forEach((p, i) => { if (i === P.street) return; const q = pm[(i + 1) % pm.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; const d = [m[0] - cx, m[1] - cy], nd = Math.hypot(...d); T(m[0] + (d[0] / nd) * 16, m[1] + (d[1] / nd) * 16, P.kad.replace(/:\d+$/, ':' + (400 + i)), 2.2, { al: 'center', col: '#444' }); });
      // specialiųjų sąlygų zonos riba (punktyras per sklypą, galai nesiekia ribos)
      { const a = pm[0], c = pm[2], s0 = 0.18, s1 = 0.82; L([a[0] + (c[0] - a[0]) * s0 + 6, a[1] + (c[1] - a[1]) * s0 - 3], [a[0] + (c[0] - a[0]) * s1 + 6, a[1] + (c[1] - a[1]) * s1 - 3], 0.2, '#333', [2, 1.4]); }
      // sklypo riba ir taškai
      pm.forEach((p, i) => L(p, pm[(i + 1) % pm.length], P.S === 1000 ? 0.45 : 0.55, P.color));
      pm.forEach((p, i) => {
        C(p[0], p[1], 0.7, 0.25);
        const prev = pm[(i - 1 + pm.length) % pm.length], next = pm[(i + 1) % pm.length];
        const u1 = [p[0] - prev[0], p[1] - prev[1]], u2 = [p[0] - next[0], p[1] - next[1]], n1 = Math.hypot(...u1), n2 = Math.hypot(...u2);
        const cr = (p[0] - prev[0]) * (next[1] - p[1]) - (p[1] - prev[1]) * (next[0] - p[0]), sg = cr * A > 0 ? 1 : -1; // įgaubtame kampe – į kitą pusę
        const d = [sg * (u1[0] / n1 + u2[0] / n2), sg * (u1[1] / n1 + u2[1] / n2)], nd = Math.hypot(...d) || 1;
        T(p[0] + (d[0] / nd) * 4.2, p[1] + (d[1] / nd) * 4.2 + 1.1, String(i + 1), 3, { al: 'center', b: true });
      });
      // kraštinių ilgiai (už ribos)
      const lens = P.pts.map((p, i) => { const q = P.pts[(i + 1) % P.pts.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
      pm.forEach((p, i) => {
        const q = pm[(i + 1) % pm.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        let n = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len]; if ((m[0] + n[0] - cx) * n[0] + (m[1] + n[1] - cy) * n[1] < 0) n = [-n[0], -n[1]];
        let rot = -Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI; if (rot > 90) rot -= 180; if (rot < -90) rot += 180;
        T(m[0] + n[0] * 2.6, m[1] + n[1] * 2.6 + 0.9, lens[i].toFixed(2).replace('.', ','), 2.5, { al: 'center', rot });
      });
      // ploto užrašas (sklypo viduje, atokiau nuo ribų)
      T(cx, cy - 2, 'Plotas ' + (Am / 10000).toFixed(4).replace('.', ',') + ' ha', 2.8, { al: 'center', b: true });
      // šiaurės rodyklė
      L([186, 70], [186, 52], 0.35); L([186, 52], [183.5, 58], 0.35); L([186, 52], [188.5, 58], 0.35); T(186, 49, 'Š', 3.4, { al: 'center', b: true });
      // mastelio liniuotė 20 m
      { const len = 20 * k; L([18, 192], [18 + len, 192], 0.4); [0, 0.5, 1].forEach((f) => { L([18 + len * f, 190.5], [18 + len * f, 193.5], 0.3); T(18 + len * f, 189, String(20 * f) + (f === 1 ? ' m' : ''), 2.2, { al: 'center' }); }); }
      // koordinačių lentelė
      let ty = 206; T(18, ty, 'Ribos taškų koordinatės (LKS-94), m', 3, { b: true }); ty += 6;
      T(20, ty, 'Nr.', 2.6, { b: true }); T(40, ty, 'X', 2.6, { b: true }); T(80, ty, 'Y', 2.6, { b: true }); T(120, ty, 'Kraštinė', 2.6, { b: true }); T(150, ty, 'Ilgis, m', 2.6, { b: true }); ty += 1.6; L([18, ty], [175, ty], 0.25); ty += 4.4;
      P.pts.forEach((p, i) => { T(20, ty, String(i + 1), 2.6); T(40, ty, p[0].toFixed(2), 2.6); T(80, ty, p[1].toFixed(2), 2.6); T(120, ty, `${i + 1}–${((i + 1) % P.pts.length) + 1}`, 2.6); T(150, ty, lens[i].toFixed(2), 2.6); ty += 5; });
      T(18, 285, 'Sklypo plotas ' + (Am / 10000).toFixed(4).replace('.', ',') + ' ha. Planas sudarytas bandymams; kadastro numeriai ir koordinatės sąlyginiai.', 2.2, { col: '#555' });

      // ---- atvaizdavimas ----
      const drawCanvas = (ctx, s) => {
        ctx.lineCap = 'round';
        for (const e of E) {
          if (e.t === 'l') { ctx.strokeStyle = e.col; ctx.lineWidth = e.w * s; ctx.setLineDash(e.dash ? e.dash.map((v) => v * s) : []); ctx.beginPath(); ctx.moveTo(e.a[0] * s, e.a[1] * s); ctx.lineTo(e.b[0] * s, e.b[1] * s); ctx.stroke(); }
          else if (e.t === 'c') { ctx.setLineDash([]); ctx.strokeStyle = '#111'; ctx.lineWidth = e.w * s; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x * s, e.y * s, e.r * s, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); }
          else { ctx.save(); ctx.translate(e.x * s, e.y * s); if (e.rot) ctx.rotate((-e.rot * Math.PI) / 180); ctx.fillStyle = e.col || '#111'; ctx.font = `${e.it ? 'italic ' : ''}${e.b ? 'bold ' : ''}${(e.h * s).toFixed(1)}px Arial`; ctx.textAlign = e.al; ctx.fillText(e.s, 0, 0); ctx.restore(); }
        }
      };
      if (P.kind === 'pdf') {
        const L2 = N._pdfLib; await L2.loadPdf();
        const f = await L2.loadFont();
        const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
        doc.addFileToVFS('WS.ttf', f.reg); doc.addFont('WS.ttf', 'WS', 'normal'); doc.addFileToVFS('WSB.ttf', f.bold); doc.addFont('WSB.ttf', 'WS', 'bold');
        const hex = (c) => [1, 3, 5].map((i) => parseInt((c || '#111111').padEnd(7, '1').slice(i, i + 2), 16));
        for (const e of E) {
          if (e.t === 'l') { doc.setDrawColor(...hex(e.col.length === 4 ? '#' + e.col[1] + e.col[1] + e.col[2] + e.col[2] + e.col[3] + e.col[3] : e.col)); doc.setLineWidth(e.w); doc.setLineCap('round'); doc.setLineDashPattern(e.dash || [], 0); doc.line(e.a[0], e.a[1], e.b[0], e.b[1]); }
          else if (e.t === 'c') { doc.setLineDashPattern([], 0); doc.setDrawColor(17, 17, 17); doc.setFillColor(255, 255, 255); doc.setLineWidth(e.w); doc.circle(e.x, e.y, e.r, 'FD'); }
          else { const c = e.col || '#111111'; doc.setTextColor(...hex(c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c)); doc.setFont('WS', e.b ? 'bold' : 'normal'); doc.setFontSize(e.h * 2.835 * 1.4); doc.text(e.s, e.x, e.y, { align: e.al, angle: e.rot || 0 }); }
        }
        const buf = doc.output('arraybuffer');
        let s = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return { b64: btoa(s), mm: { cx, cy, pts: pm }, lens, area: Am };
      }
      const s = P.dpi / 25.4, c = document.createElement('canvas');
      c.width = Math.round(Wmm * s); c.height = Math.round(Hmm * s);
      const x = c.getContext('2d');
      x.fillStyle = P.kind === 'scan' ? '#ecebe6' : '#ffffff'; x.fillRect(0, 0, c.width, c.height);
      drawCanvas(x, s);
      if (P.kind === 'photo') {
        // nuotrauka: suliejimas, netolygus apšvietimas (šešėlis viename kampe), šiltas atspalvis, triukšmas
        const c2 = document.createElement('canvas'); c2.width = c.width; c2.height = c.height;
        const y = c2.getContext('2d'); y.filter = 'blur(0.9px)'; y.drawImage(c, 0, 0); y.filter = 'none';
        const g = y.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, 'rgba(255,245,225,0.05)'); g.addColorStop(1, 'rgba(60,50,40,0.38)');
        y.fillStyle = g; y.fillRect(0, 0, c.width, c.height);
        const im = y.getImageData(0, 0, c.width, c.height), d = im.data;
        let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < d.length; i += 4) { const nz = (rnd() - 0.5) * 26; d[i] = Math.max(0, Math.min(255, d[i] + nz)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + nz - 3)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + nz - 8)); }
        y.putImageData(im, 0, 0);
        return { b64: c2.toDataURL('image/jpeg', 0.8).split(',')[1], mm: { cx, cy, pts: pm }, lens, area: Am, px: [c.width, c.height] };
      }
      const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
      let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < d.length; i += 4) { const nz = (rnd() - 0.5) * 10; for (let k2 = 0; k2 < 3; k2++) d[i + k2] = Math.max(0, Math.min(255, d[i + k2] + nz)); }
      x.putImageData(im, 0, 0);
      return { b64: c.toDataURL('image/jpeg', 0.85).split(',')[1], mm: { cx, cy, pts: pm }, lens, area: Am, px: [c.width, c.height] };
    }, P);
    fs.writeFileSync(path.join(OUT, P.file), Buffer.from(r.b64, 'base64'));
    truth.push({ id: P.id, file: P.file, kind: P.kind, S: P.S, dpi: P.dpi || null, pageMm: [210, 297], lks: P.pts.map((q, i) => ({ n: i + 1, X: q[0], Y: q[1] })), lens: r.lens.map((v) => +v.toFixed(2)), area: +r.area.toFixed(2), mm: r.mm, px: r.px || null });
    console.log(P.file, Math.round(fs.statSync(path.join(OUT, P.file)).size / 1024) + ' KB', 'plotas', r.area.toFixed(1), 'm²');
  }
  fs.writeFileSync(path.join(OUT, 'ntr-tiesa.json'), JSON.stringify(truth, null, 1));
  await b.close(); srv.close();
})();
