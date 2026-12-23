/** Vista del catálogo como texto HTML. La usan el navegador y el generador estático (tools/catalogo/render_catalogo.mjs). */
import { CATEGORIES, designHref, enrichProducts, formatProductPrice } from "./catalog-utils.js?v=4";

export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Presentación de cada categoría. Una categoría nueva creada en el panel usa su propio nombre. */
export const SECTIONS = {
  "Llaveros y clickers": { tone: "lavanda", title: "Con tu nombre", note: "Para las llaves, la mochila o para regalar. Escribes el nombre y eliges los colores." },
  "Escolar y escritorio": { tone: "blanco", title: "Para el cole y el escritorio", note: "Que cada lápiz vuelva con su dueño." },
  "Figuras y mascotas": { tone: "celeste", title: "Desde tu foto", note: "Nos mandas una foto y la convertimos en figura. Las grises son vistas 3D sin pintar." },
  "Recuerdos y eventos": { tone: "blanco", title: "Para celebrar juntos", note: "Bautizos, quince años, promociones y campeonatos, con nombre y fecha." },
  "Navidad": { tone: "noche", title: "Un lugar en el árbol", note: "Un adorno con el nombre de cada persona de la casa." },
  "Cajamarca": { tone: "mango", title: "Muy de Cajamarca", note: "Detalles de nuestra tierra para llevar o regalar." },
  "Para empresas": { tone: "celeste", title: "Para tu negocio", note: "Tu logo en piezas por lote. Coordinamos medidas, colores y cantidad." },
};

/** Fotos más limpias del mismo diseño. Si en el panel se cambia la imagen, manda la del panel. */
const BETTER_IMAGE = {
  "assets/catalogo/recuerdo-xv-margarita.webp": "assets/fotos/souvenir-xv-margarita.webp",
  "assets/catalogo/recuerdos-comunion-bautizo.webp": "assets/fotos/souvenir-comunion-angel.webp",
  "assets/catalogo/birrete-graduacion.webp": "assets/fotos/souvenir-graduacion-birrete.webp",
  "assets/catalogo/silueta-nombre-celeste.webp": "assets/fotos/souvenir-baby-silueta.webp",
};
/** Foto original de la mascota, ya publicada en la portada como «antes y después». */
const SOURCE_PHOTO = {
  "assets/fotos/mini-orange.webp": { src: "assets/fotos/real-golden.webp", alt: "Foto original del perrito" },
};

export function imageHtml(item, { eager = false } = {}) {
  if (!item.imagen) return "";
  const better = BETTER_IMAGE[item.imagen];
  const size = better ? [800, 800] : [item.width || 720, item.height || 720];
  return `<img class="catalog-image" src="${esc(better || item.imagen)}" alt="${esc(item.nombre)} · ${esc(item.kindAlt)}" width="${esc(size[0])}" height="${esc(size[1])}" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
}

export function sourcePhotoHtml(item) {
  const source = SOURCE_PHOTO[item.imagen];
  return source ? `<span class="catalog-source"><img src="${source.src}" alt="${source.alt}" width="1035" height="1280" loading="lazy" decoding="async"><span>Su foto</span></span>` : "";
}

export function designLabel(name) { return name ? `Diséñalo con «${name}»` : "Diséñalo en 3D"; }
export function designUrl(item, name) {
  const href = designHref(item);
  return href && name ? `${href}${href.includes("?") ? "&" : "?"}name=${encodeURIComponent(name)}` : href;
}

export function kindHtml(item) {
  return `<span class="catalog-kind"><i class="catalog-kind-dot catalog-kind-dot--${item.kind}"></i>${esc(item.kindLabel)}${item.figureFinishLabel ? ` · ${esc(item.figureFinishLabel)}` : ""}</span>`;
}

export function cardHtml(item, { size = "one", name = "" } = {}) {
  const price = formatProductPrice(item), design = designUrl(item, name), media = imageHtml(item);
  return `<article class="catalog-card is-${media ? size : "text"}" id="producto-${esc(item.id)}" data-product-id="${esc(item.id)}">` +
    (media ? `<div class="catalog-media">${media}${sourcePhotoHtml(item)}</div>` : "") +
    `<div class="catalog-card-body"><h3 class="catalog-product-name">${esc(item.nombre)}</h3>` +
    `<p class="catalog-options">${esc(item.personalizable)}</p>` +
    (price ? `<p class="catalog-price">${esc(price)}</p>` : "") + kindHtml(item) +
    (design ? `<a class="catalog-design" href="${esc(design)}" data-design="${esc(item.id)}">${esc(designLabel(name))}</a>` : "") +
    `</div><a class="catalog-card-open" href="#producto-${esc(item.id)}" aria-label="Ver detalle de ${esc(item.nombre)}"></a></article>`;
}

/** Tamaños que llenan la rejilla de cuatro columnas sin dejar huecos. */
export function sizesFor(count) {
  if (count < 1) return [];
  if (count === 1) return ["wide"];
  if (count === 2) return ["half", "half"];
  if (count === 3) return ["lead", "half", "half"];
  if (count === 4) return ["lead", "wide", "one", "one"];
  const sizes = ["lead", ...Array(count - 1).fill("one")], extra = (count - 1) % 4;
  if (extra === 3) sizes[count - 1] = "wide";
  if (extra === 2) sizes[count - 1] = sizes[count - 2] = "half";
  if (extra === 1) sizes[count - 1] = "wide";
  return sizes;
}

export function orderedCategories(items) {
  const present = [...new Set(items.map((item) => item.categoria))];
  return [...CATEGORIES.filter((c) => present.includes(c)), ...present.filter((c) => !CATEGORIES.includes(c))];
}

export function sectionsHtml(models, { name = "" } = {}) {
  const items = enrichProducts(models);
  return orderedCategories(items).map((category) => {
    const own = items.filter((item) => item.categoria === category);
    // Con fotos primero: la pieza protagonista siempre tiene imagen.
    const list = [...own.filter((item) => item.imagen), ...own.filter((item) => !item.imagen)];
    const { tone, title, note } = SECTIONS[category] || { tone: "blanco", title: category, note: "" };
    const pictured = sizesFor(list.filter((item) => item.imagen).length);
    return `<section class="catalog-band tone-${tone}" aria-label="${esc(category)}"><div class="catalog-shell">` +
      `<div class="catalog-band-head"><h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ""}</div>` +
      `<div class="catalog-grid${list.some((item) => item.imagen) ? "" : " is-text"}">${list.map((item, i) => cardHtml(item, { size: pictured[i], name })).join("")}</div></div></section>`;
  }).join("\n");
}

export function flatHtml(items, { name = "" } = {}) {
  return `<section class="catalog-band tone-blanco" aria-label="Resultados"><div class="catalog-shell"><div class="catalog-grid is-flat">${enrichProducts(items).map((item) => cardHtml(item, { name })).join("")}</div></div></section>`;
}

/** Teclas del clicker con el nombre: de 2 a 10, como el producto real. */
export function keysHtml(name) {
  const letters = [...String(name).toUpperCase().replace(/[^A-Z0-9ÁÉÍÓÚÜÑ]/g, "")].slice(0, 10);
  return letters.map((letter) => `<b>${esc(letter)}</b>`).join("");
}
