# STATYB – statybininko versija (šaka `darbas/statybininkas`, commit `[STATYB] …`)

Failai: `app/js/statyb-*.js`, `parts3d/f-statyb-*.js`, testai `tests/statyb-*.js` (`u-vertes` 26/26 be naršyklės, `versijos` 30/30). Tas pats projektas abiejose versijose; statybininko sluoksniai – `p.statyb` (paprastoje versijoje nematomi; kaina – tik per esamus KAINŲ kodus).

## Būsena
- Padaryta: sluoksnių redaktorius (siena, stogas, grindys ant grunto, perdanga, pamatai; 21 tipinis sprendimas; U pagal STR 2.01.02 / EN ISO 6946) ir skirtukas „Energinė klasė“ (reikalavimai A+ / A++, „ko trūksta“, n50 laukas; pažymėta „preliminarus – ne sertifikatas“; skaičiuoja tik `N.Norms.energy`).
- Daroma: 3D pjūvis su sluoksniais ir režimas „tik konstrukcija“ (`parts3d/f-statyb-pjuvis.js`).

## Prašymai
- → P: mano kabliukai tavo failuose – `app/index.html` (3 `<script>` prieš EKRANAS) ir `norms.js` (`uWallOf`, `uRoof`, `uRoofLow`, `uFloor` per `N.Statyb.uAdj`; be `p.statyb` – tas pats skaičius, `energija-patikra` žalia). Laukas `p.statyb = { k: { wall|roof|floor|slab|found: { preset, sig, ins, cm, layers[] } } }` – įtraukti į `core/schema.js`.
- → K: tipiniams sprendimams be savo įkainio (plytų mūras su klinkeriu, CLT siena ir perdanga, monolitinė g/b siena, kiaurymėtosios plokštės) kaina dabar pagal artimiausią kodą ir pažymėta „tikslinama“ – reikia kodų SIE / PER.
