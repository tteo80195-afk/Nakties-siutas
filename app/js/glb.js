/* 3D modelio eksportas: glTF 2.0 binarinis (.glb) ir OBJ.
   Atidaroma Blender, SketchUp (per importą), Windows 3D peržiūra, Twinmotion, Lumion.
   Geometrija sujungiama pagal medžiagą; tekstūros pakeičiamos jų vidutine spalva. */
(function () {
  const N = window.N;

  // vidutinė tekstūros spalva (sRGB 0..1), talpykloje pagal tekstūrą
  const avgCache = new WeakMap();
  function texAvg(tex) {
    if (!tex || !tex.image) return null;
    if (avgCache.has(tex)) return avgCache.get(tex);
    let res = null;
    try {
      const c = document.createElement('canvas'); c.width = c.height = 8;
      const g = c.getContext('2d');
      g.drawImage(tex.image, 0, 0, 8, 8);
      const d = g.getImageData(0, 0, 8, 8).data;
      let r = 0, gg = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4;
      res = [r / n / 255, gg / n / 255, b / n / 255];
    } catch (e) { res = null; }
    avgCache.set(tex, res);
    return res;
  }
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

  // grąžina [{name, color:[r,g,b,a] linijinė, rough, metal, pos:Float32Array, nor:Float32Array}]
  function collect(root) {
    const T = window.THREE;
    root.updateMatrixWorld(true);
    const groups = new Map();
    const m4 = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3(), n = new T.Vector3();
    const keyOf = (mat) => {
      const tc = texAvg(mat.map);
      const base = mat.color ? [mat.color.r, mat.color.g, mat.color.b] : [0.8, 0.8, 0.8];
      // three.js spalva jau linijinė; tekstūros vidurkis sRGB → linijinė ir dauginamas
      const col = tc ? base.map((x, i) => x * lin(tc[i])) : base;
      const a = mat.transparent ? (mat.opacity != null ? mat.opacity : 1) : 1;
      const rough = mat.roughness != null ? mat.roughness : 0.8, metal = mat.metalness || 0;
      const k = col.map((x) => x.toFixed(3)).join(',') + '|' + a.toFixed(2) + '|' + rough.toFixed(2) + '|' + metal.toFixed(2);
      return { k, col, a, rough, metal, name: mat.name || '' };
    };
    const push = (mesh, geo, mat, world, idxFilter) => {
      const info = keyOf(mat);
      let g = groups.get(info.k);
      if (!g) { g = { info, pos: [], nor: [] }; groups.set(info.k, g); }
      const P = geo.attributes.position, Nn = geo.attributes.normal;
      nm.getNormalMatrix(world);
      const flip = world.determinant() < 0;
      const idx = geo.index;
      const cnt = idx ? idx.count : P.count;
      const s = idxFilter ? idxFilter[0] : 0, e = idxFilter ? Math.min(cnt, idxFilter[0] + idxFilter[1]) : cnt;
      for (let t = s; t + 2 < e + 0.5 && t + 2 < cnt; t += 3) {
        const tri = [0, 1, 2].map((j) => (idx ? idx.getX(t + j) : t + j));
        if (flip) tri.reverse();
        for (const i of tri) {
          v.fromBufferAttribute(P, i).applyMatrix4(world);
          g.pos.push(v.x, v.y, v.z);
          if (Nn) n.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0);
          g.nor.push(n.x, n.y, n.z);
        }
      }
    };
    const visible = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || !visible(o)) return;
      if (o.userData && o.userData.noExport) return;
      // begalinė žemė aplink sklypą ir dangus – ne modelio dalis
      if (!o.isInstancedMesh) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const sc = o.matrixWorld.getMaxScaleOnAxis();
        if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius * sc > 150) return;
      }
      const geo = o.geometry, mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some((m) => !m || m.visible === false)) return;
      const each = (world) => {
        if (Array.isArray(o.material) && geo.groups && geo.groups.length) {
          for (const gr of geo.groups) { const m = o.material[gr.materialIndex]; if (m) push(o, geo, m, world, [gr.start, gr.count]); }
        } else push(o, geo, mats[0], world, null);
      };
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); each(new T.Matrix4().multiplyMatrices(o.matrixWorld, m4)); }
      } else each(o.matrixWorld);
    });
    let i = 0;
    return [...groups.values()].filter((g) => g.pos.length).map((g) => ({
      name: g.info.name || 'medžiaga ' + ++i,
      color: [...g.info.col, g.info.a], rough: g.info.rough, metal: g.info.metal,
      pos: new Float32Array(g.pos), nor: new Float32Array(g.nor),
    }));
  }

  function toGLB(parts, meta) {
    const json = {
      asset: { version: '2.0', generator: 'Namo konfigūratorius' },
      scene: 0, scenes: [{ name: meta.name || 'Namas', nodes: [] }],
      nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [],
    };
    const chunks = []; let off = 0;
    const addView = (arr, target) => {
      const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
      chunks.push(bytes); const pad = (4 - (bytes.length % 4)) % 4; if (pad) chunks.push(new Uint8Array(pad));
      json.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: bytes.length, target });
      off += bytes.length + pad;
      return json.bufferViews.length - 1;
    };
    parts.forEach((p, k) => {
      const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < p.pos.length; i += 3) for (let j = 0; j < 3; j++) { const x = p.pos[i + j]; if (x < mn[j]) mn[j] = x; if (x > mx[j]) mx[j] = x; }
      const cnt = p.pos.length / 3;
      json.accessors.push({ bufferView: addView(p.pos, 34962), componentType: 5126, count: cnt, type: 'VEC3', min: mn, max: mx });
      json.accessors.push({ bufferView: addView(p.nor, 34962), componentType: 5126, count: cnt, type: 'VEC3' });
      const mat = { name: p.name, pbrMetallicRoughness: { baseColorFactor: p.color.map((x) => Math.max(0, Math.min(1, x))), metallicFactor: p.metal, roughnessFactor: p.rough }, doubleSided: true };
      if (p.color[3] < 0.999) mat.alphaMode = 'BLEND';
      json.materials.push(mat);
      json.meshes.push({ name: p.name, primitives: [{ attributes: { POSITION: 2 * k, NORMAL: 2 * k + 1 }, material: k }] });
      json.nodes.push({ name: p.name, mesh: k });
      json.scenes[0].nodes.push(k);
    });
    json.buffers.push({ byteLength: off });
    const enc = new TextEncoder();
    let js = enc.encode(JSON.stringify(json));
    const jpad = (4 - (js.length % 4)) % 4;
    if (jpad) { const t = new Uint8Array(js.length + jpad); t.set(js); t.fill(0x20, js.length); js = t; }
    const total = 12 + 8 + js.length + 8 + off;
    const out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, js.length, true); dv.setUint32(16, 0x4e4f534a, true); out.set(js, 20);
    let o = 20 + js.length;
    dv.setUint32(o, off, true); dv.setUint32(o + 4, 0x004e4942, true); o += 8;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return out;
  }

  function toOBJ(parts, base) {
    const obj = ['# Namo konfigūratorius', 'mtllib ' + base + '.mtl'], mtl = ['# Namo konfigūratorius'];
    let vi = 1;
    parts.forEach((p, k) => {
      const mname = 'm' + k;
      mtl.push('newmtl ' + mname, 'Kd ' + p.color.slice(0, 3).map((x) => Math.pow(Math.max(0, x), 1 / 2.2).toFixed(4)).join(' '), 'd ' + p.color[3].toFixed(3), '');
      obj.push('o ' + p.name.replace(/\s+/g, '_'), 'usemtl ' + mname);
      for (let i = 0; i < p.pos.length; i += 3) obj.push('v ' + p.pos[i].toFixed(4) + ' ' + p.pos[i + 1].toFixed(4) + ' ' + p.pos[i + 2].toFixed(4));
      for (let i = 0; i < p.nor.length; i += 3) obj.push('vn ' + p.nor[i].toFixed(3) + ' ' + p.nor[i + 1].toFixed(3) + ' ' + p.nor[i + 2].toFixed(3));
      const c = p.pos.length / 3;
      for (let i = 0; i < c; i += 3) { const a = vi + i, b = a + 1, d = a + 2; obj.push(`f ${a}//${a} ${b}//${b} ${d}//${d}`); }
      vi += c;
    });
    return { obj: obj.join('\n'), mtl: mtl.join('\n') };
  }

  const save = (app, name, data, mime) => app.saveBlob(new Blob([data], { type: mime }), name);

  N.Model3D = {
    collect, toGLB, toOBJ,
    async export(app, fmt) {
      const v3 = app.v3;
      if (!v3 || !v3.root) { app.toast('3D vaizdas šioje naršyklėje neveikia – modelio eksportuoti negalima.'); return; }
      const parts = collect(v3.root);
      if (!parts.length) { app.toast('3D modelis tuščias.'); return; }
      const base = app.fileBase();
      let tri = 0; parts.forEach((p) => (tri += p.pos.length / 9));
      if (fmt === 'obj') {
        const r = toOBJ(parts, base);
        await save(app, base + '.obj', r.obj, 'text/plain');
        await save(app, base + '.mtl', r.mtl, 'text/plain');
      } else {
        await save(app, base + '.glb', toGLB(parts, { name: base }), 'model/gltf-binary');
      }
      app.toast(`3D modelis atsisiųstas: ${parts.length} medžiagos, ${Math.round(tri).toLocaleString(N.LOCALE)} trikampių.`);
    },
  };
})();
