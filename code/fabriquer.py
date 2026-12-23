"""Fabrique le site : un seul fichier index.html, avec le jeu en ligne sans compte.
Usage : python3 fabriquer.py three.min.js fredoka.woff2 sortie.html"""
import re, sys, base64, pathlib
d = pathlib.Path(__file__).parent; h = (d / 'index.html').read_text()
h = re.sub(r'<link rel="(preconnect|stylesheet)"[^>]*>\n?', '', h); h = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', h)
font = base64.b64encode(open(sys.argv[2], 'rb').read()).decode()
h = h.replace('<style>', "<style>\n@font-face{font-family:Fredoka;font-weight:300 700;src:url(data:font/woff2;base64," + font + ") format('woff2')}", 1)
h = h.replace('<title>', '<meta name="robots" content="noindex">\n<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">\n<title>', 1)
safe = lambda t: '<script>' + t.replace('</script', '<\\/script').replace('<!--', '<\\!--') + '</script>'
h = h.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>', safe(open(sys.argv[1]).read()) + '\n' + safe((d / 'lib/trystero.js').read_text()))
h = re.sub(r'<script src="([a-z]+\.js)"></script>', lambda m: safe((d / m[1]).read_text()), h)
assert '<script src=' not in h and 'https://fonts' not in h
pathlib.Path(sys.argv[3]).write_text(h); print(len(h) // 1024, 'Ko')
