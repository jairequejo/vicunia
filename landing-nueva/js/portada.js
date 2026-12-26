/**
 * «Elige qué regalar» de la portada. Se administra en el panel: cada producto elegido lleva
 * la etiqueta «portada-01», «portada-02»… en catalogo_modelos, sin columnas nuevas.
 * Si nadie eligió productos, se ven los seis de siempre.
 */
export const MAX_PORTADA = 12;
const MARCA = /^portada-(\d{2})$/;
export const marcaPortada = (posicion) => `portada-${String(posicion + 1).padStart(2, "0")}`;
export const TODAS_LAS_MARCAS = Array.from({ length: MAX_PORTADA }, (_, i) => marcaPortada(i));

/** Recortes sin fondo: se usan mientras el producto conserve su imagen original. */
const RECORTES = {
  "clickers-nombre-regalo": ["assets/catalogo/clickers-nombre-regalo.webp", "assets/portada/clicker.webp", 1180, 567],
  "llavero-nombre-sombra": ["assets/catalogo/llavero-nombre-sombra.webp", "assets/portada/llavero.webp", 700, 301],
  "ramo-lavanda-crochet": ["assets/fotos/estudio-ramo-lavanda.webp", "assets/portada/ramo.webp", 520, 797],
  "recuerdos-comunion-bautizo": ["assets/catalogo/recuerdos-comunion-bautizo.webp", "assets/portada/angel.webp", 640, 707],
  "birrete-graduacion": ["assets/catalogo/birrete-graduacion.webp", "assets/portada/birrete.webp", 640, 608],
  "nombre-para-lapiz": ["assets/catalogo/nombre-para-lapiz.webp", "assets/portada/lapiz.webp", 1180, 312],
};
export const PORTADA_INICIAL = Object.keys(RECORTES);

export function posicionPortada(item) {
  const marca = (item?.etiquetas || []).map((t) => MARCA.exec(t)).find(Boolean);
  return marca ? Number(marca[1]) - 1 : -1;
}
export const sinMarcas = (etiquetas) => (etiquetas || []).filter((t) => !MARCA.test(t));
export const enPortada = (items) => (items || []).filter((p) => posicionPortada(p) >= 0)
  .sort((a, b) => posicionPortada(a) - posicionPortada(b) || a.id.localeCompare(b.id));

/** Productos cuyas etiquetas cambian para que la portada quede con `ids`, en ese orden. */
export function cambiosPortada(items, ids) {
  return items.map((item) => {
    const lugar = ids.indexOf(item.id), limpias = sinMarcas(item.etiquetas);
    const etiquetas = lugar >= 0 ? [...limpias, marcaPortada(lugar)] : limpias;
    return { id: item.id, etiquetas, cambia: posicionPortada(item) !== lugar };
  }).filter((c) => c.cambia).map(({ id, etiquetas }) => ({ id, etiquetas }));
}
export function imagenPortada(item) {
  const [original, recorte, width, height] = RECORTES[item.id] || [];
  if (original && item.imagen === original) return { src: recorte, width, height, recorte: true };
  return item.imagen ? { src: item.imagen, width: item.width || 720, height: item.height || 900, recorte: false } : null;
}
/** Qué tarjetas van dobles para que ninguna fila de cuatro quede con huecos. */
export function anchas(total) {
  const faltan = total < 2 ? 0 : (4 - (total % 4)) % 4;
  return [0, total - 1, 1].slice(0, faltan);
}
