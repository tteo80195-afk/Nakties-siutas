#!/usr/bin/env python3
"""HDRI (.hdr, Radiance RGBE su RLE) -> *.rgbe.png be nuostolių: R, G, B, E baitai į PNG RGBA kanalus.
Artefaktų serveris .hdr failų neleidžia, todėl app/assets/hdri/ laikomi tik PNG; dekoduojama parts3d/e-pt.js (ptDecodeRgbePng).
Naudojimas: python3 tools/hdri-rgbe-png.py tools/hdri/*.hdr  (rezultatas – app/assets/hdri/<vardas>.rgbe.png)"""
import sys, os, numpy as np
from PIL import Image

def read_rgbe(p):
    b = open(p, 'rb').read(); pos = 0
    def line():
        nonlocal pos
        e = b.index(b'\n', pos); s = b[pos:e].decode('latin1'); pos = e + 1; return s
    if not line().startswith('#?'): raise ValueError('ne HDR')
    while True:
        l = line()
        if l == '': break
        if l.startswith('FORMAT=') and '32-bit_rle_rgbe' not in l: raise ValueError('formatas')
    t = line().split()
    if t[0] != '-Y' or t[2] != '+X': raise ValueError('orientacija')
    H, W = int(t[1]), int(t[3])
    out = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        if b[pos] != 2 or b[pos + 1] != 2: raise ValueError('be RLE')
        pos += 4
        for c in range(4):
            x = 0
            while x < W:
                n = b[pos]; pos += 1
                if n > 128:
                    n -= 128; out[y, x:x + n, c] = b[pos]; pos += 1
                else:
                    out[y, x:x + n, c] = np.frombuffer(b[pos:pos + n], np.uint8); pos += n
                x += n
    return out

if __name__ == '__main__':
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'assets', 'hdri')
    for p in sys.argv[1:]:
        rgbe = read_rgbe(p)
        o = os.path.join(dst, os.path.basename(p)[:-4] + '.rgbe.png')
        Image.fromarray(rgbe, 'RGBA').save(o, optimize=True)
        assert (np.asarray(Image.open(o)) == rgbe).all(), 'PNG ne be nuostolių'
        print(os.path.basename(o), os.path.getsize(o))
