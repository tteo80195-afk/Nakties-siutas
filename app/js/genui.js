/* Namo generatorius pagal norus – dialogas (N.Gen): programa paprasta kalba → 3 variantai → pasirinktas tampa projektu.
   Įėjimai: meniu „Projektas → Namas pagal norus“ ir pradžios ekrano mygtukas. Pasirinkimas – vienas atšaukimo žingsnis. */
(function () {
  const N = window.N, A = N.App;
  if (!A || !N.Gen) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const f1 = (v) => N.fmtN(v, 1);
  const startOpen = () => { const s = document.getElementById('start'); return !!(s && !s.hidden); };

  function form(q, hasSite) {
    const sel = (name, opts, v) => `<select name="${name}">${opts.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    const plotMode = q.plot === 'current' && hasSite ? 'current' : q.plot && q.plot.w ? 'size' : 'none';
    return `<div class="gnf">
      <label><span>Naudingasis plotas, m²</span><span class="gnr"><input name="a0" type="number" min="40" max="400" step="5" value="${q.area[0]}"> – <input name="a1" type="number" min="45" max="400" step="5" value="${q.area[1]}"></span></label>
      <label><span>Miegamieji</span>${sel('bed', [1, 2, 3, 4, 5].map((n) => [n, n === 5 ? '5' : String(n)]), q.bed)}</label>
      <label><span>Vonios ir WC</span>${sel('bath', [[1, '1'], [2, '2'], [3, '3']], q.bath)}</label>
      <label><span>Aukštai</span>${sel('storeys', [['any', 'Nesvarbu'], ['1', 'Vienas aukštas'], ['1.5', 'Su mansarda (1,5 aukšto)'], ['2', 'Du aukštai']], q.storeys)}</label>
      <label><span>Virtuvė</span>${sel('open', [['1', 'Atvira, su svetaine'], ['0', 'Atskira']], q.open ? '1' : '0')}</label>
      <label><span>Garažas</span>${sel('garage', [[0, 'Nereikia'], [1, '1 automobiliui'], [2, '2 automobiliams']], q.garage)}</label>
      <label><span>Stilius</span>${sel('style', Object.entries(N.Gen.STYLES).map(([k, s]) => [k, s.name]), q.style)}</label>
      <label><span>Biudžetas, €</span><input name="budget" type="number" min="0" step="5000" placeholder="nesvarbu" value="${q.budget || ''}"></label>
      <label class="gnc"><input name="office" type="checkbox"${q.office ? ' checked' : ''}> Kabinetas</label>
      <label class="gnc"><input name="utility" type="checkbox"${q.utility ? ' checked' : ''}> Skalbykla</label>
      <label class="gnw"><span>Sklypas</span>${sel('plot', (hasSite ? [['current', 'Dabartinis projekto sklypas (su reglamentu)']] : []).concat([['size', 'Nurodyti sklypo dydį'], ['none', 'Nesvarbu – sklypą parinksime']]), plotMode)}
        <span class="gnr gnps"${plotMode === 'size' ? '' : ' hidden'}><input name="pw" type="number" min="10" max="200" step="1" value="${q.plot && q.plot.w ? q.plot.w : 25}"> × <input name="pd" type="number" min="10" max="300" step="1" value="${q.plot && q.plot.d ? q.plot.d : 35}"> m</span></label>
    </div>`;
  }
  function read(f) {
    const v = (n) => (f.elements[n] ? f.elements[n].value : '');
    const plot = v('plot') === 'current' ? 'current' : v('plot') === 'size' ? { w: +v('pw') || 25, d: +v('pd') || 35 } : null;
    return {
      area: [+v('a0') || 100, +v('a1') || 130], bed: +v('bed'), bath: +v('bath'), storeys: v('storeys'), open: v('open') === '1',
      garage: +v('garage'), style: v('style'), budget: +v('budget') || 0, office: f.elements.office.checked, utility: f.elements.utility.checked, plot,
    };
  }
  function card(v, i, q) {
    const lv = N.groundLevels(v.p);
    const th = lv.map((li) => `<div class="gnth">${N.thumbSVG(v.p, li, 170)}<span>${esc(N.levelName(li))}</span></div>`).join('');
    const ok = !v.errors.length;
    const inR = v.area >= q.area[0] - 0.5 && v.area <= q.area[1] + 0.5;
    return `<div class="gnv card"><div class="gnts">${th}</div><h3>${esc(v.name)}</h3><p class="mu">${esc(v.diff || '')}</p>
      <table class="gnt"><tbody>
        <tr><td>Naudingasis plotas</td><td>${f1(v.area)} m²${inR ? '' : ` <span class="gnw2">(norėta ${q.area[0]}–${q.area[1]})</span>`}</td></tr>
        <tr><td>Kambariai</td><td>${v.bed} miegam. · ${v.bath} vonios / WC</td></tr>
        <tr><td>Kaina</td><td>~${N.fmtT(Math.round(v.total / 1000) * 1000)}${v.over ? ' <span class="gnw2">viršija biudžetą</span>' : ''}</td></tr>
        <tr><td>Energinė klasė</td><td><b>${esc(v.cls)}</b></td></tr>
        <tr><td>Normos</td><td>${ok ? '<span class="rg-ok">be klaidų ✓</span>' : `<span class="rg-bad">${v.errors.length} klaid.: ${esc(v.errors.map((e) => e.title).join('; '))}</span>`}${v.warnings.length ? ` · <span class="rg-warn" title="${esc(v.warnings.map((e) => e.title).join('; '))}">${v.warnings.length} įspėj.: ${esc(v.warnings.slice(0, 2).map((e) => e.title).join('; '))}${v.warnings.length > 2 ? '…' : ''}</span>` : ''}${v.lux != null ? ` · apšvieta ${v.lux ? `<span class="rg-bad">${v.lux} patalp. per tamsu</span>` : 'pagal normą ✓'}` : ''}</td></tr>
      </tbody></table>
      <button class="btn pri" value="pick:${i}">Rinktis šį variantą</button></div>`;
  }

  function open() {
    const hasSite = !!(A.p && A.p.site && !startOpen());
    const q0 = N.Gen.norm(A._genProg || { plot: hasSite ? 'current' : { w: 25, d: 35 } });
    if (q0.plot === 'current' && !hasSite) q0.plot = { w: 25, d: 35 };
    let res = null;
    A.dialog(`<h2>Namas pagal jūsų norus</h2><p class="mu">Parašykite, ko reikia – sukursime 3 skirtingus planus, patikrinsime normas, sklypo reglamentą, kainą ir energinę klasę. Pasirinktas variantas taps projektu (atšaukti – Ctrl+Z).</p>
      <div class="gen">${form(q0, hasSite)}<div class="row"><button type="button" class="btn acc" data-gengo>Kurti 3 variantus</button><span class="mu" data-genst></span></div><div class="gnvs" data-genres></div></div>
      <div class="row"><button class="btn" value="no">Uždaryti</button></div>`, (val) => {
      const m = /^pick:(\d)$/.exec(val || '');
      if (!m || !res) return;
      const v = res[+m[1]];
      if (!v) return;
      if (!A.p || startOpen()) {
        const p = N.normalize(N.clone(v.p));
        p.id = N.uid('p'); p.created = Date.now();
        A.setProject(p, true);
        A.showStart(false);
      } else {
        // T30: prieš pakeičiant esamą projektą – versija „Prieš variantą“ (tuščiam projektui nereikia)
        if (A.p.rooms && A.p.rooms.length && N.Store && N.Store.saveVersion) { try { N.Store.saveVersion(A.p, 'Prieš variantą', false); } catch (e) { console.warn(e); } }
        N.Gen.apply(A, v);
      }
      A.toast('Projektas sukurtas pagal jūsų norus: ' + v.name.toLowerCase() + '. Atšaukti – Ctrl+Z.');
    });
    const f = document.getElementById('dlgf');
    const plotSel = f.elements.plot;
    plotSel.addEventListener('change', () => { f.querySelector('.gnps').hidden = plotSel.value !== 'size'; });
    // A11: prieš kuriant – ar norai suderinami (miegamieji telpa į plotą, biudžetas – į plotą); jei ne – ką keisti (mygtukai)
    const fixBox = () => f.querySelector('[data-genfix]') || (() => { const d = document.createElement('div'); d.dataset.genfix = ''; d.className = 'note gnfix'; f.querySelector('[data-genres]').before(d); return d; })();
    f.addEventListener('click', (e) => {
      const b = e.target.closest('[data-gfx]');
      if (!b) return;
      e.preventDefault();
      const [k, val] = b.dataset.gfx.split(':');
      if (k === 'area') { f.elements.a0.value = val; f.elements.a1.value = Math.round(+val * 1.15 / 5) * 5; }
      if (k === 'bed') f.elements.bed.value = val;
      if (k === 'budget') f.elements.budget.value = val === '0' ? '' : val;
      if (k === 'go') f._genForce = true;
      fixBox().hidden = true;
      f.querySelector('[data-gengo]').click();
    });
    f.querySelector('[data-gengo]').addEventListener('click', () => {
      const q = read(f);
      const fz = N.Gen.feasible ? N.Gen.feasible(q) : null;
      if (fz && fz.issues.length && !f._genForce) {
        const bx = fixBox();
        bx.hidden = false;
        bx.innerHTML = `<b>Norai nesuderinami:</b><ul>${fz.issues.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="row">${fz.fixes.map((x) => `<button type="button" class="btn sm" data-gfx="${esc(x.k)}">${esc(x.label)}</button>`).join('')}<button type="button" class="btn sm" data-gfx="go:1">Kurti vis tiek</button></div>`;
        f.querySelector('[data-genres]').innerHTML = '';
        return;
      }
      f._genForce = false;
      A._genProg = q;
      const st = f.querySelector('[data-genst]');
      st.textContent = 'Kuriama…';
      setTimeout(() => {
        try {
          const t0 = performance.now();
          res = N.Gen.variants(q, startOpen() ? null : A.p); // pradžios ekrane – ne ankstesnio projekto sklypas
          const qn = N.Gen.norm(q); qn.area = q.area.slice(); // A12: rodoma tai, ką įrašė žmogus (ne apribota 45)
          f.querySelector('[data-genres]').innerHTML = res.map((v, i) => card(v, i, qn)).join('');
          st.textContent = `Sukurta per ${f1((performance.now() - t0) / 1000)} s.`;
        } catch (e) {
          console.error(e);
          st.textContent = 'Nepavyko sukurti: ' + e.message;
        }
      }, 20);
    });
  }
  /** A11: norų suderinamumas be kūrimo – mažiausias plotas pagal patalpas ir biudžeto užtenkamumas. { issues: [], fixes: [{k, label}] } */
  N.Gen.feasible = function (q) {
    const out = { issues: [], fixes: [] };
    const bed = +q.bed || 1, bath = +q.bath || 1;
    const raw = (nb) => ((q.open ? 20 : 24) + nb * 1.5 + 11 + (nb - 1) * 9 + bath * 4 + (q.office ? 9 : 0) + (q.utility ? 3 : 0)) * 1.1; // svetainė + virtuvė, miegamieji, vonios, kabinetas, skalbykla + koridoriai
    const need = Math.round(raw(bed) / 5) * 5;
    const a1 = q.area[1] || q.area[0];
    if (a1 < need) {
      out.issues.push(`${bed} ${bed === 1 ? 'miegamajam' : 'miegamiesiems'}${q.office ? ' ir kabinetui' : ''} reikia bent ~${need} m² (nurodėte ${q.area[0]}–${q.area[1]} m²).`);
      out.fixes.push({ k: 'area:' + need, label: `Plotas ${need}–${Math.round(need * 1.15 / 5) * 5} m²` });
      let fit = bed; while (fit > 1 && raw(fit) > a1) fit--;
      if (fit < bed) out.fixes.push({ k: 'bed:' + fit, label: `Mažiau miegamųjų (${fit})` });
    }
    if (q.budget > 0) {
      const perM2 = 1300, area = Math.max(need, q.area[0]), min = Math.round((area * perM2) / 5000) * 5000, can = Math.floor(q.budget / perM2);
      if (q.budget < min * 0.85) {
        out.issues.push(`Su ${N.fmtT ? N.fmtT(q.budget) : q.budget + ' €'} biudžetu galima pastatyti tik ~${can} m²; ~${area} m² namas kainuotų apie ${N.fmtT ? N.fmtT(min) : min + ' €'}.`);
        out.fixes.push({ k: 'budget:' + min, label: `Biudžetas ~${N.fmtT ? N.fmtT(min) : min + ' €'}` });
        out.fixes.push({ k: 'budget:0', label: 'Biudžetas nesvarbus' });
      }
    }
    return out;
  };
  N.Gen.open = open;

  // Įėjimai: meniu ir pradžios ekranas
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-m="gen"],[data-act="genwish"]');
    if (!b) return;
    e.preventDefault();
    // T31/T39: pradžios ekrano mygtukas – iškart generatoriaus dialogas virš pradžios ekrano; projektas kuriamas
    // tik pasirinkus variantą (uždarius be pasirinkimo – jokio tuščio „Mano namas“ projekto)
    open();
  });
  const inject = () => {
    const row = document.querySelector('#start .sh .row');
    if (row && !row.querySelector('[data-act="genwish"]')) {
      const b = document.createElement('button');
      // kritikas 1 (13): kortelė kaip kitos pradžios pasirinkimai (ikona, pavadinimas, trumpas paaiškinimas)
      b.className = row.classList.contains('us-choices') ? 'us-card' : 'btn ghost'; b.type = 'button'; b.dataset.act = 'genwish';
      b.innerHTML = row.classList.contains('us-choices') ? '<b>Namas pagal norus</b><span>Parašykite, ko norite (miegamieji, aukštai, biudžetas) – gausite 3 skirtingus variantus su kainomis</span>' : 'Namas pagal norus (3 variantai)';
      row.insertBefore(b, row.children[1] || null);
    }
  };
  const orig = A.renderStart;
  A.renderStart = function (...a) {
    const r = orig.apply(this, a);
    Promise.resolve(r).then(inject);
    return r;
  };
  inject();
})();
