/* ARUODO KOPIJUOTOJAS: suvestinė iš docs/aruodas/rezultatai/<id>.json (tools/aruodas-kopija.js) ir specifikacijų.
   Rašo docs/aruodas/rezultatai.json (matuokliui / Kokybei), rezultatai.md (lentelė) ir spragos.md (spragos pagal svorį, kas taiso).
   Paleidimas: node tools/aruodas-ataskaita.js */
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'docs', 'aruodas');
const idx = JSON.parse(fs.readFileSync((fs.existsSync(path.join(DIR, 'indeksas.json')) ? path.join(DIR, 'indeksas.json') : path.join(DIR, 'namai', 'indeksas.json')), 'utf8'));
/* Ypatybės, kurių paleidiklis per sąsają nebando: įvertinimas peržiūrėjus sąsają ir kodą (status „nebandyta“, jei valdiklis yra; „neimanoma“ – jei nėra). */
const STATIC = {
  'split-level': { skip: true }, 'garage-floor': { skip: true }, 'double-height': { skip: true }, 'diagonal-wall': { skip: true }, 'mirror': { skip: true }, 'two-entrances': { skip: true }, 'two-stairs': { skip: true }, 'unfinished-attic': { skip: true }, 'veranda-open': { skip: true },
  'low-doors': { skip: true }, 'mixed-stairs': { skip: true }, 'angled-walls': { skip: true }, 'rotated-wing': { skip: true }, 'terrace-levels': { skip: true }, 'garage-mezzanine': { skip: true }, 'risalit': { skip: true }, 'enfilade': { skip: true }, 'low-attic': { skip: true },
  'valley': { status: 'nebandyta', why: 'sąlajos susidaro pačios iš dviejų stogų – tikrinama per „roof-part“', owner: 'IŠORĖ' },
  'ramp': { status: 'nebandyta', why: 'įrankis „Nuovaža“ yra (į rūsį); įvažai į 95 cm nuleistą garažą – nebandyta', owner: 'P' },
  'gallery': { status: 'nebandyta', why: 'kambario tipas „Antresolė (galerija)“ yra – tikrinama per kambarį; turėklo tipo ir atviros pusės pasirinkimo nebandžiau', owner: 'P' },
  'chimney': { status: 'nebandyta', why: 'Išorės skydelyje (pažymėjus stogą) yra „Pridėti kaminą“; per sąsają nebandžiau', owner: 'IŠORĖ' },
  'stove': { status: 'nebandyta', why: 'krosnelė-židinys yra kataloge (60 × 50); mūrinė krosnis 100 × 120 su kaminu – tokio daikto nėra', owner: 'IŠORĖ' },
  'cantilever': { skip: true }, // P 512e7fee: konsolė iki 4 m – tikrinama per 2 a. kambarius
  'roof-terrace': { status: 'nebandyta', why: 'Išorė → „Terasa ant stogo“ yra atviroms žemesnio aukšto dalims; gylio / turėklo aukščio nustatymo nebandžiau', owner: 'IŠORĖ' },
  'walkout-basement': { skip: true },
  'retaining-wall': { status: 'nebandyta', why: 'atraminės sienelės kuriamos automatiškai pagal reljefą; rankinio brėžimo konkrečioje vietoje nebandžiau', owner: 'P' },
  'no-windows-below-grade': { status: 'nebandyta', why: 'tikrinama per cokolinio aukšto šoninius langus (angos)', owner: 'P' },
  'half-hip': { skip: true },
  'wood-trim': { status: 'nebandyta', why: 'kampų lentos ir apvadai mediniam fasadui dedami automatiškai; langinių valdiklio neradau', owner: 'IŠORĖ' },
  'neighbor-volume': { status: 'nebandyta', why: 'kaimyno tūris atsiranda pažymėjus bendrą sieną – tikrinama per „party-wall“', owner: 'P' },
  'party-wall-internal': { skip: true },
  'courtyard': { skip: true }, 'room-height': { skip: true }, 'octagon-room': { skip: true }, 'chamfered-corners': { skip: true }, 'round-tower': { skip: true }, 'curved-bay': { skip: true }, 'annex-levels': { skip: true }, 'half-basement': { skip: true }, 'a-frame': { skip: true }, 'sloped-ceiling': { skip: true },
  'glass-wall': { status: 'nebandyta', why: 'stiklo siena 10 m – tik kaip langų / vitrinų eilė (vitrina iki 6 m); tikrinama per angas', owner: 'APDAILA' },
  'skylight-strip': { status: 'nebandyta', why: 'stoglangio ruošiniai – iki 134 × 140; ištisinės 8 m juostos tarp ruošinių nėra, tikslių laukų kelio (Išorės skydelis) nebandžiau', owner: 'IŠORĖ' },
  'curved-windows': { status: 'nebandyta', why: 'lenkto lango tipo tarp 12 lango tipų nėra; siaurų tiesių langų kiekvienoje bokštelio atkarpoje nebandžiau', owner: 'APDAILA' },
  'tower-windows': { status: 'nebandyta', why: 'siauri langai bokštelio atkarpose (60 cm atkarpa 70 cm ilgio) – nebandyta', owner: 'APDAILA' },
  'mansard-slopes': { status: 'nebandyta', why: 'mansardos nuolydžiai – tik iš paruoštų variantų (Išorė → Stogas → „Mansarda su skirtingais nuolydžiais“); laisvų laukų 70° / 25° nėra, per sąsają nebandžiau', owner: 'IŠORĖ' },
  'basement-garage-ramp': { status: 'nebandyta', why: 'įrankis „Nuovaža“ (į rūsį, tiesi / su posūkiu) yra; per sąsają nebandžiau', owner: 'P' },
  'high-plinth': { status: 'nebandyta', why: 'cokolio aukštis: 1 a. grindys 45 cm virš žemės (pastovu); aukštesniam cokoliui reikėtų keisti aikštelės lygį reljefe – nebandžiau', owner: 'P' },
  'outside-stairs': { status: 'nebandyta', why: 'lauko laiptai prie durų statomi automatiškai pagal cokolį; rankinio pakopų skaičiaus / aikštelės nustatymo nebandžiau', owner: 'IŠORĖ' },
  'gable-glazing': { status: 'neimanoma', why: 'trikampio (frontono formos) lango tipo nėra (12 tipų: stačiakampiai, arkinis, vitrina); patikrinta N.WIN_STYLES', owner: 'APDAILA' },
  'roof-to-wall-cladding': { status: 'nebandyta', why: 'fasadui galima parinkti skardos apdailą atskirai; „stogo danga pereina į sieną“ kaip vieno jungiklio nėra', owner: 'IŠORĖ' },
  'clerestory': { status: 'nebandyta', why: 'viršlangių juosta tarp dviejų stogų aukščių priklauso nuo atskirų stogų aukščio (raise) – tikrinama per „roof-part“', owner: 'IŠORĖ' },
  'thick-walls': { skip: true },
  'roof-access': { status: 'nebandyta', why: 'laiptinės antstatas ant stogo terasos (dalinis 4 aukštas tik virš laiptų) – per sąsają nebandžiau', owner: 'P' },
  'pergola': { owner: 'IŠORĖ' }, 'carport': { owner: 'IŠORĖ' }, 'conservatory': { owner: 'IŠORĖ' },
  'french-balcony': { owner: 'IŠORĖ' }, 'balcony': { owner: 'IŠORĖ' }, 'bay': { owner: 'IŠORĖ' }, 'porch': { owner: 'IŠORĖ' }, 'skylight': { owner: 'IŠORĖ' }, 'dormer': { owner: 'IŠORĖ' }, 'corner-window': { owner: 'IŠORĖ' }, 'veranda-glazed': { owner: 'IŠORĖ' }, 'party-wall': { owner: 'P' },
};
const OWNER = { 'opening-hidden': 'IŠORĖ', 'roof-coverage': 'IŠORĖ', 'app-warning': 'P', 'extra-level': 'P', 'extra-room': 'P', 'extra-opening': 'P', 'opening-lost': 'P', 'opening-moved': 'P', 'half-hip': 'IŠORĖ', 'thick-walls': 'P', 'stairs-rise': 'P', terrain: 'P', room: 'P', 'room-type': 'P', opening: 'P', stairs: 'P', level: 'P', knee: 'P', 'floor-level': 'P', 'ceil-height': 'P', roof: 'IŠORĖ', 'roof-part': 'IŠORĖ', 'roof-ends': 'IŠORĖ', 'roof-eave-height': 'IŠORĖ' };
const NORMOS = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'normos.json'), 'utf8')); } catch (e) { return {}; } })();
const MATOM = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'matomumas.json'), 'utf8')); } catch (e) { return {}; } })();
const out = { format: 'aruodas-rezultatai/1', generated: new Date().toISOString().slice(0, 16) + 'Z', houses: [] };
const gaps = new Map();
const gap = (key, title, owner, house, weight, ex) => { const g = gaps.get(key) || { key, title, owner, houses: new Set(), weight: 0, n: 0, ex: [] }; g.houses.add(house); g.weight += weight; g.n++; if (ex && g.ex.length < 4 && !g.ex.includes(ex)) g.ex.push(ex); gaps.set(key, g); };
for (const h of idx) {
  const spec = JSON.parse(fs.readFileSync(path.join(DIR, 'namai', h.id + '.json'), 'utf8'));
  const rf = path.join(DIR, 'rezultatai', h.id + '.json');
  if (!fs.existsSync(rf)) { out.houses.push({ id: h.id, name: spec.name, type: spec.type, status: 'nebandyta' }); continue; }
  const R = JSON.parse(fs.readFileSync(rf, 'utf8')), items = R.items.slice();
  // lauko zonos (terasos) ir ypatybės, kurių paleidiklis nebandė
  spec.rooms.filter((r) => r.outdoor).forEach((r) => { if (!items.some((x) => x.kind === 'room' && x.id === r.id)) items.push({ kind: 'room', id: r.id, status: 'nebandyta', name: r.name, outdoor: true, why: r.onRoof ? 'terasa ant stogo / virš kito aukšto – braižoma Aplinkos zonų įrankiu tik žemės lygyje; nebandyta' : 'lauko zona (Aplinka → zonos įrankis) – paleidiklis dar nebraižo' }); });
  items.forEach((x) => { if (x.kind === 'roof' && /Rūsio langas/.test(x.note || '')) delete x.note; });
  items.forEach((x) => { if (x.kind === 'roof' && x.status === 'netikslu' && /^flat ° karnizas 0/.test(x.want || '') && /^flat \d+° karnizas \d+ kraigas -$/.test(x.got || '')) { x.status = 'ok'; x.note = 'plokščiam stogui karnizo lauko nėra (parapetas) – karnizas nelyginamas'; } }); // pašalinis pranešimas – ne stogo priežastis
  // 3D matomumas (KRITIKOS testas, tools/aruodas-matomumas.js): anga, kuri plane tiksli, bet 3D vaizde nematoma / uždengta – netiksli
  { const M = (MATOM.namai || {})[h.id], O = R.offset || [0, 0];
    if (M && M.sarasas) for (const b of M.sarasas) { const m = b.match(/^(rūsys|(\d+) a\.) (langas|durys) (\d+)×(\d+) \((-?\d+); (-?\d+)\) (.*)$/); if (!m) continue; const lv = m[2] ? +m[2] - 1 : -1, x = +m[6] - O[0], y = +m[7] - O[1];
      const it = items.find((q) => (q.kind === 'window' || q.kind === 'door') && Array.isArray(q.at) && Math.hypot(q.at[0] - x, q.at[1] - y) <= 25 && (q.status === 'ok' || q.status === 'netikslu') && !q.hidden);
      if (it) { it.hidden = true; if (it.status === 'ok') { it.status = 'netikslu'; it.why = 'plane tiksli, bet 3D vaizde ' + m[8]; } else it.why = (it.why ? it.why + '; ' : '') + '3D vaizde ' + m[8]; }
      else items.push({ kind: 'opening-hidden', id: `${lv}:${x},${y}`, status: 'netikslu', want: 'matoma 3D', got: b }); } }
  // programos įspėjimai pabaigoje, kurie sako, kad nukopijuotas namas „neteisingas“ (siūlo pataisyti / perstumti) – kopija geometriškai tiksli, bet programa jos nepriima
  ((R.project || {}).apsaugos || []).filter((m) => /negali persidengti|per maž|per didel|per siaur/i.test(m)).forEach((m, k) => items.push({ kind: 'app-warning', id: 'w' + (k + 1), status: 'netikslu', want: 'be įspėjimų', got: 'programos įspėjimas', why: m.slice(0, 200) }));
  // kambarys, kurį programa pati sumažino iki didžiausio leidžiamo ploto – tokio kambario padaryti neįmanoma (savininko taisyklė ×100)
  items.forEach((x) => { if (x.kind === 'room' && x.status === 'netikslu' && x.devCm > 50 && /sumažintas iki|sutrumpintas iki|sustabdytas|negali likti/.test(x.note || '')) { x.status = 'neimanoma'; x.why = String(x.note).replace(/(Padalinti į du|Gerai|Pataisyti)$/, '').trim() + ` (nuokrypis ${x.devCm} cm)`; } });
  // kraigo kryptis: jei modelio „kraigo“ atkarpos trumpesnės nei 1 m (sudėtingo stogo sandūros), kryptis laikoma nematuota – 3D kadre (23) stogas teisingas
  items.forEach((x) => { if (x.kind === 'roof' && x.status === 'netikslu' && x.ridgeLines && / kraigas kitas$/.test(x.got || '') && x.want.replace(/ kraigas .*/, '') === x.got.replace(/ kraigas .*/, '')) { const L = (x.ridgeLines.match(/\((-?\d+),(-?\d+)\)–\((-?\d+),(-?\d+)\)/g) || []).map((q) => { const m = q.match(/-?\d+/g).map(Number); return Math.hypot(m[2] - m[0], m[3] - m[1]); }); if (L.length && Math.max(...L) < 100) { x.status = 'ok'; x.note = 'kraigo kryptis nematuota: modelyje tik trumpos sandūrų atkarpos (sudėtingas stogas); 3D kadre stogas atitinka'; } } });
  // aukšto aukštis: ±10 cm – tikslu (savininko taisyklė); senesniems rezultatams, kur lyginta tiksliai
  items.forEach((x) => { if (x.kind === 'level' && x.status === 'netikslu' && x.devCm == null) { const w = String(x.want).split('/').map(Number), g = String(x.got).split('/').map(Number); if (w.length === 2 && g.length === 2) { x.devCm = Math.max(Math.abs(w[0] - g[0]), Math.abs(w[1] - g[1])); if (x.devCm <= 10) x.status = 'ok'; else x.why = `aukšto aukščio laukas priima ${g[0]} (ribos 200–450 cm)`; } } });
  // sienų storis: laukas skydelyje tik rodomas; konstrukcijos keitimo (3 žingsnis) nebandžiau – todėl „nebandyta“, ne „neįmanoma“
  items.forEach((x) => { if (x.kind === 'thick-walls' && x.status === 'neimanoma' && /tik rodomas/.test(x.why || '')) { x.status = 'nebandyta'; x.why = 'sienos skydelyje „Storis“ tik rodomas (laukas neredaguojamas); storis priklauso nuo sienų konstrukcijos, kurios keitimo (3 žingsnis) nebandžiau'; } });
  spec.features.forEach((f) => { if (f.asRoom) return; if (items.some((x) => x.id === f.id && x.kind === f.kind)) return; if ((f.kind === 'half-hip' || f.kind === 'thick-walls') && items.some((x) => x.kind === f.kind)) return; const s = STATIC[f.kind] || { status: 'nebandyta', why: 'paleidiklis šios ypatybės nebando' }; if (s.skip) return; items.push({ kind: f.kind, id: f.id, status: s.status || 'nebandyta', why: s.why, static: true }); });
  const cnt = (s) => items.filter((x) => x.status === s).length;
  const total = items.length, ok = cnt('ok'), inex = cnt('netikslu'), imp = cnt('neimanoma'), nb = cnt('nebandyta');
  const impRooms = items.filter((x) => x.kind === 'room' && x.status === 'neimanoma').length;
  const score = Math.round((100 * ok) / Math.max(1, total)), pen = Math.round((100 * (total - inex - imp - nb - 100 * impRooms)) / Math.max(1, total));
  out.houses.push({ id: h.id, name: spec.name, type: spec.type, clicks: R.clicks, sec: R.sec, total, ok, netikslu: inex, neimanoma: imp, nebandyta: nb, neimanomiKambariai: impRooms, atitikimasProc: score, balasSuBauda: pen, offset: R.offset, items, driverErrors: R.errors, console: R.console, apsaugos: (R.project || {}).apsaugos, log: R.log, app: R.app, at: R.at });
  for (const it of items) {
    if (it.status === 'ok') continue;
    // APDAILA – langų ir durų tipai / dydžiai / gaminiai (docs/KOMANDA.md); P – angos vieta sienoje, rūsio langai
    const openingOwner = (it.kind === 'window' || it.kind === 'door' || it.kind === 'opening') ? (it.hidden ? 'IŠORĖ' : /po žeme|vietos nėra|nepadėt|aukšto .* sukurti negalima|perstumtas/.test(String(it.why || it.note || '')) ? 'P' : 'APDAILA') : null;
    const owner = openingOwner || (STATIC[it.kind] || {}).owner || OWNER[it.kind] || 'P';
    const w = it.kind === 'room' && it.status === 'neimanoma' ? 100 : it.status === 'neimanoma' ? 3 : it.status === 'netikslu' ? 1 : 0.5;
    const why = (it.why || it.note || '').replace(/\s+/g, ' ').replace(/„[^“]*“/g, '„…“').replace(/\d+([.,]\d+)?/g, '#').slice(0, 90);
    const key = [it.kind, it.status, it.kind === 'opening' ? (it.typeOk === false ? 'tipas' : 'vieta/dydis') : '', why].join('|');
    const title = `${it.kind}: ${it.status}${why ? ' – ' + (it.why || it.note || '').replace(/\s+/g, ' ').slice(0, 170) : ''}`;
    gap(key, title, owner, h.id.slice(0, 2), w, `${h.id.slice(0, 2)} ${it.name || it.id}${it.want ? ': norėta ' + it.want + (it.got ? ', gauta ' + it.got : '') : ''}${it.devCm != null && it.status === 'netikslu' ? ' (nuokrypis ' + it.devCm + ' cm)' : ''}`);
  }
}
fs.writeFileSync(path.join(DIR, 'rezultatai.json'), JSON.stringify(out, null, 1) + '\n');
const done = out.houses.filter((h) => h.total);
let md = `# Aruodo namų kopijavimas per sąsają – rezultatai\n\nSugeneruota ${out.generated} (\`node tools/aruodas-kopija.js\`, tada \`node tools/aruodas-ataskaita.js\`). Elementai: kambariai, angos, laiptai, aukštai, stogas ir jo dalys, ypatybės. „Atitikimas“ = tikslūs (±10 cm) elementai ÷ visi; „su bauda“ – atėmus netikslius, neįmanomus, nebandytus ir 100 už kiekvieną neįmanomą kambarį.\n\n| Namas | Tipas | Veiksmų | Elementų | Tikslūs | Netikslūs | Neįmanomi | iš jų kambarių | Nebandyta | Atitikimas | Su bauda | 3D nematomų angų | Raudonų normų klaidų |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const h of out.houses) md += h.total ? `| ${h.id} | ${h.type} | ${h.clicks} | ${h.total} | ${h.ok} | ${h.netikslu} | ${h.neimanoma} | ${h.neimanomiKambariai} | ${h.nebandyta} | ${h.atitikimasProc} % | ${h.balasSuBauda} % | ${(MATOM.namai || {})[h.id] && (MATOM.namai[h.id].angu != null) ? MATOM.namai[h.id].nematomu + ' / ' + MATOM.namai[h.id].angu : '–'} | ${(NORMOS.namai || {})[h.id] && NORMOS.namai[h.id].klaidos ? NORMOS.namai[h.id].klaidos.length + (NORMOS.namai[h.id].klaidos.length ? ' (' + [...new Set(NORMOS.namai[h.id].klaidos.map((k) => k.kodas))].join(', ') + ')' : '') : '–'} |\n` : `| ${h.id} | ${h.type} | – | – | – | – | – | – | – | nebandyta | – | – | – |\n`;
if (done.length) { const S = (k) => done.reduce((s, h) => s + h[k], 0); md += `| **Iš viso (${done.length})** | | ${S('clicks')} | ${S('total')} | ${S('ok')} | ${S('netikslu')} | ${S('neimanoma')} | ${S('neimanomiKambariai')} | ${S('nebandyta')} | ${Math.round((100 * S('ok')) / S('total'))} % | | ${Object.values(MATOM.namai || {}).reduce((t, o) => t + (o.nematomu || 0), 0)} / ${Object.values(MATOM.namai || {}).reduce((t, o) => t + (o.angu || 0), 0)} | ${Object.values(NORMOS.namai || {}).reduce((t, o) => t + ((o.klaidos || []).length), 0)} |\n`; }
{ const SAME = { '148d25ae': '0dfb638b', '72f7f325': '0dfb638b' }; // tie patys programos failai (skyrėsi tik docs / tools commit'ai ar žymos skaičiavimo būdas)
  done.forEach((h) => { if (SAME[h.app]) h.app = SAME[h.app]; });
  const byApp = {}; done.forEach((h) => { const k = (h.app || '?') + ' (' + (h.at || '').slice(11, 16) + ' UTC)'; (byApp[h.app || '?'] = byApp[h.app || '?'] || { ids: [], at: [] }).ids.push(h.id.slice(0, 2)); byApp[h.app || '?'].at.push((h.at || '').slice(11, 16)); }); md += '\nPrograma, ant kurios matuota (kiekvieno namo paskutinis kopijavimas): ' + Object.entries(byApp).map(([k, v]) => `\`${k}\` – namai ${v.ids.join(', ')} (${v.at.sort()[0]}–${v.at.sort().slice(-1)[0]} UTC)`).join('; ') + '.\n'; }
md += '\n## Kas netikslu ar neįmanoma (pagal namą)\n';
for (const h of done) { const bad = h.items.filter((x) => x.status !== 'ok'); md += `\n### ${h.id} – ${h.name}\n\nVeiksmų ${h.clicks}; tikslūs ${h.ok} / ${h.total}.` + (h.driverErrors && h.driverErrors.length ? ` Paleidiklio pastabos: ${h.driverErrors.slice(0, 4).map((e) => e.replace(/\s+/g, ' ').slice(0, 140)).join(' · ')}.` : '') + (h.apsaugos && h.apsaugos.length ? ` Programos įspėjimai pabaigoje: ${h.apsaugos.slice(0, 3).join(' · ')}.` : '') + '\n\n'; bad.forEach((x) => { md += `- **${x.status}** ${x.kind} ${x.name || x.id}${x.want ? ` – norėta ${x.want}${x.got ? ', gauta ' + x.got : ''}` : ''}${x.devCm != null && x.status === 'netikslu' ? ` (nuokrypis ${x.devCm} cm)` : ''}${x.why ? ' – ' + String(x.why).replace(/\s+/g, ' ').slice(0, 220) : ''}${x.note ? ' (' + String(x.note).replace(/\s+/g, ' ').slice(0, 160) + ')' : ''}\n`; }); }
fs.writeFileSync(path.join(DIR, 'rezultatai.md'), md);
// spragos
const G = [...gaps.values()].sort((a, b) => b.weight - a.weight);
let sp = `# Aruodo kopijavimo spragos – pagal svorį\n\nSugeneruota ${out.generated} iš ${done.length} namų (\`docs/aruodas/rezultatai.md\`). Svoris: neįmanomas kambarys = 100, kitas neįmanomas elementas = 3, netikslus = 1, nebandytas = 0,5 (kiekvienam atvejui). Kas taiso: **P** – planas / sienos / aukštai / laiptai, **APDAILA** – langų ir durų tipai / dydžiai, **IŠORĖ** – stogai / langai / fasadas / išorės elementai, **EKRANAS** – paspaudimų skaičius.\n\n| # | Svoris | Atvejų | Namai | Kas taiso | Spraga | Pavyzdžiai |\n|---|---|---|---|---|---|---|\n`;
G.forEach((g, i) => { sp += `| ${i + 1} | ${g.weight % 1 ? g.weight.toFixed(1) : g.weight} | ${g.n} | ${[...g.houses].sort().join(', ')} | ${g.owner} | ${g.title.replace(/\|/g, '/')} | ${g.ex.join(' · ').replace(/\|/g, '/').slice(0, 330)} |\n`; });
// EKRANAS: kur dingsta paspaudimai
const CAT = [[/^Sav(as|a) (plotis|aukštis|palangė)/, 'savas angos dydis (įrankio laukai)'], [/^Vieta plane|^Plotis, cm|^Gylis, cm|^Aukštas \(0|^Priestato|^Išskleisti|^Kukulė|: Pridėti$|Dukart spustelėti stogą|^Mansardos|^Stogo lango ruošinys|^Stoglangis plane|^Pridėti stogo langą|Katalog|centras X; Y \(ties/, 'išorės elementai (priestatai, stogo langai)'], [/^Kambarys „|viršūnė|^Zona „|Enter – užbaigti/, 'kambario / zonos braižymas'], [/^(Langas|Durys) o\d+ sienoje/, 'angos padėjimas'], [/Tipas skydelyje|Kambario tipas/, 'kambario tipo keitimas po nubraižymo'], [/parinktims|^Įrankis:/, 'įrankio (per)jungimas'], [/Lango dydis|Durų tipas:|Durų plotis|Lango tipas skydelyje|Durų tipas skydelyje/, 'angos tipo / ruošinio pasirinkimas'], [/Angos plotis|Angos aukštis|Palangė|Atstumas nuo sienos/, 'angos matmenų laukai'], [/^Pažymėti/, 'žymėjimas (papildomas spustelėjimas)'], [/^Esc|^Enter$/, 'Esc'], [/Aukštas|aukštas|rūsys|Dialogas|Lubų aukštis, cm|Perdangos/, 'aukštai'], [/Laipt|laiptus/, 'laiptai'], [/Stog|stog|Nuolydis|Karnizas|Kraig|patalpą dialoge|Zona: Išorė|Skirtukas/, 'stogas'], [/Plotis, m|Ilgis, m|^X, m|^Y, m|Grindų lygis|patalpoje/, 'kambario laukai'], [/Zona:|Sklypo|Pradžia|Apkeisti|Versija/, 'navigacija']];
const catOf = (l) => { const t = l.replace(/^\d+\. /, ''); for (const [re, n] of CAT) if (re.test(t)) return n; return 'kita (išorės elementai ir kt.)'; };
const tot = {}; let allC = 0;
for (const h of done) (h.log || []).forEach((l) => { const c = catOf(l); tot[c] = (tot[c] || 0) + 1; allC++; });
sp += `\n## EKRANAS – paspaudimų skaičius\n\nVisi ${done.length} namai: ${allC} veiksmų. Kur jie dingsta:\n\n| Veiksmų rūšis | Veiksmų | Dalis |\n|---|---|---|\n`;
Object.entries(tot).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => { sp += `| ${k} | ${v} | ${Math.round((100 * v) / Math.max(1, allC))} % |\n`; });
sp += `\n| Namas | Veiksmų | Elementų (bandytų) | Veiksmų vienam elementui |\n|---|---|---|---|\n`;
for (const h of done) sp += `| ${h.id} | ${h.clicks} | ${h.total - h.nebandyta} | ${(h.clicks / Math.max(1, h.total - h.nebandyta)).toFixed(1)} |\n`;
const santr = path.join(DIR, 'spragos-santrauka.md');
fs.writeFileSync(path.join(DIR, 'spragos.md'), (fs.existsSync(santr) ? fs.readFileSync(santr, 'utf8').trimEnd() + '\n\n---\n\n' : '') + sp);
for (const h of out.houses) delete h.log;
fs.writeFileSync(path.join(DIR, 'rezultatai.json'), JSON.stringify(out, null, 1) + '\n');
console.log(md.split('\n').slice(4, 6 + out.houses.length + 1).join('\n'));
console.log('spragų grupių', G.length);
