# Vicunia 🦙

**Un detalle tuyo, hecho en Cajamarca.**
Regalos y objetos personalizados para **personas y empresas** en Cajamarca: impresión 3D (figuras desde foto, clickers mecánicos de nombre, lápices/llaveros/esferas con nombre, recuerdos y lotes corporativos), crochet, flores y otros acabados a pedido.

- **Web oficial:** <https://vicuniacax.com/>
- **Producción activa:** `landing-nueva/` (desplegada por GitHub Pages vía `.github/workflows/deploy-pages.yml`).
- **Versión anterior (archivo):** `web/` (se conserva solo como referencia histórica).

Este repositorio contiene la marca, la web pública y las herramientas de producción. No hay servidor propio: la web es estática, el catálogo y los colores se leen de Supabase y los pedidos llegan por WhatsApp; además quedan registrados en el panel cuando se ejecuta `supabase/ACTIVAR_PEDIDOS.sql`.

---

## 🚀 Arrancar la web en local

La web usa módulos ES, `fetch` y `DecompressionStream`, así que **necesita un servidor HTTP**; abrir el `index.html` con doble clic no funciona.

```bash
node server.js
```

- Web en producción (`landing-nueva/`): <http://localhost:8080/landing-nueva/>
- Versión anterior (`web/`): <http://localhost:8080/web/>
- Presentación de marca: <http://localhost:8080/identidad-vicunia/brand_presentation.html>

---

## 📂 Cómo está ordenado el proyecto

```text
vicunia/
├── landing-nueva/             Web pública ACTIVA (desplegada en vicuniacax.com)
│   ├── index.html             Portada: personas y empresas, catálogo, FAQ, OG/JSON-LD
│   ├── clicker.html           Estudio Clicker 3D (2 a 10 teclas, 17 filamentos, sonido)
│   ├── personalizar.html      Estudio de Nombres 3D (lápiz, llavero sombra, esfera; PNG)
│   ├── 404.html               Redirección limpia de rutas anteriores
│   ├── styles.css             Tokens oficiales 2026-12-16 + WCAG 2.2 AA en CTAs
│   ├── imagery.css            Estilos visuales y fondos
│   ├── robots.txt / sitemap.xml  SEO apuntando a https://vicuniacax.com/
│   ├── js/                    Motores 3D (clicker3d, studio3d, palette, sound)
│   ├── assets/                Fotos reales, logo limpio, mascota oficial 2D y OG
│   └── vendor/                Three.js, addons, JSCAD y malla comprimida del clicker
│
├── web/                       Versión ANTERIOR (archivo de referencia, no desplegada)
│
├── identidad-vicunia/         Identidad, comunicación, mascota 2D y manual visual
│   ├── README.md              Paleta oficial 2026-12-16, tipografía, logo y mascota 2D
│   ├── mascota-oficial/       Originales PNG + manifest/prompts de la mascota 2D
│   ├── brand_presentation.html Presentación interactiva de la marca
│   ├── muestra.html           Muestra visual de la identidad
│   ├── tarjeta-producto.svg   Plantilla de tarjeta para el empaque
│   ├── logo-redes-vicunia.png Logo a color para redes y avisos
│   ├── vicunia.svg            Logo histórico / vectorial
│   └── video/                 Proyecto de reels (Remotion motion-v5). Renders ignorados
│
├── tools/                     Herramientas de producción y marketing
│   ├── generar-qr.py          Genera los códigos QR hacia https://vicuniacax.com
│   ├── marketing/             Banners y generador Open Graph
│   └── dummy13/               Instructivos, carátulas y guías de Dummy 13
│
├── docs/                      Documentación de apoyo y arquitectura
├── operacion/                 Catálogo de 6 familias, precios, muestras y plan 30-60-90
└── server.js                  Servidor estático local en el puerto 8080
```

Los scripts de producción escriben en `output/` y `tmp/`; esas carpetas y los renders de video están en `.gitignore` porque se regeneran.

---

## 🎨 Paleta oficial (2026-12-16)

Proporción **55 · 25 · 15 · 5**: Lavanda (`#B9A7FC`), Celeste pastel (`#C0E4FF`), Rosa intenso (`#F0357E`) y Amarillo mango (`#FFC24D`) con textos en morado oscuro (`#222446` / `#1A1C33`).

| Rol y proporción | Color | Hex | Uso principal |
|---|---|---|---|
| Principal (55%) | Lavanda | `#B9A7FC` | Fondos y empaques (tintes web `#F3F0FF`, `#E6DFFE`, borde `#D5CBFA`) |
| Secundario (25%) | Celeste pastel | `#C0E4FF` | Elementos secundarios, etiquetas técnicas (`#1B65A3` tinta, suave `#EBF6FF`) |
| Acento principal (15%) | Rosa intenso | `#F0357E` | Bordes, iconos y badges «Personalizado» |
| Botones CTA (WCAG AA) | Rosa CTA / Hover | `#D42068` / `#C21F63` | Botones con texto `#FFFFFF` (`4.99:1` / `5.86:1` WCAG 2.2 AA) |
| Acento secundario (5%) | Amarillo mango | `#FFC24D` | Destellos, avisos y resaltados sobre oscuro (suave `#FFF4D6`) |
| Texto principal | Morado oscuro | `#222446` | Lectura principal sobre lavanda y celeste |
| Fondo oscuro / cápsulas | Morado noche | `#1A1C33` | Cierre, footer y subtítulos de alto contraste en video |
| Texto secundario | Morado apagado | `#4F4B73` | Subtítulos y descripciones |

**Reglas rápidas:** nunca texto amarillo (`#FFC24D`), rosa (`#F0357E`) ni blanco (`#FFFFFF`) directo sobre lavanda (`#B9A7FC`); nunca amarillo sobre tintes claros (`#F3F0FF`/`#E6DFFE`); nunca rosa (`#F0357E`/`#D42068`) como fondo de sección grande; no describir como artesanales las piezas solo impresas en 3D (reservarlo a crochet o pintado a mano).

**Tipografía:** web/digital usa `Bricolage Grotesque` (titulares) + `DM Sans` (cuerpo); material impreso/editorial usa `Georgia Bold` / `Fredoka` (titulares) + `Inter` / `Arial` (cuerpo).

---

## 📱 Contacto oficial

- **Web:** <https://vicuniacax.com/>
- **WhatsApp de pedidos:** [+51 907 677 175](https://wa.me/51907677175)
- **Instagram:** [@vicuniacax](https://www.instagram.com/vicuniacax)
- **TikTok:** [@vicuniacax](https://www.tiktok.com/@vicuniacax)
- **Facebook:** [Vicunia](https://www.facebook.com/profile.php?id=61590919520057)

---

## 📦 Productos y líneas

1. **Personas (B2C):** regalos personalizados (impresión 3D, crochet, flores), figuras desde foto, clickers mecánicos de nombre (`2–10` teclas, `17` filamentos reales), estudio de nombres (`16` caracteres para lápiz, llavero sombra y esfera, con descarga PNG) y recuerdos de eventos.
2. **Empresas (lotes B2B 20–100+ u):** llaveros con logo, merchandising, señalética decorativa (sin NFC/QR) y displays de mostrador.
3. **En exploración:** imanes turísticos de Cajamarca para Carnaval.

**Frontera estricta:** **VICUNIA** atiende objetos personalizados y decorativos; las soluciones tecnológicas o funcionales (NFC/QR, software, repuestos técnicos) no se mezclan con la marca.

---

## 📎 Códigos QR para tiendas y ferias

Genera los códigos QR apuntando a las rutas vivas de `landing-nueva/` en `https://vicuniacax.com/`:

```bash
pip install qrcode pillow
python3 tools/generar-qr.py https://vicuniacax.com
```

Salida: `landing-nueva/assets/qr/qr-<linea>.png` (`portada`, `clicker`, `personalizar`, `catalogo`, `empresas`).
