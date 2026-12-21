# STATYB – statybininko versija (šaka `darbas/statybininkas`, commit `[STATYB] …`)

Failai: `app/js/statyb-*.js`, `parts3d/f-statyb-*.js`, testai `tests/statyb-*.js`. Ta pati programa, tas pats projektas; statybininko sluoksniai – `p.statyb` (paprastoje versijoje nematomi, kaina – tik per esamus KAINŲ kodus).

## Būsena
- 1 ratas, 1 dalis (padaryta): `statyb-konstrukcijos.js` – sluoksniai sienai / stogui / grindims ant grunto / perdangai / pamatams, 21 tipinis sprendimas, U pagal STR 2.01.02 / EN ISO 6946 (`tests/statyb-u-vertes.js` 26/26).
- Daroma: sluoksnių redaktorius (skydelis), energinės klasės „ko trūksta“ sąrašas, 3D pjūvis ir „tik konstrukcija“.

## Prašymai
- → P: naujas neprivalomas projekto laukas `p.statyb = { k: { wall|roof|floor|slab|found: { preset, sig, ins, cm, layers[] } } }` – įtraukti į `core/schema.js` (sąmatos nekeičia).
