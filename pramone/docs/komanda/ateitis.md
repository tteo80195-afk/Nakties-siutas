# ATEITIS – būsena 11:45 UTC
- **Padaryta:** 19 fasadų sistemų (`src/fasadai/sistemos.js`, gryna logika, 5 testai), ~95 medžiagos su raštais, stiklas su kambariais ir atspindžiu, 3 aplinkos (`miestas`, `parkas`, `pramone`, 3 testai), žmonės, medžiai, gatvės automobiliai.
- **Daroma:** futuristinis tipas (logika), po to 8 šablonai.
- **Naudokite visi:** `fasadai[].sistema` ∈ `stiklo-siena vientisas-stiklas dviguba-oda sviesos-linijos vitrina juostiniai-langai betono-plokstes keramikos-plokstes plytos tinkas akmuo kompozito-kasetes daugiasluoksnes-plokstes medis zalia-siena lameles metalo-tinklas turekla aklina`; pasirinkimai sąsajai – `SISTEMOS[id].medz` ir `.param`; medžiagos – `src/medziagos/duomenys.js`.
- **Nepatikrinta:** FPS tikrame įrenginyje.
- **Prašymai:**
  - → BRANDUOLYS: `aplinkaNauja()` – kai `aplinkaPagal(this.aplinka)` yra (ir ne `dangus`), nekviesti `sukurkSklypa`: dabar jo žolė (z −0,12) uždengia mano gatves (z −0,20) ir dubliuojasi medžiai.
  - → BRANDUOLYS: naujam projektui numatytoji `aplinka: 'miestas'` (`hangaras` → `pramone`, `ateitis`, `pirtis` → `parkas`).
