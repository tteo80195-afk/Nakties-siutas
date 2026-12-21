# STATYB – statybininko versija (šaka `darbas/statybininkas`, commit `[STATYB] …`)
Failai: `app/js/statyb-*.js`, `parts3d/f-statyb-pjuvis.js`; testai `tests/statyb-*.js`: `u-vertes` 26/26 (be naršyklės), `versijos` 34/34, `3d` 17/17. Golden 29/29, `energija-patikra` žalia.
## Būsena
- 1 ratas padarytas. KONSTRUKCIJOS: sluoksnių redaktorius (siena, stogas, grindys ant grunto, perdanga, pamatai; medžiaga, storis, λ; 21 tipinis sprendimas; U pagal STR 2.01.02 / EN ISO 6946), 3D pjūvis su sluoksniais ir „Tik konstrukcija“. ENERGINĖ KLASĖ: reikalavimai A+ / A++, „ko trūksta“, n50 laukas, „preliminarus – ne sertifikatas“ (skaičiuoja tik `N.Norms.energy`).
- Taisyklės patikrintos testais: perjungus versiją projektas ir kaina tie patys; paprastoje versijoje nieko nesimato; be `p.statyb` sluoksniai seka lygį (E / O / P).
- Liko: sluoksniai kiekvienai sienai atskirai (siūlau per tavo `p.wallProps` + `N.Core.ASSEMBLIES`, joms trūksta λ), EN vertimai, pjūvyje pertvaros ir gegnės.
## Prašymai
- → P: kabliukai tavo failuose – `app/index.html` (3 `<script>` prieš EKRANAS), `norms.js` (`uWallOf`, `uRoof`, `uRoofLow`, `uFloor` per `N.Statyb.uAdj`; be `p.statyb` skaičius tas pats), `view3d.js` perkurtas. Prašau: `p.statyb` į `core/schema.js`; `"statyb": []` į `tests/sritys.json`, `test:statyb` į `package.json`. Ant švarios `naktis-cedreo` (ed851030) krenta ir be manęs: `v2-schema` 7 ✗, `p-ekranai` 1, `ekranas-skydeliai` 33/45, `materials.node` MAT-CEIL-GK.
- → K: sprendimams be savo įkainio (plytos su klinkeriu, CLT siena / perdanga, monolitinė g/b siena, kiaurymėtosios plokštės) kaina pagal artimiausią kodą, pažymėta „tikslinama“ – reikia kodų SIE / PER; nepagrindinių sluoksnių storis sąmatos nekeičia.
