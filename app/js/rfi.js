/* Namo konfigūratorius — GRK-16 pastabos ir klausimai (RFI) ant plano elementų (agentas E2).
   – Pastaba pritvirtinama prie elemento ID: siena (patalpos kraštinė arba laisva siena), anga, inžinerijos taškas, vamzdis / ortakis,
     baldas, patalpa arba laisvas taškas. Padėtis plane kaskart skaičiuojama iš elemento, todėl elementą perkėlus pastaba juda kartu.
   – Būsenos: atvira → atsakyta → uždaryta (ir „atverti iš naujo“); kiekvienas žingsnis žurnale su vardu ir laiku.
   – Peržiūros nuoroda be paskyros (#perziura=…): projektas suspaustas nuorodoje, modelio keisti negalima (N.App.viewOnly),
     pastabas rašyti galima. Serverio nėra, todėl svečio pastabos saugomos jo naršyklėje ir grąžinamos autoriui failu
     (JSON) – autorius jį įkelia, pastabos sujungiamos be dublikatų.
   – RFI sąrašas eksportuojamas CSV ir PDF su nuorodomis į brėžinių lapus (B-1x planai, B-2x fasadai, PP-A-xx, inžinerijos lapai).
   Duomenys: p.rfi = [{ id, nr, ref, at, text, author, created, state, log: [{ id, state, who, at, text }] }].
   p.rfi neįeina į atšaukimo istoriją (model.js strip), todėl Ctrl+Z pastabų nepanaikina. */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const G = () => N.G;
  const f1 = (v, d = 1) => (N.fmtN ? N.fmtN(v, d) : String(Math.round(v * 10) / 10).replace('.', ','));
  const STATES = ['atvira', 'atsakyta', 'uždaryta'];
  const STATE_NAME = { atvira: 'Atvira', atsakyta: 'Atsakyta', 'uždaryta': 'Uždaryta' };
  const STATE_COL = { atvira: '#e8590c', atsakyta: '#2340ff', 'uždaryta': '#8a8f98' };
  const LINE_NAME = { cold: 'Šalto vandens vamzdis', hot: 'Karšto vandens vamzdis', sewer: 'Nuotekų vamzdis', sup: 'Tiekiamo oro ortakis', ext: 'Šalinamo oro ortakis', fresh: 'Lauko oro ortakis', exh: 'Išmetamo oro ortakis', heat: 'Šildymo vamzdis' };
  const ENG_SHEET = { elec: 'Elektros planas', plumb: 'Vandentiekis ir kanalizacija', vent: 'Vėdinimas ir šildymas', heat: 'Vėdinimas ir šildymas' };
  const WHO_KEY = 'nk-rfi-who';
  const VIEW_KEY = (id) => 'nk-rfi-view-' + id;
  const pad2 = (n) => String(n).padStart(2, '0');
  const fmtTime = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
  const uid = () => 'rfi' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const R = (N.RFI = { STATES, STATE_NAME, placing: false, hide: false });

  /* ================= Elementai: paieška, padėtis, aprašas ================= */
  const engData = (p) => (N.Eng ? (p.eng && p.eng.v ? p.eng : N.Eng.view(p)) : null);
  const engAll = (d) => (d ? ['elec', 'plumb', 'vent', 'heat'].flatMap((k) => (d[k] || []).map((q) => [k, q])) : []);
  const roomName = (r) => (r ? r.name || (N.ROOM_TYPES[r.type] || {}).name || t('Patalpa') : '');
  const segDist = (pt, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L2));
    return { d: Math.hypot(pt[0] - a[0] - u * dx, pt[1] - a[1] - u * dy), u };
  };
  const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  /** Taškas polilinijoje pagal ilgio dalį u (0..1). */
  function along(pts, u) {
    const L = [];
    let s = 0;
    for (let i = 1; i < pts.length; i++) { const l = G().dist(pts[i - 1], pts[i]); L.push(l); s += l; }
    let k = u * s;
    for (let i = 1; i < pts.length; i++) { if (k <= L[i - 1] || i === pts.length - 1) return lerp(pts[i - 1], pts[i], L[i - 1] ? Math.min(1, k / L[i - 1]) : 0); k -= L[i - 1]; }
    return pts[0].slice();
  }
  function polyU(pts, pt) {
    let best = null, s = 0, tot = 0;
    for (let i = 1; i < pts.length; i++) tot += G().dist(pts[i - 1], pts[i]);
    for (let i = 1; i < pts.length; i++) {
      const l = G().dist(pts[i - 1], pts[i]), q = segDist(pt, pts[i - 1], pts[i]);
      if (!best || q.d < best.d) best = { d: q.d, u: tot ? (s + q.u * l) / tot : 0 };
      s += l;
    }
    return best || { d: Infinity, u: 0 };
  }
  /** Ar patalpos kraštinė išorinė (už jos – ne vidaus patalpa) ir į kurią pusę ji žiūri (N/E/S/W). */
  function edgeSide(p, r, e) {
    const a = r.pts[e], b = r.pts[(e + 1) % r.pts.length], L = G().dist(a, b) || 1;
    const m = lerp(a, b, 0.5), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
    const q1 = [m[0] + n[0] * 30, m[1] + n[1] * 30], q2 = [m[0] - n[0] * 30, m[1] - n[1] * 30];
    const out = G().inPoly(q1, r.pts) ? [-n[0], -n[1]] : n;
    const q = G().inPoly(q1, r.pts) ? q2 : q1;
    const ext = !p.rooms.some((o) => o !== r && o.level === r.level && !N.isOutdoor(o) && G().inPoly(q, o.pts));
    const side = Math.abs(out[1]) >= Math.abs(out[0]) ? (out[1] < 0 ? 'N' : 'S') : out[0] < 0 ? 'W' : 'E';
    return { ext, side, len: L };
  }

  /** Elementas po tašku w (cm) aukšte li → ref. o.eng – ar įtraukti inžinerijos sluoksnį (kai jis matomas). */
  R.pick = (p, li, w, o = {}) => {
    const tol = o.tol || 15;
    let best = null;
    const take = (d, ref) => { if (d <= tol && (!best || d < best.d)) best = { d, ref }; };
    if (o.eng !== false) {
      engAll(engData(p)).filter(([, q]) => q.level === li).forEach(([lay, q]) => {
        if (q.k === 'ln' && q.pts && q.pts.length > 1) { const b = polyU(q.pts, w); take(b.d + 4, { kind: 'pipe', id: q.id, level: li, lay, lt: q.t, u: +b.u.toFixed(4) }); }
        else if (q.x != null) take(G().dist([q.x, q.y], w) - 6, { kind: 'eng', id: q.id, key0: q.key0 || null, level: li, lay });
      });
      if (best) return Object.assign(best.ref, { at: R.refPos(p, best.ref) });
    }
    p.openings.filter((x) => x.level === li).forEach((x) => take(Math.max(0, G().dist([x.x, x.y], w) - (x.w || 80) / 2), { kind: 'opening', id: x.id, level: li }));
    if (best) return Object.assign(best.ref, { at: R.refPos(p, best.ref) });
    const wallT = Math.max(20, ((p.settings || {}).extWall || 40) / 2);
    (p.walls || []).filter((x) => x.level === li && x.a && x.b).forEach((x) => { const q = segDist(w, x.a, x.b); take(Math.max(0, q.d - (x.t || 12) / 2), { kind: 'fwall', id: x.id, level: li, u: +q.u.toFixed(4) }); });
    p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3).forEach((r) => r.pts.forEach((a, e) => {
      const q = segDist(w, a, r.pts[(e + 1) % r.pts.length]);
      take(Math.max(0, q.d - wallT * 0.6), { kind: 'wall', id: r.id, edge: e, level: li, u: +q.u.toFixed(4) });
    }));
    if (best) return Object.assign(best.ref, { at: R.refPos(p, best.ref) });
    p.items.filter((it) => it.level === li && N.ITEMS[it.cat]).forEach((it) => {
      const dm = N.itemDims(it), rr = Math.max(dm.w, dm.d) / 2;
      const d = G().dist([it.x, it.y], w);
      if (d <= rr) take(d * (tol / Math.max(rr, 1)), { kind: 'item', id: it.id, level: li });
    });
    if (best) return Object.assign(best.ref, { at: R.refPos(p, best.ref) });
    const room = p.rooms.find((r) => r.level === li && r.pts.length >= 3 && G().inPoly(w, r.pts));
    if (room) return { kind: 'room', id: room.id, level: li, off: [Math.round(w[0] - G().centroid(room.pts)[0]), Math.round(w[1] - G().centroid(room.pts)[1])], at: [Math.round(w[0]), Math.round(w[1])] };
    return { kind: 'point', id: null, level: li, at: [Math.round(w[0]), Math.round(w[1])] };
  };

  /** Dabartinė elemento padėtis pagal ref (null – elemento nebėra). */
  R.refPos = (p, ref) => {
    if (!ref) return null;
    if (ref.kind === 'point') return ref.at ? ref.at.slice() : null;
    if (ref.kind === 'opening') { const x = p.openings.find((q) => q.id === ref.id); return x ? [x.x, x.y] : null; }
    if (ref.kind === 'item') { const x = p.items.find((q) => q.id === ref.id); return x ? [x.x, x.y] : null; }
    if (ref.kind === 'room') { const r = p.rooms.find((q) => q.id === ref.id); if (!r || r.pts.length < 3) return null; const c = G().centroid(r.pts), o = ref.off || [0, 0], q = [c[0] + o[0], c[1] + o[1]]; return G().inPoly(q, r.pts) ? q : c; }
    if (ref.kind === 'wall') { const r = p.rooms.find((q) => q.id === ref.id); if (!r || r.pts.length < 3) return null; const e = Math.min(ref.edge || 0, r.pts.length - 1); return lerp(r.pts[e], r.pts[(e + 1) % r.pts.length], ref.u == null ? 0.5 : ref.u); }
    if (ref.kind === 'fwall') { const x = (p.walls || []).find((q) => q.id === ref.id); return x ? lerp(x.a, x.b, ref.u == null ? 0.5 : ref.u) : null; }
    if (ref.kind === 'eng' || ref.kind === 'pipe') { const q = R.engEl(p, ref); if (!q) return null; return q.k === 'ln' ? along(q.pts, ref.u || 0.5) : [q.x, q.y]; }
    return null;
  };
  /** Inžinerijos elementas pagal ID; perkūrus planą – pagal automatinio taško raktą arba artimiausią to paties tipo vamzdį. */
  R.engEl = (p, ref, at) => {
    const all = engAll(engData(p)).map((x) => x[1]);
    let q = all.find((x) => x.id === ref.id);
    if (!q && ref.key0) q = all.find((x) => x.key0 === ref.key0);
    if (!q && ref.kind === 'pipe' && (at || ref.at)) {
      const c = at || ref.at;
      let bd = 150;
      all.filter((x) => x.k === 'ln' && x.t === ref.lt && x.level === ref.level && x.pts).forEach((x) => { const d = polyU(x.pts, c).d; if (d < bd) { bd = d; q = x; } });
    }
    return q || null;
  };
  /** Elemento aprašas žmogui. */
  R.describe = (p, ref) => {
    if (!ref) return '';
    if (ref.kind === 'point') return t('Taškas plane');
    if (ref.kind === 'opening') {
      const x = p.openings.find((q) => q.id === ref.id);
      if (!x) return t('Anga (pašalinta)');
      const nm = x.kind === 'window' ? t('Langas') : t('Durys');
      return `${nm} ${Math.round(x.w)}×${Math.round(x.h)}`;
    }
    if (ref.kind === 'item') { const x = p.items.find((q) => q.id === ref.id); return x ? (N.itemName ? N.itemName(x) : (N.ITEMS[x.cat] || {}).name || x.cat) : t('Baldas (pašalintas)'); }
    if (ref.kind === 'room') { const r = p.rooms.find((q) => q.id === ref.id); return r ? t('Patalpa') + ' „' + roomName(r) + '“' : t('Patalpa (pašalinta)'); }
    if (ref.kind === 'wall') {
      const r = p.rooms.find((q) => q.id === ref.id);
      if (!r || r.pts.length < 3) return t('Siena (pašalinta)');
      const e = Math.min(ref.edge || 0, r.pts.length - 1), S = edgeSide(p, r, e);
      return `${S.ext ? t('Išorinė siena') : t('Vidinė siena')} – ${roomName(r)}, ${f1(S.len / 100, 2)} m`;
    }
    if (ref.kind === 'fwall') { const x = (p.walls || []).find((q) => q.id === ref.id); return x ? `${t('Siena')} ${f1(G().dist(x.a, x.b) / 100, 2)} m` : t('Siena (pašalinta)'); }
    if (ref.kind === 'eng' || ref.kind === 'pipe') {
      const q = R.engEl(p, ref);
      if (!q) return ref.kind === 'pipe' ? t('Vamzdis (pašalintas)') : t('Inžinerijos taškas (pašalintas)');
      if (q.k === 'ln') return t(LINE_NAME[q.t] || 'Vamzdis') + (q.d ? ' Ø' + q.d : '');
      return t((N.Eng.TNAME || {})[q.t] || q.t);
    }
    return '';
  };
  const KIND_NAME = { wall: 'siena', fwall: 'siena', opening: 'anga', eng: 'inžinerijos taškas', pipe: 'vamzdis', item: 'baldas', room: 'patalpa', point: 'taškas' };
  R.refId = (ref) => (ref ? (ref.kind === 'wall' ? `${ref.id}#${ref.edge}` : ref.id || '—') : '—');

  /** Brėžinių lapai, kuriuose matomas elementas: [{ code, title, doc }]. */
  R.sheets = (p, note) => {
    const ref = note.ref || {}, li = ref.level || 0, D = N.Drawings, out = [];
    const lvls = [...new Set(p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3).map((r) => r.level))].sort((a, b) => a - b);
    const lvName = N.levelName(li);
    if (ref.kind === 'eng' || ref.kind === 'pipe') {
      const lay = ref.lay || (N.Eng && N.Eng.layerOf(p, ref.id)) || 'elec';
      out.push({ code: '', title: t(ENG_SHEET[lay]) + ' – ' + lvName, doc: t('Inžinerinių sistemų PDF') });
    }
    out.push({ code: 'B-1' + (li + 1), title: D && D.titleOf ? D.titleOf('plan', p, li) : lvName + ' – ' + t('planas'), doc: t('Darbo brėžiniai') });
    const k = lvls.indexOf(li);
    if (k >= 0) out.push({ code: 'PP-A-' + pad2(k + 1), title: lvName + ' – ' + t('planas'), doc: t('Projektiniai pasiūlymai (PP)') });
    // išorinė siena ar anga joje – ir fasado lapas
    let side = null;
    if (ref.kind === 'wall') { const r = p.rooms.find((q) => q.id === ref.id); if (r && r.pts.length >= 3) { const S = edgeSide(p, r, Math.min(ref.edge || 0, r.pts.length - 1)); if (S.ext) side = S.side; } }
    if (ref.kind === 'opening') {
      const x = p.openings.find((q) => q.id === ref.id);
      if (x) {
        let bd = 40, hit = null;
        p.rooms.filter((r) => r.level === x.level && !N.isOutdoor(r) && r.pts.length >= 3).forEach((r) => r.pts.forEach((a, e) => { const d = segDist([x.x, x.y], a, r.pts[(e + 1) % r.pts.length]).d; if (d < bd) { bd = d; hit = [r, e]; } }));
        if (hit) { const S = edgeSide(p, hit[0], hit[1]); if (S.ext) side = S.side; }
      }
    }
    if (side && D && D.SIDES) out.push({ code: 'B-2' + (D.SIDES.indexOf(side) + 1), title: D.sideName ? D.sideName(side) : side, doc: t('Darbo brėžiniai') });
    return out;
  };
  const sheetTxt = (p, n) => R.sheets(p, n).map((s) => (s.code ? s.code + ' ' : '') + s.title).join('; ');

  /* ================= Pastabų sąrašas ir būsenos ================= */
  R.list = (p) => (Array.isArray(p.rfi) ? p.rfi : []);
  R.who = () => { try { return localStorage.getItem(WHO_KEY) || ''; } catch (e) { return ''; } };
  R.setWho = (s) => { try { localStorage.setItem(WHO_KEY, s); } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ } };
  const defWho = () => R.who() || (N.App && N.App.viewOnly ? t('Svečias') : (N.Pro && N.Pro.s && N.Pro.s.company) || t('Projekto autorius'));
  const last = (n, st) => [...(n.log || [])].reverse().find((l) => l.state === st);

  R.add = (p, ref, text, who) => {
    text = String(text || '').trim();
    if (!ref || !text) return null;
    if (!Array.isArray(p.rfi)) p.rfi = [];
    const now = Date.now(), w = who || defWho();
    const at = ref.at || R.refPos(p, ref);
    const r2 = Object.assign({}, ref); delete r2.at;
    const n = { id: uid(), nr: p.rfi.reduce((m, q) => Math.max(m, q.nr || 0), 0) + 1, ref: r2, at: at ? [Math.round(at[0]), Math.round(at[1])] : null, text, author: w, created: now, state: 'atvira', log: [{ id: uid(), state: 'atvira', who: w, at: now, text }] };
    p.rfi.push(n);
    return n;
  };
  const NEXT = { atvira: ['atsakyta'], atsakyta: ['uždaryta', 'atvira'], 'uždaryta': ['atvira'] };
  /** Būsenos keitimas: atvira → atsakyta (reikia atsakymo teksto) → uždaryta; atsakyta / uždaryta → atvira (atverti iš naujo). */
  R.setState = (p, id, state, text, who) => {
    const n = R.list(p).find((q) => q.id === id);
    if (!n || !NEXT[n.state] || !NEXT[n.state].includes(state)) return null;
    text = String(text || '').trim();
    if (state === 'atsakyta' && !text) return null;
    const e = { id: uid(), state, who: who || defWho(), at: Date.now(), text };
    n.log.push(e);
    n.state = state;
    return n;
  };
  R.answer = (p, id, text, who) => R.setState(p, id, 'atsakyta', text, who);
  R.close = (p, id, who, text) => R.setState(p, id, 'uždaryta', text, who);
  R.reopen = (p, id, who, text) => R.setState(p, id, 'atvira', text, who);
  R.remove = (p, id) => { const L = R.list(p), i = L.findIndex((q) => q.id === id); if (i < 0) return false; L.splice(i, 1); return true; };
  /** Dabartinė padėtis (seka elementą); jei elemento nebėra – paskutinė žinoma, ok=false. */
  R.anchor = (p, n) => {
    const q = R.refPos(p, n.ref);
    if (q) { n.at = [Math.round(q[0]), Math.round(q[1])]; return { pt: q, ok: true, level: n.ref.level || 0 }; }
    return { pt: n.at, ok: false, level: (n.ref && n.ref.level) || 0 };
  };
  /** Kito asmens (svečio) pastabos sujungiamos: ta pati pastaba (id) – papildomas žurnalas be dublikatų, nauja – pridedama. */
  R.merge = (p, notes) => {
    if (!Array.isArray(p.rfi)) p.rfi = [];
    let added = 0, updated = 0;
    p.rfi.forEach((q) => { q.nr = Math.max(0, Math.floor(+q.nr)) || 0; });
    (notes || []).forEach((m) => {
      if (!m || !m.id || !m.ref || !Array.isArray(m.log)) return;
      N.safeData(m); m.nr = Math.max(0, Math.floor(+m.nr)) || p.rfi.reduce((mx, q) => Math.max(mx, q.nr || 0), 0) + 1; // svetimas failas: numeris – tik skaičius
      const n = p.rfi.find((q) => q.id === m.id);
      if (!n) { const c = JSON.parse(JSON.stringify(m)); if (p.rfi.some((q) => q.nr === c.nr)) c.nr = p.rfi.reduce((mx, q) => Math.max(mx, q.nr || 0), 0) + 1; p.rfi.push(c); added++; return; }
      const ids = new Set(n.log.map((l) => l.id));
      const extra = m.log.filter((l) => l && l.id && !ids.has(l.id));
      if (!extra.length) return;
      n.log = n.log.concat(JSON.parse(JSON.stringify(extra))).sort((a, b) => a.at - b.at);
      n.state = n.log[n.log.length - 1].state;
      updated++;
    });
    return { added, updated };
  };
  R.exportJSON = (p) => JSON.stringify({ kind: 'namo-konfiguratorius-rfi', v: 1, project: p.id, name: p.name, exported: Date.now(), notes: R.list(p) }, null, 1);
  R.importJSON = (p, txt) => {
    let o;
    try { o = JSON.parse(txt); } catch (e) { return { error: t('Failas neatpažintas') }; }
    const notes = Array.isArray(o) ? o : o && o.notes;
    if (!Array.isArray(notes)) return { error: t('Faile nėra pastabų') };
    const r = R.merge(p, notes);
    if (o.project && o.project !== p.id) r.other = true;
    return r;
  };

  /* ================= Eksportas: CSV ir PDF ================= */
  const row = (p, n) => {
    const A = last(n, 'atsakyta'), C = n.state === 'uždaryta' ? last(n, 'uždaryta') : null;
    const O = n.state === 'atvira' && A ? last(n, 'atvira') : null; // atverta iš naujo po atsakymo
    const reo = O && O.at >= A.at ? ` (${t('atverta iš naujo')}: ${O.who}, ${fmtTime(O.at)}${O.text ? ' – ' + O.text : ''})` : '';
    return {
      nr: n.nr, state: STATE_NAME[n.state] || n.state, el: R.describe(p, n.ref), id: KIND_NAME[(n.ref || {}).kind] + ' ' + R.refId(n.ref), level: N.levelName((n.ref || {}).level || 0),
      sheets: sheetTxt(p, n), text: n.text, author: n.author, created: fmtTime(n.created),
      answer: A ? A.text + reo : '', answeredBy: A ? A.who : '', answeredAt: A ? fmtTime(A.at) : '', closedBy: C ? C.who : '', closedAt: C ? fmtTime(C.at) : '',
    };
  };
  R.rows = (p) => R.list(p).slice().sort((a, b) => a.nr - b.nr).map((n) => row(p, n));
  R.csv = (p) => {
    const H = ['Nr.', 'Būsena', 'Elementas', 'Elemento ID', 'Aukštas', 'Lapai', 'Pastaba / klausimas', 'Autorius', 'Sukurta', 'Atsakymas', 'Atsakė', 'Atsakyta', 'Uždarė', 'Uždaryta'];
    const q = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(s) && !/^[+-]?[\d\s.,]+$/.test(s)) s = "'" + s; /* svetima pastaba „=…“ – Excel nevykdytų formulės */ return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const L = [H.map((h) => q(t(h))).join(';')];
    R.rows(p).forEach((r) => L.push([r.nr, r.state, r.el, r.id, r.level, r.sheets, r.text, r.author, r.created, r.answer, r.answeredBy, r.answeredAt, r.closedBy, r.closedAt].map(q).join(';')));
    return '﻿' + L.join('\r\n') + '\r\n';
  };
  R.pdf = async (p) => {
    const L = N._pdfLib;
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii;
    try {
      const f = await L.loadFont();
      doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal');
      doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold');
      FN = 'WorkSans'; lt = L.uni;
    } catch (e) { console.warn('PDF šriftas', e); }
    const setF = (sz, b, col) => { doc.setFont(FN, b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...(col || [17, 19, 23])); };
    const W = 297, M = 12, rows = R.rows(p);
    const cols = [['Nr.', 10], ['Būsena', 19], ['Elementas', 44], ['Lapai', 46], ['Pastaba / klausimas', 64], ['Atsakymas', 56], ['Kas ir kada', 34]];
    const head = (pg) => {
      setF(14, true); doc.text(lt(t('Pastabos ir klausimai (RFI)') + ' – ' + (p.name || t('Mano namas'))), M, 14);
      const cnt = STATES.map((s) => `${t(STATE_NAME[s]).toLowerCase()} ${rows.filter((r) => r.state === STATE_NAME[s]).length}`).join(', ');
      setF(8.5, false, [93, 101, 115]); doc.text(lt(`${fmtTime(Date.now())} · ${t('iš viso')} ${rows.length}: ${cnt} · ${t('lapas')} ${pg}`), M, 19.5);
      let x = M; setF(8, true, [93, 101, 115]);
      cols.forEach(([h, w]) => { doc.text(lt(t(h)), x + 1, 26); x += w; });
      doc.setDrawColor(200, 204, 210); doc.line(M, 27.5, W - M, 27.5);
      return 32;
    };
    let pg = 1, y = head(pg);
    if (!rows.length) { setF(10, false, [93, 101, 115]); doc.text(lt(t('Pastabų nėra.')), M, y + 4); }
    rows.forEach((r) => {
      const cells = [String(r.nr), r.state, r.el + '\n' + r.id, r.sheets.split('; ').join('\n'), r.text + '\n' + r.author + ', ' + r.created, r.answer || '—', [r.answeredBy && t('Atsakė') + ': ' + r.answeredBy + ', ' + r.answeredAt, r.closedBy && t('Uždarė') + ': ' + r.closedBy + ', ' + r.closedAt].filter(Boolean).join('\n') || '—'];
      setF(8, false);
      const lines = cells.map((c, i) => doc.splitTextToSize(lt(c), cols[i][1] - 2));
      const h = Math.max(...lines.map((l) => l.length)) * 3.6 + 2.5;
      if (y + h > 200) { doc.addPage(); pg++; y = head(pg); }
      let x = M;
      lines.forEach((l, i) => {
        if (i === 1) { const c = STATE_COL[STATES.find((s) => STATE_NAME[s] === r.state)] || '#333333'; setF(8, true, [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]); } else setF(8, i === 0, null);
        doc.text(l, x + 1, y);
        x += cols[i][1];
      });
      doc.setDrawColor(228, 231, 236); doc.line(M, y + h - 3.2, W - M, y + h - 3.2);
      y += h;
    });
    setF(7.5, false, [93, 101, 115]);
    doc.text(lt(t('Lapų žymenys: B-1x – aukštų planai, B-2x – fasadai (darbo brėžiniai), PP-A-xx – projektinių pasiūlymų planai; inžinerijos lapai – inžinerinių sistemų PDF.')), M, 204);
    R.lastPdf = { pages: pg, rows: rows.length };
    return doc.output('blob');
  };

  /* ================= Peržiūros nuoroda be paskyros ================= */
  const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const pipe = async (u8, stream) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer());
  R.LINK_MAX = 1.8e6; // ilgesnių nuorodų naršyklės gali neatidaryti
  /** Nuoroda: projektas (be fono nuotraukos ir simuliacijos būsenos) suspaustas į adreso dalį po #. */
  R.viewLink = async (p, base) => {
    const { bg, sim, _rev, ...rest } = p;
    const raw = new TextEncoder().encode(JSON.stringify(rest));
    const z = typeof CompressionStream !== 'undefined' ? await pipe(raw, new CompressionStream('deflate-raw')) : null;
    const url = (base || location.href.split('#')[0]) + '#perziura=' + (z ? 'z' + b64u(z) : 'j' + b64u(raw));
    return { url, bytes: url.length, ok: url.length <= R.LINK_MAX };
  };
  R.parseLink = async (hash) => {
    const m = /perziura=([zj])([\w-]+)/.exec(hash || '');
    if (!m) return null;
    const u8 = unb64u(m[2]);
    const raw = m[1] === 'z' ? await pipe(u8, new DecompressionStream('deflate-raw')) : u8;
    return N.safeData(JSON.parse(new TextDecoder().decode(raw)));
  };
  /** Peržiūros režimas: modelis neredaguojamas (įrankiai užrakinti, bet koks pakeitimas atstatomas), pastabos – svečio naršyklėje. */
  R.enterView = (app, p) => {
    let mine = [];
    try { mine = JSON.parse(localStorage.getItem(VIEW_KEY(p.id)) || '[]'); } catch (e) { /* nėra ar sugadintas vietinis įrašas – naudojama numatytoji reikšmė */ }
    app.viewOnly = true;
    app._viewId = p.id;
    app.setProject(p);
    if (mine.length) R.merge(app.p, mine);
    app.locked = true;
    app._viewSnap = snap(app.p);
    app.showStart(false);
    document.body.classList.add('view-only');
    banner(app);
    app.plan.render();
    app.renderPanel();
  };
  /** Įkėlus kitą projektą (savo, šabloną) peržiūros režimas baigiasi. */
  R.leaveView = (app) => {
    app.viewOnly = false; app._viewSnap = null; app._viewId = null; app.locked = false;
    document.body.classList.remove('view-only');
    const b = document.getElementById('rfi-banner'); if (b) b.remove();
    try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) { /* istorijos API neleidžiama (pvz. file://) – adresas tik kosmetinis */ }
  };
  const snap = (p) => { const { _rev, updated, sim, rfi, ...rest } = p; return JSON.stringify(rest); };
  /** Iškviečiama iš App.commit peržiūros režime: modelio pakeitimas atstatomas. Grąžina true, jei kažkas buvo atstatyta. */
  R.guard = (app) => {
    if (!app._viewSnap) return false;
    if (snap(app.p) === app._viewSnap) return false;
    const keep = { rfi: app.p.rfi, sim: app.p.sim };
    app.p = N.normalize(Object.assign(JSON.parse(app._viewSnap), keep, { id: app.p.id }));
    app._viewSnap = snap(app.p);
    app.sel = null;
    app.renderAll();
    if (app.v3) app.v3.setProject(app.p);
    app.toast(t('Peržiūros režimas: modelio keisti negalima, galima rašyti pastabas.'));
    return true;
  };
  R.saveLocal = (app) => { try { localStorage.setItem(VIEW_KEY(app.p.id), JSON.stringify(R.list(app.p))); } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ } };
  function banner(app) {
    let b = document.getElementById('rfi-banner');
    if (!b) { b = document.createElement('div'); b.id = 'rfi-banner'; document.body.appendChild(b); }
    b.innerHTML = `<b>${esc(t('Peržiūros režimas'))}</b><span>${esc(t('Modelio keisti negalima. Galite rašyti pastabas ir klausimus – jie saugomi šioje naršyklėje; autoriui nusiųskite pastabų failą.'))}</span><button class="btn sm acc" data-rfi-act="place">${esc(t('Pridėti pastabą'))}</button><button class="btn sm" data-rfi-act="open">${esc(t('Pastabos'))} (${R.list(app.p).length})</button>`;
  }

  /* ================= Planas: žymekliai ir spustelėjimai ================= */
  R.planOverlay = (p, li, s) => {
    if (R.hide || !R.list(p).length) return '';
    const k = 1 / s;
    let h = '<g class="rfi-layer">';
    R.list(p).forEach((n) => {
      const A = R.anchor(p, n);
      if (!A.pt || A.level !== li) return;
      const c = STATE_COL[n.state] || '#333', x = A.pt[0], y = A.pt[1], dx = 16 * k, dy = -16 * k, r = 9 * k;
      h += `<g data-rfi="${esc(n.id)}" style="cursor:pointer" opacity="${n.state === 'uždaryta' ? 0.55 : 1}"><title>${esc('RFI ' + n.nr + ' · ' + t(STATE_NAME[n.state]) + ' · ' + R.describe(p, n.ref) + ' – ' + n.text)}</title>` +
        `<line x1="${x}" y1="${y}" x2="${(x + dx).toFixed(1)}" y2="${(y + dy).toFixed(1)}" stroke="${c}" stroke-width="${(1.5 * k).toFixed(2)}"${A.ok ? '' : ` stroke-dasharray="${(3 * k).toFixed(2)} ${(2 * k).toFixed(2)}"`}/>` +
        `<circle cx="${x}" cy="${y}" r="${(2.5 * k).toFixed(2)}" fill="${c}"/>` +
        `<circle cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="${r.toFixed(2)}" fill="${A.ok ? c : '#fff'}" stroke="${c}" stroke-width="${(1.5 * k).toFixed(2)}"/>` +
        `<text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" font-size="${(10 * k).toFixed(2)}" font-family="Inter,Arial,sans-serif" font-weight="700" fill="${A.ok ? '#fff' : c}" text-anchor="middle" dominant-baseline="central">${n.nr}</text></g>`;
    });
    return h + '</g>';
  };
  function bindPlan(app) {
    const svg = app.plan && app.plan.svg;
    if (!svg || svg._rfi) return;
    svg._rfi = true;
    svg.addEventListener('pointerdown', (e) => {
      const pin = e.target.closest && e.target.closest('[data-rfi]');
      if (!R.placing && pin) { e.stopPropagation(); e.preventDefault(); return R.dialog(app, pin.dataset.rfi); }
      if (!R.placing || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const w = app.plan.toWorld(e);
      const ref = R.pick(app.p, app.level, w, { eng: !!app.engOn, tol: Math.max(10, 12 / app.plan.view.s) });
      R.placing = false;
      document.body.classList.remove('rfi-placing');
      newDialog(app, ref);
    }, true);
  }
  R.startPlacing = (app) => {
    bindPlan(app);
    if (app.step === 'cost' || app.step === 'build') app.setStep('plan');
    R.placing = true;
    document.body.classList.add('rfi-placing');
    app.toast(t('Spustelėkite plane elementą: sieną, angą, inžinerijos tašką ar vamzdį (Esc – atšaukti).'));
  };
  const commitNotes = (app) => { if (app.viewOnly) { R.saveLocal(app); banner(app); } else app.save(); app.plan.render(); };

  /* ================= Dialogai ================= */
  const openDlg = (app, html, cb) => { html = `<div class="rfi-dlg">${html}</div>`; const d = document.getElementById('dlg'); if (d && d.open) { document.getElementById('dlgf').innerHTML = html; d.onclose = () => cb && cb(d.returnValue, document.getElementById('dlgf')); } else app.dialog(html, cb); };
  const whoField = () => `<label class="f">${esc(t('Jūsų vardas'))}<input id="rfi-who" value="${esc(defWho())}" maxlength="60"></label>`;
  const readWho = (f) => { const v = ((f && f.querySelector('#rfi-who')) || {}).value; const w = String(v || '').trim() || defWho(); R.setWho(w); return w; };
  function newDialog(app, ref) {
    const p = app.p, desc = R.describe(p, ref);
    const sh = R.sheets(p, { ref }).map((s) => (s.code ? s.code + ' ' : '') + s.title).join('; ');
    openDlg(app, `<h2>${esc(t('Nauja pastaba'))}</h2><p class="mu"><b>${esc(desc)}</b> · ${esc(N.levelName(ref.level || 0))}<br>${esc(t('Lapai'))}: ${esc(sh)}</p>
      <label class="f">${esc(t('Pastaba arba klausimas'))}<textarea id="rfi-text" rows="4" maxlength="2000" placeholder="${esc(t('Pvz., kokio aukščio palangė? Ar siena laikanti?'))}"></textarea></label>${whoField()}
      <div class="row"><button class="btn acc" value="ok">${esc(t('Išsaugoti'))}</button><button class="btn" value="no">${esc(t('Atšaukti'))}</button></div>`, (v, f) => {
      if (v !== 'ok') return;
      const n = R.add(app.p, ref, f.querySelector('#rfi-text').value, readWho(f));
      if (!n) return app.toast(t('Pastaba tuščia – neišsaugota.'));
      commitNotes(app);
      app.toast(t('Pastaba RFI {n} išsaugota.', { n: n.nr }));
    });
    setTimeout(() => { const ta = document.getElementById('rfi-text'); if (ta) ta.focus(); }, 30);
  }
  const histHTML = (n) => `<ol class="rfi-log">${n.log.map((l) => `<li><b>${esc(t(STATE_NAME[l.state] || l.state))}</b> · ${esc(l.who)} · ${esc(fmtTime(l.at))}${l.text && l.state !== 'atvira' ? `<div>${esc(l.text)}</div>` : ''}</li>`).join('')}</ol>`;
  /** RFI sąrašas (be id) arba vienos pastabos kortelė. */
  R.dialog = (app, id, filter) => {
    bindPlan(app);
    const p = app.p, L = R.list(p);
    if (id) {
      const n = L.find((q) => q.id === id);
      if (!n) return R.dialog(app);
      const A = R.anchor(p, n);
      const acts = (NEXT[n.state] || []).map((s) => s === 'atsakyta' ? `<button class="btn acc" type="button" data-rfi-set="atsakyta">${esc(t('Atsakyti'))}</button>` : s === 'uždaryta' ? `<button class="btn" type="button" data-rfi-set="uždaryta">${esc(t('Uždaryti'))}</button>` : `<button class="btn" type="button" data-rfi-set="atvira">${esc(t('Atverti iš naujo'))}</button>`).join('');
      openDlg(app, `<h2>RFI ${n.nr} · <span style="color:${STATE_COL[n.state]}">${esc(t(STATE_NAME[n.state]))}</span></h2>
        <p class="mu"><b>${esc(R.describe(p, n.ref))}</b> · ${esc(N.levelName((n.ref || {}).level || 0))} · ID ${esc(R.refId(n.ref))}${A.ok ? '' : ' · ' + esc(t('elementas pašalintas – rodoma paskutinė žinoma vieta'))}<br>${esc(t('Lapai'))}: ${esc(sheetTxt(p, n))}</p>
        <div class="rfi-q">${esc(n.text)}<small>${esc(n.author)} · ${esc(fmtTime(n.created))}</small></div>${histHTML(n)}
        <label class="f">${esc(n.state === 'atvira' ? t('Atsakymas') : t('Komentaras (nebūtinas)'))}<textarea id="rfi-ans" rows="3" maxlength="2000"></textarea></label>${whoField()}
        <div class="row">${acts}<button class="btn" type="button" data-rfi-act="show" data-id="${esc(n.id)}">${esc(t('Rodyti plane'))}</button>${app.viewOnly ? '' : `<button class="btn danger" type="button" data-rfi-act="del" data-id="${esc(n.id)}">${esc(t('Ištrinti'))}</button>`}<button class="btn" type="button" data-rfi-act="open">${esc(t('Visas sąrašas'))}</button><button class="btn" value="no">${esc(t('Uždaryti langą'))}</button></div>`);
      const f = document.getElementById('dlgf');
      f.querySelectorAll('[data-rfi-set]').forEach((b) => (b.onclick = () => {
        const st = b.dataset.rfiSet, txt = f.querySelector('#rfi-ans').value;
        if (st === 'atsakyta' && !txt.trim()) { f.querySelector('#rfi-ans').focus(); return app.toast(t('Įrašykite atsakymą.')); }
        if (R.setState(app.p, n.id, st, txt, readWho(f))) { commitNotes(app); R.dialog(app, n.id); }
      }));
      return;
    }
    filter = filter || R._filter || 'all';
    R._filter = filter;
    const cnt = (s) => L.filter((q) => q.state === s).length;
    const rows = L.slice().sort((a, b) => a.nr - b.nr).filter((n) => filter === 'all' || n.state === filter);
    openDlg(app, `<h2>${esc(t('Pastabos ir klausimai (RFI)'))}</h2>
      <p class="mu">${esc(t('Pastaba pritvirtinama prie elemento (siena, anga, inžinerijos taškas, vamzdis) ir juda kartu su juo. Būsenos: atvira → atsakyta → uždaryta.'))}${app.viewOnly ? ' <b>' + esc(t('Peržiūros režimas: pastabos saugomos šioje naršyklėje – atsisiųskite pastabų failą ir nusiųskite jį projekto autoriui.')) + '</b>' : ''}</p>
      <div class="row rfi-flt">${[['all', t('Visos') + ' ' + L.length], ['atvira', t('Atviros') + ' ' + cnt('atvira')], ['atsakyta', t('Atsakytos') + ' ' + cnt('atsakyta')], ['uždaryta', t('Uždarytos') + ' ' + cnt('uždaryta')]].map(([k, n]) => `<button type="button" class="chip${filter === k ? ' on' : ''}" data-rfi-flt="${k}">${esc(n)}</button>`).join('')}</div>
      <div class="rfi-list">${rows.length ? rows.map((n) => `<button type="button" class="rfi-row" data-rfi-id="${esc(n.id)}"><em style="background:${STATE_COL[n.state]}">${n.nr}</em><span><b>${esc(R.describe(p, n.ref))}</b> · ${esc(t(STATE_NAME[n.state]))} · ${esc(sheetTxt(p, n))}<br>${esc(n.text.length > 140 ? n.text.slice(0, 139) + '…' : n.text)}<small>${esc(n.author)} · ${esc(fmtTime(n.created))}${n.state !== 'atvira' ? ' · ' + esc(t(STATE_NAME[n.state])) + ': ' + esc(n.log[n.log.length - 1].who) + ', ' + esc(fmtTime(n.log[n.log.length - 1].at)) : ''}</small></span></button>`).join('') : `<p class="mu">${esc(t('Pastabų dar nėra. Spauskite „Pridėti pastabą plane“ ir spustelėkite elementą.'))}</p>`}</div>
      <div class="row"><button class="btn acc" type="button" data-rfi-act="place">${esc(t('Pridėti pastabą plane'))}</button><button class="btn" type="button" data-rfi-act="csv">CSV</button><button class="btn" type="button" data-rfi-act="pdf">PDF</button>
        <button class="btn" type="button" data-rfi-act="json">${esc(t('Pastabų failas'))}</button>${app.viewOnly ? '' : `<button class="btn" type="button" data-rfi-act="import">${esc(t('Įkelti pastabų failą'))}</button><button class="btn" type="button" data-rfi-act="link">${esc(t('Peržiūros nuoroda be paskyros'))}</button>`}
        <label class="chk"><input type="checkbox" id="rfi-hide"${R.hide ? '' : ' checked'}> ${esc(t('Rodyti plane'))}</label><button class="btn" value="no">${esc(t('Uždaryti'))}</button></div><div id="rfi-out"></div>`);
    const f = document.getElementById('dlgf');
    const hb = f.querySelector('#rfi-hide');
    if (hb) hb.onchange = () => { R.hide = !hb.checked; app.plan.render(); };
  };
  const pickFile = () => new Promise((res) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => res(i.files[0] || null); i.click(); });
  async function act(app, a, el) {
    const p = app.p;
    if (a === 'open') return R.dialog(app);
    if (a === 'place') { const d = document.getElementById('dlg'); if (d && d.open) d.close('no'); return R.startPlacing(app); }
    if (a === 'show') {
      const n = R.list(p).find((q) => q.id === el.dataset.id), A = n && R.anchor(p, n);
      document.getElementById('dlg').close('no');
      if (!A || !A.pt) return;
      if (app.step === 'cost' || app.step === 'build') app.setStep('plan');
      if (A.level !== app.level) app.setLevel(A.level);
      const v = app.plan.view, r = app.plan.svg.getBoundingClientRect();
      v.x = r.width / 2 - A.pt[0] * v.s; v.y = r.height / 2 - A.pt[1] * v.s;
      R.hide = false;
      app.plan.render();
      return;
    }
    if (a === 'del') { if (R.remove(p, el.dataset.id)) { commitNotes(app); R.dialog(app); } return; }
    if (a === 'csv') return app.saveBlob(new Blob([R.csv(p)], { type: 'text/csv;charset=utf-8' }), app.fileBase() + ' – RFI.csv');
    if (a === 'pdf') { const b = await R.pdf(p); return app.saveBlob(b, app.fileBase() + ' – RFI.pdf'); }
    if (a === 'json') return app.saveBlob(new Blob([R.exportJSON(p)], { type: 'application/json' }), app.fileBase() + ' – pastabos.json');
    if (a === 'import') {
      const file = await pickFile();
      if (!file) return;
      const r = R.importJSON(p, await file.text());
      if (r.error) return app.toast(r.error);
      commitNotes(app);
      R.dialog(app);
      return app.toast(t('Įkelta: naujų pastabų {a}, atnaujintų {u}.', { a: r.added, u: r.updated }) + (r.other ? ' ' + t('Dėmesio: failas iš kito projekto.') : ''));
    }
    if (a === 'link') {
      const out = document.getElementById('rfi-out');
      const L = await R.viewLink(p);
      if (!L.ok) { out.innerHTML = `<div class="warn">${esc(t('Projektas per didelis nuorodai (> 1,8 MB). Nusiųskite projekto JSON failą.'))}</div>`; return; }
      out.innerHTML = `<label class="f">${esc(t('Nuoroda (be paskyros: galima žiūrėti ir rašyti pastabas, modelio keisti negalima)'))}<textarea readonly rows="3" id="rfi-link">${esc(L.url)}</textarea></label><p class="mu">${esc(t('Nuorodoje yra visas projektas ({k} KB), serveris nenaudojamas. Svečio pastabos lieka jo naršyklėje – jis jas atsiųs failu, kurį įkelsite mygtuku „Įkelti pastabų failą“.', { k: Math.round(L.bytes / 1024) }))}</p>`;
      const ta = document.getElementById('rfi-link'); ta.select();
      try { await navigator.clipboard.writeText(L.url); app.toast(t('Nuoroda nukopijuota.')); } catch (e) { /* naršyklė neleido rašyti į iškarpinę – nuoroda pažymėta laukelyje, kopijuojama ranka */ }
    }
  }

  /* ================= Prijungimas ================= */
  const CSS = `#rfi-banner{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:40;display:flex;gap:10px;align-items:center;background:#fff7ed;border:1px solid #f4b183;border-radius:12px;padding:8px 12px;font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.08);max-width:min(900px,92vw)}
#rfi-banner span{color:#5d6573;flex:1 1 auto;min-width:0}#rfi-banner b{flex:none}#rfi-banner .btn{white-space:nowrap;flex:none}.rfi-dlg{max-width:760px}.rfi-list{display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow:auto;margin:10px 0}
.rfi-row{display:flex;gap:10px;align-items:flex-start;text-align:left;background:#f6f7f9;border:1px solid #e3e6ea;border-radius:10px;padding:8px 10px;cursor:pointer;font:inherit;font-size:13px}
.rfi-row em{flex:none;min-width:26px;height:26px;border-radius:13px;color:#fff;font-style:normal;font-weight:700;display:flex;align-items:center;justify-content:center}
.rfi-row small,.rfi-q small{display:block;color:#5d6573;font-size:12px;margin-top:2px}.rfi-q{background:#f6f7f9;border-radius:10px;padding:10px;white-space:pre-wrap}
.rfi-log{font-size:12.5px;color:#3b414b;padding-left:18px}.rfi-log div{white-space:pre-wrap;color:#111317}.rfi-flt{flex-wrap:wrap}
body.rfi-placing #cv svg{cursor:crosshair!important}`;
  function init() {
    const app = N.App;
    if (!app) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    document.addEventListener('click', (e) => {
      const m = e.target.closest('#menu [data-m="rfi"]');
      if (m) { setTimeout(() => R.dialog(app), 0); return; }
      const b = e.target.closest('[data-rfi-act]');
      if (b) { e.preventDefault(); act(app, b.dataset.rfiAct, b); return; }
      const fl = e.target.closest('[data-rfi-flt]');
      if (fl) { e.preventDefault(); R.dialog(app, null, fl.dataset.rfiFlt); return; }
      const r = e.target.closest('[data-rfi-id]');
      if (r) { e.preventDefault(); R.dialog(app, r.dataset.rfiId); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && R.placing) { R.placing = false; document.body.classList.remove('rfi-placing'); } }, true);
    const tryBind = () => (app.plan && app.plan.svg ? bindPlan(app) : setTimeout(tryBind, 300));
    tryBind();
    if (/perziura=/.test(location.hash)) {
      R.parseLink(location.hash).then((p) => { if (p) R.enterView(app, p); }).catch((e) => { console.warn('RFI nuoroda', e); app.toast(t('Peržiūros nuorodos atidaryti nepavyko.')); });
    }
  }
  window.addEventListener('DOMContentLoaded', init);
})();
