# Namo konfigūratorius – taisyklės agentams

## Trečiųjų šalių ištekliai ir licencijos

Leistinos licencijos (savininko sprendimas, 2026-12-14):

| Licencija | Pavyzdžiai | Sąlygos |
|---|---|---|
| CC0 | Poly Haven (HDRI, tekstūros, modeliai), ambientCG (PBR medžiagos) | Priskyrimas nebūtinas, bet šaltinį įrašyti į `docs/licencijos.md` |
| MIT | three-gpu-pathtracer, three.js | Licencijos tekstą palikti failo antraštėje arba `docs/licencijos.md` |
| Zlib | pmndrs/postprocessing | Licencijos tekstą palikti, pakeistas versijas pažymėti |

Kitos licencijos (GPL, CC BY-NC, CC BY-SA, „nemokama asmeniniam naudojimui“, be licencijos ir pan.) **nenaudojamos**, kol jų nepatikrina koordinatorius ir neįrašo čia.

Kiekvienam pridėtam failui (biblioteka, tekstūra, HDRI, modelis) `docs/licencijos.md` įrašyti: pavadinimą, šaltinio URL, licenciją, datą ir kur naudojama.

## Kitos taisyklės

- Repozitorija vieša: jokių slaptažodžių, raktų ar asmeninių duomenų.
- Į `main` nepushinti; darbas eina į šaką `naktis-cedreo`.
- `app/js/view3d.js` = `cat parts3d/*.js` – po bet kurio `parts3d/` pakeitimo perkurti.
- Testai su Playwright naudoja `listen(0)` (laisvą prievadą).
- Vartotojui matomuose tekstuose nėra kūrėjų žymų („TODO-patikrinti“ rodoma kaip „prielaida – tikslinama“).
