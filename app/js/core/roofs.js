/* N.Core.roofs (ARCHITEKTURA-v2, E9 „Keli stogai“, agentas E3): vienas visų namo stogų sąrašas – kiekvienas stogas dengia savo tūrį.
   Įrašai (N.Core.roofs.list(p)):
     main     – pagrindinis stogas (saugomas p.roof; viršutinio aukšto patalpos be atskirų stogų);
     part     – atskiri stogai p.roofs[] (priestatas, garažas; T2 automatinis garažo stogas – toks pat įrašas su auto: true);
     exposed  – atviros žemesnių aukštų dalys be aukštesnio aukšto virš jų (išvesti iš plano, nesaugomi): plokščias stogas
                arba terasa pagal p.roof.exposed; rūsio dalis – lauko danga (ground).
   Kiekvienas įrašas: { id, kind, level, rooms: [id], type, finish, asm, auto, derived, R (saugomas objektas arba null), rec (RoofGeo įrašas) }.
   asm – sluoksnių rinkinys (data/assemblies/ASM-ROOF-*.json): R.asm, jei autorius parinko, kitaip pagal tipą (šlaitinis / plokščias).
   Geometrija ir kiekiai – N.RoofGeo.model(p) (roofs + exposed); dengimo patikra – N.RoofGeo.covers(p, pt, li).
   p.roof lieka pagrindinio stogo saugykla (≈ 210 v1 kvietimų; projektų klonai keičia q.roof tiesiogiai), todėl pagrindinis stogas
   į p.roofs nekopijuojamas – dvi kopijos išsiskirtų. Įkeliamas PRIEŠ model.js: N.RoofGeo naudojamas tik kviečiant. */
(function () {
  const N = (window.N = window.N || {});
  const Core = (N.Core = N.Core || {});
  const LIB = () => Core.ASSEMBLIES || {};
  const isRoofAsm = (id) => !!(id && LIB()[id] && LIB()[id].kind === 'roof');

  /** Numatytasis stogo rinkinys pagal tipą: plokščias (flat, green, terrace, exposed) – ASM-ROOF-FLAT, kiti – ASM-ROOF-PITCHED. */
  function defaultAsm(type, flat) {
    const L = LIB();
    const hit = Object.keys(L).find((k) => L[k].kind === 'roof' && (L[k].types || []).includes(type));
    if (hit) return hit;
    return flat ? 'ASM-ROOF-FLAT' : 'ASM-ROOF-PITCHED';
  }
  const asmOf = (R, type, flat) => (R && isRoofAsm(R.asm) ? R.asm : defaultAsm(type, flat));

  /** Visi stogai vienu sąrašu (main → part → exposed). */
  function list(p) {
    const RG = N.RoofGeo;
    if (!RG || !p || !Array.isArray(p.rooms)) return [];
    const m = RG.model(p);
    const out = [];
    (m.roofs || []).forEach((r) => {
      const main = r.id === 'main';
      const R = main ? p.roof : r.R || null;
      const flat = !!r.flat || !!(N.ROOF_TYPES[r.type] || {}).flat;
      const rooms = main ? p.rooms.filter((q) => q.level === r.level && !N.isOutdoor(q) && !RG.partRoomIds(p, r.level).has(q.id)).map((q) => q.id) : (r.rooms || []).slice();
      out.push({ id: r.id, kind: main ? 'main' : 'part', level: r.level, rooms, type: r.type, finish: r.finish || null, asm: asmOf(R, r.type, flat), auto: !!(R && R.auto), derived: false, legacy: !!r.legacy, R, rec: r });
    });
    (m.exposed || []).forEach((e) => {
      const rooms = p.rooms.filter((q) => q.level === e.level && !N.isOutdoor(q) && e.rects.some((x) => N.G.inPoly(N.G.centroid(q.pts), [[x.r[0], x.r[1]], [x.r[2], x.r[1]], [x.r[2], x.r[3]], [x.r[0], x.r[3]]]))).map((q) => q.id);
      out.push({ id: e.id, kind: 'exposed', level: e.level, rooms, type: e.ground ? 'paving' : e.terrace ? 'terrace' : 'flat', finish: e.finish, asm: e.ground ? null : defaultAsm('exposed', true), auto: true, derived: true, legacy: false, R: null, rec: e });
    });
    return out;
  }
  /** Stogas pagal id (main, rf-…, exp<aukštas>). */
  const byId = (p, id) => list(p).find((r) => r.id === id) || null;
  /** Patalpos stogas: atskiras stogas, kurio rooms turi patalpą; kitaip – atvira dalis, kurioje ji yra; kitaip – pagrindinis. */
  function ofRoom(p, roomId) {
    const L = list(p);
    return L.find((r) => r.kind === 'part' && r.rooms.includes(roomId)) || L.find((r) => r.kind === 'exposed' && r.rooms.includes(roomId)) || L.find((r) => r.kind === 'main' && r.rooms.includes(roomId)) || null;
  }

  Core.roofs = { list, byId, ofRoom, defaultAsm, asmOf, isRoofAsm };
})();
