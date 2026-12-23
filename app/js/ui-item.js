/* E1.4 (P, KELIONE 1 ir 6): pažymėto daikto skydelio blokas „Padėtis ir matmenys“.
   Kiekvienas judinamas dalykas (baldas, augalas ir kiti aplinkos objektai, anga, siena, pertvara, kambarys, sija, kolona,
   inžinerijos taškas) turi aiškiai pavadintus skaičių laukus su vienetais; pakeitus skaičių iškart atsinaujina 2D ir 3D,
   vienas pakeitimas = vienas atšaukimo žingsnis (app.commit()).
   Esamų skydelio laukų (baldo plotis / gylis / aukštis, lango ir durų matmenys, stačiakampio kambario plotis / ilgis,
   pertvaros storis) nedubliuojame – čia tik trūkstami: padėtis X / Y, pasukimas, atstumas nuo sienos krašto, sienos ilgis,
   storis, aukštis ir pastūmimas.
   Judinimo režimas (N.MoveMode, plan2d.js): vienu paspaudimu niekas nejuda; dukart paspaudus – galima tempti.
   Kabliukai: N.App.panelSel (blokas įterpiamas po skydelio antraštės), N.App.panelInput (laukai „ui-…“),
   N.App.select (pažymėjus kitą daiktą judinimo režimas baigiasi), N.App.panelClick (srities dalių mygtukai).
   N.ItemPanel – srities dalių registracija daikto skydelyje (API aprašas žemiau ir docs/komanda/p.md). */
(function () {
  const N = window.N, A = N && N.App, G = N && N.G;
  if (!A || !G) return;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = N.esc || ((s) => String(s));
  const r0 = (v) => Math.round(v);
  const wrap = (obj, name, fn) => { const o = obj[name]; if (typeof o !== 'function') return; obj[name] = function (...a) { return fn.call(this, o, ...a); }; };
  const MM = N.MoveMode;

  /* ---------- laukai ---------- */
  // o.m – pastato matmuo metrais (tekstas su kableliu „4,55“, kaip plane ir kambario dydžio laukuose); val – visada cm
  const num = (id, label, val, o = {}) => `<label class="f">${esc(label)}<input id="ui-${id}" ${o.m ? `type="text" data-u="m" value="${N.fmtM(val)}"` : `type="number" step="${o.step || 1}"${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''} value="${val}"`} inputmode="decimal"${o.ro ? ' readonly aria-readonly="true" tabindex="-1"' : ''} aria-label="${esc(label)}"></label>`;
  const supOf = (p, id) => (p.supports || []).find((x) => x.id === id) || null;
  const siteRec = (p, id) => ((p.site && p.site.objects) || []).find((o) => o.id === id && !o.ref) || null;
  const engPt = (p, id) => (N.Eng && N.Eng.find ? N.Eng.find(p, id) : null);
  /** Anga: jos siena ir atstumas nuo sienos pradžios (a) iki angos krašto. */
  const openInfo = (p, o) => {
    const x = N.levelGeom(p, o.level).openings.find((q) => q.o.id === o.id);
    if (!x || !x.wall) return null;
    const w = x.wall, L = G.dist(w.a, w.b), pr = G.proj(w.a, w.b, [o.x, o.y]);
    return { w, L, off: pr.t * L - o.w / 2 };
  };
  const levelH = (p, li) => (N.getLevel(p, li) || { height: 270 }).height;

  /** Laukų rinkinys pagal pažymėjimą. null – blokas nerodomas. */
  function fields(app) {
    const s = app.sel, p = app.p;
    if (!s || !p) return null;
    const o = app.selObj ? app.selObj() : null;
    const P = t('Padėtis X, cm'), Q = t('Padėtis Y, cm');
    if (s.kind === 'item' && o) {
      return num('x', P, r0(o.x)) + num('y', Q, r0(o.y)) + num('rot', t('Pasukimas, °'), r0(o.rot || 0), { step: 15, min: 0, max: 359 })
        + `<label class="f">${esc(t('Centras X; Y, cm (abu iš karto)'))}<input id="ui-xy" type="text" inputmode="decimal" value="${r0(o.x)}; ${r0(o.y)}" aria-label="${esc(t('Centras X; Y, cm (abu iš karto)'))}"></label>`; // Aruodas: vienu įvedimu
    }
    if (s.kind === 'room' && o) {
      const bb = G.bbox(o.pts);
      return num('x', t('Kairysis kraštas X, m'), r0(bb.x0), { m: 1 }) + num('y', t('Viršutinis kraštas Y, m'), r0(bb.y0), { m: 1 });
    }
    if (s.kind === 'opening' && o) {
      const I = openInfo(p, o);
      if (!I) return null;
      return num('off', t('Atstumas nuo sienos krašto, cm'), r0(I.off), { min: 0, max: r0(I.L - o.w) }) + num('wl', t('Sienos ilgis, m'), r0(I.L), { ro: true, m: 1 });
    }
    if (s.kind === 'wall' && s.wall) {
      const w = s.wall;
      return num('wl', t('Ilgis, m'), r0(G.dist(w.a, w.b)), { ro: true, m: 1 }) + num('wt', t('Storis, cm'), r0(w.t), { ro: true }) + num('lh', t('Aukštis (viso aukšto), cm'), levelH(p, app.level), { min: 200, max: 450, step: 5 }) + num('push', t('Pastumti statmenai, cm'), 0, { step: 5 });
    }
    if (s.kind === 'fwall' && o) {
      return num('len', t('Ilgis, m'), r0(G.dist(o.a, o.b)), { m: 1 }) + num('x', t('Pradžia X, m'), r0(o.a[0]), { m: 1 }) + num('y', t('Pradžia Y, m'), r0(o.a[1]), { m: 1 }) + num('wh', t('Aukštis, cm'), levelH(p, o.level), { ro: true });
    }
    if (s.kind === 'support') {
      const x = supOf(p, s.id);
      if (!x) return null;
      if (x.kind === 'beam') return num('wl', t('Ilgis, m'), r0(G.dist(x.a, x.b)), { ro: true, m: 1 }) + num('push', t('Pastumti statmenai, cm'), 0, { step: 5 });
      return num('x', P, r0(x.x)) + num('y', Q, r0(x.y));
    }
    if (s.kind === 'siteobj') {
      const rec = siteRec(p, s.id);
      if (!rec || !rec.geom || !rec.geom.pts || !rec.geom.pts.length) return null;
      if (rec.geom.t === 'point') return num('x', P, r0(rec.geom.pts[0][0])) + num('y', Q, r0(rec.geom.pts[0][1]));
      const bb = G.bbox(rec.geom.pts);
      return num('x', t('Kairysis kraštas X, cm'), r0(bb.x0)) + num('y', t('Viršutinis kraštas Y, cm'), r0(bb.y0)) + num('bw', t('Plotis, cm'), r0(bb.w), { ro: true }) + num('bd', t('Ilgis, cm'), r0(bb.h), { ro: true });
    }
    if (s.kind === 'eng') {
      const q = engPt(p, s.id);
      if (!q || q.x == null) return null;
      return num('x', P, r0(q.x)) + num('y', Q, r0(q.y));
    }
    return null;
  }

  function block(app) {
    const f = fields(app);
    if (!f) return '';
    const on = MM && MM.is(app.sel);
    const st = on
      ? t('Judinimo režimas: tempkite pele, rodyklėmis arba įveskite skaičius. Esc – baigti.')
      : t('Vienu paspaudimu niekas nejuda. Kad tempdami pajudintumėte, spustelėkite daiktą dukart. Skaičius galima keisti visada.');
    return `<div class="ui-item${on ? ' on' : ''}" data-ui-item="${esc(app.sel.kind)}"><h2>${esc(t('Padėtis ir matmenys'))}</h2><p class="mu mm-st" role="status">${esc(st)}</p><div class="g2">${f}</div></div>`;
  }
  /** Įterpiama po pirmo skydelio bloko (antraštės su pavadinimu). */
  function inject(h, blk) {
    if (!blk) return h;
    const tp = document.createElement('template');
    tp.innerHTML = h;
    const first = tp.content.firstElementChild;
    if (!first) return blk + h;
    first.insertAdjacentHTML('afterend', blk);
    return tp.innerHTML;
  }

  /* ---------- pakeitimai (vienas commit) ---------- */
  function moveRoom(app, r, dx, dy) {
    const p = app.p;
    const inside = p.items.filter((it) => it.level === r.level && G.inPoly([it.x, it.y], r.pts));
    const g = N.levelGeom(p, r.level);
    const ops = new Set(g.openings.filter((x) => x.wall && x.wall.rooms && x.wall.rooms.length === 1 && x.wall.rooms[0] === r.id).map((x) => x.o.id));
    r.pts = r.pts.map((v) => [Math.round(v[0] + dx), Math.round(v[1] + dy)]);
    inside.forEach((it) => { it.x += dx; it.y += dy; });
    p.openings.forEach((o) => { if (ops.has(o.id)) { o.x += dx; o.y += dy; } });
  }
  function pushWall(app, w, k) {
    const p = app.p, L = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
    const d = { orig: N.clone(p.rooms), origO: N.clone(p.openings), origI: N.clone(p.items) };
    const pl = app.plan, li = pl.li;
    pl.li = app.level;
    // E3.2: bendra siena – vienas kambarys mažėja, kitas didėja (plan2d.js moveSegment); netinkamas pastūmimas atmetamas
    const ok = pl.moveSegment(d, w.a, w.b, n[0] * k, n[1] * k, { altKey: true });
    // pažymėta siena pasislinko – atnaujiname jos geometriją (raktas pagal naujas koordinates)
    if (ok && d.mid2 && pl.reselWall) pl.reselWall(d.mid2, u);
    pl.li = li;
    if (!ok) app.toast(t('Sienos taip toli pastumti negalima – kambarys išnyktų.'));
    return ok;
  }
  /** true – laukas apdorotas. */
  function input(app, el) {
    const id = el.id.slice(3), s = app.sel, p = app.p;
    if (id === 'xy') { // Aruodas: „X; Y“ – abu iš karto (vienas commit, centras nejuda kitaip)
      const o = app.selObj ? app.selObj() : null, m = String(el.value).split(/[;\s]+/).map((q) => parseFloat(q.replace(',', '.'))).filter((q) => isFinite(q));
      if (!s || s.kind !== 'item' || !o || m.length < 2) { app.toast(t('Įveskite du skaičius: X; Y (cm).')); app.renderPanel(); return true; }
      if (app.locked) { if (app.lockedToast) app.lockedToast(); return true; }
      o.x = Math.round(m[0]); o.y = Math.round(m[1]); return app.commit(), true;
    }
    const v = el.dataset.u === 'm' ? N.parseM(el.value) : parseFloat(String(el.value).replace(',', '.')); // metrų laukai → cm
    if (!s) return true;
    // E1 (kritikas 1): nerealios reikšmės atmetamos su pranešimu (ne užstrigimas)
    const lim = N.SIZE_MAX ? N.SIZE_MAX.side * 4 : 20000;
    if (v == null || !isFinite(v) || Math.abs(v) > lim) { app.toast(t('Netinkama reikšmė. Leidžiama iki {m} m.', { m: lim / 100 })); app.renderPanel(); return true; }
    if (app.locked) { if (app.lockedToast) app.lockedToast(); return true; }
    const o = app.selObj ? app.selObj() : null;
    if (s.kind === 'item' && o) {
      if (id === 'x') o.x = v; else if (id === 'y') o.y = v; else if (id === 'rot') o.rot = ((Math.round(v) % 360) + 360) % 360; else return true;
      return app.commit(), true;
    }
    if (s.kind === 'room' && o) {
      const bb = G.bbox(o.pts), dx = id === 'x' ? Math.round(v - bb.x0) : 0, dy = id === 'y' ? Math.round(v - bb.y0) : 0;
      if (!dx && !dy) return true;
      moveRoom(app, o, dx, dy);
      return app.commit(), true;
    }
    if (s.kind === 'opening' && o && id === 'off') {
      const I = openInfo(p, o);
      if (!I) return true;
      const off = N.clamp(v, 0, Math.max(0, I.L - o.w)), c = off + o.w / 2, u = [(I.w.b[0] - I.w.a[0]) / I.L, (I.w.b[1] - I.w.a[1]) / I.L];
      o.x = Math.round(I.w.a[0] + u[0] * c); o.y = Math.round(I.w.a[1] + u[1] * c);
      return app.commit(), true;
    }
    if (s.kind === 'wall' && s.wall) {
      if (id === 'lh') { N.getLevel(p, app.level).height = N.clamp(v, 200, 450); return app.commit(), true; }
      if (id === 'push' && v) { if (pushWall(app, s.wall, v)) app.commit(); else app.renderPanel(); return true; }
      return true;
    }
    if (s.kind === 'fwall' && o) {
      if (id === 'len') {
        const L = G.dist(o.a, o.b) || 1, nl = N.clamp(v, 20, N.SIZE_MAX ? N.SIZE_MAX.side : 5000);
        o.b = [Math.round(o.a[0] + ((o.b[0] - o.a[0]) / L) * nl), Math.round(o.a[1] + ((o.b[1] - o.a[1]) / L) * nl)];
      } else if (id === 'x' || id === 'y') {
        const i = id === 'x' ? 0 : 1, d = Math.round(v - o.a[i]);
        o.a = o.a.slice(); o.b = o.b.slice(); o.a[i] += d; o.b[i] += d;
      } else return true;
      return app.commit(), true;
    }
    if (s.kind === 'support' && N.Span) {
      const x = supOf(p, s.id);
      if (!x) return true;
      let dv = null;
      if (x.kind === 'beam' && id === 'push' && v) { const L = G.dist(x.a, x.b) || 1; dv = [-(x.b[1] - x.a[1]) / L * v, (x.b[0] - x.a[0]) / L * v]; }
      else if (x.kind !== 'beam' && (id === 'x' || id === 'y')) dv = id === 'x' ? [v - x.x, 0] : [0, v - x.y];
      if (!dv) return true;
      // ta pati logika kaip tempiant plane (sija – su kolonomis, atremiama į sienas; kolona – išilgai sijos)
      const w0 = x.kind === 'beam' ? [(x.a[0] + x.b[0]) / 2, (x.a[1] + x.b[1]) / 2] : [x.x, x.y];
      const d = N.Span.dragStart(p, x.id, w0);
      if (d && N.Span.dragTo(p, d, [w0[0] + dv[0], w0[1] + dv[1]]) && N.Span.dragEnd(app, d)) app.commit(); else app.renderPanel();
      return true;
    }
    if (s.kind === 'siteobj') {
      const rec = siteRec(p, s.id);
      if (!rec || (id !== 'x' && id !== 'y')) return true;
      const i = id === 'x' ? 0 : 1, cur = rec.geom.t === 'point' ? rec.geom.pts[0][i] : G.bbox(rec.geom.pts)[i ? 'y0' : 'x0'], d = Math.round(v - cur);
      if (!d) return true;
      rec.geom.pts = rec.geom.pts.map((q) => { const n = q.slice(); n[i] += d; return n; });
      return app.commit(), true;
    }
    if (s.kind === 'eng') {
      const q = engPt(p, s.id);
      if (!q || (id !== 'x' && id !== 'y')) return true;
      q[id] = Math.round(v);
      return app.commit(), true;
    }
    return true;
  }

  /* ---------- rodyklės judinimo režime (aplinkos objektai, sijos, pertvaros; baldai ir kambariai – app.js) ---------- */
  function arrows(app, e) {
    if (!MM || !MM.is(app.sel) || app.locked) return false;
    const s = app.sel, p = app.p, st = e.shiftKey ? 10 : 1;
    const k = e.key, dx = k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, dy = k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0;
    if (!dx && !dy) return false;
    if (s.kind === 'siteobj') { const rec = siteRec(p, s.id); if (!rec) return false; rec.geom.pts = rec.geom.pts.map((q) => [q[0] + dx, q[1] + dy]); }
    else if (s.kind === 'fwall') { const o = app.selObj(); if (!o) return false; o.a = [o.a[0] + dx, o.a[1] + dy]; o.b = [o.b[0] + dx, o.b[1] + dy]; }
    else if (s.kind === 'eng') { const q = engPt(p, s.id); if (!q) return false; q.x += dx; q.y += dy; }
    else if (s.kind === 'opening') {
      const o = app.selObj(), I = o && openInfo(p, o);
      if (!I) return false;
      const u = [(I.w.b[0] - I.w.a[0]) / I.L, (I.w.b[1] - I.w.a[1]) / I.L], k1 = dx * u[0] + dy * u[1];
      if (!k1) return false;
      const off = N.clamp(I.off + Math.sign(k1) * st, 0, Math.max(0, I.L - o.w)), c = off + o.w / 2;
      o.x = Math.round(I.w.a[0] + u[0] * c); o.y = Math.round(I.w.a[1] + u[1] * c);
    } else return false;
    e.preventDefault();
    app.commit();
    return true;
  }

  /* ---------- N.ItemPanel: srities dalys daikto skydelyje (E1, KELIONE 6) ----------
     Sritis (Interjeras, Apdaila, Išorė, Aplinka) registruoja savo skydelio dalį, P failų neredaguodama:
       N.ItemPanel.register('apdaila-grindys', { kinds: ['room'], order: 20, title: 'Grindys',
         render(sel, p, D) { return '<select data-k="mat">…</select><button data-k="apply">Pakeisti</button>'; },
         onInput(e, sel, p) { …keičia p…; N.App.commit(); return true; },   // „change“ (galutinė reikšmė); live: true – ir „input“
         onClick(e, sel, p) { …; N.App.commit(); return true; },
         quote(sel, p, patch) { return { delta: 120 }; } });              // kainos pokytis € prieš patvirtinimą
     Dalis rodoma pažymėto objekto skydelyje po antraštės ir „Padėtis ir matmenys“ (pagal order, tada id). Dalies laukai ir
     mygtukai gauna data-ip="<id>" – įvykiai keliauja tik tos dalies onInput / onClick; grąžinus ne true – toliau senam skydeliui.
     Pakeitęs p, tvarkyklė kviečia N.App.commit() vieną kartą (vienas atšaukimo žingsnis; perpiešia 2D, 3D ir skydelį).
     Klaida vienoje dalyje skydelio nesugadina: vietoje dalies – pastaba, kitos dalys veikia.
     sel formos: { kind: 'item' | 'room' | 'opening', id } (aukštas – objekto level); siena { kind: 'wall', key, wall, level };
     pertvara { kind: 'fwall', id, level }; sija / kolona { kind: 'support', id }; sklypo objektas { kind: 'siteobj', id } ('site' –
     sinonimas); stogas { kind: 'roof', id } (id iš N.Core.roofs.list(p): main, rf-…, exp<aukštas>); fasado zona
     { kind: 'facadeZone', key: wallProps raktas, role: 'main' | 'accent' | 'gable' | 'plinth' }. Stogą ir fasado zoną 3D
     paspaudimu dar nepažymi (stogo / fasado tinkleliai be userData.pick) – kol kas N.App.select({ kind: 'roof', id: 'main' }).
     Kritikas 2 (6): sienos dalis gali nurodyti side: 'in' | 'out' – tada ji rodoma sienos pusės skyriuje: 'in' – „Vidinė pusė (kambarys)“
     (vidinei sienai – kiekvienam iš dviejų kambarių atskirai), 'out' – „Išorinė pusė (fasadas)“ (tik išorinei sienai). render / onInput /
     onClick gauna sel su side ir room (kambario id; 'out' – null). Dalis be side – bendroje skydelio dalyje. N.ItemPanel.sides(sel). */
  const PARTS = new Map();
  const ALIAS = { site: 'siteobj' };
  const HEAD = { roof: 1, facadeZone: 1 };
  const ROLE = { main: 'Pagrindinė fasado dalis', accent: 'Akcentas', gable: 'Frontonas', plinth: 'Cokolis' };
  const errNote = (title) => `<p class="note ip-err" role="alert">${esc(t('Dalies „{n}“ šiuo metu parodyti nepavyko – kitos skydelio dalys veikia.', { n: title }))}</p>`;
  const partOf = (el) => { const h = el && el.closest && el.closest('[data-ip]'); return h ? PARTS.get(h.dataset.ip) || null : null; };
  /** Ar pažymėtas objektas dar yra projekte (kitaip skydelis rodo aukšto skydelį – dalių nededame). */
  function alive(app, s) {
    if (!s) return false;
    if (['item', 'room', 'opening', 'fwall'].includes(s.kind)) return !!(app.selObj && app.selObj());
    if (s.kind === 'wall') return !!s.wall;
    if (s.kind === 'roof') return !!(N.Core && N.Core.roofs && N.Core.roofs.list(app.p).some((r) => r.id === s.id));
    if (s.kind === 'facadeZone') return !!s.key;
    return true;
  }
  const SIDES = ['in', 'out'];
  /** Dalys šiam pažymėjimui. side: undefined – visos; null – be pusės (sienai – bendros); 'in' / 'out' – tos pusės (tik sienai). */
  function partsFor(sel, side) {
    if (!sel) return [];
    const wall = sel.kind === 'wall';
    return [...PARTS.values()].filter((x) => (x.kinds.includes('*') || x.kinds.includes(sel.kind)) && (!wall || side === undefined || (side === null ? !x.side : x.side === side)))
      .sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1));
  }
  function renderList(app, s, L, D, extra) {
    return L.map((x) => {
      let h;
      try { h = x.render(s, app.p, D); } catch (err) { console.error('ItemPanel ' + x.id, err); return `<div class="ip-part" data-ip="${esc(x.id)}">${errNote(x.title || x.id)}</div>`; }
      if (h == null || h === '') return '';
      const tp = document.createElement('template');
      tp.innerHTML = String(h);
      tp.content.querySelectorAll('input, select, textarea, button').forEach((el) => el.setAttribute('data-ip', x.id));
      return `<div class="ip-part" data-ip="${esc(x.id)}"${extra || ''}>${x.title ? `<h2>${esc(x.title)}</h2>` : ''}${tp.innerHTML}</div>`;
    }).join('');
  }
  const derive = (app) => { try { return N.Core && N.Core.derive ? N.Core.derive(app.p) : null; } catch (err) { console.error('ItemPanel derive', err); return null; } };
  function renderParts(app) {
    const s = app.sel, L = partsFor(s, s && s.kind === 'wall' ? null : undefined);
    if (!L.length || !alive(app, s)) return '';
    return renderList(app, s, L, derive(app));
  }
  /** Kritikas 2 (6): sienos pusės – kiekvienai pusei atskiras skyrius. Išorinė siena: „Vidinė pusė (kambarys)“ ir „Išorinė pusė (fasadas)“;
      vidinė siena – abu kambariai („Pusė į kambarį „…““). Skyriuje – akcentinės sienos parinktys (N.MatPicker.sideBlock) ir dalys su
      side: 'in' (kiekvienam kambariui; sel.side = 'in', sel.room = kambario id) arba side: 'out' (sel.side = 'out'). */
  function sides(app, s) {
    const w = s && s.wall, p = app.p;
    if (!w || !p) return [];
    const rooms = (w.rooms || []).map((id) => p.rooms.find((r) => r.id === id)).filter((r) => r && !(N.isOutdoor && N.isOutdoor(r)));
    const L = rooms.map((r) => ({ side: 'in', room: r, title: w.ext || rooms.length < 2 ? t('Vidinė pusė ({r})', { r: r.name || t('kambarys') }) : t('Pusė į kambarį „{r}“', { r: r.name || t('kambarys') }) }));
    if (w.ext) L.push({ side: 'out', room: null, title: t('Išorinė pusė (fasadas)') });
    return L;
  }
  function wallSides(app, s) {
    s = s || app.sel;
    if (!s || s.kind !== 'wall' || !s.wall) return '';
    const D = derive(app), w = s.wall;
    return sides(app, s).map((x) => {
      const ss = Object.assign({}, s, { side: x.side, room: x.room ? x.room.id : null });
      const attr = ` data-side="${x.side}"${x.room ? ` data-room="${esc(x.room.id)}"` : ''}`;
      let body = '';
      if (x.side === 'in' && N.MatPicker && N.MatPicker.sideBlock) { try { body += N.MatPicker.sideBlock(app, Object.assign({}, w, { rooms: [x.room.id] })); } catch (err) { console.error('ui-item sideBlock', err); } }
      body += renderList(app, ss, partsFor(s, x.side), D, attr);
      if (!body) body = x.side === 'out'
        ? `<p class="mu ip-sidenote">${esc(t('Fasado apdaila keičiama „Išorė“ → „Fasadas“.'))}</p><div class="row"><button type="button" class="btn sm" data-ipgo="out">${esc(t('Atidaryti išorę'))}</button></div>`
        : `<p class="mu ip-sidenote">${esc(t('Šios pusės apdaila – kaip viso kambario.'))}</p>`;
      return `<section class="ip-side"${attr} aria-label="${esc(x.title)}"><h2>${esc(x.title)}</h2>${body}</section>`;
    }).join('');
  }
  /** Antraštė objektams, kurių senasis skydelis neturi (stogas, fasado zona). */
  function headFor(app, s) {
    if (typeof HEAD[s.kind] === 'function') return HEAD[s.kind](app, s) || ''; // E3.4: N.ItemPanel.head(kind, fn) – naujų rūšių antraštė (nuovaža)
    if (s.kind === 'roof') {
      const r = N.Core.roofs.list(app.p).find((q) => q.id === s.id), ty = N.ROOF_TYPES && N.ROOF_TYPES[r.type];
      const nm = r.kind === 'main' ? t('Pagrindinis stogas') : r.kind === 'part' ? t('Atskiras stogas') : t('Atvira dalis (plokščias stogas)');
      return `<div><h2>${esc(t('Stogas'))}</h2><h3>${esc(nm)}${ty && ty.name ? ' · ' + esc(ty.name) : ''}</h3></div>`;
    }
    return `<div><h2>${esc(t('Fasadas'))}</h2><h3>${esc(t(ROLE[s.role] || ROLE.main))}</h3></div>`;
  }
  /** Dalies tvarkyklė – klaida rodoma pranešimu, skydelis veikia toliau. */
  function call(app, x, fn, e) {
    const sec = e && e.target && e.target.closest && e.target.closest('[data-side]'); // sienos pusė: sel.side, sel.room
    const sel = sec && app.sel ? Object.assign({}, app.sel, { side: sec.dataset.side, room: sec.dataset.room || null }) : app.sel;
    try { return x[fn](e, sel, app.p) === true; } catch (err) {
      console.error('ItemPanel ' + x.id + '.' + fn, err);
      if (app.toast) app.toast(t('Dalies „{n}“ veiksmas nepavyko. Pabandykite dar kartą.', { n: x.title || x.id }));
      return true;
    }
  }
  N.ItemPanel = {
    register(id, def) {
      if (!id || typeof id !== 'string' || !def || typeof def.render !== 'function') throw new Error('N.ItemPanel.register(id, { kinds, render }) – reikia id ir render');
      const kinds = (Array.isArray(def.kinds) && def.kinds.length ? def.kinds : ['item']).map((k) => ALIAS[k] || k);
      PARTS.set(id, Object.assign({}, def, { id, kinds, order: isFinite(def.order) ? +def.order : 100, side: SIDES.includes(def.side) ? def.side : null }));
      this.refresh();
      return this;
    },
    /** Naujos pažymėjimo rūšies (pvz. 'ramp') antraštė: fn(app, sel) → HTML; skydelyje – antraštė ir šios rūšies dalys (be senojo skydelio). */
    head(kind, fn) { if (kind && typeof fn === 'function') HEAD[kind] = fn; return this; },
    unregister(id) { const had = PARTS.delete(id); if (had) this.refresh(); return had; },
    list() { return [...PARTS.values()].sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1)).map((x) => ({ id: x.id, kinds: x.kinds.slice(), order: x.order, title: x.title || '', side: x.side || null })); },
    /** Dalys, rodomos šiam pažymėjimui (numatytai – dabartiniam). */
    for(sel) { return partsFor(sel === undefined ? A.sel : sel).map((x) => x.id); },
    /** Kritikas 2 (6): sienos pusės [{ side: 'in' | 'out', room: kambario id | null, title }] pažymėtai (ar nurodytai) sienai. */
    sides(sel) { const s = sel === undefined ? A.sel : sel; return sides(A, s).map((x) => ({ side: x.side, room: x.room ? x.room.id : null, title: x.title })); },
    /** Perpiešia skydelį, jei kas nors pažymėta (pvz., kai dalies duomenys įkelti vėliau). */
    refresh() { if (A.p && A.sel && A.renderPanel) A.renderPanel(); },
    /** Dalies kainos pokytis: { delta } € arba null (dalis be quote ar klaida). */
    quote(id, patch, sel) {
      const x = PARTS.get(id), s = sel || A.sel;
      if (!x || typeof x.quote !== 'function' || !s) return null;
      try { return x.quote(s, A.p, patch) || null; } catch (err) { console.error('ItemPanel ' + id + '.quote', err); return null; }
    },
  };

  /* ---------- kabliukai ---------- */
  wrap(A, 'panelSel', function (orig) {
    const s = this.sel;
    if (s && HEAD[s.kind] && alive(this, s)) {
      try { return headFor(this, s) + (renderParts(this) || `<p class="mu">${esc(t('Šiai daliai nustatymų dar nėra.'))}</p>`); } catch (err) { console.error('ItemPanel', err); }
    }
    const h = orig.call(this);
    if (!this.sel) return h;
    let blk = '', parts = '';
    try { blk = block(this); } catch (err) { console.error('ui-item', err); }
    try { parts = renderParts(this); } catch (err) { console.error('ItemPanel', err); }
    let out;
    try { out = inject(h, blk + parts); } catch (err) { console.error('ui-item', err); out = h; }
    if (this.sel.kind === 'wall') { // kritikas 2 (6): pusių skyriai – prieš apatinę pastabą
      let sd = '';
      try { sd = wallSides(this, this.sel); } catch (err) { console.error('ui-item wallSides', err); }
      if (sd) {
        const tp = document.createElement('template');
        tp.innerHTML = out;
        const notes = [...tp.content.children].filter((el) => el.classList.contains('note'));
        if (notes.length) { notes[notes.length - 1].insertAdjacentHTML('beforebegin', sd); out = tp.innerHTML; } else out += sd;
      }
    }
    return out;
  });
  wrap(A, 'panelInput', function (orig, e, live) {
    const el = e && e.target;
    if (el && el.id && el.id.startsWith('ui-')) { if (!live && !el.readOnly) input(this, el); return; }
    const x = partOf(el);
    if (x) {
      if (live && !x.live) return; // dalis gauna „change“ (galutinę reikšmę); live: true – ir kiekvieną „input“
      if (typeof x.onInput === 'function' && call(this, x, 'onInput', e)) return;
    }
    return orig.call(this, e, live);
  });
  wrap(A, 'panelClick', function (orig, e) {
    const go = e && e.target && e.target.closest && e.target.closest('[data-ipgo]');
    if (go) { this.setStep(go.dataset.ipgo); return; } // sienos išorinė pusė → „Išorė“
    const x = partOf(e && e.target);
    if (x && typeof x.onClick === 'function' && call(this, x, 'onClick', e)) return;
    return orig.call(this, e);
  });
  wrap(A, 'select', function (orig, sel) {
    if (MM) MM.sync(sel);
    const changed = !MM || MM.k(sel) !== MM.k(this.sel);
    const r = orig.call(this, sel);
    // E1 (kritikas 18): pažymėjus kitą daiktą skydelis rodomas nuo viršaus (matoma antraštė)
    if (changed && sel) {
      for (let el = document.getElementById('pb'); el && el !== document.body; el = el.parentElement) if (el.scrollTop) el.scrollTop = 0;
    }
    return r;
  });
  wrap(A, 'keydown', function (orig, e) {
    const tag = ((e.target && e.target.tagName) || '').toLowerCase();
    if (e.key && e.key.startsWith('Arrow') && tag !== 'input' && tag !== 'select' && tag !== 'textarea' && !e.ctrlKey && !e.metaKey && this.sel && arrows(this, e)) return;
    return orig.call(this, e);
  });

  N.UIItem = { fields, block, input, wallSides, MoveMode: MM };
})();
