---
spec: design-md/alpha
brand: VICUNIA
updated: 2026-12-21
surface_modes:
  landing: persuade
  souvenirs: persuade
  clicker: operate
  personalizar: operate
atmosphere: >
  Estudio creativo cercano y táctil de Cajamarca. Superficies claras
  en lavanda suave y celeste pastel que dejan protagonizar a las fotos
  reales de producto y a los visores 3D, con acentos precisos de rosa
  intenso en acciones primarias y amarillo mango como destello puntual.
tokens:
  primitives:
    color:
      lavanda-500: "#B9A7FC"
      lavanda-200: "#D5CBFA"
      lavanda-100: "#E6DFFE"
      lavanda-50: "#F3F0FF"
      celeste-300: "#C0E4FF"
      celeste-50: "#EBF6FF"
      celeste-700: "#1B65A3"
      rosa-500: "#F0357E"
      rosa-600: "#D42068"
      rosa-700: "#C21F63"
      rosa-800: "#9E144E"
      mango-400: "#FFC24D"
      mango-50: "#FFF4D6"
      noche-900: "#1A1C33"
      noche-800: "#222446"
      noche-600: "#4F4B73"
      ok-500: "#2EC4A6"
      white: "#FFFFFF"
      black: "#000000"
    space:
      1: "4px"
      2: "8px"
      3: "12px"
      4: "16px"
      6: "24px"
      8: "32px"
      10: "40px"
      12: "48px"
      16: "64px"
      20: "80px"
      24: "96px"
    font:
      display: "'Bricolage Grotesque', 'Trebuchet MS', sans-serif"
      body: "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
  semantic:
    surface-canvas: "{primitives.color.white}"
    surface-tinted: "{primitives.color.lavanda-50}"
    surface-elevated: "{primitives.color.white}"
    surface-info: "{primitives.color.celeste-50}"
    surface-dark: "{primitives.color.noche-900}"
    ink-primary: "{primitives.color.noche-800}"
    ink-secondary: "{primitives.color.noche-600}"
    ink-accent: "{primitives.color.rosa-700}"
    ink-info: "{primitives.color.celeste-700}"
    border-subtle: "{primitives.color.lavanda-200}"
    action-primary-bg: "{primitives.color.rosa-600}"
    action-primary-hover: "{primitives.color.rosa-700}"
    action-primary-fg: "{primitives.color.white}"
    focus-ring: "{primitives.color.celeste-700}"
    status-ok: "{primitives.color.ok-500}"
  components:
    button-primary: "bg:{semantic.action-primary-bg} fg:{semantic.action-primary-fg} radius:999px min-h:44px"
    button-secondary: "bg:{primitives.color.white} fg:{semantic.ink-primary} border:{semantic.border-subtle} radius:999px min-h:44px"
    card: "bg:{semantic.surface-elevated} border:1px solid {semantic.border-subtle} radius:18px"
    badge-accent: "bg:{primitives.color.mango-400} fg:{primitives.color.noche-900} radius:999px"
---

# DESIGN.md — Sistema Visual de VICUNIA

Paleta oficial `2026-12-16` en proporción **55 / 25 / 15 / 5** (Lavanda / Celeste / Rosa / Mango).
Este archivo gobierna cualquier edición de interfaz en `landing-nueva/`.

## Reglas con nombre propio

1. **«El lavanda respira»**: prohibido colocar texto amarillo (`#FFC24D`), rosa (`#F0357E`) o blanco (`#FFFFFF`) directo sobre lavanda (`#B9A7FC`). Prohibido texto amarillo sobre `#F3F0FF` o `#E6DFFE`. Sobre lavanda claro se usa siempre `#222446` o `#4F4B73`.
2. **«El rosa es acción, no pared»**: prohibido usar `#F0357E` o `#D42068` como fondo de sección grande. Los botones CTA primarios con texto `#FFFFFF` usan **siempre `#D42068`** (`4.99:1` WCAG 2.2 AA), hover `#C21F63` (`5.86:1`), tinta de enlaces/énfasis `#9E144E` / `#C21F63`.
3. **«Proximidad antes que cajas»**: aplicar retícula de **8pt** (sub-retícula **4pt**). El espacio interno de un grupo debe ser menor o igual que la mitad del espacio que lo separa de otro grupo (`interno <= externo`, salto mínimo `2x`). No anidar tarjetas con borde dentro de tarjetas. No usar recuadros vacíos `4:3` simulando fotos pendientes; cuando un ítem no tiene fotografía real, renderizar una ficha editorial compacta con icono `24x24`, escala y acción.
4. **«Sin clichés de IA»**: no repetir etiquetas ALL-CAPS (*eyebrows*) sobre cada encabezado de sección. No usar emojis Unicode como iconos UI (solo SVG `24x24`, `stroke-width="1.8"`). Redactar botones de **7 a 22 caracteres** en voz activa y *sentence case*.
5. **«Separación de filamentos físicos»**: los 17 colores PLA del Estudio 3D (`.gdot-*` y `.demo-key-*` alineados con `js/clicker/palette.js`) representan material físico real y nunca se reutilizan como decoración ni chrome de UI.

## Tipografía, jerarquía y accesibilidad
- **Display:** `Bricolage Grotesque` (600–800) con `text-wrap: balance` en `h1–h3`.
- **Body:** `DM Sans` (400–700), mínimo `16px`, lectura `45–75ch`, `text-wrap: pretty` en párrafos.
- **Datos y métricas:** `font-variant-numeric: tabular-nums` en contadores, steppers, cantidades y escalas por lote.
- **Controles y foco:** piso táctil `>= 44x44px` en enlaces/botones móviles y sociales, `>= 40px` en controles secundarios de modal. Prohibido `outline: none` sin `:focus-visible` visible (`2px solid var(--focus-ring)`). Respetar `prefers-reduced-motion: reduce`.