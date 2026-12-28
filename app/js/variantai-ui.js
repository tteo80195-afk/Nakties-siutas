/* VARIANTAI: pasirinkimo skydelis – kategorijos, filtrai (kainos lygis, stilius, tipas, kaina nuo–iki, paieška), kortelės su vaizdu,
   detalė su 3D peržiūra (N.KatGfx) ir „Pasirinkti“. Savarankiškas komponentas: N.VariantaiUI.mount(host, { kategorija, onPick, base }).
   Reikia: vendor/three.min.js, katgfx/*.js, variantai-katalogas.js. Visi laukai ir mygtukai pavadinti žodžiais (valdymui ir per DDI naršyklėje).
   Nieko neskaičiuoja pats – rodo tai, ką pateikia N.Variantai (katalogo kainos, lygiai, stiliai). */
(function () {
  const N = (window.N = window.N || {});
  const UI = (N.VariantaiUI = N.VariantaiUI || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PAGE = 48;
  const CSS = `.vk{font:var(--fs-md,14px)/1.4 system-ui,sans-serif;color:var(--ink,#111317);display:grid;gap:var(--sp-3,12px)}
.vk button,.vk input,.vk select{font:inherit;color:inherit}
.vk-tabs,.vk-chips{display:flex;flex-wrap:wrap;gap:6px}
.vk-tabs button,.vk-chips button{border:1px solid var(--line,#e4e6eb);background:var(--card,#fff);border-radius:var(--r-pill,999px);padding:5px 12px;cursor:pointer}
.vk-tabs button[aria-pressed=true],.vk-chips button[aria-pressed=true]{background:var(--blue,#2340ff);border-color:var(--blue,#2340ff);color:#fff}
.vk-chips button[disabled]{opacity:.45;cursor:default}
.vk-row{display:flex;flex-wrap:wrap;gap:var(--sp-3,12px);align-items:end}
.vk-row label{display:grid;gap:2px;font-size:var(--fs-sm,12.5px);color:var(--mut,#5d6573)}
.vk-row input,.vk-row select{border:1px solid var(--line,#e4e6eb);background:var(--card,#fff);border-radius:var(--r-sm,6px);padding:6px 8px;min-width:90px}
.vk-n{color:var(--mut,#5d6573)}
.vk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:var(--sp-3,12px)}
.vk-kort{border:1px solid var(--line,#e4e6eb);background:var(--card,#fff);border-radius:var(--r-md,10px);padding:8px;text-align:left;cursor:pointer;display:grid;gap:4px;align-content:start}
.vk-kort:hover,.vk-kort[aria-pressed=true]{border-color:var(--blue,#2340ff)}
.vk-kort canvas{width:100%;aspect-ratio:1;border-radius:var(--r-sm,6px);background:var(--soft2,#f5f6f8)}
.vk-kort b{font-weight:600;font-size:var(--fs-sm,12.5px);overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.vk-kaina{font-size:var(--fs-sm,12.5px);color:var(--ink2,#424955)}
.vk-zen{justify-self:start;font-size:var(--fs-xs,11px);font-weight:600;background:var(--good,#0f9d58);color:#fff;border-radius:var(--r-pill,999px);padding:1px 8px}.vk-tip{justify-self:start;font-size:var(--fs-xs,11px);background:var(--neutral-bg,#eef0f3);color:var(--ink2,#424955);border-radius:var(--r-pill,999px);padding:1px 8px}.vk-lyg{font-size:var(--fs-xs,11px);color:var(--mut,#5d6573)}
.vk-det{border:1px solid var(--line,#e4e6eb);background:var(--card,#fff);border-radius:var(--r-lg,16px);padding:var(--sp-4,16px);display:grid;grid-template-columns:minmax(220px,380px) 1fr;gap:var(--sp-4,16px)}
.vk-det[hidden]{display:none}
.vk-vaizdas{aspect-ratio:1;border-radius:var(--r-md,10px);background:var(--soft2,#f5f6f8);overflow:hidden;position:relative}
.vk-vaizdas canvas{width:100%;height:100%;display:block}
.vk-det table{border-collapse:collapse;font-size:var(--fs-sm,12.5px)}.vk-det td{padding:3px 10px 3px 0;vertical-align:top}.vk-det td:first-child{color:var(--mut,#5d6573)}
.vk-det .vk-btn{border:0;background:var(--blue,#2340ff);color:#fff;border-radius:var(--r-sm,6px);padding:8px 14px;cursor:pointer;margin-right:8px}
.vk-btn[disabled]{opacity:.5;cursor:not-allowed}.vk-msg{font-size:var(--fs-sm,12.5px);color:var(--mut,#5d6573)}.vk-msg.gerai{color:var(--good,#0f9d58)}.vk-msg.blogai{color:var(--bad,#d4351c)}
.vk-dlg{position:fixed;inset:0;background:rgba(10,12,20,.55);z-index:9999;display:grid;place-items:center;padding:16px}.vk-dlg>div{background:var(--paper,#fff);color:var(--ink,#111317);border-radius:var(--r-lg,16px);width:min(1100px,100%);max-height:92vh;overflow:auto;padding:var(--sp-4,16px);box-shadow:0 20px 60px rgba(0,0,0,.4)}.vk-dlg header{display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--sp-3,12px)}.vk-dlg h2{margin:0;font-size:var(--fs-xl,20px)}
.vk-det .vk-btn.antr{background:var(--neutral-bg,#eef0f3);color:var(--ink,#111317)}
@media(max-width:700px){.vk-det{grid-template-columns:1fr}}`;

  /** Modalinis langas su pasirinkimo skydeliu – vienas kvietimas iš bet kurio skydelio:
      N.VariantaiUI.dialog({ kategorija: 'langai', ctx: { app: N.App }, poPasirinkimo: () => {} })
      Pasirinkus variantą N.VariantaiTaikymas.taikyk(rec, ctx) įrašo laukus į modelį ir kviečia app.commit() (3D ir kaina atsinaujina). */
  UI.dialog = (opts) => {
    opts = Object.assign({ taikomas: true, uzdaryti: true }, opts || {});
    const Tk = N.VariantaiTaikymas, V = N.Variantai;
    const ov = document.createElement('div'); ov.className = 'vk-dlg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Variantai');
    const box = document.createElement('div'), hd = document.createElement('header'), h = document.createElement('h2'), x = document.createElement('button'), body = document.createElement('div');
    h.textContent = opts.pavadinimas || 'Variantai – ' + (V.KATEGORIJOS[opts.kategorija] || opts.kategorija); x.type = 'button'; x.textContent = 'Uždaryti'; x.className = 'vk-uzdaryti';
    hd.append(h, x); box.append(hd, body); ov.appendChild(box); document.body.appendChild(ov);
    let m;
    const close = () => { document.removeEventListener('keydown', esc); if (m) m.destroy(); ov.remove(); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc); x.onclick = close; ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    m = UI.mount(body, Object.assign({}, opts, {
      kategorijos: opts.kategorijos || [opts.kategorija],
      tinka: opts.tinka || ((r) => (Tk ? Tk.tinka(r, opts.ctx) : { ok: true })),
      onPick: opts.onPick || ((r) => (Tk ? Tk.taikyk(r, opts.ctx) : { ok: false, reason: 'Nėra pritaikymo modulio.' })),
      poPasirinkimo: (r, res) => { if (opts.poPasirinkimo) opts.poPasirinkimo(r, res); if (opts.uzdaryti) setTimeout(close, 250); },
    }));
    return { close, mount: m, el: ov };
  };

  UI.mount = (host, opts) => {
    opts = opts || {};
    const V = N.Variantai, K = N.KatGfx;
    if (!document.getElementById('vk-css')) { const s = document.createElement('style'); s.id = 'vk-css'; s.textContent = CSS; document.head.appendChild(s); }
    host.innerHTML = '';
    host.classList.add('vk');
    /* pažymėtos durys: rodomi tik tos pačios grupės (lauko / vidaus) variantai – kitos grupės tipas modelyje netaikomas */
    const base = () => ({}); // (durų grupė netaikoma kaip filtras: kortelių skaičius = mygtuke nurodytam; kitos grupės tipą taikymas parenka pats)
    const S = { kat: opts.kategorija || 'langai', f: { stiliai: [], unikalus: true, rikiuok: 'ivairove', taikomas: !!opts.taikomas, objektai: opts.objektai || null, tipas: opts.tipas || null, cats: opts.cats || null }, rodyti: PAGE, sel: null, raw: null }; Object.assign(S.f, base());
    const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
    const tabs = el('div', 'vk-tabs'), filt = el('div', 'vk-filtrai'), sar = el('div', 'vk-grid'), daugiau = el('button', 'vk-daugiau', 'Rodyti daugiau'), det = el('div', 'vk-det');
    det.hidden = true; tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Kategorijos');
    host.append(tabs, filt, sar, daugiau, det);

    function renderTabs() {
      tabs.innerHTML = '';
      (opts.kategorijos || V.kategorijos().filter((k) => V.KATEGORIJOS[k] && k !== 'medziagos' && V.all(k).filter((r) => r.taikymas).length >= 3))  /* be 3D atitikmens (priedai, inžinerija) ar vos 1–2 variantai (šildymas, kol nėra tikrų gaminių) – nerodoma */.forEach((k) => {
        const b = el('button', '', esc(V.KATEGORIJOS[k] || k)); b.type = 'button'; b.setAttribute('aria-pressed', String(k === S.kat)); b.dataset.kat = k;
        b.onclick = () => { S.kat = k; S.f = { stiliai: [], unikalus: true, rikiuok: 'ivairove', taikomas: !!opts.taikomas, objektai: opts.objektai || null, tipas: opts.tipas || null, cats: opts.cats || null }; Object.assign(S.f, base()); S.rodyti = PAGE; closeDet(); renderAll(); };
        tabs.appendChild(b);
      });
    }
    function renderFilt() {
      const fc = V.facets(S.kat, S.f), tipai = Object.keys(V.facets(S.kat, Object.assign({}, S.f, { tipas: null })).tipai).sort();
      filt.innerHTML = '';
      const lyg = el('div', 'vk-chips'); lyg.setAttribute('role', 'group'); lyg.setAttribute('aria-label', 'Kainos lygis');
      [1, 2, 3].forEach((l) => {
        const on = S.f.lygis === l, b = el('button', '', esc(V.LYGIAI[l]) + ' (' + fc.lygiai[l] + ')'); b.type = 'button'; b.dataset.lygis = l; b.setAttribute('aria-pressed', String(on)); b.disabled = !on && !fc.lygiai[l];
        b.onclick = () => { S.f.lygis = on ? null : l; S.rodyti = PAGE; renderAll(); };
        lyg.appendChild(b);
      });
      const st = el('div', 'vk-chips'); st.setAttribute('role', 'group'); st.setAttribute('aria-label', 'Stilius');
      Object.keys(V.facets(S.kat, Object.assign({}, S.f, { stiliai: [] })).stiliai).sort().forEach((k) => {
        const on = S.f.stiliai.includes(k), b = el('button', '', esc(V.STILIAI[k] || k) + ' (' + (fc.stiliai[k] || 0) + ')'); b.type = 'button'; b.dataset.stilius = k; b.setAttribute('aria-pressed', String(on)); b.disabled = !on && !fc.stiliai[k];
        b.onclick = () => { S.f.stiliai = on ? S.f.stiliai.filter((x) => x !== k) : S.f.stiliai.concat(k); S.rodyti = PAGE; renderAll(); };
        st.appendChild(b);
      });
      const row = el('div', 'vk-row');
      const lab = (t, inner) => { const l = el('label', '', esc(t)); l.appendChild(inner); return l; };
      const num = (key, t) => { const i = el('input'); i.type = 'number'; i.min = '0'; i.step = '1'; i.value = S.f[key] == null ? '' : S.f[key]; i.setAttribute('aria-label', t); i.onchange = () => { S.f[key] = i.value === '' ? null : Math.max(0, +i.value); S.rodyti = PAGE; renderAll(); }; return lab(t, i); };
      const tp = el('select'); tp.setAttribute('aria-label', 'Tipas'); tp.innerHTML = '<option value="">Visi tipai</option>' + tipai.map((t) => `<option value="${esc(t)}"${S.f.tipas === t ? ' selected' : ''}>${esc(t)}</option>`).join('');
      tp.onchange = () => { S.f.tipas = tp.value || null; S.rodyti = PAGE; renderAll(); };
      const sr = el('select'); sr.className = 'vk-saltinis'; sr.setAttribute('aria-label', 'Rodyti');
      const nr = V.all(S.kat).filter((r) => r.saltinis.tipas === 'informatorius' && (!opts.taikomas || r.taikymas)).length;
      sr.innerHTML = '<option value="">Visi variantai ir gaminiai</option><option value="informatorius"' + (S.f.saltinis === 'informatorius' ? ' selected' : '') + '>Tik tikri gaminiai (' + nr + ')</option><option value="procedurinis"' + (S.f.saltinis === 'procedurinis' ? ' selected' : '') + '>Tik programos variantai</option>';
      sr.onchange = () => { S.f.saltinis = sr.value || null; S.rodyti = PAGE; renderAll(); };
      const so = el('select'); so.className = 'vk-rikiuok'; so.setAttribute('aria-label', 'Rikiuoti');
      so.innerHTML = '<option value="ivairove"' + (S.f.rikiuok === 'ivairove' ? ' selected' : '') + '>Įvairovė (pakaitomis pagal kainos grupę)</option><option value="kaina"' + (S.f.rikiuok === 'kaina' ? ' selected' : '') + '>Pagal kainą didėjančia tvarka</option>';
      so.onchange = () => { S.f.rikiuok = so.value; S.rodyti = PAGE; renderAll(); };
      const q = el('input'); q.type = 'search'; q.value = S.f.q || ''; q.placeholder = 'Pavadinimas, gamintojas…'; q.setAttribute('aria-label', 'Paieška');
      q.onchange = () => { S.f.q = q.value.trim() || null; S.rodyti = PAGE; renderAll(); };
      let qt = 0; // filtruoja rašant (be Enter): perpiešiamos tik kortelės ir skaičius, paieškos laukas neperkuriamas
      q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { S.f.q = q.value.trim() || null; S.rodyti = PAGE; renderGrid(); const v = host.querySelector('.vk-viso'); if (v) v.textContent = V.facets(S.kat, S.f).viso; }, 120); };
      const sena = el('input'); sena.type = 'checkbox'; sena.checked = !!S.f.rodykSenas; sena.id = 'vk-sena'; sena.onchange = () => { S.f.rodykSenas = sena.checked; renderAll(); };
      const slabel = el('label', '', ''); slabel.setAttribute('for', 'vk-sena'); slabel.append(sena, document.createTextNode(' Rodyti ir pasenusias kainas (> 90 d.)'));
      const nera = el('input'); nera.type = 'checkbox'; nera.checked = !!S.f.slepkBeKainos; nera.id = 'vk-nera'; nera.onchange = () => { S.f.slepkBeKainos = nera.checked; renderAll(); };
      const nlabel = el('label', '', ''); nlabel.setAttribute('for', 'vk-nera'); nlabel.append(nera, document.createTextNode(' Slėpti be kainos'));
      const clr = el('button', 'vk-valyti', 'Išvalyti filtrus'); clr.type = 'button'; clr.onclick = () => { S.f = { stiliai: [], unikalus: true, rikiuok: 'ivairove', taikomas: !!opts.taikomas, objektai: opts.objektai || null, tipas: opts.tipas || null, cats: opts.cats || null }; Object.assign(S.f, base()); S.rodyti = PAGE; renderAll(); };
      const cnt = el('span', 'vk-n', 'Rasta: <b class="vk-viso">' + fc.viso + '</b>' + (fc.kaina.min != null ? ' · kainos ' + Math.round(fc.kaina.min) + '–' + Math.round(fc.kaina.max) + ' €' : ''));
      row.append(num('min', 'Kaina nuo, €'), num('max', 'Kaina iki, €'), lab('Rodyti', sr), lab('Rikiuoti', so), lab('Tipas', tp), lab('Paieška', q), slabel, nlabel, clr, cnt);
      filt.append(lyg, st, row);
    }
    function priceTxt(r) { return V.kainaTekstas(r); }
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); paint(e.target); } }), { rootMargin: '200px' }) : null;
    function paint(c) { const r = V.byId[c.dataset.id]; if (!r) return; try { V.piesk(r, c, 160); } catch (e) { /* paliekama tuščia */ } }
    function renderGrid() {
      S.raw = V.filter(S.kat, S.f);
      sar.innerHTML = '';
      S.raw.slice(0, S.rodyti).forEach((r, i) => {
        const b = el('button', 'vk-kort'); b.type = 'button'; b.dataset.id = r.id; b.setAttribute('aria-pressed', String(S.sel === r.id));
        const c = el('canvas'); c.width = 160; c.height = 160; c.dataset.id = r.id;
        const real = r.saltinis.tipas === 'informatorius';
        b.append(c, el('b', '', esc(r.pavadinimas)), el('span', 'vk-kaina', esc(priceTxt(r))), el('span', 'vk-lyg', (r.kainosLygis ? esc(V.LYGIAI[r.kainosLygis]) : '') + (real && r.saltinis.parduotuve ? ' · ' + esc(r.saltinis.parduotuve) : '')));
        if (real) b.insertBefore(el('span', 'vk-zen', 'Tikras gaminys'), c.nextSibling);
        else if (r.saltinis.tipas === 'procedurinis') b.insertBefore(el('span', 'vk-tip', 'Tipinis variantas'), c.nextSibling);
        b.onclick = () => openDet(r.id);
        sar.appendChild(b); if (!io || i < PAGE) paint(c); else io.observe(c);
      });
      daugiau.hidden = S.raw.length <= S.rodyti; daugiau.type = 'button';
      daugiau.onclick = () => { S.rodyti += PAGE; renderGrid(); };
      if (!S.raw.length) sar.appendChild(el('p', 'vk-nera', 'Pagal šiuos filtrus nieko nerasta. Pabandykite išvalyti filtrus.'));
    }
    /* ---------- detalė: 3D (jei yra generatorius) arba didelė miniatiūra ---------- */
    let rend = null, raf = 0, obj = null;
    function closeDet() { const k = S.sel && [...sar.children].find((c) => c.dataset && c.dataset.id === S.sel); if (k) k.scrollIntoView({ block: 'nearest' }); S.sel = null; det.hidden = true; if (raf) cancelAnimationFrame(raf); raf = 0; if (rend) { rend.dispose(); rend = null; } det.innerHTML = ''; }
    function openDet(id) {
      const r = V.byId[id]; if (!r) return;
      S.sel = id; [...sar.children].forEach((c) => c.setAttribute && c.setAttribute('aria-pressed', String(c.dataset && c.dataset.id === id)));
      if (raf) cancelAnimationFrame(raf); if (rend) { rend.dispose(); rend = null; }
      const it = K.normalize(V.toKatRow(r)), g = K.gen3d(it), v = r.variantai || {}, p = v.parametrai || {};
      const rows = [['Kategorija', V.pavadinimas(r.kategorija) + (r.tipas ? ' · ' + r.tipas : '')], r.gamintojas ? ['Gamintojas', r.gamintojas] : null, r.matmenys ? ['Matmenys', r.matmenys.raw + ' mm'] : null,
        (v.spalvos || []).length ? ['Spalva', v.spalvos.join(', ')] : null, (v.medziagos || []).length ? ['Medžiaga', v.medziagos.join(', ')] : null,
        ...Object.keys(p).filter((k) => !/^(lizdai|medziaga)$/.test(k)).map((k) => [k[0].toUpperCase() + k.slice(1), p[k]]),
        ['Kaina', priceTxt(r)], r.kategorija === 'laiptai' ? ['Kaina sąmatoje', 'namo sąmatoje laiptai skaičiuojami pagal faktinę geometriją (anga, aikštelės, perdanga), todėl pokytis gali būti didesnis nei kortelės kaina'] : null, r.kainosLygis ? ['Kainos lygis', V.LYGIAI[r.kainosLygis]] : null, (r.stiliai || []).length ? ['Stiliai', r.stiliai.map((s) => V.STILIAI[s] || s).join(', ')] : null,
        r.saltinis.tipas === 'procedurinis' ? ['Tipinis variantas', 'tipinis pasirinkimas pagal programos modelį ir kainyną, ne konkretus gaminys'] : null,
        r.saltinis.tipas === 'informatorius' ? ['Tikras gaminys', 'taip – ' + (r.saltinis.parduotuve || 'parduotuvė') + (r.saltinis.data ? ', kaina patikrinta ' + r.saltinis.data : '')] : ['Šaltinis', 'projekto kainynas'],
        r.saltinis.tipas === 'informatorius' && V.arSena(r) ? ['Patikrinta', 'pasenę – kaina senesnė nei 90 d., nerodoma kaip tikras gaminys'] : null,
        r.saltinis.tipas === 'informatorius' && r.vizualas && r.vizualas.ekvivalentas ? ['3D ir modelio kaina', 'artimiausias programos modelio variantas (tipas, matmenys, spalva); parduotuvės kaina rodoma aukščiau'] : null,
        r.taikymas && (r.taikymas.netaikoma || []).length ? ['Pastaba', 'Programos modelyje šiuo metu netaikoma: ' + r.taikymas.netaikoma.join(', ')] : null,
        r.saltinis.nuoroda ? ['Nuoroda', `<a href="${esc(r.saltinis.nuoroda)}" target="_blank" rel="noopener">Atidaryti pas pardavėją</a>`] : null].filter(Boolean);
      det.hidden = false;
      // aprašas su „Pasirinkti“ yra po kortelių sąrašu – paspaudus kortelę jis parodomas iš karto (naujokas: „nieko neįvyksta“)
      requestAnimationFrame(() => det.scrollIntoView({ block: 'start' }));
      det.innerHTML = '<div class="vk-vaizdas"></div><div><h3>' + esc(r.pavadinimas) + '</h3><table>' + rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${/^<a /.test(String(b)) ? b : esc(b)}</td></tr>`).join('') + '</table><p></p></div>';
      const box = det.querySelector('.vk-vaizdas'), act = det.querySelector('p');
      const tk = opts.tinka ? opts.tinka(r) : { ok: true }, pick = el('button', 'vk-btn', 'Pasirinkti šį variantą'); pick.type = 'button'; pick.disabled = !tk.ok; if (!tk.ok) pick.title = tk.reason || '';
      const msg = el('span', 'vk-msg', tk.ok ? '' : esc(tk.reason || '')); msg.setAttribute('aria-live', 'polite');
      pick.onclick = () => { const res = opts.onPick ? opts.onPick(r, V) : null; if (res && typeof res === 'object') { msg.textContent = res.ok ? 'Pritaikyta: ' + (res.msg || r.pavadinimas) : (res.reason || 'Nepavyko pritaikyti'); msg.className = 'vk-msg ' + (res.ok ? 'gerai' : 'blogai'); if (res.ok && opts.poPasirinkimo) opts.poPasirinkimo(r, res); } };
      const cl = el('button', 'vk-btn antr', 'Uždaryti'); cl.type = 'button'; cl.onclick = closeDet; act.append(pick, cl, msg);
      const flat = () => { const c = el('canvas'); c.width = c.height = 380; box.appendChild(c); try { V.piesk(r, c, 380); } catch (e) { /* tuščia */ } };
      if (!g || !window.THREE) return flat();
      try {
        obj = g.build(it, window.THREE);
        rend = new window.THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rend.setSize(380, 380, false); rend.localClippingEnabled = true; box.appendChild(rend.domElement);
        const T = window.THREE, sc = new T.Scene(); sc.background = new T.Color('#ecebe7'); sc.add(new T.HemisphereLight(0xffffff, 0x8a8478, 1)); const sun = new T.DirectionalLight(0xffffff, 1.5); sun.position.set(3, 6, 4); sc.add(sun); sc.add(obj);
        const bb = new T.Box3().setFromObject(obj), size = bb.getSize(new T.Vector3()), ctr = bb.getCenter(new T.Vector3()), R = Math.max(size.x, size.y, size.z) * 1.9 + 0.3, cam = new T.PerspectiveCamera(40, 1, 0.01, 100);
        let yaw = 0.7; const loop = () => { yaw += 0.006; cam.position.set(ctr.x + R * Math.sin(yaw), ctr.y + R * 0.45, ctr.z + R * Math.cos(yaw)); cam.lookAt(ctr); rend.render(sc, cam); raf = requestAnimationFrame(loop); };
        loop();
      } catch (e) { if (rend) { rend.dispose(); rend = null; } box.innerHTML = ''; flat(); }
    }
    function renderAll() { renderTabs(); renderFilt(); renderGrid(); }
    const start = () => renderAll();
    const kats = opts.kategorijos || [S.kat];
    if (kats.every((k) => V.all(k).length)) start();
    else if (opts.base) V.load(opts.base).then(start);
    else V.ikelk(kats, opts.dataBase).then(start).catch(() => { host.textContent = 'Nepavyko įkelti variantų katalogo.'; });
    return { sel: () => S.sel, state: S, destroy: () => { closeDet(); host.innerHTML = ''; } };
  };
})();
