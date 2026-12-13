# CED-23: savų 3D objektų importas (GLB, OBJ)

Modulis `app/js/usermodels.js`. Meniu: Projektas → „Įkelti savo 3D baldą (GLB, OBJ)“. Galima pasirinkti kelis failus iš karto: OBJ + MTL + PNG/JPEG tekstūros.

- Didžiausias failas – **20 MB** (buvo 6 MB). Modeliai iki 6 MB saugomi ir paskyroje, didesni – tik naršyklėje (IndexedDB), nes paskyros vieta ribota.
- OBJ importo metu paverčiamas taisyklingu GLB (Khronos glTF Validator: 0 klaidų, 0 įspėjimų, 0 užuominų 4 failams). Palaikoma: keturkampiai ir daugiakampiai, neigiami indeksai, `v/vt/vn` variantai, MTL `Kd`, `d`/`Tr` (permatomumas), `map_Kd` (tekstūra).
- Matmenys: atpažįstama, ar modelis metrais, centimetrais ar milimetrais (pagal dydį); dialoge rodoma centimetrais ir gali būti pataisyta. Viduje viskas saugoma cm (1 mm tikslumu).

## Rezultatai (2026-12-13)

| Rinkinys | Sėkmingai | Tikslas |
|---|---|---|
| 50 Khronos glTF-Sample-Assets GLB modelių iki 20 MB (iš viso 145 MB; tekstūros, animacijos, skinning, morph, KHR_materials_*, normalizuoti atributai) | **50 / 50** | ≥ 98 % |
| 13 OBJ: 10 konvertuotų iš GLB su MTL ir tekstūromis + 3 rankiniai (keturkampiai be normalių cm; neigiami indeksai ir 2 medžiagos su permatomumu; be MTL) | **13 / 13** | – |
| UI: OBJ + MTL + PNG per meniu → dialogas → pastatyta plane, rodoma 3D, baldų patikra veikia | ✓ | – |

Testai: `tests/savi-modeliai-glb.js` (modelių aplanką nurodo `MODELS=`; jie atsisiunčiami iš KhronosGroup/glTF-Sample-Assets), `tests/savi-modeliai-obj.js` (`OBJS=`, rankiniai pavyzdžiai – `tests/objs/`).

Nepalaikoma (pranešama vartotojui): Draco ir meshopt suspaudimas (`extensionsRequired`), KTX2/Basis tekstūros, FBX ir SKP formatai (SketchUp modelį galima eksportuoti į OBJ arba GLB).

### GLB rinkinys

| Modelis | Dalys | Trikampiai | Su tekstūra | ms |
|---|---|---|---|---|
| AlphaBlendModeTest | 9 | 61 | 9 | 42 |
| AnimatedColorsCube | 4 | 48 | 0 | 5 |
| AnimatedMorphCube | 1 | 12 | 0 | 4 |
| AnimationPointerUVs | 132 | 59 607 | 27 | 94 |
| AnisotropyBarnLamp | 3 | 10 203 | 1 | 78 |
| AnisotropyDiscTest | 12 | 2 788 | 0 | 7 |
| AnisotropyRotationTest | 11 | 13 876 | 11 | 29 |
| AnisotropyStrengthTest | 50 | 97 240 | 1 | 20 |
| AntiqueCamera | 2 | 20 066 | 2 | 179 |
| AttenuationTest | 23 | 292 | 2 | 12 |
| Avocado | 1 | 682 | 1 | 70 |
| BarramundiFish | 1 | 3 864 | 1 | 203 |
| BoomBox | 1 | 6 036 | 1 | 119 |
| Box | 1 | 12 | 0 | 7 |
| BoxAnimated | 2 | 254 | 0 | 4 |
| BoxInterleaved | 1 | 12 | 0 | 6 |
| BoxTextured | 1 | 12 | 1 | 4 |
| BoxTexturedNonPowerOfTwo | 1 | 12 | 1 | 5 |
| BoxVertexColors | 1 | 12 | 0 | 2 |
| BrainStem | 59 | 61 666 | 0 | 31 |
| CarConcept | 109 | 213 347 | 9 | 149 |
| CarbonFibre | 1 | 3 968 | 0 | 10 |
| CesiumMan | 1 | 4 672 | 1 | 13 |
| CesiumMilkTruck | 5 | 3 624 | 3 | 9 |
| ChairDamaskPurplegold | 11 | 9 984 | 10 | 30 |
| ChronographWatch | 19 | 100 002 | 3 | 92 |
| ClearCoatCarPaint | 1 | 3 072 | 0 | 9 |
| ClearCoatTest | 27 | 37 116 | 1 | 10 |
| ClearcoatWicker | 1 | 3 072 | 1 | 20 |
| CommercialRefrigerator | 8 | 208 679 | 5 | 98 |
| CompareAlphaCoverage | 6 | 54 | 6 | 44 |
| CompareAmbientOcclusion | 6 | 124 862 | 2 | 63 |
| CompareAnisotropy | 4 | 36 864 | 2 | 38 |
| CompareBaseColor | 3 | 9 216 | 2 | 51 |
| CompareClearcoat | 3 | 3 840 | 3 | 11 |
| CompareDispersion | 3 | 66 | 1 | 11 |
| CompareEmissiveStrength | 2 | 2 560 | 0 | 10 |
| CompareIor | 3 | 2 562 | 3 | 6 |
| CompareIridescence | 2 | 2 560 | 2 | 6 |
| CompareMetallic | 2 | 2 560 | 2 | 9 |
| CompareNormal | 2 | 6 144 | 0 | 9 |
| CompareRoughness | 2 | 2 560 | 2 | 12 |
| CompareSheen | 2 | 2 560 | 2 | 13 |
| CompareSpecular | 2 | 10 240 | 2 | 21 |
| CompareTransmission | 5 | 11 778 | 2 | 10 |
| CompareVolume | 5 | 11 778 | 1 | 12 |
| Corset | 1 | 18 324 | 1 | 230 |
| CubeVisibility | 5 | 60 | 0 | 9 |
| DamagedHelmet | 1 | 15 452 | 1 | 58 |
| DiffuseTransmissionPlant | 9 | 68 409 | 9 | 128 |
