/* Namo konfigūratorius — PDF peržiūra programoje (prieš atsisiunčiant) ir QR kodas.
   N.PdfPreview.show(app, blob, name, download): pdf.js (vendor/pdf.min.js) atvaizduoja visus puslapius dialoge;
   „Atsisiųsti“ kviečia download(), „Uždaryti“ – nieko nesiunčia. Testams: N.PdfPreview.last = {pages, rendered}.
   N.QR.matrix(text) → loginių reikšmių matrica (QR modelis 2, baitų režimas, klaidų taisymo lygis M, 1–10 versija),
   N.QR.svg(text, sizePx) → SVG eilutė. Algoritmas – pagal ISO/IEC 18004; Reed–Solomon ir išdėstymo struktūra – pagal Project Nayuki „QR Code generator library“
   (© Project Nayuki, MIT licencija, https://www.nayuki.io/page/qr-code-generator-library); įrašas – docs/licencijos.md. */
(function () {
  const N = (window.N = window.N || {});
  const esc = N.esc || ((s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  const t = (s, v) => (N.t ? N.t(s, v) : s);

  /* ================= QR (M lygis, 1–10 versija) ================= */
  // [blokai su duomenimis (kiekis × baitai), klaidų taisymo baitai bloke]
  const BLOCKS = [null, [[1, 16]], [[1, 28]], [[1, 44]], [[2, 32]], [[2, 43]], [[4, 27]], [[4, 31]], [[2, 38], [2, 39]], [[3, 36], [2, 37]], [[4, 43], [1, 44]]];
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 0xff; };
  function rsDivisor(deg) {
    const r = new Array(deg).fill(0); r[deg - 1] = 1;
    let root = 1;
    for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = gmul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = gmul(root, 2); }
    return r;
  }
  function rsRem(data, div) {
    const r = div.map(() => 0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); }
    return r;
  }
  const utf8 = (s) => Array.from(new TextEncoder().encode(String(s)));
  function matrix(text) {
    const bytes = utf8(text);
    let ver = 1;
    const cap = (v) => BLOCKS[v].reduce((s, [n, k]) => s + n * k, 0);
    while (ver <= 10 && 4 + (ver < 10 ? 8 : 16) + bytes.length * 8 > cap(ver) * 8) ver++;
    if (ver > 10) return null; // per ilgas tekstas
    const size = ver * 4 + 17, dataCap = cap(ver);
    // bitų srautas
    const bits = [];
    const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
    put(0, Math.min(4, dataCap * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
    for (let pad = 0xec; data.length < dataCap; pad ^= 0xec ^ 0x11) data.push(pad);
    // blokai ir klaidų taisymas, sukeitimas
    const blocks = [];
    let k = 0;
    const div = rsDivisor(ECC[ver]);
    BLOCKS[ver].forEach(([n, len]) => { for (let i = 0; i < n; i++) { const d = data.slice(k, k + len); k += len; blocks.push({ d, e: rsRem(d, div) }); } });
    const cw = [];
    const maxD = Math.max(...blocks.map((b) => b.d.length));
    for (let i = 0; i < maxD; i++) blocks.forEach((b) => { if (i < b.d.length) cw.push(b.d[i]); });
    for (let i = 0; i < ECC[ver]; i++) blocks.forEach((b) => cw.push(b.e[i]));
    // funkciniai elementai
    const M = Array.from({ length: size }, () => new Array(size).fill(false));
    const F = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, v) => { M[y][x] = !!v; F[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = ALIGN[ver], na = al.length;
    for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const formatBits = (mask) => { const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); return ((d << 10) | r) ^ 0x5412; }; // M lygis = 00
    const drawFormat = (mask) => {
      const b = formatBits(mask), g = (i) => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i));
      set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i));
      set(8, size - 8, 1);
    };
    drawFormat(0); // rezervuoja vietas
    if (ver >= 7) {
      let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (ver << 12) | r;
      for (let i = 0; i < 18; i++) { const bit = (b >>> i) & 1, a = size - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, bit); set(c, a, bit); }
    }
    // duomenų išdėstymas zigzagu
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!F[y][x] && i < cw.length * 8) { M[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    // kaukė: mažiausia bauda (N1, N2, N4)
    const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0, (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
    const apply = (m) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!F[y][x] && MASK[m](x, y)) M[y][x] = !M[y][x]; };
    const penalty = () => {
      let p = 0, dark = 0;
      for (let y = 0; y < size; y++) { let run = 1; for (let x = 1; x < size; x++) { if (M[y][x] === M[y][x - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (let x = 0; x < size; x++) { let run = 1; for (let y = 1; y < size; y++) { if (M[y][x] === M[y - 1][x]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      M.forEach((r) => r.forEach((v) => { if (v) dark++; }));
      return p + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
    };
    let best = 0, bestP = Infinity;
    for (let m = 0; m < 8; m++) { apply(m); drawFormat(m); const pn = penalty(); if (pn < bestP) { bestP = pn; best = m; } apply(m); }
    apply(best); drawFormat(best);
    return { size, M, ver, mask: best };
  }
  function svg(text, px) {
    const q = matrix(text);
    if (!q) return null;
    const n = q.size + 8, s = px || n * 4;
    let d = '';
    q.M.forEach((row, y) => row.forEach((v, x) => { if (v) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${s}" height="${s}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  N.QR = { matrix, svg };

  /* ================= PDF peržiūra ================= */
  const CSS = `.pv-wrap{max-height:70vh;overflow:auto;background:#e9ebef;border-radius:10px;padding:10px;display:grid;gap:10px;justify-items:center}
.pv-page{background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.18);max-width:100%;height:auto;display:block}
.pv-cap{font-size:12px;color:#5d6573;justify-self:start}
.pv-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}
.pv-bar .mu{margin-left:auto}`;
  async function lib(app) {
    if (!window.pdfjsLib) await app.loadScript('vendor/pdf.min.js', () => window.pdfjsLib);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    return window.pdfjsLib;
  }
  /** Peržiūra dialoge; download() – atsisiuntimas (tik paspaudus mygtuką). */
  async function show(app, blob, name, download) {
    const st = { pages: 0, rendered: 0, done: false, name };
    PV.last = st;
    if (!document.getElementById('pv-css')) { const s = document.createElement('style'); s.id = 'pv-css'; s.textContent = CSS; document.head.appendChild(s); }
    app.dialog(`<h2>${esc(t('PDF peržiūra'))}</h2>
      <div class="pv-bar"><button class="btn pri" value="dl">${esc(t('Atsisiųsti PDF'))}</button><button class="btn" value="no">${esc(t('Uždaryti'))}</button><span class="mu" id="pv-info">${esc(t('Atidaromas…'))}</span></div>
      <div class="pv-wrap" id="pv-pages"></div>`, (v) => { st.closed = true; if (v === 'dl') download(); });
    try {
      const L = await lib(app);
      const pdf = await L.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
      st.pages = pdf.numPages;
      const box = document.getElementById('pv-pages'), info = document.getElementById('pv-info');
      if (info) info.textContent = t('{n} psl. · {f}', { n: pdf.numPages, f: name });
      for (let i = 1; i <= pdf.numPages; i++) {
        if (st.closed || !box || !box.isConnected) break;
        const page = await pdf.getPage(i);
        const v1 = page.getViewport({ scale: 1 });
        const k = Math.min(2, 1100 / v1.width) * Math.min(2, window.devicePixelRatio || 1);
        const vp = page.getViewport({ scale: k });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        c.className = 'pv-page'; c.dataset.page = String(i);
        c.style.width = Math.round(vp.width / Math.min(2, window.devicePixelRatio || 1)) + 'px';
        const cap = document.createElement('div'); cap.className = 'pv-cap'; cap.textContent = t('Puslapis {i} iš {n}', { i, n: pdf.numPages });
        box.appendChild(cap); box.appendChild(c);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: x, viewport: vp }).promise;
        st.rendered = i;
      }
      st.done = true;
    } catch (e) {
      console.warn('PDF peržiūra', e);
      st.error = String(e && e.message || e);
      const info = document.getElementById('pv-info'); if (info) info.textContent = t('Peržiūros parodyti nepavyko – PDF galima atsisiųsti.');
    }
    return st;
  }
  const PV = (N.PdfPreview = { show, last: null });
})();
