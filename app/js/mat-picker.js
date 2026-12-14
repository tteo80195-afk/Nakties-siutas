/* V2-E7 (agentas MM): medžiagų parinkiklis savybių skydelyje (grindys, sienos, plytelės, lubos, fasadas, stogas, lauko dangos).
   Variantai imami pagal lizdą iš N.Core.materials (core/materials.js): kiekvienam – peržiūra (N.swatch drobė data-sw), tikras dydis
   iš medžiagos rašto (plytelė, lenta, dailylentė, eglutė…), €/m² iš kainyno (N.Core.materials.pricePerM2 → PriceBook) ir licencija
   (CC0 – ambientCG, savas – procedūrinė). Parduotuvės apdaila (MAT-APD-*, lapas „Apdaila“) – ženkliukas „parduotuvė“, šaltinis ir pakuotė. Mygtukai turi tuos pačius data-* atributus kaip anksčiau (setfloor, setwall, settile, setceil,
   facade, upper, cover), todėl pasirinkimas eina per tą patį app.js veiksmą → N.App.commit() → 3D ir sąmata atnaujinami.
   N.MatPicker.html(group, cur, attr, filter, extraAttr) – vietoje app.js sw() / swF() / dangos sąrašo (app.js kviečia, jei modulis yra);
   N.MatPicker.details(key, pavadinimas, …) – tas pats, suskleistas į <details> (Išorė: fasadas ir stogo danga – skirtuko aukštis, T14). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cm = (mm) => (Math.round(mm) / 10).toString().replace('.', ','); // mm → cm, kablelis
  const m1 = (mm) => (Math.round(mm / 100) / 10).toString().replace('.', ','); // mm → m
  /** N.MAT grupė → lizdai (data/materials/slots.json). */
  const SLOTS = { floor: ['floor'], wall: ['wall.in'], tile: ['wall.in'], ceil: ['ceiling'], facade: ['facade'], roof: ['roof.cover'], out: ['paving', 'deck', 'lawn', 'water'], worktop: ['top'] };
  const M = () => N.Core && N.Core.materials;

  /** Grupės variantai: lizdų medžiagos iš N.Core.materials (tik turinčios N.MAT atitikmenį – projektas saugo N.MAT id), N.MAT tvarka. */
  function options(group, filter) {
    const C = M();
    if (!C) return N.matsOf(group).filter(filter || (() => true));
    const ids = new Set();
    for (const s of SLOTS[group] || []) for (const r of C.forSlot(s, { group })) if (r.legacyId) ids.add(r.legacyId);
    return N.matsOf(group).filter((m) => ids.has(m.id) && (!filter || filter(m)));
  }
  /** Tikras dydis iš medžiagos rašto: „60×60 cm, siūlė 2 mm“, „lenta 18×180 cm“, „tekstūra 2×2 m“. */
  function sizeLabel(p) {
    if (!p) return '';
    const P = p.pattern;
    if (P && P.w) {
      switch (P.type) {
        case 'tiles': return t('{w}×{h} cm, siūlė {j} mm', { w: cm(P.w), h: cm(P.h || P.w), j: String(P.joint != null ? P.joint : 3).replace('.', ',') });
        case 'boards': return P.h ? t('lenta {w}×{h} cm', { w: cm(P.w), h: cm(P.h) }) : t('lenta {w} cm', { w: cm(P.w) });
        case 'siding': return t('dailylentė {w} cm', { w: cm(P.w) });
        case 'herringbone': return t('eglutė {w}×{h} cm', { w: cm(P.w), h: cm(P.h) });
        case 'bricks': return P.h ? t('plyta {w}×{h} cm', { w: cm(P.w), h: cm(P.h) }) : '';
        case 'rooftiles': return t('čerpė {w}×{h} cm', { w: cm(P.w), h: cm(P.h) });
        case 'panels': return t('plokštė {w}×{h} cm', { w: cm(P.w), h: cm(P.h) });
        case 'seam': case 'corrugated': return t('žingsnis {w} cm', { w: cm(P.w) });
        default: break;
      }
    }
    if (p.realSizeMM) return t('tekstūra {w}×{h} m', { w: m1(p.realSizeMM[0]), h: m1(p.realSizeMM[1]) });
    return '';
  }
  const licLabel = (p) => (!p ? '' : p.license === 'CC0' ? 'CC0 · ambientCG' : p.license === 'own' ? t('savas raštas') : p.license);
  /** Kortelės duomenys N.MAT objektui: {rec, pbr, size, lic, price (€/vnt), unit, code}. */
  function info(m) {
    const C = M(), rec = C && C.ofLegacy(m.id);
    if (!rec) return { rec: null, size: '', lic: '', price: m.price ? N.unitPrice(m.price, m.mult).t : null, unit: 'm²', code: m.price || null };
    const p = C.pbr(rec.id), pb = rec.build.price && N.Core.PriceBook && N.Core.PriceBook.get(rec.build.price.code);
    return { rec, pbr: p, size: sizeLabel(p), lic: licLabel(p), price: C.pricePerM2(rec.id), unit: (pb && pb.u) || rec.build.unit || 'm²', code: rec.build.price ? rec.build.price.code : null, mult: rec.build.price ? rec.build.price.mult : 1, shop: rec.shop || null };
  }
  const money = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €');
  /** Mygtukų tinklelis (tas pats .sw / .swb išdėstymas ir data-* atributai kaip anksčiau). */
  function html(group, cur, attr, filter, extraAttr) {
    css();
    const list = options(group, filter);
    return `<div class="sw mp" data-mp-group="${esc(group)}">${list.map((m) => {
      const I = info(m);
      const price = I.price != null ? money(I.price) + '/' + I.unit : '';
      const S = I.shop, dec = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
      const shopTip = S ? [t('Parduotuvėje: {p} €/{u}', { p: dec(S.price), u: S.unit }) + (S.loyalty ? ' (' + t('lojalumo {p} €', { p: dec(S.loyalty) }) + ')' : ''),
        S.pack && S.pack.m2 ? t('Pakuotė: {m} m²', { m: dec(S.pack.m2) }) + (S.pack.unit === 'l' ? ' (' + dec(S.pack.qty) + ' l)' : '') : '', t('Šaltinis: {s}, {d}', { s: S.source, d: S.date }) + (S.assumption ? ' – ' + t('prielaida – tikslinama') : '')].filter(Boolean) : [];
      const tip = [m.name, I.size, I.code ? `${price} (${I.code}${I.mult && I.mult !== 1 ? ' × ' + String(I.mult).replace('.', ',') : ''})` : '', ...shopTip, I.lic ? t('Licencija: {l}', { l: I.rec && I.rec.source ? I.rec.source.license + ' – ' + I.rec.source.name : I.lic }) : ''].filter(Boolean).join('\n');
      const shopLine = S ? `<small class="mp-i mp-src">${esc(S.source.split('/')[0] + (S.pack && S.pack.m2 ? ' · ' + t('pak. {m} m²', { m: dec(S.pack.m2) }) : ''))}</small>` : '';
      return `<button class="swb mp-b${cur === m.id ? ' on' : ''}" data-${attr}="${esc(m.id)}"${extraAttr ? extraAttr(m) : ''} title="${esc(tip)}" data-mp-id="${esc(I.rec ? I.rec.id : '')}"><canvas data-sw="${esc(m.id)}" width="80" height="44"></canvas>${esc(m.short)}` +
        `<em style="font-style:normal;color:var(--mut)">${esc(price)}</em>${S ? (N.UI ? N.UI.badge('shop', null, 'mp-shop') : `<span class="mp-shop">${esc(t('parduotuvė'))}</span>`) : ''}${N.UI && I.price == null ? N.UI.badge('noprice') : ''}${I.size || I.lic ? `<small class="mp-i">${esc([I.size, I.lic].filter(Boolean).join(' · '))}</small>` : ''}${shopLine}</button>`;
    }).join('')}</div>`;
  }
  let cssDone = false;
  function css() {
    if (cssDone || typeof document === 'undefined') return;
    cssDone = true;
    const s = document.createElement('style');
    s.textContent = '.mp .mp-i{display:block;font-size:10px;line-height:1.25;color:var(--mut)}.mp .swb{min-height:96px}' +
      '.mp .mp-shop{align-self:flex-start;font-size:9.5px;line-height:1;padding:2px 5px;border-radius:6px;background:var(--acc);color:#fff;font-weight:600;letter-spacing:.02em}';
    document.head.appendChild(s);
  }
  /** Suskleidžiamas parinkiklis (kaip Modulio C „Viršutinių aukštų fasadas“): <details> numatytai uždarytas, santraukoje – dabartinis
      pasirinkimas (pavadinimas, €/m²). Atvėrimo būsena prisimenama perpiešiant skydelį (open[key]). */
  const open = {};
  function details(key, title, group, cur, attr, filter, extraAttr) {
    const m = N.MAT && N.MAT[cur], I = m ? info(m) : null;
    const curTxt = m ? m.short + (I && I.price != null ? ' · ' + money(I.price) + '/' + I.unit : '') : '–';
    return `<details id="mp-${esc(key)}" class="mp-d"${open[key] ? ' open' : ''} ontoggle="N.MatPicker.open['${esc(key)}'] = this.open" style="margin-top:14px">` +
      `<summary><b>${esc(t(title))}</b>: ${esc(curTxt)}</summary>${html(group, cur, attr, filter, extraAttr)}</details>`;
  }
  N.MatPicker = { SLOTS, options, info, sizeLabel, html, details, open };
})();
