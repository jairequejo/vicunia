# Vicunia — propuesta de identidad de marca

## Idea central

**Un detalle tuyo, hecho en Cajamarca.** Vicunia convierte una idea, un nombre o un recuerdo en un regalo personalizado. La impresión 3D es el medio principal; el tejido y otros acabados son opciones cuando aportan valor al producto.

La promesa es **personalización cuidada y entrega clara**, no que todo sea artesanal ni que cada artículo represente una tradición cajamarquina. No usar «hecho a mano» en piezas solo impresas.

## Identidad visual

- **Símbolo:** la cabeza de vicuña con la V, en el archivo histórico `vicunia.svg` (versión a color: `logo-redes-vicunia.png`). Es el logo real de la marca; no usar emblemas alternativos.
- **Nombre visible:** VICUNIA, sin tilde. Pronunciación sugerida: «vicuña». Mantener la misma grafía en redes, etiquetas y empaque.
- **Frase principal:** «Un detalle tuyo, hecho en Cajamarca».
- **Tono:** cercano, concreto y orgulloso de Cajamarca. Mostrar el objeto, la personalización y el tiempo de entrega antes de adjetivos como «único» o «premium».

### Mascota oficial (16 de diciembre de 2026)

La mascota oficial es la vicuña **ilustrada 2D**, con lentes morados cuya montura forma una **V**, pañuelo celeste, camiseta clara y delantal lavanda. Mantener las orejas alargadas, el rostro cálido y las proporciones compactas. **Sin copete ni peinado humano.** Esta versión reemplaza a la anterior mascota 3D en los recursos de la web; el logotipo de la marca se conserva.

- Referencia y originales: `mascota-oficial/saludo.png`, `disenando.png`, `validando.png`, `empacando.png` y `entregando.png`.
- Prompts de las cuatro escenas: `mascota-oficial/prompts.json`; inventario: `mascota-oficial/manifest.json`.
- Recursos web optimizados: `../landing-nueva/assets/mascota-oficial/`.
- El saludo animado usa un brazo continuo, sin recortes en el codo. Respetar la preferencia de movimiento reducido y mostrar la ilustración estática cuando corresponda.

### Colores

Armonía de colores análogos con acentos cálidos (**55% Lavanda / 25% Celeste pastel / 15% Rosa intenso / 5% Amarillo mango**):

| Rol y proporción | Color | Hex | Uso principal |
|---|---|---|---|
| Principal (55%) | Lavanda | `#B9A7FC` | Fondos y empaques (tintes claros web `#F3F0FF`, `#E6DFFE`) |
| Secundario (25%) | Celeste pastel | `#C0E4FF` | Elementos secundarios, etiquetas técnicas (`#1B65A3` texto) |
| Acento principal (15%) | Rosa intenso | `#F0357E` | Botones CTA (`#FFFFFF` negrita), promociones y badges «Personalizado» |
| Acento secundario (5%) | Amarillo mango | `#FFC24D` | Estrellitas, destellos, avisos y resaltado sobre oscuro |
| Texto principal | Morado oscuro | `#222446` | Lectura principal sobre lavanda y celeste |
| Fondo oscuro / cápsulas | Morado noche | `#1A1C33` | Cierre, footer y subtítulos de alto contraste en video |
| Texto secundario | Morado apagado | `#4F4B73` | Subtítulos y descripciones |

Regla de uso: el rosa y el amarillo destacan sin competir entre sí. Nunca usar texto amarillo (`#FFC24D`), rosa (`#F0357E`) ni blanco (`#FFFFFF`) directamente sobre lavanda (`#B9A7FC`), ni usar rosado intenso como fondo de sección grande.

### Tipografía

- Titulares: **Georgia Bold** (alternativa gratuita: Libre Baskerville Bold).
- Texto y precios: **Arial** o **Inter**.
- En piezas pequeñas, priorizar letras legibles; evitar cursivas decorativas.

## Uso inmediato

- `tarjeta-producto.svg`: tarjeta de 90 × 55 mm para un pedido; sustituir los campos antes de imprimir.
- `muestra.html`: vista conjunta de las aplicaciones.

Mantener una zona libre alrededor del logo equivalente al ancho de la oreja. El logo debe tener al menos 18 mm de ancho en impresión. Usar la versión monocromática (`vicunia.svg`) si el método de impresión no reproduce bien el degradado.

## Mensaje comercial inicial

**Bio sugerida:** «Regalos personalizados en Cajamarca · Impresión 3D y detalles a pedido · Diseñamos contigo · Pedidos por mensaje».

**Tres líneas para probar:** (1) llaveros y recuerdos con nombre, (2) figuras y decoración personalizada, (3) regalos combinados con tejido cuando exista capacidad real de producción. Mostrar 3 productos terminados con precio, plazo y fotos propias antes de ampliar catálogo.

**Prueba de mercado:** enseñar los tres productos a compradores locales y visitantes, registrar consultas, pedidos, margen real y plazo cumplido durante 4 semanas. Ajustar productos y mensajes según pedidos pagados, no solo reacciones en redes.

## Contexto y límites

Mincetur reportó 79 691 turistas en el Carnaval de Cajamarca 2026 y una feria de artesanía en esa temporada. Esto justifica probar recuerdos personalizados y presencia en ferias; **no demuestra** demanda específica por Vicunia. La propuesta visual no comprueba disponibilidad legal del nombre. Antes de imprimir grandes cantidades, consultar «Busca tu marca» de Indecopi.

Fuentes: https://www.gob.pe/institucion/mincetur/noticias/1362733-mincetur-carnaval-de-cajamarca-2026-genero-un-impacto-economico-de-s-75-millones-y-atrajo-a-cerca-de-80-mil-turistas ; https://www.gob.pe/institucion/mincetur/noticias/1353672-artesanos-lucen-sus-mejores-creaciones-ante-turistas-del-carnaval-de-cajamarca ; https://enlinea.indecopi.gob.pe/buscatumarca/
