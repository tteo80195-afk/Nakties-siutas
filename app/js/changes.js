/* Namo konfigūratorius — pakeitimų žurnalas ir brėžinių revizijos (GRK-10), pakeitimo įtaka sąmatai (GRK-02).
   „Pakeitimas Nr. N“: pavadinimas, pastaba, būsena pasiūlyta → patvirtinta → įtraukta (į brėžinius), susietas su versija
   (projekto būsena prieš ir po – JSON kopijos be paties žurnalo) ir su pakeistų elementų ID (patalpos, angos, daiktai, sienos,
   stogas, išorė…), kurie nustatomi automatiškai lyginant „prieš“ ir „po“.
   Įtraukus pakeitimus sukuriama revizija (Rev A, B, C…) su data; kiekviename brėžinių lape (drawings.js sheetSVG) – revizijų
   lentelė virš spaudo, paskutinės revizijos pakeisti elementai pažymėti „debesėliu“ su revizijos trikampiu (planai, fasadai,
   stogo ir pamatų planai; DXF sluoksnis REVIZIJOS).
   GRK-02: N.estimateDiff(A, B) – sąmatos eilučių Δ kiekis, Δ €, Δ darbo val. ir šilumos nuostolių Δ (H, Qh); A→B→A duoda Δ = 0.
   PDF „Pakeitimų nurodymas“ – kas pakeista, Δ kiekiai ir Δ €, „prieš / po“ planai, vietos parašams.
   API: N.Changes.{propose, approve, include, list, elementDiff, revisions, decorate, revSVG, ui, pdf}. */
(function () {
  const N = (window.N = window.N || {});
  const G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CH = (N.Changes = {});
  const STATES = ['pasiūlyta', 'patvirtinta', 'įtraukta'];
  CH.STATES = STATES;
  const REV_LET = 'ABCDEFGHJKLMNPRSTUVZ';

  /* ---------- Versijos (projekto kopijos be žurnalo) ---------- */
  const snap = (p) => { const { changes, revisions, _rev, updated, sim, ...rest } = p; return JSON.stringify(rest); };
  const load = (s) => N.normalize(JSON.parse(s));
  CH.snap = snap;
  const pc = new Map(); // json → projektas (kešas)
  const loadC = (s) => { if (!s) return null; let r = pc.get(s); if (!r) { r = load(s); pc.set(s, r); if (pc.size > 24) pc.delete(pc.keys().next().value); } return r; };

  /* ---------- GRK-02: sąmatos Δ ---------- */
  const lineKey = (l) => l.stage + '|' + l.id + '|' + l.name + '|' + (l.level == null ? '' : l.level);
  N.estimateDiff = CH.estDiff = (pa, pb) => {
    const t0 = performance.now();
    const ea = N.estimate(pa), eb = N.estimate(pb);
    const map = new Map();
    const put = (l, s) => {
      const k = lineKey(l);
      let r = map.get(k);
      if (!r) { r = { key: k, stage: l.stage, id: l.id, name: l.name, unit: l.unit, level: l.level, qa: 0, qb: 0, ta: 0, tb: 0, ha: 0, hb: 0 }; map.set(k, r); }
      r['q' + s] += l.qty; r['t' + s] += l.t; r['h' + s] += l.h || 0;
    };
    ea.lines.forEach((l) => put(l, 'a')); eb.lines.forEach((l) => put(l, 'b'));
    const order = (N.STAGES || []).map((s) => s.key);
    const rows = [...map.values()].map((r) => Object.assign(r, { dq: r.qb - r.qa, dt: r.tb - r.ta, dh: r.hb - r.ha }))
      .filter((r) => Math.abs(r.dt) >= 0.005 || Math.abs(r.dq) >= 1e-6)
      .sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage) || Math.abs(b.dt) - Math.abs(a.dt));
    let en = null;
    try { const A = N.Norms.energy(pa), B = N.Norms.energy(pb); en = { Ha: A.H, Hb: B.H, dH: B.H - A.H, Qa: A.Qh, Qb: B.Qh, dQ: B.Qh - A.Qh, clsA: A.cls, clsB: B.cls }; } catch (e) { en = null; }
    return { rows, dt: eb.total - ea.total, dh: eb.hours - ea.hours, ta: ea.total, tb: eb.total, energy: en, ms: performance.now() - t0 };
  };

  /* ---------- Elementų skirtumai (ID) ---------- */
  const GLOBAL = [['roof', 'roof', 'Stogas'], ['exterior', 'exterior', 'Išorė (fasadas, konstrukcijos)'], ['settings', 'settings', 'Sienų storiai'], ['levels', 'levels', 'Aukštai'], ['site', 'site', 'Sklypas'], ['utilities', 'utilities', 'Inžinerija']];
  const KIND_NAME = { rooms: 'patalpa', openings: 'anga', items: 'daiktas', walls: 'siena' }; // vertimas – t() rodant
  CH.elementDiff = (pa, pb) => {
    const res = [];
    ['rooms', 'openings', 'items', 'walls'].forEach((k) => {
      const A = new Map((pa[k] || []).map((x) => [x.id, x])), B = new Map((pb[k] || []).map((x) => [x.id, x]));
      B.forEach((x, id) => { const a = A.get(id); if (!a) res.push({ kind: k, id, op: 'add', level: x.level }); else if (JSON.stringify(a) !== JSON.stringify(x)) res.push({ kind: k, id, op: 'mod', level: x.level }); });
      A.forEach((x, id) => { if (!B.has(id)) res.push({ kind: k, id, op: 'del', level: x.level }); });
    });
    GLOBAL.forEach(([k, id]) => { if (JSON.stringify(pa[k] == null ? null : pa[k]) !== JSON.stringify(pb[k] == null ? null : pb[k])) res.push({ kind: k, id, op: 'mod', level: null }); });
    return res;
  };
  const elName = (p0, p1, e) => {
    const g = GLOBAL.find((x) => x[0] === e.kind);
    if (g) return t(g[2]);
    const x = ((p1 && p1[e.kind]) || []).find((q) => q.id === e.id) || ((p0 && p0[e.kind]) || []).find((q) => q.id === e.id) || {};
    let n = t(KIND_NAME[e.kind] || e.kind);
    if (e.kind === 'rooms') n = x.name || (N.ROOM_TYPES[x.type] || {}).name || n;
    else if (e.kind === 'openings') { const ty = N.OpenSched && p1 && N.OpenSched.marks(p1).of(x); n = (x.kind === 'window' ? t('langas') : t('durys')) + (ty ? ' ' + ty.mark : '') + ' ' + Math.round(x.w * 10) + '×' + Math.round(x.h * 10); }
    else if (e.kind === 'items') n = (N.ITEMS[x.cat] || {}).name || n;
    return n + (e.op === 'add' ? ' (' + t('nauja') + ')' : e.op === 'del' ? ' (' + t('pašalinta') + ')' : '');
  };
  CH.elName = elName;

  /* ---------- Žurnalas ---------- */
  CH.list = (p) => (Array.isArray(p.changes) ? p.changes : []);
  CH.revisions = (p) => (Array.isArray(p.revisions) ? p.revisions : []);
  const today = () => new Date().toISOString().slice(0, 10);
  /** Naujas pakeitimas (pasiūlyta): įrašoma dabartinė projekto būsena („prieš“). */
  CH.propose = (p, o = {}) => {
    const L = CH.list(p), R = CH.revisions(p);
    const n = L.reduce((m, c) => Math.max(m, c.n), 0) + 1;
    const c = { uid: N.uid ? N.uid('ch') : 'ch' + Date.now(), n, title: String(o.title || t('Pakeitimas') + ' Nr. ' + n).slice(0, 120), note: String(o.note || '').slice(0, 2000), state: STATES[0], at: today(), by: o.by || '',
      ver: { base: R.length ? R[R.length - 1].rev : '0', rev: p._rev || 0 }, pt: o.pt || null, manual: (o.ids || []).slice(0, 50), ids: [], before: snap(p), after: null, rev: null, hist: [{ st: STATES[0], at: today() }] };
    p.changes = L.concat([c]);
    return c;
  };
  const find = (p, n) => CH.list(p).find((c) => c.n === n);
  /** Patvirtinti: „po“ = dabartinė būsena; elementų ID – automatiškai iš skirtumo (ir rankiniai). */
  CH.approve = (p, n) => {
    const c = find(p, n);
    if (!c || c.state !== STATES[0]) return null;
    c.after = snap(p);
    const d = CH.elementDiff(loadC(c.before), loadC(c.after));
    const man = (c.manual || []).filter((id) => !d.some((e) => e.id === id)).map((id) => ({ kind: 'manual', id, op: 'mod', level: null }));
    c.ids = d.concat(man);
    const D = CH.estDiff(loadC(c.before), loadC(c.after));
    c.delta = { t: Math.round(D.dt * 100) / 100, h: Math.round(D.dh * 10) / 10, rows: D.rows.length };
    c.state = STATES[1]; c.hist.push({ st: STATES[1], at: today() });
    return c;
  };
  /** Įtraukti patvirtintus pakeitimus į brėžinius: nauja revizija (Rev A, B…). */
  CH.include = (p, ns) => {
    const L = CH.list(p).filter((c) => c.state === STATES[1] && (!ns || ns.includes(c.n)));
    if (!L.length) return null;
    const R = CH.revisions(p);
    const rev = { rev: REV_LET[R.length % REV_LET.length] + (R.length >= REV_LET.length ? Math.floor(R.length / REV_LET.length) : ''), date: today(), changes: L.map((c) => c.n), note: L.map((c) => c.title).join('; ').slice(0, 200) };
    L.forEach((c) => { c.state = STATES[2]; c.rev = rev.rev; c.hist.push({ st: STATES[2], at: today() }); });
    p.revisions = R.concat([rev]);
    return rev;
  };
  CH.remove = (p, n) => { const c = find(p, n); if (!c || c.state === STATES[2]) return false; p.changes = CH.list(p).filter((x) => x !== c); return true; };
  CH.beforeAfter = (c) => ({ before: loadC(c.before), after: c.after ? loadC(c.after) : null });

  /* ---------- Revizijų lentelė ir debesėliai brėžiniuose ---------- */
  /** Revizijų lentelė lape (popieriaus mm), virš spaudo: {svg, h}; null – kai revizijų nėra. */
  CH.revSVG = (p) => {
    const R = CH.revisions(p);
    if (!R.length) return null;
    const rows = R.slice(-5).reverse(), x = 245, w = 165, rh = 4.2, hh = 4.6, H = hh + rows.length * rh, y = 247 - H - 1;
    const tx = (s, xx, yy, o = {}) => `<text x="${xx}" y="${yy}" font-size="${o.s || 2.3}" font-family="Helvetica,Arial,sans-serif"${o.b ? ' font-weight="700"' : ''}${o.c ? ` fill="${o.c}"` : ''}>${esc(s)}</text>`;
    const cols = [0, 12, 34, 64];
    let s = `<g class="rev-table"><rect x="${x}" y="${y}" width="${w}" height="${H}" fill="#fff" stroke="#111317" stroke-width="0.35"/><rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="#eef1f7" stroke="#111317" stroke-width="0.25"/>`;
    [t('Rev.'), t('Data'), t('Pakeitimai Nr.'), t('Aprašymas')].forEach((h, i) => { s += tx(h, x + cols[i] + 1.5, y + 3.3, { b: true, s: 2.1 }); });
    cols.slice(1).forEach((cx) => { s += `<line x1="${x + cx}" y1="${y}" x2="${x + cx}" y2="${y + H}" stroke="#111317" stroke-width="0.2"/>`; });
    rows.forEach((r, i) => {
      const yy = y + hh + i * rh;
      if (i) s += `<line x1="${x}" y1="${yy}" x2="${x + w}" y2="${yy}" stroke="#9aa0a8" stroke-width="0.15"/>`;
      const d = r.note || '';
      s += tx(r.rev, x + 1.5, yy + 3, { b: true, c: '#d4351c' }) + tx(r.date, x + cols[1] + 1.5, yy + 3) + tx(r.changes.join(', '), x + cols[2] + 1.5, yy + 3) + tx(d.length > 62 ? d.slice(0, 61) + '…' : d, x + cols[3] + 1.5, yy + 3);
    });
    return { svg: s + '</g>', h: H + 1, last: R[R.length - 1].rev };
  };
  /** Paskutinės revizijos pakeistų elementų sąrašas su būsena, iš kurios imama geometrija. */
  function lastRevEls(p) {
    const R = CH.revisions(p);
    if (!R.length) return null;
    const rev = R[R.length - 1];
    const els = [];
    CH.list(p).filter((c) => rev.changes.includes(c.n)).forEach((c) => (c.ids || []).forEach((e) => els.push(Object.assign({ c }, e))));
    return { rev: rev.rev, els };
  }
  function cloudPts(out, bx) {
    const g = out.u(1.6);
    const x0 = bx[0] - g, y0 = bx[1] - g, x1 = bx[2] + g, y1 = bx[3] + g;
    const r0 = out.u(1.6), pts = [];
    const edge = (a, b) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / (r0 * 2)));
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [u[1], -u[0]]; // išorinė normalė (prieš laikrodžio rodyklę)
      for (let i = 0; i < n; i++) {
        const s0 = (L * i) / n, s1 = (L * (i + 1)) / n, rr = (s1 - s0) / 2, c = s0 + rr;
        for (let k = 0; k < 6; k++) { const an = Math.PI - (Math.PI * k) / 6; pts.push([a[0] + u[0] * (c + Math.cos(an) * rr) + nn[0] * Math.sin(an) * rr * 0.8, a[1] + u[1] * (c + Math.cos(an) * rr) + nn[1] * Math.sin(an) * rr * 0.8]); }
      }
    };
    const C = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    C.forEach((q, i) => edge(q, C[(i + 1) % 4]));
    return pts;
  }
  function drawCloud(out, bx, rev, info) {
    out.pl(cloudPts(out, bx), 'thin', { L: 'REVIZIJOS', col: '#d4351c', c: true });
    const s = out.u(4.2), tx = bx[2] + out.u(2.4), ty = bx[3] + out.u(2.4);
    out.pl([[tx, ty], [tx + s, ty], [tx + s / 2, ty + s * 0.87]], 'thin', { L: 'REVIZIJOS', col: '#d4351c', f: '#ffffff' });
    out.tx(tx + s / 2, ty + s * 0.22, rev, { h: 2, b: true, col: '#d4351c', L: 'REVIZIJOS' });
    info.push(bx);
  }
  const bbOf = (pts) => { const b = G.bbox(pts); return [b.x0, b.y0, b.x1, b.y1]; };
  /** Elemento plano dėžutė (brėžinio koordinatės: x, −y) aukšte li. */
  function planBox(pp, e, li) {
    const arr = pp[e.kind] || [];
    const x = arr.find((q) => q.id === e.id);
    if (!x || x.level !== li) return null;
    const Yp = (q) => [q[0], -q[1]];
    if (e.kind === 'rooms') return x.pts && x.pts.length >= 3 ? bbOf(x.pts.map(Yp)) : null;
    if (e.kind === 'walls') return x.a && x.b ? bbOf([x.a, x.b].map(Yp)) : null;
    if (e.kind === 'items') { try { const d = N.itemDims(x); return bbOf(G.itemPts(x, d.w, d.d).map(Yp)); } catch (er) { return null; } }
    if (e.kind === 'openings') {
      const gx = N.levelGeom(pp, li).openings.find((q) => q.o.id === x.id);
      if (gx && gx.wall) {
        const w = gx.wall, L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]], k = w.t / 2 + 8;
        const P = (s, kk) => [w.a[0] + u[0] * s + n[0] * kk, w.a[1] + u[1] * s + n[1] * kk];
        return bbOf([P(gx.along - x.w / 2, -k), P(gx.along + x.w / 2, -k), P(gx.along + x.w / 2, k), P(gx.along - x.w / 2, k)].map(Yp));
      }
      return bbOf([[x.x - x.w / 2, x.y - x.w / 2], [x.x + x.w / 2, x.y + x.w / 2]].map(Yp));
    }
    return null;
  }
  const HMAP = { S: (x, y) => x, N: (x, y) => -x, E: (x, y) => -y, W: (x, y) => y };
  const VDIR = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
  /** Debesėliai brėžinyje (drawings.js build hook): paskutinės revizijos pakeisti elementai. */
  CH.decorate = (p, kind, arg, r) => {
    if (!p.revisions || !p.revisions.length || !r || !r.out) return;
    const LR = lastRevEls(p);
    if (!LR || !LR.els.length) return;
    const out = r.out, boxes = [];
    const merge = (list) => { // persidengiančios dėžutės sujungiamos į vieną debesėlį
      const res = [];
      list.forEach((b) => { const m = res.find((q) => b[0] < q[2] + out.u(3) && b[2] > q[0] - out.u(3) && b[1] < q[3] + out.u(3) && b[3] > q[1] - out.u(3)); if (m) { m[0] = Math.min(m[0], b[0]); m[1] = Math.min(m[1], b[1]); m[2] = Math.max(m[2], b[2]); m[3] = Math.max(m[3], b[3]); } else res.push(b.slice()); });
      return res;
    };
    const whole = () => { const b = out.bbox(true); return [b.x0, b.y0, b.x1, b.y1]; };
    const has = (k) => LR.els.some((e) => e.kind === k);
    let list = [];
    if (kind === 'plan') {
      LR.els.forEach((e) => {
        if (!(e.kind in KIND_NAME)) return;
        const src = e.op === 'del' ? loadC(e.c.before) : p;
        const b = planBox(src, e, arg);
        if (b) list.push(b);
      });
    } else if (kind === 'elev') {
      const ids = new Set(LR.els.filter((e) => e.kind === 'openings').map((e) => e.id));
      if (ids.size && N.Drawings._internal && N.Drawings._internal.exteriorFaces) {
        const { faces } = N.Drawings._internal.exteriorFaces(p);
        const v = VDIR[arg], h = HMAP[arg];
        faces.forEach((f) => { if (f.o && ids.has(f.o.id) && f.n[0] * v[0] + f.n[1] * v[1] > 0.02) list.push(bbOf(f.P.map((q) => [h(q[0], q[1]), q[2]]))); });
      }
      if (has('exterior') || has('roof')) list.push(whole());
    } else if (kind === 'roof' && has('roof')) list.push(whole());
    else if (kind === 'found' && LR.els.some((e) => e.kind === 'exterior' || e.kind === 'settings')) list.push(whole());
    else if (kind === 'sect' && (has('roof') || has('levels') || has('exterior'))) list.push(whole());
    merge(list).forEach((b) => drawCloud(out, b, LR.rev, boxes));
    if (r.info) r.info.clouds = boxes.length;
    else r.info = { clouds: boxes.length };
  };

  /* ---------- „Prieš / po“ ---------- */
  function planPair(c, li, wpx) {
    const { before, after } = CH.beforeAfter(c);
    const B = after || (N.App && N.App.p);
    const pts = [before, B].flatMap((q) => (q ? q.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3).flatMap((r) => r.pts) : []));
    if (!pts.length) return null;
    const bb = G.bbox(pts), pad = Math.max(bb.w, bb.h) * 0.06, vb = [bb.x0 - pad, bb.y0 - pad, bb.w + pad * 2, bb.h + pad * 2];
    const hl = (q, op) => {
      const els = (c.ids && c.ids.length ? c.ids : CH.elementDiff(before, B)).filter((e) => e.kind in KIND_NAME && (op === 'b' ? e.op !== 'add' : e.op !== 'del'));
      return els.map((e) => { const b = planBox(q, e, li); return b ? `<rect x="${b[0] - 10}" y="${-b[3] - 10}" width="${b[2] - b[0] + 20}" height="${b[3] - b[1] + 20}" fill="rgba(212,53,28,.12)" stroke="#d4351c" stroke-width="${vb[2] / 300}" stroke-dasharray="${vb[2] / 120} ${vb[2] / 200}"/>` : ''; }).join('');
    };
    // atskiras SVG dokumentas su brėžinių plano stiliumi (PLAN_CSS) – rodomas per <img>, kad stilius nepaveiktų pagrindinio plano
    const css = N.Drawings && N.Drawings.lib && N.Drawings.lib.PLAN_CSS ? `<style>${N.Drawings.lib.PLAN_CSS(Math.max(50, (vb[2] * 10) / 120)).replace('.wl,.op,.lt{display:none}', '.lt{display:none}')}</style>` : ''; // sienos ir angos – iš drawLevel (lapuose jas piešia primityvai)
    const one = (q, op) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((v) => Math.round(v)).join(' ')}" width="${wpx}" height="${Math.round((wpx * vb[3]) / vb[2])}"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#fff"/>${q ? `<g class="plan">${css}${N.drawLevel(q, li, { scale: 1, labels: false, mono: true })}</g>` : ''}${q ? hl(q, op) : ''}</svg>`;
    const nHl = (q, op) => (q ? (hl(q, op).match(/<rect/g) || []).length : 0);
    return { before: one(before, 'b'), after: one(B, 'a'), w: wpx, h: Math.round((wpx * vb[3]) / vb[2]), hl: nHl(before, 'b') + nHl(B, 'a') };
  }
  CH.planPair = planPair;
  const levelsOf = (c) => {
    const { before, after } = CH.beforeAfter(c);
    const ls = new Set((c.ids || []).map((e) => e.level).filter((l) => l != null));
    if (!ls.size) (after || before).rooms.forEach((r) => { if (r.level >= 0) ls.add(r.level); });
    return [...ls].sort((a, b) => a - b).slice(0, 3);
  };

  /* ---------- Dialogas ---------- */
  const fmtE = (v) => (v >= 0 ? '+' : '−') + Math.round(Math.abs(v)).toLocaleString('lt-LT').replace(/ /g, ' ') + ' €';
  const fq = (v) => (v >= 0 ? '+' : '−') + (Math.round(Math.abs(v) * 100) / 100).toLocaleString('lt-LT').replace(/ /g, ' ');
  const uri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const STATE_COL = { 'pasiūlyta': '#b26a00', 'patvirtinta': '#2340ff', 'įtraukta': '#1b8a3a' };
  CH.ui = (app) => {
    const p = app.p, L = CH.list(p), R = CH.revisions(p);
    const row = (c) => `<div class="vr"><div><b>${esc(t('Pakeitimas Nr.'))} ${c.n}: ${esc(c.title)}</b><span class="mu"> · <span style="color:${STATE_COL[c.state]};font-weight:600">${esc(t(c.state))}</span> · ${esc(c.at)}${c.rev ? ' · Rev ' + esc(c.rev) : ''}${c.delta ? ' · Δ ' + esc(fmtE(c.delta.t)) : ''}${c.ids && c.ids.length ? ' · ' + c.ids.length + ' ' + esc(t('el.')) : ''}</span>${c.note ? `<div class="mu" style="font-size:12px">${esc(c.note)}</div>` : ''}</div>
      <span class="row" style="margin:0;gap:6px"><button class="btn sm" value="v:${c.n}">${esc(t('Prieš / po'))}</button>${c.state === STATES[0] ? `<button class="btn sm pri" value="a:${c.n}" title="${esc(t('Įrašyti dabartinę būseną kaip „po“ ir patvirtinti'))}">${esc(t('Patvirtinti'))}</button><button class="btn sm" value="x:${c.n}">${esc(t('Šalinti'))}</button>` : ''}<button class="btn sm" value="pdf:${c.n}">PDF</button></span></div>`;
    const appr = L.filter((c) => c.state === STATES[1]).length;
    app.dialog(`<h2>${esc(t('Pakeitimų žurnalas'))}</h2>
      <p class="mu">${esc(t('Pakeitimas: pasiūlyta (įrašoma būsena „prieš“) → pakeiskite modelį → patvirtinta (įrašoma „po“, pakeisti elementai ir Δ sąmata nustatomi automatiškai) → įtraukta į brėžinius (nauja revizija su debesėliais lapuose).'))}</p>
      <div class="row"><input id="ch-title" type="text" placeholder="${esc(t('Pakeitimo pavadinimas, pvz., „Svetainės langas platesnis“'))}" style="flex:1"><button class="btn pri" value="new">${esc(t('Naujas pakeitimas'))}</button></div>
      <div class="row"><input id="ch-note" type="text" placeholder="${esc(t('Pastaba (neprivaloma)'))}" style="flex:1"></div>
      <div class="vl" id="ch-list">${L.length ? L.slice().reverse().map(row).join('') : `<p class="mu">${esc(t('Pakeitimų dar nėra.'))}</p>`}</div>
      ${R.length ? `<p class="mu" style="font-size:12px">${esc(t('Revizijos'))}: ${R.map((r) => `Rev ${esc(r.rev)} (${esc(r.date)}: Nr. ${r.changes.join(', ')})`).join(' · ')}</p>` : ''}
      <div class="row"><button class="btn${appr ? ' pri' : ''}" value="inc" ${appr ? '' : 'disabled'}>${esc(t('Įtraukti patvirtintus į brėžinius'))}${appr ? ' (' + appr + ')' : ''}</button>${R.length ? `<button class="btn" value="pdfrev">${esc(t('Pakeitimų nurodymas (PDF)'))} – Rev ${esc(R[R.length - 1].rev)}</button>` : ''}<button class="btn" value="no">${esc(t('Uždaryti'))}</button></div>`, async (v, f) => {
      if (!v || v === 'no') return;
      const again = () => setTimeout(() => CH.ui(app), 0);
      if (v === 'new') {
        const title = (f.querySelector('#ch-title').value || '').trim(), note = (f.querySelector('#ch-note').value || '').trim();
        const sel = app.sel && app.sel.id ? [app.sel.id] : [];
        const c = CH.propose(app.p, { title, note, ids: sel });
        app.commit(); app.toast(t('Pakeitimas Nr. {n} pasiūlytas. Pakeiskite modelį ir patvirtinkite.', { n: c.n }));
        return again();
      }
      if (v.startsWith('a:')) { const c = CH.approve(app.p, +v.slice(2)); app.commit(); if (c) app.toast(t('Pakeitimas Nr. {n} patvirtintas: {k} el., Δ {d}.', { n: c.n, k: c.ids.length, d: fmtE(c.delta.t) })); return again(); }
      if (v.startsWith('x:')) { CH.remove(app.p, +v.slice(2)); app.commit(); return again(); }
      if (v === 'inc') { const r = CH.include(app.p); app.commit(); if (r) app.toast(t('Revizija {r}: pakeitimai Nr. {n} įtraukti į brėžinius.', { r: r.rev, n: r.changes.join(', ') })); return again(); }
      if (v.startsWith('v:')) return setTimeout(() => CH.viewDialog(app, +v.slice(2)), 0);
      if (v.startsWith('pdf:') || v === 'pdfrev') {
        const ns = v === 'pdfrev' ? R[R.length - 1].changes : [+v.slice(4)];
        app.toast(t('Ruošiamas pakeitimų nurodymas (PDF)…'));
        try {
          const blob = await CH.pdf(app.p, ns);
          const nm = (app.fileBase ? app.fileBase() : p.name || 'namas') + ' – ' + t('pakeitimų nurodymas') + ' ' + (v === 'pdfrev' ? 'Rev ' + R[R.length - 1].rev : 'Nr. ' + ns[0]) + '.pdf';
          await app.saveBlob(blob, nm);
        } catch (e) { console.error(e); app.toast(t('PDF sukurti nepavyko.')); }
      }
    });
  };
  /** „Prieš“ ir „po“ planai šalia (pakeisti elementai pažymėti), elementų sąrašas ir Δ sąmata. */
  CH.viewDialog = (app, n) => {
    const c = find(app.p, n);
    if (!c) return;
    const { before, after } = CH.beforeAfter(c);
    const B = after || app.p;
    const D = CH.estDiff(before, B);
    const els = c.ids && c.ids.length ? c.ids : CH.elementDiff(before, B);
    const pairs = levelsOf(c).map((li) => { const pp = planPair(c, li, 330); return pp ? `<div class="mu" style="margin:6px 0 2px">${esc(N.levelName(li))}</div><div class="row" style="gap:10px;align-items:flex-start"><figure style="margin:0"><figcaption class="mu">${esc(t('Prieš'))}</figcaption><img alt="" data-hl="${pp.hl}" style="border:1px solid #dde1e6;max-width:330px" src="${uri(pp.before)}"></figure><figure style="margin:0"><figcaption class="mu">${esc(t('Po'))}${after ? '' : ' (' + esc(t('dabartinė būsena')) + ')'}</figcaption><img alt="" style="border:1px solid #dde1e6;max-width:330px" src="${uri(pp.after)}"></figure></div>` : ''; }).join('');
    const dr = D.rows.slice(0, 14).map((r) => `<tr><td>${esc(r.name)}</td><td style="text-align:right">${esc(fq(r.dq))} ${esc(r.unit || '')}</td><td style="text-align:right">${esc(fmtE(r.dt))}</td></tr>`).join('');
    app.dialog(`<h2>${esc(t('Pakeitimas Nr.'))} ${c.n}: ${esc(c.title)}</h2>
      <p class="mu">${esc(t(c.state))} · ${esc(t('versija'))} ${esc(c.ver.base)} · ${esc(c.at)}${c.rev ? ' · Rev ' + esc(c.rev) : ''}</p>
      <div class="ch-pair">${pairs || ''}</div>
      <p><b>${esc(t('Pakeisti elementai'))}:</b> ${els.length ? els.slice(0, 20).map((e) => esc(elName(before, B, e)) + ` <span class="mu" style="font-size:11px">${esc(e.id)}</span>`).join(', ') : esc(t('nėra'))}</p>
      <table class="cmp"><thead><tr><th>${esc(t('Sąmatos eilutė'))}</th><th>Δ ${esc(t('kiekis'))}</th><th>Δ €</th></tr></thead><tbody>${dr || `<tr><td colspan="3" class="mu">${esc(t('Sąmata nepasikeitė.'))}</td></tr>`}</tbody>
      <tfoot><tr><th>${esc(t('Iš viso'))}</th><th>${esc(fq(D.dh))} ${esc(t('darbo val.'))}</th><th>${esc(fmtE(D.dt))}</th></tr></tfoot></table>
      ${D.energy ? `<p class="mu">${esc(t('Šilumos nuostoliai'))}: H ${D.energy.Ha.toFixed(1)} → ${D.energy.Hb.toFixed(1)} W/K (${esc(fq(D.energy.dH))}), ${esc(t('šildymo poreikis'))} ${esc(fq(D.energy.dQ))} kWh/${esc(t('m.'))}</p>` : ''}
      <div class="row"><button class="btn" value="back">${esc(t('Atgal'))}</button></div>`, (v) => { if (v === 'back') setTimeout(() => CH.ui(app), 0); });
  };

  /* ---------- PDF „Pakeitimų nurodymas“ ---------- */
  CH.pdf = async (p, ns) => {
    const L0 = N._pdfLib;
    await L0.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    let FN = 'helvetica', lt = L0.ascii;
    try { const f = await L0.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L0.uni; } catch (e) { console.warn('PDF šriftas', e); }
    const clean = (s) => lt(String(s).replace(/−/g, '-').replace(/–/g, '-').replace(/„|“/g, '"').replace(/Δ\s?/g, '±'));
    const INK = [17, 19, 23], MUT = [93, 101, 115], RED = [212, 53, 28], LINE = [205, 209, 216];
    const setF = (pt, b, col) => { doc.setFont(FN, b ? 'bold' : 'normal'); doc.setFontSize(pt); doc.setTextColor(...(col || INK)); };
    const T = (s, x, y, o) => doc.text(clean(s), x, y, o);
    const CL = CH.list(p).filter((c) => ns.includes(c.n)).sort((a, b) => a.n - b.n);
    if (!CL.length) throw new Error('nėra pakeitimų');
    const first = CL[0], last = CL[CL.length - 1];
    const A = loadC(first.before), B = last.after ? loadC(last.after) : p;
    const D = CH.estDiff(A, B);
    const rev = CL.every((c) => c.rev && c.rev === CL[0].rev) ? CL[0].rev : null;
    const date = new Date().toLocaleDateString(N.LOCALE || 'lt-LT');
    let y = 18;
    const need = (h) => { if (y + h > 280) { doc.addPage('a4', 'portrait'); y = 18; } };
    setF(8, true, RED); T(t('PAKEITIMŲ NURODYMAS'), 15, y); setF(8, false, MUT); T(date, 195, y, { align: 'right' });
    y += 8; setF(15, true); T((p.name || t('Mano namas')) + ' – ' + (rev ? 'Rev ' + rev : t('Pakeitimas Nr.') + ' ' + CL.map((c) => c.n).join(', ')), 15, y);
    y += 6; setF(9, false, MUT); T(t('Pakeitimai Nr.') + ' ' + CL.map((c) => c.n).join(', ') + ' · ' + t('versija') + ' ' + first.ver.base + ' → ' + (rev || t('dabartinė')) + ' · ' + t('būsena') + ': ' + [...new Set(CL.map((c) => t(c.state)))].join(', '), 15, y);
    y += 8;
    // pakeitimų sąrašas
    CL.forEach((c) => {
      const els = c.ids && c.ids.length ? c.ids : CH.elementDiff(loadC(c.before), c.after ? loadC(c.after) : p);
      const pa = loadC(c.before), pb = c.after ? loadC(c.after) : p;
      const elTxt = els.slice(0, 16).map((e) => elName(pa, pb, e) + ' [' + e.id + ']').join(', ') + (els.length > 16 ? ' …' : '');
      const lines = doc.splitTextToSize(clean(elTxt || t('nėra')), 176), nl = c.note ? doc.splitTextToSize(clean(c.note), 176) : [];
      need(12 + (lines.length + nl.length) * 4);
      setF(10.5, true); T(t('Pakeitimas Nr.') + ' ' + c.n + ': ' + c.title, 15, y); setF(8.5, false, MUT); T(t(c.state) + ' · ' + c.at + (c.rev ? ' · Rev ' + c.rev : ''), 195, y, { align: 'right' });
      y += 4.6;
      if (nl.length) { setF(9, false); doc.text(nl, 15, y); y += nl.length * 4; }
      setF(8.5, false, MUT); doc.text(lines, 15, y); y += lines.length * 3.8 + 3;
    });
    // prieš / po
    const li = levelsOf(first)[0];
    if (li != null) {
      const pp = planPair(Object.assign({}, first, { after: last.after, ids: CL.flatMap((c) => c.ids || []) }), li, 700);
      if (pp) {
        const wmm = 86, hmm = Math.min(70, (wmm * pp.h) / pp.w);
        need(hmm + 10);
        setF(9, true); T(t('Prieš') + ' – ' + N.levelName(li), 15, y); T(t('Po'), 108, y); y += 2;
        const [ia, ib] = await Promise.all([L0.svgToPng(pp.before, pp.w, pp.h, 0.85), L0.svgToPng(pp.after, pp.w, pp.h, 0.85)]);
        if (ia) doc.addImage(ia, 'JPEG', 15, y, wmm, hmm, undefined, 'FAST');
        if (ib) doc.addImage(ib, 'JPEG', 108, y, wmm, hmm, undefined, 'FAST');
        doc.setDrawColor(...LINE); doc.rect(15, y, wmm, hmm); doc.rect(108, y, wmm, hmm);
        y += hmm + 7;
      }
    }
    // Δ sąmata
    need(20);
    setF(11, true); T(t('Pakeitimo įtaka sąmatai: kiekių ir kainos pokytis'), 15, y); y += 5;
    const cols = [15, 112, 140, 165, 195];
    const hdr = () => { setF(8, true, MUT); T(t('Sąmatos eilutė'), cols[0], y); T(t('Kiekio pokytis'), cols[2], y, { align: 'right' }); T(t('Val. pokytis'), cols[3], y, { align: 'right' }); T(t('Kainos pokytis'), cols[4], y, { align: 'right' }); y += 1.5; doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(15, y, 195, y); y += 3.6; };
    hdr();
    const rows = D.rows.slice(0, 60);
    rows.forEach((r) => {
      if (y > 272) { doc.addPage('a4', 'portrait'); y = 18; hdr(); }
      setF(8, false); const nm = r.name.length > 70 ? r.name.slice(0, 69) + '…' : r.name;
      T(nm, cols[0], y); T(fq(r.dq) + ' ' + (r.unit || ''), cols[2], y, { align: 'right' }); T(fq(r.dh), cols[3], y, { align: 'right' }); setF(8, true, r.dt > 0 ? RED : [27, 138, 58]); T(fmtE(r.dt), cols[4], y, { align: 'right' });
      y += 4;
    });
    if (D.rows.length > rows.length) { setF(8, false, MUT); T(t('… dar {n} eilučių', { n: D.rows.length - rows.length }), 15, y); y += 4; }
    if (!D.rows.length) { setF(8.5, false, MUT); T(t('Sąmata nepasikeitė (pokytis 0 €).'), 15, y); y += 4; }
    need(18);
    doc.setDrawColor(...INK); doc.setLineWidth(0.4); doc.line(15, y, 195, y); y += 5;
    setF(10, true); T(t('Iš viso pokytis'), 15, y); T(fq(D.dh) + ' ' + t('darbo val.'), cols[3], y, { align: 'right' }); setF(11, true, D.dt > 0 ? RED : [27, 138, 58]); T(fmtE(D.dt), cols[4], y, { align: 'right' });
    y += 5; setF(8.5, false, MUT); T(t('Sąmata prieš') + ': ' + Math.round(D.ta).toLocaleString('lt-LT').replace(/ /g, ' ') + ' € → ' + t('po') + ': ' + Math.round(D.tb).toLocaleString('lt-LT').replace(/ /g, ' ') + ' € (' + t('su PVM, dabartiniai įkainiai') + ')', 15, y);
    if (D.energy) { y += 4.5; T(t('Šilumos nuostoliai') + ': H ' + D.energy.Ha.toFixed(1) + ' → ' + D.energy.Hb.toFixed(1) + ' W/K; ' + t('šildymo poreikis') + ' ' + fq(D.energy.dQ) + ' kWh/' + t('m.') + '; ' + t('klasė') + ' ' + D.energy.clsA + ' → ' + D.energy.clsB, 15, y); }
    // parašai
    need(38); y += 12;
    setF(9, true); T(t('Suderinta'), 15, y); y += 8;
    [t('Užsakovas'), t('Rangovas'), t('Projektuotojas')].forEach((who, i) => {
      const x = 15 + i * 62;
      doc.setDrawColor(...MUT); doc.setLineWidth(0.2); doc.line(x, y + 8, x + 55, y + 8);
      setF(8, false, MUT); T(who + ' (' + t('vardas, pavardė, parašas') + ')', x, y + 12); doc.line(x, y + 20, x + 30, y + 20); T(t('Data'), x, y + 24);
    });
    setF(7, false, MUT); doc.text(doc.splitTextToSize(clean(t('Sugeneruota programa „Namo konfigūratorius“. Kainos pokytis – sąmatos skirtumas tarp versijų; galutinę kainą patvirtina rangovas. Dokumentas nesiunčiamas – pasirašomas atspausdintas.')), 180), 15, 287);
    CH.lastPdf = { pages: doc.internal.getNumberOfPages(), rows: D.rows.length, dt: D.dt, changes: CL.map((c) => c.n), rev };
    return doc.output('blob');
  };
})();
