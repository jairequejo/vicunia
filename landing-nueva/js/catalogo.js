import { loadCatalog } from "./catalog-data.js?v=3";
import { KIND_META, FIGURE_STYLES, FIGURE_FINISHES, enrichProducts, filterProducts, quoteHref, formatProductPrice } from "./catalog-utils.js?v=4";
import { loadCatalogColors, productColors } from "./color-data.js?v=4";
import { sectionsHtml, flatHtml, imageHtml, sourcePhotoHtml, kindHtml, designUrl, designLabel, orderedCategories, keysHtml, esc } from "./catalog-view.js?v=1";
import { agregarAlPedido } from "./pedido.js?v=1";
import { sanitizeClientName, getSavedName, saveClientName } from "./shared-name.js?v=2";

const $ = (id) => document.getElementById(id);
const DEFAULTS = { category: "all", audience: "all", query: "", kind: "all", figureStyle: "all", figureFinish: "all" };
const SAMPLE_NAME = "Camila";
const state = { ...DEFAULTS };
const dialog = $("productDialog"), grid = $("catalogoGrid"), nameInput = $("catalogName");
let models = [], colors = [], activeId = null, clientName = "";

/* ---------- Nombre del cliente ---------- */
function showName() {
  const shown = clientName || SAMPLE_NAME;
  $("nameKeys").innerHTML = keysHtml(shown);
  $("nameKeys").setAttribute("aria-label", `Clicker con el nombre ${shown}`);
  $("nameKeys").style.setProperty("--n", String($("nameKeys").children.length || 1));
  const target = (href) => clientName ? `${href}${href.includes("?") ? "&" : "?"}name=${encodeURIComponent(clientName)}` : href;
  document.querySelectorAll("[data-name-link]").forEach((link) => { link.href = target(link.dataset.nameLink); });
  document.querySelectorAll("[data-design]").forEach((link) => {
    const item = models.find((model) => model.id === link.dataset.design);
    if (item) { link.href = designUrl(item, clientName); link.textContent = designLabel(clientName); }
  });
}
nameInput.addEventListener("input", () => {
  clientName = sanitizeClientName(nameInput.value, 16);
  if (clientName) saveClientName(clientName);
  showName();
});
$("nameForm").addEventListener("submit", (event) => { event.preventDefault(); nameInput.blur(); });

/* ---------- Detalle ---------- */
function colorChips(item) {
  const label = { disponible: "Disponible", por_confirmar: "Por confirmar", agotado: "Agotado" };
  const list = productColors(item, colors).filter((color) => /^#[0-9a-f]{6}$/i.test(color.hex));
  return list.length ? `<div class="catalog-colors">${list.map((color) =>
    `<span class="catalog-color-chip"><i style="background-color:${color.hex}"></i>${esc(color.nombre)}${color.disponibilidad === "disponible" ? "" : ` · ${label[color.disponibilidad]}`}</span>`).join("")}</div>` : "";
}

function openDetail(item, historyMode = "push") {
  $("detailMedia").innerHTML = imageHtml(item, { eager: true }) + sourcePhotoHtml(item);
  $("detailMedia").hidden = !item.imagen;
  $("detailBadges").innerHTML = kindHtml(item);
  $("detailTitle").textContent = item.nombre;
  $("detailDescription").textContent = item.descripcion || "";
  $("detailOptions").textContent = item.personalizable || "A coordinar";
  $("detailFinishBlock").hidden = !item.figureStyle;
  if (item.figureStyle) $("detailFinish").textContent = `${item.figureStyleLabel}. ${FIGURE_FINISHES[item.figureFinish].hint}`;
  $("detailImageType").textContent = item.kindHint;
  const price = formatProductPrice(item);
  $("detailCommerce").innerHTML = (price ? `<p class="catalog-price">${esc(price)}</p>` : "") + colorChips(item);
  $("detailQuote").href = quoteHref(item, clientName);
  const design = designUrl(item, clientName);
  $("detailDesign").hidden = !design;
  if (design) { $("detailDesign").href = design; $("detailDesign").textContent = "Diseñar en 3D"; }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0; activeId = item.id;
  const hash = `#producto-${item.id}`;
  if (historyMode !== "none" && location.hash !== hash) history[historyMode === "push" ? "pushState" : "replaceState"]({ product: item.id }, "", hash);
}

function syncFromHash(mode = "none") {
  let hash = location.hash;
  try { hash = decodeURIComponent(hash); } catch { /* se usa sin decodificar */ }
  const item = hash.startsWith("#producto-") && models.find((model) => model.id === hash.slice(10));
  if (item) openDetail(item, mode); else if (dialog.open) dialog.close();
}
grid.addEventListener("click", (event) => {
  const open = event.target.closest(".catalog-card-open");
  if (!open || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const item = models.find((model) => model.id === open.closest("[data-product-id]").dataset.productId);
  if (item) { event.preventDefault(); openDetail(item); }
});
$("detailAdd").addEventListener("click", () => {
  const item = models.find((model) => model.id === activeId); if (!item) return;
  const image = $("detailMedia").querySelector(".catalog-image");
  dialog.close();
  agregarAlPedido({ producto: item.nombre, nombre: clientName, editable: true, detalle: [item.figureStyleLabel, item.figureFinishLabel].filter(Boolean).join(" · "),
    imagen: image?.getAttribute("src"), url: `/catalogo#producto-${item.id}` });
});
$("detailClose").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener("close", () => {
  if (activeId && location.hash === `#producto-${activeId}`) history.replaceState(null, "", `${location.pathname}${location.search}`);
  activeId = null;
});

/* ---------- Filtros ---------- */
function chips(id, key, options, className = "catalog-chip") {
  $(id).innerHTML = options.map(([value, label, image]) =>
    `<button class="${className}" type="button" data-value="${esc(value)}">${image ? `<img src="${esc(image)}" alt="" width="36" height="36" loading="lazy">` : ""}${esc(label)}</button>`).join("");
  $(id).addEventListener("click", (event) => {
    const button = event.target.closest("button"); if (!button) return;
    state[key] = button.dataset.value;
    if (key === "category" && state.category !== "Figuras y mascotas") state.figureStyle = state.figureFinish = "all";
    render();
    if (key === "category") {
      button.scrollIntoView({ block: "nearest", inline: "center" });
      const top = $("productos").getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > top) window.scrollTo({ top });
    }
  });
}

function render() {
  const visible = filterProducts(models, state);
  // Al buscar o filtrar se comparan resultados en rejilla pareja; si no, se recorre por ocasiones.
  const filtering = Object.keys(DEFAULTS).some((key) => key !== "category" && state[key] !== DEFAULTS[key]);
  grid.innerHTML = !visible.length ? "" : (filtering ? flatHtml : sectionsHtml)(visible, { name: clientName });
  $("catalogCount").textContent = visible.length === 1 ? "1 detalle" : `${visible.length} detalles`;
  $("catalogEmpty").hidden = visible.length > 0;
  $("catalogReset").hidden = !filtering && state.category === "all";
  $("figureFilters").hidden = state.category !== "Figuras y mascotas";
  for (const [id, key] of [["catalogCategories", "category"], ["catalogStyles", "figureStyle"], ["catalogFinishes", "figureFinish"]]) {
    $(id).querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.value === state[key])));
  }
  const url = new URL(location.href);
  if (state.category === "all") url.searchParams.delete("categoria"); else url.searchParams.set("categoria", state.category);
  history.replaceState(history.state, "", url);
}

function resetFilters() {
  Object.assign(state, DEFAULTS);
  $("catalogSearch").value = ""; $("catalogAudience").value = "all"; $("catalogKind").value = "all";
  render(); $("catalogSearch").focus({ preventScroll: true });
}

async function init() {
  clientName = sanitizeClientName(getSavedName(), 16); nameInput.value = clientName; showName();
  const [result, colorResult] = await Promise.all([loadCatalog(), loadCatalogColors()]);
  models = enrichProducts(result.models); colors = colorResult.colors;
  grid.dataset.catalogSource = result.source;
  const categories = orderedCategories(models), initial = new URLSearchParams(location.search).get("categoria");
  if (categories.includes(initial)) state.category = initial;
  chips("catalogCategories", "category", [["all", "Todo"], ...categories.map((c) => [c, c, models.find((m) => m.categoria === c && m.imagen)?.imagen])]);
  chips("catalogStyles", "figureStyle", [["all", "Todos los estilos"], ...Object.entries(FIGURE_STYLES)], "catalog-chip is-soft");
  chips("catalogFinishes", "figureFinish", [["all", "Todos los acabados"], ...Object.entries(FIGURE_FINISHES).map(([key, value]) => [key, value.filter])], "catalog-chip is-soft");
  $("catalogKind").innerHTML = `<option value="all">Todas</option>${Object.entries(KIND_META).map(([key, meta]) => `<option value="${key}">${esc(meta.filter)}</option>`).join("")}`;
  $("catalogSearch").addEventListener("input", (event) => { state.query = event.target.value.trim(); render(); });
  $("catalogAudience").addEventListener("change", (event) => { state.audience = event.target.value; render(); });
  $("catalogKind").addEventListener("change", (event) => { state.kind = event.target.value; render(); });
  $("catalogReset").addEventListener("click", resetFilters); $("emptyReset").addEventListener("click", resetFilters);
  window.addEventListener("popstate", () => syncFromHash());
  window.addEventListener("hashchange", () => syncFromHash());
  $("catalogControls").hidden = false;
  render(); syncFromHash("replace");
}
init().catch((error) => console.warn("Se mantiene el catálogo de la página.", error));
