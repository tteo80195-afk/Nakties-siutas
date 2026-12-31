# KOKYBĖ e1230 – būsena (`darbas/e1230-kokybe`)

Savininko nurodymu (12-30 23:07 UTC, per koordinatorių) baigiami tik greiti vartai; suliejimų, skelbimų ir verdiktų nebebus.

## Vyksta
Greitų vartų savitikra (paskelbta + dabartinė, ta pati programa) – antrą kartą nuo ~00:35 UTC, po matuoklio pataisų.

## Radinys → VIDUS (programos kodo nekeičiau)
**Tas pats šablonas kaskart kainuoja kitaip.** `inf-2a-0r-3m-03`, atidarytas 4 kartus iš eilės paskelbtoje `1bed919f`: 205 648 / 205 797 / 205 747 / 205 648 €.
- Žingsniai: Pradžia → tas šablonas → užsirašyti „Kaina dabar“ → atidaryti tą patį šabloną iš naujo → suma kita; sąmatoje skiriasi tik eilutė „Šviestuvai: pakabinamas šviestuvas, …“.
- Priežastis: `app/js/autofurnish.js` `lightRoom` – modelis parenkamas pagal kambario `id` maišą, o `id` atsitiktinis (`N.uid`).
- Taisyti: sėklai imti pastovius dalykus (kambario pavadinimas, tipas, vieta), ne `id`.
- Pastebėta bent 4 šablonuose (`inf-2a-0r-2m-02`, `inf-ma-0r-2m-03`, `inf-2a-0r-3m-03`, `inf-ma-0r-2m-04`); pilnai per visus 323 neskaičiuota.
