/* Atsisiunčiama 3D peržiūra: vienas HTML failas, atsidarantis telefone be interneto.
   Viduje – GLB modelis (glb.js eksportas, suskirstytas sluoksniais: aukštai, lubos, stogas, sklypas),
   three.js (ta pati vendor/three.min.js kopija, kurią naudoja programa) ir maža peržiūros programa:
   sukimas pele / pirštu, artinimas dviem pirštais, aukštų ir stogo jungikliai, patalpų pavadinimai.
   Abu dvejetainiai blokai suspausti gzip (CompressionStream) ir įrašyti base64.
   N.Viewer3D.build(app) → {html, bytes, glb, layers}; N.Viewer3D.export(app) – atsisiunčia failą. */
(function () {
  const N = window.N;
  const t = (s, v) => (N.t ? N.t(s, v) : s);

  /* ---------- sluoksniai ---------- */
  // g – sklypas; L<n> – aukštas; c<n> – aukšto lubos ir lubų šviestuvai; r – pagrindinis stogas; x<n> – atskiras stogas virš aukšto n
  function layerOf(ud) {
    if (ud.part === 'roof') return 'r';
    if (ud.part === 'exproof') return 'x' + (ud.level != null ? ud.level : 0);
    if (ud.stage === 'ground' || ud.level == null) return 'g';
    if (ud.part === 'ceil' || ud.ceilingItem) return 'c' + ud.level;
    return 'L' + ud.level;
  }

  /** Visos 3D dalys pagal sluoksnius (rodoma viskas: be pjūvio ir statybos etapų, kaip baigtas namas). */
  function collectLayers(v3) {
    const keep = { cut: v3.cutaway, stage: v3.stage };
    const kids = v3.root.children;
    const out = [];
    try {
      v3.cutaway = false; v3.stage = null; v3._updateVisibility();
      const vis0 = kids.map((o) => o.visible);
      const keys = kids.map((o) => (vis0[kids.indexOf(o)] ? layerOf(o.userData || {}) : null));
      const uniq = [...new Set(keys.filter(Boolean))];
      for (const L of uniq) {
        kids.forEach((o, i) => (o.visible = vis0[i] && keys[i] === L));
        N.Model3D.collect(v3.root).forEach((p) => { p.name = L + '|' + p.name; out.push(p); });
      }
      kids.forEach((o, i) => (o.visible = vis0[i]));
    } finally {
      v3.cutaway = keep.cut; v3.stage = keep.stage; v3._updateVisibility(); v3.dirty = true;
    }
    return out;
  }

  /* ---------- baitai ---------- */
  async function gzip(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  function b64(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  let threeSrc = null;
  async function threeBytes() {
    if (threeSrc) return threeSrc;
    const r = await fetch('vendor/three.min.js');
    if (!r.ok) throw new Error('three.js');
    threeSrc = new Uint8Array(await r.arrayBuffer());
    return threeSrc;
  }
  async function pack(u8) {
    const z = await gzip(u8);
    return z ? { z: 1, d: b64(z), n: u8.length } : { z: 0, d: b64(u8), n: u8.length };
  }

  /* ---------- duomenys peržiūrai ---------- */
  function meta(app, layers) {
    const p = app.p;
    const lv = [...p.levels].sort((a, b) => a.idx - b.idx).filter((L) => p.rooms.some((r) => r.level === L.idx && !N.isOutdoor(r)));
    const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3 && r.name).map((r) => {
      const c = N.G.centroid ? N.G.centroid(r.pts) : r.pts.reduce((s, q) => [s[0] + q[0] / r.pts.length, s[1] + q[1] / r.pts.length], [0, 0]);
      const a = N.Norms && N.Norms.netArea ? N.Norms.netArea(p, r) : N.G.absArea(r.pts) / 1e4;
      return { n: r.name, s: a, a: (Math.round(a * 10) / 10).toLocaleString(N.LOCALE || 'lt-LT'), l: r.level, x: c[0] / 100, y: (N.levelZ(p, r.level) + 25) / 100, z: c[1] / 100 };
    });
    return {
      name: p.name || t('Namas'),
      levels: lv.map((L) => ({ i: L.idx, n: t(N.levelName(L.idx)) })),
      rooms, layers,
      tx: {
        all: t('Visas namas'), roof: t('Stogas'), names: t('Pavadinimai'), load: t('Įkeliama…'),
        hint: t('Sukite pirštu ar pele, artinkite dviem pirštais ar ratuku'), noroof: t('Išjunkite stogą arba pasirinkite aukštą, kad matytumėte patalpas.'),
        old: t('Ši naršyklė per sena 3D peržiūrai. Atnaujinkite naršyklę arba atidarykite failą kompiuteryje.'),
        m2: 'm²',
      },
    };
  }

  /** Žemės paviršius (begalinė 3D žemė į GLB nepatenka): 33×33 aukščių tinklelis per modelio plotą + 30 %, m. */
  function groundGrid(p, parts) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    parts.forEach((q) => { const P = q.pos; for (let i = 0; i < P.length; i += 3) { const x = P[i], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } });
    if (!isFinite(x0)) return null;
    const mx = (x1 - x0) * 0.3 + 5, mz = (z1 - z0) * 0.3 + 5, n = 32;
    x0 -= mx; x1 += mx; z0 -= mz; z1 += mz;
    const h = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * j) / n;
      let y = 0;
      try { y = N.Terrain ? N.Terrain.ground(p, x * 100, z * 100) / 100 : 0; } catch (e) { y = 0; }
      h.push(Math.round((y - 0.01) * 100) / 100);
    }
    return { x0, z0, x1, z1, n, h };
  }

  /* ---------- peržiūros programa (įrašoma į failą kaip tekstas; jokių uždarinių kintamųjų) ---------- */
  function viewerMain(M) {
    const $ = (s) => document.querySelector(s);
    const ld = $('#ld');
    const fail = (m) => { ld.textContent = m; ld.hidden = false; };
    const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
    const unpack = async (id) => {
      const el = document.getElementById(id), u = unb64(el.textContent.trim());
      if (el.dataset.z !== '1') return u;
      if (typeof DecompressionStream === 'undefined') throw new Error('old');
      return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    };
    (async () => {
      let T;
      try {
        const js = await unpack('three');
        const s = document.createElement('script');
        s.textContent = new TextDecoder().decode(js);
        document.head.appendChild(s);
        T = window.THREE;
        if (!T) throw new Error('three');
      } catch (e) { return fail(M.tx.old); }
      const glb = await unpack('glb');
      start(T, glb);
    })().catch((e) => fail(M.tx.old + ' (' + e.message + ')'));

    function parseGLB(T, u8) {
      const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
      const jl = dv.getUint32(12, true);
      const J = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jl)));
      const bin = 20 + jl + 8;
      const acc = (k) => { const a = J.accessors[k], v = J.bufferViews[a.bufferView]; return new Float32Array(u8.buffer, u8.byteOffset + bin + (v.byteOffset || 0), a.count * 3); };
      const groups = {};
      J.nodes.forEach((nd) => {
        const me = J.meshes[nd.mesh], pr = me.primitives[0], mt = J.materials[pr.material];
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(acc(pr.attributes.POSITION).slice(), 3));
        g.setAttribute('normal', new T.BufferAttribute(acc(pr.attributes.NORMAL).slice(), 3));
        const f = mt.pbrMetallicRoughness, c = f.baseColorFactor;
        const m = new T.MeshStandardMaterial({ color: new T.Color(c[0], c[1], c[2]), roughness: f.roughnessFactor, metalness: f.metallicFactor, side: T.DoubleSide });
        if (mt.alphaMode === 'BLEND') { m.transparent = true; m.opacity = c[3]; m.depthWrite = false; }
        const L = (nd.name || '').split('|')[0];
        (groups[L] = groups[L] || new T.Group()).add(new T.Mesh(g, m));
      });
      return groups;
    }

    function start(T, u8) {
      const cv = $('#cv');
      const R = new T.WebGLRenderer({ canvas: cv, antialias: true });
      R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      const S = new T.Scene();
      S.background = new T.Color('#dde8f2');
      S.add(new T.HemisphereLight(0xffffff, 0x8d8a80, 1.6));
      const sun = new T.DirectionalLight(0xffffff, 2.2);
      sun.position.set(-30, 50, -20);
      S.add(sun);
      const cam = new T.PerspectiveCamera(45, 1, 0.1, 2000);
      const G = parseGLB(T, u8);
      Object.values(G).forEach((g) => S.add(g));
      if (M.ground) {
        const gr = M.ground, geo = new T.PlaneGeometry(gr.x1 - gr.x0, gr.z1 - gr.z0, gr.n, gr.n);
        geo.rotateX(-Math.PI / 2);
        const pa = geo.attributes.position;
        for (let k = 0; k < pa.count; k++) pa.setY(k, gr.h[k]);
        geo.translate((gr.x0 + gr.x1) / 2, 0, (gr.z0 + gr.z1) / 2);
        geo.computeVertexNormals();
        S.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color: new T.Color('#8fae6b'), roughness: 1 })));
      }
      // kadras pagal namą (be sklypo)
      const box = new T.Box3();
      Object.keys(G).forEach((k) => { if (k !== 'g') box.expandByObject(G[k]); });
      if (box.isEmpty()) box.setFromObject(S);
      const ctr = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()).length();
      const O = { th: -2.3, ph: 1.05, r: size * 1.15, tg: ctr.clone() };
      const top = M.levels.length ? M.levels[M.levels.length - 1].i : 0;
      const st = { f: top, roof: true, names: true };

      // patalpų pavadinimai
      const lab = $('#lab');
      const tags = M.rooms.slice().sort((a, b) => b.s - a.s).map((r) => { const d = document.createElement('div'); d.className = 'tg'; d.innerHTML = '<b></b><span></span>'; d.firstChild.textContent = r.n; d.lastChild.textContent = r.a + ' ' + M.tx.m2; lab.appendChild(d); return { r, d, v: new T.Vector3(r.x, r.y, r.z) }; });

      // valdikliai
      const bar = $('#bar');
      const btn = (txt, on) => { const b = document.createElement('button'); b.textContent = txt; b.onclick = on; bar.appendChild(b); return b; };
      const lvB = [];
      if (M.levels.length > 1) {
        lvB.push([top, btn(M.tx.all, () => { st.f = top; st.roof = true; apply(1); })]);
        M.levels.slice(0, -1).forEach((L) => lvB.push([L.i, btn(L.n, () => { st.f = L.i; apply(1); })]));
      }
      const roofB = btn(M.tx.roof, () => { if (st.f < top) { st.f = top; st.roof = true; } else st.roof = !st.roof; apply(1); });
      const namesB = btn(M.tx.names, () => { st.names = !st.names; apply(1); });
      function apply(user) {
        const cut = !st.roof || st.f < top;
        Object.entries(G).forEach(([k, g]) => {
          const c = k[0], l = +k.slice(1);
          let v = true;
          if (c === 'L') v = l <= st.f;
          else if (c === 'c') v = l < st.f || (l === st.f && !cut);
          else if (c === 'r') v = !cut;
          else if (c === 'x') v = !cut || l < st.f;
          g.visible = v;
        });
        lvB.forEach(([i, b], k) => b.classList.toggle('on', k === 0 ? st.f === top && st.roof : st.f === i));
        roofB.classList.toggle('on', st.roof && st.f === top);
        namesB.classList.toggle('on', st.names);
        // patarimas trumpam, tik paspaudus mygtuką, kai patalpų nesimato (po stogu)
        clearTimeout(apply.tm);
        $('#nr').hidden = !(user && st.names && !cut && M.rooms.length);
        if (user) apply.tm = setTimeout(() => ($('#nr').hidden = true), 3500);
        dirty = true;
      }

      // kamera: sukimas, artinimas, slinkimas (pelė ir pirštai)
      const P = new Map();
      let dirty = true, last = null;
      const pan = (dx, dy) => {
        const k = O.r * 0.0016;
        const rt = new T.Vector3(Math.cos(O.th), 0, -Math.sin(O.th)), fw = new T.Vector3(-Math.sin(O.th), 0, -Math.cos(O.th));
        O.tg.addScaledVector(rt, -dx * k).addScaledVector(fw, dy * k);
      };
      const zoom = (f) => { O.r = Math.max(2, Math.min(size * 4, O.r * f)); };
      const two = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
      cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, sh: e.shiftKey }); last = P.size === 2 ? two() : null; });
      cv.addEventListener('pointermove', (e) => {
        const q = P.get(e.pointerId);
        if (!q) return;
        const dx = e.clientX - q.x, dy = e.clientY - q.y;
        q.x = e.clientX; q.y = e.clientY;
        if (P.size === 1) {
          if (q.b === 2 || q.sh) pan(dx, dy);
          else { O.th -= dx * 0.006; O.ph = Math.max(0.08, Math.min(1.52, O.ph - dy * 0.006)); }
        } else if (P.size === 2) {
          const n = two();
          if (last) { zoom(last.d / Math.max(10, n.d)); pan(n.x - last.x, n.y - last.y); }
          last = n;
        }
        dirty = true;
      });
      const up = (e) => { P.delete(e.pointerId); last = P.size === 2 ? two() : null; };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); dirty = true; }, { passive: false });
      cv.addEventListener('dblclick', () => { O.tg.copy(ctr); O.r = size * 1.15; dirty = true; });

      const resize = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; };
      addEventListener('resize', resize);
      resize();
      apply();
      const v = new T.Vector3();
      function frame() {
        requestAnimationFrame(frame);
        if (!dirty) return;
        dirty = false;
        cam.position.set(O.tg.x + O.r * Math.sin(O.ph) * Math.sin(O.th), O.tg.y + O.r * Math.cos(O.ph), O.tg.z + O.r * Math.sin(O.ph) * Math.cos(O.th));
        cam.lookAt(O.tg);
        sun.position.copy(O.tg).add(new T.Vector3(-30, 50, -20));
        R.render(S, cam);
        const cut = !st.roof || st.f < top, w = innerWidth, h = innerHeight, used = [];
        for (const g of tags) {
          let show = st.names && cut && g.r.l === st.f;
          if (show) { v.copy(g.v).project(cam); show = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; }
          if (show) {
            // užrašai nesidengia: pirmenybė didesnėms patalpoms (tags surikiuoti pagal plotą)
            const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h, hw = (g.w || 60) / 2 + 3, hh = 17;
            if (used.some((u) => Math.abs(u[0] - x) < u[2] + hw && Math.abs(u[1] - y) < hh * 2)) show = false;
            else { used.push([x, y, hw]); g.d.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
          }
          g.d.style.display = show ? '' : 'none';
          if (show && !g.w) g.w = g.d.offsetWidth;
        }
      }
      frame();
      ld.hidden = true;
      window.__viewerReady = performance.now();
    }
  }

  const CSS = `*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden;font:15px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1d2330;background:#dde8f2}
#cv{position:fixed;inset:0;width:100%;height:100%;touch-action:none;display:block}
#hd{position:fixed;left:12px;top:12px;right:12px;pointer-events:none}#hd h1{margin:0;font-size:18px;text-shadow:0 1px 2px #fff}#hd p{margin:2px 0 0;font-size:12px;color:#4a5466}
#bar{position:fixed;left:8px;right:8px;bottom:max(10px,env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
#bar button{font:inherit;font-size:14px;border:0;border-radius:20px;padding:8px 13px;background:#fff;color:#1d2330;box-shadow:0 1px 4px rgba(0,0,0,.18)}
#bar button.on{background:#2f5bea;color:#fff}
#lab{position:fixed;inset:0;pointer-events:none;overflow:hidden}.tg{position:absolute;left:0;top:0;text-align:center;white-space:nowrap;font-size:12px;text-shadow:0 0 3px #fff,0 0 3px #fff}.tg b{display:block;font-size:13px}.tg span{color:#3b4456}
#ld,#nr{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;padding:12px 16px;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.15);max-width:86vw;text-align:center}
#nr{top:auto;bottom:calc(120px + env(safe-area-inset-bottom));transform:translateX(-50%);font-size:13px;padding:8px 12px;pointer-events:none}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function build(app) {
    const v3 = app.v3;
    if (!v3 || !v3.root) throw new Error(t('3D vaizdas šioje naršyklėje neveikia – peržiūros sukurti negalima.'));
    const parts = collectLayers(v3);
    if (!parts.length) throw new Error(t('3D modelis tuščias.'));
    const glb = N.Model3D.toGLB(parts, { name: app.fileBase() });
    const layers = [...new Set(parts.map((p) => p.name.split('|')[0]))];
    const [g, th] = await Promise.all([pack(glb), threeBytes().then(pack)]);
    const M = meta(app, layers);
    M.ground = groundGrid(app.p, parts);
    const json = JSON.stringify(M).replace(/</g, '\\u003c');
    const html = `<!DOCTYPE html>
<html lang="${esc(N.LANG || 'lt')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(M.name)} – 3D</title><style>${CSS}</style></head><body>
<canvas id="cv"></canvas><div id="lab"></div>
<div id="hd"><h1>${esc(M.name)}</h1><p>${esc(M.tx.hint)}</p></div>
<div id="bar"></div><div id="nr" hidden>${esc(M.tx.noroof)}</div><div id="ld">${esc(M.tx.load)}</div>
<script type="application/octet-stream" id="three" data-z="${th.z}">${th.d}</script>
<script type="application/octet-stream" id="glb" data-z="${g.z}">${g.d}</script>
<script>(${viewerMain.toString()})(${json});</script>
</body></html>`;
    return { html, bytes: new Blob([html]).size, glb: glb.length, glbZ: g.d.length, three: th.d.length, layers, parts: parts.length };
  }

  N.Viewer3D = {
    build, layerOf,
    async export(app) {
      try {
        app.toast(t('Ruošiama 3D peržiūra…'));
        const r = await build(app);
        await app.saveBlob(new Blob([r.html], { type: 'text/html;charset=utf-8' }), app.fileBase() + ' – 3D peržiūra.html');
        app.toast(t('3D peržiūra atsisiųsta ({mb} MB). Failą atidarykite bet kurioje naršyklėje – internetas nereikalingas.', { mb: (r.bytes / 1048576).toFixed(1).replace('.', ',') }));
      } catch (e) { app.toast(e.message || String(e)); }
    },
  };
})();
