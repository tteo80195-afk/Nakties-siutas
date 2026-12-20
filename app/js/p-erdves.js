/* Namo konfigūratorius – E13b (P): erdvės, kurios užpildo aukšto kontūrą, bet nėra gyvenamos patalpos.
   Įkeliamas po catalog.js (papildo N.ROOM_TYPES ir N.ROOM_ORDER); pagalbinės N.isVoid / N.isAttic / N.isSpace – model.js.

   'void' – Tuštuma (antresolė / atvira erdvė) viršutiniame aukšte:
     • grindų plokštės nėra (core/structure.js perdangos – iš N.Core.areas axis, kuriame tuštumos nėra; 3D – b-build.js be grindų ir perdangos);
     • apatinio aukšto patalpa po ja – be lubų toje vietoje (3D dvigubas aukštis), sąmatoje lubų plotas be tuštumos dalies;
     • į naudingąjį, bendrąjį ir statybinį plotą neįskaičiuojama (core/areas.js), apdaila, šildymas ir normos netaikomi;
     • išorės sienos ir stogas tęsiasi (sienos kyla iš patalpų kraštų, stogas statomas virš viršutinio aukšto pėdsako, kuriame tuštuma yra);
     • kraštas prie atviros tos pačios aukšto patalpos (koridorius, holas, svetainė… – N.VOID_OPEN) – be sienos, su turėklu
       (N.levelGeom(p, li).rails; 3D – parts3d/b5-erdves.js; sąmatoje – LAI-04 „turėklai“, m); prie miegamojo, vonios ir pan. – siena;
     • apačioje turi būti patalpa – kitaip švelnus įspėjimas (norms.js).
   'attic' – Pastogė (neįrengta): grindys / perdanga yra, be apdailos (grindų dangos, lubų, dažų), nešildoma; į naudingąjį ir bendrąjį plotą
     neįskaičiuojama – rodoma atskira eilute „Neįrengta pastogė“ (NT kadastro taisyklės: neįrengtos pastogės į bendrąjį plotą neįeina –
     prielaida – tikslinama), normos netaikomos; į stogo pėdsaką įeina, todėl stogas dengia visą pastatą.
   r.ceilH (cm, neprivaloma) – patalpos lubų aukštis, ≤ aukšto aukščio: 3D lubos tame aukštyje, sąmatoje sienų plotas ir normų aukščio patikra.
     Aukštesnės už aukštą lubos daromos tuštuma viršutiniame aukšte virš patalpos (dvigubas aukštis). */
(function () {
  const N = (window.N = window.N || {});
  if (!N.ROOM_TYPES) return;
  N.ROOM_TYPES.void = { name: 'Tuštuma (antresolė)', c: '#fbfcfe', floor: 'fl-concrete', wall: 'paint-white', space: 'void', hint: 'Tuštuma (antresolė / atvira erdvė): be grindų, apatinė patalpa – dvigubo aukščio; ne plotas' };
  N.ROOM_TYPES.attic = { name: 'Pastogė (neįrengta)', c: '#ebe6dc', floor: 'fl-concrete', wall: 'paint-white', space: 'attic', hint: 'Neįrengta pastogė: grindys be apdailos, nešildoma; ne naudingasis plotas' };
  if (N.ROOM_ORDER && !N.ROOM_ORDER.includes('void')) N.ROOM_ORDER.push('void', 'attic');

  /** Lubų aukštis patalpoje, cm: r.ceilH (jei 50 … aukšto aukštis), kitaip – aukšto aukštis. */
  N.roomCeilH = (p, r) => {
    const L = (N.getLevel && N.getLevel(p, r.level)) || { height: 280 };
    const c = +r.ceilH;
    return c >= 50 && c < L.height ? c : L.height;
  };
  /** Tuštumos (aukštas li + 1) dalis virš patalpos r, m² – lubų nėra (apatinė patalpa dvigubo aukščio). Iškilios tuštumos – tikslus kirtimas,
   *  kitos – pagal tinklelį kas 20 cm. */
  N.voidOver = (p, r) => {
    const G = N.G, vs = p.rooms.filter((q) => q.level === r.level + 1 && N.isVoid(q) && q.pts.length >= 3);
    if (!vs.length || !G) return 0;
    const b = G.bbox(r.pts);
    let a = 0;
    vs.forEach((v) => {
      const vb = G.bbox(v.pts);
      if (vb.x1 <= b.x0 || vb.x0 >= b.x1 || vb.y1 <= b.y0 || vb.y0 >= b.y1) return;
      const x0 = Math.max(b.x0, vb.x0), x1 = Math.min(b.x1, vb.x1), y0 = Math.max(b.y0, vb.y0), y1 = Math.min(b.y1, vb.y1), S = 20;
      for (let x = x0 + S / 2; x < x1; x += S) for (let y = y0 + S / 2; y < y1; y += S) if (G.inPoly([x, y], r.pts) && G.inPoly([x, y], v.pts)) a += S * S;
    });
    return a / 1e4;
  };
  /** Turėklų atkarpos aukšte li (tuštumos kraštai prie atvirų patalpų) ir jų ilgis, m. */
  N.voidRails = (p, li) => ((N.levelGeom(p, li) || {}).rails || []);
  N.voidRailLen = (p) => p.levels.reduce((s, l) => s + N.voidRails(p, l.idx).reduce((m, q) => m + N.G.dist(q.a, q.b) / 100, 0), 0);

  // Sąmata: antresolės turėklas (tuštumos kraštas prie atvirų patalpų) – LAI-04 „Laiptų turėklai“, m (atskiro kodo kainyne nėra – prielaida)
  if (N.Core && N.Core.takeoff && N.Core.takeoff.ext) N.Core.takeoff.ext((p, X, add) => {
    p.levels.forEach((l) => {
      const rs = N.voidRails(p, l.idx);
      if (!rs.length) return;
      const len = rs.reduce((m, q) => m + N.G.dist(q.a, q.b) / 100, 0);
      add('interior', 'LAI-04', +len.toFixed(1), { name: 'Antresolės turėklas – ' + N.levelName(l.idx).toLowerCase(), level: l.idx,
        b: X.B('tuštumos (antresolės) kraštai prie atvirų patalpų ' + N.fmtN(len, 2) + ' m (kaina – kaip laiptų turėklų LAI-04; prielaida – tikslinama)', rs.map((q) => ({ k: 'seg', li: l.idx, a: q.a, b: q.b, t: 5 }))) });
    });
  });

  // Plane: tuštuma – įstrižas brūkšniavimas, pastogė – taškai (plan2d.js spalvą ima iš T.c; čia – CSS pagal tą spalvą, plan2d nekeičiamas)
  if (typeof document !== 'undefined' && document.head && !document.getElementById('p-erdves-css')) {
    const add = () => {
      if (document.getElementById('p-erdves-css')) return;
      const st = document.createElement('style');
      st.id = 'p-erdves-css';
      st.textContent = 'polygon.room[style*="#fbfcfe"]{fill:url(#p-void-hatch)!important}polygon.room[style*="#ebe6dc"]{fill:url(#p-attic-dots)!important}';
      document.head.appendChild(st);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
      svg.style.position = 'absolute';
      svg.innerHTML = '<defs><pattern id="p-void-hatch" patternUnits="userSpaceOnUse" width="12" height="12" patternTransform="rotate(45)"><rect width="12" height="12" fill="#fbfcfe"/><line x1="0" y1="0" x2="0" y2="12" stroke="#9fb3c8" stroke-width="1.4"/></pattern>'
        + '<pattern id="p-attic-dots" patternUnits="userSpaceOnUse" width="10" height="10"><rect width="10" height="10" fill="#ebe6dc"/><circle cx="5" cy="5" r="1.2" fill="#a39a88"/></pattern></defs>';
      document.body.appendChild(svg);
    };
    if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  }
})();
