/* Namo konfigūratorius — sklypo reglamentas (CED-03): ribų įvedimas skydelyje „Išorė ir aplinka“.
   Ribos saugomos p.site.reg; tuščias laukas – nenustatyta (taikomos bendrosios STR normos).
   Rodikliai ir patikros – norms.js (N.Norms.siteReg, regChecks); čia tik įvedimo blokas.
   Įkeliama po siteplan.js (praplečia N.App.panelExt ir panelInput). */
(function () {
  const N = window.N, A = N.App, esc = N.esc;
  if (!A || !N.Norms || !N.Norms.siteReg) return;
  const wrap = (obj, name, fn) => { const o = obj[name]; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const n2 = (v) => N.fmtN(v, 2);

  function block(app) {
    const p = app.p;
    if (!p.site) return '';
    const S = N.Norms.siteReg(p), R = p.site.reg || {}, L = S.lim;
    const set = Object.keys(R).filter((k) => R[k] !== '' && R[k] != null && k !== 'lineFix').length;
    const now = {
      cover: `dabar ${N.fmtN(S.cover * 100, 1)} %; STR: ≤ ${N.Norms.coverSTR(S.plot, p)} %`,
      intens: `dabar ${n2(S.intens)}; STR: ≤ 0,4`,
      hRidge: `dabar ${n2(S.ridge)} m`,
      hEave: `dabar ${n2(S.eave)} m`,
      floors: `dabar ${S.floors}`,
      dist: `dabar mažiausias ${S.dmin == null ? '—' : n2(S.dmin) + ' m'}; STR: ≥ 3 m`,
      line: `dabar ${S.streetD == null ? '—' : n2(S.streetD) + ' m'} (${S.street.guessed ? 'gatvė spėjama: ' : 'gatvė: '}${{ N: 'šiaurė', S: 'pietūs', E: 'rytai', W: 'vakarai' }[S.street.side]})`,
      pitchMin: `dabar ${S.flatRoof && !S.pitches.length ? 'plokščias' : [...new Set(S.pitches.map((a) => Math.round(a)))].join(', ') + '°'}`,
      pitchMax: '',
      green: `dabar ${N.fmtN(S.greenShare * 100, 1)} %`,
    };
    const fld = ([k, label, step, max]) => `<label class="f">${esc(label)}<input id="f-rg-${k}" type="number" min="0" max="${max}" step="${step}" value="${R[k] == null ? '' : esc(String(R[k]))}" placeholder="nenustatyta"><small class="mu">${esc(now[k])}</small></label>`;
    const F = N.Norms.REG_FIELDS;
    const bad = (N.Norms.cached ? N.Norms.cached.check(p) : N.Norms.check(p)).filter((f) => f.code === 'cover' || /^reg-/.test(f.code)).length;
    return `<details class="sreg"${app._regOpen || set ? ' open' : ''}><summary><h2 style="display:inline">Sklypo reglamentas</h2> <span class="mu">${set ? set + ' rib.' : 'nenustatytas'}${bad ? ` · <b class="rg-bad">${bad} pažeid.</b>` : ''}</span></summary>
      <p class="mu">Iš detaliojo plano ar specialiųjų architektūros reikalavimų. Tuščias laukas – nenustatyta, taikomos bendrosios STR normos. Patikra – skiltyje „Sąmata → Normos“.</p>
      <div class="g2">${F.filter((f) => f[0] !== 'line').map(fld).join('')}</div>
      <div class="g2">${fld(F.find((f) => f[0] === 'line'))}<label class="f"><span><input type="checkbox" id="f-rg-lineFix" ${R.lineFix ? 'checked' : ''}> Privaloma (gatvės fasadas – ant linijos)</span></label></div>
      ${set ? '<div class="row"><button class="btn sm" data-rgclear="1">Išvalyti reglamentą</button></div>' : ''}</details>`;
  }

  wrap(A, 'panelExt', function (orig) {
    const h = orig.call(this);
    if (this.plan && this.plan.tool === 'road') return h;
    return h + block(this);
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e.target, id = el.id || '';
    if (!id.startsWith('f-rg-')) return orig.call(this, e, live);
    if (live) return; // įrašoma, kai laukas pakeistas (Enter ar išėjus iš lauko)
    if (this.locked) return this.lockedToast();
    const k = id.slice(5), s = this.p.site;
    s.reg = Object.assign({}, s.reg || {});
    if (k === 'lineFix') s.reg.lineFix = el.checked;
    else if (el.value === '' || !isFinite(+el.value)) delete s.reg[k];
    else s.reg[k] = +el.value;
    this._regOpen = true;
    this.commit();
  });
  wrap(A, 'panelClick', function (orig, e) {
    const b = e.target.closest('button');
    if (!b || !b.dataset.rgclear) return orig.call(this, e);
    if (this.locked) return this.lockedToast();
    delete this.p.site.reg;
    this.commit();
  });
})();
