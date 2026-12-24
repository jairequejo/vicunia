# Panel de VICUNIA

Ruta preparada: `https://vicuniacax.com/admin`.
Vista local: `http://localhost:8770/admin`.
Cuenta autorizada: `vicuniacax@gmail.com`.

## Estado verificado el 22 de diciembre de 2026

El SQL de catálogo y del panel ya está aplicado en `idrcidmbmwndrdjspgpb`:
26 productos publicados sin precios y 17 colores activos con disponibilidad Por confirmar.
La API pública permite lectura; se comprobó el rechazo de escritura anónima con un filtro sin filas.
La publicación web y el primer acceso real de la administradora siguen pendientes.

## Primer acceso

1. En Authentication → URL Configuration configura Site URL como
   `https://vicuniacax.com` y permite `https://vicuniacax.com/admin`,
   `https://vicuniacax.com/admin.html` (compatibilidad) y, solo para pruebas,
   `http://localhost:8770/admin`.
2. Abre el panel, pulsa **Crear acceso**, usa `vicuniacax@gmail.com` y elige
   tu propia contraseña. Confirma el correo y entra desde el mismo navegador.
   No compartas esa contraseña en el chat. El dashboard de Supabase usa un acceso independiente.
3. Crea un borrador, verifica precio/color/imagen y publícalo cuando esté revisado.
   Comprueba el resultado desde una ventana sin sesión.

No es necesario repetir `ACTIVAR_PANEL_COMPLETO.sql` para usar el panel.
El archivo se conserva como migración reproducible y su copia de entrega está en
`C:\Users\Jair\Downloads\VICUNIA_ACTIVAR_PANEL_ADMIN.sql`.

Crear una cuenta de Auth no otorga permisos por sí mismo. La autorización
consulta la identidad confirmada de `auth.users` y la lista privada de correos.
No toma decisiones de autorización desde `user_metadata` ni desde campos del cliente.
Para quitar el acceso, retira el correo de `vicunia_private.admin_emails` desde
SQL Editor. Las políticas vuelven a comprobar esa lista en cada consulta.

## Qué permite

- Crear y editar productos, categorías, textos, emoji, imagen y personalizador.
- Guardar borradores y archivar al desmarcar Publicado. No hay borrado permanente.
- Precio público opcional en PEN, con opción Desde. Vacío guarda NULL y no
  muestra un importe. La carga inicial no incorpora precios.
- Subir JPG, PNG y WebP de hasta 5 MB al bucket público `vicunia-catalogo`.
  Las imágenes son material público del catálogo; no usar documentos o fotos privadas.
- Crear colores con nombre, emoji, HEX de seis dígitos, acabado, disponibilidad,
  posición, visibilidad y uso para la base del clicker.
- Registrar por color el filamento del taller: material (`PLA`, `PETG`, `ABS`,
  `TPU`, `OTRO`), marca (hasta 60 caracteres), stock interno (`en_stock`, `bajo`,
  `agotado`, `por_confirmar`) y nota interna (hasta 200 caracteres). La marca,
  el stock y la nota no se muestran al cliente ni se piden en la consulta pública.
- Ver un dashboard «Inicio» con productos publicados/borradores/sin precio, colores
  activos/ocultos, filamentos por material y stock, alertas de taller y colores
  listos para clicker.
- Asignar colores a cada ficha de producto. Los personalizadores usan la carta
  general activa; los colores agotados en el taller o con disponibilidad agotada
  se retiran de la carta pública. **Los clickers solo muestran colores PLA**
  activos y con stock; lápiz, llavero, esfera y catálogo conservan otros materiales.
  Los borradores y colores ocultos no se entregan a visitantes por la Data API.

## Filamentos, stock y PWA del panel (23 de diciembre de 2026)

Antes de usar los campos nuevos hay que ejecutar una vez
`supabase/ACTUALIZAR_FILAMENTOS_STOCK.sql` en el SQL Editor del proyecto
`idrcidmbmwndrdjspgpb`; la copia para pegar está en
`C:\Users\Jair\Downloads\VICUNIA_ACTUALIZAR_FILAMENTOS_STOCK.sql`. La migración
añade `material`, `marca`, `stock`, `stock_nota` a `public.catalogo_colores` y deja
los 17 colores existentes en PLA y `por_confirmar`. Hasta ejecutarla, la web pública
usa su carta local de respaldo porque la consulta pública pide `material,stock`.

El panel `/admin` es una PWA instalable solo para administración:

- `admin.webmanifest` con `scope: ./admin`, `start_url: ./admin`, iconos propios
  (`admin-pwa-192.png`, `admin-pwa-512.png`, `admin-pwa-maskable-512.png`,
  `admin-pwa-180.png`) y accesos directos a «Nuevo producto» y «Colores y filamentos».
- `admin-sw.js` se registra únicamente desde `js/admin.js` con scope `/admin`.
  La web pública no enlaza el manifest ni registra el service worker. El worker
  nunca guarda `/rest/v1`, `/auth/v1` ni `/storage/v1`; guarda el shell del panel
  para abrir la pantalla sin conexión (entrar y guardar siguen necesitando internet).
- En el dashboard aparece «Instalar app» cuando el navegador ofrece la instalación
  (`beforeinstallprompt`); en móvil también se puede añadir a la pantalla de inicio
  desde el menú del navegador. El banner de «Sin conexión» es solo informativo.
- Para regenerar los iconos: `node tools/catalogo/build_admin_pwa_icons.mjs`.

Los 17 colores iniciales provienen de la carta anterior y se marcan Por confirmar.
El HEX y el emoji son referencias de pantalla; no certifican el color físico.
La antigua carga y caché de Google Sheets se han retirado del personalizador.
La carta se vuelve a consultar al abrir la página; no actualiza otras pestañas
ya abiertas en tiempo real. Tras editar, recarga el personalizador para verlo.

## Acceso y mantenimiento

Solo se incorpora la clave publicable al frontend. El SDK oficial se distribuye
en `vendor/supabase-2.121.0.js`; la versión y el lockfile de compilación se conservan
en `tools/admin-deps/`. No añadir claves secretas ni service_role a la web.

Los datos del panel son la fuente operativa después de la activación. No repitas
la actualización estática del catálogo para cambios diarios: puede restaurar
nombres, textos y estados de publicación de su selección original. Usa el panel.
El respaldo JSON de la web sigue siendo una copia estática de los 26 productos;
durante una caída puede mostrar productos antiguos, sin los precios nuevos.

## Verificación realizada

- 25 pruebas de catálogo, precios, colores, validación y carta de personalizadores.
- 8 pruebas SQL en PostgreSQL local con PGlite: visitante, cuenta ajena, correo
  no confirmado, datos editables, administrador, precios, HEX y acceso a Storage.
- Navegador con servidor de pruebas separado: login, precio opcional, borrador,
  asignación de color, subida de imagen y color agotado en el clicker.
- Las pruebas de navegador usan una cuenta ficticia en memoria; no representan
  un inicio de sesión ni escritura verificados en Supabase real.

```bash
node --test tools/tests/admin-validation.test.mjs tools/tests/palette-admin.test.mjs tools/tests/catalog-data.test.mjs tools/tests/catalogo.test.mjs
cd tools/admin-deps && node --test security.test.mjs
```

El servidor `tools/admin-deps/preview-server.mjs` es solo para pruebas locales,
no está dentro de la carpeta publicada y no debe desplegarse como backend.

## Logo e imagen de búsqueda

Se prepararon iconos PNG 96/180/192/256, favicon.ico, logo PNG transparente 512
y tarjeta de marca 1200×630 desde el SVG oficial. Los SVG editables y tipografías
se conservan mediante `tools/catalogo/build_brand_assets.mjs`.

La revisión pública previa encontró el PNG antiguo accesible y `/favicon.ico`
ausente. Eso no prueba por sí solo por qué Google mostraba un icono genérico.
El icono pequeño y la miniatura del producto en el resultado son elementos
distintos. Se actualizaron las referencias del favicon, logo estructurado e imagen
social, conservando las fotos de los productos.

Google elige sus miniaturas y no garantiza mostrar el logo como imagen del resultado.
Después de publicar, solicita rastreo de la portada en Search Console; la renovación
puede tardar días o semanas.

Referencias: [favicon](https://developers.google.com/search/docs/appearance/favicon-in-search),
[logo de organización](https://developers.google.com/search/docs/appearance/structured-data/organization).

El backend está activado. La web preparada permanece local hasta autorizar su publicación.
La integración se preparó en el worktree `vicunia-admin-publicacion`, rama
`codex/admin-catalogo-20261222`, basada en `df533e0`, conservando la portada reciente.

La portada mantiene ocho ejemplos curados en `data/modelos.json`. El catálogo completo
consulta Supabase y usa `data/catalogo-base.json` solo como respaldo ante un fallo.
El panel puede importar los tres ejemplos de portada ausentes como borradores,
sin precio y sin publicación automática. Se revisan antes de activarlos.
Los emojis solicitados por Jair son datos referenciales de productos/filamentos,
no iconos decorativos de navegación. Los HEX físicos no son colores de identidad.

Prueba de vista real: `node tools/admin-deps/site-preview.mjs`.
Prueba aislada de operaciones: `node tools/admin-deps/preview-server.mjs`.
El segundo servidor nunca escribe en Supabase real.


## Revisión de integración

38 pruebas de módulos y 10 pruebas SQL en PGlite aprobadas, incluidas validación de
material/marca/stock, filtro PLA de clickers, resumen del dashboard, reintento de
compatibilidad antes de la migración y contrato PWA.
Panel y catálogo comprobados en marcos de 390×844, 550 px y escritorio: sin
desbordamiento horizontal; foco visible de 3 px. Service worker registrado con
scope `/admin`, shell cacheado (19 recursos), apertura sin servidor desde caché y
páginas públicas sin controlador ni manifest. La sesión real y la ejecución del
SQL en Supabase siguen pendientes de Jair.

Limitación del navegador de pruebas: la resolución nativa solicitada no cambia el
viewport, por eso se usaron marcos de tamaños exactos. La instrumentación del navegador
registra un error MutationObserver al abrir algunos marcos; se reprodujo también en
un documento de control sin JavaScript de la web. No se atribuye al código de VICUNIA.

Operaciones de creación, precio, importación de borradores y HEX se probaron en el
servidor aislado. El alta, confirmación, primera sesión y escritura con la cuenta real
requieren que Jair elija su contraseña; no se han simulado como verificados.

## Uso diario del panel

- **Stock en un toque:** en «Filamentos», pulsa Hay, Poco o Agotado. Se guarda al instante y puedes deshacerlo.
- **Publicar en un toque:** en «Productos», usa el interruptor de cada fila.
- **Leer color con foto:** pon el filamento sobre una hoja blanca, con luz de ventana y sin flash. Toca primero la hoja y después el filamento. La foto se lee en el dispositivo y no se sube.
- **Materiales:** el combo muestra PLA, PETG, ABS y TPU. «Más opciones…» abre los tipos de cada uno (Hyper PLA, PLA Lite…) y permite agregar otros. Todos los tipos de PLA salen en los clickers.
- **Pedidos:** ejecuta una vez `ACTIVAR_PEDIDOS.sql`. La web envía el pedido por WhatsApp y lo registra con `crear_pedido`; el público no puede leerlos. En «Pedidos» se cambia el estado, se anota total y adelanto, y se registran los que llegan por otro lado.
- **Marcas:** la que escribes queda guardada como botón, y la última aparece puesta en el siguiente filamento.
- **Borrar un filamento:** ábrelo y pulsa «Borrar filamento». Es definitivo; para retirarlo por un tiempo, ocúltalo.
- Materiales nuevos y borrado necesitan ejecutar una vez `MATERIALES_Y_BORRAR_FILAMENTOS.sql` en Supabase.
- El HEX leído es una buena aproximación, no una medición de laboratorio. En sedas, brillantes y translúcidos conviene revisarlo a ojo.
