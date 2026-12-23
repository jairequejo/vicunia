import { loadCatalog } from "./catalog-data.js?v=3";
import { CATEGORIES, filterProducts, designHref, quoteHref, formatProductPrice } from "./catalog-utils.js?v=2";
import { loadCatalogColors, productColors } from "./color-data.js?v=3";

const grid = document.getElementById("catalogoGrid");
const controls = document.getElementById("catalogControls");
const categoryBar = document.getElementById("catalogCategories");
const search = document.getElementById("catalogSearch");
const audience = document.getElementById("catalogAudience");
const count = document.getElementById("catalogCount");
const empty = document.getElementById("catalogEmpty");
const reset = document.getElementById("catalogReset");
const dialog = document.getElementById("productDialog");
const state = { category: "all", audience: "all", query: "" };
let models = [];
let colors = [];

function colorList(item) {
  const wrapper = element("div", "catalog-colors");
  for (const color of productColors(item, colors)) {
    const chip = element("span", "catalog-color-chip");
    const swatch = element("span", "catalog-color-dot"); swatch.style.backgroundColor = color.hex;
    const status = ({ disponible: "Disponible", por_confirmar: "Por confirmar", agotado: "Agotado" })[color.disponibilidad];
    chip.title = `${color.nombre} · ${color.hex} · ${status}`;
    chip.append(swatch, document.createTextNode(`${color.emoji} ${color.nombre} · ${status}`));
    wrapper.append(chip);
  }
  return wrapper;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function productImage(item) {
  if (!item.imagen) { const editorial = element("div", "catalog-placeholder"); editorial.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><path d=\"M4 8h16v12H4zM3 4h18v4H3zM12 4v16\"/></svg>"; editorial.append(document.createTextNode("Diseño por encargo")); return editorial; }
  const img = element("img", "catalog-image");
  img.src = item.imagen;
  img.alt = `${item.nombre} · ${item.tipo_imagen || "Vista 3D referencial"}`;
  img.width = item.width || 720;
  img.height = item.height || 720;
  img.loading = "lazy";
  img.decoding = "async";
  return img;
}

function openDetail(item) {
  const media = document.getElementById("detailMedia");
  media.replaceChildren(productImage(item));
  document.getElementById("detailCategory").textContent = item.categoria;
  document.getElementById("detailTitle").textContent = item.nombre;
  document.getElementById("detailDescription").textContent = item.descripcion;
  document.getElementById("detailOptions").textContent = item.personalizable;
  document.getElementById("detailImageType").textContent = item.tipo_imagen || "Vista 3D referencial";
  document.getElementById("detailCommerce").replaceChildren();
  const price = formatProductPrice(item);
  if (price) document.getElementById("detailCommerce").append(element("p", "catalog-price", price));
  document.getElementById("detailCommerce").append(colorList(item));
  document.getElementById("detailQuote").href = quoteHref(item);
  const design = document.getElementById("detailDesign");
  design.hidden = !designHref(item);
  if (designHref(item)) design.href = designHref(item);
  dialog.showModal();
}

function productCard(item) {
  const card = element("article", "catalog-card");
  card.dataset.productId = item.id;
  card.id = `producto-${item.id}`;
  const media = element("div", "catalog-media");
  media.append(productImage(item), element("span", "catalog-image-type", item.tipo_imagen || "Vista 3D referencial"));
  const body = element("div", "catalog-card-body");
  body.append(element("p", "catalog-category", item.categoria),
    element("h3", "catalog-product-name", item.nombre),
    element("p", "catalog-options", item.personalizable));
  const actions = element("div", "catalog-card-actions");
  const primary = element("a", "catalog-action", designHref(item) ? "Personalizar" : "Cotizar");
  primary.href = designHref(item) || quoteHref(item);
  if (!designHref(item)) { primary.target = "_blank"; primary.rel = "noopener noreferrer"; }
  primary.setAttribute("aria-label", `${designHref(item) ? "Personalizar" : "Cotizar"} ${item.nombre}`);
  const details = element("button", "catalog-detail", "Ver detalle");
  details.type = "button";
  details.setAttribute("aria-label", `Ver detalle de ${item.nombre}`);
  details.addEventListener("click", () => openDetail(item));
  actions.append(primary, details);
  const price = formatProductPrice(item);
  if (price) body.append(element("p", "catalog-price", price));
  body.append(actions);
  card.append(media, body);
  return card;
}

function render() {
  const visible = filterProducts(models, state);
  grid.replaceChildren(...visible.map(productCard));
  count.textContent = visible.length === 1 ? "1 detalle para hacer tuyo" : `${visible.length} detalles para hacer tuyos`;
  empty.hidden = visible.length > 0;
  reset.hidden = state.category === "all" && state.audience === "all" && !state.query;
  categoryBar.querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.category === state.category));
  });
  const url = new URL(window.location.href);
  if (state.category === "all") url.searchParams.delete("categoria");
  else url.searchParams.set("categoria", state.category);
  history.replaceState(null, "", url);
}

async function init() {
  const [result, colorResult] = await Promise.all([loadCatalog(), loadCatalogColors()]);
  models = result.models;
  colors = colorResult.colors;
  grid.dataset.catalogSource = result.source;
  const initialCategory = new URLSearchParams(location.search).get("categoria");
  if (CATEGORIES.includes(initialCategory)) state.category = initialCategory;
  const categories = [...new Set([...CATEGORIES, ...models.map((item) => item.categoria)])]
    .filter((category) => models.some((item) => item.categoria === category));
  for (const category of ["all", ...categories]) {
    const button = element("button", "catalog-filter", category === "all" ? "Todo" : category);
    button.type = "button";
    button.dataset.category = category;
    button.addEventListener("click", () => { state.category = category; render(); });
    categoryBar.append(button);
  }
  search.addEventListener("input", () => { state.query = search.value; render(); });
  audience.addEventListener("change", () => { state.audience = audience.value; render(); });
  const resetFilters = () => {
    state.category = "all"; state.audience = "all"; state.query = "";
    search.value = ""; audience.value = "all"; render(); search.focus();
  };
  reset.addEventListener("click", resetFilters);
  document.getElementById("emptyReset").addEventListener("click", resetFilters);
  document.getElementById("detailClose").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  controls.hidden = false;
  render();
}

init().catch((error) => console.warn("Se mantiene el catálogo de la página.", error));
