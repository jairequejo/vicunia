# Catálogo de VICUNIA en Supabase

Proyecto: `https://idrcidmbmwndrdjspgpb.supabase.co`.

## Estado actual

Las migraciones de esta carpeta ya se ejecutaron en el proyecto de VICUNIA:
`setup_catalogo.sql`, `actualizar_catalogo.sql` y `ACTIVAR_PANEL_COMPLETO.sql`.
Hay 26 productos publicados sin precios y 17 colores Por confirmar.
Para acceso, funciones del panel y limitaciones consulta [ADMIN_SETUP.md](ADMIN_SETUP.md).
No vuelvas a ejecutar las cargas históricas para la edición diaria: podrían sobrescribir
cambios de textos, nombres o publicación. Usa el panel.

## Web estática

La configuración pública vive en `landing-nueva/js/catalog-config.js`.
Se consulta la Data API por HTTPS con `apikey`; no hace falta instalar un SDK.
Las variables `NEXT_PUBLIC_*` entregadas se han trasladado a este módulo porque
esta web no utiliza Next.js ni un proceso de compilación de variables de entorno.
La clave pública no autoriza administrar tablas. No añadir claves secretas a la web.

`catalog-data.js` lee solo productos publicados y hasta 1000 filas ordenadas.
Una respuesta vacía válida muestra el catálogo vacío. Si hay un error de conexión,
permisos, formato o un tiempo de espera de 4,5 segundos, consulta `data/catalogo-base.json`.
El tiempo de espera también cubre la descarga del JSON. Cada origen tiene su propio plazo.
El JSON local debe mantenerse al día: durante una caída puede mostrar productos
retirados que todavía figuren en ese archivo.

Para comprobar el origen, inspecciona `data-catalog-source` del elemento `catalogoGrid`:
`supabase` o `local`. La interfaz del cliente conserva sus tarjetas y sus cotizaciones.

## Administrar

Desde Table Editor puedes añadir y editar filas con tu cuenta de propietario.
`publicado` controla la visibilidad y `orden` la posición. Las fotos pueden mantener
las rutas actuales de la web o apuntar a una URL HTTPS pública.

`modelo_3d_url` queda disponible para futuras vistas de modelos GLB autorizados.
Este cambio no sube archivos 3D, no incorpora un visor nuevo. La migración posterior del panel crea el bucket de imágenes `vicunia-catalogo`.
Los nombres `archivo_3mf` del JSON original son referencias; no se han verificado como
archivos existentes y no se incluyen en la nueva tabla pública.
Las fichas sin fotografía conservan `imagen = NULL` y muestran una presentación editorial compacta.

## Ampliación del 22 de diciembre de 2026

`actualizar_catalogo.sql` amplía la selección a 26 opciones en siete categorías,
sin campos de precio. Añade `tipo_imagen`, `url_destino` y `etiquetas`, y actualiza
solo los IDs incluidos con sus descripciones y medios. No modifica las políticas RLS
ni elimina filas. Los siete IDs iniciales se conservan.

La ampliación ya se comprobó por la API pública con origen `supabase`.
Repetir la actualización restaura los valores de esta selección; antes de repetirla,
incorpora cualquier edición manual que quieras conservar.

La página `catalogo.html` ofrece búsqueda sin tildes, siete filtros de categoría,
filtro de destinatario, fichas de detalle y WhatsApp con el producto elegido.
Las únicas rutas de personalización aceptadas son las implementadas en la web.
La portada conserva ocho ejemplos curados del diseño vigente y enlaza al catálogo completo.

La selección excluye los cuatro artículos señalados por el usuario. La revisión
del material de origen queda en `operacion/REVISION_CATALOGO_20261222.json`.
Las nuevas imágenes son fotogramas de los seis reels verticales y 14 renders
existentes; los renders se identifican como vistas referenciales. No se han generado
nuevas mallas, no se ha confirmado impresión física ni se han publicado cambios.
Las imágenes finales se copian a `04_SALIDAS/fotos_producto/catalogo-20261222/`
en el workspace de marca; la web contiene sus copias optimizadas para distribución.

Para reconstruir el catálogo y el SQL desde las fuentes disponibles:

```bash
python3 tools/catalogo/build_catalogo.py
node --test tools/tests/catalog-data.test.mjs tools/tests/catalogo.test.mjs
```

## Validar localmente

```bash
node --test tools/tests/catalog-data.test.mjs
python3 /home/jair/Workspace/Antigravity_HQ/scripts/check_brand_asset.py --brand vicunia --file landing-nueva/landing.js
```

La configuración y las pruebas locales no implican publicación ni activación de la tabla.
El validador de marca aprueba los dos módulos nuevos y el SQL. La revisión completa
de `landing.js` detecta el color preexistente `#FFFDF8` en la demostración de teclas;
este cambio de conexión no modifica esa parte visual.
