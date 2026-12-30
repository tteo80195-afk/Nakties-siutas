#!/usr/bin/env python3
"""PRODUKTAS: sablonas.html + kadrai/*.jpg -> index.html (vienas failas be išorinių nuorodų)."""
import base64, pathlib, re
d = pathlib.Path(__file__).resolve().parent
html = (d / 'sablonas.html').read_text(encoding='utf-8')
html = re.sub(r'src="(kadrai/[\w.-]+\.jpg)"', lambda m: 'src="data:image/jpeg;base64,' + base64.b64encode((d / m.group(1)).read_bytes()).decode() + '"', html)
(d / 'index.html').write_text(html, encoding='utf-8')
print('index.html', (d / 'index.html').stat().st_size // 1024, 'KB')
