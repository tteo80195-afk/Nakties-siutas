/* STATYB: statybininko lango skirtukas „Normos“ – kiekviena patikra su teisės akto punkto nuoroda ir skaičiavimu (docs/komanda/statybininkas.md).
   Patikrų NEKURIA ir normų NEVERTINA – ima N.Norms.checklist(p) (norms.js: pavadinimas, nuoroda „ref“, būsena, pagrindas, radiniai su reikšme ir riba).
   Čia tik išskleidžiama, IŠ KO būsena gauta: tikrintos reikšmės ir ribos (N.Norms.RULES, areas, roomHeights, siteInfoRows, buildingHeight), o energinei
   klasei – visa skaičiavimo grandinė iš N.Norms.energy (Htr = Σ U·A + tilteliai, Hve, nuostoliai, pritekėjimai, Qh, C1 = QPRn / QNPRn, C2, Kers).
   Paprastoje versijoje nieko nekeičiama – ten lieka vienas paprastas sakinys (norms.js „plain“).
   API: N.Statyb.norms(p) → [{ i, name, ref, plain, state, label, basis, reason, items[], calc: { title, head[], rows[][], lines[] } | null }]. */
(function () {
  const N = (window.N = window.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.tab) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 2 : d).replace('.', ','));
  const vis = (s) => String(s || '').replace(/TODO-patikrinti:?\s*/g, 'prielaida – tikslinama: ');
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const indoor = (p) => (p.rooms || []).filter((r) => !(N.isOutdoor && N.isOutdoor(r)) && r.pts && r.pts.length >= 3);
  const rname = (r) => r.name || (N.ROOM_TYPES && N.ROOM_TYPES[r.type] && N.ROOM_TYPES[r.type].name) || r.type;
  const lv = (li) => (N.levelName ? N.levelName(li) : li + ' a.');

  /** Skaičiavimo išklotinės pagal patikros kodą – tik iš jau suskaičiuotų N.Norms duomenų. */
  const CALC = {
    height(p, C) {
      const R = C.RULES || {}, liv = new Set((R.strRooms || []).concat(['kitchen']));
      return { title: 'Lubų aukštis pagal patalpas', head: ['Patalpa', 'Mažiausias aukštis, m', 'Riba, m'], rows: indoor(p).map((r) => { const h = safe(() => C.roomHeights(p, r), null); return [rname(r) + ' · ' + lv(r.level), h ? fn(h.min / 100, 2) + (h.sloped ? ' (nuožulnios lubos – žr. mansardos patikrą)' : '') : '—', '≥ ' + fn((liv.has(r.type) ? R.hLiving : R.hAux) / 100, 2)]; }) };
    },
    area(p, C) {
      const R = (C.RULES || {}).minArea || {}, A = safe(() => C.areas(p), null), by = {};
      if (A) A.levels.forEach((L) => L.rooms.forEach((r) => { by[r.id] = r; }));
      const rows = indoor(p).filter((r) => R[r.type] != null).map((r) => [rname(r) + ' · ' + lv(r.level), by[r.id] ? fn(by[r.id].net, 2) : '—', '≥ ' + fn(R[r.type], 1)]);
      return { title: 'Patalpų plotai (grindų plotas, kur lubos ≥ 1,6 m)', head: ['Patalpa', 'Plotas, m²', 'Riba pagal paskirtį, m²'], rows, lines: ['Pagal 1 lentelę bent vienas gyvenamasis kambarys turi būti ≥ 16 m², kiti ≥ 9 m²; virtuvei, voniai ir WC ribos – rekomendacinės.'] };
    },
    height8(p, C) {
      const h = safe(() => C.buildingHeight(p), null), lim = (C.RULES || {}).heightTip;
      return h == null ? null : { title: 'Namo aukštis', head: ['Dydis', 'Reikšmė', 'Riba'], rows: [['Aukštis nuo žemės iki kraigo', fn(h / 100, 2) + ' m', lim ? '≤ ' + fn(lim / 100, 1) + ' m' : '—']] };
    },
    site(p, C) {
      const rows = safe(() => C.siteInfoRows(p), []);
      return rows.length ? { title: 'Sklypo rodikliai', head: ['Rodiklis', 'Reikšmė', 'Riba', ''], rows: rows.map((r) => [r[0], r[1], r[2] || '—', r[3] === true ? 'atitinka' : r[3] === false ? 'neatitinka' : '—']) } : null;
    },
    energy(p, C) {
      const e = safe(() => C.energy(p), null), A = N.STR_ENERGY || C.STR_ENERGY;
      if (!e) return null;
      const E = e.el, nm = { walls: 'Išorinės sienos', roof: 'Stogas', floor: 'Grindys ant grunto (su grunto įtaka)', windows: 'Langai', doors: 'Lauko durys', garage: 'Siena į nešildomą garažą' };
      const rows = Object.keys(nm).filter((k) => E[k] && E[k].a > 0.01).map((k) => [nm[k], fn(E[k].a, 1), fn(E[k].ua / E[k].a, 3), fn(E[k].ua, 2)]);
      if (E.edge && E.edge.ua) rows.push([`Pamato ir sienos sandūra (Ψ·l, l = ${fn(E.edge.len, 1)} m)`, '—', '—', fn(E.edge.ua, 2)]);
      rows.push(['Šiluminiai tilteliai (priedas ΔU)', '—', '—', fn(e.Hbridge, 2)]);
      rows.push(['Iš viso Htr', '', '', fn(e.Htr, 2)]);
      const lim = A.C1['A++'];
      return { title: 'Energinio naudingumo skaičiavimas (STR 2.01.02:2016, supaprastintas mėnesinis balansas)', head: ['Atitvara', 'Plotas A, m²', 'U, W/(m²·K)', 'U·A, W/K'], rows, lines: [
        `1. Atitvarų šilumos nuostolių koeficientas: Htr = Σ U·A + tilteliai = ${fn(e.Htr, 2)} W/K.`,
        `2. Vėdinimas ir infiltracija: Hve = ${fn(e.Hve, 2)} W/K (oro kiekis ${fn(e.qv, 0)} m³/h, ${e.recup ? 'rekuperatoriaus naudingumas ' + fn(e.etaRec, 2) : 'be rekuperacijos'}, n50 = ${fn(e.n50, 1)} 1/h).`,
        `3. Bendras koeficientas: H = Htr + Hve = ${fn(e.Htr, 2)} + ${fn(e.Hve, 2)} = ${fn(e.H, 2)} W/K.`,
        `4. Šilumos nuostoliai per šildymo sezoną: ${fn(e.loss, 0)} kWh; pritekėjimai: saulė ${fn(e.gSol, 0)} + vidiniai ${fn(e.gInt, 0)} = ${fn(e.gains, 0)} kWh; panaudojimo koeficientas ${fn(e.util, 3)}.`,
        `5. Šildymo poreikis: Qh = ${fn(e.loss, 0)} − ${fn(e.util, 3)} × ${fn(e.gains, 0)} = ${fn(e.Qh, 0)} kWh per metus (${fn(e.qh, 1)} kWh/m², šildomas plotas ${fn(e.Ah, 1)} m²).`,
        `6. Neatsinaujinanti pirminė energija šildymui: QPRn = ${fn(e.QPRn, 0)} kWh; norminio pastato: ${fn(e.QNPRn, 0)} kWh.`,
        `7. C1 = QPRn / QNPRn = ${fn(e.QPRn, 0)} / ${fn(e.QNPRn, 0)} = ${fn(e.C1, 3)} (A++ riba < ${fn(lim, 2)}, A+ < ${fn(A.C1['A+'], 2)}).`,
        `8. Karštas vanduo: poreikis ${fn(e.Qdhw, 0)} kWh per metus; C2 = ${fn(e.C2, 3)} (A++ riba ≤ ${fn(A.C2['A++'], 2)}).`,
        `9. Atsinaujinanti energija: Kers = ${fn(e.renP, 0)} / ${fn(e.nrenP, 0)} = ${fn(Math.min(e.Kers, 99), 2)} (A++ reikia > 1).`,
        `10. Atitvarų nuostoliai Henv = ${fn(e.Henv, 1)} W/K, A++ atskaitinė vertė ${fn(e.HenvA, 1)} W/K. Rezultatas: klasė ${e.cls}.`,
        'Preliminarus įvertinimas – ne energinio naudingumo sertifikatas.',
      ] };
    },
  };
  ['boundary', 'cover', 'reg-intens', 'reg-height', 'reg-floors', 'reg-dist', 'reg-green', 'reg-pitch'].forEach((k) => { CALC[k] = CALC.site; });

  function norms(p) {
    const C = N.Norms;
    if (!C || !C.checklist) return null;
    const cl = safe(() => C.checklist(p), []);
    return cl.map((c, i) => {
      const fnc = c.state === 'netaikoma' ? null : (c.codes || []).map((k) => CALC[k]).find(Boolean);
      return { i, name: c.name, ref: vis(c.ref), plain: c.plain, codes: c.codes, state: c.state, label: c.label, basis: c.basis, reason: vis(c.reason), calc: fnc ? safe(() => fnc(p, C), null) : null,
        items: (c.items || []).map((f) => ({ title: f.title, text: vis(f.text), val: f.val || '', lim: f.lim || '', fix: vis(f.fix), severity: f.severity })) };
    });
  }
  S.norms = norms;

  const CLS = { atitinka: 'ok', neatitinka: 'bad', nepatikrinta: '', netaikoma: 'ok' };
  function html(p) {
    const L = norms(p);
    if (!L) return '<p class="mu">Normų modelis neįkeltas.</p>';
    const cnt = safe(() => N.Norms.stateCounts(N.Norms.checklist(p)), null);
    let h = `<p class="mu">Kiekviena patikra – su teisės akto punktu ir skaičiavimu, iš kurio gauta būsena. Paprastoje versijoje rodomas tik vienas paaiškinantis sakinys.${cnt ? ` Taikoma patikrų: ${cnt.taikoma} – atitinka ${cnt.atitinka}, neatitinka ${cnt.neatitinka}, nepatikrinta ${cnt.nepatikrinta}; netaikoma ${cnt.netaikoma}.` : ''}</p>
      <div class="st-pre"><b>Patikra pagal projekto modelį – ne ekspertizė.</b> Nuorodos į STR ir kitus teisės aktus padeda rasti reikalavimą; atitiktį tvirtina projekto vadovas ir ekspertizė.</div>`;
    L.forEach((c) => {
      const open = c.state === 'neatitinka' ? ' open' : '';
      h += `<details data-norm="${c.i}" data-state="${c.state}"${open}><summary><b>${c.i + 1}. ${esc(c.name)}</b> <span class="st-flag ${CLS[c.state] || ''}">${esc(c.label)}</span></summary>
        <p><b>Nuoroda:</b> <span data-ref>${esc(c.ref)}</span></p><p class="mu">${esc(c.plain)}</p>`;
      if (c.state === 'netaikoma') h += '<p class="mu">Šiam projektui netaikoma.</p>';
      else {
        h += `<p><b>Tikrinta:</b> ${esc(c.basis || '—')}${c.reason ? ` · ${esc(c.reason)}` : ''}</p>`;
        if (c.calc) {
          h += `<div data-calc><p><b>Skaičiavimas:</b> ${esc(c.calc.title)}</p>`;
          if (c.calc.rows && c.calc.rows.length) h += `<table><thead><tr>${c.calc.head.map((x, j) => `<th${j ? ' class="n"' : ''}>${esc(x)}</th>`).join('')}</tr></thead><tbody>${c.calc.rows.map((r) => `<tr>${r.map((x, j) => `<td${j ? ' class="n"' : ''}>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
          if (c.calc.lines && c.calc.lines.length) h += `<pre class="st-calc">${c.calc.lines.map(esc).join('\n')}</pre>`;
          h += '</div>';
        }
        if (c.items.length) h += `<table data-finds><thead><tr><th>Radinys</th><th class="n">Reikšmė</th><th class="n">Riba</th><th>Ką daryti</th></tr></thead><tbody>${c.items.map((f) => `<tr><td><b>${esc(f.title)}</b><br><span class="mu">${esc(f.text)}</span></td><td class="n">${esc(f.val || '—')}</td><td class="n">${esc(f.lim || '—')}</td><td class="mu">${esc(f.fix || '')}</td></tr>`).join('')}</tbody></table>`;
        else if (!c.calc) h += `<p class="mu">${c.state === 'atitinka' ? 'Visos tikrintos reikšmės atitinka nuorodoje nurodytas ribas – radinių nėra.' : 'Programa šios patikros neatlieka arba trūksta duomenų – tikrina projektuotojas.'}</p>`;
      }
      h += '</details>';
    });
    return h;
  }
  S.tab({ id: 'norms', name: 'Normos', html });
})();
