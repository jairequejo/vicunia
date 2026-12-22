"""Aplica las referencias oficiales sin reemplazar el contenido de las páginas."""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / 'landing-nueva'
ICONS = '''  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" href="/assets/brand/favicon-96.png" type="image/png" sizes="96x96">
  <link rel="apple-touch-icon" href="/assets/brand/favicon-180.png" sizes="180x180">'''
paths = list(WEB.glob('*.html')) + [ROOT/'tools/catalogo/catalogo.template.html']
for path in paths:
    if not path.exists():
        continue
    text = path.read_text()
    if '</head>' not in text:
        continue
    text = re.sub(r'''\s*<link\b[^>]*rel=["'](?:icon|apple-touch-icon)["'][^>]*>''', '', text, flags=re.I)
    text = text.replace('</head>', ICONS+'\n</head>', 1)
    text = text.replace('assets/generated/vicunia-logo-limpio-256.webp', 'assets/brand/logo-512.png')
    text = text.replace('assets/generated/vicunia-logo-limpio-512.webp', 'assets/brand/logo-512.png')
    if path.name == 'index.html':
        text = re.sub(r'assets/og/og-landing\.jpg(?:\?v=\d+)?', 'assets/brand/social-vicunia.png', text)
        text = text.replace('property="og:image:type" content="image/jpeg"', 'property="og:image:type" content="image/png"')
        match = re.search(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
        if match:
            data = json.loads(match.group(1))
            graph = data.get('@graph', [])
            for item in graph:
                if item.get('@id') == 'https://vicuniacax.com/#business':
                    item['name'] = 'VICUNIA'
                    item['logo'] = {'@type':'ImageObject','url':'https://vicuniacax.com/assets/brand/logo-512.png','contentUrl':'https://vicuniacax.com/assets/brand/logo-512.png','width':512,'height':512}
                    item['image'] = 'https://vicuniacax.com/assets/brand/social-vicunia.png'
            if not any(i.get('@type') == 'WebSite' for i in graph):
                graph.append({'@type':'WebSite','@id':'https://vicuniacax.com/#website','url':'https://vicuniacax.com/','name':'VICUNIA','alternateName':'VICUNIA Cajamarca','publisher':{'@id':'https://vicuniacax.com/#business'}})
            if not any(i.get('@type') == 'WebPage' for i in graph):
                graph.append({'@type':'WebPage','@id':'https://vicuniacax.com/#webpage','url':'https://vicuniacax.com/','name':'VICUNIA Cajamarca','isPartOf':{'@id':'https://vicuniacax.com/#website'},'primaryImageOfPage':{'@type':'ImageObject','url':'https://vicuniacax.com/assets/brand/social-vicunia.png','width':1200,'height':630}})
            text = text[:match.start(1)]+'\n'+json.dumps(data,ensure_ascii=False,indent=2)+'\n  '+text[match.end(1):]
    path.write_text(text)
print(f'Referencias de marca revisadas en {len(paths)} archivos.')
