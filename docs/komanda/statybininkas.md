# STATYB – statybininko versija (šaka `darbas/statybininkas`, commit `[STATYB] …`)

Failai: `app/js/statyb-*.js`, `parts3d/f-statyb-pjuvis.js`, testai `tests/statyb-*.js` (`u-vertes` 26/26 be naršyklės, `versijos` 30/30, `3d` 17/17). Tas pats projektas abiejose versijose; statybininko sluoksniai – `p.statyb` (paprastoje versijoje nematomi; kaina – tik per esamus KAINŲ kodus).

## Būsena
- 1 ratas padarytas: (1) KONSTRUKCIJOS – sluoksnių redaktorius (siena, stogas, grindys ant grunto, perdanga, pamatai; 21 tipinis sprendimas; U pagal STR 2.01.02 / EN ISO 6946), 3D pjūvis su sluoksniais ir „Tik konstrukcija“ (3D juosta → „Konstrukcija“); (2) ENERGINĖ KLASĖ – reikalavimai A+ / A++, „ko trūksta“, n50 laukas, pažymėta „preliminarus – ne sertifikatas“ (skaičiuoja tik `N.Norms.energy`).
- Liko: EN vertimai (`i18n-en-statyb.js`), pjūvyje – pertvaros ir stogo konstrukcija (gegnės), sluoksniai kiekvienai sienai atskirai (dabar – visoms išorinėms).

## Prašymai
- → P: mano kabliukai tavo failuose – `app/index.html` (3 `<script>` prieš EKRANAS), `norms.js` (`uWallOf`, `uRoof`, `uRoofLow`, `uFloor` per `N.Statyb.uAdj`; be `p.statyb` – tas pats skaičius, `energija-patikra` žalia), `view3d.js` perkurtas. Prašau: `p.statyb` į `core/schema.js`; `"statyb": []` į `tests/sritys.json` ir `test:statyb` į `package.json`.
- → K: tipiniams sprendimams be savo įkainio (plytų mūras su klinkeriu, CLT siena ir perdanga, monolitinė g/b siena, kiaurymėtosios plokštės) kaina dabar pagal artimiausią kodą ir pažymėta „tikslinama“ – reikia kodų SIE / PER; nepagrindinių sluoksnių storis sąmatos nekeičia.
