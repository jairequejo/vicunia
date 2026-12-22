"""Prepara el catálogo sin precios desde muestras y vistas 3D existentes."""
import json
import subprocess
from html import escape
from urllib.parse import quote
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / 'landing-nueva'
MEDIA = WEB / 'assets/catalogo'
MEDIA.mkdir(parents=True, exist_ok=True)
REELS = Path('/mnt/c/Users/Jair/AppData/Local/Temp/vicunia-catalogo-fuentes-20261222')
RENDERS = ROOT / 'output/catalogo_3d/final'
CATEGORIES = ['Llaveros y clickers', 'Escolar y escritorio', 'Figuras y mascotas',
              'Recuerdos y eventos', 'Navidad', 'Cajamarca', 'Para empresas']
EXCLUDED = ['53_corona_loki', '26_tarjeta_silabica_escolar',
            '30_llavero_ferreteria_pepe', '52_gnomo_navidad_v2']
products = []


def add(id, name, category, description, options, *, render=None, reel=None,
        image=None, line='Vicunia Personas', family='Regalos personalizados',
        piece='regalo', target=None, tags=()):
    if render:
        source = RENDERS / f'{render}_vicunia.png'
        dest = MEDIA / f'{id}.webp'
        im = Image.open(source).convert('RGB')
        im.thumbnail((720, 900))
        im.save(dest, 'WEBP', quality=86, method=6)
        image = f'assets/catalogo/{dest.name}'
    elif reel:
        source, seconds = reel
        dest = MEDIA / f'{id}.webp'
        subprocess.run([
            '/home/jair/.local/bin/ffmpeg', '-hide_banner', '-loglevel', 'error',
            '-y', '-ss', str(seconds), '-i', str(REELS / source), '-frames:v', '1',
            '-vf', 'crop=1080:1080:0:100,scale=720:720', '-c:v', 'libwebp',
            '-quality', '88', str(dest),
        ], check=True)
        image = f'assets/catalogo/{dest.name}'
    width, height = Image.open(WEB / image).size if image else (None, None)
    products.append(dict(id=id, nombre=name, categoria=category, linea=line,
        familia=family, piece=piece, imagen=image, imagen_referencia=None,
        width=width, height=height, personalizable=options,
        tiempo_aprox='Cantidad y fecha se coordinan al cotizar', descripcion=description,
        icono='store' if category == 'Para empresas' else 'sparkles',
        modelo_3d_url=None, tipo_imagen='Foto de muestra' if image and not (render or reel) else
        ('Vista 3D referencial' if image else 'Por encargo'),
        url_destino=target, etiquetas=list(tags), orden=len(products), publicado=True))


add('clickers-nombre-regalo', 'Clicker con tu nombre', CATEGORIES[0],
    'Un detalle antiestrés con teclas mecánicas para llevar en tus llaves o mochila.',
    'Tu nombre · de 2 a 10 teclas · colores a elección', piece='clicker',
    reel=('reel-clicker-vicunia.mp4', 3.0), target='clicker', tags=['regalo', 'nombre'])
add('llavero-nombre-sombra', 'Llavero de nombre en relieve', CATEGORIES[0],
    'Tu nombre sobre una silueta de contraste, con ojal para la argolla.',
    'Nombre · estilo de letras · combinación de dos colores', piece='llavero',
    reel=('reel-llavero-vicunia.mp4', 3.3), target='personalizar?tipo=llavero',
    family='Llaveros personalizados por lote', tags=['nombre', 'mochila', 'regalo'])
add('nombre-para-lapiz', 'Nombre para lápiz', CATEGORIES[1],
    'Un pasador con nombre para identificar lápices y colores con un detalle propio.',
    'Nombre · acabado de uno o dos colores', piece='lapiz',
    reel=('reel-lapiz-vicunia.mp4', 5.8), target='personalizar?tipo=lapiz',
    tags=['escolar', 'colegio', 'útiles', 'nombre'])
add('portalapiz-personalizado', 'Portalápices con nombre', CATEGORIES[1],
    'Organizador de escritorio de tres compartimentos con el nombre al frente.',
    'Nombre · colores · detalle para escritorio',
    reel=('reel-portalapiz-vicunia.mp4', 3.1), tags=['escolar', 'oficina', 'organizador'])

for id, name, image, desc in [
    ('mascota-dorada-real', 'Figura de tu mascota', 'mini-orange.webp',
     'Una figura decorativa creada a partir de una foto clara de tu compañero peludo.'),
    ('mascota-bicolor-real', 'Mascota con sus manchas y colores', 'mini-blackwhite.webp',
     'Una versión de tu mascota que conserva sus manchas, orejas y expresión.'),
    ('mascota-mini-estilizada', 'Miniatura de mascota', 'mini-yellow.webp',
     'Un recuerdo compacto de tu mascota para tu escritorio o para regalar.'),
]:
    add(id, name, CATEGORIES[2], desc, 'Desde tu foto · rasgos y colores · nombre opcional',
        image='assets/fotos/' + image, piece='figura', tags=['perro', 'mascota', 'foto', 'regalo'])

for id, name, render, desc in [
    ('figura-caricatura', 'Figura estilo caricatura', '34_funko_jheral',
     'Un retrato decorativo de proporciones caricaturescas inspirado en la persona que elijas.'),
    ('figura-uniforme', 'Figura con uniforme', '35_chica_upn_figura',
     'Un recuerdo personal con el atuendo o uniforme que hace especial esa etapa.'),
    ('figura-deportiva', 'Figura de tu deporte', '36_figura_raimondi',
     'Una figura decorativa con la indumentaria y el detalle deportivo que te representa.'),
    ('figura-personalizada', 'Figura personalizada desde foto', '37_figura_rosario',
     'Una figura decorativa para recordar a una persona y sus detalles favoritos.'),
    ('figura-pareja', 'Figura de pareja', '38_figura_guillermo',
     'Un recuerdo de dos personas en una misma composición para una fecha especial.'),
    ('figura-conmemorativa', 'Figura conmemorativa', '54_figura_oscar',
     'Un retrato decorativo para homenajes, aniversarios y recuerdos familiares.'),
]:
    add(id, name, CATEGORIES[2], desc, 'Foto de referencia · atuendo · acabado a coordinar',
        render=render, piece='figura', tags=['persona', 'foto', 'aniversario', 'regalo'])

for id, name, render, desc, opts in [
    ('medalla-personalizada', 'Medalla para tu celebración', '03_medalla_campeon_3_anos',
     'Un detalle para reconocer logros en el colegio, un grupo o una actividad especial.',
     'Nombre o texto · colores · diseño de ejemplo'),
    ('recuerdo-xv-margarita', 'Margarita para tus quince años', '04_recuerdo_mis_xv_margarita',
     'Un recuerdo con forma de margarita para compartir una celebración especial.',
     'Nombre · fecha · combinación de colores'),
    ('recuerdos-comunion-bautizo', 'Angelito con nombre', '06_angel_nombre_daniela',
     'Un recuerdo personalizado para bautizos, primera comunión y celebraciones familiares.',
     'Nombre · colores · cantidad para tu evento'),
    ('birrete-graduacion', 'Birrete de graduación', '08_birrete_prom_2026',
     'Un llavero de recuerdo para celebrar el cierre de una etapa con tu promoción.',
     'Nombre · año · texto de la promoción'),
]:
    add(id, name, CATEGORIES[3], desc, opts, render=render,
        family='Recuerdos para eventos', piece='recuerdo',
        tags=['evento', 'colegio', 'celebración', 'recuerdo'])

for id, name, render in [
    ('silueta-nombre-lavanda', 'Silueta con nombre · modelo 1', '09_silueta_personalizada_lavanda'),
    ('silueta-nombre-celeste', 'Silueta con nombre · modelo 2', '25_silueta_nino_celeste'),
]:
    add(id, name, CATEGORIES[0], 'Un identificador con silueta y nombre para mochilas o recuerdos de grupo.',
        'Nombre individual · silueta · colores', render=render, piece='llavero',
        family='Llaveros personalizados por lote', tags=['escolar', 'niños', 'nombre', 'mochila'])

add('esfera-navidad-un-color', 'Adorno navideño con nombre', CATEGORIES[4],
    'Una esfera plana decorativa con nombre para darle un lugar a cada persona en tu árbol.',
    'Nombre · diseño · un color', reel=('reel-esfera-vicunia.mp4', 3.3),
    target='personalizar?tipo=esfera', piece='esfera', tags=['árbol', 'navidad', 'familia'])
add('esfera-navidad-dos-colores', 'Adorno navideño a dos colores', CATEGORIES[4],
    'Una esfera plana con el nombre en contraste para decorar o regalar en Navidad.',
    'Nombre · diseño · dos colores', reel=('reel-esfera-2colores-vicunia.mp4', 3.3),
    target='personalizar?tipo=esfera', piece='esfera', tags=['árbol', 'navidad', 'familia'])
add('sombrero-cajamarquino', 'Mini sombrero cajamarquino', CATEGORIES[5],
    'Un detalle decorativo inspirado en el sombrero cajamarquino y su cinta en contraste.',
    'Formato y personalización a coordinar', render='02_sombrero_cajamarquino_v5',
    tags=['sombrero', 'Cajamarca', 'recuerdo', 'cultura'])
add('diablo-martin', 'Figura de Diablo Martín', CATEGORIES[5],
    'Una miniatura decorativa inspirada en la identidad festiva de Cajamarca.',
    'Presentación · acabado · detalle personalizado', render='24_diablo_martin_60mm',
    tags=['Cajamarca', 'carnaval', 'cultura', 'figura'])

for id, name, desc, options, family in [
    ('llaveros-lote-personalizados', 'Llaveros con el logo de tu negocio',
     'Un objeto con tu identidad para regalos de empresa, campañas y pequeños lotes.',
     'Tu logo autorizado · colores · lote de 20 a 100 o más unidades', 'Merchandising de pequeño lote'),
    ('senaletica-displays-empresas', 'Letreros y placas decorativas',
     'Placas para puertas, horarios o recepción que acompañan la identidad de tu espacio.',
     'Texto · logo autorizado · colores y medidas a coordinar', 'Señalética decorativa'),
    ('displays-decorativos', 'Displays decorativos de mostrador',
     'Tu nombre comercial o logo en una pieza decorativa para recepción y exhibición.',
     'Logo autorizado · base · presentación a coordinar', 'Displays y decoración personalizada'),
]:
    add(id, name, CATEGORIES[6], desc, options, line='Vicunia Empresas', family=family,
        piece='empresa', tags=['empresa', 'negocio', 'logo', 'por lote'])

data = dict(schema_version='3.0', storage_base='', categorias=CATEGORIES, modelos=products)
(WEB / 'data/catalogo-base.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')

# La selección excluye los cuatro artículos retirados expresamente por el usuario.
# Otros modelos de terceros y escudos quedan fuera hasta verificar su licencia comercial.
manifest = json.loads((ROOT / 'tools/catalogo_3d/manifest_modelos.json').read_text())
review = [{'id': m['id'], 'nombre': m['title'], 'estado':
    'excluido_por_usuario' if m['id'] in EXCLUDED else
    'revisar_seleccion_o_licencia'}
    for m in manifest['models']]
# Registro explícito de las fuentes utilizadas, sin publicar rutas de fabricación.
selected_render_ids = {
    '02_sombrero_cajamarquino_v5', '03_medalla_campeon_3_anos', '04_recuerdo_mis_xv_margarita',
    '06_angel_nombre_daniela', '08_birrete_prom_2026', '09_silueta_personalizada_lavanda',
    '24_diablo_martin_60mm', '25_silueta_nino_celeste', '34_funko_jheral', '35_chica_upn_figura',
    '36_figura_raimondi', '37_figura_rosario', '38_figura_guillermo', '54_figura_oscar',
}
for r in review:
    if r['id'] in selected_render_ids: r['estado'] = 'incluido'
(ROOT / 'operacion/REVISION_CATALOGO_20261222.json').write_text(
    json.dumps(review, ensure_ascii=False, indent=2) + '\n')

sql = '''-- VICUNIA: actualizar el catálogo sin precios en idrcidmbmwndrdjspgpb.
-- Conserva la política de lectura y RLS creadas con setup_catalogo.sql.
begin;
alter table public.catalogo_modelos
  add column if not exists tipo_imagen text not null default 'Vista 3D referencial',
  add column if not exists url_destino text,
  add column if not exists etiquetas text[] not null default '{}';
insert into public.catalogo_modelos (
  id, nombre, categoria, linea, familia, piece, imagen, imagen_referencia, width,
  height, personalizable, tiempo_aprox, descripcion, icono, modelo_3d_url,
  tipo_imagen, url_destino, etiquetas, orden, publicado
)
select id, nombre, categoria, linea, familia, piece, imagen, imagen_referencia, width,
  height, personalizable, tiempo_aprox, descripcion, icono, modelo_3d_url,
  tipo_imagen, url_destino, etiquetas, orden, publicado
from jsonb_to_recordset($catalogo_vicunia$
'''
sql += json.dumps(products, ensure_ascii=False, indent=2)
sql += '''
$catalogo_vicunia$::jsonb) as x(
  id text, nombre text, categoria text, linea text, familia text, piece text,
  imagen text, imagen_referencia text, width integer, height integer,
  personalizable text, tiempo_aprox text, descripcion text, icono text,
  modelo_3d_url text, tipo_imagen text, url_destino text, etiquetas text[],
  orden integer, publicado boolean
)
on conflict (id) do update set
'''
fields = [k for k in products[0] if k != 'id']
sql += ',\n'.join(f'  {k} = excluded.{k}' for k in fields) + ';\n'
sql += "notify pgrst, 'reload schema';\ncommit;\n"
sql += 'select categoria, count(*) as productos from public.catalogo_modelos where publicado group by categoria order by categoria;\n'
(ROOT / 'supabase/actualizar_catalogo.sql').write_text(sql)
Path('/mnt/c/Users/Jair/Downloads/VICUNIA_ACTUALIZAR_CATALOGO.sql').write_text(sql)

def card_html(p, home=False):
    c = 'model' if home else 'catalog'
    media = (f'<img class="catalog-image" src="{escape(p["imagen"])}" '
             f'alt="{escape(p["nombre"])} · {escape(p["tipo_imagen"])}" '
             f'width="{p["width"]}" height="{p["height"]}" loading="lazy" decoding="async">'
             if p['imagen'] else '<div class="catalog-placeholder"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8h16v12H4zM3 4h18v4H3zM12 4v16"/></svg>Diseño por encargo</div>')
    if not home: media += f'<span class="catalog-image-type">{escape(p["tipo_imagen"])}</span>'
    href = p['url_destino'] or ('https://wa.me/51907677175?text=' +
        quote(f'Hola VICUNIA, quiero cotizar: {p["nombre"]}. Cantidad: . Fecha: .'))
    target = '' if p['url_destino'] else ' target="_blank" rel="noopener noreferrer"'
    label = 'Personalizar' if p['url_destino'] else 'Cotizar'
    return (f'<article class="{c}-card" id="producto-{p["id"]}" data-product-id="{p["id"]}">'
            f'<div class="{c}-media">{media}</div><div class="{c}-card-body model-body">'
            f'<p class="catalog-category">{escape(p["categoria"])}</p>'
            f'<h3 class="catalog-product-name">{escape(p["nombre"])}</h3>'
            f'<p class="catalog-options">{escape(p["personalizable"])}</p>'
            f'<a class="{"model-btn" if home else "catalog-action"}" href="{escape(href)}"{target}>{label}</a>'
            '</div></article>')

template = (ROOT / 'tools/catalogo/catalogo.template.html').read_text()
structured = {'@context': 'https://schema.org', '@type': 'ItemList',
    'name': 'Catálogo VICUNIA', 'numberOfItems': len(products), 'itemListElement': [
        {'@type': 'ListItem', 'position': i+1, 'name': p['nombre'],
         'url': f'https://vicuniacax.com/catalogo#producto-{p["id"]}'}
        for i, p in enumerate(products)]}
page = template.replace('{{COUNT}}', str(len(products)))
page = page.replace('{{CARDS}}', '\n'.join(card_html(p) for p in products))
page = page.replace('{{STRUCTURED_DATA}}', json.dumps(structured, ensure_ascii=False))
(WEB / 'catalogo.html').write_text(page)

sitemap = WEB / 'sitemap.xml'
xml = sitemap.read_text()
if 'https://vicuniacax.com/catalogo' not in xml:
    xml = xml.replace('</urlset>', '  <url><loc>https://vicuniacax.com/catalogo</loc><lastmod>2026-12-22</lastmod><priority>0.9</priority></url>\n</urlset>')
    sitemap.write_text(xml)
print(f'{len(products)} productos, {len(CATEGORIES)} categorías, {len(list(MEDIA.glob("*.webp")))} imágenes; SQL listo.')
