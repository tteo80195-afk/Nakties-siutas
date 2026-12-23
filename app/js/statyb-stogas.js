/* STATYB: stogo konstrukcija statybininkui – gegnės (skerspjūvis, žingsnis, ilgis, kiekiai vnt. ir m³), grebėstai, sniego prielaida ir stogo U su gegnių įtaka
   (docs/komanda/statybininkas.md). Konstrukcijos NESKAIČIUOJA: gegnės – N.RoofGeo.structure(p) (roofgeo.js, IŠORĖ: lentelė pagal tarpatramį ir žingsnį,
   kiekviena gegnė kiekviename šlaite), tarpatramio radiniai – N.Struct.check (str-rafter), sniego apkrovos prielaida – N.STRUCT_RULES.loads (P).
   Redaguojama: gegnių žingsnis (p.roof.rafterStep – tas pats laukas kaip skiltyje „Išorė“) ir, statybininko pasirinkimu, medienos dalis stogo šiltinimo
   sluoksnyje (frac / fracT – N.Statyb.calc jungtinis metodas), kad U ir energijos skaičiavimas įvertintų gegnes.
   Santvarų programa nemodeliuoja – tai parašoma. Viskas preliminaru: „reikia konstruktoriaus skaičiavimo“.
   API: N.Statyb.roofStruct(p) → { flat, step, steps, sec, n, len, lenMax, m3, m3All, hips, valleys, battens, counter, membrane, faces[], snow, frac, uHom, uRaf, applied, findings[] },
        N.Statyb.roofRaftersToU(p, on). */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.calc) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 2 : d).replace('.', N.Statyb.dc));
  const vis = (s) => String(s || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: ');
  const ENG = 'reikia konstruktoriaus skaičiavimo';

  /** Stogo sluoksniai su gegnėmis: pagrindinio šiltinimo sluoksnyje medienos dalis b / žingsnis per gegnės aukštį h (jei šiltinimas storesnis – likusi dalis ištisinė). */
  function withRafters(layers, sec, stepCm) {
    return layers.map((l) => { if (!l.main) return Object.assign({}, l); const o = Object.assign({}, l, { frac: sec.b / (stepCm * 10), m2: 'mediena' }); if (sec.h < +l.t) o.fracT = sec.h; else delete o.fracT; return o; });
  }
  function roofStruct(p) {
    const RG = N.RoofGeo;
    if (!RG || !RG.structure) return null;
    let st;
    try { st = RG.structure(p); } catch (e) { return null; }
    const R0 = (st.roofs || [])[0], flat = !R0 || !st.total.n;
    const g = S.get(p, 'roof'), uHom = S.calc(g.layers.map((l) => { const o = Object.assign({}, l); delete o.frac; delete o.fracT; return o; }), 'roof').U, uNow = S.calc(g.layers, 'roof').U;
    const LD = (N.STRUCT_RULES || {}).loads || {}, PR = LD.pitchedRoof || {};
    const snow = { s: PR.snow != null ? PR.snow : null, sk: 1.6, mu: 0.8, g: PR.gSlope != null ? PR.gSlope : null, src: vis(LD.src || '') };
    if (flat) return { flat: true, step: st.step, n: 0, snow, uHom, uNow, findings: [] };
    const all = [];
    (st.roofs || []).forEach((r) => (r.faces || []).forEach((f) => (f.rafters || []).forEach((q) => all.push(q.len))));
    const faces = [];
    (st.roofs || []).forEach((r) => (r.faces || []).forEach((f) => { const ls = (f.rafters || []).map((q) => q.len); if (ls.length) faces.push({ roof: r.label || r.id, pitch: f.pitch, n: f.n, lenMax: Math.max(...ls) / 100, lenMin: Math.min(...ls) / 100, len: f.len / 100 }); }));
    const sec = R0.sec, main = g.layers.find((l) => l.main), frac = sec.b / (st.step * 10);
    const uRaf = main ? S.calc(withRafters(g.layers.map((l) => { const o = Object.assign({}, l); delete o.frac; delete o.fracT; return o; }), sec, st.step), 'roof').U : null;
    let finds = [];
    try { finds = (N.Struct ? N.Struct.check(p) : []).filter((f) => f.code === 'str-rafter').map((f) => ({ title: f.title, text: vis(f.text), fix: vis(f.fix) })); } catch (e) { finds = []; }
    return { flat: false, step: st.step, steps: RG.RAFTER_STEPS || [60, 70, 80, 90], sec: { b: sec.b, h: sec.h, name: sec.name }, hsec: R0.hsec ? { b: R0.hsec.b, h: R0.hsec.h, name: R0.hsec.name } : null, spanMax: R0.spanMax / 100, support: !!sec.support,
      n: st.total.n, len: st.total.len, lenMax: all.length ? Math.max(...all) / 100 : 0, m3: (st.roofs || []).reduce((s, r) => s + r.rafters.m3, 0), m3All: st.total.m3,
      hips: { n: st.total.hips, len: (st.roofs || []).reduce((s, r) => s + r.hips.len, 0), m3: (st.roofs || []).reduce((s, r) => s + r.hips.m3, 0) }, valleys: { n: st.total.valleys, len: (st.roofs || []).reduce((s, r) => s + r.valleys.len, 0), m3: (st.roofs || []).reduce((s, r) => s + r.valleys.m3, 0) },
      battens: st.total.battens, counter: st.total.counter, membrane: st.total.membrane, area: (st.roofs || []).reduce((s, r) => s + (r.area || 0), 0), purlins: +(p.roof || {}).purlins || 0, faces, snow, frac, uHom, uRaf, uNow,
      applied: !!(main && +main.frac > 0), appliedFrac: main ? +main.frac || 0 : 0, mainT: main ? +main.t : null, findings: finds, roofs: (st.roofs || []).length };
  }
  /** Įrašo (arba nuima) gegnių medienos dalį stogo šiltinimo sluoksnyje – U ir energijos skaičiavimas tada vertina gegnes. Storis ir sąmata nesikeičia. */
  function roofRaftersToU(p, on) {
    const R = roofStruct(p);
    if (!R || R.flat) return false;
    const g = S.get(p, 'roof');
    const ls = on ? withRafters(g.layers, R.sec, R.step) : g.layers.map((l) => { const o = Object.assign({}, l); if (o.main) { delete o.frac; delete o.fracT; delete o.m2; } return o; });
    S.set(p, 'roof', ls, g.preset);
    return true;
  }
  S.roofStruct = roofStruct;
  S.roofRaftersToU = roofRaftersToU;

  S.kindExtra.roof = {
    html(p) {
      const R = roofStruct(p);
      if (!R) return '';
      let h = '<h3>Stogo konstrukcija</h3>';
      const snowTxt = R.snow.s != null ? `<p class="mu" data-snow><span class="st-flag">prielaida</span> Sniego apkrova: s = μ1 · sk = ${fn(R.snow.mu, 1)} × ${fn(R.snow.sk, 1)} = <b>${fn(R.snow.s, 2)} kN/m²</b> plano (LST EN 1991-1-3; sk = 1,6 kN/m² ir μ1 = 0,8 – programos prielaida, tikslinti pagal statybos vietos sniego apkrovos rajoną nacionaliniame priede ir stogo nuolydį); stogo savasis svoris ${fn(R.snow.g, 1)} kN/m² šlaito. ${esc(R.snow.src)}</p>` : '';
      if (R.flat) return h + `<p class="mu">Stogas plokščias – laikančioji konstrukcija yra perdanga (žr. skirtuką „Laikantys elementai“), gegnių nėra.</p>${snowTxt}`;
      h += `<div class="st-pre"><b>Preliminaru – ${ENG}.</b> Gegnių skerspjūvis parenkamas iš tipinės lentelės pagal horizontalų tarpatramį ir žingsnį; mazgus, gulekšnius, sąvaržas ir tvirtinimą skaičiuoja konstruktorius. Santvarų programa nemodeliuoja – jas projektuoja gamintojas.</div>
        <label class="f" style="max-width:320px">Gegnių žingsnis, cm<select data-kx="step">${R.steps.map((x) => `<option value="${x}"${x === R.step ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
        <table data-roofst><thead><tr><th>Elementas</th><th>Skerspjūvis, mm</th><th class="n">Kiekis</th><th class="n">Ilgis</th><th class="n">Tūris</th><th>Pastaba</th></tr></thead><tbody>
        <tr data-rs="raf"><td>Gegnės C24</td><td>${esc(R.sec.name)}</td><td class="n">${R.n} vnt</td><td class="n">${fn(R.len, 1)} m<br><span class="mu">ilgiausia ${fn(R.lenMax, 2)} m</span></td><td class="n">${fn(R.m3, 2)} m³</td><td class="mu">kas ${R.step} cm; horizontalus tarpatramis iki ${fn(R.spanMax, 2)} m${R.purlins ? `; tarpinių gulekšnių ${R.purlins}` : ''} <span class="st-flag${R.support || R.findings.length ? ' bad' : ''}">${R.support || R.findings.length ? 'tarpatramis per didelis – ' : ''}${ENG}</span></td></tr>
        ${R.hips.n ? `<tr data-rs="hip"><td>Briaunų gegnės</td><td>${esc(R.hsec ? R.hsec.name : '')}</td><td class="n">${R.hips.n} vnt</td><td class="n">${fn(R.hips.len, 1)} m</td><td class="n">${fn(R.hips.m3, 2)} m³</td><td class="mu"><span class="st-flag">${ENG}</span></td></tr>` : ''}
        ${R.valleys.n ? `<tr data-rs="val"><td>Slėnių gegnės</td><td>${esc(R.hsec ? R.hsec.name : '')}</td><td class="n">${R.valleys.n} vnt</td><td class="n">${fn(R.valleys.len, 1)} m</td><td class="n">${fn(R.valleys.m3, 2)} m³</td><td class="mu"><span class="st-flag">${ENG}</span></td></tr>` : ''}
        <tr data-rs="tot"><td><b>Stogo mediena iš viso</b></td><td></td><td class="n"></td><td class="n"></td><td class="n"><b>${fn(R.m3All, 2)} m³</b></td><td class="mu">sąmatoje – eilutė STK-01</td></tr>
        <tr data-rs="cnt"><td>Kontrlotos (ant gegnių)</td><td>25×50</td><td class="n"></td><td class="n">${fn(R.counter, 0)} m</td><td class="n"></td><td class="mu">vėdinamam tarpui</td></tr>
        <tr data-rs="bat"><td>Grebėstai</td><td></td><td class="n"></td><td class="n">${fn(R.battens, 0)} m</td><td class="n"></td><td class="mu">pagal dangos žingsnį</td></tr>
        <tr data-rs="mem"><td>Difuzinė plėvelė</td><td></td><td class="n">${fn(R.membrane, 0)} m²</td><td class="n"></td><td class="n"></td><td class="mu">šlaitų plotas ${fn(R.area, 1)} m² su užlaidomis</td></tr></tbody></table>
        <details><summary>Gegnės pagal šlaitus (${R.faces.length})</summary><table data-roofst-faces><thead><tr><th>Šlaitas</th><th class="n">Nuolydis</th><th class="n">Gegnių</th><th class="n">Ilgis nuo–iki, m</th><th class="n">Iš viso, m</th></tr></thead><tbody>${R.faces.map((f, i) => `<tr><td>${i + 1}. ${esc(f.roof)}</td><td class="n">${fn(f.pitch, 0)}°</td><td class="n">${f.n}</td><td class="n">${fn(f.lenMin, 2)}–${fn(f.lenMax, 2)}</td><td class="n">${fn(f.len, 1)}</td></tr>`).join('')}</tbody></table></details>
        ${R.findings.map((f) => `<p><b>${esc(f.title)}</b> <span class="st-flag bad">${ENG}</span><br><span class="mu">${esc(f.text)} ${esc(f.fix)}</span></p>`).join('')}
        ${snowTxt}
        ${(() => { try { const LR = S.longRafters ? S.longRafters(p) : null; return LR && S.longHtml ? S.longHtml(LR) : ''; } catch (e) { return ''; } })()}
        <h3>Stogo U su gegnėmis</h3><p class="mu" data-roofu>Be gegnių įtakos (ištisinis šiltinimas): U = <b>${fn(R.uHom, 3)}</b> W/(m²·K). Įvertinus gegnes ${esc(R.sec.name)} kas ${R.step} cm (medienos dalis ${fn(R.frac * 100, 1)} % per ${fn(Math.min(R.sec.h, R.mainT || R.sec.h), 0)} mm šiltinimo storio, jungtinis metodas pagal LST EN ISO 6946): U = <b>${fn(R.uRaf, 3)}</b> W/(m²·K). ${R.applied ? `Sluoksniuose gegnės įvertintos (medienos dalis ${fn(R.appliedFrac * 100, 1)} %) – energijos skaičiavimas naudoja U su gegnėmis.` : 'Dabar energijos skaičiavimas naudoja U be gegnių įtakos (kaip ir paprastoje versijoje).'}</p>
        <div class="st-act"><button type="button" class="btn sm" data-kx="${R.applied ? 'rafOff' : 'rafOn'}">${R.applied ? 'Nebevertinti gegnių U skaičiavime' : 'Įvertinti gegnes U ir energijos skaičiavime'}</button></div>`;
      return h;
    },
    act(el, app, ev) {
      const a = el.dataset.kx, p = app.p;
      if (a === 'step') { if (ev !== 'change') return null; p.roof = Object.assign({}, p.roof, { rafterStep: +el.value }); if (roofStruct(p) && roofStruct(p).applied) roofRaftersToU(p, true); return true; }
      if (a === 'rafOn') { roofRaftersToU(p, true); return true; }
      if (a === 'rafOff') { roofRaftersToU(p, false); return true; }
      return null;
    },
  };
})();
