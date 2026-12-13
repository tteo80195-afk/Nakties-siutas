/* Namo konfigūratorius — geodezinės nuotraukos (DXF) importas: aukščio taškai ir sklypo riba.
   Skaito: POINT / INSERT su Z, aukščių užrašus (TEXT, MTEXT, ATTRIB „123.45“) šalia taško žymės (POINT, INSERT, mažas CIRCLE),
   horizontales (LWPOLYLINE su aukščiu, sluoksnis HORIZ/CONTOUR), uždarus kontūrus sklypo ribai (sluoksnis RIBA, SKLYPAS ar didžiausias).
   Rezultatas: p.site.points (cm nuo ±0,00), p.site.poly, p.site.north. N.parseDXF (braižymo fonas) nekeičiamas. */
(function () {
  const N = window.N, G = N.G, esc = N.esc;
  const UNITS = { 1: 2.54, 2: 30.48, 4: 0.1, 5: 1, 6: 100 };
  const NUM = /^[+-]?\d{1,4}[.,]\d{1,3}$/;
  const BOUND = /RIBA|SKLYP|BOUND|PARCEL|PLOT|KADAST|ZEM/i;
  const CONT = /HORIZ|CONTOUR|ISOLIN|IZOLIN/i;

  function pairs(txt) {
    const L = txt.split(/\r?\n/);
    const out = [];
    for (let i = 0; i + 1 < L.length; i += 2) out.push([parseInt(L[i], 10), L[i + 1].trim()]);
    return out;
  }
  const num = (e, c, d = 0) => { const f = e.g.find((x) => x[0] === c); return f ? parseFloat(f[1]) : d; };
  const str = (e, c, d = '') => { const f = e.g.find((x) => x[0] === c); return f ? f[1] : d; };
  const all = (e, c) => e.g.filter((x) => x[0] === c).map((x) => parseFloat(x[1]));
  const cleanText = (s) => s.replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, '').replace(/\\P/g, ' ').trim();

  /** DXF → {f (cm vienetui), pts:[{x,y,z,src}], polys:[{pts,layer,area}], counts} (piešinio koordinatėmis, z – cm). */
  N.parseSurvey = (txt) => {
    const P = pairs(txt);
    let ins = 0, ents = null;
    for (let i = 0; i < P.length; i++) {
      if (P[i][0] === 9 && P[i][1] === '$INSUNITS' && P[i + 1]) ins = parseInt(P[i + 1][1], 10) || 0;
      if (P[i][0] === 0 && P[i][1] === 'SECTION' && P[i + 1] && P[i + 1][1] === 'ENTITIES') {
        let j = i + 2;
        const list = [];
        let cur = null;
        for (; j < P.length && !(P[j][0] === 0 && P[j][1] === 'ENDSEC'); j++) {
          const [c, v] = P[j];
          if (c === 0) { cur = { type: v, g: [] }; list.push(cur); } else if (cur) cur.g.push([c, v]);
        }
        ents = list;
        break;
      }
    }
    if (!ents) throw new Error('DXF faile nerasta objektų (ENTITIES).');
    const pts3 = [], marks = [], texts = [], polys = [], cont = [];
    let lastInsert = null;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i], layer = str(e, 8);
      if (str(e, 67) === '1') continue;
      switch (e.type) {
        case 'POINT': {
          const x = num(e, 10), y = num(e, 20), z = num(e, 30);
          if (z) pts3.push({ x, y, zu: z, src: 'z' }); else marks.push({ x, y });
          break;
        }
        case 'INSERT': {
          const x = num(e, 10), y = num(e, 20), z = num(e, 30);
          lastInsert = { x, y, used: false };
          if (z) { pts3.push({ x, y, zu: z, src: 'z' }); lastInsert.used = true; } else marks.push(lastInsert);
          break;
        }
        case 'ATTRIB': {
          const t = cleanText(str(e, 1));
          if (NUM.test(t) && lastInsert && !lastInsert.used) { pts3.push({ x: lastInsert.x, y: lastInsert.y, zm: parseFloat(t.replace(',', '.')), src: 't' }); lastInsert.used = true; }
          break;
        }
        case 'CIRCLE': { const r = num(e, 40); marks.push({ x: num(e, 10), y: num(e, 20), r }); break; }
        case 'TEXT': case 'MTEXT': {
          const t = cleanText(str(e, 1) + (e.type === 'MTEXT' ? all(e, 3).join('') : ''));
          if (NUM.test(t)) texts.push({ x: num(e, 10), y: num(e, 20), zm: parseFloat(t.replace(',', '.')), h: num(e, 40, 1) });
          break;
        }
        case 'LWPOLYLINE': {
          const X = all(e, 10), Y = all(e, 20);
          const pts = X.map((x, k) => [x, Y[k]]);
          const closed = (num(e, 70) & 1) === 1 || (pts.length > 3 && G.dist(pts[0], pts[pts.length - 1]) < 1e-6);
          const elev = num(e, 38);
          if (elev && CONT.test(layer)) cont.push({ pts, z: elev });
          else if (closed && pts.length >= 3) polys.push({ pts: G.dist(pts[0], pts[pts.length - 1]) < 1e-6 ? pts.slice(0, -1) : pts, layer });
          break;
        }
        case 'POLYLINE': {
          const flags = num(e, 70);
          const pts = [], zs = [];
          let j = i + 1;
          for (; j < ents.length && ents[j].type === 'VERTEX'; j++) { pts.push([num(ents[j], 10), num(ents[j], 20)]); zs.push(num(ents[j], 30)); }
          i = j; // SEQEND
          const closed = (flags & 1) === 1;
          if (zs.some((z) => z) && CONT.test(layer)) cont.push({ pts, z: zs[0] });
          else if (closed && pts.length >= 3) polys.push({ pts, layer });
          break;
        }
        default:
      }
    }
    // vienetai: jei nenurodyti – pagal koordinačių dydį (LKS-94 metrais ~ 10⁵–10⁶)
    const sample = pts3.concat(texts, marks).concat(polys.flatMap((q) => q.pts.map((v) => ({ x: v[0], y: v[1] }))));
    let f = UNITS[ins];
    if (!f) {
      const ext = sample.length ? Math.max(...sample.map((q) => Math.abs(q.x))) : 0;
      const span = sample.length ? Math.max(...sample.map((q) => q.x)) - Math.min(...sample.map((q) => q.x)) : 0;
      f = ext > 1e5 || span < 2000 ? 100 : span < 2e5 ? 1 : 0.1;
    }
    // užrašai prie žymių (artimiausia žymė iki ~2 m arba 3 teksto aukščių)
    const used = new Set();
    texts.forEach((t) => {
      const R = Math.max(200 / f, t.h * 3);
      let best = -1, bd = Infinity;
      marks.forEach((m, k) => { if (m.used || used.has(k) || (m.r && m.r * f > 100)) return; const d = Math.hypot(m.x - t.x, m.y - t.y); if (d < R && d < bd) { bd = d; best = k; } });
      if (best >= 0) { used.add(best); pts3.push({ x: marks[best].x, y: marks[best].y, zm: t.zm, src: 't' }); }
      else pts3.push({ x: t.x, y: t.y, zm: t.zm, src: 't' });
    });
    // horizontalės – kas kelintas viršūnė
    cont.forEach((c) => { const st = Math.max(1, Math.round(c.pts.length / 12)); c.pts.forEach((v, k) => { if (k % st === 0) pts3.push({ x: v[0], y: v[1], zu: c.z, src: 'c' }); }); });
    const pts = pts3.map((q) => ({ x: q.x, y: q.y, z: q.zm != null ? q.zm * 100 : q.zu * f, src: q.src }));
    polys.forEach((q) => (q.area = G.absArea(q.pts) * f * f / 1e4));
    polys.sort((a, b) => (BOUND.test(b.layer) - BOUND.test(a.layer)) || b.area - a.area);
    return {
      f, pts, polys,
      counts: { z: pts.filter((q) => q.src === 'z').length, t: pts.filter((q) => q.src === 't').length, c: pts.filter((q) => q.src === 'c').length },
    };
  };

  /** Piešinio koordinatės → plano cm. */
  function transform(S, o) {
    const ref = o.ref;
    const th = (o.rot * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
    return (x, y) => {
      const u = (x - ref[0]) * S.f, v = -(y - ref[1]) * S.f;
      return [o.at[0] + u * c - v * s + o.dx, o.at[1] + u * s + v * c + o.dy];
    };
  }
  function thin(pts, maxN) {
    if (pts.length <= maxN) return pts;
    const b = G.bbox(pts.map((q) => [q.x, q.y]));
    let cell = Math.sqrt(((b.x1 - b.x0) * (b.y1 - b.y0)) / maxN) || 100;
    let out = pts;
    for (let k = 0; k < 6 && out.length > maxN; k++, cell *= 1.4) {
      const seen = new Map();
      pts.forEach((q) => { const key = Math.floor(q.x / cell) + ',' + Math.floor(q.y / cell); if (!seen.has(key)) seen.set(key, q); });
      out = [...seen.values()];
    }
    return out;
  }
  /** Importo rezultatas plano koordinatėmis. */
  function build(app, S, o) {
    const p = app.p;
    const hr = N.Terrain.houseRect(p);
    const at = hr ? [(hr.x0 + hr.x1) / 2, (hr.y0 + hr.y1) / 2] : [0, 0];
    const B = o.bi >= 0 ? S.polys[o.bi] : null;
    const ref = B ? G.centroid(B.pts) : S.pts.length ? [S.pts.reduce((a, q) => a + q.x, 0) / S.pts.length, S.pts.reduce((a, q) => a + q.y, 0) / S.pts.length] : [0, 0];
    const tf = transform(S, { ref, at, rot: o.rot, dx: o.dx, dy: o.dy });
    const poly = B ? B.pts.map((v) => tf(v[0], v[1]).map(Math.round)) : null;
    let pts = S.pts.map((q) => { const v = tf(q.x, q.y); return { x: Math.round(v[0]), y: Math.round(v[1]), z: q.z }; });
    if (poly) {
      const bb = G.bbox(poly);
      pts = pts.filter((q) => q.x > bb.x0 - 1000 && q.x < bb.x1 + 1000 && q.y > bb.y0 - 1000 && q.y < bb.y1 + 1000);
    }
    pts = thin(pts, 300);
    // ±0,00: artimiausias namui taškas + 45 cm
    let near = null;
    pts.forEach((q) => { const d = Math.hypot(q.x - at[0], q.y - at[1]); if (!near || d < near.d) near = { d, z: q.z }; });
    const z0 = o.z0 != null ? o.z0 * 100 : near ? near.z + 45 : 0;
    return { poly, pts: pts.map((q) => ({ id: N.uid('e'), x: q.x, y: q.y, z: Math.round(q.z - z0) })), z0, at, hr };
  }
  function preview(app, R) {
    const items = [];
    if (R.poly) items.push(...R.poly);
    R.pts.forEach((q) => items.push([q.x, q.y]));
    if (R.hr) items.push([R.hr.x0, R.hr.y0], [R.hr.x1, R.hr.y1]);
    if (!items.length) return '<p class="mu">Nėra ką rodyti.</p>';
    const b = G.bbox(items), pad = 200;
    const x0 = b.x0 - pad, y0 = b.y0 - pad, w = b.x1 - b.x0 + 2 * pad, h = b.y1 - b.y0 + 2 * pad;
    const k = w / 560;
    let s = `<svg viewBox="${x0} ${y0} ${w} ${h}" style="width:100%;max-height:340px;background:light-dark(#f4f7f1,#1f2421);border-radius:10px">`;
    if (R.poly) s += `<polygon points="${R.poly.map((v) => v.join(',')).join(' ')}" fill="rgba(111,160,79,.15)" stroke="#5d8a42" stroke-width="${2 * k}" stroke-dasharray="${8 * k} ${5 * k}"/>`;
    if (R.hr) s += `<rect x="${R.hr.x0}" y="${R.hr.y0}" width="${R.hr.x1 - R.hr.x0}" height="${R.hr.y1 - R.hr.y0}" fill="rgba(60,60,60,.35)" stroke="#333" stroke-width="${1.5 * k}"/>`;
    const lab = R.pts.length <= 60;
    R.pts.forEach((q) => { s += `<circle cx="${q.x}" cy="${q.y}" r="${3.5 * k}" fill="#a0522d"/>`; if (lab) s += `<text x="${q.x + 6 * k}" y="${q.y - 4 * k}" font-size="${10 * k}" fill="#6b3a1a">${N.Terrain.fmtZ(q.z)}</text>`; });
    return s + '</svg>';
  }
  function dialogHtml(app, S, o, name) {
    const R = build(app, S, o);
    const zs = S.pts.map((q) => q.z);
    let h = `<h2>Geodezinė nuotrauka</h2><p class="mu">${esc(name || 'DXF')}: rasta <b>${S.pts.length}</b> aukščio taškų (${S.counts.z} su Z koordinate, ${S.counts.t} iš užrašų${S.counts.c ? ', ' + S.counts.c + ' iš horizontalių' : ''}) ir <b>${S.polys.length}</b> uždarų kontūrų.`;
    if (zs.length) h += ` Aukščiai nuo ${N.fmtN(Math.min(...zs) / 100, 2)} iki ${N.fmtN(Math.max(...zs) / 100, 2)} m.`;
    h += `</p><div id="sv-prev">${preview(app, R)}</div>`;
    h += `<label class="f">Sklypo riba<select id="sv-b"><option value="-1"${o.bi < 0 ? ' selected' : ''}>Nekeisti sklypo ribos</option>${S.polys.slice(0, 30).map((q, i) => `<option value="${i}"${o.bi === i ? ' selected' : ''}>${esc(q.layer || 'be sluoksnio')} – ${N.fmtN(q.area / 100, 1)} a, ${q.pts.length} kampai</option>`).join('')}</select></label>`;
    h += `<div class="g2"><label class="f">Pasukti, °<input id="sv-rot" type="number" step="1" value="${o.rot}"></label><label class="f">±0,00 absoliutinis aukštis, m<input id="sv-z0" type="number" step="0.01" value="${(R.z0 / 100).toFixed(2)}"></label></div>`;
    h += `<div class="g2"><label class="f">Pastumti į dešinę, m<input id="sv-dx" type="number" step="0.5" value="${o.dx / 100}"></label><label class="f">Pastumti žemyn, m<input id="sv-dy" type="number" step="0.5" value="${o.dy / 100}"></label></div>`;
    h += `<label class="f"><span><input type="checkbox" id="sv-n" ${o.north ? 'checked' : ''}> Brėžinio viršus – šiaurė (nustatyti šiaurės kryptį)</span></label>`;
    h += `<p class="mu">±0,00 – 1 aukšto grindys. Pagal nutylėjimą – 45 cm virš arčiausiai namo esančio taško. Namas (pilkas) lieka vietoje, sklypas dedamas aplink jį.</p>`;
    h += `<div class="row"><button class="btn pri" value="ok"${S.pts.length || S.polys.length ? '' : ' disabled'}>Importuoti</button><button class="btn" value="">Atšaukti</button></div>`;
    return h;
  }
  function readOpts(f, o) {
    const v = (id) => { const el = f.querySelector('#' + id); return el ? parseFloat(String(el.value).replace(',', '.')) : NaN; };
    const bi = v('sv-b');
    return {
      bi: isFinite(bi) ? bi : o.bi, rot: isFinite(v('sv-rot')) ? v('sv-rot') : 0, dx: (v('sv-dx') || 0) * 100, dy: (v('sv-dy') || 0) * 100,
      z0: isFinite(v('sv-z0')) ? v('sv-z0') : null, north: !!(f.querySelector('#sv-n') || {}).checked,
    };
  }
  let pendingGeo = null; // sklypo platuma/ilguma iš LKS-94 koordinačių (saulės padėčiai)
  function apply(app, S, o) {
    const p = app.p, s = (p.site = p.site || {});
    const R = build(app, S, o);
    if (app.locked) return app.lockedToast();
    s.points = R.pts;
    s.slope = 'survey';
    if (R.poly && R.poly.length >= 3) { s.poly = R.poly; N.siteSync(p); }
    if (o.north) s.north = ((Math.round(o.rot) % 360) + 360) % 360;
    if (pendingGeo) { s.geo = { lat: +pendingGeo.lat.toFixed(6), lon: +pendingGeo.lon.toFixed(6) }; pendingGeo = null; }
    app.commit();
    app.plan.fit();
    app.toast(`Importuota: ${R.pts.length} aukščio taškų${R.poly ? ', sklypas ' + N.fmtN(N.siteArea(p) / 100, 1) + ' a' : ''}.`);
  }
  function openText(app, txt, name) {
    let S;
    try { S = N.parseSurvey(txt); } catch (e) { app.toast('Nepavyko perskaityti DXF: ' + e.message); return; }
    let o = { bi: S.polys.length ? 0 : -1, rot: 0, dx: 0, dy: 0, z0: null, north: true };
    app.dialog(dialogHtml(app, S, o, name), (v, f) => { if (v === 'ok') apply(app, S, readOpts(f, o)); });
    const f = document.getElementById('dlgf');
    const upd = (e) => {
      const id = e.target.id;
      const no = readOpts(f, o);
      if (id === 'sv-b' || id === 'sv-rot' || id === 'sv-dx' || id === 'sv-dy') no.z0 = null; // perskaičiuoti pagal naują padėtį
      o = no;
      const R = build(app, S, o);
      f.querySelector('#sv-prev').innerHTML = preview(app, R);
      if (no.z0 == null && id !== 'sv-z0') f.querySelector('#sv-z0').value = (R.z0 / 100).toFixed(2);
    };
    f.addEventListener('input', upd);
    f.addEventListener('change', upd);
    const dlg = document.getElementById('dlg');
    const off = () => { f.removeEventListener('input', upd); f.removeEventListener('change', upd); dlg.removeEventListener('close', off); };
    dlg.addEventListener('close', off);
  }
  N.Survey = {
    open(app) {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = '.dxf,.DXF';
      inp.onchange = () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const rd = new FileReader();
        rd.onload = () => openText(app, String(rd.result), file.name);
        rd.readAsText(file);
      };
      inp.click();
    },
    openText,
  };

  /** Ribų taškų koordinatės (LKS-94, iš NTR išrašo ar kadastro plano) → DXF tekstas → tas pats importo dialogas.
      Eilutė: [Nr.] X Y [Z]. LKS-94: X – šiaurė (~6 000 000), Y – rytai (~500 000); jei sukeista – atpažįstama. */
  N.Survey.coordsToDXF = (txt) => {
    const rows = [];
    for (const line of String(txt).split(/\r?\n/)) {
      const nums = (line.replace(/(\d),(\d)/g, '$1.$2').match(/[+-]?\d+(?:\.\d+)?/g) || []).map(Number);
      const big = nums.filter((v) => Math.abs(v) > 1000);
      if (big.length < 2) continue;
      let a = big[0], b = big[1];
      const iz = nums.indexOf(b) + 1;
      const z = nums.length > iz && Math.abs(nums[iz]) < 1000 && nums.indexOf(b) === nums.length - 2 ? nums[iz] : null;
      // a = X (šiaurė), b = Y (rytai), kai a > b (LKS-94 X ~ 5,9–6,3 mln.)
      const north = a > b ? a : b, east = a > b ? b : a;
      rows.push({ e: east, n: north, z });
    }
    if (rows.length < 3) return null;
    const L = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
    L.push('0', 'LWPOLYLINE', '8', 'RIBA', '90', String(rows.length), '70', '1');
    rows.forEach((r) => L.push('10', r.e.toFixed(3), '20', r.n.toFixed(3)));
    rows.filter((r) => r.z != null).forEach((r) => L.push('0', 'POINT', '8', 'TASKAI', '10', r.e.toFixed(3), '20', r.n.toFixed(3), '30', r.z.toFixed(3)));
    L.push('0', 'ENDSEC', '0', 'EOF');
    const cx = rows.reduce((t, r) => t + r.n, 0) / rows.length, cy = rows.reduce((t, r) => t + r.e, 0) / rows.length;
    const geo = N.Sun && cx > 5.8e6 && cx < 6.3e6 && cy > 2e5 && cy < 7.5e5 ? N.Sun.lks2wgs(cx, cy) : null;
    return { dxf: L.join('\n'), n: rows.length, z: rows.filter((r) => r.z != null).length, geo };
  };
  N.Survey.coords = (app) => {
    const ex = '1  6061234.56  581234.12\n2  6061260.10  581240.55\n3  6061252.33  581275.90\n4  6061226.80  581269.40';
    app.dialog(`<h3>Sklypo ribų taškai (LKS-94)</h3><p class="mu">Įklijuokite ribų taškų koordinates iš Nekilnojamojo turto registro išrašo arba kadastro plano: viena eilutė – vienas taškas (Nr., X, Y; galima ir aukštis Z). Stulpelių tvarka atpažįstama automatiškai.</p>
      <textarea id="lks-t" rows="9" style="width:100%;font-family:monospace" placeholder="${ex}"></textarea>
      <div class="row"><button class="btn" value="cancel">Atšaukti</button><button class="btn pri" value="ok">Toliau</button></div>`, (v, f) => {
      if (v !== 'ok') return;
      const t = f.querySelector('#lks-t').value;
      const R = N.Survey.coordsToDXF(t);
      if (!R) { app.toast('Reikia bent 3 taškų su X ir Y koordinatėmis.'); return; }
      pendingGeo = R.geo;
      setTimeout(() => openText(app, R.dxf, `${R.n} ribų taškai (LKS-94)`), 50);
    });
  };
})();
