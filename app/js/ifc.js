/* IFC4 eksportas (BIM): aukštai, sienos su angomis, langai, durys, perdangos, patalpos su plotais.
   Atidaroma Revit, ArchiCAD, BIMcollab, Solibri, BlenderBIM, IFC peržiūros programose.
   Vienetai – metrai. Plano y ašis apverčiama (IFC y – į šiaurę). */
(function () {
  const N = window.N;
  const G = () => N.G;
  const CH = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
  function guid() {
    const r = new Uint8Array(22);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => (r[i] = Math.random() * 256));
    let s = CH[r[0] % 4];
    for (let i = 1; i < 22; i++) s += CH[r[i] % 64];
    return s;
  }
  // STEP eilutė: ne ASCII simboliai – \X2\HHHH\X0\
  function str(s) {
    if (s == null || s === '') return '$';
    let out = '';
    for (const ch of String(s)) {
      const c = ch.codePointAt(0);
      if (ch === "'") out += "''";
      else if (ch === '\\') out += '\\\\';
      else if (c >= 32 && c < 127) out += ch;
      else if (c < 0x10000) out += '\\X2\\' + c.toString(16).toUpperCase().padStart(4, '0') + '\\X0\\';
    }
    return "'" + out + "'";
  }
  const f = (x) => {
    const v = Math.round(x * 1e5) / 1e5;
    const s = String(v);
    return /[.eE]/.test(s) ? s : s + '.';
  };

  function build(p) {
    const lines = [];
    let id = 0;
    const add = (s) => { lines.push('#' + ++id + '=' + s + ';'); return '#' + id; };
    const pt3 = (x, y, z) => add(`IFCCARTESIANPOINT((${f(x)},${f(y)},${f(z)}))`);
    const pt2 = (x, y) => add(`IFCCARTESIANPOINT((${f(x)},${f(y)}))`);
    const dir3 = (x, y, z) => add(`IFCDIRECTION((${f(x)},${f(y)},${f(z)}))`);
    const O = pt3(0, 0, 0), Z = dir3(0, 0, 1), X = dir3(1, 0, 0);
    const ax3 = (o, ref) => add(`IFCAXIS2PLACEMENT3D(${o || O},${Z},${ref || X})`);
    const O2 = pt2(0, 0);
    const ax2 = (o, ref) => add(`IFCAXIS2PLACEMENT2D(${o || O2},${ref ? ref : '$'})`);
    const lp = (rel, place) => add(`IFCLOCALPLACEMENT(${rel || '$'},${place})`);

    const name = p.name || 'Namas';
    const units = add('IFCUNITASSIGNMENT((' + [
      add('IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)'),
      add('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)'),
      add('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)'),
      add('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)'),
    ].join(',') + '))');
    const north = (p.site && p.site.north) || 0; // laipsniai; plano viršus nuo šiaurės
    const tn = add(`IFCDIRECTION((${f(Math.sin((north * Math.PI) / 180))},${f(Math.cos((north * Math.PI) / 180))}))`);
    const ctx = add(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,${ax3()},${tn})`);
    const body = add(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${ctx},$,.MODEL_VIEW.,$)`);
    const proj = add(`IFCPROJECT('${guid()}',$,${str(name)},${str('Namo konfigūratorius')},$,$,$,(${ctx}),${units})`);

    const siteP = lp(null, ax3());
    const site = add(`IFCSITE('${guid()}',$,${str('Sklypas')},$,$,${siteP},$,$,.ELEMENT.,$,$,$,$,$)`);
    const bldP = lp(siteP, ax3());
    const bld = add(`IFCBUILDING('${guid()}',$,${str(name)},$,$,${bldP},$,$,.ELEMENT.,$,$,$)`);
    add(`IFCRELAGGREGATES('${guid()}',$,$,$,${proj},(${site}))`);
    add(`IFCRELAGGREGATES('${guid()}',$,$,$,${site},(${bld}))`);

    const shape = (items, type) => add(`IFCPRODUCTDEFINITIONSHAPE($,$,(${add(`IFCSHAPEREPRESENTATION(${body},'Body','${type || 'SweptSolid'}',(${items.join(',')}))`)}))`);
    const box = (cx, cy, w, d, z0, h, refX) => {
      const prof = add(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${ax2(pt2(cx, cy))},${f(w)},${f(d)})`);
      return add(`IFCEXTRUDEDAREASOLID(${prof},${ax3(pt3(0, 0, z0))},${Z},${f(h)})`);
    };
    const matCache = {};
    const material = (nm) => matCache[nm] || (matCache[nm] = { m: add(`IFCMATERIAL(${str(nm)},$,$)`), els: [] });
    const pset = (el, nm, props) => {
      const ps = props.map(([k, t, v]) => add(`IFCPROPERTYSINGLEVALUE(${str(k)},$,${t}(${v}),$)`));
      const s = add(`IFCPROPERTYSET('${guid()}',$,${str(nm)},$,(${ps.join(',')}))`);
      add(`IFCRELDEFINESBYPROPERTIES('${guid()}',$,$,$,(${el}),${s})`);
    };
    const qto = (el, nm, qs) => {
      const q = qs.map(([k, t, v]) => add(`${t}(${str(k)},$,$,${f(v)},$)`));
      const s = add(`IFCELEMENTQUANTITY('${guid()}',$,${str(nm)},$,$,(${q.join(',')}))`);
      add(`IFCRELDEFINESBYPROPERTIES('${guid()}',$,$,$,(${el}),${s})`);
    };

    const levels = N.sortLevels(p).slice();
    const storeys = [];
    const stats = { walls: 0, windows: 0, doors: 0, spaces: 0, slabs: 0 };
    const RT = N.ROOM_TYPES || {};
    levels.forEach((Lv, k) => {
      const li = Lv.idx;
      const z = N.levelZ(p, li) / 100;
      const nm = li < 0 ? 'Rūsys' : li === 0 ? '1 aukštas' : (li + 1) + ' aukštas';
      const stP = lp(bldP, ax3(pt3(0, 0, z)));
      const st = add(`IFCBUILDINGSTOREY('${guid()}',$,${str(nm)},$,$,${stP},$,$,.ELEMENT.,${f(z)})`);
      storeys.push(st);
      const els = [];
      const g = N.levelGeom(p, li);
      const H = Lv.height / 100;
      const upper = levels[k + 1];
      const wallH = upper ? H + (upper.slab || 0) / 100 : H;
      const knee = N.Attic && N.Attic.kneeOf ? N.Attic.kneeOf(p, li) / 100 : 0; // pastogės sienelė

      // perdanga po aukštu (išorės kontūrai)
      g.loops.forEach((loop, i) => {
        const pts = G().ccw(loop).map((v) => pt2(v[0] / 100, -v[1] / 100));
        pts.push(pts[0]);
        const prof = add(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${add(`IFCPOLYLINE((${pts.join(',')}))`)})`);
        const t = (Lv.slab || 30) / 100;
        const solid = add(`IFCEXTRUDEDAREASOLID(${prof},${ax3(pt3(0, 0, -t))},${Z},${f(t)})`);
        const sl = add(`IFCSLAB('${guid()}',$,${str(li <= 0 && k === 0 ? 'Grindys ant grunto' : 'Perdanga')},$,$,${lp(stP, ax3())},${shape([solid])},$,${li <= 0 && k === 0 ? '.BASESLAB.' : '.FLOOR.'})`);
        els.push(sl); stats.slabs++;
        material(li <= 0 && k === 0 ? 'Betonas (pamatų plokštė)' : 'Gelžbetonis (perdanga)').els.push(sl);
        qto(sl, 'Qto_SlabBaseQuantities', [['NetArea', 'IFCQUANTITYAREA', G().absArea(loop) / 1e4], ['Depth', 'IFCQUANTITYLENGTH', t]]);
      });

      // sienos + angos
      const byWall = new Map();
      g.openings.forEach((e) => { if (e.wall) { if (!byWall.has(e.wall)) byWall.set(e.wall, []); byWall.get(e.wall).push(e); } });
      g.walls.forEach((w) => {
        if (w.kind === 'fence') return;
        const ax = w.a[0] / 100, ay = -w.a[1] / 100, bx = w.b[0] / 100, by = -w.b[1] / 100;
        const L = Math.hypot(bx - ax, by - ay);
        if (L < 0.05) return;
        const ux = (bx - ax) / L, uy = (by - ay) / L;
        const t = w.t / 100;
        const ext = w.ext ? t / 2 : 0; // išorinės sienos užlenda kampuose
        const wp = lp(stP, add(`IFCAXIS2PLACEMENT3D(${pt3(ax, ay, 0)},${Z},${dir3(ux, uy, 0)})`));
        let wH = wallH, solid, wTop = null;
        let pr = null;
        if (knee > 0) { try { pr = N.Attic.wallProfile(p, w.a, w.b, 0, w.ext ? 1e5 : Lv.height, 0, L * 100); } catch (e) { pr = null; } }
        if (pr && pr.length >= 2) {
          // pastogės siena: viršus seka stogą (frontonai – trikampiai, šoninės – iki sienelės)
          const top = (sm) => Math.max(0.05, N.Attic.profAt(pr, Math.max(0, Math.min(L * 100, sm * 100))) / 100);
          const P2 = [[-ext, 0], [L + ext, 0], [L + ext, top(L)]];
          for (let i = pr.length - 1; i >= 0; i--) P2.push([pr[i].s / 100, Math.max(0.05, pr[i].top / 100)]);
          P2.push([-ext, top(0)]);
          const pp = P2.map((q) => pt2(q[0], q[1])); pp.push(pp[0]);
          const prof = add(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${add(`IFCPOLYLINE((${pp.join(',')}))`)})`);
          solid = add(`IFCEXTRUDEDAREASOLID(${prof},${add(`IFCAXIS2PLACEMENT3D(${pt3(0, t / 2, 0)},${dir3(0, -1, 0)},${X})`)},${Z},${f(t)})`);
          wH = Math.max(...P2.map((q) => q[1]));
          wTop = top;
        } else solid = box(L / 2, 0, L + 2 * ext, t, 0, wH);
        const wl = add(`IFCWALL('${guid()}',$,${str(w.ext ? 'Išorinė siena' : w.kind === 'partition' ? 'Pertvara' : 'Vidinė siena')},$,$,${wp},${shape([solid])},$,.STANDARD.)`);
        els.push(wl); stats.walls++;
        material(w.ext ? 'Išorinė siena' : 'Vidinė siena').els.push(wl);
        pset(wl, 'Pset_WallCommon', [['IsExternal', 'IFCBOOLEAN', w.ext ? '.T.' : '.F.'], ['LoadBearing', 'IFCBOOLEAN', w.ext || (N.isBearingWall && N.isBearingWall(w)) ? '.T.' : '.F.']]);
        qto(wl, 'Qto_WallBaseQuantities', [['Length', 'IFCQUANTITYLENGTH', L], ['Width', 'IFCQUANTITYLENGTH', t], ['Height', 'IFCQUANTITYLENGTH', wH]]);
        for (const e of byWall.get(w) || []) {
          const o = e.o, sill = Math.max(0, (o.sill || 0) / 100);
          const along = e.along / 100;
          const ow = o.w / 100, oh = Math.min(o.h / 100, (wTop ? Math.min(wTop(along - ow / 2), wTop(along + ow / 2)) : wH) - sill);
          if (oh < 0.1) continue;
          const opP = lp(wp, ax3());
          const op = add(`IFCOPENINGELEMENT('${guid()}',$,${str('Anga')},$,$,${opP},${shape([box(along, 0, ow, t + 0.1, sill, oh)])},$,.OPENING.)`);
          add(`IFCRELVOIDSELEMENT('${guid()}',$,$,$,${wl},${op})`);
          if (o.type === 'opening') continue; // e1230: praėjimas be varčios – tik anga, ne IfcDoor
          const isWin = o.kind === 'window';
          const fill = box(along, 0, ow, isWin ? 0.08 : 0.06, sill, oh);
          const fP = lp(opP, ax3());
          const el = isWin
            ? add(`IFCWINDOW('${guid()}',$,${str('Langas ' + o.w + '×' + o.h)},$,$,${fP},${shape([fill])},$,${f(oh)},${f(ow)},.WINDOW.,.SINGLE_PANEL.,$)`)
            : add(`IFCDOOR('${guid()}',$,${str((o.type && /ext|lauk/.test(o.type) ? 'Lauko durys ' : 'Durys ') + o.w + '×' + o.h)},$,$,${fP},${shape([fill])},$,${f(oh)},${f(ow)},.DOOR.,.SINGLE_SWING_LEFT.,$)`);
          add(`IFCRELFILLSELEMENT('${guid()}',$,$,$,${op},${el})`);
          els.push(el);
          if (isWin) stats.windows++; else stats.doors++;
        }
      });

      // patalpos
      const spaces = [];
      p.rooms.filter((r) => r.level === li && r.pts.length >= 3 && !N.isOutdoor(r)).forEach((r) => {
        // e1230: tūris – iki vidinių sienų paviršių (iki tol – iki sienų ašių: „Revit“ plotą iš geometrijos rodė iki 31 % per didelį)
        const np = N.Core.areas.netPolygon(p, r), pts = G().ccw(np && np.length >= 3 ? np : r.pts).map((v) => pt2(v[0] / 100, -v[1] / 100));
        pts.push(pts[0]);
        const prof = add(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${add(`IFCPOLYLINE((${pts.join(',')}))`)})`);
        const solid = add(`IFCEXTRUDEDAREASOLID(${prof},${ax3()},${Z},${f(H)})`);
        const tname = (RT[r.type] && RT[r.type].name) || r.type || '';
        const sp = add(`IFCSPACE('${guid()}',$,${str(r.name || tname)},${str(tname)},$,${lp(stP, ax3())},${shape([solid])},${str(r.name || tname)},.ELEMENT.,.INTERNAL.,$)`);
        spaces.push(sp); stats.spaces++;
        const net = N.Core.areas.roomArea(p, r); // kaip plane ir PDF (be laiptų angos ir dalies žemiau 1,6 m); GrossFloorArea – visas tūrio pagrindas
        qto(sp, 'Qto_SpaceBaseQuantities', [['GrossFloorArea', 'IFCQUANTITYAREA', G().absArea(np && np.length >= 3 ? np : r.pts) / 1e4], ['NetFloorArea', 'IFCQUANTITYAREA', net], ['Height', 'IFCQUANTITYLENGTH', H]]);
      });
      if (spaces.length) add(`IFCRELAGGREGATES('${guid()}',$,$,$,${st},(${spaces.join(',')}))`);
      if (els.length) add(`IFCRELCONTAINEDINSPATIALSTRUCTURE('${guid()}',$,$,$,(${els.join(',')}),${st})`);
    });
    // stogas iš 3D modelio šlaitų registro (jei 3D vaizdas jį sukūrė)
    const rp = N.getRoofPlanes && N.getRoofPlanes(p);
    if (rp && rp.planes && rp.planes.length && storeys.length) {
      const th = 0.3, slabs = [];
      rp.planes.forEach((pl) => {
        if (!pl.poly || pl.poly.length < 3 || !pl.z || pl.z.length !== pl.poly.length) return;
        const n = pl.poly.length;
        const top = pl.poly.map((v, i) => [v[0] / 100, -v[1] / 100, pl.z[i] / 100]);
        const P = top.concat(top.map((q) => [q[0], q[1], q[2] - th]));
        const ccw = G().area(pl.poly.map((v) => [v[0], -v[1]])) > 0;
        const T = [];
        for (let i = 1; i < n - 1; i++) {
          if (ccw) { T.push([1, i + 1, i + 2], [n + 1, n + i + 2, n + i + 1]); } else { T.push([1, i + 2, i + 1], [n + 1, n + i + 1, n + i + 2]); }
        }
        for (let i = 0; i < n; i++) {
          const a = i + 1, b = ((i + 1) % n) + 1;
          if (ccw) T.push([a, n + a, n + b], [a, n + b, b]); else T.push([a, b, n + b], [a, n + b, n + a]);
        }
        const pl3 = add(`IFCCARTESIANPOINTLIST3D((${P.map((q) => '(' + q.map(f).join(',') + ')').join(',')}),$)`);
        const fs = add(`IFCTRIANGULATEDFACESET(${pl3},$,.T.,(${T.map((t) => '(' + t.join(',') + ')').join(',')}),$)`);
        const sl = add(`IFCSLAB('${guid()}',$,${str('Stogo šlaitas')},$,$,${lp(bldP, ax3())},${shape([fs], 'Tessellation')},$,.ROOF.)`);
        slabs.push(sl);
      });
      if (slabs.length) {
        const roofEl = add(`IFCROOF('${guid()}',$,${str('Stogas')},$,$,${lp(bldP, ax3())},$,$,.NOTDEFINED.)`);
        add(`IFCRELAGGREGATES('${guid()}',$,$,$,${roofEl},(${slabs.join(',')}))`);
        add(`IFCRELCONTAINEDINSPATIALSTRUCTURE('${guid()}',$,$,$,(${roofEl}),${storeys[storeys.length - 1]})`);
        material('Stogo danga').els.push(...slabs);
        stats.roof = slabs.length;
      }
    }
    if (storeys.length) add(`IFCRELAGGREGATES('${guid()}',$,$,$,${bld},(${storeys.join(',')}))`);
    Object.values(matCache).forEach((m) => { if (m.els.length) add(`IFCRELASSOCIATESMATERIAL('${guid()}',$,$,$,(${m.els.join(',')}),${m.m})`); });

    const now = new Date().toISOString().slice(0, 19);
    const head = [
      'ISO-10303-21;', 'HEADER;',
      "FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');",
      `FILE_NAME(${str(name + '.ifc')},'${now}',(''),(''),'Namo konfiguratorius','Namo konfiguratorius','');`,
      "FILE_SCHEMA(('IFC4'));", 'ENDSEC;', 'DATA;',
    ];
    return { text: head.concat(lines, ['ENDSEC;', 'END-ISO-10303-21;']).join('\n'), stats };
  }

  N.IFC = {
    build,
    async export(app) {
      const r = build(app.p);
      await app.saveBlob(new Blob([r.text], { type: 'application/x-step' }), app.fileBase() + '.ifc');
      const s = r.stats;
      app.toast(`IFC atsisiųstas: ${N.nplural(s.walls, 'siena', 'sienos', 'sienų')}, ${N.nplural(s.windows, 'langas', 'langai', 'langų')}, ${N.nplural(s.doors, 'durys', 'durys', 'durų')}, ${N.nplural(s.spaces, 'patalpa', 'patalpos', 'patalpų')}${s.roof ? ', ' + N.nplural(s.roof, 'stogo šlaitas', 'stogo šlaitai', 'stogo šlaitų') : ''}.`);
    },
  };
})();
