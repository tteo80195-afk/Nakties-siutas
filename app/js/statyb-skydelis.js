/* STATYB: statybininko versijos langas „Konstrukcijos ir energinė klasė“ (docs/komanda/statybininkas.md).
   Sluoksnių redaktorius (medžiaga, storis mm, λ) sienai, stogui, grindims ant grunto, perdangai ir pamatams su tipiniais sprendimais ir U verte
   (N.Statyb – statyb-konstrukcijos.js) ir preliminarus energinės klasės įvertinimas su sąrašu „ko trūksta“ (statyb-energija.js).
   Matoma TIK statybininko versijoje (klasė builder-only; paprastoje – body.v-simple paslepia). Kiekvienas pakeitimas iškart įrašomas į tą patį projektą
   (A.commit – veikia „Atšaukti“), kaina ir grafikas perskaičiuojami bendra tvarka (KAINOS).
   Įėjimai: meniu „Konstrukcijos: sluoksniai, U vertės, energinė klasė“; skiltyje „Išorė → Konstrukcija“ mygtukas „Sluoksniai ir U vertės“.
   API: N.Statyb.open(app, skirtukas), N.Statyb.html(p, skirtukas). */
(function () {
  const N = (window.N = window.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.calc) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 2 : d).replace('.', N.Statyb.dc));
  const num = (s) => { const v = parseFloat(String(s).replace(',', '.').replace(/[^\d.\-]/g, '')); return isFinite(v) ? v : NaN; };
  const eur = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  let cur = { app: null, tab: 'wall' };
  const BASE_NAME = { wall: 'Siena', roof: 'Stogas', floor: 'Grindys ant grunto', slab: 'Perdanga', found: 'Pamatai', energy: 'Energinė klasė' };
  const extra = (id) => (S._tabs || []).find((x) => x.id === id) || null; // kitų statyb-*.js failų skirtukai (S.tab)
  const tabIds = () => (cur.app && cur.app.p ? S.kindsOf(cur.app.p) : S.ORDER.filter((k) => !S.KINDS[k].when)).concat(['energy'], (S._tabs || []).map((x) => x.id));
  const tabName = (k) => BASE_NAME[k] || (S.KINDS[k] && S.KINDS[k].tab) || (extra(k) || {}).name || k;
  const TABS = { includes: (k) => tabIds().includes(k) };
  const GROUPS = [['mas', 'Mūras'], ['con', 'Betonas'], ['ins', 'Šiltinimas'], ['wood', 'Mediena'], ['board', 'Plokštės'], ['fin', 'Apdaila ir dangos'], ['mem', 'Plėvelės ir izoliacijos'], ['air', 'Oro tarpai'], ['vent', 'Oro tarpai'], ['gr', 'Pagrindas']];
  const CODE_NAME = (c) => (N.STRUCTURES && N.STRUCTURES[c]) || (N.FOUNDATIONS && N.FOUNDATIONS[c]) || (N.SLABS && N.SLABS[c]) || c;

  function css() {
    if (document.getElementById('statyb-css')) return;
    const st = document.createElement('style');
    st.id = 'statyb-css';
    st.textContent = `#dlg:has(.statyb){width:min(1040px,96vw);max-width:96vw;box-sizing:border-box}
.statyb .st-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 12px}
.statyb .st-tabs button{white-space:nowrap;flex:1 1 auto}
.statyb .st-act{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px}
.statyb .st-flag{display:inline-block;padding:1px 7px;border-radius:999px;font-size:11.5px;font-weight:600;background:#fff3cd;color:#7a5200;border:1px solid #e6c976;white-space:nowrap}
.statyb tr.qc-done td:first-child span{color:var(--mut)}.statyb [data-qc-t] td{vertical-align:top}
.statyb .st-flag.ok{background:#e6f4ea;color:#1b6b33;border-color:#a9d6b5}
.statyb .st-flag.bad{background:#fde8e6;color:#a3221a;border-color:#eab0aa}
.statyb details{margin:6px 0}.statyb summary{cursor:pointer}
.statyb pre.st-calc{white-space:pre-wrap;font:12px/1.45 ui-monospace,monospace;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:6px 0}
.statyb .st-wrap{display:grid;grid-template-columns:150px 1fr;gap:14px;align-items:start}
.statyb .st-sec{width:150px;height:auto;border:1px solid var(--line);border-radius:10px;background:var(--paper)}
.statyb table{width:100%;border-collapse:collapse;font-size:13px}
.statyb th{font-weight:600;text-align:left;padding:4px 6px;border-bottom:1px solid var(--line);white-space:nowrap}
.statyb td{padding:3px 6px;border-bottom:1px solid var(--line);vertical-align:middle}
.statyb td.n,.statyb th.n{text-align:right;font-variant-numeric:tabular-nums}
.statyb [data-pay-t] td.n,.statyb [data-pay-m] td.n,.statyb [data-pay-sum] td,.statyb [data-pay-t] td:first-child,.statyb [data-pay-m] td:first-child{white-space:nowrap}
.statyb tr.off td{opacity:.55}
.statyb select,.statyb input[type=text]{font:inherit;border:1px solid var(--line);border-radius:8px;padding:4px 6px;background:var(--card);color:var(--ink)}
.statyb td select{max-width:240px;width:100%}
.statyb td input{width:64px;text-align:right}
.statyb .st-sw{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid rgba(0,0,0,.25);vertical-align:-1px;margin-right:6px}
.statyb .st-ib{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:7px;width:26px;height:26px;cursor:pointer;padding:0}
.statyb .st-ib:disabled{opacity:.35;cursor:default}
.statyb .st-u{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:baseline;margin:12px 0 4px;padding:10px 12px;border-radius:12px;background:var(--paper);border:1px solid var(--line)}
.statyb .st-u b.big{font-size:22px;display:inline!important;margin:0}
.statyb .ok{color:#1b8a3a;font-weight:600}.statyb .no{color:#c62828;font-weight:600}
.statyb .st-cls{display:inline-block;min-width:64px;text-align:center;font:700 26px var(--font-head,inherit);color:#fff;border-radius:10px;padding:6px 12px}
.statyb .st-pre{border:1px dashed var(--line);border-radius:10px;padding:8px 10px;margin:8px 0;font-size:12.5px}
.statyb ul{margin:6px 0 10px 18px;padding:0}.statyb li{margin:3px 0}
.statyb h3{font:600 15px var(--font-head,inherit);margin:14px 0 4px}
@media (max-width:720px){.statyb .st-wrap{grid-template-columns:1fr}.statyb .st-sec{width:110px}.statyb td select{max-width:150px}}`;
    document.head.appendChild(st);
  }

  /** Pjūvio eskizas: sluoksniai masteliu (plėvelės – linija). Siena / pamatai – vertikalios juostos (kairėje vidus), kiti – horizontalios (viršuje vidus; stogui – viršuje išorė). */
  function sectionSvg(rows, kind) {
    const W = 150, H = 190, pad = 14, vert = kind === 'wall' || kind === 'found' || kind === 'base' || kind === 'iwall';
    const vis = rows.filter((r) => r.t > 0 || r.kind === 'mem');
    const tot = vis.reduce((s, r) => s + (r.kind === 'mem' ? 0 : r.t), 0) || 1;
    const span = (vert ? W : H) - pad * 2, k = span / tot;
    let list = vis.slice();
    if (kind === 'roof') list = list.reverse(); // stogas: viršuje – danga
    let pos = pad, g = '';
    list.forEach((r) => {
      const d = r.kind === 'mem' ? 0 : Math.max(1.5, r.t * k), dash = r.kind === 'air' || r.kind === 'vent' ? ' stroke-dasharray="3 2"' : '';
      if (r.kind === 'mem') g += vert ? `<line x1="${pos}" y1="22" x2="${pos}" y2="${H - 22}" stroke="${r.col}" stroke-width="2"/>` : `<line x1="12" y1="${pos}" x2="${W - 12}" y2="${pos}" stroke="${r.col}" stroke-width="2"/>`;
      else g += vert ? `<rect x="${pos}" y="22" width="${d}" height="${H - 44}" fill="${r.col}" stroke="#55595f" stroke-width=".6"${dash}><title>${esc(r.name)} ${fn(r.t, 0)} mm</title></rect>` : `<rect x="12" y="${pos}" width="${W - 24}" height="${d}" fill="${r.col}" stroke="#55595f" stroke-width=".6"${dash}><title>${esc(r.name)} ${fn(r.t, 0)} mm</title></rect>`;
      pos += d;
    });
    const a = kind === 'roof' ? 'išorė' : 'vidus', b = kind === 'roof' ? 'vidus' : kind === 'iwall' ? 'vidus' : kind === 'floor' || kind === 'base' ? 'gruntas' : kind === 'slab' ? 'apatinis aukštas' : 'išorė';
    const lab = vert ? `<text x="${pad}" y="14" font-size="10" fill="currentColor">${a}</text><text x="${W - pad}" y="14" font-size="10" text-anchor="end" fill="currentColor">${b}</text>` : `<text x="${W / 2}" y="10" font-size="10" text-anchor="middle" fill="currentColor">${a}</text><text x="${W / 2}" y="${H - 3}" font-size="10" text-anchor="middle" fill="currentColor">${b}</text>`;
    return `<svg class="st-sec" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pjūvio eskizas: ${vis.length} sluoksniai, ${fn(tot, 0)} mm">${g}${lab}</svg>`;
  }
  function matSelect(cur, i) {
    const seen = new Set();
    let h = `<select data-st="m" data-i="${i}" aria-label="Medžiaga">`;
    GROUPS.forEach(([k, name]) => {
      if (seen.has(name)) return;
      seen.add(name);
      const ks = GROUPS.filter((g) => g[1] === name).map((g) => g[0]);
      const ms = Object.entries(S.MATS).filter(([, m]) => ks.includes(m.kind));
      if (ms.length) h += `<optgroup label="${esc(name)}">${ms.map(([id, m]) => `<option value="${id}"${id === cur ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</optgroup>`;
    });
    return h + '</select>';
  }

  function kindHtml(p, kind) {
    // siena: visos išorinės sienos (numatyta) arba viena pasirinkta siena (statyb-sienos.js)
    const WL = kind === 'wall' && S.walls ? S.walls(p) : null, W = WL && cur.wall ? WL.find((w) => w.keys.includes(cur.wall)) || null : null;
    if (WL && cur.wall && !W) cur.wall = null;
    const ck = W ? S.wallKind(W) : kind;
    const K = S.KINDS[ck], g = W ? S.wallGet(p, W) : S.get(p, kind), c = S.calcP(p, g.layers, ck), P = S.presetOf(ck, g.preset);
    const ex = p.exterior || {};
    let h = '';
    if (WL) {
      const own = WL.filter((w) => w.custom).length;
      h += `<label class="f">Kurios sienos sluoksniai<select data-st="scope"><option value="">Visos išorinės sienos (viso namo sprendimas)</option>${WL.map((w) => `<option value="${esc(w.key)}"${W && w.key === W.key ? ' selected' : ''}>${esc(w.label)}${w.custom ? ' – savi sluoksniai' : ''}</option>`).join('')}</select></label>
        <p class="mu" data-wscope>${W ? `Redaguojama viena siena: <b>${esc(W.label)}</b>. ${g.src === 'own' ? 'Jai įrašyti savi sluoksniai.' : g.src === 'asm' ? `Sluoksniai – iš sienų rinkinio „${esc(g.asmName || W.asm || '')}“.` : 'Kol kas – tokie pat kaip visų išorinių sienų.'}` : `Redaguojamos visos išorinės sienos. Sienų su savais sluoksniais: ${own}.`} Sieną galima pasirinkti ir plane (pažymėjus sieną – „Šios sienos sluoksniai“).</p>`;
    }
    h += `<label class="f">Tipinis sprendimas<select data-st="preset">${W && !g.preset ? '<option value="" selected>— (iš sienų rinkinio)</option>' : ''}${S.PRESETS[ck].map((x) => `<option value="${x.id}"${x.id === g.preset ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`;
    if (P && P.near && P.set && !W) { const code = Object.values(P.set)[0]; h += `<p class="mu st-near">Šiam sprendimui atskiro įkainio dar nėra – kaina skaičiuojama pagal artimiausią („${esc(CODE_NAME(code))}“), prielaida – tikslinama.</p>`; }
    h += `<div class="st-wrap">${sectionSvg(c.rows, ck)}<div><table class="st-tbl"><thead><tr><th>Sluoksnis (iš ${kind === 'floor' || kind === 'slab' ? 'viršaus žemyn' : kind === 'roof' ? 'vidaus aukštyn' : 'vidaus į išorę'})</th><th class="n">Storis, mm</th><th class="n">λ, W/(m·K)</th><th class="n">R, m²·K/W</th><th></th></tr></thead><tbody>`;
    c.rows.forEach((r, i) => {
      const noLam = ['mem', 'air', 'vent', 'gr'].includes(r.kind), l = g.layers[i] || {};
      h += `<tr class="${r.counted || r.kind === 'mem' ? '' : 'off'}" data-row="${i}"><td><i class="st-sw" style="background:${r.col}"></i>${matSelect(r.m, i)}${r.main ? ' <span class="mu" title="Šio sluoksnio storis – tas pats, kurį rodo skiltis „Išorė → Šiltinimas“ ir sąmata">pagrindinis šiltinimas</span>' : ''}${r.frac ? `<br><label class="mu">karkaso (medienos) dalis, % <input type="text" inputmode="decimal" data-st="frac" data-i="${i}" value="${fn(r.frac * 100, r.frac * 100 % 1 ? 1 : 0)}" style="width:48px"></label>${r.fracT ? ` <span class="mu">– tik ${fn(r.fracT, 0)} mm sluoksnio (gegnių aukštis)</span>` : ''}` : ''}</td>
        <td class="n">${r.kind === 'mem' ? '—' : `<input type="text" inputmode="decimal" data-st="t" data-i="${i}" value="${fn(r.t, r.t % 1 ? 1 : 0)}" aria-label="Storis, mm">`}</td>
        <td class="n">${noLam ? '—' : `<input type="text" inputmode="decimal" data-st="lam" data-i="${i}" value="${fn(r.lam, 3)}" aria-label="λ, W/(m·K)"${l.lam ? ' title="Sava λ (pagal gamintojo deklaraciją)" style="font-weight:600"' : ''}>${l.assume && !l.lam ? '<br><span class="st-flag" data-assume title="Sienų rinkinio duomenyse λ nėra – paimta tipinė vertė iš sluoksnių bibliotekos">prielaida</span>' : ''}`}</td>
        <td class="n">${r.kind === 'mem' ? '—' : r.counted ? fn(r.R, 3) : '<span title="Už vėdinamo oro tarpo arba grunte – į U neįskaičiuojama">neįsk.</span>'}</td>
        <td style="white-space:nowrap"><button type="button" class="st-ib" data-st="up" data-i="${i}" title="Perkelti arčiau vidaus" aria-label="Perkelti arčiau vidaus"${i === 0 ? ' disabled' : ''}>↑</button> <button type="button" class="st-ib" data-st="down" data-i="${i}" title="Perkelti arčiau išorės" aria-label="Perkelti arčiau išorės"${i === c.rows.length - 1 ? ' disabled' : ''}>↓</button> <button type="button" class="st-ib" data-st="del" data-i="${i}" title="Pašalinti sluoksnį" aria-label="Pašalinti sluoksnį"${c.rows.length <= 1 ? ' disabled' : ''}>×</button></td></tr>`;
    });
    h += `</tbody><tfoot><tr><td>Paviršių varžos Rsi + Rse${c.vent ? ' (vėdinamas tarpas: Rse = Rsi)' : ''}</td><td></td><td></td><td class="n">${fn(c.Rsi + c.Rse, 2)}</td><td></td></tr>${c.ground ? `
      <tr data-ground><td>Grunto varža (LST EN ISO 13370)${ck === 'floor' ? `: A = ${fn(c.ground.A, 1)} m², P = ${fn(c.ground.P, 1)} m, B′ = ${fn(c.ground.B, 2)} m` : `: gylis ${fn(c.ground.z, 2)} m`}, λ<sub>gr</sub> = ${fn(c.ground.lam, 1)} W/(m·K) <span class="mu">– prielaida</span></td><td></td><td></td><td class="n">${fn(c.Rg, 3)}</td><td></td></tr>` : ''}
      <tr><td><b>Iš viso</b></td><td class="n"><b>${fn(c.t, 0)}</b></td><td></td><td class="n"><b>${fn(c.R, 3)}</b></td><td></td></tr></tfoot></table>
      <div class="row" style="margin-top:8px"><button type="button" class="btn sm" data-st="add">Pridėti sluoksnį</button><button type="button" class="btn sm" data-st="reset"${g.custom ? '' : ' disabled'}>${W ? (W.ext ? 'Grąžinti kaip visų sienų' : 'Grąžinti rinkinio sluoksnius') : 'Grąžinti numatytuosius'}</button>${W && W.ext && g.custom ? '<button type="button" class="btn sm" data-st="toAll" title="Šios sienos sluoksniai taps viso namo išorinių sienų sluoksniais">Taikyti visoms išorinėms sienoms</button>' : ''}</div></div></div>`;
    // U ir palyginimas
    const A = N.STR_ENERGY || (N.Norms && N.Norms.STR_ENERGY), ref = K.env && A && A.U ? A.U[kind] : null;
    if (W) h += `<p class="mu" data-wnote>Vienos sienos sluoksniai keičia ${W.ext ? 'tos sienos U ir namo energijos skaičiavimą' : 'tik šios sienos aprašą (vidinei sienai U nenormuojama)'}; sąmata skaičiuojama pagal viso namo konstrukcijos įkainį ir nuo vienos sienos sluoksnių nesikeičia (prielaida – tikslinama).</p>`;
    let e = null;
    try { e = K.env && N.Norms ? N.Norms.energy(p) : null; } catch (x) { e = null; }
    const uE = e ? { wall: e.uWall, roof: Math.max(e.uRoof || 0, e.uRoofLow || 0), floor: e.uFloor }[kind] : null;
    h += `<div class="st-u"><span style="white-space:nowrap">U = <b class="big" id="st-uval">${fn(c.U, 3)}</b> W/(m²·K)</span><span>storis ${fn(c.t / 10, 1)} cm</span>`;
    if (ref != null && kind !== 'floor') h += `<span>atskaitinė U(A++) ≤ ${fn(ref, 2)}: <span class="${c.U <= ref + 1e-9 ? 'ok' : 'no'}">${c.U <= ref + 1e-9 ? 'tenkina' : 'netenkina'}</span></span>`;
    if (uE != null && kind === 'floor') h += `<span>atskaitinė U(A++) ≤ ${fn(ref, 2)} (energinės klasės skaičiavime dar taikoma temperatūros pataisa ${fn(e.fF || 1, 2)}): <span class="${e.uOk.floor ? 'ok' : 'no'}">${e.uOk.floor ? 'tenkina' : 'netenkina'}</span></span>`;
    h += `</div><p class="mu">${W ? '' : g.custom ? 'Sluoksniai pakeisti rankomis. Sąmata skaičiuojama pagal konstrukcijos įkainį ir pagrindinio šiltinimo storį – kitų sluoksnių medžiagos ar storio pakeitimas kainos nekeičia (prielaida – tikslinama).' : 'Numatytieji sluoksniai pagal projekto sprendimus (kokybės lygį).'} U skaičiuojama pagal STR 2.01.02:2016 (LST EN ISO 6946): U = 1 / (Rsi + Σ d/λ + Rse). λ – tipinės projektinės vertės; tikslinkite pagal gaminio deklaraciją.${K.note ? ' ' + esc(K.note) : ''}${kind === 'wall' && ex.upper ? ' Viršutinių aukštų fasadas gali skirtis – energijos skaičiavime vertinamas pagal fasado dalis.' : ''}</p>`;
    if (!W && S.kindExtra && S.kindExtra[kind] && S.kindExtra[kind].html) { try { h += S.kindExtra[kind].html(p); } catch (e) { console.warn(e); } }
    if (kind === 'base' && S.baseChecks) {
      const Sl = S.slope(p), C = S.baseChecks(p);
      h += `<h3>Namas šlaite: hidroizoliacija ir drenažas</h3><p class="mu">${Sl.basement ? 'Projekte yra požeminis aukštas. ' : ''}${Sl.onSlope ? `Natūralaus grunto aukščių skirtumas po namu ~${fn(Sl.dz / 100, 1)} m${Sl.buried != null ? `; aukštutinėje pusėje gruntas ~${fn(Sl.buried, 1)} m virš žemiausio aukšto grindų` : ''}.` : 'Sklypas po namu beveik lygus.'}</p>
        <table data-base><thead><tr><th>Patikra</th><th>Būsena</th><th>Ką daryti</th></tr></thead><tbody>${C.map((c) => `<tr data-bc="${c.id}"><td><b>${esc(c.name)}</b><br><span class="mu">${esc(c.text)}</span></td><td>${c.ok === true ? '<span class="st-flag ok">yra</span>' : c.ok === false ? '<span class="st-flag bad">trūksta</span>' : '<span class="st-flag">sprendžia projektuotojas</span>'}</td><td class="mu">${c.ok === true ? '' : esc(c.fix)}</td></tr>`).join('')}</tbody></table>
        <p class="mu">Kontrolinis sąrašas, ne geologinė išvada. Rūsio sienos, hidroizoliacija ir iškasa sąmatoje – eilutės PAM-04…PAM-07; drenažo atskiros eilutės sąmatoje kol kas nėra (prielaida – tikslinama).</p>`;
    }
    return h;
  }

  function energyHtml(p) {
    const E = S.energy ? S.energy(p) : null;
    if (!E) return '<p class="mu">Energijos skaičiavimas šiam projektui negalimas (nėra šildomų patalpų).</p>';
    const mark = (ok) => (ok ? '<span class="ok">✓</span>' : '<span class="no">✗</span>');
    const lim = (r, k) => (r.need[k] == null ? '<span class="mu">netaikoma</span>' : `${r.unit} ${fn(r.need[k], r.id === 'henv' ? 0 : r.id === 'n50' ? 1 : 2)} ${mark(r.ok[k])}`);
    let h = `<div class="row" style="align-items:center;gap:14px"><span class="st-cls" id="st-cls" style="background:${esc(E.color || '#555')}">${esc(E.cls)}</span><div><b>Preliminari energinio naudingumo klasė</b><br><span class="mu">Šildymas: ${esc(E.heat || '—')} · rekuperacija: ${E.recup ? 'yra' : 'nėra'}</span></div></div>
      <div class="st-pre"><b>Preliminarus įvertinimas – ne sertifikatas.</b> ${esc(E.noteShort)}</div>
      <table><thead><tr><th>Reikalavimas</th><th class="n">Dabar</th><th class="n">A+</th><th class="n">A++</th></tr></thead><tbody>${E.rows.map((r) => `<tr data-er="${r.id}"><td>${esc(r.name)}</td><td class="n">${esc(r.txt)}</td><td class="n">${lim(r, 'A+')}</td><td class="n">${lim(r, 'A++')}</td></tr>`).join('')}</tbody></table>
      <h3>Atitvarų U vertės</h3><table><thead><tr><th>Atitvara</th><th class="n">Plotas, m²</th><th class="n">U, W/(m²·K)</th><th class="n">Atskaitinė U(A++)</th><th class="n">Nuostolių dalis</th><th></th></tr></thead><tbody>${E.u.map((x) => `<tr><td>${esc(x.name)}</td><td class="n">${fn(x.a, 1)}</td><td class="n">${fn(x.U, 3)}</td><td class="n">≤ ${fn(x.ref, 2)} ${mark(x.ok)}</td><td class="n">${x.share == null ? '—' : fn(x.share * 100, 0) + ' %'}</td><td>${x.kind ? `<button type="button" class="btn sm" data-st="tab" data-tab="${x.kind}">Sluoksniai</button>` : ''}</td></tr>`).join('')}</tbody></table>
      <h3>Visos atitvaros energijos skaičiavime</h3><table data-env><thead><tr><th>Atitvara</th><th class="n">Plotas, m²</th><th class="n">Vidutinė U, W/(m²·K)</th><th class="n">U·A, W/K</th><th class="n">Dalis</th><th></th></tr></thead><tbody>${E.env.map((x) => `<tr data-env-row="${x.id}"><td>${esc(x.name)}</td><td class="n">${x.a != null ? fn(x.a, 1) : x.len ? fn(x.len, 1) + ' m' : '—'}</td><td class="n">${x.U != null ? fn(x.U, 3) : '—'}</td><td class="n">${fn(x.ua, 2)}</td><td class="n">${x.share == null ? '—' : fn(x.share * 100, 0) + ' %'}</td><td>${x.kind && TABS.includes(x.kind) ? `<button type="button" class="btn sm" data-st="tab" data-tab="${x.kind}">Sluoksniai</button>` : ''}</td></tr>`).join('')}</tbody><tfoot><tr><td><b>Iš viso Htr</b></td><td></td><td></td><td class="n"><b>${fn(E.Htr, 2)}</b></td><td class="n">100 %</td><td></td></tr></tfoot></table>
      <p class="mu">Į energinę klasę įskaičiuojamos visos šildomą tūrį ribojančios atitvaros; sluoksnių redaktoriaus pakeitimai (sienų – ir kiekvienos atskirai, stogo, grindų ant grunto, rūsio sienų ir grindų) keičia atitinkamą eilutę. Perdanga tarp šildomų aukštų ir pamatų sluoksniai šilumos nuostolių nekeičia: pamatų įtaka vertinama per sandūros tiltelį Ψ pagal pamatų tipą.</p>`;
    S.ENERGY_TARGETS.forEach((k) => {
      const m = E.missing[k];
      h += `<h3>Ko trūksta iki ${k}</h3>` + (m.length ? `<ul data-miss="${k}">${m.map((x) => `<li>${esc(x.txt)}<br><span class="mu">Ką daryti: ${esc(x.fix)}.</span></li>`).join('')}</ul>` : `<p class="ok" data-miss="${k}">Visi ${k} reikalavimai tenkinami.</p>`);
      if (m.length && S.energyPlan) {
        let P = null;
        try { P = S.energyPlanPeek(p, k); } catch (x) { P = null; }
        if (!P) h += `<div class="st-act" data-plan-ask="${k}"><button type="button" class="btn sm" data-st="planCalc" data-target="${k}">Parinkti priemones iki ${k} ir jų kainą</button></div>`;
        if (P && P.steps.length) h += `<table data-plan="${k}"><thead><tr><th>Priemonė iki ${k} (konkrečiai šiam namui)</th><th>Poveikis</th><th class="n">Kaina</th></tr></thead><tbody>${P.steps.map((x) => `<tr><td>${esc(x.text)}</td><td class="mu">${esc(x.detail || '')}</td><td class="n">${x.noCost ? '<span title="Sandarinimo darbų atskiro įkainio nėra – prielaida – tikslinama">neįkainota</span>' : (x.cost >= 0 ? '+' : '−') + eur(Math.abs(x.cost))}</td></tr>`).join('')}</tbody><tfoot><tr><td><b>Iš viso</b> – klasė ${esc(P.from)} → <b>${esc(P.cls)}</b>${P.ok ? '' : ` <span class="no">(${k} šiomis priemonėmis nepasiekiama)</span>`}</td><td class="mu">${P.year > 1 ? `šildymo ir elektros išlaidos mažėja ~${eur(P.year)} per metus` : ''}</td><td class="n"><b>${P.total >= 0 ? '+' : '−'}${eur(Math.abs(P.total))}</b></td></tr></tfoot></table>${P.ok ? '' : `<p class="mu">Lieka: ${P.left.map((x) => esc(x.name)).join('; ')}.</p>`}<div class="st-act"><button type="button" class="btn sm" data-st="plan" data-target="${k}">Pritaikyti šias priemones projektui</button></div><p class="mu">Kainos – iš tos pačios sąmatos (skirtumas tarp projekto su priemone ir be jos). Preliminaru: tikslų šiltinimo storį ir langus parenka projektuotojas.</p>`;
        else if (P && !P.steps.length && !P.ok) h += `<p class="mu" data-plan="${k}">Programa nerado priemonių, kuriomis šis namas pasiektų ${k} – reikia projektuotojo sprendimo.</p>`;
      }
    });
    h += `<h3>Sandarumas</h3><label class="f">Projektinis arba išmatuotas n50, 1/h <span class="mu">(tuščia – programos prielaida: su rekuperacija 0,6, be jos 1,0)</span><input type="text" inputmode="decimal" data-st="n50" value="${E.n50Set ? fn(E.n50, 2) : ''}" placeholder="${fn(E.n50, 1)}" style="max-width:120px"></label>`;
    if (E.improve.length) h += `<h3>Galimi patobulinimai</h3><ul>${E.improve.map((x) => `<li>${esc(x.name)} – ${x.cost >= 0 ? '+' : '−'}${eur(Math.abs(x.cost))}${x.to !== x.from ? `, klasė ${esc(x.from)} → ${esc(x.to)}` : ''}${x.dYear ? `, sutaupoma ~${eur(x.dYear)} per metus` : ''}</li>`).join('')}</ul><p class="mu">Patobulinimai taikomi skiltyje „Išorė“ (šiltinimas, šildymas, saulės elektrinė).</p>`;
    return h;
  }

  function html(p, tab) {
    tab = TABS.includes(tab) ? tab : 'wall';
    return `<div class="statyb" data-tab="${tab}"><h2>Konstrukcijos ir energinė klasė</h2>
      <p class="mu">Statybininko versija: tas pats projektas ir ta pati kaina kaip paprastoje versijoje – čia matomi ir keičiami konstrukcijų sluoksniai.</p>
      <div class="st-tabs seg" role="tablist">${tabIds().map((k) => `<button type="button" role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-st="tab" data-tab="${k}">${esc(tabName(k))}</button>`).join('')}</div>
      <div class="st-body">${tab === 'energy' ? energyHtml(p) : extra(tab) ? extra(tab).html(p, cur.app) : kindHtml(p, tab)}</div>
      <div class="row" style="margin-top:14px;justify-content:flex-end">${N.View3D && N.View3D.prototype.statybSet ? '<button type="button" class="btn" data-st="cut3d">Rodyti 3D pjūvį su sluoksniais</button>' : ''}<button class="btn pri" value="ok">Uždaryti</button></div></div>`;
  }

  let painting = false;
  /** Perpiešia langą. Atidedama: keičiant lauką (change kyla ir iš blur) turinio negalima keisti to paties įvykio metu. */
  function repaint() {
    if (painting) return;
    painting = true;
    setTimeout(() => {
      painting = false;
      const f = document.getElementById('dlgf');
      if (!f || !f.querySelector('.statyb') || !cur.app) return;
      const d = f.closest('dialog'), sc = d.scrollTop, a = document.activeElement, key = a && f.contains(a) && a.dataset.st ? `[data-st="${a.dataset.st}"]` + (a.dataset.i != null ? `[data-i="${a.dataset.i}"]` : '') + (a.dataset.tab ? `[data-tab="${a.dataset.tab}"]` : '') : null;
      f.innerHTML = html(cur.app.p, cur.tab);
      S.trDom(f);
      d.scrollTop = sc;
      const n = key && f.querySelector(key);
      if (n && n.tagName !== 'INPUT') n.focus();
    }, 0);
  }
  function changed(msg) {
    const A = cur.app;
    if (A.commit) A.commit();
    repaint();
    if (msg && A.toast) A.toast(S.tr(msg));
  }
  function act(el, ev) {
    const A = cur.app, p = A && A.p, a = el.dataset.st || '', kind = cur.tab;
    if (!p) return;
    if (a === 'tab') { cur.tab = el.dataset.tab; repaint(); return; }
    if (extra(kind) && el.dataset.sx != null) {
      const r = extra(kind).act ? extra(kind).act(el, A, ev) : null;
      if (r === 'close') { const d = document.getElementById('dlg'); if (d && d.open) d.close('ok'); } else if (r === true) changed(); else if (r === 'paint') repaint();
      return;
    }
    if (a === 'cut3d') { const d = document.getElementById('dlg'); if (d && d.open) d.close('ok'); if (A.v3 && A.v3.statybSet) A.v3.statybSet({ cut: true, kind: S.KINDS[kind] ? kind : null }); return; }
    if (a === 'n50') { if (ev !== 'change') return; S.setN50(p, el.value); changed(); return; }
    if (a === 'planCalc') { el.disabled = true; el.textContent = 'Skaičiuojama…'; const t = el.dataset.target; setTimeout(() => { try { S.energyPlan(p, t); } catch (x) { console.warn(x); } repaint(); }, 30); return; }
    if (a === 'plan') { const n = S.energyPlanApply(p, el.dataset.target); if (n) changed(`Pritaikyta priemonių: ${n}. Atšaukti – Ctrl+Z.`); return; }
    if (!S.KINDS[kind]) return;
    if (el.dataset.kx != null) { const X = S.kindExtra && S.kindExtra[kind], r = X && X.act ? X.act(el, A, ev) : null; if (r === true) changed(); else if (r === 'paint') repaint(); return; }
    if (a === 'scope') { if (ev !== 'change') return; cur.wall = el.value || null; repaint(); return; }
    const W = kind === 'wall' && cur.wall && S.wallFind ? S.wallFind(p, cur.wall) : null; // viena pasirinkta siena
    if (a === 'toAll' && W) { S.wallToAll(p, W); cur.wall = null; changed('Sluoksniai pritaikyti visoms išorinėms sienoms.'); return; }
    if (a === 'preset') {
      if (ev !== 'change') return;
      if (W && !el.value) { repaint(); return; }
      const r = W ? S.wallApplyPreset(p, W, el.value) : S.applyPreset(p, kind, el.value);
      if (!r.ok) { repaint(); if (A.toast) A.toast(S.tr('Šis sprendimas netinka') + ': ' + S.tr(r.why) + '.'); return; }
      changed();
      return;
    }
    if (a === 'reset') { if (W) S.wallReset(p, W); else S.reset(p, kind); changed('Grąžinti numatytieji sluoksniai.'); return; }
    const g = W ? S.wallGet(p, W) : S.get(p, kind), ls = g.layers.map((l) => Object.assign({}, l)), i = +el.dataset.i;
    if (a === 'add') {
      const at = Math.max(0, ls.findIndex((l) => l.main));
      ls.splice(at + 1, 0, { m: 'vata', t: 50 });
    } else if (a === 'del') { if (ls.length > 1) ls.splice(i, 1); } else if (a === 'up' || a === 'down') {
      const j = a === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= ls.length) return;
      const x = ls[i]; ls[i] = ls[j]; ls[j] = x;
    } else if (ev === 'change' && ls[i]) {
      if (a === 'm') { const was = ls[i]; ls[i] = { m: el.value, t: was.t || 50 }; if (was.main) ls[i].main = true; if (was.frac) { ls[i].frac = was.frac; ls[i].m2 = was.m2; if (was.fracT) ls[i].fracT = was.fracT; } if ((S.MATS[el.value] || {}).kind === 'mem') ls[i].t = 0; }
      if (a === 't') { const v = num(el.value); if (!(v >= 0)) { repaint(); return; } ls[i].t = Math.min(2000, v); }
      if (a === 'lam') { const v = num(el.value); if (!(v > 0)) { repaint(); return; } ls[i].lam = v; delete ls[i].assume; }
      if (a === 'frac') { const v = num(el.value); if (!(v >= 0)) { repaint(); return; } if (v > 0) ls[i].frac = Math.min(90, v) / 100; else { delete ls[i].frac; delete ls[i].m2; delete ls[i].fracT; } }
    } else return;
    if (W) S.wallSet(p, W, ls, g.preset); else S.set(p, kind, ls, g.preset);
    changed();
  }

  S.html = html;
  S.repaint = repaint;
  S.open = function (app, tab, opts) {
    app = app || N.App;
    if (!app || !app.p || !app.dialog) return;
    css();
    cur.app = app;
    cur.tab = TABS.includes(tab) ? tab : TABS.includes(cur.tab) ? cur.tab : 'wall';
    if (opts && 'wall' in opts) cur.wall = opts.wall || null; // viena siena (raktas) arba visos
    const dl = document.getElementById('dlg');
    if (dl && dl.open && dl.querySelector('.statyb')) { repaint(); return; } // jau atidarytas – tik perpiešiamas (kitas skirtukas ar pasikeitęs projektas)
    app.dialog(html(app.p, cur.tab));
    S.trDom(document.getElementById('dlgf'));
  };

  /* ---------- Įėjimai (tik statybininko versijoje – builder-only) ---------- */
  function wire() {
    css();
    const f = document.getElementById('dlgf');
    if (f && !f._statyb) {
      f._statyb = true;
      f.addEventListener('click', (e) => { const b = e.target.closest('.statyb button[data-st], .statyb button[data-sx], .statyb button[data-kx]'); if (b) { e.preventDefault(); act(b, 'click'); } });
      f.addEventListener('change', (e) => { const b = e.target.closest('.statyb [data-st], .statyb [data-sx], .statyb [data-kx]'); if (b && b.tagName !== 'BUTTON') act(b, 'change'); });
      f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('.statyb input')) { e.preventDefault(); e.target.blur(); } }); // Enter neuždaro lango – tik įrašo lauką
    }
    const menu = document.getElementById('menu');
    if (menu && !menu.querySelector('[data-m="statyb"]')) {
      const b = document.createElement('button');
      b.dataset.m = 'statyb'; b.className = 'builder-only';
      b.title = 'Sienų, stogo, grindų, perdangų ir pamatų sluoksniai (medžiaga, storis, λ), U vertės ir preliminari energinė klasė';
      b.textContent = 'Konstrukcijos: sluoksniai, U vertės, energinė klasė';
      S.trDom(b);
      const after = menu.querySelector('[data-m="pro"]');
      if (after && after.nextSibling) menu.insertBefore(b, after.nextSibling); else menu.appendChild(b);
      b.addEventListener('click', () => S.open(N.App));
    }
    if (!document._statybClick) {
      document._statybClick = true;
      document.addEventListener('click', (e) => { const b = e.target.closest('[data-statyb]'); if (b) { e.preventDefault(); S.open(N.App, b.dataset.statyb, b.dataset.wall != null ? { wall: b.dataset.wall } : undefined); } });
    }
    // skiltis „Išorė → Konstrukcija“: mygtukas po pasirinkimais (skydelį piešia app.js – čia tik papildoma po nupiešimo)
    const A = N.App;
    if (A && A.renderPanel && !A._statybWrap) {
      A._statybWrap = true;
      const rp = A.renderPanel;
      A.renderPanel = function () { const r = rp.apply(this, arguments); try { panelHook(); } catch (e) { /* skydelio papildymas neprivalomas */ } return r; };
      panelHook();
    }
  }
  function panelHook() {
    wallHook();
    const sel = document.querySelector('#panel #f-struct');
    if (!sel) return;
    const box = sel.closest('label').parentNode;
    if (box.querySelector('[data-statyb]')) return;
    const d = document.createElement('div');
    d.className = 'row builder-only';
    d.innerHTML = '<button type="button" class="btn" data-statyb="wall" title="Sluoksniai (medžiaga, storis, λ), tipiniai sprendimai ir U vertės">Sluoksniai ir U vertės</button><button type="button" class="btn" data-statyb="energy" title="Preliminari energinė klasė ir ko trūksta iki A+ / A++">Energinė klasė: ko trūksta</button>';
    S.trDom(d);
    box.appendChild(d);
  }
  /** Plane pažymėta siena: skydelyje – „Šios sienos sluoksniai“ (tik statybininko versijoje). */
  function wallHook() {
    const A = N.App, panel = document.getElementById('panel'), sel = A && A.sel;
    if (!panel || !sel || sel.kind !== 'wall' || !sel.wall || !S.wallFind || panel.querySelector('[data-statyb][data-wall]')) return;
    const w = sel.wall, key = w.key || (w.keys || [])[0];
    if (!key || w.kind === 'fence') return;
    const d = document.createElement('div');
    d.className = 'row builder-only';
    d.innerHTML = `<button type="button" class="btn" data-statyb="wall" data-wall="${esc(key)}" title="Šios sienos sluoksniai: medžiaga, storis, λ ir U">Šios sienos sluoksniai</button>`;
    S.trDom(d);
    panel.appendChild(d);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  window.addEventListener('load', wire);
})();
