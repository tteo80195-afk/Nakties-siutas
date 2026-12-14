/* KatGfx: laiptai ('stairs') ir turėklai ('railings') – 2D miniatiūra ir parametrinis 3D modelis (three.js, PBR).
   Laiptai: tiesūs, L (ketvirtis su aikštele arba su pasukamaisiais laipteliais), U (pusė posūkio su aikštele), sraigtiniai (Ø iš matmenų) –
   tipas iš sub / pavadinimo. Matmenys: plotis × bendras aukštis H (dims w × h; sraigtiniams Ø × H) arba „aukštis 2800“ pavadinime.
   Pakopų skaičius n parenkamas taip, kad h = H / n būtų 150–190 mm, o žingsnio formulė 2h + b ≈ 630 mm (riba 600–650);
   „10 pakopų“, „pakopa 220“, „gylis 250“ pavadinime – rankiniai parametrai (tada tikrinama atitiktis).
   Turėklai: stiklas, vertikalūs strypai (tarpas ≤ 100 mm), horizontalūs strypai, mediniai; ilgis × aukštis iš dims;
   numatytasis aukštis 900 mm laiptams, 1000 mm aikštelėms / balkonams (prielaida – tikslinama, STR 2.01.06 ir bendra praktika).
   Vienetai 3D – metrai, y aukštyn, pagrindas y = 0, centras x = z = 0. */
(function () {
  const N = window.N, K = N.KatGfx;
  const txt = (it) => ((it.sub || '') + ' ' + (it.name || '') + ' ' + (it.material || '')).toLowerCase();
  const num = (t, re) => { const m = t.match(re); return m ? +m[1].replace(',', '.') : 0; };

  /* ---------- Laiptų parametrai ---------- */
  const STEP = { target: 630, min: 600, max: 650, hMin: 150, hMax: 190, bMin: 220, bMax: 350 };
  function stairType(t) {
    if (/sraigt|spiral|vij/.test(t)) return 'spiral';
    if (/\bu\b|u-|u form|pusė posūk|puse posuk|180|half/.test(t)) return 'U';
    if (/\bl\b|l-|l form|ketvirt|90|posūk|posuk|quarter/.test(t)) return 'L';
    return 'straight';
  }
  function stairMaterial(t) {
    if (/beton|gelžbet|gelzbet|concrete/.test(t)) return 'concrete';
    if (/metal|plien|steel|nerūd|nerud|alium/.test(t)) return 'metal';
    return 'wood';
  }
  function stairParams(it) {
    const t = txt(it), d = it.dims || {};
    const type = stairType(t), mat = stairMaterial(t);
    const winders = type === 'L' && /laiptel|pasukam|winder/.test(t);
    let H = num(t, /aukšt\w*\s*(\d+(?:[.,]\d+)?)/) || num(t, /auksc\w*\s*(\d+(?:[.,]\d+)?)/);
    if (!H) H = d.h && d.h !== d.w ? d.h : (d.h >= 1500 ? d.h : 2800);
    const width = type === 'spiral' ? 0 : (d.w && d.w < H && d.w !== H ? d.w : 900);
    const diameter = type === 'spiral' ? (d.w && d.w !== H ? d.w : 1600) : 0;
    const nMan = num(t, /(\d+)\s*pakop/) || num(t, /n\s*=\s*(\d+)/);
    const hMan = num(t, /pakop\w*\s*(?:aukšt\w*\s*)?(\d+(?:[.,]\d+)?)\s*mm/) || num(t, /pakopa\s*(\d+(?:[.,]\d+)?)/);
    const bMan = num(t, /gyl\w*\s*(\d+(?:[.,]\d+)?)/);
    let n;
    if (nMan) n = Math.round(nMan);
    else if (hMan) n = Math.max(1, Math.round(H / hMan));
    else { // parenkama: h 150–190, 2h + b arčiausiai 630 su b 220–350, pirmenybė h ≈ 175
      let best = null;
      for (let k = Math.ceil(H / STEP.hMax); k <= Math.floor(H / STEP.hMin); k++) {
        const h = H / k, b = STEP.target - 2 * h, score = Math.abs(h - 175) + (b < STEP.bMin || b > STEP.bMax ? 100 : 0);
        if (!best || score < best.s) best = { k, s: score };
      }
      n = best ? best.k : Math.max(1, Math.round(H / 175));
    }
    const h = H / n;
    const b = bMan || Math.min(STEP.bMax, Math.max(STEP.bMin, STEP.target - 2 * h));
    const rule = 2 * h + b;
    const why = [];
    if (h > STEP.hMax) why.push(`pakopa per aukšta (${Math.round(h)} mm > ${STEP.hMax} mm)`);
    if (h < STEP.hMin) why.push(`pakopa per žema (${Math.round(h)} mm < ${STEP.hMin} mm)`);
    if (rule < STEP.min || rule > STEP.max) why.push(`2h + b = ${Math.round(rule)} mm už ribų ${STEP.min}–${STEP.max} mm`);
    const ok = !why.length;
    return { type, material: mat, winders, H, width, diameter, n, h, b, rule, ok, reason: ok ? 'atitinka: h 150–190 mm, 2h + b 600–650 mm' : why.join('; '),
      railMin: 900, note: 'prielaida – tikslinama' };
  }

  /* ---------- Turėklų parametrai ---------- */
  const BAR = { vertical: 0.02, horizontal: 0.02, wood: 0.04 };
  function railParams(it) {
    const t = txt(it), d = it.dims || {};
    const type = /stikl|glass/.test(t) ? 'glass' : /horizont/.test(t) ? 'horizontal' : /medi|wood|ąžuol|azuol|puš|pusi/.test(t) ? 'wood' : 'vertical';
    const place = /balkon|aikštel|aikstel|teras|landing|balcony/.test(t) ? 'landing' : 'stairs';
    const minH = place === 'landing' ? 1000 : 900;
    const L = d.w || 1200;
    let height = d.h && d.h !== d.w ? d.h : minH;
    const why = [];
    if (height < minH) why.push(`aukštis ${Math.round(height)} mm < ${minH} mm`);
    const tMm = (BAR[type] || 0.02) * 1000;
    let bars = 0, gap = 0;
    const span = L; // tarp galinių stulpų
    if (type === 'vertical' || type === 'wood') { bars = Math.max(0, Math.ceil((span - 100) / (100 + tMm))); gap = (span - bars * tMm) / (bars + 1); }
    else if (type === 'horizontal') { const free = height - 100 - 40; bars = Math.max(0, Math.ceil((free - 100) / (100 + tMm))); gap = (free - bars * tMm) / (bars + 1); }
    if (gap > 100) why.push(`tarpas ${Math.round(gap)} mm > 100 mm`);
    const posts = Math.max(2, Math.ceil(L / 1200) + 1);
    return { type, place, length: L, height, minHeight: minH, bars, gap, posts, ok: !why.length, reason: why.length ? why.join('; ') : 'atitinka', note: 'prielaida – tikslinama' };
  }

  /* ---------- PBR medžiagos (procedūrinės tekstūros talpykloje) ---------- */
  const texCache = {};
  const mkCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  function texFor(kind, hex, THREE) {
    const key = kind + hex;
    if (texCache[key]) return texCache[key];
    const c = mkCanvas(128, 128), x = c.getContext('2d'), r = K.rng(key);
    x.fillStyle = hex; x.fillRect(0, 0, 128, 128);
    if (kind === 'wood') { for (let i = 0; i < 40; i++) { x.strokeStyle = K.shade(hex, (r() - 0.5) * 0.25); x.lineWidth = 1 + r() * 2; const y = r() * 128; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(40, y + (r() - 0.5) * 6, 90, y + (r() - 0.5) * 6, 128, y); x.stroke(); } }
    else { for (let i = 0; i < 900; i++) { x.fillStyle = K.shade(hex, (r() - 0.5) * (kind === 'concrete' ? 0.2 : 0.08)); x.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 2); } }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    return (texCache[key] = tx);
  }
  function material(kind, hex, THREE) {
    if (kind === 'glass') return new THREE.MeshStandardMaterial({ color: hex || '#cfe6ea', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.35 });
    const base = kind === 'metal' ? { roughness: 0.35, metalness: 0.85 } : kind === 'concrete' ? { roughness: 0.9, metalness: 0 } : { roughness: 0.6, metalness: 0 };
    return new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', map: texFor(kind, hex, THREE) }, base));
  }
  const defHex = (kind, it) => (/#[0-9a-f]{3,6}|ncs|balt|juod|pilk|ąžuol|ruda|riešut/i.test(String(it.color || '')) ? it.hex : kind === 'wood' ? '#b8925c' : kind === 'concrete' ? '#a7a39c' : kind === 'metal' ? '#3a3d42' : it.hex);

  /* ---------- 3D: laiptai ---------- */
  function box(THREE, m, w, h, d, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; }
  // tiesus maršas: pakopos k = 1..cnt, viršus y0 + k·h; kryptis +z nuo (x0, z0); grąžina galą
  function flight(THREE, g, P, m, cnt, y0, x0, z0, dir, W) {
    const h = P.h / 1000, b = P.b / 1000, t = Math.min(0.05, h * 0.3);
    const ax = dir === 'x' ? 1 : dir === '-x' ? -1 : 0, az = dir === 'z' ? 1 : dir === '-z' ? -1 : 0;
    for (let k = 1; k <= cnt; k++) {
      const top = y0 + k * h, along = (k - 0.5) * b;
      const solid = P.material === 'concrete';
      const hh = solid ? top : t, cy = solid ? top / 2 : top - t / 2;
      const cx = x0 + ax * along, cz = z0 + az * along;
      g.add(box(THREE, m, ax ? b : W, hh, ax ? W : b, cx, cy, cz));
    }
    if (P.material !== 'concrete' && cnt > 0) { // dvi sijos (kosoūrai) – nuožulnios plokštės iki paskutinės pakopos apačios
      const run = cnt * b, rise = cnt * h - t;
      for (const s of [-1, 1]) {
        // sijos viršutinė briauna eina per pakopų galinius apatinius kampus (y = x·h/b − t), todėl pakopos remiasi ant sijos, o ne yra jos uždengtos;
        // sijos aukštis d (statmenai ~ 0,2 m), apačia nukirpta ties grindimis
        const d = 0.22, xd = Math.min(run, ((t + d) * b) / h);
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(run, rise); sh.lineTo(run, Math.max(0, rise - d)); sh.lineTo(xd, 0); sh.closePath();
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false });
        const o = new THREE.Mesh(geo, m);
        // shape x → kryptis, y → aukštis; extrude z → skersai
        const ang = ax === 1 ? 0 : ax === -1 ? Math.PI : az === 1 ? -Math.PI / 2 : Math.PI / 2;
        o.rotation.y = ang;
        const off = s * (W / 2 - 0.02);
        const px = -az * off, pz = ax * off; // skersinis poslinkis
        o.position.set(x0 + px - Math.sin(ang) * 0.02, y0, z0 + pz - Math.cos(ang) * 0.02);
        g.add(o);
      }
    }
    return { x: x0 + ax * cnt * (P.b / 1000), z: z0 + az * cnt * (P.b / 1000), y: y0 + cnt * h };
  }
  function buildStairs(it, THREE) {
    const P = stairParams(it), g = new THREE.Group(); g.name = 'laiptai';
    const kind = P.material, hex = defHex(kind, it), m = material(kind, hex, THREE);
    const h = P.h / 1000, W = P.width / 1000, H = P.H / 1000, t = Math.min(0.05, h * 0.3);
    const slab = (w, d, top, cx, cz) => g.add(box(THREE, m, w, kind === 'concrete' ? top : t, d, cx, kind === 'concrete' ? top / 2 : top - t / 2, cz));
    if (P.type === 'spiral') {
      const R = P.diameter / 2000, rc = 0.06, step = Math.min(Math.PI / 6, (P.b / 1000) / (R * 0.6));
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(rc, rc, H, 16), material('metal', '#3a3d42', THREE)).translateY(H / 2));
      for (let k = 1; k <= P.n; k++) {
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, R, 0, step * 1.05, false); sh.lineTo(0, 0);
        const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 6 }), m);
        o.rotation.x = -Math.PI / 2; o.rotation.z = k * step; o.position.y = k * h - t; g.add(o);
      }
    } else if (P.type === 'straight') {
      flight(THREE, g, P, m, P.n, 0, 0, 0, 'z', W);
    } else if (P.type === 'L') {
      const nw = P.winders ? 2 : 1; // aikštelė = 1 pakopa, laipteliai = 2 trikampės pakopos
      const n1 = Math.ceil((P.n - nw) / 2), n2 = P.n - nw - n1;
      const e = flight(THREE, g, P, m, n1, 0, 0, 0, 'z', W);
      const cz = e.z + W / 2;
      if (!P.winders) slab(W, W, e.y + h, 0, cz);
      else for (let i = 0; i < 2; i++) {
        const top = e.y + (i + 1) * h, sh = new THREE.Shape();
        if (i === 0) { sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(-W / 2, W); } else { sh.moveTo(W / 2, 0); sh.lineTo(W / 2, W); sh.lineTo(-W / 2, W); }
        sh.closePath();
        const th = kind === 'concrete' ? top : t;
        const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }), m);
        o.rotation.x = Math.PI / 2; o.position.set(0, top, e.z); g.add(o);
      }
      flight(THREE, g, P, m, n2, e.y + nw * h, W / 2, cz, 'x', W);
    } else { // U
      // U laiptų plotis matmenyse – bendras abiejų maršų (su tarpu); jei pateiktas siauras (≤ 1,2 m) – tai vieno maršo plotis
      const gap = 0.1, Wf = W > 1.2 ? (W - gap) / 2 : W;
      const n1 = Math.ceil((P.n - 1) / 2), n2 = P.n - 1 - n1;
      const e = flight(THREE, g, P, m, n1, 0, 0, 0, 'z', Wf);
      slab(2 * Wf + gap, Wf, e.y + h, (Wf + gap) / 2, e.z + Wf / 2);
      flight(THREE, g, P, m, n2, e.y + h, Wf + gap, e.z, '-z', Wf);
    }
    // centravimas: pagrindas y = 0, centras x = z = 0
    const bb = new THREE.Box3().setFromObject(g, true), c = bb.getCenter(new THREE.Vector3());
    const root = new THREE.Group(); root.name = 'laiptai'; g.position.set(-c.x, -bb.min.y, -c.z); root.add(g); root.userData.params = P;
    return root;
  }

  /* ---------- 3D: turėklai ---------- */
  function buildRail(it, THREE) {
    const P = railParams(it), g = new THREE.Group(); g.name = 'turėklai';
    const L = P.length / 1000, Hr = P.height / 1000;
    const woodish = P.type === 'wood';
    const fk = woodish ? 'wood' : 'metal', hex = defHex(fk, it), mf = material(fk, hex, THREE);
    const ps = woodish ? 0.07 : 0.04, top = woodish ? 0.06 : 0.045, x0 = -L / 2;
    for (let i = 0; i < P.posts; i++) { const x = x0 + ps / 2 + (L - ps) * i / (P.posts - 1); g.add(box(THREE, mf, ps, Hr - top, ps, x, (Hr - top) / 2, 0)); }
    g.add(box(THREE, mf, L, top, top + 0.01, 0, Hr - top / 2, 0)); // porankis
    g.add(box(THREE, mf, L, 0.03, 0.03, 0, 0.1 + 0.015, 0)); // apatinis skersinis
    const tb = (BAR[P.type] || 0.02);
    if (P.type === 'glass') g.add(box(THREE, material('glass', '#cfe6ea', THREE), L - 2 * ps, Hr - top - 0.15, 0.012, 0, 0.13 + (Hr - top - 0.15) / 2, 0));
    else if (P.type === 'horizontal') {
      const y0 = 0.13, free = (P.height - 140) / 1000, gap = P.gap / 1000;
      for (let k = 1; k <= P.bars; k++) g.add(box(THREE, mf, L - 2 * ps, tb, tb, 0, y0 + k * gap + (k - 0.5) * tb, 0));
      void free;
    } else {
      const gap = P.gap / 1000, hh = Hr - top - 0.13;
      for (let k = 1; k <= P.bars; k++) g.add(box(THREE, mf, tb, hh, tb, x0 + k * gap + (k - 0.5) * tb, 0.13 + hh / 2, 0));
    }
    g.userData.params = P;
    return g;
  }

  /* ---------- 2D miniatiūros ---------- */
  function thumbStairs(ctx, it, s, R) {
    const P = stairParams(it), kind = P.material, hex = defHex(kind, it);
    R.studio(ctx, s); R.floorShadow(ctx, s / 2, s * 0.88, s * 0.42, s * 0.05, 0.2);
    ctx.lineJoin = 'round';
    if (P.type === 'spiral') { // planas
      const cx = s / 2, cy = s * 0.48, r = s * 0.36, n = Math.min(P.n, 18);
      for (let k = 0; k < n; k++) { const a0 = -Math.PI / 2 + k * (Math.PI * 1.6 / n), a1 = a0 + Math.PI * 1.6 / n;
        ctx.fillStyle = K.shade(hex, -0.25 + 0.4 * k / n); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1, s / 160); ctx.stroke(); }
      ctx.fillStyle = '#3a3d42'; ctx.beginPath(); ctx.arc(cx, cy, s * 0.04, 0, Math.PI * 2); ctx.fill();
      return;
    }
    // šoninis vaizdas su perspektyva (gylis į viršų dešinėn)
    const n = Math.min(P.n, 20), x0 = s * 0.12, y0 = s * 0.86, run = s * 0.62, rise = s * 0.66, dw = s * 0.12, dh = -s * 0.07;
    const sx = run / n, sy = rise / n;
    for (let k = 0; k < n; k++) {
      const x = x0 + k * sx, y = y0 - (k + 1) * sy;
      ctx.fillStyle = K.shade(hex, 0.18); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sx, y); ctx.lineTo(x + sx + dw, y + dh); ctx.lineTo(x + dw, y + dh); ctx.closePath(); ctx.fill();
      ctx.fillStyle = K.shade(hex, -0.12); ctx.fillRect(x, y, sx, kind === 'concrete' ? y0 - y : sy * 0.35);
    }
    if (kind !== 'concrete') { ctx.strokeStyle = K.shade(hex, -0.35); ctx.lineWidth = s / 40; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + run, y0 - rise + sy * 0.4); ctx.stroke(); }
    if (P.type !== 'straight') { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.font = `bold ${Math.round(s / 7)}px sans-serif`; ctx.fillText(P.type, s * 0.08, s * 0.2); }
    if (!P.ok) { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(s * 0.88, s * 0.12, s * 0.05, 0, Math.PI * 2); ctx.fill(); }
  }
  function thumbRail(ctx, it, s, R) {
    const P = railParams(it), wood = P.type === 'wood', hex = defHex(wood ? 'wood' : 'metal', it);
    R.studio(ctx, s);
    const x0 = s * 0.08, x1 = s * 0.92, yb = s * 0.82, yt = s * 0.82 - s * 0.6 * (P.height / 1100), w = x1 - x0, k = w / P.length;
    ctx.fillStyle = '#d9d5ce'; ctx.fillRect(0, yb, s, s - yb);
    ctx.fillStyle = hex;
    const pw = Math.max(2, s / 32);
    for (let i = 0; i < P.posts; i++) ctx.fillRect(x0 + (w - pw) * i / (P.posts - 1), yt, pw, yb - yt);
    ctx.fillRect(x0, yt - pw * 0.3, w, pw * 0.9);
    if (P.type === 'glass') { ctx.fillStyle = 'rgba(150,200,210,0.45)'; ctx.fillRect(x0 + pw, yt + pw, w - 2 * pw, yb - yt - 2 * pw); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = s / 64; ctx.beginPath(); ctx.moveTo(x0 + w * 0.3, yt + s * 0.1); ctx.lineTo(x0 + w * 0.45, yt + s * 0.05); ctx.stroke(); }
    else if (P.type === 'horizontal') { const g = (yb - yt) / (P.bars + 1); for (let j = 1; j <= P.bars; j++) ctx.fillRect(x0, yt + j * g, w, Math.max(1, s / 128)); }
    else { const bw = Math.max(1, (wood ? 40 : 20) * k), g = w / (P.bars + 1); for (let j = 1; j <= P.bars; j++) ctx.fillRect(x0 + j * g - bw / 2, yt, bw, yb - yt); }
  }

  K.register('stairs', { label: 'Laiptai', thumb: thumbStairs });
  K.register('railings', { label: 'Turėklai', thumb: thumbRail });
  K.register3d('stairs', { label: 'Laiptai', params: stairParams, build: buildStairs });
  K.register3d('railings', { label: 'Turėklai', params: railParams, build: buildRail });
  K.StairGfx = { stairParams, railParams, STEP };
})();
