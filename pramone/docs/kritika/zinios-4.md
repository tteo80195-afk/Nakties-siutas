# Naujoko kritika 4 (ZINIOS): Statybininkams versija rangovo akimis, 2026-12-28 ~13:45 UTC

`pramone/kurimas` **bf89e95**. Pirmas šablonas: „Miesto biurų bokštas“, „Logistikos sandėlis“, „Pirtis prie ežero“. Visos kortelės, PDF ir 4 CSV atsisiųsti tikrais mygtukais.

## Ar skaičiai sutampa – TAIP

| | Bokštas | Hangaras | Pirtis |
|---|---|---|---|
| Ekranas, su PVM | 169 278 000 € | 11 179 000 € | 853 000 € |
| Sąmatos CSV, „Suma su PVM“ | 169 278 282,39 | 11 179 409,12 | 852 641,79 |
| PDF (lapų) | 169 278 000 (44) | 11 179 000 (29) | 853 000 (23) |
| Kiekis × kaina = suma; skyrių sumos; PVM 21 % | taip | taip | taip |
| Kiekiai CSV = sąmatos kiekiai | taip | taip | taip |
| Visos eilučių sumos yra PDF | taip | taip | taip |
| Kodai `iranga/…`, „NaN“ PDF | nėra | nėra | nėra |
| Sąmatos dalis „prielaida – tikslinama“ | 40 % | 59 % | **84 %** |

## Ar logiška – ne viskas

| # | Kas | Kiek | Kam |
|---|---|---|---|
| 1 | **Polių tūris skaičiuojamas kaip kvadrato.** Bokšto 195 poliai Ø1,2 m × 32 m = 7 057 m³, o sąmatoje 8 986 m³ (× 4/π, +27 %); elementų CSV pjūvis „1200×1200“, nors formulėje rašoma π·d²/4 | vien betono ~1,12 mln. € be PVM per daug, dar armatūra | STATYB arba BOKSTAI (`tipai/bokstas/index.js` ~302: nėra apvalaus profilio) |
| 2 | Tas pats modelis (poliai be apvalaus profilio) – visuose 7 dangoraižiuose ir `taskinis-16`, `nuomos-koridorinis`, `l-namas`, `laiptuotas`; futuristinių poliai apvalūs | tikėtina ta pati +27 % klaida | tie patys |
| 3 | Pirties sąmatoje ir „Laikančių elementų“ CSV **nėra stogo gegnių / sijų** (yra tik sienos ir pamatai, „Stogas iš daugiasluoksnių plokščių“), nors 3D viduje gegnės matomos | stogo konstrukcija neįkainota | PIRTYS + STATYB |
| 4 | Bokšto vandentiekio ir nuotekų tinklai – 1 745 m² (tik šlapių patalpų plotas), 129 tūkst. € 87 233 m² pastatui; stovų per 35 aukštus nematyti. Mano vertinimu per mažai, šaltinio palyginimui neturiu | visas 8 skyrius 573 tūkst. € (0,4 %) | STATYB |
| 5 | „Laikančių elementų“ CSV yra 142 **aliuminio „kolonos“ 350×350** (115 m³); sąmatoje jos skaičiuojamos kaip fasado lamelės. Rangovas jas palaikys laikančiomis | žiniaraštis klaidina | BOKSTAI / STATYB |
| 6 | Elektra: instaliuota 2 339 kW, skaičiuojamoji 2 329 kW – beveik jokio vienalaikiškumo; klausimas specialistui | transformatorius 3 200 kVA | STATYB |

Smulkiau: ekrane kaina suapvalinta iki tūkstančių, CSV – iki centų (sutampa, bet PDF verta parašyti, kad apvalinta).

## Ar 1–3 kritikos punktai ištaisyti (`kurimas` bf89e95, tikrinta 13:46–13:52 UTC)

„iš dalies“ rašau tik ten, kur taip / ne būtų netiesa.

### Kritika 1 (dangoraižis, daugiabutis, hangaras, pirtis)

| Punktas | Ištaisyta | Pastaba | Kam liko |
|---|---|---|---|
| Lėktuvų angare liko sunkvežimių dokai | TAIP | dokų nėra, 3 vartai 22 × 10,5 m, 9 orlaiviai | |
| Santraukoje nėra dokų / vartų skaičiaus | TAIP | | |
| Liftų prieštara (16 ir 28) | TAIP | dangoraižiuose intervalo įspėjimų nėra; lieka `tyrimu-centras`, `dangaus-tiltai`, `ziedas` | ATEITIS |
| Kodai `iranga/…` pastabose | TAIP | lietuviški pavadinimai | |
| 500 aukštų tyliai virsta 80 | TAIP | paaiškinta prie laukelio | |
| 100 lankytojų: paaiškinimas tik „Patikroje“ | TAIP | dabar prie laukelio | |
| 80 aukštų viršus už kadro | TAIP | telefone 40 aukštų irgi telpa | |
| Tuščia baseinų salė | TAIP | numatytas šiltas baseinas, gultas | |
| Vandens plote tik šaltas baseinėlis | iš dalies | 16 m² = baseinas 4,5 × 3,5; 2 kubilai neįskaičiuoti | PIRTYS |
| „Svetainė su virtuve“ – virtuvės nesimato | **NE** | virtuvės spintelės modelyje yra, bet iš pradinio kadro matyti tik sofa ir langas | PIRTYS (vidus) / BRANDUOLYS (kameros kryptis) |
| Daugiabučio planas neįskaitomas | iš dalies | sklypas išblukintas, namas aiškus; butų numerių ir daugumos patalpų užrašų nėra | BRANDUOLYS |
| Pirties plane du juodi taškai lauke; užrašas ant baseino | **NE** | | PIRTYS / BRANDUOLYS |

Netikrinta iš naujo: sausos saunos krosnis pradiniame kadre, daugiabučio pjūvis.

### Kritika 2 (parkingas, futuristinis)

| Punktas | Ištaisyta | Pastaba | Kam liko |
|---|---|---|---|
| Parkingo santraukoje nėra vietų skaičiaus | TAIP | vietos, neįgaliųjų, įkrovimo, m² vienai vietai | |
| Nėra €/vietai | **NE** | | HANGARAI + BRANDUOLYS |
| Požeminis: patalpų plotas > bendrą | **NE** | 6 180 > 6 111 m² | HANGARAI |
| Po žeme „Aukštis −0,80 m“, „Užstatymas 0,0 m²“ | **NE** | | HANGARAI |
| „Rampų – 4“, kai po žeme 3 | TAIP | | |
| Rampų reikalavimo sakinys skamba kaip trūkumas | **NE** | | HANGARAI |
| Plane sraigtas nukirstas, užrašas ant automobilių | **NE** | | BRANDUOLYS |
| Atriumas 16 a.: viršyta perdanga ir atriumo riba | **NE** | 121 % (buvo 137 %), 63,4 m (riba 26,5 m) | ATEITIS |
| Keturi „Priimamieji“ | **NE** | | ATEITIS |
| „Galerija“ 6 809 m² klaidina | **NE** | | ATEITIS |

Netikrinta iš naujo: futuristinio „Aukšto“ vaizdas.

### Kritika 3 A (šablonai)

| Punktas | Ištaisyta | Pastaba | Kam liko |
|---|---|---|---|
| 13 šablonų > 100 % arba su kabančiomis atramomis | iš dalies | `kurimas` liko 2: `termos` klijuotos medienos sija 110 %, `viesbucio-spa` 140 %; kabančių nėra (koordinatorius po visų šakų suliejimo skaičiavo 0) | PIRTYS |
| Kelias iki išėjimo `termos` 57 m, `plaukimo-baseinas` 51 m (riba 15 m) | **NE** | | PIRTYS |

### Kritika 3 B (telefonas 390×844)

| Punktas | Ištaisyta | Pastaba | Kam liko |
|---|---|---|---|
| „Viduje“ patalpos pasirinkimas išlenda už ekrano | **NE** | daugiabutyje x 228 + 230, pirtyje 224 + 203 = 427 > 390 | BRANDUOLYS |
| Rodyklės ir juostos uždengia 3D | **NE** | | BRANDUOLYS |
| Aukšto „−“ / „+“ siauri (~20 px) „Viduje“ | **NE** | | BRANDUOLYS |
| Kaina nematoma, skirtukai nukirsti | **NE** | „Dokumentai“ ir „Patikra“ už krašto | BRANDUOLYS |
| Plano užrašas dengia brėžinį, hangaro planas smulkus | **NE** | | BRANDUOLYS |
| „Rūsys – rusys“ | **NE** | | BOKSTAI |
| ⛶ atrodo kaip „visas ekranas“ | **NE** | tas pats ženklas, veiksmas „Rodyti visą pastatą“ | BRANDUOLYS |

## Pakartota 14:25 UTC, `kurimas` a6b5b64 (pakeičia aukščiau esančius „NE“)

Telefonas 390×844 (daugiabutis, pirtis, hangaras, parkingas) ir kompiuteris (parkingas 0 + 3 lygiai, futuristinis 16 a., pirties planas).

| Punktas | Dabar | Pastaba |
|---|---|---|
| Patalpos pasirinkimas „Viduje“ išlenda | TAIP (ištaisyta) | visas telpa |
| Rodyklės ir juostos uždengia 3D | TAIP | rodyklių nebėra |
| „−“ / „+“ siauri | TAIP | plane platūs mygtukai |
| Kaina nematoma | TAIP | viršuje visada |
| Skirtukai nukirsti | **NE** | „Kainos“ nupjauta, „Dokumentai“ ir „Patikra“ už krašto (reikia braukti) |
| Plano užrašas dengia brėžinį, hangaro planas smulkus | TAIP | |
| Daugiabučio planas be butų numerių | TAIP | numeriai yra |
| €/vietai parkinge | TAIP | 20 900 € su PVM |
| Požeminio patalpų plotas > bendrą | TAIP | 6 110 ≤ 6 111 m² |
| Rampų sakinys | TAIP | aiškus |
| Po žeme „Aukštis −0,80 m“, „Užstatymas 0,0 m²“ | **NE** | HANGARAI |
| Atriumas 16 a. | iš dalies | įspėjimas aiškus su STR punktu; stogo perdanga vis dar 121 % (ATEITIS) |
| Keturi „Priimamieji“, „Galerija“ 13 401 m² | **NE** | ATEITIS |
| Pirties plane du juodi taškai lauke | **NE** | PIRTYS / BRANDUOLYS |

Naujas telefone: sandėlio „Viduje“ kamera prasideda prie pat stelažo – matyti tik dėžės ir rėmai, nesuprasti, kur esi (HANGARAI / BRANDUOLYS; verta pradėti praėjime, žiūrint išilgai).
