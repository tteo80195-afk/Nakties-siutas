#!/usr/bin/env node
/* KOKYBĖ: PILNUMAS (savininkas 2026-12-23: „svetainė neglaistyta“ neturi būti įmanoma). Kiekviename šablone, kiekvienai patalpai:
   (F1) sąmatoje – grindų, sienų ir lubų apdaila (eilutės su kiekiu > 0 ir kaina > 0; sienoms – paruošimas: tinkavimas / glaistymas arba plytelės);
   (F2) 3D – grindys, lubos ir sienos (spindulys iš patalpos vidurio 1,4 m aukštyje į 4 puses, aukštyn, žemyn) pataiko į apdailos paviršių,
        o ne į tuštumą / konstrukciją (medžiaga su spalva / tekstūra);
   (F3) plytelės realaus mastelio – tekstūros fizinis dydis (pagal UV ir repeat) ≥ plytelės dydžio ir ≤ 2,5 m (ne ištempta per visą sieną / grindis);
   (F4) durys su staktomis – durų 3D grupėje yra stakta per visą angą (plotis ≥ angos − 5 cm, aukštis ≥ angos − 10, gylis ≥ 8 cm – per sienos storį) ir varčia, ne „skylė sienoje“ (išskyrus „Anga be durų“, „Arka“, vartus);
   (F5) šviestuvas ir jungiklis – kiekvienoje patalpoje ≥ 2 m² (be tuštumų, lauko) yra šviestuvas (N.Eng.generate – elektros taškai) ir jungiklis, valdantis tos patalpos šviesą;
   (F6) sąmatoje nėra nulinių matomų elementų – eilutės su kiekiu > 0, bet suma 0 € (išskyrus „prielaida“ / informacines).
   Šablonai: greitai – 8 (įvairūs: vienaukščiai, dviaukščiai, mansarda, rūsys), KOKYBE_VISI=1 – visi. Ataskaita – konsolėje ir $OUT/kokybe-pilnumas.json. */
const L = require('./kokybe/lib');
const R = L.checker('kokybe-pilnumas');
const QUICK = ['jaukus-80', 'dviaukstis-180', 'klasika-mansarda', 'seimos-100', 'su-rusiu', 'miesto-3', 'vila-220', 'sublokuotas'];

(async () => {
  const t0 = Date.now();
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  const pg = A.pg;
  const all = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id).concat((N.TplPlus && N.TplPlus.all ? N.TplPlus.all() : []).map((t) => t.id)));
  const list = L.VISI ? all : QUICK.filter((id) => all.includes(id)).concat(all.filter((id) => !QUICK.includes(id)).slice(0, Math.max(0, 8 - QUICK.filter((id) => all.includes(id)).length)));
  const agg = { F1: [], F2: [], F3: [], F4: [], F5: [], F6: [], F8: [], info: [], n: { rooms: 0, surf: 0, tiles: 0, doors: 0, light: 0, lines: 0, vis: 0 } };
  for (const id of list) {
    try { await L.openTpl(pg, id); } catch (e) { agg.F1.push(`${id}: neatsidarė`); continue; }
    await pg.evaluate(() => { const v = N.App.v3; if (v.setQuality) v.setQuality('med'); });
    await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    const r = await pg.evaluate((id) => {
      const p = N.App.p, G = N.G, v = N.App.v3, T3 = THREE, out = { F1: [], F2: [], F3: [], F4: [], F5: [], F6: [], F8: [], info: [], n: { rooms: 0, surf: 0, tiles: 0, doors: 0, light: 0, lines: 0 } };
      const B = N.Core.Live.base(p), M = (k) => (k && N.MAT[k]) || null;
      const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && !(N.isSpace && N.isSpace(r)) && !/^(void|mezz)$/.test(r.type) && r.pts.length >= 3 && G.absArea(r.pts) >= 2e4);
      const nm = (r) => `${id} ${r.level + 1} a. „${r.name || r.type}“`;
      // ---- F1 sąmata
      for (const r of rooms) {
        out.n.rooms++;
        const T = N.ROOM_TYPES[r.type] || {}, ls = (B.byEl.get('room:' + r.id) || []).filter((l) => l.qty > 0 && l.t > 0);
        const fl = M(r.floor || T.floor), wl = M(r.wall || T.wall), cl = M(r.ceil || 'ceil-gk-white');
        const has = (m) => m && m.price && ls.some((l) => l.id === m.price);
        const miss = [];
        const techBare = /^(tech|storage|garage|laundry)$/.test(r.type) && fl && !fl.price && /be dangos/i.test(fl.name || '');
        if (techBare) miss.push(`grindų danga (${fl.name} – 0 €, kritikas S3)`);
        else if (!has(fl)) miss.push('grindų danga' + (fl ? ` (${fl.name})` : ' (nėra)'));
        const wallLine = ls.some((l) => l.id === 'SAP-04' || (/^SAP-/.test(l.id) && /plytel/i.test(l.name))); /* šlapiose patalpose sienas dengia automatinės plytelės (SAP-04), ne patalpos sienų medžiaga */
        if (!has(wl) && !wallLine) miss.push('sienų apdaila' + (wl ? ` (${wl.name})` : ' (nėra)'));
        /* garažo lubos – ne iš patalpos lubų medžiagos: takeoff.js S3 rašo „Garažo lubos …“ kodu NAM-LGA-01 (su -E/-O/-P) arba LUB-01; testas jų neįskaitydavo */
        const garCeil = T.garage && ls.some((l) => /^(NAM-LGA-01|LUB-01)/.test(l.id) && /^Garažo lubos/.test(l.name));
        if (!has(cl) && !garCeil) miss.push('lubos' + (cl ? ` (${cl.name})` : ' (nėra)') + (T.garage ? ' – garaže (kritikas S3)' : ''));
        const prep = ls.some((l) => /tinkav|glaist|gruntav|plytel|apdail|dail|lentel|GK|gipso/i.test(l.name) && /sien|SAP|SIE/i.test(l.id + ' ' + l.name));
        if (!prep && !(wl && /tile|wood|stone|brick|concrete/.test(wl.tex || ''))) miss.push('sienų paruošimas (tinkavimas / glaistymas)');
        if (miss.length) out.F1.push(`${nm(r)}: nėra ${miss.join(', ')}`);
      }
      // ---- F2 / F3 3D (tik matomas aukštas – perjungiama)
      const ray = new T3.Raycaster(); ray.layers.enableAll();
      const meshes = []; v.root.traverse((o) => { if (o.isMesh && o.visible) { let ok = true; for (let q = o.parent; q && ok; q = q.parent) ok = q.visible; if (ok) meshes.push(o); } });
      const mat = (h) => { const m = h.object.material; return Array.isArray(m) ? m[(h.face && h.face.materialIndex) || 0] : m; };
      const hit = (o, d, far) => { ray.set(o, d); ray.far = far; const hs = ray.intersectObjects(meshes, false).filter((h) => !/figur|person|ghost|helper|halo|probe|gl-precip/i.test((h.object.userData.part || '') + (h.object.name || ''))); return hs[0] || null; };
      for (const r of rooms) {
        const c = G.centroid(r.pts); if (!G.inPoly(c, r.pts)) continue;
        const z0 = (N.levelZ(p, r.level) + (N.Arch && N.Arch.floorOff ? N.Arch.floorOff(p, r) : 0)) / 100, Hc = (N.roomCeilH ? N.roomCeilH(p, r) : 260) / 100;
        const O = new T3.Vector3(c[0] / 100, z0 + Math.min(1.4, Hc * 0.55), c[1] / 100), miss = [];
        const dn = hit(O, new T3.Vector3(0, -1, 0), 2.5), up = hit(O, new T3.Vector3(0, 1, 0), Hc + 0.5);
        if (!dn) miss.push('grindų'); if (!up && !(N.ROOM_TYPES[r.type] || {}).garage) miss.push('lubų');
        const OW = new T3.Vector3(O.x, z0 + Math.max(1.4, Hc - 0.2), O.z); /* sienos – po lubomis, virš durų ir langų angų */ let walls = 0; for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = hit(OW, new T3.Vector3(d[0], 0, d[1]), 30); if (h && h.distance < 30) walls++; }
        if (walls < ((N.ROOM_TYPES[r.type] || {}).garage ? 3 : 4)) miss.push(`sienų (${walls}/4 kryptys)`); /* garaže viena kryptis – vartai iki lubų */
        out.n.surf++;
        if (miss.length) out.F2.push(`${nm(r)}: 3D nėra ${miss.join(', ')} paviršiaus`);
        // F3: plytelės – grindys (žemyn) ir sienos (horizontaliai), jei apdaila – plytelės
        const T = N.ROOM_TYPES[r.type] || {}, fl = M(r.floor || T.floor), wl = M(r.wall || T.wall);
        const chk = (m, h, dirs, what) => {
          if (!m || m.tex !== 'tile' || !h || !h.uv) return;
          const mm = mat(h); const map = mm && mm.map; if (!map) { out.F3.push(`${nm(r)}: ${what} plytelės be tekstūros (${m.name})`); out.n.tiles++; return; }
          const P0 = h.point.clone(), P1 = P0.clone().add(dirs), h1 = hit(O.clone().add(dirs), new T3.Vector3().subVectors(P0, O).normalize(), 40);
          if (!h1 || !h1.uv || h1.object !== h.object) return;
          const du = Math.hypot((h1.uv.x - h.uv.x) * map.repeat.x, (h1.uv.y - h.uv.y) * map.repeat.y), dm = h1.point.distanceTo(h.point);
          if (dm < 0.3 || du <= 0) return;
          const S = dm / du; out.n.tiles++;
          if (S > 2.5 || S < (m.tile || 10) / 100 * 0.9) out.F3.push(`${nm(r)}: ${what} plytelės „${m.name}“ – tekstūros dydis ${S.toFixed(2)} m (plytelė ${m.tile || '?'} cm; leidžiama ${((m.tile || 10) / 100).toFixed(2)}–2,5 m)`);
        };
        chk(fl, dn, new T3.Vector3(0.6, 0, 0.4), 'grindų');
        const hw = hit(O, new T3.Vector3(1, 0, 0), 30); if (hw) chk(wl, hw, new T3.Vector3(0, 0.5, 0.5), 'sienų');
      }
      // ---- F4 durys su staktomis
      for (const o of p.openings.filter((x) => x.kind === 'door' && !/^(opening|arka|garage)/.test(x.type || '') && !((N.DOOR_TYPES[x.type] || {}).style === 'garage') && !x.secret)) {
        if (o.level !== N.App.level && !(N.App.v3.allLevels)) { /* matomi visi aukštai 3D */ }
        let g = null; v.root.traverse((q) => { const k = q.userData && q.userData.pick; if (!g && k && k.id === o.id) g = q; });
        out.n.doors++;
        if (!g) { out.F4.push(`${id} ${o.level + 1} a.: durys ${o.type} ${o.w} cm – 3D nerasta`); continue; }
        /* stakta – dalis per visą angą: plotis ≥ angos − 5 cm, aukštis ≥ angos − 10 cm, gylis ≥ 8 cm (per sienos storį); varčia – atskira dalis */
        const parts = []; g.traverse((q) => { if (q.isMesh) { const s3 = new T3.Box3().setFromObject(q).getSize(new T3.Vector3()); parts.push([Math.max(s3.x, s3.z) * 100, s3.y * 100, Math.min(s3.x, s3.z) * 100]); } });
        const frame = parts.some(([w, h, d]) => w >= o.w - 5 && h >= (o.h || 210) - 10 && d >= 8);
        if (!frame || parts.length < 2) out.F4.push(`${id} ${o.level + 1} a.: durys ${o.type} ${o.w} cm – be staktų (dalys: ${parts.map((q) => q.map(Math.round).join('×')).join(', ')})`);
      }
      // ---- F5 šviestuvas ir jungiklis
      let E = null; try { E = N.Eng && N.Eng.generate ? N.Eng.generate(p) : null; } catch (e) { E = null; }
      if (!E) out.F5.push(`${id}: elektros taškų nėra (N.Eng.generate)`);
      else {
        const pts = E.elec || [], isL = (q) => (N.Eng.isLight ? N.Eng.isLight(q) : /light/.test(q.t)), isS = (q) => (N.Eng.isSwitch ? N.Eng.isSwitch(q) : /switch/.test(q.t));
        const uL = p.items.filter((i) => (N.ITEMS[i.cat] || {}).price === 'ELE-04' || /ceiling-light|pendant|spot/.test(i.cat));
        for (const r of rooms) {
          out.n.light++;
          const L1 = pts.filter((q) => isL(q) && q.room === r.id).length + uL.filter((i) => i.level === r.level && G.inPoly([i.x, i.y], r.pts)).length;
          const S1 = pts.filter((q) => isS(q) && (q.room === r.id || (q.ctrl || []).some((cid) => pts.some((x) => x.id === cid && x.room === r.id)))).length;
          if (!L1 || !S1) out.F5.push(`${nm(r)}: ${!L1 ? 'nėra šviestuvo' : ''}${!L1 && !S1 ? ', ' : ''}${!S1 ? 'nėra jungiklio' : ''}`);
        }
      }
      // ---- F8 (kritikas S2): įkainotas matomas gaminys turi 3D tinklą
      const GR = [['saulės elektrinė', /saulės|fotovolt|PV modul/i, /solar|pv|saul/i], ['vėdinimo difuzoriai', /difuzor/i, /diffus|difuz|vent/i], ['rozetės', /rozet/i, /socket|rozet/i], ['jungikliai', /jungikl/i, /switch|jungik/i], ['alsuokliai / stovo išvadai', /alsuokl|stovo išvad/i, /alsuok|vent-?pipe|stack|stov/i]]; /* lietvamzdžiai – sulieti į bendrą stogo tinklą, atskirti negalima (yra, kritikas S9 – įlindę į sieną) */
      const sig = []; v.root.traverse((o) => { if (!o.isMesh && !o.isGroup) return; let ok = o.visible; for (let q = o.parent; ok && q; q = q.parent) ok = q.visible; if (!ok) return; const u = o.userData || {}; sig.push(((u.part || '') + ' ' + (u.stage || '') + ' ' + (o.name || '') + ' ' + (u.k || '') + ' ' + (u.kind || '') + ' ' + (u.pick ? u.pick.kind + ' ' + (u.pick.cat || '') : '')).toLowerCase()); });
      for (const [nmG, reL, reM] of GR) {
        const ls = (B.lines || []).filter((l) => l.qty > 0 && l.t > 0 && reL.test(l.name || ''));
        if (!ls.length) continue;
        out.n.vis = (out.n.vis || 0) + 1;
        if (nmG === 'saulės elektrinė') { let pv = false; v.root.traverse((o) => { if (pv || !o.isMesh) return; const u = o.userData || {}; if (!/^roof/.test(u.stage || '')) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !m.color) return; const c3 = m.color; if (Math.max(c3.r, c3.g, c3.b) > 0.09) return; const z = new T3.Box3().setFromObject(o).getSize(new T3.Vector3()); if (Math.max(z.x, z.z) >= 1.5) pv = true; }); if (pv) continue; } /* PV moduliai – tamsus stogo tinklas be žymos (c-roof) */
        if (nmG === 'lietvamzdžiai') { let pipe = false; v.root.traverse((o) => { if (pipe || !o.isMesh) return; const u = o.userData || {}; if (!/roof|facade|shell/.test(u.stage || '')) return; const b = new T3.Box3().setFromObject(o), z = b.getSize(new T3.Vector3()); if (z.y >= 1.5 && Math.max(z.x, z.z) <= 0.2) pipe = true; }); if (pipe) continue; } /* lietvamzdis – plonas vertikalus tinklas (be atskiros žymos) */
        if (!sig.some((x) => reM.test(x))) out.F8.push(`${id}: ${nmG} – sąmatoje ${Math.round(ls.reduce((a, l) => a + l.t, 0))} € (${ls.length} eil.), 3D nematoma`);
      }
      // ---- F6 nulinės sąmatos eilutės
      for (const l of B.lines || []) {
        out.n.lines++;
        if (l.qty > 0 && !(l.t > 0) && !/prielaida|informac|įskaičiuota|nemokam|0 €|sąlygin/i.test(l.name + ' ' + (l.f || ''))) out.F6.push(`${id}: „${String(l.name).slice(0, 70)}“ (${l.id}) – kiekis ${+(+l.qty).toFixed(2)} ${l.unit || ''}, suma 0 €`);
      }
      return out;
    }, id);
    for (const k of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F8']) agg[k].push(...r[k]);
    agg.info.push(...r.info);
    for (const k of Object.keys(agg.n)) agg.n[k] += r.n[k] || 0;
    console.log(`${id}: F1 ${r.F1.length}, F2 ${r.F2.length}, F3 ${r.F3.length}/${r.n.tiles}, F4 ${r.F4.length}/${r.n.doors}, F5 ${r.F5.length}, F6 ${r.F6.length}, F8 ${r.F8.length}`);
  }
  /* F7 (kritikas K1, K2): plytelių medžiagos – plytelių piešinys (tile / marble / metro / mosaic), dydis tekstūroje = pavadinime ±5 %.
     Išimtys: medžio imitacijos plytelės – „wood“, klinkerio plytelės – „brick“. Siūlės pločio (1,5–3 mm) iš duomenų nematuojama. */
  const f7 = await pg.evaluate(() => { const out = [], n = { all: 0 };
    for (const [k, m] of Object.entries(N.MAT)) {
      if (!/^(floor|wall|tile)$/.test(m.group || '') || !/plytel|metro|teraco|mozaik|travert|tile/i.test(k + ' ' + (m.name || '')) || /laminat|parket|vinil|akmens imitac|dekoratyvin/i.test(m.name || '')) continue;
      n.all++;
      const nm = m.name || k, okTex = /^(tile|marble|metro|mosaic)$/.test(m.tex) || (m.tex === 'wood' && /medžio imitac/i.test(nm)) || (m.tex === 'brick' && /klinker/i.test(nm)) || m.tex === 'fable';
      if (!okTex) out.push(`${k} „${nm}“ – piešinys „${m.tex}“ (ne plytelės)`);
      /* siūlė ir plytelės dydis – iš tikro 3D rašto (N._pbrSpec: groutMM, tileMM), kritikas 2 „plytelių siūlė“ */
      let sp = null; try { sp = N._pbrSpec ? N._pbrSpec(m) : null; } catch (e) { sp = null; }
      if (okTex && sp && sp.groutMM != null && (sp.groutMM < 1.5 - 1e-6 || sp.groutMM > 3 + 1e-6)) out.push(`${k} „${nm}“ – siūlė ${sp.groutMM} mm (leidžiama 1,5–3 mm)`);
      if (okTex && sp && sp.tileMM && !/mozaik|mosaic/i.test(nm)) { const sz2 = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(nm); if (sz2) { const u2 = /\d\s*mm\b/i.test(nm) ? 0.1 : 1, nmx = Math.max(+sz2[1].replace(',', '.'), +sz2[2].replace(',', '.')) * u2, tmx = Math.max(sp.tileMM[0], sp.tileMM[1]) / 10; if (Math.abs(tmx - nmx) > nmx * 0.05) out.push(`${k} „${nm}“ – 3D plytelė ${Math.round(sp.tileMM[0] / 10)}×${Math.round(sp.tileMM[1] / 10)} cm ≠ pavadinime`); } continue; }
      const sz = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(nm);
      if (sz && m.tile && !/mozaik|mosaic/i.test(nm)) { const u = /\d\s*mm\b/i.test(nm) ? 0.1 : 1, a = +sz[1].replace(',', '.') * u, b = +sz[2].replace(',', '.') * u, mn = Math.min(a, b), mx = Math.max(a, b); if (Math.abs(m.tile - mx) > mx * 0.05 && Math.abs(m.tile - mn) > mn * 0.05) out.push(`${k} „${nm}“ – tekstūros plytelė ${m.tile} cm, pavadinime ${mn}×${mx} cm`); } /* tile – trumpesnė arba ilgesnė kraštinė */
    }
    return { out, n };
  });
  agg.F7 = f7.out; agg.n.tileMat = f7.n.all;
  const show = (k) => agg[k].slice(0, 5).join(' | ');
  console.log("F1VISI " + JSON.stringify(agg.F1));
  R.chk(!agg.F1.length, `(F1) sąmatoje kiekviena patalpa su grindų, sienų (su paruošimu) ir lubų apdaila: trūksta ${agg.F1.length} iš ${agg.n.rooms} patalpų`, 'P', show('F1'));
  R.chk(!agg.F2.length, `(F2) 3D kiekvienoje patalpoje grindys, lubos ir 4 sienos: trūksta ${agg.F2.length} iš ${agg.n.surf}`, 'P', show('F2'));
  R.chk(!agg.F3.length, `(F3) plytelės realaus mastelio (tekstūra ≥ plytelės, ≤ 2,5 m): netinka ${agg.F3.length} iš ${agg.n.tiles}`, 'A', show('F3'));
  R.chk(!agg.F4.length, `(F4) durys su staktomis: be jų ${agg.F4.length} iš ${agg.n.doors}`, 'A', show('F4'));
  R.chk(!agg.F5.length, `(F5) kiekvienoje patalpoje šviestuvas ir jungiklis: trūksta ${agg.F5.length} iš ${agg.n.light}`, 'P', show('F5'));
  R.chk(!agg.F7.length, `(F7) plytelių medžiagos: plytelių piešinys, dydis 3D kaip pavadinime ±5 %, siūlė 1,5–3 mm: netinka ${agg.F7.length} iš ${agg.n.tileMat}`, 'APDAILA', show('F7'));
  R.chk(!agg.F8.length, `(F8) įkainoti matomi gaminiai (PV, difuzoriai, rozetės, jungikliai, alsuokliai) matosi 3D: nematomi ${agg.F8.length} iš ${agg.n.vis}`, 'P', show('F8'));
  R.chk(!agg.F6.length, `(F6) sąmatoje nėra nulinių matomų elementų: ${agg.F6.length} eilučių su kiekiu, bet 0 € (iš ${agg.n.lines})`, 'K', show('F6'));
  if (agg.info.length) console.log(`informacija – techninės patalpos be grindų dangos (sąmoningai): ${agg.info.length} (${agg.info.slice(0, 3).join(' | ')})`);
  console.log(`šablonų ${list.length}, ${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-PILNUMAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
