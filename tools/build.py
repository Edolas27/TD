#!/usr/bin/env python3
"""Baut aus index.html, css/ und js/ eine einzige Datei: dist/tower-defense.html.

  python3 tools/build.py            Einzeldatei bauen (Three.js kommt dort vom CDN)
  python3 tools/build.py --stamp    zusätzlich die ?v=-Marken in index.html auf die aktuelle Version setzen,
                                    damit Browser nach einem Update keine alten Skripte aus dem Zwischenspeicher mischen

Die Version steht an genau einer Stelle: <script>const VERSION='…';</script> in index.html.
"""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
html = (root/'index.html').read_text(encoding='utf-8')
ver = re.search(r"const VERSION='([^']+)'", html).group(1)
stamp = re.sub(r'\D+', '', ver) or '1'
if '--stamp' in sys.argv:
    html = re.sub(r'\?v=[\w.]+', '?v='+stamp, html)
    (root/'index.html').write_text(html, encoding='utf-8')
CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
def css(m): return '<style>\n'+(root/m.group(1)).read_text(encoding='utf-8')+'</style>'
def js(m):
    p = m.group(1)
    if p.endswith('vendor/three.min.js'): return f'<script src="{CDN}"></script>'
    return '<script>\n'+(root/p).read_text(encoding='utf-8')+'</script>'
out = re.sub(r'<link rel="stylesheet" href="(css/[^"?]+)(?:\?[^"]*)?">', css, html)
out = re.sub(r'<script src="(js/[^"?]+)(?:\?[^"]*)?"></script>', js, out)
(root/'dist').mkdir(exist_ok=True)
(root/'dist'/'tower-defense.html').write_text(out, encoding='utf-8')
print(f'Version {ver}: dist/tower-defense.html, {len(out)//1024} KB')
