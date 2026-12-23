  /* ================= Techninė patalpa: šilumos siurblio vidinis blokas, boileris, buferinė talpa, rekuperatorius, elektros skydas, tinklo spinta,
     vandens filtrai ir įvadas. Perrašo katalogo modelius (boiler / waterHeater / panelBox / waterFilter) detalesniais; matmenys w × d × h m, priekis +z, siena −z. =================*/
  const d8Pipe = (g, m, x, y0, y1, z, r) => cy(g, m, x, y0, z, r || 0.012, y1 - y0, r || 0.012, 8);
  const d8Valve = (g, x, y, z, col) => { cy(g, MATS.metal('#c8a24a'), x, y, z, 0.02, 0.04, 0.02, 10); bx(g, plain(col || '#c04040', { roughness: 0.4 }), x - 0.03, y + 0.03, z - 0.006, x + 0.03, y + 0.042, z + 0.006); };
  const d8Recup = (g, w, d, h, kind) => {
    const body = plain('#f2f2ef', { roughness: 0.35 }), dk = plain('#2a2c30', { roughness: 0.5 }), ins = plain('#9aa0a6', { roughness: 0.9 }), cr = plain('#c7cacc', { roughness: 0.3, metalness: 0.7 });
    rb(g, body, -w / 2, kind === 'floor' ? 0.1 : 0.0, -d / 2, w / 2, h, d / 2, 0.02);
    if (kind === 'floor') for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, dk, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05), 0.03, 0.1, 0.025, 8);
    bx(g, plain('#e4e1da', { roughness: 0.5 }), -w / 2 + 0.03, h * 0.12, d / 2 - 0.002, w / 2 - 0.03, h * 0.78, d / 2 + 0.004); // aptarnavimo dangtis
    for (const sx of [-1, 1]) bx(g, dk, sx * (w / 2 - 0.05) - 0.012, h * 0.45, d / 2 + 0.002, sx * (w / 2 - 0.05) + 0.012, h * 0.55, d / 2 + 0.012); // spynelės
    bx(g, plain('#0c1824', { roughness: 0.1, emissive: '#1b4f7a', emissiveIntensity: 0.7 }), -0.05, h * 0.84, d / 2 - 0.002, 0.05, h * 0.92, d / 2 + 0.004);
    const colr = (x, z, up, col) => { cy(g, cr, x, h, z, 0.085, 0.06, 0.085, 20); cy(g, plain(col, { roughness: 0.7 }), x, h + 0.06, z, 0.082, 0.14, 0.082, 20); for (let i = 0; i < 3; i++) cy(g, dk, x, h + 0.08 + i * 0.045, z, 0.087, 0.008, 0.087, 20); }; // ortakio žiotys su šilumos izoliacija
    if (kind === 'wall' || kind === 'compact') { colr(-w * 0.3, -d * 0.12, 1, '#c9c9c4'); colr(-w * 0.1, -d * 0.12, 1, '#7a8fa6'); colr(w * 0.1, -d * 0.12, 1, '#c9c9c4'); colr(w * 0.3, -d * 0.12, 1, '#7a8fa6'); }
    else { colr(-w * 0.28, -d * 0.2, 1, '#c9c9c4'); colr(w * 0.28, -d * 0.2, 1, '#7a8fa6'); colr(-w * 0.28, d * 0.22, 1, '#7a8fa6'); colr(w * 0.28, d * 0.22, 1, '#c9c9c4'); }
    d8Pipe(g, plain('#2a6ab0', { roughness: 0.4 }), w / 2 - 0.08, 0.0, kind === 'floor' ? 0.1 : 0.04, d / 2 - 0.06, 0.012); // kondensato vamzdelis
  };
  const d8Tank = (g, w, d, h, c, big) => { // vandens šildytuvas / buferinė talpa
    const R = Math.min(w, d) / 2 * 0.94, wh = plain(c, { roughness: 0.3 }), dk = plain('#2a2c30', { roughness: 0.5 }), cu = MATS.metal('#b87333');
    cy(g, wh, 0, 0.06, 0, R, h * 0.9, R, 36); cy(g, dk, 0, 0, 0, R * 0.95, 0.06, R * 0.95, 30); sph(g, wh, 0, h * 0.94, 0, R, 1, 0.14, 1, 1); cy(g, dk, 0, h * 0.94, 0, R * 0.55, 0.03, R * 0.55, 24);
    for (let i = 0; i < (big ? 4 : 2); i++) { const a = -0.7 + i * 0.5, x = Math.cos(a) * R * 0.6, z = Math.sin(a) * R * 0.6, col = i % 2 ? '#3a6fb5' : '#c04040'; d8Pipe(g, plain(col, { roughness: 0.4 }), x, h * 0.94, h * 1.02, z, 0.013); d8Valve(g, x, h * 1.0, z, col); }
    bx(g, dk, -R * 0.3, h * 0.55, R - 0.012, R * 0.3, h * 0.68, R + 0.025); bx(g, plain('#0c1824', { emissive: '#1b6f8c', emissiveIntensity: 0.7 }), -R * 0.22, h * 0.58, R + 0.025, R * 0.22, h * 0.65, R + 0.027); cy(g, cu, R * 0.7, h * 0.2, R * 0.6, 0.03, 0.04, 0.03, 12).rotation.x = Math.PI / 2; // termostatas, anodo kamštis
    if (big) for (let k = 1; k < 4; k++) cy(g, dk, 0, 0.06 + k * h * 0.2, 0, R + 0.004, 0.015, R + 0.004, 36); // izoliacijos juostos
    const sg = cy(g, cu, -R * 0.75, h * 0.9, 0.0, 0.025, 0.06, 0.025, 12); sg.rotation.z = Math.PI / 2; // saugos vožtuvas
  };
  const d8Panel = (g, w, d, h) => { // elektros skydas su atidarytomis durelėmis: DIN bėgeliai, automatai, pagrindinis jungiklis
    const gr = plain('#d9dbdc', { roughness: 0.5, metalness: 0.2 }), dk = plain('#2a2c30', { roughness: 0.5 });
    bx(g, gr, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.01); bx(g, gr, -w / 2, 0, -d / 2, -w / 2 + 0.012, h, d / 2); bx(g, gr, w / 2 - 0.012, 0, -d / 2, w / 2, h, d / 2); bx(g, gr, -w / 2, h - 0.012, -d / 2, w / 2, h, d / 2); bx(g, gr, -w / 2, 0, -d / 2, w / 2, 0.012, d / 2);
    const rows = Math.max(2, Math.round((h - 0.1) / 0.2));
    for (let r = 0; r < rows; r++) { const y = 0.06 + r * ((h - 0.14) / rows); bx(g, plain('#b8bcc0', { metalness: 0.7, roughness: 0.4 }), -w / 2 + 0.02, y + 0.07, -d / 2 + 0.012, w / 2 - 0.02, y + 0.078, -d / 2 + 0.03);
      const n = Math.floor((w - 0.06) / 0.018); for (let k = 0; k < n; k++) { const main = r === 0 && k < 4, x = -w / 2 + 0.03 + k * 0.018; bx(g, plain(main ? '#c04040' : '#f2f2ef', { roughness: 0.4 }), x, y + 0.01, -d / 2 + 0.012, x + 0.016, y + 0.125, -d / 2 + 0.07); bx(g, plain(k % 5 === 0 ? '#e8a22a' : '#1d1e20', { roughness: 0.4 }), x + 0.004, y + 0.075, -d / 2 + 0.07, x + 0.012, y + 0.1, -d / 2 + 0.078); } }
    const door = new T.Group(); door.position.set(w / 2, 0, d / 2); door.rotation.y = -0.9; g.add(door); bx(door, plain('#e4e6e7', { roughness: 0.4, metalness: 0.2 }), -w, 0, -0.008, 0, h, 0.004); bx(door, dk, -0.1, h * 0.45, 0.004, -0.06, h * 0.55, 0.016); bx(door, plain('#f2f2ef'), -w * 0.8, h * 0.8, 0.004, -w * 0.2, h * 0.9, 0.006);
  };
  const d8Rack = (g, w, d, h) => { // tinklo spinta: stiklinės durys, komutatorius, jungčių skydelis, UPS
    const dk = plain('#1d1e20', { roughness: 0.4, metalness: 0.4 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, dk, sx * (w / 2 - 0.015) - 0.015, 0, sz * (d / 2 - 0.015) - 0.015, sx * (w / 2 - 0.015) + 0.015, h, sz * (d / 2 - 0.015) + 0.015);
    for (const y of [0, h - 0.02]) bx(g, dk, -w / 2, y, -d / 2, w / 2, y + 0.02, d / 2); bx(g, dk, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.01);
    const unit = (y, hh, col, ports) => { bx(g, plain(col, { roughness: 0.4, metalness: 0.5 }), -w / 2 + 0.05, y, d / 2 - 0.12, w / 2 - 0.05, y + hh, d / 2 - 0.05); for (let k = 0; k < ports; k++) bx(g, k % 6 === 5 ? MATS.glow('#3aff6a') : plain('#0a0a0b'), -w / 2 + 0.07 + k * ((w - 0.14) / ports), y + hh * 0.3, d / 2 - 0.05, -w / 2 + 0.07 + k * ((w - 0.14) / ports) + 0.012, y + hh * 0.7, d / 2 - 0.045); };
    unit(h * 0.78, 0.045, '#2a2c30', 24); unit(h * 0.66, 0.045, '#8a8f95', 24); unit(h * 0.52, 0.07, '#2a2c30', 12); unit(h * 0.34, 0.09, '#cfd2d4', 8); unit(0.06, h * 0.22, '#3a3d41', 4);
    for (let i = 0; i < 6; i++) cy(g, plain(['#3a8ad8', '#e9d040', '#d94a2a'][i % 3], { roughness: 0.6 }), -w * 0.3 + i * 0.012, h * 0.84, d / 2 - 0.1, 0.004, h * 0.3, 0.004, 5); // kabeliai
    const gl = bx(g, MATS.glass(), -w / 2 + 0.03, 0.03, d / 2 - 0.004, w / 2 - 0.03, h - 0.04, d / 2); gl.castShadow = false;
  };
  const d8Filter = (g, w, d, h) => { // vandens filtrų sistema ant lentos su vamzdžiais, manometru ir vožtuvais
    const wh = plain('#f2f2ef', { roughness: 0.4 }), cols = ['#f2f2ef', '#3a6fb5', '#1d1e20'], pipe = plain('#cfd2d4', { roughness: 0.35, metalness: 0.3 });
    bx(g, plain('#e4e1da', { roughness: 0.7 }), -w / 2, 0.05, -d / 2, w / 2, h, -d / 2 + 0.02);
    const n = 3; for (let i = 0; i < n; i++) { const x = -w * 0.3 + i * (w * 0.3); cy(g, plain(cols[i], { roughness: 0.3 }), x, 0.1, -d / 2 + 0.12, 0.065, h * 0.55, 0.065, 20); cy(g, plain('#2a2c30'), x, 0.1 + h * 0.55, -d / 2 + 0.12, 0.07, 0.04, 0.07, 20); cy(g, plain('#2a2c30'), x, 0.08, -d / 2 + 0.12, 0.07, 0.03, 0.07, 20); d8Pipe(g, pipe, x, 0.1 + h * 0.55 + 0.04, h * 0.88, -d / 2 + 0.12, 0.014); }
    const top = new T.Mesh(cylGeo(0.014, 0.014, w * 0.6 + 0.04, 8), pipe); top.rotation.z = Math.PI / 2; top.position.set(0, h * 0.88, -d / 2 + 0.12); g.add(top);
    for (const sx of [-1, 1]) { d8Pipe(g, pipe, sx * w * 0.42, h * 0.5, h * 0.9, -d / 2 + 0.12, 0.014); d8Valve(g, sx * w * 0.42, h * 0.5, -d / 2 + 0.12, sx < 0 ? '#3a6fb5' : '#c04040'); }
    cy(g, plain('#e9e6df', { roughness: 0.4 }), w * 0.12, h * 0.95, -d / 2 + 0.1, 0.035, 0.02, 0.035, 18).rotation.x = Math.PI / 2; cy(g, plain('#cfd2d4', { metalness: 0.6 }), w * 0.12, h * 0.95, -d / 2 + 0.115, 0.03, 0.004, 0.03, 18).rotation.x = Math.PI / 2; // manometras
  };
  Object.assign(FURN, {
    boiler: (g, w, d, h, c, def, it) => {
      const id = def && def.id;
      if (id === 'recup') return d8Recup(g, w, d, h, 'floor');
      return FURN.ikHeat(g, w, d, h, '#f2f2ef', { ik: { p: { kind: 'geo' } } });
    },
    waterHeater: (g, w, d, h, c, def) => { if (def && def.id === 'buffer-tank') return FURN.ikHeat(g, w, d, h, '#e9e6df', { ik: { p: { kind: 'buffer' } } }); d8Tank(g, w, d, h, '#f2f2ef', false); },
    panelBox: (g, w, d, h, c, def) => { if (def && def.id === 'net-rack') return d8Rack(g, w, d, h); d8Panel(g, w, d, h); },
    waterFilter: (g, w, d, h) => d8Filter(g, w, d, h),
    ikRecup: (g, w, d, h, c, def) => d8Recup(g, w, d, h, ikP(def, 'kind', 'floor')),
    ikElPanel: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'metal');
      if (kind === 'plastic') { const wh = plain('#f2f2ef', { roughness: 0.4 }); rb(g, wh, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.01); bx(g, plain('#cfe6f2', { transparent: true, opacity: 0.4, roughness: 0.05 }), -w / 2 + 0.02, 0.03, d / 2 - 0.004, w / 2 - 0.02, h - 0.03, d / 2 + 0.002).castShadow = false; for (let r = 0; r < 2; r++) for (let k = 0; k < Math.floor((w - 0.06) / 0.018); k++) bx(g, plain(k % 4 ? '#e9e6df' : '#c04040', { roughness: 0.4 }), -w / 2 + 0.03 + k * 0.018, h * (0.2 + r * 0.4), d / 2 - 0.03, -w / 2 + 0.03 + k * 0.018 + 0.015, h * (0.2 + r * 0.4) + 0.08, d / 2 - 0.012); return; }
      if (kind === 'meter') { d8Panel(g, w, d, h * 0.62); bx(g, plain('#e4e1da', { roughness: 0.5 }), -w * 0.3, h * 0.66, -d / 2, w * 0.3, h, d / 2); bx(g, plain('#f2f2ef'), -w * 0.2, h * 0.72, d / 2 - 0.004, w * 0.2, h * 0.92, d / 2 + 0.003); bx(g, plain('#0c1824', { emissive: '#7fd08a', emissiveIntensity: 0.6 }), -w * 0.12, h * 0.8, d / 2 + 0.003, w * 0.12, h * 0.86, d / 2 + 0.005); return; }
      if (kind === 'smart') { d8Panel(g, w, d, h); bx(g, plain('#14171a', { roughness: 0.1 }), w * 0.2, h * 0.6, d / 2 + 0.002, w * 0.45, h * 0.8, d / 2 + 0.01); bx(g, MATS.glow('#7fd0ff'), w * 0.25, h * 0.68, d / 2 + 0.011, w * 0.4, h * 0.74, d / 2 + 0.012); return; }
      d8Panel(g, w, d, h);
    },
    ikWaterIn: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'inlet'), pipe = plain('#cfd2d4', { roughness: 0.35, metalness: 0.3 }), blu = plain('#3a6fb5', { roughness: 0.4 }), wh = plain('#f2f2ef', { roughness: 0.4 });
      if (kind === 'inlet') { bx(g, plain('#e4e1da', { roughness: 0.7 }), -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.015); const y = h * 0.4; const h1 = new T.Mesh(cylGeo(0.015, 0.015, w * 0.9, 10), pipe); h1.rotation.z = Math.PI / 2; h1.position.set(0, y, -d / 2 + 0.07); g.add(h1); d8Valve(g, -w * 0.4, y, -d / 2 + 0.07, '#3a6fb5'); rb(g, MATS.metal('#c8a24a'), -w * 0.18, y - 0.045, -d / 2 + 0.03, w * 0.02, y + 0.045, -d / 2 + 0.11, 0.015); cy(g, plain('#e9e6df'), -w * 0.08, y + 0.045, -d / 2 + 0.07, 0.04, 0.012, 0.04, 20); cy(g, wh, w * 0.2, y - 0.05, -d / 2 + 0.07, 0.04, 0.12, 0.04, 16); cy(g, plain('#cfd2d4', { metalness: 0.5 }), w * 0.34, y, -d / 2 + 0.07, 0.04, 0.06, 0.04, 16); cy(g, plain('#e9e6df', { roughness: 0.4 }), w * 0.34, y + 0.06, -d / 2 + 0.07, 0.035, 0.015, 0.035, 18); d8Valve(g, w * 0.44, y, -d / 2 + 0.07, '#c04040'); d8Pipe(g, pipe, -w * 0.4, 0, y, -d / 2 + 0.07, 0.015); return; }
      if (kind === 'softener') { cy(g, plain('#2a6ab0', { roughness: 0.3 }), -w * 0.18, 0, 0, w * 0.2, h * 0.85, w * 0.2, 22); cy(g, plain('#1d1e20'), -w * 0.18, h * 0.85, 0, w * 0.21, 0.05, w * 0.21, 22); bx(g, plain('#e9e6df', { roughness: 0.4 }), -w * 0.34, h * 0.88, -0.06, -w * 0.02, h * 0.98, 0.06); bx(g, MATS.glow('#7fd0ff'), -w * 0.28, h * 0.92, 0.06, -w * 0.08, h * 0.95, 0.062); rb(g, plain('#e9e6df', { roughness: 0.4 }), w * 0.12, 0, -d * 0.3, w * 0.48, h * 0.55, d * 0.3, 0.02); bx(g, plain('#cfd2d4'), w * 0.14, h * 0.55, -d * 0.28, w * 0.46, h * 0.57, d * 0.28); return; }
      if (kind === 'booster') { rb(g, plain('#2a6ab0', { roughness: 0.3 }), w * 0.05, 0, -d * 0.3, w * 0.45, h * 0.8, d * 0.3, 0.02); cy(g, plain('#2a2c30'), -w * 0.25, 0.0, 0, w * 0.14, h * 0.55, w * 0.14, 18).rotation.z = 0; cy(g, plain('#c04040', { roughness: 0.4 }), -w * 0.25, h * 0.55, 0, w * 0.12, h * 0.12, w * 0.12, 18); d8Pipe(g, pipe, -w * 0.1, h * 0.3, h * 0.55, 0, 0.014); cy(g, plain('#e9e6df'), 0, h * 0.7, 0, 0.03, 0.02, 0.03, 16).rotation.x = Math.PI / 2; return; }
      // 'wellhead': gręžinio galvutė su hidroforu
      cy(g, MATS.metal('#9aa0a6'), 0, 0, 0, 0.09, h * 0.35, 0.09, 18); cy(g, MATS.metal('#c8a24a'), 0, h * 0.35, 0, 0.05, h * 0.15, 0.05, 14); d8Pipe(g, blu, 0.0, h * 0.5, h * 0.7, 0, 0.02); const hp = cy(g, plain('#2a6ab0', { roughness: 0.3 }), w * 0.3, 0.0, 0, w * 0.2, h * 0.6, w * 0.2, 22); cy(g, plain('#1d1e20'), w * 0.3, h * 0.6, 0, w * 0.2, 0.04, w * 0.2, 22);
    },
  });
