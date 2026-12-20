/* ARCHITEKTURA-v2 (agentas S5). Viena angos (lango / durų) kiekių ištrauka, kaina ir lango Uw.
   N.Core.openingLines(o) → [{stage, id, qty, mult, add, name, unit, f}] – sąmatos eilutės vienai angai (perkelta iš estimate.js „Langai ir durys“):
     langas – KAT gaminys (vnt, N.katWindow) arba m² pagal stilių / rėmą; montavimas LAN-06 (m²); palangės LAN-07 / LAN-08 (m, kai palangė > 0);
     durys – 1 vnt. × daugiklis + rankenos priedas (N.HANDLES). f – kiekio pagrindimo tekstas (GRK-13).
   N.Core.openingCost(o) → € – Σ eilučių (kaina – N.Core.PriceBook, kaip sąmatos eilutės: (m + d) × daugiklis × kiekis + priedas × kiekis).
     Naudoja sąmata (estimate.js) ir angų žiniaraštis (opening-sched.js) – žiniaraščio suma = sąmatos langų ir durų eilutės.
   N.Core.U_WIN – rėmų Uw lentelė, W/(m²·K); N.Core.winU(o) – lango Uw: rėmas + 0,05 trigubo stiklo stiliui (LAN-05) − 0,05 neatidaromam.
     Naudoja energinis naudingumas (norms.js), šilumos nuostoliai (engineering.js, per N.Norms.U.winOf) ir angų žiniaraštis.
   Senieji vardai N.openingLines / N.openingCost – ploni apvalkalai. Kraunamas prieš model.js; N.WIN_*, N.DOOR_TYPES, N.HANDLES,
   N.katWindow ir kainos skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const nf = (v) => (N.fmtN ? N.fmtN(v, 2) : String(+(+v).toFixed(2)));

  C.U_WIN = { pvc: 0.9, pvcl: 0.9, pvcAnt: 0.9, pvc2: 1.2, pvcA: 0.75, woodal: 0.8, alu: 1.0, wood: 0.9 };
  C.winU = (o) => {
    const st = (N.WIN_STYLES && N.WIN_STYLES[o.style]) || {};
    return (C.U_WIN[o.frame] || 0.9) + (st.price === 'LAN-05' ? 0.05 : 0) - (st.opens === 0 ? 0.05 : 0);
  };

  C.openingLines = (o) => {
    if (o.kind === 'window') {
      const st = N.WIN_STYLES[o.style] || N.WIN_STYLES.single;
      const fr = N.WIN_FRAMES[o.frame] || N.WIN_FRAMES.pvc;
      const a = (o.w * o.h) / 1e4, a2 = +a.toFixed(2);
      const kw = N.katWindow && N.katWindow(o); // tikslus kainų katalogo (KAT) langas – vieneto kaina
      const aF = `lango anga ${nf(o.w / 100)} × ${nf(o.h / 100)} m = ${nf(a)} m²`;
      // TK-311 (TIKSLUMAS): stiliaus kodas (HST – LAN-05) kainų lape be profilio – laikomas PVC gaminio kaina; kitam rėmui medžiagų dalis
      // dauginama iš rėmų kainų santykio (rėmo kodas ÷ LAN-01), kaip kitiems langams rėmas keičia kainą (prielaida – tikslinama;
      // montavimas d nekinta). Anksčiau rėmas HST kainos nekeitė – aliuminis kainavo tiek pat kiek PVC.
      const PB = C.PriceBook;
      const sp = !kw && st.price && PB ? PB.get(st.price) : null, fp = sp && PB.get(fr.price), rp = sp && PB.get(N.WIN_FRAMES.pvc.price);
      // TK-311 (2026-12-14, patikslinta): langų rėmų santykis HST gaminiui per didelis (aliuminis 455 ÷ 185 = ×2,46 → ~1 500 €/m² medžiagų).
      // Rinkos duomenys: aliuminio pakeliamos-stumdomos durys ~1,5–2 × PVC (trade2base.com 2026: 2 varčių PVC £1 300–2 200, Al £2 500–5 000+;
      // vufold.co.uk Al lift-and-slide ~£780–820/m²) – riba HST_K_MAX (prielaida – tikslinama kainų pokalbyje).
      const HST_K_MAX = N.HST_K_MAX || { alu: 1.6, woodal: 1.5, wood: 1.4 };
      const kRaw = sp && fp && rp && rp.m > 0 && fr.price !== N.WIN_FRAMES.pvc.price ? fp.m / rp.m : 1;
      const kKey = Object.keys(N.WIN_FRAMES).find((key) => N.WIN_FRAMES[key] === fr);
      const k = HST_K_MAX[kKey] ? Math.min(kRaw, HST_K_MAX[kKey]) : kRaw;
      const sAdd = k !== 1 ? sp.m * (k - 1) : 0;
      const out = [kw
        ? { stage: 'openings', id: kw.id, qty: 1, name: kw.name, unit: 'vnt', f: `1 langas ${o.w}×${o.h} (katalogo gaminys)` }
        : Object.assign({ stage: 'openings', id: st.price || fr.price, qty: a2, name: `${fr.name} langas, ${st.name.toLowerCase()} ${o.w}×${o.h}`,
          f: aF + (sAdd ? `; ${fr.name} profilis: ${st.price} medžiagos ${nf(sp.m)} €/m² × rėmų kainų santykis ${fr.price} ÷ ${N.WIN_FRAMES.pvc.price} = ${nf(fp.m)} ÷ ${nf(rp.m)}${k < kRaw ? `, HST riba ×${nf(k, 2)} (rinkos duomenys)` : ''} (prielaida – tikslinama)` : '') },
        fr.mult ? { mult: fr.mult } : null, sAdd ? { add: +sAdd.toFixed(2) } : null)]; // fr.mult – rėmo / profilio kainos daugiklis (apdaila-langai.js; kitiems rėmams nėra)
      out.push({ stage: 'openings', id: 'LAN-06', qty: a2, f: aF });
      if (o.sill > 0) {
        const sF = `palangės ilgis = lango plotis ${nf(o.w / 100)} m`;
        const xF = `išorinė palangė = angos plotis ${nf(o.w / 100)} m + 2 × 5 cm = ${nf((o.w + 10) / 100)} m (R-WIN-SILL, Modulis C)`;
        out.push({ stage: 'interior', id: 'LAN-07', qty: o.w / 100, f: sF }, { stage: 'facade', id: 'LAN-08', qty: (o.w + 10) / 100, f: xF });
      }
      return out;
    }
    const dt = N.DOOR_TYPES[o.type] || N.DOOR_TYPES['int-flat'];
    if (!dt.price) return [];
    const hd = ((N.HANDLES[o.handle] || N.HANDLES.lever).add || 0) * (C.PriceBook ? C.PriceBook.market.price : 1); // rankena – katalogo kaina: rinka +10 %
    return [{ stage: dt.ext ? 'openings' : 'interior', id: dt.price, qty: 1, mult: dt.mult || 1, add: hd, name: dt.name + ` ${o.w}×${o.h}`, f: `1 vnt. ${o.w}×${o.h} cm` }];
  };

  C.openingCost = (o) => C.openingLines(o).reduce((s, x) => {
    if (!(x.qty > 0)) return s;
    const mult = x.mult == null ? 1 : x.mult;
    const pr = C.PriceBook ? C.PriceBook.get(x.id) : N.PRICES && N.PRICES[x.id];
    if (!pr) return s;
    return s + (pr.m + pr.d) * mult * x.qty + (x.add || 0) * x.qty;
  }, 0);

  // senieji vardai
  N.openingLines = C.openingLines;
  N.openingCost = C.openingCost;
})();
