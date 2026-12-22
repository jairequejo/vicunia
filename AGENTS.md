# AGENTS.md — VICUNIA Web (`https://vicuniacax.com/`)

## Rutas canónicas
- **Producción activa:** `landing-nueva/` (desplegada automáticamente en GitHub Pages desde `main` vía `.github/workflows/deploy-pages.yml`).
- **Archivo histórico (no editar):** `web/`.
- **No hacer `git push` sin autorización explícita de Jair.**

## Contrato obligatorio antes de editar UI
1. Lee `PRODUCT.md` y `DESIGN.md` antes de crear o modificar HTML, CSS o componentes JS.
2. `DESIGN.md` tiene prioridad sobre heurísticas generales de estilo.
3. No mezclar `VICUNIA` con `LA FORJA` (NFC/QR, software, repuestos técnicos) ni con `catalogo-b2b`.
4. Dominio único: `https://vicuniacax.com/`. WhatsApp oficial: `+51 907 677 175`. Nombre siempre `VICUNIA` (sin tilde).
5. Nunca usar «hecho a mano» en piezas solo impresas en 3D ni inventar precios.
6. Mantener URLs limpias sin `.html` en enlaces internos y sincronizar siempre JSON-LD `FAQPage` con `<details>` visibles.

## Desarrollo local
```bash
node server.js
# http://localhost:8080/landing-nueva/
```

## Verificación obligatoria antes de entregar cambios
1. Guardrail determinista de marca (0 violaciones en HTML e `imagery.css`):
   ```bash
   python3 /home/jair/Workspace/Antigravity_HQ/scripts/check_brand_asset.py --brand vicunia --file landing-nueva/index.html
   ```
2. Validar `<title>` (≤60 ch), `<meta name="description">` (≤155 ch), JSON-LD válido, `alt` + `width`/`height` en `<img>`, cero emojis UI y cero variables CSS indefinidas.
3. Verificar en navegador real a `1440x900`, `768x1024` y `390x844`: cero scroll horizontal, cero errores de consola, cero 404/500 y foco de teclado visible.