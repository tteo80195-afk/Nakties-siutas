/* ARCHITEKTURA-v2 c dalis, Modulis A (agentas MA). Linijos (run) sprendiklis virtuvėms ir spintoms.
   Linija – modulių seka palei sieną: [{c: kodas, w: plotis cm, …}]. Modulių pločių suma + užpildai = linijos ilgis, užpildas ≤ 5 cm.
   API (N.Core.Runs):
     table(widths, pen, maxU) – dinaminio programavimo lentelė: T[g] – standartinių pločių rinkinys (mažėjančia tvarka), užpildantis g × 5 cm,
                                T.cost[g] – kaina (modulių skaičius × 10 + baudos pen[w]); kešuojama.
     fill(len, {widths, pen, maxFill}) → {ok, widths, filler} – užpildo ilgį standartiniais pločiais, likutis ≤ maxFill (5 cm) – užpildas.
     resize(seq, i, entry, o) → {ok, seq, changed, why} – pakeičia modulį i (kitas plotis); kaimyniniai lankstūs moduliai (o.isFlex)
                                persiskirsto taip, kad suma nepasikeistų (o.make(w) – naujas lankstus modulis).
     normalize(seq, len, o) → {ok, seq, changed} – suderina sumą su linijos ilgiu (taisyklė R-KIT-RUN-FIT, lygis auto).
     check(seq, len, o) → {sum, diff, gap, maxFiller, ok} ; positions(seq, x0) → [{…, a, b}] ; swap / move – sekos pertvarkymai.
   Kraunamas prieš model.js; be priklausomybių. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const U = 5;
  const EPS = 1e-6;
  const r1 = (v) => Math.round(v * 10) / 10;
  const cache = new Map();

  /** DP lentelė (ta pati, kurią anksčiau kitchen.js skaičiavo pats – FILL). */
  function table(widths, pen, maxU = 400) {
    const key = widths.join(',') + '|' + JSON.stringify(pen || {}) + '|' + maxU;
    const hit = cache.get(key);
    if (hit) return hit;
    const pn = pen || {};
    const cost = (a) => a.length * 10 + a.reduce((s, w) => s + (pn[w] || 0), 0);
    const best = [[]];
    for (let g = 1; g <= maxU; g++) {
      let b = null;
      for (const w of widths) { const u = w / U; if (u <= g && best[g - u]) { const c = best[g - u].concat([w]); if (!b || cost(c) < cost(b)) b = c; } }
      best[g] = b ? b.slice().sort((x, y) => y - x) : null;
    }
    best.cost = best.map((a) => (a ? cost(a) : Infinity));
    cache.set(key, best);
    return best;
  }

  /** Užpildo ilgį standartiniais pločiais; likutis (≤ maxFill) – užpildas. */
  function fill(len, o = {}) {
    const maxFill = o.maxFill == null ? 5 : o.maxFill;
    const T = table(o.widths, o.pen, o.maxU || 400);
    const u = Math.floor(len / U + EPS);
    for (let k = u; k >= 0 && len - k * U <= maxFill + EPS; k--) {
      if (k < T.length && T[k]) return { ok: true, widths: T[k].slice(), filler: r1(len - k * U) };
    }
    return { ok: false, widths: [], filler: r1(len), why: 'Ilgio ' + r1(len) + ' cm neįmanoma užpildyti standartiniais pločiais' };
  }

  const sum = (seq) => seq.reduce((s, e) => s + e.w, 0);
  const copy = (seq) => seq.map((e) => Object.assign({}, e));

  /** Lankstaus bloko perpildymas nauju ilgiu: [] (ilgis 0), naujų modulių masyvas arba null. */
  function refill(total, o) {
    if (Math.abs(total) < EPS) return [];
    if (total < 0) return null;
    const g = total / U;
    if (Math.abs(g - Math.round(g)) > EPS) return null;
    const T = table(o.widths, o.pen, o.maxU || 400);
    const w = Math.round(g) < T.length ? T[Math.round(g)] : null;
    return w ? w.map((x) => o.make(x)) : null;
  }

  /** Modulio i keitimas, kaimynai persiskirsto (suma lieka ta pati). */
  function resize(seq, i, entry, o) {
    const n = seq.length;
    if (i < 0 || i >= n) return { ok: false, why: 'Nėra tokio modulio' };
    const old = seq[i];
    const delta = entry.w - old.w;
    const base = copy(seq);
    base[i] = Object.assign({}, entry);
    if (Math.abs(delta) < EPS) return { ok: true, seq: base, changed: [i] };
    // kaimyniniai lankstūs blokai (be paties i)
    let j = i + 1; while (j < n && o.isFlex(seq[j])) j++;
    let k = i - 1; while (k >= 0 && o.isFlex(seq[k])) k--;
    const R = [i + 1, j], L = [k + 1, i];
    const tot = (bl) => seq.slice(bl[0], bl[1]).reduce((s, e) => s + e.w, 0);
    const tryBlocks = (dl, dr) => {
      const left = dl !== 0 ? refill(tot(L) - dl, o) : seq.slice(L[0], L[1]).map((e) => Object.assign({}, e));
      const right = dr !== 0 ? refill(tot(R) - dr, o) : seq.slice(R[0], R[1]).map((e) => Object.assign({}, e));
      if (!left || !right) return null;
      const out = seq.slice(0, L[0]).map((e) => Object.assign({}, e)).concat(left, [Object.assign({}, entry)], right, seq.slice(R[1]).map((e) => Object.assign({}, e)));
      const changed = [];
      for (let q = 0; q < left.length; q++) if (dl !== 0) changed.push(L[0] + q);
      changed.push(L[0] + left.length);
      for (let q = 0; q < right.length; q++) if (dr !== 0) changed.push(L[0] + left.length + 1 + q);
      return { ok: true, seq: out, changed };
    };
    // 1) dešinysis blokas, 2) kairysis, 3) abu (poslinkis 5 cm žingsniu)
    const order = [[0, delta], [delta, 0]];
    const steps = Math.round(Math.abs(delta) / U);
    for (let s = 1; s < steps; s++) { const a = Math.sign(delta) * s * U; order.push([a, delta - a]); }
    for (const [dl, dr] of order) {
      if (dl !== 0 && L[1] <= L[0]) continue;
      if (dr !== 0 && R[1] <= R[0]) continue;
      const res = tryBlocks(dl, dr);
      if (res) return res;
    }
    return { ok: false, why: delta > 0 ? 'Kaimyniniai moduliai per siauri – plotis netelpa į liniją' : 'Atsilaisvinusio ilgio neįmanoma užpildyti standartiniais moduliais' };
  }

  /** Suderina sekos sumą su linijos ilgiu: lankstūs moduliai perpildomi, likutis ≤ maxFill – užpildas. */
  function normalize(seq, len, o) {
    const maxFill = o.maxFill == null ? 5 : o.maxFill;
    let out = copy(seq);
    let diff = len - sum(out);
    if (Math.abs(diff) < 0.05 && out.every((e) => !o.isFiller(e) || e.w <= maxFill + EPS)) return { ok: true, seq: out, changed: [] };
    // per platūs užpildai → į lanksčius modulius
    out.forEach((e) => { if (o.isFiller(e) && e.w > maxFill) { diff += e.w; e.w = 0; } });
    out = out.filter((e) => !(o.isFiller(e) && e.w <= EPS));
    // lankstūs blokai (didžiausias pirmas)
    const blocks = [];
    for (let i = 0; i < out.length;) {
      if (!o.isFlex(out[i])) { i++; continue; }
      let j = i; while (j < out.length && o.isFlex(out[j])) j++;
      blocks.push([i, j]); i = j;
    }
    blocks.sort((a, b) => sum(out.slice(b[0], b[1])) - sum(out.slice(a[0], a[1])));
    const fillers = out.filter((e) => o.isFiller(e));
    const fTot = fillers.reduce((s, e) => s + e.w, 0);
    // ilgis, kurį turi užimti lankstus blokas + užpildai
    for (const bl of blocks.length ? blocks : [null]) {
      const cur = bl ? sum(out.slice(bl[0], bl[1])) : 0;
      const avail = cur + fTot + diff; // blokas + visi užpildai
      if (avail < -EPS) continue;
      const u = Math.floor(avail / U + EPS);
      for (let k = u; k >= 0 && avail - k * U <= maxFill + EPS; k--) {
        const nb = bl ? refill(k * U, o) : k === 0 ? [] : null;
        if (!nb) continue;
        const rest = r1(avail - k * U);
        let res = bl ? out.slice(0, bl[0]).concat(nb, out.slice(bl[1])) : out.slice();
        res = res.filter((e) => !o.isFiller(e));
        if (rest > 0.05) {
          const f = o.makeFiller(rest);
          // užpildas – linijos gale prie sienos (o.fillerAt: 'start' | 'end'), kitaip pabaigoje prieš kampinį modulį
          if (o.fillerAt === 'start') res.unshift(f);
          else { let at = res.length; while (at > 0 && o.isCorner && o.isCorner(res[at - 1])) at--; res.splice(at, 0, f); }
        }
        const chk = check(res, len, o);
        if (chk.ok) return { ok: true, seq: res, changed: res.map((_, q) => q) };
      }
    }
    return { ok: false, seq: out, why: 'Linijos ilgio ' + r1(len) + ' cm neįmanoma užpildyti standartiniais moduliais' };
  }

  function check(seq, len, o = {}) {
    const maxFill = o.maxFill == null ? 5 : o.maxFill;
    const isF = o.isFiller || ((e) => /^F/.test(e.c || ''));
    const s = sum(seq);
    const fl = seq.filter(isF).map((e) => e.w);
    const maxFiller = fl.length ? Math.max(...fl) : 0;
    const diff = r1(len - s);
    return { sum: r1(s), len: r1(len), diff, gap: Math.max(0, diff), maxFiller: r1(maxFiller), ok: Math.abs(len - s) <= 0.5 && maxFiller <= maxFill + EPS };
  }

  function positions(seq, x0 = 0) {
    let x = x0;
    return seq.map((e) => { const o = Object.assign({}, e, { a: x, b: x + e.w }); x += e.w; return o; });
  }
  const swap = (seq, i, j) => { const out = copy(seq); const t = out[i]; out[i] = out[j]; out[j] = t; return out; };
  const move = (seq, from, to) => { const out = copy(seq); const [e] = out.splice(from, 1); out.splice(Math.max(0, Math.min(out.length, to)), 0, e); return out; };

  C.Runs = { U, table, fill, resize, normalize, check, positions, swap, move, sum };
})();
