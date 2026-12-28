/* PDF eksportas – kliento pristatymas: viršelis, santrauka, galerija, planai, patalpų žiniaraštis,
   apdailos specifikacija, fasadai, pjūviai, pamatų ir stogo planai, sąmata, normos, inžinerija.
   jsPDF kraunamas tik prireikus; lietuviškos raidės – įterptas Work Sans šriftas (OFL). */
(function () {
  const N = (window.N = window.N || {});
  let loading = null;
  function loadPdf() {
    if (window.jspdf) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'vendor/jspdf.umd.min.js';
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    return loading;
  }
  // Atsarginis variantas, jei šrifto įkelti nepavyko: standartinis Helvetica be lietuviškų raidžių.
  const ascii = (s) => String(s).replace(/[ąčęėįšųūžĄČĘĖĮŠŲŪŽ²×–—„“…]/g, (c) => ({ ą: 'a', č: 'c', ę: 'e', ė: 'e', į: 'i', š: 's', ų: 'u', ū: 'u', ž: 'z', Ą: 'A', Č: 'C', Ę: 'E', Ė: 'E', Į: 'I', Š: 'S', Ų: 'U', Ū: 'U', Ž: 'Z', '²': '2', '×': 'x', '–': '-', '—': '-', '„': '"', '“': '"', '…': '...' }[c]));
  // Su įterptu šriftu – tik simboliai, kurių šrifte nėra
  const uni = (s) => String(s).replace(/[  ]/g, ' ').replace(/³/g, '3').replace(/[✓✔]/g, '+').replace(/[✗✘]/g, 'x').replace(/⚠/g, '!');
  let FONT = null; // {reg, bold} base64
  async function loadFont() {
    if (FONT) return FONT;
    const b64 = async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(url);
      const u8 = new Uint8Array(await r.arrayBuffer());
      let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      return btoa(s);
    };
    FONT = { reg: await b64('vendor/fonts/WorkSans-Regular.ttf'), bold: await b64('vendor/fonts/WorkSans-Bold.ttf') };
    return FONT;
  }

  function svgToPng(svgStr, w, h, q = 0.82) {
    return new Promise((res) => {
      const img = new Image();
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
        x.drawImage(img, 0, 0, w, h);
        res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = () => res(null);
      img.src = url;
    });
  }
  function toJpeg(src, maxW = 1600, q = 0.84) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, maxW / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0, c.width, c.height);
        res({ url: c.toDataURL('image/jpeg', q), w: c.width, h: c.height });
      };
      img.onerror = () => res(null);
      img.src = src;
    });
  }
  // centruotas apkarpymas iki nurodyto kraštinių santykio (viršeliui)
  function cropJpeg(src, aspect, q = 0.85) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        let sw = img.width, sh = img.height;
        if (sw / sh > aspect) sw = Math.round(sh * aspect); else sh = Math.round(sw / aspect);
        const c = document.createElement('canvas');
        c.width = sw; c.height = sh;
        c.getContext('2d').drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, sw, sh);
        res({ url: c.toDataURL('image/jpeg', q), w: sw, h: sh });
      };
      img.onerror = () => res(null);
      img.src = src;
    });
  }
  const CSS = `.room{stroke:none}.zone{opacity:.8}.we{fill:#1b1d22}.wi{fill:#4b505a}.cut{fill:#fff}.ol{fill:none;stroke:#424955;stroke-width:1.2}.lf{stroke-width:2.2}.oa{fill:none;stroke:#424955;stroke-width:1;stroke-dasharray:4 3}.og2{stroke:#4f9de0;stroke-width:1.4}.fs{fill:#fff;stroke:#424955;stroke-width:1}.fl2{fill:none;stroke:#424955;stroke-width:.8}.gl2{stroke:#4f9de0;stroke-width:2}.rug{fill:rgba(0,0,0,.04);stroke:#424955;stroke-width:.6;stroke-dasharray:3 2}.tree{fill:rgba(79,138,58,.3);stroke:#4f8a3a}.tree2{fill:rgba(79,138,58,.2)}.tl{stroke:#4f8a3a;stroke-width:.6}.roofs{fill:rgba(90,90,90,.1);stroke:#424955}.el{fill:#fff;stroke:#ff5a1f}.elw{stroke:#ff5a1f}.lt{fill:rgba(255,200,60,.25);stroke:#c99a1c}.arr{fill:none;stroke:#111;stroke-width:1.2}.void rect{fill:none;stroke:#424955;stroke-dasharray:6 4}.void line{stroke:#424955;stroke-dasharray:6 4}.lb{text-anchor:middle;font-family:Helvetica,Arial,sans-serif;fill:#111317}.mu2{fill:#5d6573}.ghost{display:none}.orph{fill:#d4351c}`;

  // bendri įrankiai kitiems PDF moduliams (pdf-client.js)
  /** KRITIKA S49: viršelio pavadinimas per visą plotį – šriftas mažinamas nuo pt0 iki pt1, jei vis tiek netelpa – dvi eilutės.
      Grąžina { pt, lines, lh } (lh – eilutės aukštis mm). Šriftas (setFont) turi būti nustatytas prieš kvietimą; fk – A3 daugiklis. */
  function fitTitle(doc, s, maxW, pt0, pt1, fk) {
    fk = fk || 1;
    let pt = pt0;
    for (; pt > pt1; pt -= 1) { doc.setFontSize(pt * fk); if (doc.getTextWidth(s) <= maxW) break; }
    doc.setFontSize(pt * fk);
    let lines = doc.getTextWidth(s) <= maxW ? [s] : doc.splitTextToSize(s, maxW);
    if (lines.length > 2) { lines = lines.slice(0, 2); let l = lines[1]; while (l.length > 1 && doc.getTextWidth(l + '…') > maxW) l = l.slice(0, -1); lines[1] = l.replace(/\s+$/, '') + '…'; }
    return { pt, lines, lh: pt * fk * 0.3528 * 1.15 };
  }
  N._pdfLib = { loadPdf, loadFont, svgToPng, toJpeg, cropJpeg, ascii, uni, CSS, fitTitle };
  /* ---------- Parinktys ---------- */
  const SECTIONS = [
    ['galerija', 'Galerija (3D vaizdai)'],
    ['planai', 'Aukštų ir stogo planai'],
    ['apdaila', 'Patalpos, apdaila ir medžiagos'],
    ['fasadai', 'Fasadai'],
    ['pjuviai', 'Pjūviai ir pamatų planas'],
    ['isklotines', 'Virtuvės ir vonios išklotinės'],
    ['mazgai', 'Statybiniai mazgai 1:10'],
    ['spalvoti', 'Spalvoti fasadai su šešėliais'],
    ['samata', 'Sąmata'],
    ['normos', 'Plotai, energija ir normos'],
    ['inzinerija', 'Inžinerinės sistemos'],
  ];
  const DEF = { format: 'a4', galerija: true, planai: true, apdaila: true, fasadai: true, pjuviai: true, isklotines: true, mazgai: true, spalvoti: false, samata: true, normos: true, inzinerija: true };
  N.pdfOptions = () => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem('pdfOpts') || '{}')); } catch (e) { return Object.assign({}, DEF); } };
  /** Parinkčių langas prieš eksportą. Grąžina parinktis arba null (atšaukta). */
  N.pdfDialog = (app) => new Promise((resolve) => {
    const o = N.pdfOptions();
    // R21: paprastoje versijoje numatytas trumpas kliento PDF, pilnas paketas – statybininko versijoje; pasirinktas dokumentas įsimenamas kiekvienai versijai atskirai
    const simple = !!(N.UIStart && N.UIStart.version && N.UIStart.version(app && app.p) === 'simple');
    if (simple) o.kind = o.kindSimple || 'client';
    const kindBtn = {
      full: `<button type="button" data-k="full" class="${o.kind !== 'client' && o.kind !== 'pp' ? 'on' : ''}">Pilnas paketas (statybai)</button>`,
      client: `<button type="button" data-k="client" class="${o.kind === 'client' ? 'on' : ''}">Pristatymas klientui (iki 12 psl.)</button>`,
    };
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const html = `<h2>PDF pristatymas</h2><p class="mu">Klientui skirtas dokumentas su viršeliu, santrauka ir pasirinktomis dalimis.</p>
      <div class="f"><label>Lapo formatas</label><div class="seg" id="pdf-fmt"><button type="button" data-f="a4" class="${o.format === 'a4' ? 'on' : ''}">A4 gulsčias</button><button type="button" data-f="a3" class="${o.format === 'a3' ? 'on' : ''}">A3 gulsčias (didesni brėžiniai)</button></div></div>
      <div class="f"><label>Dokumentas</label><div class="seg" id="pdf-kind">${simple ? kindBtn.client + kindBtn.full : kindBtn.full + kindBtn.client}<button type="button" data-k="pp" class="${o.kind === 'pp' ? 'on' : ''}" title="Projektiniai pasiūlymai statybos leidimui pagal STR 1.04.04 8 priedą su kontroliniu sąrašu – juodraštis, kurį peržiūri ir pasirašo architektas">Statybos leidimo paketas (PP)</button></div></div>
      <div class="f" id="pdf-secs-f"${o.kind === 'client' || o.kind === 'pp' ? ' style="display:none"' : ''}><label>Ką įtraukti</label><div class="pdf-secs" style="display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;margin-top:6px">${SECTIONS.map(([k, t]) => `<label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" name="${k}"${o[k] ? ' checked' : ''}> ${esc(t)}</label>`).join('')}</div></div>
      ${N.Pro && N.Pro.on ? `<div class="f"><label>Kainos</label><div style="display:grid;gap:6px;margin-top:6px"><label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="radio" style="width:auto;min-height:0;margin:0;flex:none" name="pdf-offer" value="client" checked> Komercinis pasiūlymas (kainos užsakovui)</label><label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="radio" style="width:auto;min-height:0;margin:0;flex:none" name="pdf-offer" value="cost"> Vidinis (savikaina) – tik jūsų įmonei</label></div></div>` : ''}
      <label class="f" id="pdf-url-f"${o.kind === 'client' ? '' : ' style="display:none"'}>3D peržiūros nuoroda – QR kodui klientui (neprivaloma)<input id="pdf-url" type="url" placeholder="https://…" value="${esc((app && app.p && app.p.viewerUrl) || '')}"></label>
      <p class="mu" style="font-size:12px">Viršelis ir projekto santrauka įtraukiami visada. Galerijai kuriami keli 3D vaizdai – tai užtrunka kelias sekundes.</p>
      <div class="row"><button class="btn acc" value="ok">Kurti PDF</button><button class="btn" value="no">Atšaukti</button></div>`;
    if (!app || !app.dialog) return resolve(o);
    app.dialog(html, (v, f) => {
      if (v !== 'ok') return resolve(null);
      const r = { format: (f.querySelector('#pdf-fmt .on') || {}).dataset ? f.querySelector('#pdf-fmt .on').dataset.f : 'a4' };
      SECTIONS.forEach(([k]) => { r[k] = !!f.querySelector(`input[name="${k}"]`).checked; });
      const kb = f.querySelector('#pdf-kind .on'); r.kind = kb && (kb.dataset.k === 'client' || kb.dataset.k === 'pp') ? kb.dataset.k : 'full';
      const mem = Object.assign({}, r); // įsiminimui: šios versijos pasirinkimas; kitos versijos – toks, koks buvo
      if (simple) { mem.kindSimple = r.kind; mem.kind = N.pdfOptions().kind; } else if (o.kindSimple) mem.kindSimple = o.kindSimple;
      try { localStorage.setItem('pdfOpts', JSON.stringify(mem)); } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ }
      // kainų režimas neįsimenamas: kiekvieną kartą numatytasis – pasiūlymas užsakovui
      const ui = f.querySelector('#pdf-url'), url = ui ? ui.value.trim() : '';
      if (r.kind === 'client' && app.p) { r.viewerUrl = /^https?:\/\//i.test(url) ? url : ''; if ((app.p.viewerUrl || '') !== r.viewerUrl) { app.p.viewerUrl = r.viewerUrl || undefined; if (app.save) app.save(); } } // QR kodui (pdf-client.js)
      const of = f.querySelector('input[name="pdf-offer"]:checked');
      if (of) r.offer = of.value;
      resolve(r);
    });
    const seg = document.querySelector('#pdf-fmt');
    if (seg) seg.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
    const kseg = document.querySelector('#pdf-kind'), secs = document.querySelector('#pdf-secs-f');
    if (kseg) kseg.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; kseg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); if (secs) secs.style.display = b.dataset.k === 'client' || b.dataset.k === 'pp' ? 'none' : ''; const uf = document.querySelector('#pdf-url-f'); if (uf) uf.style.display = b.dataset.k === 'client' ? '' : 'none'; };
  });

  /* ---------- 3D vaizdai galerijai ---------- */
  async function galleryShots(p, v3, want) {
    const res = [];
    const renders = (N.App && N.App.p === p && N.App.renders) || [];
    for (const rd of renders) { if (rd.url && rd.w && rd.h && res.length < want) res.push({ url: rd.url, w: rd.w, h: rd.h, label: rd.label && rd.label !== 'Vizualizacija' ? rd.label : 'Vizualizacija' }); }
    if (!v3 || res.length >= want) return res;
    let W = 1500, H = 940, frames = 14, shadow, probeUrl = null;
    const budget = (N.App && N.App.galleryBudget) || 20000; // ms visiems galerijos vaizdams (agentas F: buvo 4 × 14 kadrų – ~130 s programiniame WebGL)
    const o = v3.orbit;
    const walk = v3.mode === 'walk' || !o;
    const saved = o ? { theta: o.theta, phi: o.phi, radius: o.radius, target: o.target && o.target.clone ? o.target.clone() : null } : null;
    const views = walk ? [{ label: '3D vaizdas' }] : [
      { label: 'Vaizdas iš pietvakarių', dt: 0, phi: 1.12 },
      { label: 'Vaizdas iš šiaurės rytų', dt: Math.PI, phi: 1.12 },
      { label: 'Vaizdas iš pietryčių', dt: -Math.PI / 2, phi: 1.12 },
      { label: 'Vaizdas iš viršaus', dt: Math.PI / 4, phi: 0.62 },
    ];
    v3._hold = true; // tarp vaizdų pagrindinis 3D langas nepiešiamas
    try {
      if (!walk && v3.fitView) v3.fitView();
      const th0 = o ? o.theta : 0;
      const n = Math.min(want - res.length, views.length);
      for (const [vi, vw] of views.entries()) {
        if (res.length >= want) break;
        // KRITIKA 1500 #7 (1330 #8): namas užima ~66 % kadro pločio (kaip kliento PDF), kamera žemiau; pirmas vaizdas – ir viršelis (laukas 2,07:1 – stogas nenukerpamas)
        if (!walk) {
          const fr = N.exportClientPDF_frame, ph = vw.phi > 1 ? 1.32 : vw.phi;
          if (!(fr && fr(v3, p, th0 + vw.dt, ph, W / H, 0.66, vi === 0 ? Math.min(0.78, 0.72 * (W / H) / 2.07) : 0.78))) { o.theta = th0 + vw.dt; o.phi = vw.phi; v3._applyOrbit(); }
        }
        let url = null;
        if (v3.renderPhoto && !v3._busy && !N._pdfFast) {
          // pirmas vaizdas – bandomasis (2 kadrai): pagal jo trukmę parenkami kadrai, raiška ir šešėliai likusiems, kad tilptų į biudžetą
          if (vi === 0 && n > 1) {
            const t0 = performance.now();
            try { probeUrl = await v3.renderPhoto({ w: W, h: H, frames: 2, quality: 0.86, ao: false }); } catch (e) { probeUrl = null; }
            const probe = performance.now() - t0, fit = (budget - probe) / Math.max(1, n - 1) / Math.max(1, probe / 2);
            frames = Math.max(fit < 1.5 ? 1 : 2, Math.min(14, Math.floor(fit)));
            if (fit < 2) { const k = Math.sqrt(Math.max(0.3, fit / 2)); W = Math.round(W * k); H = Math.round(H * k); }
            if (fit < 5) shadow = 2048;
            url = probeUrl;
          } else {
            try { url = await v3.renderPhoto({ w: W, h: H, frames, quality: 0.86, ao: frames >= 10 ? undefined : false, shadow }); } catch (e) { url = null; }
          }
        }
        if (!url) { try { url = v3.snapshot(W, H); } catch (e) { url = null; } }
        if (!url) continue;
        const j = await toJpeg(url, W, 0.84);
        if (j) res.push(Object.assign(j, { label: vw.label }));
      }
    } finally {
      v3._hold = false;
      if (saved && o) { o.theta = saved.theta; o.phi = saved.phi; o.radius = saved.radius; if (saved.target) o.target.copy(saved.target); v3._applyOrbit && v3._applyOrbit(); v3.dirty = true; }
    }
    galleryTune = { frames, k: W / 1500, shadow }; // tie patys nustatymai pjūvio perspektyvai
    return res;
  }
  let galleryTune = null;

  /* ---------- Pagrindinis eksportas ---------- */
  N.exportPDF = async (p, view3d, opts) => {
    opts = Object.assign({}, DEF, opts || {});
    if (opts.kind === 'client' && N.exportClientPDF) return N.exportClientPDF(p, view3d, opts); // trumpas pristatymas (pdf-client.js)
    if (opts.kind === 'pp' && N.exportPPPDF) return N.exportPPPDF(p, view3d, opts); // projektiniai pasiūlymai statybos leidimui (pdf-pp.js)
    await loadPdf();
    const { jsPDF } = window.jspdf;
    const A3 = opts.format === 'a3';
    const doc = new jsPDF({ unit: 'mm', format: A3 ? 'a3' : 'a4', orientation: 'landscape', compress: true });
    const W = A3 ? 420 : 297, H = A3 ? 297 : 210;
    const K = W / 297; // išdėstymas skaičiuojamas A4 vienetais
    const FK = A3 ? 1.22 : 1; // šrifto daugiklis
    // šriftas
    let FN = 'helvetica', lt = ascii;
    try {
      const f = await loadFont();
      doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal');
      doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold');
      FN = 'WorkSans'; lt = uni;
    } catch (e) { console.warn('PDF šriftas', e); }
    const setF = (sz, bold, col) => { doc.setFont(FN, bold ? 'bold' : 'normal'); doc.setFontSize(sz * FK); if (col) doc.setTextColor(...col); };
    const INK = [17, 19, 23], MUT = [93, 101, 115], BLUE = [35, 64, 255], ACC = [255, 90, 31], LINE = [222, 225, 230];
    const T = (s, x, y, o) => doc.text(lt(s), x, y, o);
    const est = N.estimate(p);
    const date = new Date().toLocaleDateString(N.LOCALE || 'lt-LT');
    // Statybininko režimas: 'client' – kainos užsakovui (su antkainiu, savikaina nerodoma), 'cost' – vidinė kalkuliacija
    const pro = N.Pro && N.Pro.on ? N.Pro : null;
    const offer = pro ? (opts.offer === 'cost' ? 'cost' : 'client') : null;
    const cp = (v) => (offer === 'client' ? pro.client(v) : v);
    // T33: vienas kainos šaltinis – bazinė kaina (sąmata) + pavadinti priedai = statybos kaina; P50 / P90 – simuliacija (core/price-summary.js)
    const PS = N.Price ? N.Price.summary(p, offer === 'client' ? { est, cp } : { est }) : { base: cp(est.total), adds: [], addSum: 0, total: cp(est.total), p50: null, p90: null, unc: null };
    const PSc = pro && offer === 'cost' && N.Price ? N.Price.summary(p, { est, cp: (v) => pro.client(v) }) : null; // vidinėje kalkuliacijoje – ir kaina užsakovui
    const addRow = (a) => [(a.amount < 0 ? '− ' : '+ ') + a.name, (a.amount < 0 ? '− ' : '') + N.fmtMoney(Math.abs(a.amount))];
    const brand = pro && pro.s.company ? pro.s.company : 'Namo konfigūratorius';
    const client = (pro && p.client) || {};
    const d0 = new Date();
    const offerNo = 'KP-' + d0.getFullYear() + String(d0.getMonth() + 1).padStart(2, '0') + String(d0.getDate()).padStart(2, '0') + '-' + String(Math.abs([...(p.name || '') + (client.name || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 1000).padStart(3, '0');
    const validTo = pro ? new Date(d0.getTime() + (+pro.s.validity || 30) * 864e5).toLocaleDateString(N.LOCALE || 'lt-LT') : '';
    const logo = pro && pro.s.logo ? await toJpeg(pro.s.logo, 360, 0.92) : null;
    const pname = p.name || 'Mano namas';
    const levels = p.levels.map((l) => l.idx).filter((i) => p.rooms.some((r) => r.level === i)).sort((a, b) => a - b);
    const hasRooms = levels.some((li) => N.levelPolys(p, li).length);
    const toc = []; // [pavadinimas, puslapis]
    const pageNo = () => doc.internal.getNumberOfPages();
    const M = 14 * K; // paraštė
    // puslapio antraštė su skyriaus pavadinimu
    const page = (title, sub, tocName) => {
      doc.addPage(A3 ? 'a3' : 'a4', 'landscape');
      setF(16, true, INK); T(title, M, 17 * K);
      if (sub) { setF(8.5, false, MUT); T(sub, M, 17 * K + 6 * FK); }
      if (tocName) toc.push([tocName, pageNo()]);
    };
    const imgFit = (data, w, h, x, y, bw, bh, alias) => {
      const k = Math.min(bw / w, bh / h);
      doc.addImage(data, 'JPEG', x + (bw - w * k) / 2, y + (bh - h * k) / 2, w * k, h * k, alias, 'FAST');
    };

    // nuotraukos (viršeliui ir galerijai)
    const shots = await galleryShots(p, view3d, opts.galerija ? 4 : 1);
    const hero = shots[0];

    /* 1. Viršelis */
    doc.setFillColor(...BLUE); doc.rect(0, 0, W, H, 'F');
    if (hero) {
      const bw = W - 2 * M, bh = H * 0.62;
      const cv = (await cropJpeg(hero.url, bw / bh)) || hero;
      doc.setFillColor(255, 255, 255); doc.rect(M - 0.6, 24 * K - 0.6, bw + 1.2, bh + 1.2, 'F');
      doc.addImage(cv.url, 'JPEG', M, 24 * K, bw, bh, 'cover', 'FAST');
    }
    if (!pro) {
      doc.setFillColor(...ACC); doc.rect(M, 12 * K, 6 * K, 2.2 * K, 'F');
      setF(10, true, [255, 255, 255]); T('NAMO KONFIGŪRATORIUS', M + 9 * K, 14 * K);
    } else {
      let x = M;
      if (logo) {
        const bh = 13 * K, pad = 1.6 * K, ih = bh - 2 * pad, iw = Math.min(52 * K, (ih * logo.w) / logo.h), ih2 = (iw * logo.h) / logo.w;
        doc.setFillColor(255, 255, 255); doc.roundedRect(M, 5.5 * K, iw + 2 * pad, bh, 1.2 * K, 1.2 * K, 'F');
        doc.addImage(logo.url, 'JPEG', M + pad, 5.5 * K + (bh - ih2) / 2, iw, ih2, 'logo', 'FAST');
        x = M + iw + 2 * pad + 4 * K;
      } else { doc.setFillColor(...ACC); doc.rect(M, 12 * K, 6 * K, 2.2 * K, 'F'); x = M + 9 * K; }
      setF(11, true, [255, 255, 255]); T(brand, x, 13 * K);
      if (pro.s.contacts) { setF(8, false, [220, 226, 255]); T(doc.splitTextToSize(lt(pro.s.contacts), W - x - M - 40 * K)[0], x, 13 * K + 4.4 * FK); }
    }
    setF(10, false, [220, 226, 255]); T(date, W - M, 14 * K, { align: 'right' });
    let yT = 24 * K + H * 0.62 + 14 * K;
    // KRITIKA S49: pavadinimas per visą plotį (mažinamas iki 16 pt, ilgas – dvi eilutės), skaičiai – eilute žemiau
    setF(26, true, [255, 255, 255]);
    const ft = fitTitle(doc, lt(pname), W - 2 * M, 26, 16, FK);
    ft.lines.forEach((ln, i) => doc.text(ln, M, yT + i * ft.lh));
    yT += (ft.lines.length - 1) * ft.lh;
    setF(11, false, [220, 226, 255]); T(!pro ? 'Individualaus namo projektas ir statybos pasiūlymas' : offer === 'client' ? 'Komercinis pasiūlymas Nr. ' + offerNo : 'Vidinė kalkuliacija (savikaina) – neperduoti užsakovui', M, yT + 8 * FK);
    if (pro && (client.name || client.address)) {
      const cl = [client.name ? 'Užsakovas: ' + client.name : '', client.address ? (client.name ? 'statybos vieta ' : 'Statybos vieta ') + client.address : ''].filter(Boolean).join(', ');
      setF(10, false, [255, 255, 255]); T(doc.splitTextToSize(lt(cl), 112 * K)[0], M, yT + 14.5 * FK);
    }
    // KPI juosta
    let A = null, E = null;
    try { A = N.Core.areas(p); } catch (e) { A = null; }
    try { E = N.Norms ? (N.Norms.cached && N.Norms.cached.energy ? N.Norms.cached.energy(p) : N.Norms.energy(p)) : null; } catch (e) { E = null; }
    const days = est.stages.reduce((s, x) => s + x.days, 0);
    const months = N.fmtMonths(days / 21); // T41: viena apvalinimo taisyklė
    // trukmė – vienas šaltinis su sąmata ir „Statybos“ skiltimi: Monte Karlo P50 / P90 (simui.js N.buildForecast)
    const fc = N.buildForecast ? N.buildForecast(p, est) : null;
    const durShort = fc ? N.durText(fc) : '≈ ' + months + ' mėn.';
    const durFull = fc ? N.durText(fc, true) + ', pradžia ' + new Date(fc.start).toLocaleDateString(N.LOCALE) : days + ' darbo d. (≈ ' + months + ' mėn.)';
    const kpis = [
      ['Naudingasis plotas', N.fmtN(A ? A.naud : est.net, 1) + ' m²'],
      [offer === 'cost' ? 'Savikaina' : 'Statybos kaina', N.fmtMoney(PS.total)],
      ['Trukmė', durShort],
      ['Energinė klasė', E && E.cls ? E.cls : '–'],
    ];
    const kw = (W - 2 * M) / 4, ky = Math.min(H - 12 * K, yT + (pro && (client.name || client.address) ? 22 : 17) * FK);
    kpis.forEach(([a, b], i) => {
      const x = M + i * kw;
      setF(8, false, [200, 208, 255]); T(a.toUpperCase(), x, ky);
      setF(15, true, [255, 255, 255]); T(b, x, ky + 7.5 * FK);
    });

    /* 1a. Komercinis pasiūlymas / vidinė kalkuliacija (tik statybininko režime) */
    if (pro) { offerPage(); if (pro.variantPage) pro.variantPage({ doc, p, page, T, setF, lt, W, H, M, K, FK, INK, MUT, BLUE, offer }); } // + variantų palyginimas (pro.js)
    function offerPage() {
      const isC = offer === 'client', ps = pro.s, mk = +ps.markup || 0;
      page(isC ? 'Komercinis pasiūlymas' : 'Vidinė kalkuliacija', isC ? 'Nr. ' + offerNo + ' · ' + date : 'Savikaina, antkainis ir kaina užsakovui. Vidinis dokumentas – neperduoti užsakovui.', isC ? 'Komercinis pasiūlymas' : 'Vidinė kalkuliacija');
      const lx = M, lw = 112 * K, rx = M + 126 * K, rw = W - M - rx;
      let y = 34 * K;
      const head = (t) => { setF(9, true, BLUE); T(t.toUpperCase(), lx, y); y += 5.6 * FK; };
      const line = (t, bold, col) => { if (!t) return; setF(9.5, bold, col || INK); doc.splitTextToSize(lt(t), lw).slice(0, 2).forEach((l) => { doc.text(l, lx, y); y += 4.8 * FK; }); };
      head('Rangovas');
      line(ps.company || '—', true); line(ps.code ? 'Įmonės kodas ' + ps.code : ''); line(ps.contacts, false, MUT);
      y += 4 * K; head('Užsakovas');
      line(client.name || '______________________________', true); line(client.contact, false, MUT); line(client.address ? 'Statybos vieta: ' + client.address : '');
      y += 4 * K; head('Objektas');
      line(pname, true);
      line('Naudingasis plotas ' + N.fmtN(A ? A.naud : est.net, 1) + ' m², ' + (N.groundLevels(p).length > 1 ? N.groundLevels(p).length + ' aukštai' : '1 aukštas'));
      line('Statybos trukmė ' + durFull);
      y += 4 * K;
      // galiojimas / antkainis
      doc.setFillColor(234, 238, 255); doc.rect(lx, y - 1 * K, lw, 12 * FK, 'F');
      doc.setFillColor(...BLUE); doc.rect(lx, y - 1 * K, 1.2 * K, 12 * FK, 'F');
      setF(10.5, true, INK);
      T(isC ? 'Pasiūlymas galioja iki ' + validTo : 'Antkainis ' + mk + ' % · ' + N.fmtT(est.total * mk / 100), lx + 5 * K, y + 4.2 * FK);
      setF(8, false, MUT);
      T(isC ? 'Kainos su PVM. Tikslios sąlygos – rangos sutartyje.' : 'Savi įkainiai: ' + est.lines.filter((l) => l.src === 'own').length + ' eil.; kitos – katalogo kainos.', lx + 5 * K, y + 8.8 * FK);
      // etapų lentelė dešinėje
      const st = est.stages.filter((s) => s.cost > 0);
      const tot = st.reduce((a, s) => a + s.cost, 0) || 1;
      let ry = 34 * K;
      setF(11, true, INK); T(isC ? 'Kaina ir mokėjimo grafikas' : 'Kalkuliacija pagal etapus', rx, ry); ry += 7 * FK;
      const cols = isC
        ? [['Nr.', 0, 'l'], ['Statybos etapas', 0.07, 'l'], ['Darbo val.', 0.56, 'r'], ['Kaina', 0.76, 'r'], ['Mokama', 0.89, 'r'], ['Sukaupta', 1, 'r']]
        : [['Nr.', 0, 'l'], ['Statybos etapas', 0.07, 'l'], ['Darbo val.', 0.5, 'r'], ['Savikaina', 0.66, 'r'], ['Antkainis', 0.82, 'r'], ['Užsakovui', 1, 'r']];
      const cell = (vals, bold, col) => { setF(8.5, bold, col || INK); vals.forEach((v, i) => { const [, fx, al] = cols[i]; if (v !== '') T(v, rx + rw * fx, ry, al === 'r' ? { align: 'right' } : undefined); }); };
      cell(cols.map((c) => c[0]), true, MUT);
      doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.line(rx, ry + 1.8, rx + rw, ry + 1.8); ry += 6 * FK;
      // procentai su 0,1 tikslumu, suma lygiai 100
      const pct = st.map((s) => Math.round((s.cost / tot) * 1000) / 10);
      const diff = Math.round((100 - pct.reduce((a, b) => a + b, 0)) * 10) / 10;
      if (diff) { const im = st.reduce((b, s, i) => (s.cost > st[b].cost ? i : b), 0); pct[im] = Math.round((pct[im] + diff) * 10) / 10; }
      const pc = (v) => v.toFixed(1).replace('.', ',') + ' %';
      let cum = 0;
      st.forEach((s, i) => {
        if (i % 2 === 0) { doc.setFillColor(246, 247, 249); doc.rect(rx, ry - 3.9 * FK, rw, 5.4 * FK, 'F'); }
        cum = Math.round((cum + pct[i]) * 10) / 10;
        const nm = s.name.length > 34 ? s.name.slice(0, 33) + '…' : s.name;
        cell(isC
          ? [String(i + 1), nm, Math.round(s.hours) + ' val.', N.fmtT(cp(s.cost)), pc(pct[i]), pc(cum)]
          : [String(i + 1), nm, Math.round(s.hours) + ' val.', N.fmtT(s.cost), N.fmtT(s.cost * mk / 100), N.fmtT(pro.client(s.cost))]);
        ry += 5.4 * FK;
      });
      doc.setDrawColor(...INK); doc.setLineWidth(0.4); doc.line(rx, ry - 3.4 * FK, rx + rw, ry - 3.4 * FK); ry += 1.5 * FK;
      setF(10, true, INK);
      // T33 / V2-E1: etapų lentelėje jau yra „Priedai pagal statybų grafiką“ (sąmatos etapas extras) – suma viena
      if (isC) {
        T('Iš viso, kainos su PVM', rx + rw * 0.07, ry); T(N.fmtMoney(PS.total), rx + rw * 0.76, ry, { align: 'right' }); T(pc(100), rx + rw * 0.89, ry, { align: 'right' });
      } else {
        T('Iš viso', rx + rw * 0.07, ry); T(N.fmtMoney(PS.total), rx + rw * 0.66, ry, { align: 'right' }); T(N.fmtMoney(PSc.total - PS.total), rx + rw * 0.82, ry, { align: 'right' }); T(N.fmtMoney(PSc.total), rx + rw, ry, { align: 'right' });
      }
      ry += 5.4 * FK;
      setF(8, false, MUT);
      if (PS.adds.length) { T(N.Price.eqText(PS), rx + rw * 0.07, ry); ry += 4.4 * FK; }
      if (PS.p50 != null) { T(N.Price.rangeText(PS) + (PSc ? ' (savikaina)' : ''), rx + rw * 0.07, ry); ry += 4.4 * FK; }
      ry += 2.6 * FK;
      setF(8, false, MUT);
      const notes = isC
        ? ['Mokėjimo tvarka: po kiekvieno etapo užbaigimo ir darbų priėmimo akto pasirašymo užsakovas per 5 darbo dienas sumoka nurodytą kainos dalį.', 'Kainos eurais, su PVM. Į kainą įskaičiuotos medžiagos, darbai ir transportas pagal pridedamą sąmatą; priedai – pagal statybų grafiką.' + (PS.unc ? ' ' + N.Price.uncText(PS) + '.' : '')]
        : ['Kaina užsakovui = savikaina × (1 + ' + mk + ' %). Komerciniame pasiūlyme savikaina ir antkainis nerodomi.'];
      notes.forEach((t) => doc.splitTextToSize(lt(t), rw).forEach((l) => { doc.text(l, rx, ry); ry += 3.8 * FK; }));
      // parašai
      if (isC) {
        const sy = H - 36 * K, sw = (W - 2 * M - 20 * K) / 2;
        [['Rangovas', ps.company], ['Užsakovas', client.name]].forEach(([t, nm], i) => {
          const x = M + i * (sw + 20 * K);
          setF(9, true, BLUE); T(t.toUpperCase(), x, sy);
          doc.setDrawColor(...INK); doc.setLineWidth(0.25); doc.line(x, sy + 13 * K, x + sw * 0.62, sy + 13 * K); doc.line(x + sw * 0.7, sy + 13 * K, x + sw, sy + 13 * K);
          setF(7.5, false, MUT); T((nm ? nm + ' · ' : '') + 'vardas, pavardė, parašas', x, sy + 13 * K + 3.6 * FK); T('data', x + sw * 0.7, sy + 13 * K + 3.6 * FK);
        });
      }
    }

    /* 2. Turinys (užpildomas pabaigoje) */
    doc.addPage(A3 ? 'a3' : 'a4', 'landscape');
    const tocPage = pageNo();

    /* 3. Santrauka */
    page('Projekto santrauka', 'Pagrindiniai rodikliai – pagal dabartinį projektą ir rinkos kainas.', 'Projekto santrauka');
    {
      const R = N.ROOF_TYPES[p.roof.type] || {};
      const fac = N.MAT[p.exterior.facade];
      const heat = (N.HEATING || {})[(p.utilities || {}).heat || 'INZ-02'];
      let hb = null;
      try { hb = N.Norms && N.Norms.buildingHeight ? N.Norms.buildingHeight(p) : null; } catch (e) { N.reportError('export.aukstis', e); }
      const rows = [
        ['Plotai', null],
        ...(A ? [['Bendrasis plotas', N.fmtN(A.bend, 1) + ' m²']] : []),
        ['Statybinis plotas (pagal išorinį sienų kontūrą)', N.fmtN(A ? A.gross : est.gross, 1) + ' m²'],
        ['Naudingasis plotas', N.fmtN(A ? A.naud : est.net, 1) + ' m²'],
        ...(A ? [['Gyvenamasis plotas', N.fmtN(A.gyv, 1) + ' m²'], ['Užstatymo plotas', N.fmtN(A.footprint, 1) + ' m²']] : []),
        ...(A && A.terrace + A.roofTerrace > 0.05 ? [['Terasos', N.fmtN(A.terrace + A.roofTerrace, 1) + ' m²']] : []),
        ['Pastatas', null],
        ['Aukštai', String(N.groundLevels(p).length) + (p.levels.some((l) => l.idx < 0) ? ' + rūsys' : '')],
        ...(hb ? [['Pastato aukštis', N.fmtN(hb / 100, 2) + ' m']] : []),
        ['Stogas', (R.name || '') + (R.flat ? '' : ', ' + p.roof.pitch + '°')],
        ['Fasadas', fac ? fac.name : ''],
        ['Sienos', ((N.STRUCTURES || {})[p.exterior.structure] || 'Keraminiai blokeliai') + ', ' + p.settings.extWall + ' cm'],
        ['Energija', null],
        ['Energinė klasė', E && E.cls ? E.cls + (E.ep ? ` (${N.fmtN(E.ep, 0)} kWh/m² per metus)` : '') : '–'],
        ...(E && E.costYear ? [['Energijos sąnaudos', '≈ ' + N.fmtN(E.costYear, 0) + ' € per metus']] : []),
        ...(heat ? [['Šildymas', heat.name]] : []),
        ['Statyba', null],
        ...(PS.adds.length ? [['Tarpinė suma (sąmata be priedų)', N.fmtMoney(PS.base)], ['Priedai pagal statybų grafiką', (PS.addSum < 0 ? '− ' : '+ ') + N.fmtMoney(Math.abs(PS.addSum))]] : []),
        [offer === 'cost' ? 'Savikaina (statybos kaina)' : 'Statybos kaina', N.fmtMoney(PS.total)],
        ...(PS.p50 != null ? [['Su rizikomis P50 / P90', N.fmtMoney(PS.p50) + ' / ' + N.fmtMoney(PS.p90)]] : []),
        ...(PSc ? [['Kaina užsakovui', N.fmtMoney(PSc.total)]] : []),
        ['1 m² kaina', N.fmtMoney(PS.total / Math.max(1, A ? A.naud : est.net))],
        ['Statybos trukmė', durFull],
      ];
      let y = 34 * K;
      const x0 = M, x1 = M + 125 * K;
      rows.forEach(([a, b]) => {
        if (b == null) { y += 2 * K; setF(9, true, BLUE); T(a.toUpperCase(), x0, y); y += 5.2 * FK; return; }
        setF(9.5, false, MUT); T(a, x0, y);
        setF(9.5, true, INK); T(b, x1, y, { align: 'right' });
        doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(x0, y + 1.6, x1, y + 1.6);
        y += 5.6 * FK;
      });
      // dešinė pusė: plotai pagal aukštus ir kaina pagal etapus
      const rx = M + 140 * K, rw = W - M - rx;
      let ry = 34 * K;
      if (A && A.levels) {
        setF(11, true, INK); T('Plotai pagal aukštus', rx, ry); ry += 6 * FK;
        setF(8, false, MUT); T('Aukštas', rx, ry); T('Bendrasis', rx + rw * 0.55, ry, { align: 'right' }); T('Naudingas', rx + rw * 0.78, ry, { align: 'right' }); T('Gyvenamasis', rx + rw, ry, { align: 'right' }); ry += 4.5 * FK;
        A.levels.forEach((l) => {
          setF(9, false, INK); T(l.name, rx, ry);
          T(N.fmtN(l.bend, 1), rx + rw * 0.55, ry, { align: 'right' }); T(N.fmtN(l.naud, 1), rx + rw * 0.78, ry, { align: 'right' }); T(N.fmtN(l.gyv, 1), rx + rw, ry, { align: 'right' });
          ry += 5 * FK;
        });
        ry += 6 * K;
      }
      setF(11, true, INK); T('Kaina pagal statybos etapus', rx, ry); ry += 6 * FK;
      const st = est.stages.filter((s) => s.cost > 0);
      const mx = Math.max(...st.map((s) => s.cost), 1);
      const lw = rw * 0.36, bw = rw * 0.44;
      st.forEach((s) => {
        setF(8.5, false, INK); T(s.name.length > 30 ? s.name.slice(0, 29) + '…' : s.name, rx, ry);
        doc.setFillColor(...BLUE); doc.rect(rx + lw, ry - 2.6 * FK, Math.max(0.4, (bw * s.cost) / mx), 3 * FK, 'F');
        setF(8.5, true, INK); T(N.fmtT(cp(s.cost)), rx + rw, ry, { align: 'right' });
        ry += 5 * FK;
      });
      setF(8, false, MUT);
      const fn = [(N.Price ? N.Price.eqText(PS) + '. ' : '') + 'Kainos eurais, su PVM.' + (est.estShare > 0.02 ? ' Dalis kainų preliminarios.' : '')];
      if (PS.adds.length) fn.push('Priedai pagal statybų grafiką (sąmatos etapas): ' + PS.adds.map((a) => addRow(a).join(' ')).join('; ') + '.');
      if (PS.unc) fn.push(N.Price.uncText(PS) + '.');
      let fy = Math.min(H - 24 * K, ry + 4 * K);
      fn.forEach((s) => doc.splitTextToSize(lt(s), rw).forEach((ln) => { if (fy < H - 9 * K) T(ln, rx, fy); fy += 3.8 * FK; }));
    }

    /* 4. Galerija */
    if (opts.galerija && shots.length) {
      page('Galerija', '3D vaizdai iš skirtingų pusių.', 'Galerija');
      const n = shots.length;
      const gx = M, gy = 28 * K, gw = W - 2 * M, gh = H - gy - 14 * K, gap = 5 * K;
      const cols = n === 1 ? 1 : 2, rowsN = n <= 2 ? 1 : 2;
      const cw = (gw - gap * (cols - 1)) / cols, ch = (gh - gap * (rowsN - 1)) / rowsN - 5 * FK;
      shots.forEach((s, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        const x = gx + c * (cw + gap), y = gy + r * (ch + gap + 5 * FK);
        imgFit(s.url, s.w, s.h, x, y, cw, ch, 'shot' + i);
        setF(8.5, false, MUT); T(s.label || '', x, y + ch + 4 * FK);
      });
    }

    /* 5. Planai */
    if (opts.planai) {
      let first = true;
      for (const li of levels) {
        const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r));
        const area = N.Core.areas.levelArea(p, li).naud;
        page(N.levelName(li), `Naudingasis plotas ${N.fmtN(area, 1)} m², lubų aukštis ${N.getLevel(p, li).height} cm`, first ? 'Aukštų planai' : null);
        first = false;
        const pts = [];
        (rooms.length ? rooms : p.rooms.filter((r) => r.level === li)).forEach((r) => r.pts.forEach((v) => pts.push(v)));
        const bb = N.G.bbox(pts);
        const pad = 260;
        const vbW = bb.w + 2 * pad, vbH = bb.h + 2 * pad;
        const boxW = 200 * K, boxH = H - 40 * K;
        const k = Math.min(boxW / vbW, boxH / vbH);
        const pxW = Math.round(vbW * k * 6), pxH = Math.round(vbH * k * 6);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bb.x0 - pad} ${bb.y0 - pad} ${vbW} ${vbH}" width="${pxW}" height="${pxH}"><style>${CSS}</style>${N.drawLevel(p, li, { scale: (pxW / vbW) * 0.9 })}</svg>`;
        const png = await svgToPng(svg, pxW, pxH);
        if (png) doc.addImage(png, 'JPEG', M, 28 * K, vbW * k, vbH * k, undefined, 'FAST');
        // patalpų sąrašas
        let y = 34 * K;
        const lx = M + 208 * K;
        setF(9, true, INK); T('Patalpa', lx, y); T('m²', W - M, y, { align: 'right' }); y += 2;
        doc.setDrawColor(...LINE); doc.line(lx, y, W - M, y); y += 4.5 * FK;
        rooms.forEach((r) => {
          if (y > H - 16 * K) return;
          const Tp = N.ROOM_TYPES[r.type] || {};
          doc.setFillColor(Tp.c || '#dddddd'); doc.rect(lx, y - 2.6 * FK, 2.6 * FK, 2.6 * FK, 'F');
          setF(9.5, false, INK); T(r.name || Tp.name || '', lx + 4.5 * FK, y);
          T(N.fmtN(N.Core.areas.roomArea(p, r), 1), W - M, y, { align: 'right' });
          y += 5.6 * FK;
        });
      }
      if (N.Drawings && hasRooms) await drawingPage('roof', 0, 'Stogo planas', 'Nuolydžiai, kraigas, slėniai ir stoglangiai. Matmenys milimetrais.', null);
    }

    /* 6. Patalpų žiniaraštis ir apdailos specifikacija */
    if (opts.apdaila && hasRooms) {
      const matName = (id) => { const m = N.MAT[id]; return m ? m.short || m.name : '–'; };
      const rows = [];
      let tot = 0; // „Iš viso“ – nesuapvalintų plotų suma (= bendrasis plotas N.Core.areas), ne suapvalintų eilučių suma
      levels.forEach((li) => {
        const rs = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
        rs.sort((a, b) => { const ca = N.G.centroid(a.pts), cb = N.G.centroid(b.pts); return ca[1] - cb[1] || ca[0] - cb[0]; });
        rs.forEach((r, i) => {
          const Tp = N.ROOM_TYPES[r.type] || {};
          const nr = (li < 0 ? 'R' + -li : li + 1) + '.' + String(i + 1).padStart(2, '0');
          let wall = matName(r.wall || Tp.wall);
          if (Tp.wet) { const t = r.tile || { mat: 'tile-white-big', h: 'full' }; wall = 'Plytelės ' + (t.h === 'full' ? 'iki lubų' : 'iki ' + t.h + ' cm') + (t.h === 'full' ? '' : '; ' + wall); }
          tot += N.Core.areas.roomArea(p, r);
          rows.push([nr, r.name || Tp.name || '', N.levelShort ? N.levelShort(li) : N.levelName(li), N.fmtN(N.Core.areas.roomArea(p, r), 2), matName(r.floor || Tp.floor), wall, Tp.garage ? '–' : matName(r.ceil || 'ceil-gk-white'), N.getLevel(p, li).height + ' cm']);
        });
      });
      const cols = [['Nr.', 14], ['Patalpa', 52], ['Aukštas', 18], ['Plotas, m²', 20], ['Grindys', 52], ['Sienos', 62], ['Lubos', 38], ['Aukštis', 13]];
      const tw = W - 2 * M, sum = cols.reduce((s, c) => s + c[1], 0);
      const cx = []; let acc = M;
      cols.forEach((c) => { cx.push(acc); acc += (c[1] / sum) * tw; });
      let y = 0, first = true;
      const head = () => {
        page('Patalpų žiniaraštis', 'Patalpos, plotai ir apdaila (grindys, sienos, lubos).', first ? 'Patalpų žiniaraštis' : null);
        first = false;
        y = 32 * K;
        doc.setFillColor(242, 244, 247); doc.rect(M, y - 4.2 * FK, tw, 6.2 * FK, 'F');
        setF(8.5, true, INK); cols.forEach((c, i) => (i === 3 ? T(c[0], cx[4] - 4, y, { align: 'right' }) : T(c[0], cx[i] + 1.5, y)));
        y += 7 * FK;
      };
      head();
      const lim = H - 16 * K;
      rows.forEach((r, ri) => {
        if (y > lim) head();
        if (ri % 2) { doc.setFillColor(249, 250, 251); doc.rect(M, y - 4 * FK, tw, 5.6 * FK, 'F'); }
        r.forEach((v, i) => {
          setF(8.5, i === 0, i === 0 ? BLUE : INK);
          const wmax = (i < cols.length - 1 ? cx[i + 1] : M + tw) - cx[i] - 3;
          let s = String(v);
          while (s.length > 3 && doc.getTextWidth(lt(s)) > wmax) s = s.slice(0, -2) + '…';
          if (i === 3) T(s, cx[i + 1] - 4, y, { align: 'right' }); else T(s, cx[i] + 1.5, y);
        });
        y += 5.6 * FK;
      });
      doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.line(M, y - 3.4 * FK, M + tw, y - 3.4 * FK);
      setF(9, true, INK); T('Iš viso', cx[1] + 1.5, y + 1); T(N.fmtN(tot, 2), cx[4] - 4, y + 1, { align: 'right' });

      // specifikacija
      page('Apdailos ir medžiagų specifikacija', 'Pagrindinės medžiagos ir gaminiai pagal projektą.', 'Medžiagų specifikacija');
      const ex = p.exterior || {};
      const R = N.ROOF_TYPES[p.roof.type] || {};
      const win = p.openings.filter((o) => o.kind === 'window');
      const doors = p.openings.filter((o) => o.kind === 'door');
      const extDoors = doors.filter((o) => (N.DOOR_TYPES[o.type] || {}).ext);
      const winA = win.reduce((s, o) => s + (o.w * o.h) / 1e4, 0);
      const frames = {}; win.forEach((o) => { const k = (N.WIN_FRAMES[o.frame] || N.WIN_FRAMES.pvc).name; frames[k] = (frames[k] || 0) + 1; });
      const colName = (c) => { const f = (N.FRAME_COLORS || []).find((x) => x[0].toLowerCase() === String(c || '').toLowerCase()); return f ? f[1] : c || ''; };
      const styles = {}; win.forEach((o) => { const k = (N.WIN_STYLES[o.style] || {}).name || 'Langas'; styles[k] = (styles[k] || 0) + 1; });
      const dtypes = {}; doors.forEach((o) => { const k = (N.DOOR_TYPES[o.type] || {}).name || 'Durys'; dtypes[k] = (dtypes[k] || 0) + 1; });
      let I = null; try { I = N.insulOf ? N.insulOf(p) : null; } catch (e) { N.reportError('export.sluoksniai', e); }
      const insN = (t) => (N.INSUL_TYPES && N.INSUL_TYPES[t] ? N.INSUL_TYPES[t].name : t);
      const fmtCount = (o) => Object.entries(o).map(([k, v]) => k + ' – ' + v + ' vnt.').join('; ');
      const groups = [
        ['Fasadas', [
          ['Pagrindinė apdaila', N.MAT[ex.facade] ? N.MAT[ex.facade].name : '–', N.MAT[ex.facade] && N.MAT[ex.facade].color],
          ...(ex.upper && N.MAT[ex.upper] ? [['Viršutinio aukšto apdaila', N.MAT[ex.upper].name, N.MAT[ex.upper].color]] : []),
          ...(ex.accent && N.MAT[ex.accent] ? [['Akcentai', N.MAT[ex.accent].name, N.MAT[ex.accent].color]] : []),
          ['Cokolis', 'Dekoratyvinis tinkas / plytelės, spalva', ex.plinth],
          ...(I ? [['Sienų šiltinimas', insN(I.type) + ', ' + I.wall + ' cm']] : []),
        ]],
        ['Stogas', [
          ['Stogo tipas', (R.name || '') + (R.flat ? '' : ', nuolydis ' + p.roof.pitch + '°')],
          ['Danga', R.flat ? (p.roof.type === 'green' ? 'Žalias stogas ant hidroizoliacinės membranos' : 'Bituminė / PVC membrana') : N.MAT[p.roof.cover] ? N.MAT[p.roof.cover].name : '–', !R.flat && N.MAT[p.roof.cover] && N.MAT[p.roof.cover].color],
          ...(I ? [['Stogo šiltinimas', I.roof + ' cm']] : []),
          ...(N.roofWindows && N.roofWindows(p).length ? [['Stoglangiai ir frontonėliai', N.roofWindows(p).length + ' vnt.']] : []),
        ]],
        ['Langai', [
          ['Kiekis ir plotas', win.length + ' vnt., ' + N.fmtN(winA, 1) + ' m²'],
          ['Profilis', fmtCount(frames) || '–'],
          ['Rėmų spalva', colName(ex.frame), ex.frame],
          ['Tipai', fmtCount(styles) || '–'],
        ]],
        ['Durys', [
          ['Lauko durys', extDoors.length + ' vnt.'],
          ['Tipai', fmtCount(dtypes) || '–'],
        ]],
        ['Konstrukcijos', [
          ['Išorinės sienos', ((N.STRUCTURES || {})[ex.structure] || 'Keraminiai blokeliai') + ', ' + p.settings.extWall + ' cm'],
          ['Pertvaros', ((N.PARTITIONS || {})[ex.partition] || 'Gipso kartono pertvaros') + ', ' + p.settings.intWall + ' cm'],
          ['Perdangos', (N.SLABS || {})[ex.slabType] || 'Gelžbetoninė perdanga'],
          ['Pamatai', (N.FOUNDATIONS || {})[ex.foundation] || 'Juostiniai pamatai'],
          ...(I ? [['Grindų šiltinimas', I.floor + ' cm']] : []),
        ]],
      ];
      const heat = (N.HEATING || {})[(p.utilities || {}).heat || 'INZ-02'];
      if (heat) groups.push(['Inžinerija', [['Šildymas', heat.name], ['Vėdinimas', (p.utilities || {}).recup === false ? 'Natūralus' : 'Rekuperacinė sistema']]]);
      const colW = (W - 2 * M - 10 * K) / 2;
      let col = 0, y2 = 32 * K;
      const ys = [32 * K, 32 * K];
      groups.forEach(([g, items]) => {
        const need = (7 + items.length * 6) * FK;
        col = ys[0] <= ys[1] ? 0 : 1;
        if (ys[col] + need > H - 14 * K) col = 1 - col;
        const x = M + col * (colW + 10 * K);
        y2 = ys[col];
        setF(10, true, BLUE); T(g.toUpperCase(), x, y2); y2 += 5.5 * FK;
        items.forEach(([a, b, c]) => {
          setF(9, false, MUT); T(a, x, y2);
          const bx = x + colW * 0.38;
          if (c && /^#/.test(c)) { doc.setFillColor(c); doc.setDrawColor(200, 200, 200); doc.rect(bx, y2 - 3 * FK, 4 * FK, 4 * FK, 'FD'); }
          setF(9, true, INK);
          const lines = doc.splitTextToSize(lt(b), colW * 0.62 - (c ? 6 * FK : 0));
          doc.text(lines, bx + (c ? 6 * FK : 0), y2);
          y2 += Math.max(1, lines.length) * 4.4 * FK + 1.4;
          doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(x, y2 - 3.6 * FK, x + colW, y2 - 3.6 * FK);
        });
        ys[col] = y2 + 5 * K;
      });
    }

    /* 7. Brėžiniai (drawings.js) */
    async function drawingPage(kind, arg, title, sub, tocName, box) {
      const D = N.Drawings, PXMM = A3 ? 4.6 : 5.5;
      const bw = box ? box.w : W - 2 * M, bh = box ? box.h : H - 40 * K;
      let S = 400;
      for (const s of (kind === 'int' ? [20, 25, 50, 75] : kind === 'det' ? [10, 15, 20] : []).concat([50, 100, 150, 200, 250, 300, 400])) {
        const r = D.contentSVG(p, kind, arg, { S: s, pxPerCm: 1, padMm: 1, color: kind === 'elev' && opts.spalvoti, widthMm: bw - 4 });
        if ((r.w * 10) / s <= bw && (r.h * 10) / s <= bh) { S = s; break; }
      }
      if (!box) page(title, sub, tocName);
      const r = D.contentSVG(p, kind, arg, { S, pxPerCm: (10 / S) * PXMM, padMm: 1, color: kind === 'elev' && opts.spalvoti, widthMm: bw - 4 });
      const iw = r.w / PXMM, ih = r.h / PXMM;
      const png = await svgToPng(r.svg, r.w, r.h, 0.8);
      const x = box ? box.x : M, y = box ? box.y : 28 * K;
      setF(9, false, MUT); T('M 1:' + S, x + bw, y - 2 * K, { align: 'right' });
      if (box && box.label) { setF(11, true, INK); T(box.label, x, y - 2 * K); }
      if (png) doc.addImage(png, 'JPEG', x + (bw - iw) / 2, y + (bh - ih) / 2, iw, ih, undefined, 'FAST');
      return S;
    }
    if (N.Drawings && hasRooms && (opts.fasadai || opts.pjuviai)) {
      const D = N.Drawings;
      const subD = 'Matmenys milimetrais, aukščiai metrais nuo ±0,000 (1 aukšto grindų).';
      try {
        if (opts.fasadai) {
          const bw = W - 2 * M, bh = (H - 50 * K) / 2;
          let first = true;
          for (const pair of [['S', 'N'], ['E', 'W']]) {
            page('Fasadai', subD, first ? 'Fasadai' : null);
            first = false;
            await drawingPage('elev', pair[0], '', '', null, { x: M, y: 32 * K, w: bw, h: bh, label: D.sideName(pair[0]) });
            await drawingPage('elev', pair[1], '', '', null, { x: M, y: 32 * K + bh + 10 * K, w: bw, h: bh, label: D.sideName(pair[1]) });
          }
        }
        if (opts.pjuviai) {
          let first = true;
          for (const sec of D.sectionsFor(p)) {
            await drawingPage('sect', sec, 'Pjūvis ' + sec.name + '–' + sec.name + ' (' + (D.lookName ? D.lookName(sec) : '') + ')', subD + ' Pjūvio linijos – aukštų planuose.', first ? 'Pjūviai' : null);
            first = false;
          }
          // pjūvio perspektyva A–A (persp-section.js): 3D vaizdas, nupjautas ta pačia plokštuma kaip brėžinys
          if (view3d && N.PerspSection && !N._pdfFast) {
            try {
              const tn = galleryTune || { frames: 12, k: 1 };
              // KRITIKA 1500 #7: vidus apdailintas (GRAFIKA-L atranka išjungta pjūvio metu – pdf-client.js sectRender)
              const ps = await (N.exportClientPDF_sect || N.PerspSection.render)(view3d, p, { w: Math.round(1800 * tn.k), h: Math.round(1100 * tn.k), frames: opts.frames || tn.frames, ao: (opts.frames || tn.frames) >= 10 ? undefined : false, shadow: tn.shadow });
              const j = ps && ps.url ? await toJpeg(ps.url, 1800, 0.86) : null;
              if (j) {
                page(N.PerspSection.caption(p), 'Pjūvio plokštuma – A–A linijoje, kaip brėžinyje. Pjūvio spalvos ir brūkšniuotė – pagal brėžinių legendą; žmonių figūros – masteliui.', 'Pjūvio perspektyva');
                const bw = W - 2 * M, bh = H - 40 * K, ar = j.w / j.h;
                let iw = bw, ih = bw / ar;
                if (ih > bh) { ih = bh; iw = bh * ar; }
                doc.addImage(j.url, 'JPEG', M + (bw - iw) / 2, 28 * K + (bh - ih) / 2, iw, ih, undefined, 'FAST');
              }
            } catch (e) { console.warn('Pjūvio perspektyva', e); }
          }
          await drawingPage('found', 0, 'Pamatų planas', ((N.FOUNDATIONS || {})[p.exterior.foundation] || 'Pamatai') + '. Ašys ir matmenys milimetrais.', 'Pamatų planas');
        }
      } catch (e) { console.error('Brėžiniai PDF', e); }
    }
    if (N.Drawings && N.Drawings.intRooms && opts.isklotines) {
      try {
        let first = true;
        for (const r of N.Drawings.intRooms(p)) {
          await drawingPage('int', r.id, 'Išklotinės – ' + (r.name || 'patalpa'), 'Sienų vaizdai iš patalpos vidaus: įranga, plytelės, angos. Matmenys milimetrais, aukščiai nuo švarių grindų.', first ? 'Virtuvės ir vonios išklotinės' : null);
          first = false;
        }
      } catch (e) { console.error('Išklotinės PDF', e); }
    }
    if (N.Details && opts.mazgai && hasRooms) {
      try {
        let first = true;
        for (const k of N.Details.list(p)) {
          page(N.Details.title(p, k), 'Tipinis mazgas iš projekto konstrukcijų: sluoksniai ir storiai (mm), U vertės, šilumos tilteliai. Tikslinti konstruktoriui.', first ? 'Statybiniai mazgai' : null);
          first = false;
          // R24: pastabos suskaičiuojamos prieš brėžinį – visos eilutės telpa virš poraštės (buvo nukerpamos po ketvirtos), brėžiniui paliekama vietos
          const DK = N.Drawings.kinds.det, notes = [];
          DK.notes(p, k, DK.build(p, k, 10).info).forEach((t) => {
            const warn = t.startsWith('⚠'); setF(8, warn);
            doc.splitTextToSize(lt(t.replace('⚠ ', '! ').replace(/Ψ/g, 'psi').replace(/λ/g, 'lambda')), W - 2 * M).forEach((l) => notes.push([l, warn]));
          });
          const nh = 12.5 * K + (notes.length - 1) * 3.8 * FK; // nuo lapo apačios iki pirmos pastabų eilutės
          await drawingPage('det', k, '', '', null, { x: M, y: 28 * K, w: W - 2 * M, h: H - 28 * K - Math.max(28 * K, nh + 4 * K) });
          let ny = H - Math.max(25 * K, nh);
          notes.forEach(([l, warn]) => { setF(8, warn, warn ? [212, 53, 28] : MUT); doc.text(l, M, ny); ny += 3.8 * FK; });
        }
      } catch (e) { console.error('Mazgai PDF', e); }
    }

    /* 8. Sąmata */
    if (opts.samata) {
      page('Sąmata', offer === 'client' ? 'Darbai ir medžiagos pagal statybos etapus. Kainos su PVM, eurais.' : offer === 'cost' ? 'Savikaina (be antkainio) pagal statybos etapus. Kainos su PVM, eurais.' : 'Darbai ir medžiagos pagal statybos etapus. Kainos su PVM, eurais.', 'Sąmata');
      let y = 32 * K;
      const xQ = W - M - 60 * K;
      const row = (a, b, c, bold, shade) => {
        if (y > H - 16 * K) { page('Sąmata (tęsinys)', null, null); y = 32 * K; }
        if (shade) { doc.setFillColor(242, 244, 247); doc.rect(M, y - 4.4 * FK, W - 2 * M, 6.4 * FK, 'F'); }
        setF(bold ? 10 : 8.5, bold, INK);
        T(a, M + 2, y); if (c) T(c, xQ, y, { align: 'right' }); T(b, W - M - 2, y, { align: 'right' });
        y += (bold ? 7 : 4.8) * FK;
      };
      est.stages.forEach((st) => {
        if (st.key === 'extras') { row('Tarpinė suma (sąmata be priedų)', N.fmtMoney(PS.base), null, true); y += 2; }
        row(st.name, N.fmtT(cp(st.cost)), st.key === 'extras' ? 'pagal grafiką' : Math.round(st.hours) + ' darbo val.', true, true); // darbo apimtis, ne trukmė (trukmė – P50)
        const agg = {};
        st.lines.forEach((l) => { const k2 = l.id + '|' + l.name.split(' – ')[0]; if (!agg[k2]) agg[k2] = { name: l.name.split(' – ')[0], q: 0, u: l.unit, t: 0 }; agg[k2].q += l.qty; agg[k2].t += l.t; });
        Object.values(agg).sort((a, b) => b.t - a.t).forEach((a) => row('   ' + a.name, N.fmtT(cp(a.t)), N.fmtN(a.q, 1) + ' ' + (a.u || '')));
        y += 2;
      });
      doc.setDrawColor(...INK); doc.setLineWidth(0.4); doc.line(M, y - 5.5 * FK, W - M, y - 5.5 * FK);
      // T33 / V2-E1: priedai – sąmatos etapas „Priedai pagal statybų grafiką“ (eilutės su kiekiais); suma viena
      row(offer === 'client' ? 'Iš viso (su PVM)' : 'Iš viso', N.fmtMoney(PS.total), durShort, true);
      if (PS.p50 != null) row('   ' + N.Price.rangeText(PS), '');
      if (PS.unc) row('   ' + N.Price.uncText(PS), '');
    }

    /* 9–10. Kitų modulių lapai (A4 dydžio, standartinis jų išdėstymas) */
    // T33: kitų modulių lapų kainos – užsakovui su antkainiu per aiškų parametrą (anksčiau – laikinai keičiamas globalus N.fmtT)
    const MO = { money: (v) => N.fmtMoney(v, { markup: offer === 'client' ? +pro.s.markup || 0 : 0 }) };
    const ext = async (fn, name) => {
      const n0 = pageNo();
      const origAdd = doc.addPage, origSet = doc.setFont;
      doc.addPage = function () { return origAdd.call(doc, 'a4', 'landscape'); };
      doc.setFont = function (f, st, w) { return origSet.call(doc, f === 'helvetica' ? FN : f, st, w); };
      try { await fn(); } catch (e) { console.warn(name, e); }
      finally { doc.addPage = origAdd; doc.setFont = origSet; }
      if (pageNo() > n0) toc.push([name, n0 + 1]);
    };
    if (opts.samata && N.PriceUnc && N.PriceUnc.pdfPage) await ext(() => N.PriceUnc.pdfPage(doc, p, lt, MO), 'Prielaidos ir nepatikrintos kainos'); // GRK-06 (agentas B2)
    if (opts.normos && N.Norms && N.Norms.pdfPage) await ext(() => N.Norms.pdfPage(doc, p, lt, MO), 'Plotai, energija ir normos');
    if (opts.inzinerija && N.Eng && N.Eng.pdfPages) await ext(() => N.Eng.pdfPages(doc, p, lt, MO), 'Inžinerinės sistemos');
    if (N.Statyb && N.Statyb.pdfPages) await ext(() => N.Statyb.pdfPages(doc, p, lt, MO), 'Konstrukcijų sluoksniai ir inžinerijos kiekiai'); // STATYB kabliukas: tik statybininko versijoje (statyb-dokumentai.js)

    /* Turinys */
    doc.setPage(tocPage);
    setF(16, true, INK); T('Turinys', M, 17 * K);
    {
      let y = 34 * K;
      toc.forEach(([t, pg], i) => {
        setF(12, false, INK); T(String(i + 1).padStart(2, '0'), M, y);
        // KRITIKA S50: ilgas pavadinimas neužlipa ant puslapio numerio – mažinamas šriftas (iki 9 pt)
        { const room = 150 * K - 12 * K - 12 * K; let fs = 12; while (fs > 9 && doc.getTextWidth(lt(t)) > room) { fs -= 0.5; setF(fs, false, INK); } }
        T(t, M + 12 * K, y);
        setF(12, true, BLUE); T(String(pg), M + 150 * K, y, { align: 'right' });
        doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, y + 2.6, M + 150 * K, y + 2.6);
        y += 9 * FK;
      });
      if (hero) imgFit(hero.url, hero.w, hero.h, M + 165 * K, 30 * K, W - M - (M + 165 * K), H * 0.5, 'shot0');
      setF(9, false, MUT);
      const notes = ['Dokumentas parengtas automatiškai pagal namo konfigūratoriaus projektą.', 'Brėžiniai – informaciniai; statybos leidimui reikalingas atestuoto architekto projektas.', offer === 'client' ? 'Kainos su PVM; pasiūlymas galioja iki ' + validTo + '.' : 'Kainos su PVM, eurais; kainos ir trukmė – orientacinės, pagal dabartinius pasirinkimus.'];
      // KRITIKA S50: pastabos laužomos lapo ribose (anksčiau ilgi sakiniai buvo nukerpami ties dešiniuoju kraštu)
      { const nx = M + 165 * K, nw = W - M - nx; let ny = 30 * K + H * 0.5 + 10 * K;
        notes.forEach((t) => { doc.splitTextToSize(lt(t), nw).forEach((ln) => { doc.text(ln, nx, ny); ny += 4.2 * FK; }); ny += 1.4 * FK; }); }
    }

    /* Antraštės ir poraštės, puslapių numeriai */
    const total = pageNo();
    for (let i = 2; i <= total; i++) {
      doc.setPage(i);
      const pw = doc.internal.pageSize.getWidth(), ph = doc.internal.pageSize.getHeight();
      const m = pw > 300 ? 14 * (420 / 297) : 14;
      const fk = pw > 300 ? 1.22 : 1;
      doc.setDrawColor(...BLUE); doc.setLineWidth(0.6); doc.line(m, 7, m + 10, 7);
      doc.setFont(FN, 'normal'); doc.setFontSize(7.5 * fk); doc.setTextColor(...MUT);
      doc.text(lt(pname), pw - m, 8, { align: 'right' });
      doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(m, ph - 9, pw - m, ph - 9);
      doc.text(lt(brand + ' · ' + date + (offer === 'client' ? ' · Pasiūlymas ' + offerNo : offer === 'cost' ? ' · VIDINIS DOKUMENTAS' : '')), m, ph - 5);
      doc.setFont(FN, 'bold'); doc.setTextColor(...INK);
      doc.text(String(i) + ' / ' + total, pw - m, ph - 5, { align: 'right' });
    }
    return doc.output('blob');
  };
})();
