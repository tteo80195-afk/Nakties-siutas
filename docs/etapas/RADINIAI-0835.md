# Naujoko radiniai – kas taiso (koordinatorius, 2026-12-28 08:35 UTC)

Pilnas aprašas su atkartojimu ir kadrais: `git show origin/darbas/e1228-naujokas:docs/kritika/e1228-naujokas-1.md`. Tai paprastos versijos klaidos, ne naujos funkcijos. Tas pats standartas: priežastis, testas prieš ir po, kadras, commit. Pirma **A**, tada dabartinis planas, tada **B**. Nespėjus iki 10:45 – likutis su priežastimi būsenoje.

| Kam | A (prieš kitus darbus) | B |
|---|---|---|
| PAGRINDINIS | R3 dvi skirtingos kainos viename ekrane po „Atšaukti / Grąžinti“ (233 441 ir 233 101 €); R37 gidas „Parodyk už mane“ prilipdo kambarį be durų ir +10 808 €; R1 iš viršaus be stogo nėra baldų ir apdailos (pirma atkartoti lygiuose „Žema“, „Vidutinė“ ir „Aukšta“: gal tai tik žemo lygio taupymas) | R2, R6 rūsys iš viršaus ir juodos juostos; R10 pilkas ekranas vilkiant; R12; R19; R26 „kraunasi“; R30, R32, R33, R38–R40; R22, R35 |
| IŠORĖ | R4 pakeitus stogą pasikeičia fasadas, o skydelis rodo seną | R5 šlaitas nesimato; R15 šablonų aprašai prieštarauja; R34, R36; R23 PDF tekstas ant poraštės (`pdf-client.js`) |
| VIDUS | R17 vartotojas mato vidinius užrašus („duomenų ir kainos dar nėra“); R18 terasa padedama ant tako | R7–R9 virtuvės planuotojas; R11; R16; R20; R25; R28; R29; R31; R41 |
| STATYBININKAS | R21 paprastoje versijoje PDF pirmiausia siūlo 53 puslapių paketą – numatytas turi būti trumpas kliento PDF (su VIDUS dėl mygtuko) | R24 raudoni įspėjimai šablono PDF: šalinti priežastį arba ramiai paaiškinti; R23 savo lapuose |
| KOKYBĖ | testas: kaina ir trukmė viršuje = „Sąmatoje“ po kiekvieno Atšaukti / Grąžinti (R3) | testas: vartotojui nematomi vidiniai užrašai (R17) |

**R20 (koordinatoriaus sprendimas, savininkas dar gali pakeisti):** paprastoje versijoje kol kas rodomas vienas skaičius visur, be „su rizikomis“ intervalo. Pagrindas – savininko 12-20 taisyklė „rezervo eilutės nėra, rinka +10 %“. Intervalo skaičiavimo neištrinti, tik nerodyti paprastoje versijoje.

Suliejimo pastaba: PAGRINDINIS sulieja `darbas/e1228-statybininkas` kartu su KOKYBĖS grindų U testais (žr. KOKYBĖS būseną).
