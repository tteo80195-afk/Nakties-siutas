# BOKŠTAI – būsena (2026-12-28 13:45 UTC)

**Padaryta**
- Perkrovos ir atramos (`1ef0049e`): visi 14 šablonų ≤ 100 %, neatremtų dalių nėra (`perkrovos.test.js`, 14/14). Taisytas pastatas: sijos pagal įlinkį, kolonos pagal klupdymą, tikri paramos plotai, šachtų angos.
- Siluetai (`e75afa90`, `18f90ce2`): super-80 – 4 pakopos, karūna su stiebu; butų bokštas – 38×36 m, balkonai pakaitomis, sodas ant stogo.
- Vestibiulis, biurai, posėdžiai, butai įrengti per `vidus/irenk`; kvartalo ir nuomos namo 1 a. parduotuvės su baldais.
- Butų numeriai: `butai[].numeris` ir `butai[].vieta` (bokšte 1203, daugiabutyje iš eilės pagal laiptines). Testas: numeriai skirtingi, žyma savo buto viduje.
- Vėjo poslinkis buvo per mažas. Pridėta: supleišėjęs betonas 0,5·Ecm, angų nuostolis 0,6, šlytis, antros eilės poveikis. miesto-biurai 2,8 → 4,5 cm (H/2990), super-80 15,5 → 21,6 cm (H/1475). Riba H/500.
- Greitis: tų pačių patalpų baldai skaičiuojami kartą (modelis nepakito, sutikrinta maišos kodu). `narsykle-greitis` žalias.
- Atsitiktiniai deriniai po pakeitimų: bokštas 80 + 60, daugiabutis 40 – 0 klaidų. Kvietimų ≤ 157.

- Kadrai peržiūrėti akimis: lauke, aukštas, pjūvis, viduje, planas, telefonas 390 px (butų bokštas, super-80, plytų, kvartalas, nuomos).

**Liko** – laukiu naujo `kurimas` (STATYB liftai) ir perkrovas tikrinsiu iš naujo.

**Nepatikrinta / prielaidos**
- 0,5·Ecm, angų 0,6, poliai qb/qs, liftų srauto tikslai, laiptų plotis žmogui – projektavimo praktika, ne LT norma. Vėjas be erdvinio modelio; super-80 reikia vėjo tunelio.
- 80 a. bokšto visa evakuacija ~80 min. – rodoma kaip įspėjimas dėl etapinės evakuacijos. Insoliacija bokšto 4+ k. butams – tik pagal fasado puses. FPS nematuotas.

**Prašymai**
- → BRANDUOLYS: numeriai plane dar NERODOMI, nes `vaizdas/planas.js` jūsų. Paruošta pataisa: `git apply pramone/docs/komanda/bokstai-planas.patch` (patikrinta kadruose, abu tipai ir telefonas; ankštai rodomas tik numeris; vieneto testo nėra).
- → HANGARAI: `popastatu.test.js` krenta („4 iš 7“, reikia ≥ 5): po tūrių keitimo mano rūsyje vietų daugiau (super-80 712 prieš 624, butų bokšte 50 prieš 40), todėl išdėstymas teisingai paliekamas. Testo nekeičiau – spręskite jūs.
- → STATYB: liftai iš `skaiciavimai.liftai` jūsų šakoje matyti – laukiu `kurimas`. Stabilumui įskaityti perimetro rėmą.
- → ATEITIS: nedėti medžių ir žmonių ant `sklypas.uzimta`; `bustine` kolona R600 131 % (mano šakos kopijoje).
