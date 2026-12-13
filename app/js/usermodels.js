/* Savi 3D baldai: GLB (glTF 2.0) failo importas į katalogą „Mano modeliai“.
   Modeliai saugomi naršyklėje (IndexedDB) ir paskyroje (db, dalimis), projekte – tik nuoroda.
   Palaikoma: tinklai, mazgų transformacijos, spalvos, tekstūros (PNG/JPEG), indeksai.
   Nepalaikoma: Draco / meshopt suspaudimas (pranešama). */
(function () {
  const N = window.N;
  const MAX = 6 * 1024 * 1024; // 6 MB
  const CHUNK = 600 * 1024; // base64 simbolių vienam db dokumentui
  const parsed = new Map(); // id → {meshes, bbox}
  const raw = new Map(); // id → Uint8Array

  /* ---------- GLB skaitymas ---------- */
  function parseGLB(buf) {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('Tai ne GLB failas (reikia .glb, glTF 2.0 binarinio).');
    let off = 12, json = null, bin = null;
    while (off < buf.byteLength) {
      const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
      const body = buf.subarray(off + 8, off + 8 + len);
      if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(body));
      else if (type === 0x004e4942) bin = body;
      off += 8 + len;
    }
    if (!json) throw new Error('GLB faile nėra aprašo.');
    const req = json.extensionsRequired || [];
    if (req.some((e) => /draco|meshopt/i.test(e))) throw new Error('Modelis suspaustas (Draco / meshopt). Eksportuokite GLB be suspaudimo.');
    const view = (i) => { const v = json.bufferViews[i]; return { b: bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), stride: v.byteStride || 0 }; };
    const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const accessor = (i) => {
      const a = json.accessors[i];
      const n = NC[a.type], cnt = a.count, out = new Float32Array(cnt * n);
      if (a.bufferView == null) return { arr: out, n };
      const v = view(a.bufferView);
      const cs = { 5126: 4, 5125: 4, 5123: 2, 5122: 2, 5121: 1, 5120: 1 }[a.componentType];
      const stride = v.stride || cs * n;
      const d = new DataView(v.b.buffer, v.b.byteOffset + (a.byteOffset || 0));
      const rd = {
        5126: (o) => d.getFloat32(o, true), 5125: (o) => d.getUint32(o, true), 5123: (o) => d.getUint16(o, true),
        5122: (o) => d.getInt16(o, true), 5121: (o) => d.getUint8(o), 5120: (o) => d.getInt8(o),
      }[a.componentType];
      const norm = a.normalized ? { 5123: 65535, 5122: 32767, 5121: 255, 5120: 127 }[a.componentType] || 1 : 1;
      for (let k = 0; k < cnt; k++) for (let j = 0; j < n; j++) out[k * n + j] = rd(k * stride + j * cs) / norm;
      return { arr: out, n };
    };
    // tekstūros paveikslai
    const images = (json.images || []).map((im) => {
      if (im.bufferView == null) return null;
      const v = view(im.bufferView);
      return URL.createObjectURL(new Blob([v.b.slice()], { type: im.mimeType || 'image/png' }));
    });
    const mats = (json.materials || []).map((m) => {
      const pb = m.pbrMetallicRoughness || {};
      const t = pb.baseColorTexture ? json.textures && json.textures[pb.baseColorTexture.index] : null;
      return {
        color: pb.baseColorFactor || [1, 1, 1, 1],
        rough: pb.roughnessFactor != null ? pb.roughnessFactor : 0.8, metal: pb.metallicFactor != null ? pb.metallicFactor : 0,
        img: t && t.source != null ? images[t.source] : null,
        blend: m.alphaMode === 'BLEND', double: !!m.doubleSided,
      };
    });
    // mazgų medis → pasaulinės matricos
    const meshes = [];
    const T = window.THREE;
    const visit = (ni, parent) => {
      const nd = json.nodes[ni];
      const m = new T.Matrix4();
      if (nd.matrix) m.fromArray(nd.matrix);
      else m.compose(new T.Vector3(...(nd.translation || [0, 0, 0])), new T.Quaternion(...(nd.rotation || [0, 0, 0, 1])), new T.Vector3(...(nd.scale || [1, 1, 1])));
      const w = new T.Matrix4().multiplyMatrices(parent, m);
      if (nd.mesh != null) {
        for (const pr of json.meshes[nd.mesh].primitives) {
          if (pr.mode != null && pr.mode !== 4) continue;
          if (pr.attributes.POSITION == null) continue;
          meshes.push({
            pos: accessor(pr.attributes.POSITION).arr,
            nor: pr.attributes.NORMAL != null ? accessor(pr.attributes.NORMAL).arr : null,
            uv: pr.attributes.TEXCOORD_0 != null ? accessor(pr.attributes.TEXCOORD_0).arr : null,
            idx: pr.indices != null ? accessor(pr.indices).arr : null,
            mat: pr.material != null ? mats[pr.material] : null,
            m: w,
          });
        }
      }
      (nd.children || []).forEach((c) => visit(c, w));
    };
    const sc = json.scenes ? json.scenes[json.scene || 0] : { nodes: json.nodes.map((_, i) => i) };
    sc.nodes.forEach((ni) => visit(ni, new T.Matrix4()));
    if (!meshes.length) throw new Error('Modelyje nerasta trikampių tinklų.');
    // gaubiantis stačiakampis (metrais, glTF Y – aukštyn)
    const bb = new T.Box3(), v = new T.Vector3();
    let tris = 0;
    meshes.forEach((me) => { for (let i = 0; i < me.pos.length; i += 3) bb.expandByPoint(v.set(me.pos[i], me.pos[i + 1], me.pos[i + 2]).applyMatrix4(me.m)); tris += (me.idx ? me.idx.length : me.pos.length / 3) / 3; });
    return { meshes, bb, tris: Math.round(tris) };
  }

  /* ---------- 3D sukūrimas (kviečia view3d per N.FURN_EXT) ---------- */
  const texCache = new Map();
  function tex(url) {
    if (!url) return null;
    if (texCache.has(url)) return texCache.get(url);
    const T = window.THREE;
    const t = new T.TextureLoader().load(url, () => { if (N.App && N.App.v3) N.App.v3.dirty = true; });
    t.flipY = false; t.colorSpace = T.SRGBColorSpace || undefined; if (T.sRGBEncoding && !T.SRGBColorSpace) t.encoding = T.sRGBEncoding;
    texCache.set(url, t);
    return t;
  }
  function buildInto(group, id, w, d, h, tint) {
    const T = window.THREE;
    const md = parsed.get(id);
    if (!md) { // modelis dar neįkeltas – dėžė vietoje
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: '#c9c4bb', transparent: true, opacity: 0.6 }));
      m.position.y = h / 2; group.add(m);
      load(id).then((ok) => { if (ok && N.App) { N.App.p._rev = (N.App.p._rev || 0) + 1; N.App.renderAll(); } });
      return;
    }
    const sz = md.bb.getSize(new T.Vector3()), c = md.bb.getCenter(new T.Vector3());
    const sx = w / Math.max(sz.x, 1e-3), sy = h / Math.max(sz.y, 1e-3), sz2 = d / Math.max(sz.z, 1e-3);
    const fit = new T.Matrix4().makeScale(sx, sy, sz2).multiply(new T.Matrix4().makeTranslation(-c.x, -md.bb.min.y, -c.z));
    for (const me of md.meshes) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(me.pos, 3));
      if (me.nor) g.setAttribute('normal', new T.BufferAttribute(me.nor, 3));
      if (me.uv) g.setAttribute('uv', new T.BufferAttribute(me.uv, 2));
      if (me.idx) g.setIndex(Array.from(me.idx));
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(fit, me.m));
      if (!me.nor) g.computeVertexNormals();
      const mt = me.mat || { color: [0.8, 0.8, 0.8, 1], rough: 0.8, metal: 0 };
      const col = new T.Color().setRGB(mt.color[0], mt.color[1], mt.color[2]);
      if (tint) col.multiply(new T.Color(tint));
      const map = me.uv ? tex(mt.img) : null;
      group.add(new T.Mesh(g, new T.MeshStandardMaterial({
        color: col, roughness: mt.rough, metalness: mt.metal, map,
        transparent: mt.blend || mt.color[3] < 1, opacity: mt.color[3], side: mt.double ? T.DoubleSide : T.FrontSide,
      })));
    }
  }
  N.FURN_EXT = N.FURN_EXT || {};
  N.FURN_EXT.userGLB = (group, w, d, h, col, def, it) => buildInto(group, def.um, w, d, h, it && it.color && it.color !== '#ffffff' && def.colors ? it.color : null);

  /* ---------- Saugykla ---------- */
  const IDB = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res) => {
        try {
          const r = indexedDB.open('nk-models', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('m');
          r.onsuccess = () => res((this.db = r.result));
          r.onerror = () => res(null);
        } catch (e) { res(null); }
      });
    },
    async get(k) { const db = await this.open(); if (!db) return null; return new Promise((res) => { const q = db.transaction('m').objectStore('m').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); },
    async set(k, v) { const db = await this.open(); if (!db) return; return new Promise((res) => { const t = db.transaction('m', 'readwrite'); t.objectStore('m').put(v, k); t.oncomplete = res; t.onerror = res; }); },
    async del(k) { const db = await this.open(); if (!db) return; return new Promise((res) => { const t = db.transaction('m', 'readwrite'); t.objectStore('m').delete(k); t.oncomplete = res; t.onerror = res; }); },
  };
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const mcol = () => (N.Store && N.Store.mode === 'cloud' ? N.Store.db.collection('data/users/' + N.Store.uid + '/m') : null);

  let list = []; // [{id, name, w, d, h, price, grp, tris, size}]
  const LSK = 'nk-models';
  function register(m) {
    if (N.ITEM_GROUPS && !N.ITEM_GROUPS.includes('Mano modeliai')) N.ITEM_GROUPS.unshift('Mano modeliai');
    N.ITEMS['um-' + m.id] = {
      id: 'um-' + m.id, name: m.name, grp: m.outdoor ? 'Aplinka' : 'Mano modeliai', w: m.w, d: m.d, h: m.h, model: 'userGLB', sym: 'rect', um: m.id,
      price: m.price > 0 ? 'USR-' + m.id : null, mult: 1, colors: null, sockets: 0, outdoor: !!m.outdoor, user: true,
    };
    if (m.price > 0) N.PRICES['USR-' + m.id] = { m: +m.price, d: 0, h: 0, u: 'vnt', name: m.name, src: 'own' };
  }
  async function load(id) {
    if (parsed.has(id)) return true;
    if (load._p && load._p[id]) return load._p[id];
    (load._p = load._p || {})[id] = (async () => {
      let u8 = await IDB.get(id);
      if (!u8 && mcol()) {
        try {
          const meta = await mcol().doc(id).get();
          if (meta.exists) {
            const n = meta.data().chunks || 0;
            let s = '';
            for (let i = 0; i < n; i++) { const c = await mcol().doc(id + '_' + i).get(); s += c.data().d; }
            u8 = unb64(s);
            IDB.set(id, u8);
          }
        } catch (e) { console.warn('modelis', e); }
      }
      if (!u8) return false;
      try { parsed.set(id, parseGLB(u8)); raw.set(id, u8); return true; } catch (e) { console.warn(e); return false; }
    })();
    return load._p[id];
  }
  async function saveList() {
    try { localStorage.setItem(LSK, JSON.stringify(list)); } catch (e) { /* pilna */ }
    if (mcol()) { try { await N.Store.col().doc('models').set({ kind: 'models', list: JSON.stringify(list) }); } catch (e) { console.warn(e); } }
  }
  async function init() {
    try { list = JSON.parse(localStorage.getItem(LSK) || '[]'); } catch (e) { list = []; }
    if (N.Store && N.Store.mode === 'cloud') {
      try {
        const s = await N.Store.col().doc('models').get();
        if (s.exists) {
          const cl = JSON.parse(s.data().list || '[]');
          cl.forEach((m) => { if (!list.find((x) => x.id === m.id)) list.push(m); });
        }
      } catch (e) { console.warn(e); }
    }
    list.forEach(register);
  }

  /* ---------- Importo dialogas ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function pick(app) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.glb,model/gltf-binary';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      if (f.size > MAX) { app.toast(`Failas per didelis (${(f.size / 1048576).toFixed(1)} MB). Didžiausias – 6 MB.`); return; }
      const u8 = new Uint8Array(await f.arrayBuffer());
      let md;
      try { md = parseGLB(u8); } catch (e) { app.toast(e.message); return; }
      dialog(app, f.name.replace(/\.glb$/i, ''), u8, md);
    };
    inp.click();
  }
  function dialog(app, name, u8, md) {
    const T = window.THREE;
    const s = md.bb.getSize(new T.Vector3());
    // jei modelis labai didelis – greičiausiai centimetrais / milimetrais
    let k = 100;
    const mx = Math.max(s.x, s.y, s.z);
    if (mx > 300) k = 0.1; else if (mx > 30) k = 1;
    const cm = (x) => Math.max(1, Math.round(x * k));
    app.dialog(`<h2>Savas 3D baldas</h2>
      <p class="mu">Modelis: ${md.meshes.length} dalys, ${md.tris.toLocaleString(N.LOCALE)} trikampių, ${u8.length < 1048576 ? Math.max(1, Math.round(u8.length / 1024)) + ' KB' : (u8.length / 1048576).toFixed(1).replace('.', ',') + ' MB'}.</p>
      <label class="f">Pavadinimas<input id="um-n" type="text" value="${esc(name)}"></label>
      <div class="g2"><label class="f">Plotis, cm<input id="um-w" type="number" min="1" value="${cm(s.x)}"></label><label class="f">Gylis, cm<input id="um-d" type="number" min="1" value="${cm(s.z)}"></label></div>
      <div class="g2"><label class="f">Aukštis, cm<input id="um-h" type="number" min="1" value="${cm(s.y)}"></label><label class="f">Kaina sąmatai, € (nebūtina)<input id="um-p" type="number" min="0" value=""></label></div>
      <label class="f"><span><input type="checkbox" id="um-o"> Lauko daiktas (kiemui)</span></label>
      <p class="mu">Matmenys apskaičiuoti iš modelio; pakeiskite, jei reikia. Modelis išsaugomas jūsų paskyroje ir rodomas kataloge „Mano modeliai“.</p>
      <div class="row"><button class="btn pri" value="ok">Įkelti ir pastatyti</button><button class="btn" value="no">Atšaukti</button></div>`, async (v, f) => {
      if (v !== 'ok') return;
      const q = (sel) => f.querySelector(sel);
      const m = {
        id: N.uid('m'), name: q('#um-n').value.trim() || 'Mano baldas',
        w: Math.max(1, +q('#um-w').value || 50), d: Math.max(1, +q('#um-d').value || 50), h: Math.max(1, +q('#um-h').value || 50),
        price: Math.max(0, +q('#um-p').value || 0), outdoor: q('#um-o').checked, tris: md.tris, size: u8.length, added: Date.now(),
      };
      await store(m, u8, md);
      place(app, m);
    });
  }
  async function store(m, u8, md) {
    parsed.set(m.id, md); raw.set(m.id, u8);
    await IDB.set(m.id, u8);
    if (mcol()) {
      try {
        const s = b64(u8), n = Math.ceil(s.length / CHUNK);
        for (let i = 0; i < n; i++) await mcol().doc(m.id + '_' + i).set({ d: s.slice(i * CHUNK, (i + 1) * CHUNK) });
        await mcol().doc(m.id).set({ name: m.name, chunks: n, size: u8.length });
      } catch (e) { console.warn('modelio išsaugoti paskyroje nepavyko', e); }
    }
    list.push(m); register(m);
    await saveList();
  }
  function place(app, m) {
    const p = app.p, li = app.level || 0;
    let x = 0, y = 0;
    const rooms = p.rooms.filter((r) => r.level === li && (m.outdoor ? N.isOutdoor(r) : !N.isOutdoor(r)));
    const sel = app.sel && app.sel.kind === 'room' ? p.rooms.find((r) => r.id === app.sel.id) : null;
    const r = sel || rooms.sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0];
    if (r) { const c = N.G.centroid ? N.G.centroid(r.pts) : r.pts.reduce((s, v) => [s[0] + v[0] / r.pts.length, s[1] + v[1] / r.pts.length], [0, 0]); x = c[0]; y = c[1]; }
    const it = { id: N.uid('i'), cat: 'um-' + m.id, x: Math.round(x), y: Math.round(y), rot: 0, level: li };
    p.items.push(it);
    p._rev = (p._rev || 0) + 1;
    app.sel = { kind: 'item', id: it.id };
    app.commit();
    app.toast(`„${m.name}“ pastatytas. Jį rasite kataloge „Mano modeliai“.`);
  }
  async function remove(id) {
    list = list.filter((m) => m.id !== id);
    delete N.ITEMS['um-' + id]; delete N.PRICES['USR-' + id];
    parsed.delete(id); raw.delete(id);
    await IDB.del(id);
    await saveList();
  }

  N.UserModels = { parseGLB, init, load, pick, remove, store, list: () => list.slice(), parsed };
})();
