#!/usr/bin/env python3
# Šablonų 3D miniatiūrų lapai (sprite): app/img/sablonai/<id>.jpg → app/img/sablonai/lapas-<n>.jpg (8 × 8 po 320 × 200)
# ir app/js/p-sablonai-sprite.js (N.TPL_SPRITE = { id: [lapas, stulpelis, eilutė] }, N.TPL_SPRITE_V – versija).
# Kodėl: artefakte gali būti ≤ 512 failų – 322 atskiros miniatiūros netelpa; lapai – 6 failai. Atskiri JPG lieka repo
# (įrankiams ir testams), artefakte publikuojami tik lapai. Paleidimas: python3 tools/sablonu-sprite.py (po sablonu-miniatiuros.js).
import os, re, hashlib, json
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app')
D = os.path.join(ROOT, 'img', 'sablonai')
W, H, C, R = 320, 200, 8, 8
ids = sorted(f[:-4] for f in os.listdir(D) if f.endswith('.jpg') and not f.startswith('lapas-'))
for f in os.listdir(D):
    if f.startswith('lapas-'): os.remove(os.path.join(D, f))
per = C * R
m = {}
h = hashlib.sha1()
for s in range((len(ids) + per - 1) // per):
    chunk = ids[s * per:(s + 1) * per]
    rows = (len(chunk) + C - 1) // C
    sheet = Image.new('RGB', (W * C, H * rows), (236, 238, 240))
    for i, id_ in enumerate(chunk):
        im = Image.open(os.path.join(D, id_ + '.jpg')).convert('RGB')
        if im.size != (W, H): im = im.resize((W, H))
        sheet.paste(im, ((i % C) * W, (i // C) * H))
        m[id_] = [s, i % C, i // C, rows]
    out = os.path.join(D, 'lapas-%d.jpg' % s)
    sheet.save(out, 'JPEG', quality=80, optimize=True, progressive=True)
    h.update(open(out, 'rb').read())
v = h.hexdigest()[:10]
js = ('/* Sugeneruota: python3 tools/sablonu-sprite.py – šablonų miniatiūrų lapai (sprite). Neredaguoti ranka.\n'
      '   N.TPL_SPRITE[id] = [lapas, stulpelis, eilutė, eilučių lape]; lapas – img/sablonai/lapas-<n>.jpg (%d stulpelių po %d × %d px). */\n'
      '(function () {\n  const N = (window.N = window.N || {});\n  N.TPL_SPRITE_V = %s;\n  N.TPL_SPRITE_C = %d;\n  N.TPL_SPRITE = %s;\n})();\n') % (C, W, H, json.dumps(v), C, json.dumps(m, separators=(',', ':')))
open(os.path.join(ROOT, 'js', 'p-sablonai-sprite.js'), 'w').write(js)
print('lapų: %d, miniatiūrų: %d, versija %s' % ((len(ids) + per - 1) // per, len(ids), v))
