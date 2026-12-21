/* STATYB: statybininko lango skirtukas „Laikantys elementai“ (docs/komanda/statybininkas.md).
   NESKAIČIUOJA konstrukcijų – rodo ir leidžia redaguoti tai, ką jau turi branduolys: N.Core.Structure (perdangų laukai, tarpatramiai, sijos, kolonos,
   didelių angų sąramos, pasiūlymai su kaina) ir N.Struct.check (sąramų atramos, sienų poslinkis, inžinerijos kirtimai). Redagavimas – tie patys projekto
   laukai: p.exterior.slabType, aukšto perdangos storis (p.levels[].slab), p.supports (sijos, kolonos), p.wallProps[].bearing (per pasiūlymus).
   SVARBU: tai PRELIMINARI patikra pagal tipines lenteles. Kiekviena eilutė turi būseną: „preliminariai tinka“ arba „reikia konstruktoriaus skaičiavimo“
   (visur, kur programa negali garantuoti: sijos, kolonos, plieninės sąramos, tarpatramis arti ribos ar virš jos, nenurodyta klojimo kryptis, medinė perdanga).
   Niekas čia nėra konstrukcinis sprendimas – jį priima ir pasirašo atestuotas konstruktorius.
   API: N.Statyb.bearing(p) → { slabs[], beams[], cols[], lintels{}, walls[], findings[], needEng }. */
(function () {
  const N = (window.N = window.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.tab) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 1 : d).replace('.', N.Statyb.dc));
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  const vis = (s) => String(s || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: ');
  const ENG = 'reikia konstruktoriaus skaičiavimo', OKT = 'preliminariai tinka';
  const lvName = (li) => (N.levelName ? N.levelName(li) : li + ' aukštas');
  const KIND = { mid: 'Perdanga virš', top: 'Lubų perdanga (po stogu) virš', roof: 'Plokščio stogo plokštė virš' };
  const RU = () => N.STRUCT_RULES || {};
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  function bearing(p) {
    const CS = N.Core && N.Core.Structure;
    if (!CS) return null;
    const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
    const D = safe(() => CS.derive(p), { slabs: [], supports: [] });
    const finds = safe(() => (N.Struct ? N.Struct.check(p) : CS.findings(p)), []);
    const fin = (RU().slab || {}).finishMm || 80;
    const slabs = (D.slabs || []).map((s) => {
      const dir = finds.some((f) => f.code === 'str-dir' && f.level === s.li), over = !s.ok || finds.some((f) => f.code === 'str-span' && f.level === s.li);
      const near = s.limit > 0 && s.maxSpan > 0.85 * s.limit, timber = s.code === 'PER-02';
      const why = over ? 'tarpatramis viršija lentelės ribą' : near ? 'tarpatramis arti ribos (> 85 %)' : timber ? 'medinės sijos – įlinkis ir virpesiai' : dir ? 'klojimo kryptis nenurodyta' : '';
      return { id: s.id, li: s.li, kind: s.kind, name: `${KIND[s.kind] || 'Perdanga virš'} ${lvName(s.li).toLowerCase()}`, code: s.code, row: s.row, tMm: s.tMm, slabCm: (N.getLevel(p, s.li) || {}).slab, limit: s.limit, maxSpan: s.maxSpan, area: s.area, ok: !over, eng: !!why, why,
        opts: ((RU().slab || {}).rows || []).filter((r) => r.type === s.code).map((r) => ({ tMm: r.tMm, cm: (r.tMm + fin) / 10, max: r.maxSpanCm })) };
    });
    const sup = (p.supports || []);
    const beams = sup.filter((x) => x.kind === 'beam').map((x) => { const r = safe(() => CS.beamRow(x), null) || {}, L = dist(x.a, x.b); return { id: x.id, li: x.level, name: r.name || x.product, product: x.product, len: L / 100, clear: x.clear ? x.clear / 100 : null, max: r.maxSpanCm ? r.maxSpanCm / 100 : null, cols: sup.filter((c) => c.kind === 'column' && c.beam === x.id).length, src: vis(r.src), eng: true, why: 'sijos skerspjūvis parinktas iš tipinės lentelės', ok: !r.maxSpanCm || !x.clear || x.clear / Math.max(1, (sup.filter((c) => c.kind === 'column' && c.beam === x.id).length + 1)) <= r.maxSpanCm + 1 }; });
    const cols = sup.filter((x) => x.kind === 'column').map((x) => { const r = safe(() => CS.colRow(x), null) || {}; return { id: x.id, li: x.level, name: r.name || x.product, product: x.product, x: x.x, y: x.y, beam: x.beam, src: vis(r.src), eng: true, why: 'kolona, padinis pamatas ir mazgai' }; });
    // sąramos: visos angos laikančiose sienose (surenkamos sąramos, atramos ilgis pagal lentelę) ir didelės angos su plienine sija
    const big = safe(() => CS.bigOpenings(p), []);
    const bigIds = new Set(big.map((q) => q.o && q.o.id));
    let nOpen = 0, wMax = 0;
    (p.levels || []).forEach((l) => { const li = l.idx != null ? l.idx : l.level; const g = safe(() => N.levelGeom(p, li), null); if (!g) return; (g.openings || []).forEach((x) => { if (!x.wall || x.wall.kind === 'fence' || !N.isBearingWall(x.wall)) return; const o = x.o || x; if (bigIds.has(o.id)) return; nOpen++; wMax = Math.max(wMax, +o.w || 0); }); });
    const lintF = finds.filter((f) => /^str-lintel/.test(f.code || ''));
    const lintels = { n: nOpen, wMax, need: N.Struct && N.Struct.needBearing ? N.Struct.needBearing(wMax || 100) : null, findings: lintF.length,
      big: big.map((q) => ({ id: q.o.id, li: q.li, w: q.o.w, L: q.L / 100, product: (q.own || q.heb || {}).id || null, ok: q.lintOk !== false, eng: true, why: 'plieninė sąrama – parinkta pagal apkrovos įvertinimą' })) };
    const walls = [];
    (p.levels || []).forEach((l) => { const li = l.idx != null ? l.idx : l.level; const g = safe(() => N.levelGeom(p, li), null); if (!g || !(g.walls || []).length) return; let e = 0, i = 0, n = 0; g.walls.forEach((w) => { if (w.kind === 'fence' || !N.isBearingWall(w)) return; const L = dist(w.a, w.b) / 100; if (w.ext) e += L; else { i += L; n++; } }); walls.push({ li, ext: e, int: i, nInt: n }); });
    const findings = finds.map((f, i) => ({ i, code: f.code, title: f.title, text: vis(f.text), fix: vis(f.fix), level: f.level, span: !!f.bay, raw: f }));
    const needEng = slabs.some((s) => s.eng) || beams.length > 0 || cols.length > 0 || lintels.big.length > 0 || findings.length > 0;
    return { slabs, beams, cols, lintels, walls, findings, needEng, slabType: (p.exterior || {}).slabType || 'PER-01' };
  }
  S.bearing = bearing;

  const flag = (x) => (x.ok === false ? `<span class="st-flag bad" title="${esc(x.why || '')}">netinka pagal lentelę – ${ENG}</span>` : x.eng ? `<span class="st-flag" title="${esc(x.why || '')}">${ENG}</span>` : `<span class="st-flag ok">${OKT}</span>`);
  let lastFinds = [];
  function html(p) {
    const B = bearing(p);
    if (!B) return '<p class="mu">Konstrukcijų modelis neįkeltas.</p>';
    lastFinds = B.findings;
    const CS = N.Core.Structure;
    let h = `<div class="st-pre"><b>Preliminari patikra – ne konstrukcinis skaičiavimas.</b> Tarpatramiai, sijos, kolonos ir sąramos tikrinami pagal tipines lenteles ir supaprastintas apkrovas. Laikančias konstrukcijas (pamatus, perdangas, sijas, kolonas, sąramas, stogo konstrukciją) skaičiuoja ir sprendimą priima atestuotas konstruktorius.${B.needEng ? ` Šiame projekte yra eilučių su žyma „${ENG}“.` : ''}</div>
      <h3>Perdangos</h3><label class="f" style="max-width:420px">Perdangos tipas (visam namui)<select data-sx="slabType">${Object.entries(N.SLABS || {}).map(([k, v]) => `<option value="${k}"${k === B.slabType ? ' selected' : ''}>${esc(v)}${k === 'PER-01' ? ' (kanalinės plokštės)' : k === 'PER-02' ? ' (sijos C24)' : ''}</option>`).join('')}</select></label>
      <table data-bear="slabs"><thead><tr><th>Perdanga</th><th>Storis (su grindų sluoksniu)</th><th class="n">Didžiausias tarpatramis</th><th class="n">Lentelės riba</th><th>Būsena</th></tr></thead><tbody>${B.slabs.map((s) => `<tr data-slab="${esc(s.id)}"><td>${esc(s.name)}<br><span class="mu">${esc(s.row || '')}, ${fn(s.area, 1)} m²</span></td>
        <td><select data-sx="slabT" data-li="${s.li}" aria-label="Perdangos storis" style="max-width:none;width:auto">${s.opts.map((o) => `<option value="${o.cm}"${Math.abs(o.tMm - s.tMm) < 1 ? ' selected' : ''}>${fn(o.tMm, 0)} mm konstrukcija (${fn(o.cm, 1)} cm) – iki ${fn(o.max / 100, 1)} m</option>`).join('')}${s.opts.some((o) => Math.abs(o.tMm - s.tMm) < 1) ? '' : `<option selected value="${s.slabCm}">${fn(s.tMm, 0)} mm (nestandartinis)</option>`}</select></td>
        <td class="n">${fn(s.maxSpan / 100, 1)} m</td><td class="n">≤ ${fn(s.limit / 100, 1)} m</td><td>${flag(s)}${s.why ? `<br><span class="mu">${esc(s.why)}</span>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="mu">Perdangų nėra.</td></tr>'}</tbody></table>
      <h3>Sijos ir kolonos</h3>`;
    if (!B.beams.length && !B.cols.length) h += '<p class="mu">Sijų ir kolonų nėra – perdangos remiasi į laikančias sienas. Siją ar koloną galima pridėti plane (įrankiai „Sija“, „Kolona“) arba pasirinkus pasiūlymą prie radinio žemiau.</p>';
    else h += `<table data-bear="sup"><thead><tr><th>Elementas</th><th>Vieta</th><th class="n">Ilgis</th><th class="n">Tipinis tarpatramis</th><th>Būsena</th><th></th></tr></thead><tbody>${B.beams.map((b) => `<tr data-sup="${esc(b.id)}"><td>${esc(b.name)}</td><td>${esc(lvName(b.li))}</td><td class="n">${fn(b.len, 2)} m${b.cols ? `<br><span class="mu">kolonų ${b.cols}</span>` : ''}</td><td class="n">${b.max ? '≤ ' + fn(b.max, 1) + ' m' : '—'}</td><td>${flag(b)}</td><td><button type="button" class="btn sm" data-sx="delSup" data-id="${esc(b.id)}">Šalinti</button></td></tr>`).join('')}${B.cols.map((c) => `<tr data-sup="${esc(c.id)}"><td>${esc(c.name)}</td><td>${esc(lvName(c.li))}</td><td class="n">—</td><td class="n">—</td><td>${flag(c)}</td><td><button type="button" class="btn sm" data-sx="delSup" data-id="${esc(c.id)}">Šalinti</button></td></tr>`).join('')}</tbody></table>`;
    h += `<h3>Sąramos</h3><table data-bear="lintels"><thead><tr><th>Anga</th><th class="n">Plotis</th><th>Sąrama</th><th>Būsena</th></tr></thead><tbody>
      <tr><td>Angos laikančiose sienose (langai, durys): ${B.lintels.n}</td><td class="n">iki ${fn(B.lintels.wMax / 100, 2)} m</td><td>surenkamos sąramos; atrama kiekvienoje pusėje ≥ ${B.lintels.need != null ? fn(B.lintels.need, 0) + ' cm' : '—'}</td><td>${flag({ eng: B.lintels.findings > 0 || B.lintels.wMax > 250, ok: B.lintels.findings ? false : undefined, why: B.lintels.findings ? 'nepakanka atramos (žr. radinius)' : 'plati anga' })}</td></tr>
      ${B.lintels.big.map((q) => `<tr data-big="${esc(q.id)}"><td>Didelė anga, ${esc(lvName(q.li))}</td><td class="n">${fn(q.w / 100, 2)} m</td><td>plieninė sija ${esc(q.product || '—')}, L = ${fn(q.L, 2)} m</td><td>${flag(q)}</td></tr>`).join('')}</tbody></table>
      <h3>Laikančios sienos</h3><table data-bear="walls"><thead><tr><th>Aukštas</th><th class="n">Išorinės, m</th><th class="n">Vidinės laikančios, m</th><th class="n">Vidinių laikančių</th></tr></thead><tbody>${B.walls.map((w) => `<tr><td>${esc(lvName(w.li))}</td><td class="n">${fn(w.ext, 1)}</td><td class="n">${fn(w.int, 1)}</td><td class="n">${w.nInt}</td></tr>`).join('')}</tbody></table>
      <p class="mu">Sieną laikančia arba nelaikančia galima pažymėti plane (pažymėjus sieną – „Laikanti siena“).</p>
      <h3>Radiniai (${B.findings.length})</h3>`;
    if (!B.findings.length) h += `<p class="ok" data-bear="nofind">Preliminari patikra radinių nerado. Tai nepakeičia konstruktoriaus skaičiavimo.</p>`;
    else h += `<ul data-bear="finds">${B.findings.map((f) => {
      let props = [];
      if (f.span && CS.proposals) { try { props = CS.proposals(p, f.raw) || []; } catch (e) { props = []; } }
      return `<li><b>${esc(f.title)}</b> <span class="st-flag">${ENG}</span><br><span class="mu">${esc(f.text)}</span>${f.fix ? `<br><span class="mu">${esc(f.fix)}</span>` : ''}
        <div class="st-act"><button type="button" class="btn sm" data-sx="focus" data-i="${f.i}">Rodyti plane</button>${props.map((q, j) => `<button type="button" class="btn sm" data-sx="prop" data-i="${f.i}" data-j="${j}" title="Preliminarus pasiūlymas – tikrina konstruktorius">${esc(q.label || 'Pasiūlymas')}</button>`).join('')}</div></li>`;
    }).join('')}</ul>`;
    return h;
  }
  function act(el, app, ev) {
    const a = el.dataset.sx, p = app.p, CS = N.Core.Structure;
    if (a === 'slabType') { if (ev !== 'change') return null; p.exterior = Object.assign({}, p.exterior, { slabType: el.value }); return true; }
    if (a === 'slabT') { if (ev !== 'change') return null; const L = N.getLevel(p, +el.dataset.li), v = parseFloat(el.value); if (!L || !(v > 0)) return 'paint'; L.slab = v; return true; }
    if (a === 'delSup') { if (N.Span && N.Span.removeSupport) { N.Span.removeSupport(app, el.dataset.id); return 'paint'; } p.supports = (p.supports || []).filter((x) => x.id !== el.dataset.id && x.beam !== el.dataset.id); return true; }
    const f = lastFinds[+el.dataset.i];
    if (!f) return null;
    if (a === 'focus') { setTimeout(() => { try { (N.Span && N.Span.focus ? N.Span.focus : N.Struct.focus)(app, f.raw); } catch (e) { /* vieta neprivaloma */ } }, 0); return 'close'; }
    if (a === 'prop') { let props = []; try { props = CS.proposals(p, f.raw) || []; } catch (e) { props = []; } const q = props[+el.dataset.j]; if (!q) return 'paint'; CS.applyOps(p, q.ops); return true; }
    return null;
  }
  S.tab({ id: 'bear', name: 'Laikantys elementai', html, act });
})();
