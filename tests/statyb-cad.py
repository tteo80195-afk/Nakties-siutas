# STATYB e1230: DXF (ezdxf auditas, matmenys, sluoksniai) ir IFC (schema, aukštai, sienos, angos, patalpos) palyginimas su planu. Kviečia tests/statyb-cad.js.
import sys, json, math, collections, re, ezdxf, ifcopenshell, ifcopenshell.geom as geom, ifcopenshell.validate as V, ifcopenshell.util.element as ue, numpy as np
O = sys.argv[1]; on = geom.settings(); on.set('use-world-coords', True); off = geom.settings(); off.set('use-world-coords', True); off.set('disable-opening-subtractions', True)
def vol(s):
    v = np.array(s.geometry.verts).reshape(-1, 3); t = np.array(s.geometry.faces).reshape(-1, 3); a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    return abs(np.einsum('ij,ij->i', a, np.cross(b, c)).sum() / 6), v
def qty(e): return {k: v for q in ue.get_psets(e).values() for k, v in q.items()}
for id in sys.argv[2:]:
    m = json.load(open(f'{O}/{id}.json')); r = dict(id=id, bad=[], n={}); bad = r['bad']; lv = {l['idx']: l for l in m['levels']}
    for x in ('dxf', 'st.dxf'):
        d = ezdxf.readfile(f'{O}/{id}.{x}'); a = d.audit(); ms = d.modelspace(); n = 0
        if a.errors or a.fixes: bad.append(f'{x}: auditas {len(a.errors)} klaidų, {len(a.fixes)} pataisymų')
        for q in ms.query('DIMENSION'):
            n += 1; v = q.get_measurement() * d.dimstyles.get(q.dxf.dimstyle).dxf.dimlfac; t = [e.dxf.text for e in d.blocks.get(q.dxf.geometry) if e.dxftype() == 'TEXT']
            if not t or abs(v - float(re.sub(r'\s', '', t[0]).replace(',', '.'))) > 1: bad.append(f'{x}: matmuo {v:.2f} ≠ {t}')
        L = {e.dxf.layer for e in ms}; un = [l for l in L if not d.layers.has_entry(l)]
        if un: bad.append(f'{x}: neaprašyti sluoksniai {un}')
        if L - {'0'} and [l for l in L if not re.fullmatch(r'[A-Z_]+', l) or re.search('WALL|DOOR|DIM|TEXT$|ROOM', l)]: bad.append(f'{x}: ne lietuviški sluoksniai {sorted(L)}')
        if any('?' in t.dxf.text for t in ms.query('TEXT')): bad.append(f'{x}: „?“ vietoj lietuviškų raidžių')
        r['n'][x] = [len(ms), n, len(L)]
    f = ifcopenshell.open(f'{O}/{id}.ifc'); lg = V.json_logger(); V.validate(f, lg)
    if lg.statements: bad.append(f'IFC schema: {len(lg.statements)} klaidų')
    st = sorted(round(s.Elevation * 100) for s in f.by_type('IfcBuildingStorey')); want = sorted(l['z'] for l in m['levels'] if l['used'])
    if st != want: bad.append(f'aukštai {st} ≠ {want}')
    R = [q for q in m['rooms'] if not q['out']]; left = R[:]; sp = f.by_type('IfcSpace'); mx = 0
    if len(sp) != len(R): bad.append(f'patalpų {len(sp)} ≠ {len(R)}')
    for s in sp:
        q = qty(s); vv, p = vol(geom.create_shape(on, s)); g = vv / np.ptp(p[:, 2]); z = p[:, 2].min() * 100
        c = [w for w in left if w['n'] == (s.LongName or s.Name) and abs(lv[w['l']]['z'] - z) < 1]
        if not c: bad.append(f'patalpa „{s.LongName}“ ne tame aukšte'); continue
        w = min(c, key=lambda w: abs(w['net'] - q['NetFloorArea']) + abs(w['gross'] - g)); left.remove(w)
        e = max(abs(q['NetFloorArea'] / w['net'] - 1), abs(g / w['gross'] - 1), abs(q.get('GrossFloorArea', 0) / w['gross'] - 1)); mx = max(mx, e)
        if e > .01: bad.append(f"{s.LongName}: IFC {q['NetFloorArea']:.2f} / tūrio {g:.2f} m², plane {w['net']:.2f} / {w['gross']:.2f}")
    W = m['walls'][:]; ws = f.by_type('IfcWall')
    if len(ws) != len(W): bad.append(f'sienų {len(ws)} ≠ {len(W)}')
    for w in ws:
        v1, p = vol(geom.create_shape(off, w)); v2, _ = vol(geom.create_shape(on, w)); th = min(np.ptp(p[:, 0]), np.ptp(p[:, 1])); ln = max(np.ptp(p[:, 0]), np.ptp(p[:, 1])); c = (p.min(0) + p.max(0)) / 2; z = p[:, 2].min() * 100
        q = min(W, key=lambda q: math.hypot((q['a'][0] + q['b'][0]) / 200 - c[0], -(q['a'][1] + q['b'][1]) / 200 - c[1]) + (0 if abs(lv[q['l']]['z'] - z) < 1 else 99)); W.remove(q)
        L = math.dist(q['a'], q['b']) / 100 + (q['t'] / 100 if q['ext'] else 0)
        if q['a'][0] == q['b'][0] or q['a'][1] == q['b'][1]:
            if abs(ln - L) > .001 or abs(th - q['t'] / 100) > .001: bad.append(f'siena {ln:.3f} × {th:.3f} ≠ {L:.3f} × {q["t"] / 100}')
        if bool(qty(w).get('LoadBearing')) != q['bear']: bad.append(f'siena {ln:.2f}: laikanti {not q["bear"]}')
        o = 0
        for k in w.HasOpenings:
            vo, _ = vol(geom.create_shape(on, k.RelatedOpeningElement)); o += vo / (th + .1) * th  # angos kūnas 10 cm gilesnis už sieną
        if abs(v1 - v2 - o) > .01: bad.append(f'siena {ln:.2f}: angų tūris {v1 - v2:.3f} ≠ {o:.3f}')
    A = collections.Counter((e.is_a(), round(e.OverallWidth * 100), round(e.OverallHeight * 100)) for k in ('IfcWindow', 'IfcDoor') for e in f.by_type(k)); B = collections.Counter(('IfcWindow' if o['k'] == 'window' else 'IfcDoor', round(o['w']), round(o['h'])) for o in m['ops'] if o.get('t') != 'opening')
    if A != B: bad.append(f'angų dydžiai: IFC {dict(A - B)}, plane {dict(B - A)}')
    if len(f.by_type('IfcOpeningElement')) != m['nops']: bad.append('angų skaičius')
    ra, rz = 0, -99
    for k in f.by_type('IfcSlab'):
        if k.PredefinedType != 'ROOF': continue
        _, v = vol(geom.create_shape(on, k)); t = np.array(geom.create_shape(on, k).geometry.faces).reshape(-1, 3); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); ra += np.linalg.norm(c[c[:, 2] > 1e-6], axis=1).sum() / 2; rz = max(rz, v[:, 2].max())
    wa = sum(q['a'] for q in m['roof'])
    if (not wa or abs(ra / wa - 1) > .01 or abs(rz * 100 - max(q['z'] for q in m['roof'])) > .2): bad.append(f"stogas: IFC {ra:.2f} m², viršus {rz:.3f} m; modelyje {wa:.2f} m², {max(q['z'] for q in m['roof']) / 100:.3f} m")
    r['low'] = [f"{o['k']} {o['w']}×{o['plan']} → {o['h']:.0f} cm" for o in m['ops'] if o['plan'] - o['h'] > .5]
    if sorted(s.Name for s in f.by_type('IfcBuildingStorey')) != sorted(m['names']): bad.append('aukštų pavadinimai')
    r['n']['ifc'] = [len(st), len(ws), len(m['ops']), len(sp)]; r['max'] = round(mx * 100, 4); print(json.dumps(r, ensure_ascii=False))
