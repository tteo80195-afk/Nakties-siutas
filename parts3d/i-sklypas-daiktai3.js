/* ================= VISKAS NAMUOSE – SKLYPAS, 3 dalis (agentas L): nauji tipai (docs/VISKAS-NAMUOSE.md „Dar nėra“, APLINKA) =================
 * Sporto aikštelės (krepšinis, tenisas, lauko treniruokliai), ūkis (sandėliukas, kompostinė, daržo lysvės). Kiti – i-sklypas-daiktai4.js.
 * Kiekvienas tipas: 12 variantų = 3–4 formos × spalvų paletė (spalvos unikalios), 3 kainų lygiai (-e / optimalus / -p), 3D procedūrinis (bazė / med / high),
 * kolizija, sklypo skydelis (SK.TYPES). Kainos – kol KAINOS neįkainojo: esamas kainyno kodas × daugiklis pagal mano orientacinę eurų lentelę (price, fableKainos) – „prielaida – tikslinama“. */
(function () {
  const N = window.N = window.N || {}, T = window.THREE;
  if (!N || !T || !N.SkDaiktai) return;
  const SK = N.SkDaiktai, { mat, B, CY, SPH, lighten, WATER } = SK.kit, G = N.G;
  const SPECS = SK.NEWSPECS = SK.NEWSPECS || [];
  const hexNudge = (h, k) => '#' + (((parseInt(h.slice(1), 16) + k) & 0xffffff).toString(16).padStart(6, '0'));
  const DISC = (g, m, r, y, seg) => { const me = new T.Mesh(new T.CircleGeometry(r, seg || 32), m); me.rotation.x = -Math.PI / 2; me.position.y = y; me.receiveShadow = true; g.add(me); return me; };
  const LINE = (g, m, x0, z0, x1, z1, y, wd) => { const L = Math.hypot(x1 - x0, z1 - z0), me = B(g, m, -L / 2, 0, -(wd || 0.05) / 2, L / 2, 0.004, (wd || 0.05) / 2); me.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); me.rotation.y = -Math.atan2(z1 - z0, x1 - x0); me.castShadow = false; return me; };

  /** Naujo tipo aprašas: { cat, id, name, w, d, h, forms:[…], pal:[[pavadinimas, spalva, spalva2]…], eur:[eko, opt, prem], base:'APL-44', model(g,w,d,h,c,c2,form), box:true|false|fn(it,dm,u)→boxes, prefer } */
  function define(sp) {
    SPECS.push(sp);
    const vars = [];
    sp.forms.forEach((f, fi) => sp.pal.forEach((p) => vars.push([f + ', ' + p[0].toLowerCase(), hexNudge(p[1], fi * 3), p[2] || null, fi])));
    sp.vars = vars;
    SK.TYPES.push({ cat: sp.cat, fable: sp.id, name: sp.name, w: sp.w, d: sp.d, h: sp.h, price: sp.base, prefer: sp.prefer || 'rear', isNew: true });
    SK.FABLE[sp.id] = { n: sp.name, k: sp.eur, v: vars.map((v) => [v[0], v[1], v[2]]), m: [sp.w / 100, sp.d / 100, sp.h / 100], u: 'vnt' };
    SK.VAR[sp.cat] = vars;
    SK.FX[sp.cat] = N.FURN_EXT[sp.cat] = (g, w, d, h, c) => { const v = SK.variantOf(sp.cat, c); sp.model(g, w, d, h, c, v[2], v[3]); };
    SK.EXTRA_BOXY[sp.cat] = sp.box === false ? 0 : 1;
    let unit = 700; try { const u = N.unitPrice && N.unitPrice(sp.base, 1); unit = (u && (u.t || u)) || 700; if (!(unit > 0)) unit = 700; } catch (e) { unit = 700; }
    [['', 1], ['-e', 0], ['-p', 2]].forEach(([suf, li]) => {
      const id = sp.cat + suf;
      N.ITEMS[id] = { id, name: sp.name + (li === 0 ? ' (ekonominis)' : li === 2 ? ' (premium)' : ''), grp: 'Aplinka', w: sp.w, d: sp.d, h: sp.h, model: sp.cat, sym: 'rect', outdoor: true, mult: Math.max(0.05, sp.eur[li] / unit), sockets: 0, price: sp.base, colors: vars.map((v) => [v[1], v[0]]), fable: sp.id, fableKainos: sp.eur, skTier: li === 1 ? 0 : li === 0 ? 1 : 2, kw: sp.name.toLowerCase() + ' ' + (sp.kw || ''), hidden: !!suf };
      N.ITEMS[id].skTier = suf === '' ? 0 : suf === '-e' ? 1 : 2;
    });
  }
  SK.defineNew = define;

  /* ---------- 1) krepšinio aikštelė ---------- */
  const WHITE = () => mat('#f4f4f1', { roughness: 0.6 });
  function hoop(g, x, z, dir, tall) {
    const post = mat('#33373b', { roughness: 0.5, metalness: 0.6 });
    CY(g, post, x, 0, z, 0.07, 3.05, 10); B(g, post, x - 0.03, 3.0, z, x + dir * 0.9, 3.06, z + 0.03).position.z += 0;
    B(g, mat('#cfe8ee', { roughness: 0.05, transparent: true, opacity: 0.45 }), x + dir * 0.9 - 0.02, 2.9, z - 0.9, x + dir * 0.9 + 0.02, 3.95 - (tall ? 0 : 0.1), z + 0.9);
    const rim = new T.Mesh(new T.TorusGeometry(0.23, 0.012, 6, 20), mat('#e8501a', { roughness: 0.4 })); rim.rotation.x = Math.PI / 2; rim.position.set(x + dir * 1.18, 3.05, z); g.add(rim);
    const net = new T.Mesh(new T.CylinderGeometry(0.23, 0.14, 0.4, 10, 1, true), mat('#f4f4f1', { roughness: 0.9, transparent: true, opacity: 0.6, side: T.DoubleSide }, 'med')); net.position.set(x + dir * 1.18, 2.85, z); g.add(net);
  }
  define({
    cat: 'sk-krepsinis', id: 'aplinka-krepsinio-aiksteles', name: 'Krepšinio aikštelė', w: 1500, d: 800, h: 40, base: 'APL-44', eur: [5500, 11000, 24000], prefer: 'rear', kw: 'sportas krepsinis',
    forms: ['Pilna aikštė', 'Pusė aikštės', 'Su tvora'], pal: [['žalia', '#3e7d52', '#b24a3a'], ['raudona', '#a8433a', '#355f8c'], ['mėlyna', '#355f8c', '#c7a53a'], ['pilka su žalia', '#7b8084', '#3e7d52']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, ww = form === 1 ? hw : w, ox = form === 1 ? hw / 2 : 0, W = WHITE();
      B(g, mat('#6d7075', { roughness: 0.95 }), -hw - 0.15, 0, -hd - 0.15, hw + 0.15, 0.03, hd + 0.15);
      B(g, mat(c, { roughness: 0.75 }), -hw, 0.03, -hd, hw, 0.05, hd); B(g, mat(c2 || lighten(c, -0.2), { roughness: 0.75 }), -hw + 1.0, 0.05, -hd + 0.6, hw - 1.0, 0.052, hd - 0.6);
      const L = (x0, z0, x1, z1) => LINE(g, W, x0, z0, x1, z1, 0.054, 0.06);
      L(-hw + 0.3, -hd + 0.3, hw - 0.3, -hd + 0.3); L(-hw + 0.3, hd - 0.3, hw - 0.3, hd - 0.3); L(-hw + 0.3, -hd + 0.3, -hw + 0.3, hd - 0.3); L(hw - 0.3, -hd + 0.3, hw - 0.3, hd - 0.3);
      if (form !== 1) L(0, -hd + 0.3, 0, hd - 0.3);
      const c0 = new T.Mesh(new T.RingGeometry(1.75, 1.81, 40), W); c0.rotation.x = -Math.PI / 2; c0.position.set(0, 0.055, 0); if (form !== 1) g.add(c0);
      for (const sx of form === 1 ? [-1] : [-1, 1]) { LINE(g, W, sx * (hw - 0.3), -1.5, sx * (hw - 0.3 - 5.0), -1.5, 0.054, 0.06); LINE(g, W, sx * (hw - 0.3), 1.5, sx * (hw - 0.3 - 5.0), 1.5, 0.054, 0.06); LINE(g, W, sx * (hw - 0.3 - 5.0), -1.5, sx * (hw - 0.3 - 5.0), 1.5, 0.054, 0.06); }
      hoop(g, -hw + 0.1, 0, 1, true); if (form !== 1) hoop(g, hw - 0.1, 0, -1, true);
      if (form === 2) { // tvora aplink (tinklinė) – med
        const post = mat('#2f3338', { roughness: 0.6, metalness: 0.5 }, 'med'), mesh = mat('#8a8f94', { roughness: 0.6, transparent: true, opacity: 0.35 }, 'med');
        const n = Math.round(w / 2.5); for (let i = 0; i <= n; i++) { const x = -hw - 0.1 + ((w + 0.2) * i) / n; CY(g, post, x, 0, -hd - 0.12, 0.03, 3, 6, 0.03); CY(g, post, x, 0, hd + 0.12, 0.03, 3, 6, 0.03); }
        B(g, mesh, -hw - 0.1, 0.3, -hd - 0.125, hw + 0.1, 3, -hd - 0.115); B(g, mesh, -hw - 0.1, 0.3, hd + 0.115, hw + 0.1, 3, hd + 0.125);
        B(g, mesh, -hw - 0.125, 0.3, -hd - 0.12, -hw - 0.115, 3, hd + 0.12); B(g, mesh, hw + 0.115, 0.3, -hd - 0.12, hw + 0.125, 3, hd + 0.12);
      }
      CY(g, mat('#e8892f', { roughness: 0.7 }, 'high'), hw - 1.2, 0.05, hd - 0.7, 0.12, 0.24, 14); // kamuolys
    }
  });

  /* ---------- 2) teniso kortas ---------- */
  define({
    cat: 'sk-tenisas', id: 'aplinka-teniso-kortas', name: 'Teniso kortas', w: 2400, d: 1100, h: 40, base: 'APL-44', eur: [9000, 18000, 38000], prefer: 'rear', kw: 'sportas tenisas padel',
    forms: ['Kietas', 'Molis', 'Dirbtinė žolė', 'Padel'], pal: [['mėlyna', '#3a6ea5', '#4f8a5b'], ['žalia', '#4f8a5b', '#b4503a'], ['raudona', '#b4503a', '#3a6ea5']],
    model(g, w, d, h, c, c2, form) {
      const pad = form === 3, W = WHITE(), cw = pad ? 20 : 23.77, cd = pad ? 10 : 10.97, hw = Math.min(w / 2, cw / 2 + 0.6), hd = Math.min(d / 2, cd / 2 + 0.6);
      const surf = form === 1 ? '#b4543a' : form === 2 ? '#4a8a45' : c;
      B(g, mat(form === 1 ? '#a8472f' : c2 || lighten(c, -0.2), { roughness: 0.85 }), -w / 2, 0, -d / 2, w / 2, 0.03, d / 2);
      B(g, mat(surf, { roughness: form === 2 ? 1 : 0.8 }), -hw, 0.03, -hd, hw, 0.05, hd);
      const lw = 0.05, L = (x0, z0, x1, z1) => LINE(g, W, x0, z0, x1, z1, 0.054, lw), cx = pad ? 10 : 11.885, cz = pad ? 5 : 5.485;
      L(-cx, -cz, cx, -cz); L(-cx, cz, cx, cz); L(-cx, -cz, -cx, cz); L(cx, -cz, cx, cz);
      if (!pad) { L(-cx, -4.115, cx, -4.115); L(-cx, 4.115, cx, 4.115); L(-6.4, -4.115, -6.4, 4.115); L(6.4, -4.115, 6.4, 4.115); L(-6.4, 0, 6.4, 0); } else { L(-3, -cz, -3, cz); L(3, -cz, 3, cz); L(-3, 0, 3, 0); }
      const post = mat('#33373b', { roughness: 0.5, metalness: 0.6 });
      for (const sz of [-1, 1]) CY(g, post, 0, 0.05, sz * (cz + 0.9), 0.05, 1.07, 8);
      B(g, mat('#2b2e33', { roughness: 0.9, transparent: true, opacity: 0.85 }), -0.01, 0.55, -cz - 0.9, 0.01, 1.07, cz + 0.9); B(g, W, -0.012, 1.04, -cz - 0.9, 0.012, 1.07, cz + 0.9);
      B(g, mat('#2b2e33', { roughness: 0.9, transparent: true, opacity: 0.85 }, 'med'), -0.01, 0.05, -cz - 0.9, 0.01, 0.55, cz + 0.9);
      // supančioji tvora (vartai) – med: aukšta tinklinė tvora aplink
      const fence = mat('#8a8f94', { roughness: 0.6, transparent: true, opacity: 0.3 }, 'med'), fp = mat('#2f3338', { roughness: 0.6, metalness: 0.5 }, 'med'), fh = pad ? 3.5 : 3.6;
      const fx = w / 2 - 0.05, fz = d / 2 - 0.05, n = Math.round(w / 3);
      for (let i = 0; i <= n; i++) { const x = -fx + (2 * fx * i) / n; CY(g, fp, x, 0, -fz, 0.04, fh, 6); CY(g, fp, x, 0, fz, 0.04, fh, 6); }
      B(g, fence, -fx, 0.1, -fz - 0.01, fx, fh, -fz + 0.01); B(g, fence, -fx, 0.1, fz - 0.01, fx, fh, fz + 0.01); B(g, fence, -fx - 0.01, 0.1, -fz, -fx + 0.01, fh, fz); B(g, fence, fx - 0.01, 0.1, -fz, fx + 0.01, fh, fz);
      // high: teisėjo kėdė
      B(g, mat('#e9e9e6', { roughness: 0.6 }, 'high'), -0.35, 1.6, -cz - 1.3, 0.35, 1.7, -cz - 0.8); for (const sx of [-1, 1]) B(g, post, sx * 0.3 - 0.03, 0.05, -cz - 1.3, sx * 0.3 + 0.03, 1.6, -cz - 1.25);
    }
  });

  /* ---------- 3) lauko treniruokliai ---------- */
  define({
    cat: 'sk-treniruokliai', id: 'aplinka-lauko-treniruokliai', name: 'Lauko treniruokliai', w: 600, d: 300, h: 250, base: 'APL-44', eur: [900, 2400, 6500], prefer: 'rear', kw: 'sportas treniruokliai kalistenika',
    forms: ['Skersiniai ir lygiagretės', 'Fitneso kompleksas', 'Kalistenikos rėmas'], pal: [['pilka', '#7d8185', '#e8892f'], ['juoda', '#27292c', '#d84a3a'], ['mėlyna', '#2f5f93', '#e8b83a'], ['žalia', '#3f7c52', '#e8892f']],
    model(g, w, d, h, c, c2, form) {
      const m = mat(c, { roughness: 0.5, metalness: 0.6 }), acc = mat(c2 || '#e8892f', { roughness: 0.6 }), hw = w / 2, hd = d / 2;
      B(g, mat('#2f2f33', { roughness: 0.95 }), -hw, 0, -hd, hw, 0.04, hd); // guminė danga
      if (form === 0) { // skersinis 2.4 m + lygiagretės
        for (const sx of [-1, 1]) CY(g, m, sx * 1.4 - hw * 0.4, 0.04, -0.4, 0.05, 2.4, 10); B(g, m, -1.4 - hw * 0.4, 2.4, -0.43, 1.4 - hw * 0.4, 2.45, -0.37);
        for (const sx of [-1, 1]) CY(g, m, hw * 0.35 + sx * 0.4, 0.04, -0.4, 0.04, 1.2, 10); for (let i = 0; i < 2; i++) B(g, acc, hw * 0.35 - 0.45, 1.2 + i * 0.001, -0.8 + i * 0.8 - 0.03 + 0.4, hw * 0.35 + 0.45, 1.25, -0.8 + i * 0.8 + 0.03 + 0.4);
        for (const sz of [-1, 1]) { B(g, m, hw * 0.35 - 0.6, 1.2, sz * 0.4 - 0.03, hw * 0.35 + 0.6, 1.26, sz * 0.4 + 0.03); }
        for (const sx of [-1, 1]) CY(g, m, hw * 0.35 + sx * 0.6, 0.04, 0.4, 0.04, 1.2, 10), CY(g, m, hw * 0.35 + sx * 0.6, 0.04, -0.4, 0.04, 1.2, 10);
        B(g, acc, -hw * 0.4 - 0.5, 0.3, 0.8, -hw * 0.4 + 0.5, 0.36, 1.2, 'med'); // suolelis (sit-up)
      } else if (form === 1) { // elipsinis, dviratis, svorčių suolas
        for (const sx of [-1, 1]) { const px = sx * hw * 0.5; B(g, m, px - 0.5, 0.04, -0.12, px + 0.5, 0.2, 0.12); CY(g, m, px - 0.4, 0.04, 0, 0.04, 1.4, 8); SPH(g, acc, px + 0.3, 0.55, 0, 0.3, 0.2, 1.0, 1.0); B(g, m, px - 0.35, 1.3, -0.25, px - 0.1, 1.45, 0.25); }
        B(g, acc, -0.5, 0.45, 0.8, 0.5, 0.52, 1.05); B(g, m, -0.55, 0.04, 0.82, -0.45, 0.45, 1.02); B(g, m, 0.45, 0.04, 0.82, 0.55, 0.45, 1.02); B(g, acc, -0.5, 0.52, 0.8, -0.1, 0.95, 0.85, 'med');
        CY(g, m, hw * 0.5, 0.04, 0.9, 0.04, 1.25, 8); B(g, acc, hw * 0.5 - 0.25, 1.1, 0.75, hw * 0.5 + 0.25, 1.18, 1.05, 'med');
      } else { // kalistenikos rėmas su kopėčiomis ir žiedais
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) CY(g, m, sx * 2.0, 0.04, sz * 0.7, 0.06, 2.6, 10);
        for (const sz of [-1, 1]) B(g, m, -2.05, 2.55, sz * 0.7 - 0.04, 2.05, 2.65, sz * 0.7 + 0.04); B(g, m, -2.04, 2.4, -0.7, -1.96, 2.5, 0.7); B(g, m, 1.96, 2.4, -0.7, 2.04, 2.5, 0.7);
        for (let i = 0; i < 8; i++) B(g, acc, -1.0, 0.3 + i * 0.28, -0.74, 1.0, 0.34 + i * 0.28, -0.66);
        for (const sx of [-0.35, 0.35]) { B(g, mat('#2b2d30', { roughness: 0.8 }, 'med'), sx + 0.0 - 0.005, 1.5, 0.0 - 0.005, sx + 0.005, 2.55, 0.005); const rg = new T.Mesh(new T.TorusGeometry(0.1, 0.012, 6, 16), acc); rg.position.set(sx, 1.5, 0); g.add(rg); }
        B(g, acc, 0.9, 0.3, 0.3, 1.5, 0.36, 0.7, 'high');
      }
    }
  });

  /* ---------- 4) sodo sandėliukas ---------- */
  define({
    cat: 'sk-sandeliukas', id: 'aplinka-sodo-sandeliukas', name: 'Sodo sandėliukas', w: 250, d: 200, h: 230, base: 'APL-44', eur: [450, 1500, 5200], prefer: 'house', kw: 'sandeliukas ukinis pastatas',
    forms: ['Dvišlaitis', 'Plokščiu stogu', 'Su veranda', 'Rąstinis'], pal: [['natūralus medis', '#b98452', '#4a4d52'], ['pilkas', '#8b8e92', '#2f3236'], ['juodas', '#26282b', '#6e4526']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, wall = mat(c, { roughness: 0.8 }), roof = mat(c2 || '#4a4d52', { roughness: 0.7 }), wh = form === 1 ? h * 0.9 : h * 0.68;
      B(g, mat('#74726c', { roughness: 0.95 }), -hw - 0.05, 0, -hd - 0.05, hw + 0.05, 0.1, hd + 0.05);
      B(g, wall, -hw, 0.1, -hd, hw, wh, hd);
      if (form === 3) for (let i = 0; i < 9; i++) B(g, mat(lighten(c, -0.12), { roughness: 0.9 }, 'med'), -hw - 0.015, 0.1 + i * (wh - 0.1) / 9 + 0.02, -hd - 0.015, hw + 0.015, 0.1 + (i + 1) * (wh - 0.1) / 9 - 0.005, hd + 0.015);
      if (form === 1) { const r2 = B(g, roof, -hw - 0.15, wh, -hd - 0.2, hw + 0.15, wh + 0.1, hd + 0.2); r2.rotation.x = 0.06; }
      else { const rise = h - wh; for (const sz of [-1, 1]) { const rf = B(g, roof, -hw - 0.2, -0.03, 0, hw + 0.2, 0.03, Math.hypot(hd + 0.15, rise)); rf.position.set(0, wh + rise / 2, sz * (hd / 2 + 0.08)); rf.rotation.x = sz * Math.atan2(rise, hd); } B(g, wall, -hw, wh, -0.0, -hw + 0.02, h - 0.02, 0.0); }
      const door = mat(lighten(c, -0.25), { roughness: 0.7 });
      B(g, door, -0.5, 0.1, hd, 0.5, 1.95, hd + 0.04); B(g, mat('#2b2d30', { metalness: 0.8 }), 0.4, 1.0, hd + 0.04, 0.44, 1.1, hd + 0.06);
      B(g, mat('#cfe8ee', { roughness: 0.05, transparent: true, opacity: 0.4 }, 'med'), hw * 0.45, 1.0, hd + 0.005, hw * 0.45 + 0.6, 1.6, hd + 0.02); B(g, mat('#2f3236', {}, 'med'), hw * 0.45 - 0.03, 0.97, hd + 0.02, hw * 0.45 + 0.63, 1.0, hd + 0.04);
      if (form === 2) { B(g, wall, -hw - 0.9, 0.1, hd - 0.02, hw + 0.9, 0.2, hd + 1.1); for (const sx of [-1, 1]) CY(g, wall, sx * (hw + 0.8), 0.2, hd + 1.0, 0.06, wh - 0.2, 8); const vr = B(g, roof, -hw - 1.0, wh - 0.05, hd - 0.05, hw + 1.0, wh + 0.02, hd + 1.2); vr.rotation.x = 0.08; }
      for (let i = 0; i < 3; i++) CY(g, mat('#a4583a', { roughness: 0.8 }, 'high'), hw + 0.3 + i * 0.0, 0.1, hd * 0.2 + i * 0.4, 0.14, 0.25, 12, 0.1); // vazonai / kibirai
    }
  });

  /* ---------- 5) kompostinė ---------- */
  define({
    cat: 'sk-kompostine', id: 'aplinka-kompostine', name: 'Kompostinė', w: 120, d: 100, h: 100, base: 'APL-45', eur: [60, 220, 750], prefer: 'rear', kw: 'komposto dezute ukis',
    forms: ['Medinė iš lentų', 'Plastikinė', 'Trijų skyrių'], pal: [['natūrali', '#b98452', '#4f7a3a'], ['pilka', '#7d8185', '#3b4044'], ['žalia', '#3f6b4a', '#5c4a36'], ['juoda', '#27292c', '#6b5236']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, wood = mat(c, { roughness: 0.85 }), soil = mat(c2 || '#4a3a2a', { roughness: 1 });
      if (form === 1) { B(g, mat(c, { roughness: 0.55 }), -0.4, 0, -0.4, 0.4, h * 0.75, 0.4); B(g, mat(lighten(c, -0.2), { roughness: 0.55 }), -0.45, h * 0.75, -0.45, 0.45, h * 0.75 + 0.07, 0.45); for (let i = 0; i < 6; i++) B(g, mat('#17191b', {}, 'med'), -0.4 + 0.1 + i * 0.12, 0.2, 0.4, -0.4 + 0.13 + i * 0.12, 0.5, 0.405); B(g, mat(c, { roughness: 0.5 }, 'med'), -0.2, 0.05, 0.4, 0.2, 0.3, 0.45); return; }
      const n = form === 2 ? 3 : 1, bw = (form === 2 ? w : Math.min(w, 1.1)) / n;
      for (let k = 0; k < n; k++) {
        const x0 = -((n * bw) / 2) + k * bw;
        for (let i = 0; i < 6; i++) { const y = 0.05 + i * (h - 0.1) / 6; B(g, wood, x0, y, -hd, x0 + bw, y + (h - 0.1) / 6 - 0.025, -hd + 0.03); B(g, wood, x0, y, hd - 0.03, x0 + bw, y + (h - 0.1) / 6 - 0.025, hd); B(g, wood, x0, y, -hd, x0 + 0.03, y + (h - 0.1) / 6 - 0.025, hd); B(g, wood, x0 + bw - 0.03, y, -hd, x0 + bw, y + (h - 0.1) / 6 - 0.025, hd); }
        B(g, soil, x0 + 0.04, 0.05, -hd + 0.04, x0 + bw - 0.04, h * (0.45 + 0.15 * k), hd - 0.04); B(g, mat('#5f9a3c', { roughness: 1 }, 'high'), x0 + 0.1, h * (0.45 + 0.15 * k), -0.2, x0 + 0.5, h * (0.45 + 0.15 * k) + 0.05, 0.2);
        if (form === 2 && k === 2) B(g, wood, x0 - 2 * bw, h, -hd, x0 + bw, h + 0.03, hd);
      }
      CY(g, mat('#c9c6bd', { roughness: 0.9 }, 'med'), hw + 0.2, 0, 0, 0.08, 0.4, 10); // grėblys? (kibiras)
    }
  });

  /* ---------- 6) daržo lysvės ---------- */
  define({
    cat: 'sk-lysves', id: 'aplinka-darzo-lysves', name: 'Daržo lysvės', w: 240, d: 120, h: 40, base: 'APL-45', eur: [90, 320, 1100], prefer: 'rear', kw: 'darzas lysve pakelta augalai',
    forms: ['Medinė dėžė', 'Corten plienas', 'Aukšta (80 cm)', 'Trys lysvės'], pal: [['natūrali', '#b98452', '#5a4632'], ['termo mediena', '#6e4526', '#4a3a2a'], ['pilka', '#8b8e92', '#4a3a2a']],
    model(g, w, d, h, c, c2, form) {
      const hw = w / 2, hd = d / 2, m = mat(form === 1 ? '#8a4b2a' : c, { roughness: form === 1 ? 0.85 : 0.8, metalness: form === 1 ? 0.4 : 0 }), soil = mat(c2 || '#4a3a2a', { roughness: 1 }), hh = form === 2 ? 0.8 : 0.4, plant = mat('#5f9a3c', { roughness: 0.95 }, 'med');
      const bed = (x0, z0, x1, z1) => { B(g, m, x0, 0, z0, x1, hh, z0 + 0.05); B(g, m, x0, 0, z1 - 0.05, x1, hh, z1); B(g, m, x0, 0, z0, x0 + 0.05, hh, z1); B(g, m, x1 - 0.05, 0, z0, x1, hh, z1); B(g, soil, x0 + 0.05, 0.02, z0 + 0.05, x1 - 0.05, hh - 0.06, z1 - 0.05); B(g, mat(lighten(c, 0.1), { roughness: 0.8 }), x0 - 0.02, hh - 0.03, z0 - 0.02, x1 + 0.02, hh + 0.01, z0 + 0.1); for (let i = 0; i < Math.max(3, Math.round((x1 - x0) / 0.35)); i++) for (let j = 0; j < Math.max(2, Math.round((z1 - z0) / 0.4)); j++) SPH(g, plant, x0 + 0.2 + i * 0.35, hh - 0.04 + 0.06, z0 + 0.2 + j * 0.4, 0.11, 1, 0.8 + ((i + j) % 3) * 0.2, 1); };
      if (form === 3) { for (let k = 0; k < 3; k++) bed(-hw + k * (w / 3) + 0.05, -hd, -hw + (k + 1) * (w / 3) - 0.05, hd); } else bed(-hw, -hd, hw, hd);
      if (form === 2) B(g, mat('#cfe8ee', { roughness: 0.05, transparent: true, opacity: 0.0 }, 'high'), -hw, hh, -hd, hw, hh + 0.01, hd);
      B(g, mat('#c9c6bd', { roughness: 0.9 }, 'high'), -hw - 0.3, 0.0, hd + 0.1, -hw - 0.1, 0.3, hd + 0.5); // laistytuvas
    }
  });

  /* ---------- bendra registracija po FABLE duomenų (kainų koeficientai) ---------- */
  if (SK.afterNew) SK.afterNew();
})();
