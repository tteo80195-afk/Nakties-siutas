/* Namo konfigūratorius – STATYB 11 ratas: MEDŽIAGŲ UŽSAKYMO IR PRISTATYMO GRAFIKAS (tik statybininko versijoje).
   Kiekvienam statybos etapui – ką, kada užsakyti ir kada pristatyti; sklypo plane – siūloma sandėliavimo vieta, sunkvežimio privažiavimas ir krano vieta.
   Šaltiniai (tik skaitoma, nedubliuojama):
     etapai ir datos – N.Statyb.progress(p) (KAINŲ N.Schedule.simulate); medžiagų vertė – sąmatos eilučių medžiagų dalis pagal etapą (progress: matLines);
     tiekėjų grupės – KAINŲ N.Orders.groupOf(kodas); „pristatyti likus darbo dienų iki etapo“ – KAINŲ N.ORDERS_DATA.deliveryBeforeWorkdays;
     pristatymo terminas pagal sąmatos etapą – KAINŲ pirkimų sąrašo taisyklė (N.Statyb.leadOf → N.Builder.buy); pakuotės – N.Statyb.orderList (N.Packs);
     sklypas – N.sitePolygon, N.Terrain.siteOf, N.levelPolys, gatvės pusė – N.Norms.siteReg.
   Šio modulio prielaidos (visos pažymėtos „patikrinta: ne“, kol vartotojas neįrašo tiekėjo termino): smulkesnių gaminių tipiniai pristatymo terminai (ITEMS),
   sandėliavimo ploto, sunkvežimio pločio ir atstumų orientaciniai dydžiai (SITE). → KAINOS: prašymas iškelti terminus į duomenis su šaltiniais (docs/komanda/kainos.md).
   Duomenys: p.statyb.sup = { lead: { pristatymoRaktas: dienos }, store: [dx, dy, pasukta] } (tik tai, kas pakeista). Sąmatos ir grafiko nekeičia.
   API: N.Statyb.supply(p), supplySet(p, raktas, dienos | null), siteLogistics(p), storeMove(p, dx, dy) / storeRotate(p) / storeReset(p), supplyCSV(p), supplyPdfPages(doc, p, lt), supplyPdf(p). */
(function (root) {
  'use strict';
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 0 : d).replace('.', N.Statyb.dc || ','));
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dstr = (d) => { d = new Date(d); return isNaN(d) ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const addDays = (ymd, n) => { const [y, m, d] = String(ymd).split('-').map(Number); return dstr(new Date(y, m - 1, d + n)); };
  const csv = (rows) => '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : typeof c === 'string' ? N.Statyb.tr(c) : c).replace(/"/g, '""') + '"').join(';')).join('\r\n') + '\r\n';
  const REVIEW = 'Neperžiūrėta specialisto – tik pagalbinė priemonė.';
  const NOTE = 'Pristatymo terminai – tipiniai, nepatikrinti (patikrinta: ne): prieš užsakydami gaukite tiekėjo patvirtintą terminą ir įrašykite jį lentelėje. Sandėliavimo, privažiavimo ir krano vietos – siūlymas pagal sklypo planą; tikslinkite vietoje su rangovu.';

  /* Smulkesni gaminiai, kuriems tipinis pristatymo terminas skiriasi nuo viso etapo taisyklės. days – šio modulio prielaida BE ŠALTINIO (patikrinta: ne);
     kur days nėra – imama KAINŲ pirkimų sąrašo taisyklė pagal sąmatos etapą (ji irgi be šaltinio – patikrinta: ne). */
  const ITEMS = [
    { id: 'langai', name: 'Langai ir lauko durys', est: 'openings' },
    { id: 'santvaros', name: 'Stogo mediena ir santvaros', code: /^STK-/, days: 21 },
    { id: 'stogo-danga', name: 'Stogo danga ir skardinimas', code: /^STD-/ },
    { id: 'siurblys', name: 'Šilumos siurblys ar katilas', text: /šilumos siurbl|katil/i, days: 30 },
    { id: 'rekuperatorius', name: 'Rekuperatorius', text: /rekuperator/i, days: 21 },
    { id: 'perdangos', name: 'Perdangos plokštės', code: /^PER-/, days: 14 },
    { id: 'vidaus-durys', name: 'Vidaus durys', code: /^DUR-/, notEst: 'openings', days: 28 },
  ];
  /* Sklypo logistikos orientaciniai dydžiai – prielaidos, tikslinamos vietoje (patikrinta: ne). */
  const SITE = { truckW: 3.5, palletM2: 1.5, storeMin: 16, storeMax: 60, storeDepth: 4, houseGap: 2, edgeGap: 1 };

  const store = (p) => (p && p.statyb && p.statyb.sup) || {};
  const itemOf = (l) => ITEMS.find((it) => (!it.notEst || it.notEst !== l.est) && ((it.est && it.est === l.est) || (it.code && it.code.test(l.id)) || (it.text && it.text.test((l.lt || '') + ' ' + l.name)))) || null;
  const groupOf = (id) => { try { const g = N.Orders && N.Orders.groupOf ? N.Orders.groupOf(id) : null; return g ? { id: g.id, name: g.name } : { id: 'kita', name: 'Kitos medžiagos' }; } catch (e) { return { id: 'kita', name: 'Kitos medžiagos' }; } };
  const bufWd = () => { const v = N.ORDERS_DATA && N.ORDERS_DATA.deliveryBeforeWorkdays; return v && isFinite(+v.value) ? +v.value : 0; };
  /** Kada medžiaga reikalinga etape (darbo diena): pagal konstrukcijos sluoksnio įrengimo fazę (8 rato P.slots), kitaip – etapo pradžia. */
  function needT(P, s, l) {
    const R = P.slots || {}, at = (k) => (R[k] && R[k].s && R[k].s.key === s.key ? Math.max(s.t0, R[k].t0) : null);
    let t = null;
    if (/^STD-/.test(l.id)) t = at('cover');
    else if (/^STO-/.test(l.id)) t = at('roofins');
    else if (/^SIL-/.test(l.id)) t = at('insul');
    else if (/^FAS-/.test(l.id)) t = at('finish');
    else if (s.kind === 'interior' && /^(GRI|PLY)-/.test(l.id)) t = at('floor');
    else if (s.kind === 'interior' && /^(DUR|VIR|BAL|KAT|LAI)-/.test(l.id)) { const f = s.phases.find((x) => x.id === 'doors'); t = f ? f.t0 : null; }
    return t == null ? s.t0 : t;
  }
  /** Užsakymo ir pristatymo grafikas: eilutė = etapas × tiekimo grupė. */
  function supply(p) {
    let P = null;
    try { P = S.progress ? S.progress(p) : null; } catch (e) { P = null; }
    if (!P) return null;
    const own = store(p).lead || {}, buf = bufWd(), packs = {};
    P.stages.forEach((s) => (s.mats || []).forEach((m) => { const k = /^(\d+)\s+pad\./.exec(m.pack || ''); if (k) packs[s.key + '|' + m.code] = (packs[s.key + '|' + m.code] || 0) + +k[1]; }));
    const map = new Map();
    P.stages.forEach((s) => (s.matLines || []).forEach((l) => {
      const it = itemOf(l), g = it ? { id: it.id, name: it.name } : groupOf(l.id), key = s.key + '|' + g.id;
      let r = map.get(key);
      if (!r) { r = { key, stage: s.key, step: s.step, kind: s.kind, group: g.id, name: g.name, item: it ? it.id : null, t: Infinity, value: 0, lines: [], est: [], codes: new Set(), baseDays: null, baseSrc: '' }; map.set(key, r); }
      r.t = Math.min(r.t, needT(P, s, l)); r.value += l.m; r.codes.add(l.id);
      if (!r.est.includes(l.est)) r.est.push(l.est);
      const nm = l.name.split(' – ')[0]; if (!r.lines.includes(nm)) r.lines.push(nm);
    }));
    const rows = [...map.values()].map((r) => {
      const it = r.item ? ITEMS.find((x) => x.id === r.item) : null, k = S.leadOf ? Math.max(...r.est.map((e) => S.leadOf(e))) : 7;
      r.baseDays = it && it.days != null ? it.days : k; r.baseSrc = it && it.days != null ? 'tipinis terminas, be šaltinio' : 'Kainų pirkimų sąrašo taisyklė';
      const o = own[r.key];
      r.lead = o != null && isFinite(+o) ? clamp(Math.round(+o), 0, 365) : r.baseDays; r.own = o != null && isFinite(+o);
      r.checked = r.own; r.src = r.own ? 'įrašyta pagal tiekėją' : r.baseSrc;
      r.need = P.date(r.t); r.delivery = P.date(Math.max(0, r.t - buf)); r.order = addDays(r.delivery, -r.lead);
      r.early = r.order < P.start; // užsakyti reikėtų dar prieš statybų pradžią
      r.pallets = [...r.codes].reduce((a, c) => a + (packs[r.stage + '|' + c] || 0), 0);
      r.n = r.lines.length; delete r.codes;
      return r;
    }).sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : a.t - b.t));
    const byStage = {}; rows.forEach((r) => { (byStage[r.stage] = byStage[r.stage] || { key: r.stage, step: r.step, pallets: 0, value: 0, first: r.order, n: 0 }); const b = byStage[r.stage]; b.pallets += r.pallets; b.value += r.value; b.n++; if (r.order < b.first) b.first = r.order; });
    const stages = P.stages.slice().sort((a, b) => a.t0 - b.t0).filter((s) => byStage[s.key]).map((s) => Object.assign({ d0: s.d0, d1: s.d1 }, byStage[s.key]));
    const peak = stages.reduce((a, s) => (s.pallets > a.pallets ? s : a), { pallets: 0, step: '' });
    return { rows, stages, total: rows.reduce((a, r) => a + r.value, 0), n: rows.length, unchecked: rows.filter((r) => !r.checked).length, buf, bufSrc: (N.ORDERS_DATA && N.ORDERS_DATA.deliveryBeforeWorkdays && N.ORDERS_DATA.deliveryBeforeWorkdays.source) || '', start: P.start, end: P.end,
      peak: { step: peak.step, pallets: peak.pallets, area: peak.pallets * SITE.palletM2 }, early: rows.filter((r) => r.early).length, review: REVIEW, note: NOTE, reviewed: false };
  }
  function slot(p) { if (!p.statyb || typeof p.statyb !== 'object') p.statyb = {}; if (!p.statyb.sup || typeof p.statyb.sup !== 'object') p.statyb.sup = {}; return p.statyb.sup; }
  function clean(p) {
    const m = p.statyb && p.statyb.sup; if (!m) return;
    if (m.lead && !Object.keys(m.lead).length) delete m.lead;
    if (m.store && !m.store[0] && !m.store[1] && !m.store[2]) delete m.store;
    if (!Object.keys(m).length) delete p.statyb.sup;
    if (!Object.keys(p.statyb).length) delete p.statyb;
  }
  /** Tiekėjo patvirtintas pristatymo terminas (kalendorinės d.) eilutei; null arba tuščia – grąžinti tipinį. */
  function supplySet(p, key, days) {
    const Q = supply(p), r = Q && Q.rows.find((x) => x.key === key);
    if (!r) return false;
    const m = slot(p); m.lead = m.lead || {};
    const n = days == null || String(days).trim() === '' ? null : parseFloat(String(days).replace(',', '.'));
    if (n == null || !isFinite(n) || Math.round(n) === r.baseDays) delete m.lead[key]; else m.lead[key] = clamp(Math.round(n), 0, 365);
    clean(p);
    return true;
  }

  /* ---------- Sklypo logistika: sandėliavimas, sunkvežimio privažiavimas, kranas ---------- */
  const bboxOf = (pts) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; pts.forEach((q) => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); return { x0, y0, x1, y1 }; };
  const inter = (a, b, g) => a.x0 < b.x1 + g && a.x1 > b.x0 - g && a.y0 < b.y1 + g && a.y1 > b.y0 - g;
  const inPoly = (q, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  /** Siūloma statybvietės logistika pagal sklypo planą (cm, plano koordinatės; y didėja į pietus). */
  function siteLogistics(p) {
    if (!p || !p.site) return null;
    let poly = null, R0 = null, street = { side: 'S', guessed: true };
    try { poly = N.sitePolygon ? N.sitePolygon(p) : null; } catch (e) { poly = null; }
    try { R0 = N.Terrain && N.Terrain.siteOf ? N.Terrain.siteOf(p) : null; } catch (e) { R0 = null; }
    if (!R0) R0 = { x: p.site.x, y: p.site.y, w: p.site.w, d: p.site.d };
    if (!poly || poly.length < 3) poly = [[R0.x, R0.y], [R0.x + R0.w, R0.y], [R0.x + R0.w, R0.y + R0.d], [R0.x, R0.y + R0.d]];
    try { const sr = N.Norms && N.Norms.siteReg ? N.Norms.siteReg(p) : null; if (sr && sr.street && sr.street.side) street = sr.street; } catch (e) { /* numatyta – pietūs */ }
    let polys = [];
    try { polys = (N.levelPolys ? N.levelPolys(p, 0) : []).filter((q) => q && q.length >= 3); } catch (e) { polys = []; }
    const rooms = (p.rooms || []).filter((r) => r.level === 0 && r.pts && r.pts.length >= 3), outdoor = rooms.filter((r) => N.isOutdoor && N.isOutdoor(r));
    if (!polys.length) polys = rooms.filter((r) => !(N.isOutdoor && N.isOutdoor(r))).map((r) => r.pts);
    if (!polys.length) return null;
    const pb = bboxOf(poly), hb = bboxOf(polys.reduce((a, q) => a.concat(q), [])), hc = [(hb.x0 + hb.x1) / 2, (hb.y0 + hb.y1) / 2];
    const dr = outdoor.find((r) => r.type === 'driveway'), db = dr ? bboxOf(dr.pts) : null, side = street.side;
    const vert = side === 'S' || side === 'N'; // gatvė – horizontali sklypo kraštinė
    const edge = side === 'S' ? pb.y1 : side === 'N' ? pb.y0 : side === 'E' ? pb.x1 : pb.x0;
    // vartai ir kelias: įvažiavimo ašimi nuo gatvės iki įvažiavimo galo prie namo; be įvažiavimo – tiesiai link namo, sustojant 3 m iki jo
    let gate, end, gateW = null;
    if (db) {
      const c = vert ? (db.x0 + db.x1) / 2 : (db.y0 + db.y1) / 2;
      gateW = (vert ? db.x1 - db.x0 : db.y1 - db.y0) / 100;
      gate = vert ? [c, edge] : [edge, c];
      end = vert ? [c, side === 'S' ? db.y0 : db.y1] : [side === 'E' ? db.x0 : db.x1, c];
    } else {
      const c = vert ? clamp(hc[0], pb.x0 + 300, pb.x1 - 300) : clamp(hc[1], pb.y0 + 300, pb.y1 - 300);
      gate = vert ? [c, edge] : [edge, c];
      end = vert ? [c, side === 'S' ? Math.min(edge - 100, hb.y1 + 300) : Math.max(edge + 100, hb.y0 - 300)] : [side === 'E' ? Math.min(edge - 100, hb.x1 + 300) : Math.max(edge + 100, hb.x0 - 300), c];
    }
    const routeLen = Math.hypot(end[0] - gate[0], end[1] - gate[1]) / 100;
    // sandėliavimo plotas: pagal didžiausią padėklų kiekį vienam etapui
    let Q = null;
    try { Q = supply(p); } catch (e) { Q = null; }
    const needA = Q ? Q.peak.area : 0, st = store(p).store || [0, 0, 0];
    const tw = SITE.truckW * 50, routeB = { x0: Math.min(gate[0], end[0]) - tw, x1: Math.max(gate[0], end[0]) + tw, y0: Math.min(gate[1], end[1]) - tw, y1: Math.max(gate[1], end[1]) + tw }, craneB = { x0: end[0] - 300, x1: end[0] + 300, y0: end[1] - 300, y1: end[1] + 300 };
    const blocks = [{ b: hb, g: SITE.houseGap * 100 }, { b: routeB, g: 50 }, { b: craneB, g: 50 }].concat(outdoor.map((r) => ({ b: bboxOf(r.pts), g: 30 }))); // sandėliavimas neuždengia privažiavimo ir krano atramų
    const okRect = (b) => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].every((q) => inPoly(q, poly)) && b.x0 >= pb.x0 + SITE.edgeGap * 100 && b.x1 <= pb.x1 - SITE.edgeGap * 100 && b.y0 >= pb.y0 + SITE.edgeGap * 100 && b.y1 <= pb.y1 - SITE.edgeGap * 100 && !blocks.some((k) => inter(b, k.b, k.g));
    const find = (area) => {
      const dp = SITE.storeDepth * 100, ln = Math.max(dp, Math.round(area * 10000 / dp / 50) * 50);
      let best = null;
      [[ln, dp], [dp, ln]].forEach(([w, h]) => { for (let x = pb.x0 + 100; x + w <= pb.x1 - 100; x += 50) for (let y = pb.y0 + 100; y + h <= pb.y1 - 100; y += 50) { const b = { x0: x, y0: y, x1: x + w, y1: y + h }; if (!okRect(b)) continue; const c = [x + w / 2, y + h / 2], sc = Math.hypot(c[0] - end[0], c[1] - end[1]) + 0.15 * Math.hypot(c[0] - hc[0], c[1] - hc[1]); if (!best || sc < best.sc) best = { b, sc }; } });
      return best && best.b;
    };
    let target = clamp(needA || SITE.storeMin * 1.5, SITE.storeMin, SITE.storeMax), auto = null, a = target;
    for (let i = 0; i < 8 && !auto; i++, a *= 0.8) auto = find(a);
    let sb = auto ? Object.assign({}, auto) : null, moved = false;
    if (sb && (st[0] || st[1] || st[2])) {
      moved = true;
      if (st[2]) { const cx = (sb.x0 + sb.x1) / 2, cy = (sb.y0 + sb.y1) / 2, w = sb.y1 - sb.y0, h = sb.x1 - sb.x0; sb = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 }; }
      sb.x0 += st[0] || 0; sb.x1 += st[0] || 0; sb.y0 += st[1] || 0; sb.y1 += st[1] || 0;
    }
    const sArea = sb ? ((sb.x1 - sb.x0) * (sb.y1 - sb.y0)) / 10000 : 0, sOk = sb ? okRect(sb) : false, sC = sb ? [(sb.x0 + sb.x1) / 2, (sb.y0 + sb.y1) / 2] : null;
    const gapH = sb ? Math.max(0, Math.max(sb.x0 - hb.x1, hb.x0 - sb.x1, sb.y0 - hb.y1, hb.y0 - sb.y1)) / 100 : null;
    // kranas: stovi privažiavimo gale; reikalingas siekis – iki tolimiausio namo kampo
    const corners = [[hb.x0, hb.y0], [hb.x1, hb.y0], [hb.x1, hb.y1], [hb.x0, hb.y1]], reach = Math.max(...corners.map((q) => Math.hypot(q[0] - end[0], q[1] - end[1]))) / 100;
    const checks = [];
    checks.push({ id: 'gate', ok: gateW == null ? null : gateW >= SITE.truckW, name: 'Įvažiavimo plotis', text: gateW == null ? 'Įvažiavimas plane nenubraižytas – privažiavimas parodytas tiesiai nuo gatvės link namo; patikrinkite vietoje.' : `Įvažiavimo plotis ${fn(gateW, 1)} m; sunkvežimiui su kranu orientaciškai reikia ≥ ${fn(SITE.truckW, 1)} m (prielaida – tikslinama).` });
    checks.push({ id: 'route', ok: null, name: 'Privažiavimas', text: `Nuo gatvės (${({ S: 'pietų', N: 'šiaurės', E: 'rytų', W: 'vakarų' })[side]} pusė${street.guessed ? ', spėjama pagal įvažiavimą' : ''}) iki iškrovimo vietos ~${fn(routeLen, 1)} m. Apsisukimo vietos sklype nenumatyta – sunkvežimis išvažiuoja atbulas.` });
    checks.push({ id: 'store', ok: sb ? sOk && (!needA || sArea >= Math.min(needA, SITE.storeMax) - 0.5) : false, name: 'Sandėliavimo vieta', text: !sb ? 'Laisvos vietos sandėliavimui sklype nerasta – pristatymus skaidykite dalimis.' : `Plotas ~${fn(sArea)} m², iki namo ${fn(gapH, 1)} m (pastoliams paliekama ≥ ${SITE.houseGap} m).${needA ? ` Didžiausias poreikis: ${Q.peak.step} – ${Q.peak.pallets} padėklai ≈ ${fn(needA)} m² (po ${fn(SITE.palletM2, 1)} m² padėklui, prielaida).` : ''}${needA > sArea + 0.5 ? ' Visi padėklai netelpa – pristatymą skaidykite dalimis.' : ''}${moved && !sOk ? ' Pasirinkta vieta kertasi su namu, kitu statiniu, privažiavimu, krano vieta ar sklypo riba.' : ''}` });
    checks.push({ id: 'crane', ok: null, name: 'Krano vieta', text: `Kranas privažiavimo gale; iki tolimiausio namo kampo ~${fn(reach, 1)} m – reikalingą keliamąją galią ir siekį parenka krano nuomos įmonė. Atramoms reikia tvirto pagrindo.` });
    checks.push({ id: 'site', ok: null, name: 'Patikrinti vietoje', text: 'Elektros oro linijos, medžiai, šuliniai ir požeminiai tinklai po privažiavimu, kelio apkrovos ribojimai gatvėje – plane nematyti.' });
    return { poly, pb, polys, hb, outdoor: outdoor.map((r) => ({ type: r.type, pts: r.pts })), street: { side, guessed: !!street.guessed, edge, vert }, gate, end, gateW, routeLen, store: sb ? { b: sb, area: sArea, ok: sOk, auto: !moved, gap: gapH, c: sC } : null, needArea: needA, crane: { at: end, reach }, checks, review: REVIEW };
  }
  function storeMove(p, dx, dy) { const m = slot(p), s = m.store || [0, 0, 0]; m.store = [clamp((s[0] || 0) + dx, -6000, 6000), clamp((s[1] || 0) + dy, -6000, 6000), s[2] || 0]; clean(p); return true; }
  function storeRotate(p) { const m = slot(p), s = m.store || [0, 0, 0]; m.store = [s[0] || 0, s[1] || 0, s[2] ? 0 : 1]; clean(p); return true; }
  function storeReset(p) { if (p.statyb && p.statyb.sup) { delete p.statyb.sup.store; clean(p); } return true; }

  /** Sklypo logistikos schema (SVG). */
  function siteSvg(G) {
    const m = 350, x0 = G.pb.x0 - m, y0 = G.pb.y0 - m, w = G.pb.x1 - G.pb.x0 + 2 * m, h = G.pb.y1 - G.pb.y0 + 2 * m, pts = (a) => a.map((q) => q[0] + ',' + q[1]).join(' '), fs = Math.max(60, w / 48);
    const sd = G.street, band = sd.vert ? `<rect x="${x0}" y="${sd.side === 'S' ? sd.edge : y0}" width="${w}" height="${sd.side === 'S' ? y0 + h - sd.edge : sd.edge - y0}" fill="#d7dbe0"/>` : `<rect x="${sd.side === 'E' ? sd.edge : x0}" y="${y0}" width="${sd.side === 'E' ? x0 + w - sd.edge : sd.edge - x0}" height="${h}" fill="#d7dbe0"/>`;
    const lab = (x, y, t, o) => `<text x="${x}" y="${y}" font-size="${fs}" text-anchor="${(o && o.a) || 'middle'}" fill="${(o && o.c) || '#1f2933'}" ${o && o.b ? 'font-weight="600"' : ''}>${esc(S.tr(t))}</text>`;
    let o = `<svg viewBox="${x0} ${y0} ${w} ${h}" width="100%" role="img" aria-label="${esc('Statybvietės schema: sandėliavimas, privažiavimas, kranas')}" data-sup-plan style="max-width:640px;background:#f4f6f3;border-radius:8px">${band}`;
    o += lab(sd.vert ? x0 + w / 2 : sd.side === 'E' ? sd.edge + m / 2 : sd.edge - m / 2, sd.vert ? (sd.side === 'S' ? sd.edge + m * 0.6 : sd.edge - m * 0.35) : y0 + fs * 1.4, 'gatvė', { c: '#5d6573' });
    o += `<polygon points="${pts(G.poly)}" fill="#e9efe4" stroke="#2b2f33" stroke-width="${w / 400}" stroke-dasharray="${w / 60} ${w / 120}"/>`;
    G.outdoor.forEach((r) => { o += `<polygon points="${pts(r.pts)}" fill="${r.type === 'driveway' ? '#c9ccd1' : '#dccfb6'}" stroke="#8a8f98" stroke-width="${w / 700}"/>`; });
    G.polys.forEach((q) => { o += `<polygon points="${pts(q)}" fill="#9aa3ad" stroke="#4a5058" stroke-width="${w / 700}"/>`; });
    o += lab((G.hb.x0 + G.hb.x1) / 2, (G.hb.y0 + G.hb.y1) / 2 + fs / 3, 'namas', { c: '#fff', b: 1 });
    o += `<circle cx="${G.crane.at[0]}" cy="${G.crane.at[1]}" r="${G.crane.reach * 100}" fill="none" stroke="#7048e8" stroke-width="${w / 500}" stroke-dasharray="${w / 80} ${w / 100}" data-sup-crane/>`;
    o += `<line x1="${G.gate[0]}" y1="${G.gate[1]}" x2="${G.end[0]}" y2="${G.end[1]}" stroke="#1c7ed6" stroke-width="${SITE.truckW * 100}" opacity=".28" data-sup-route/><line x1="${G.gate[0]}" y1="${G.gate[1]}" x2="${G.end[0]}" y2="${G.end[1]}" stroke="#1c7ed6" stroke-width="${w / 260}" stroke-dasharray="${w / 70} ${w / 110}"/>`;
    o += `<rect x="${G.crane.at[0] - 300}" y="${G.crane.at[1] - 300}" width="600" height="600" fill="#7048e8" opacity=".22" stroke="#7048e8" stroke-width="${w / 600}"/><circle cx="${G.crane.at[0]}" cy="${G.crane.at[1]}" r="${w / 130}" fill="#7048e8"/>`;
    if (G.store) { const b = G.store.b; o += `<rect x="${b.x0}" y="${b.y0}" width="${b.x1 - b.x0}" height="${b.y1 - b.y0}" fill="${G.store.ok ? '#f08c00' : '#e03131'}" opacity=".55" stroke="${G.store.ok ? '#b06500' : '#a01919'}" stroke-width="${w / 400}" data-sup-store/>`; o += lab((b.x0 + b.x1) / 2, b.y0 - fs * 0.4, 'sandėliavimas', { c: '#8a4b00', b: 1 }); }
    o += lab(G.crane.at[0] + 340, G.crane.at[1] - 340, 'kranas', { c: '#5f3dc4', a: 'start', b: 1 });
    o += lab(G.gate[0] + (sd.vert ? SITE.truckW * 60 : 0), G.gate[1] + (sd.vert ? (sd.side === 'S' ? -fs * 0.6 : fs * 1.2) : -SITE.truckW * 60), 'sunkvežimis', { c: '#1864ab', a: 'start', b: 1 });
    // šiaurė ir mastelis
    o += `<g transform="translate(${x0 + w - m * 0.7},${y0 + m * 0.9})"><path d="M0 ${-fs * 1.6}L${fs * 0.6} ${fs * 0.6}L0 ${fs * 0.2}L${-fs * 0.6} ${fs * 0.6}Z" fill="#2b2f33"/><text x="0" y="${fs * 1.9}" font-size="${fs}" text-anchor="middle" fill="#2b2f33">Š</text></g>`;
    o += `<g transform="translate(${x0 + m * 0.5},${y0 + h - m * 0.35})"><line x1="0" y1="0" x2="500" y2="0" stroke="#2b2f33" stroke-width="${w / 300}"/><text x="250" y="${-fs * 0.4}" font-size="${fs}" text-anchor="middle" fill="#2b2f33">5 m</text></g>`;
    return o + '</svg>';
  }

  /* ---------- eksportas ---------- */
  const chkTxt = (r) => (r.checked ? 'jūsų įrašas' : 'ne');
  function supplyCSV(p) {
    const Q = supply(p), rows = [['Užsakyti iki', 'Pristatyti', 'Reikia nuo', 'Etapas', 'Ką užsakyti', 'Medžiagos', 'Pristatymo terminas, d.', 'Patikrinta', 'Termino šaltinis', 'Medžiagų vertė, €', 'Padėklai']];
    if (!Q) return csv(rows);
    Q.rows.forEach((r) => rows.push([r.order, r.delivery, r.need, r.step, r.name, r.lines.join(', '), r.lead, chkTxt(r), r.src, String(Math.round(r.value)), r.pallets || '']));
    rows.push(['', '', '', '', 'IŠ VISO', '', '', '', '', String(Math.round(Q.total)), '']);
    const G = siteLogistics(p);
    if (G) { rows.push([]); rows.push(['Statybvietė', 'Vertinimas', 'Aprašymas']); G.checks.forEach((c) => rows.push([c.name, c.ok === true ? 'tinka' : c.ok === false ? 'netinka' : 'patikrinti vietoje', c.text])); }
    rows.push([]);
    rows.push([`Pristatoma likus ${Q.buf} darbo d. iki darbų; užsakyti iki = pristatymo diena − pristatymo terminas (kalendorinės dienos).`]);
    rows.push([REVIEW + ' ' + NOTE]);
    return csv(rows);
  }
  function supplyPdfPages(doc, p, lt0) {
    const Q = supply(p); if (!Q) return 0;
    const asc = (s) => String(s).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/·/g, ' ').replace(/→/g, '->').replace(/–/g, '-').replace(/−/g, '-').replace(/≈/g, '~').replace(/[„“”]/g, '"').replace(/×/g, 'x').replace(/[  ]/g, ' ');
    const lt = (s) => { s = String(s); let t = N.Statyb.tr(s); if (t === s) t = N.Statyb.tr(asc(s)); return (lt0 || ((x) => x))(asc(t)); };
    const W = 297, M = 14, ink = () => doc.setTextColor(17, 19, 23), mut = () => doc.setTextColor(93, 101, 115);
    let y = 0, pages = 0, cols = [], title = '', sub = '';
    const head = (t, s, c, cont) => {
      title = t; sub = s; cols = c; doc.addPage(); pages++;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); ink(); doc.text(lt(t + (cont ? ' (tęsinys)' : '')), M, 16);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); mut(); doc.splitTextToSize(lt(s), W - 2 * M).slice(0, 3).forEach((ln, i) => doc.text(ln, M, 21.5 + i * 3.6));
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.6); ink(); c.forEach(([tx, x, r]) => doc.text(lt(tx), M + x, 35, r ? { align: 'right' } : undefined));
      doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.2); doc.line(M, 36.5, W - M, 36.5); doc.setFont('helvetica', 'normal'); y = 41;
    };
    const row = (vals, bold) => {
      if (y > 194) head(title, sub, cols, true);
      doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(7.4); ink();
      vals.forEach((v, i) => { if (v == null || v === '' || !cols[i]) return; const w = (cols[i + 1] ? cols[i + 1][1] : W - 2 * M) - cols[i][1] - 2; if (cols[i][2]) doc.text(lt(v), M + cols[i][1], y, { align: 'right' }); else doc.text(doc.splitTextToSize(lt(v), Math.max(12, w))[0], M + cols[i][1], y); });
      y += 4.5;
    };
    head('Medžiagų užsakymo ir pristatymo grafikas', REVIEW + ' ' + NOTE, [['Užsakyti iki', 0], ['Pristatyti', 24], ['Etapas', 48], ['Ką užsakyti', 86], ['Medžiagos', 140], ['Terminas, d.', 218, true], ['Patikrinta', 222], ['Vertė', 262, true]]);
    Q.rows.forEach((r) => row([r.order, r.delivery, r.step, r.name, r.lines.slice(0, 4).join(', ') + (r.lines.length > 4 ? ' …' : ''), String(r.lead), chkTxt(r), eur(r.value)]));
    row(['', '', '', 'IŠ VISO', '', '', '', eur(Q.total)], true);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); mut(); doc.text(lt(`Pristatoma likus ${Q.buf} darbo d. iki darbų; užsakyti iki = pristatymo diena − pristatymo terminas (kalendorinės dienos).`), M, y + 1.5);
    const G = siteLogistics(p);
    if (G) {
      head('Statybvietė: sandėliavimas, privažiavimas, kranas', REVIEW + ' Siūlymas pagal sklypo planą – tikslinkite vietoje su rangovu.', [['', 0]]);
      // schema kairėje, vertinimai dešinėje
      const cr = G.crane.reach * 100, ub = { x0: Math.min(G.pb.x0 - 300, G.crane.at[0] - cr), x1: Math.max(G.pb.x1 + 300, G.crane.at[0] + cr), y0: Math.min(G.pb.y0 - 300, G.crane.at[1] - cr), y1: Math.max(G.pb.y1 + 300, G.crane.at[1] + cr) }; // telpa ir krano siekio apskritimas
      const bw = 128, bh = 148, ox = M, oy = 40, sc = Math.min(bw / (ub.x1 - ub.x0), bh / (ub.y1 - ub.y0)), X = (v) => ox + (v - ub.x0) * sc, Y = (v) => oy + (v - ub.y0) * sc;
      const polyD = (a, col, wd) => { doc.setDrawColor(col[0], col[1], col[2]); doc.setLineWidth(wd); a.forEach((q, i) => { const n = a[(i + 1) % a.length]; doc.line(X(q[0]), Y(q[1]), X(n[0]), Y(n[1])); }); };
      polyD(G.poly, [43, 47, 51], 0.45);
      G.outdoor.forEach((r) => polyD(r.pts, [138, 143, 152], 0.2));
      G.polys.forEach((q) => polyD(q, [74, 80, 88], 0.35));
      doc.setDrawColor(28, 126, 214); doc.setLineWidth(0.7); doc.line(X(G.gate[0]), Y(G.gate[1]), X(G.end[0]), Y(G.end[1]));
      if (G.store) { const b = G.store.b; doc.setDrawColor(176, 101, 0); doc.setLineWidth(0.5); doc.rect(X(b.x0), Y(b.y0), (b.x1 - b.x0) * sc, (b.y1 - b.y0) * sc); doc.setFontSize(7); doc.setTextColor(138, 75, 0); doc.text(lt('sandėliavimas'), X(b.x0), Y(b.y0) - 1); }
      doc.setDrawColor(112, 72, 232); doc.setLineWidth(0.3); if (doc.circle) doc.circle(X(G.crane.at[0]), Y(G.crane.at[1]), G.crane.reach * 100 * sc); doc.rect(X(G.crane.at[0] - 300), Y(G.crane.at[1] - 300), 600 * sc, 600 * sc);
      doc.setFontSize(7); doc.setTextColor(95, 61, 196); doc.text(lt('kranas'), X(G.crane.at[0]) + 2, Y(G.crane.at[1]) - 2); doc.setTextColor(24, 100, 171); doc.text(lt('sunkvežimis'), X(G.gate[0]) + 2, Y(G.gate[1]) - 1.5);
      doc.setTextColor(93, 101, 115); doc.text(lt('gatvė') + ': ' + lt(({ S: 'pietų', N: 'šiaurės', E: 'rytų', W: 'vakarų' })[G.street.side] + ' pusė'), ox, oy + bh + 4); ink(); doc.text(lt('namas'), X((G.hb.x0 + G.hb.x1) / 2), Y((G.hb.y0 + G.hb.y1) / 2), { align: 'center' });
      doc.setDrawColor(43, 47, 51); doc.setLineWidth(0.4); doc.line(ox + bw - 30, oy + bh + 3, ox + bw - 30 + 500 * sc, oy + bh + 3); doc.setFontSize(6.5); doc.text('5 m', ox + bw - 30, oy + bh + 6);
      let yy = 44; const tx = M + 140, tw = W - M - tx;
      G.checks.forEach((c) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(8.2); ink(); doc.text(lt(c.name) + ' – ' + lt(c.ok === true ? 'tinka' : c.ok === false ? 'netinka' : 'patikrinti vietoje'), tx, yy); yy += 4; doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); mut(); doc.splitTextToSize(lt(c.text), tw).forEach((ln) => { doc.text(ln, tx, yy); yy += 3.7; }); yy += 2.5; });
    }
    return pages;
  }
  async function supplyPdf(p) {
    const L = N._pdfLib;
    if (!L || !L.loadPdf) return null;
    await L.loadPdf();
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii || ((x) => x);
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L.uni || ((x) => x); } catch (e) { /* be šrifto – lotyniškos raidės */ }
    const setFont = doc.setFont.bind(doc), addPage = doc.addPage.bind(doc);
    doc.setFont = (f, st, w) => setFont(f === 'helvetica' ? FN : f, st, w);
    let first = true;
    doc.addPage = () => { if (first) { first = false; return doc; } return addPage('a4', 'landscape'); };
    const n = supplyPdfPages(doc, p, lt), total = doc.getNumberOfPages(), today = dstr(new Date());
    for (let i = 1; i <= total; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(93, 101, 115); doc.text(lt((p.name || 'Mano namas') + ' · ' + N.Statyb.tr('tiekimo grafikas') + ' · ' + today), 14, 204); doc.text(i + ' / ' + total, 283, 204, { align: 'right' }); }
    supplyPdf.last = { pages: total, sections: n };
    return doc.output('blob');
  }
  Object.assign(S, { supply, supplySet, siteLogistics, siteSvg, storeMove, storeRotate, storeReset, supplyCSV, supplyPdfPages, supplyPdf, SUPPLY_ITEMS: ITEMS, SUPPLY_SITE: SITE });

  /* ---------- skirtukas „Tiekimas“ ---------- */
  if (S.tab) S.tab({ id: 'sup', name: 'Tiekimas', html(p) {
    const Q = supply(p);
    if (!Q) return '<p class="mu">Tiekimo grafiko sudaryti nepavyko – nėra statybų grafiko duomenų.</p>';
    const G = siteLogistics(p);
    let h = `<p class="mu">Ką ir kada užsakyti kiekvienam statybos etapui, kad medžiagos būtų aikštelėje prieš darbus, ir kur jas iškrauti: sandėliavimo vieta, sunkvežimio privažiavimas ir krano vieta sklypo plane.</p>
      <div class="st-pre" data-sup-note><span class="st-flag">neperžiūrėta specialisto – tik pagalbinė priemonė</span> <b>Pristatymo terminai – tipiniai, nepatikrinti.</b> Prieš užsakydami gaukite tiekėjo patvirtintą terminą ir įrašykite jį lentelėje – eilutė bus pažymėta „jūsų įrašas“. Sandėliavimo, privažiavimo ir krano vietos – siūlymas pagal sklypo planą; tikslinkite vietoje su rangovu.</div>
      <div class="st-act"><button type="button" class="btn sm" data-sx="supPdf">Atsisiųsti PDF</button><button type="button" class="btn sm" data-sx="supCsv">Tiekimo grafikas (CSV)</button><span class="mu" data-sup-sum>${Q.n} užsakymai · medžiagų už ${esc(eur(Q.total))} · nepatikrintų terminų: ${Q.unchecked}</span></div>
      <h3>1. Kada užsakyti ir kada pristatyti</h3>
      <table data-sup-t><thead><tr><th>Užsakyti iki</th><th>Pristatyti</th><th>Etapas</th><th>Ką užsakyti</th><th class="n">Pristatymo terminas, d.</th><th>Patikrinta</th><th class="n">Vertė</th></tr></thead><tbody>${Q.rows.map((r) => `<tr data-sup="${esc(r.key)}"><td><b>${esc(r.order)}</b>${r.early ? ' <span class="st-flag bad" title="Užsakyti reikėtų dar prieš statybų pradžią">prieš statybų pradžią</span>' : ''}</td><td>${esc(r.delivery)}</td><td>${esc(r.step)}</td><td>${esc(r.name)}<br><span class="mu">${esc(r.lines.slice(0, 5).join(', '))}${r.lines.length > 5 ? ' …' : ''}${r.pallets ? ' · ' + r.pallets + ' padėklai' : ''}</span></td><td class="n"><input type="text" inputmode="numeric" data-sx="supLead" data-key="${esc(r.key)}" value="${r.lead}" aria-label="Pristatymo terminas, d." style="width:56px;text-align:right"></td><td>${r.checked ? '<span class="st-flag ok">jūsų įrašas</span>' : '<span class="st-flag" data-sup-unchecked>patikrinta: ne</span>'}<br><span class="mu">${esc(r.src)}${r.own ? ' (tipinis ' + r.baseDays + ' d.)' : ''}</span></td><td class="n">${esc(eur(r.value))}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="6"><b>Iš viso</b></td><td class="n" style="white-space:nowrap"><b>${esc(eur(Q.total))}</b></td></tr></tfoot></table>
      <p class="mu">Pristatoma likus ${Q.buf} darbo d. iki darbų; užsakyti iki = pristatymo diena − pristatymo terminas (kalendorinės dienos). Etapų datos – iš statybų grafiko, tiekėjų grupės ir etapo terminai – iš pirkimų ir užsakymų sąrašų (skiltis „Statyti“). Norėdami grąžinti tipinį terminą – ištrinkite reikšmę.</p>`;
    if (G) {
      h += `<h3>2. Statybvietė: sandėliavimas, privažiavimas, kranas</h3><div style="display:grid;grid-template-columns:minmax(300px,1.2fr) 1fr;gap:16px;align-items:start"><div>${siteSvg(G)}
        <div class="st-act" data-sup-move><span class="mu">Sandėliavimo vieta:</span><button type="button" class="btn sm" data-sx="supMove" data-d="-100,0" aria-label="Perkelti į vakarus 1 m">←</button><button type="button" class="btn sm" data-sx="supMove" data-d="0,-100" aria-label="Perkelti į šiaurę 1 m">↑</button><button type="button" class="btn sm" data-sx="supMove" data-d="0,100" aria-label="Perkelti į pietus 1 m">↓</button><button type="button" class="btn sm" data-sx="supMove" data-d="100,0" aria-label="Perkelti į rytus 1 m">→</button><button type="button" class="btn sm" data-sx="supRot">Pasukti</button>${G.store && !G.store.auto ? '<button type="button" class="btn sm" data-sx="supReset">Grąžinti siūlomą</button>' : ''}</div></div>
        <table data-sup-site><tbody>${G.checks.map((c) => `<tr data-sup-c="${c.id}"><td><b>${esc(c.name)}</b><br>${c.ok === true ? '<span class="st-flag ok">tinka</span>' : c.ok === false ? '<span class="st-flag bad">netinka</span>' : '<span class="st-flag">patikrinti vietoje</span>'}</td><td>${esc(c.text)}</td></tr>`).join('')}</tbody></table></div>
        <p class="mu">Oranžinė – sandėliavimas, mėlyna – sunkvežimio privažiavimas (juosta ${fn(SITE.truckW, 1)} m), violetinė – krano vieta ir siekis iki tolimiausio namo kampo. Schema – orientacinė; kelio laikomoji galia, oro linijos ir požeminiai tinklai plane nematyti.</p>`;
    }
    return h;
  }, act(el, app, ev) {
    const a = el.dataset.sx, p = app.p, base = (app.fileBase ? app.fileBase() : (p.name || 'namas')).replace(/\s+/g, ' '), dl = S.download || (() => {});
    if (a === 'supLead') { if (ev !== 'change') return null; supplySet(p, el.dataset.key, el.value); return true; }
    if (a === 'supMove') { if (ev !== 'click') return null; const d = String(el.dataset.d || '0,0').split(',').map(Number); storeMove(p, d[0] || 0, d[1] || 0); return true; }
    if (a === 'supRot') { if (ev !== 'click') return null; storeRotate(p); return true; }
    if (a === 'supReset') { if (ev !== 'click') return null; storeReset(p); return true; }
    if (a === 'supCsv') dl(base + ' – ' + S.tr('tiekimo grafikas.csv'), supplyCSV(p), 'text/csv;charset=utf-8');
    if (a === 'supPdf') { el.disabled = true; el.textContent = S.tr('Kuriamas PDF…'); supplyPdf(p).then((b) => { if (b) dl(base + ' – ' + S.tr('tiekimo grafikas.pdf'), b, 'application/pdf'); }).catch((e) => { if (N.reportError) N.reportError('statyb.sup.pdf', e); }).then(() => { el.disabled = false; el.textContent = S.tr('Atsisiųsti PDF'); }); }
    return null;
  } });
})(typeof window !== 'undefined' ? window : globalThis);
