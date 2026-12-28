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
