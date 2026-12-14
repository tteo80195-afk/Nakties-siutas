# DXF eksportas – ezdxf auditas (CED-31)

Sugeneruota: 2026-12-14 04:05 · `node tests/dxf-audit.js`

Formatas: AutoCAD 2000 (AC1015) ASCII, vienetai cm ($INSUNITS 5), koduotė ANSI_1257. Matmenų grandinės – DIMENSION (pasuktas tiesinis) su savo DIMSTYLE
(`NAMAS_100` planams/fasadams/pjūviams, `NAMAS_10` mazgams 1:10; DIMLFAC 10 → CAD rodo mm, DIMSCALE = M/10, įstrižos žymės DIMTSZ).
Kiekvienas DIMENSION turi anoniminį bloką *Dn su atvaizdu, todėl brėžinys atrodo taip pat ir be perpiešimo. Užpildai – HATCH: sienų užpildas SOLID, medžiagų raštai ANSI31/ANSI37 sluoksnyje RASTAI.

| Šablonas | Dydis | Generavimas | `ezdxf audit` | Klaidos / pataisos | DIMENSION | blogų matmenų | HATCH (SOLID / raštai) | LINE / LWPOLYLINE / TEXT | „?“ tekstuose |
|---|---|---|---|---|---|---|---|---|---|
| seimos-100 | 0.88 MB | 76 ms | No errors found. | 0 / 0 | 251 | 0 | 35 / 108 | 555 / 738 / 339 | 0 |
| kubas-160 | 1.02 MB | 96 ms | No errors found. | 0 / 0 | 293 | 0 | 49 / 118 | 677 / 901 / 395 | 0 |
| mansarda-130 | 1.02 MB | 125 ms | No errors found. | 0 / 0 | 268 | 0 | 43 / 127 | 924 / 853 / 404 | 0 |
| l-150 | 1.35 MB | 74 ms | No errors found. | 0 / 0 | 291 | 0 | 46 / 111 | 2835 / 854 / 358 | 0 |
| atriumas-170 | 1.11 MB | 124 ms | No errors found. | 0 / 0 | 319 | 0 | 53 / 107 | 819 / 929 / 371 | 0 |
| seimos-100+karkasas | 0.91 MB | 57 ms | No errors found. | 0 / 0 | 262 | 0 | 31 / 117 | 489 / 761 / 356 | 0 |

DIMSTYLE lentelė: Standard, NAMAS_100, NAMAS_10; DIMLFAC naudojamuose stiliuose: 10.
„Blogų matmenų“ stulpelis: DIMENSION, kurio `get_measurement() × DIMLFAC` (suapvalinta iki mm) nesutampa su bloko tekstu – t. y. CAD išmatuotų ne tą skaičių, kurį rodo brėžinys.

## Pastabos

- Matmenų grandinės (`chain()` drawings.js) paverstos DIMENSION; aukščio žymės, pasvirę (įstrižų sienų) matmenys ir išklotinių vietiniai matmenys lieka linijomis + tekstu.
- Raštų HATCH apibrėžimo linijos įrašytos faile (nereikia acad.pat), žingsnis – popieriaus mm × M/10. Izoliacija perduodama kryžminiu ANSI37 (ne zigzagu); grunto, žvyro, taškų ir tinko raštai DXF neperduodami (lieka kontūrai).
- Simboliai, kurių nėra cp1257 (⌀, Ψ, ≈, ≤), keičiami į %%c, psi, ~, <=.

**Rezultatas: 0 klaidų visuose failuose.**
