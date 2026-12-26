import { adminClient, checkAdmin, loadAdminData, saveProduct, saveColor, patchProduct, patchColor, patchOrder, loadOrders, saveOrder, deleteOrder, deleteColor, uploadProductImage, importProducts } from "./admin-api.js?v=4";
import { CATEGORIES, designHref } from "./catalog-utils.js?v=1";
import { FAMILIES, PRODUCT_TYPES, slug, parseOptionalPrice, validateProduct, validateColor, validMediaUrl, HEX_COLOR, portadaDraft } from "./admin-validation.js?v=5";
import { STOCK_LABELS, MATERIAL_MAX, FAMILIES as MATERIAL_FAMILIES, BASE_MATERIALS, familyLabel, familyOf, typesOf, composeMaterial, brandsOf, normalizeBrand, materialOf, normalizeMaterial, stockOf } from "./filament-data.js?v=3";
import { summarizeCatalog, filterColorRows, countColorRows, filterProductRows, countProductRows } from "./admin-dashboard.js?v=5";
import { suggestName } from "./color-lab.js?v=1";
import { setupColorLab } from "./color-lab-ui.js?v=1";
import { ESTADOS, abierto, contarPedidos, filtrarPedidos, pedidosUrgentes } from "./pedido-datos.js?v=1";
import { orderItem, fillOrder, readOrder, orderFieldFor, setupOrderForm } from "./admin-orders.js?v=2";
import { MAX_PORTADA, PORTADA_INICIAL, cambiosPortada, enPortada, imagenPortada, posicionPortada, sinMarcas } from "./portada.js?v=1";
import { registerAdminServiceWorker, setupInstallButton, setupConnectionBanner } from "./admin-pwa.js?v=1";

const $ = (id) => document.getElementById(id);
const FORMS = { products: "productForm", colors: "colorForm", orders: "orderForm" };
const state = { products: [], colors: [], orders: [], portada: [], tab: "dashboard", selected: null, isNew: false, signup: false, recovery: false, autoId: true,
  autoName: false, autoEmoji: false, dirty: false, editorHistory: false, saved: null, filters: {} };
const NO_FILTERS = { material: "all", stock: "all", status: "all", category: "all", estado: "abiertos" };
state.filters = { ...NO_FILTERS };
const narrowScreen = () => window.matchMedia("(max-width: 850px)").matches;

const shortcut = (() => {
  const params = new URLSearchParams(location.search);
  if (params.get("accion") === "nuevo-producto") return "nuevo-producto";
  if (params.get("tab") === "colores") return "colores";
  if (params.get("tab") === "productos") return "productos";
  if (params.get("tab") === "pedidos") return "pedidos";
  if (params.get("tab") === "portada") return "portada";
  return null;
})();
let shortcutPending = !!shortcut;

function applyShortcut() {
  if (!shortcutPending) return;
  shortcutPending = false;
  if (shortcut === "colores") selectTab("colors");
  else if (shortcut === "productos") selectTab("products");
  else if (shortcut === "pedidos") selectTab("orders");
  else if (shortcut === "portada") selectTab("portada");
  else if (shortcut === "nuevo-producto") { selectTab("products"); editItem(); }
  history.replaceState(null, "", location.pathname);
}

function message(text = "", tone = "info") { $("adminMessage").textContent = text; $("adminMessage").dataset.tone = tone; }
function node(tag, className, text) {
  const element = document.createElement(tag); element.className = className;
  if (text != null) element.textContent = text;
  return element;
}
function clearFieldErrors(form) {
  form.querySelectorAll(".admin-field-error").forEach(element => element.remove());
  form.querySelectorAll("[aria-invalid]").forEach(element => {
    element.removeAttribute("aria-invalid"); element.removeAttribute("aria-describedby");
  });
}
function showFormStatus(statusId, text = "", tone = "info") {
  const status = $(statusId);
  status.textContent = text; status.dataset.tone = tone; status.hidden = !text;
}
function fieldError(inputId, text) {
  const input = $(inputId); if (!input) return;
  const label = input.closest("label");
  input.closest("details")?.setAttribute("open", "");
  const error = node("span", "admin-field-error", text); error.id = `${inputId}Error`;
  input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", error.id);
  if (label && label.contains(input)) label.append(error); else input.insertAdjacentElement("afterend", error);
  input.focus({ preventScroll: true }); input.scrollIntoView({ block: "center" });
}
function productFieldFor(text) {
  if (/^Escribe (el nombre|la descripción|qué puede|la categoría)/.test(text)) return ["productName", "productDescription", "productOptions", "productCategory"].find(id => !$(id).value.trim());
  if (/precio/i.test(text)) return "productPrice";
  if (/código/i.test(text)) return "productId";
  if (/familia|tipo de producto/i.test(text)) return "productFamily";
  if (/imagen/i.test(text)) return "productImage";
  if (/posición/i.test(text)) return "productOrder";
  return null;
}
function colorFieldFor(text) {
  const map = [[/hexadecimal/i, "colorHex"], [/código/i, "colorId"], [/nombre/i, "colorName"], [/emoji/i, "colorEmoji"],
    [/disponibilidad/i, "colorAvailability"], [/acabado/i, "colorFinish"], [/posición/i, "colorOrder"],
    [/material/i, "colorMaterial"], [/nota/i, "colorStockNote"], [/stock/i, "colorStock"], [/marca/i, "colorBrand"]];
  const id = map.find(([pattern]) => pattern.test(text))?.[1] || null;
  return id;
}
function setStock(value) { $("colorForm").elements.colorStock.value = value; }
function setEditing(open) {
  $("adminColumns").classList.toggle("is-editing", open);
  document.body.classList.toggle("is-editor-open", open);
  for (const element of [document.querySelector(".admin-header"), document.querySelector(".admin-tabs"), $("adminHeading"), document.querySelector(".admin-library")]) element.inert = open;
}
function setValue(id, value) { $(id).value = value ?? ""; }
function options(id, values) { $(id).replaceChildren(...values.map(value => { const o = node("option", "", value); o.value = value; return o; })); }
options("productFamily", FAMILIES); options("productType", PRODUCT_TYPES); options("categoryOptions", CATEGORIES);
/* Marcas: se recuerdan al guardar y la última llega puesta en el siguiente filamento. */
const BRANDS_KEY = "vicunia.admin.marcas.v1";
function recentBrands() {
  try { const saved = JSON.parse(localStorage.getItem(BRANDS_KEY)); return Array.isArray(saved) ? brandsOf([], saved) : []; } catch { return []; }
}
const knownBrands = () => brandsOf(state.colors, recentBrands());
function rememberBrand(brand) {
  if (!brand) return;
  try { localStorage.setItem(BRANDS_KEY, JSON.stringify(brandsOf([], [brand, ...recentBrands()]).slice(0, 20))); } catch { /* sin almacenamiento, quedan las de la carta */ }
}
function setBrand(value) {
  $("colorBrand").value = value;
  const brands = knownBrands();
  $("brandOptions").replaceChildren(...brands.map(brand => { const o = document.createElement("option"); o.value = brand; return o; }));
  $("brandChips").hidden = !brands.length;
  $("brandChips").replaceChildren(...brands.slice(0, 8).map(brand => {
    const chip = node("button", "admin-chip", brand); chip.type = "button";
    chip.addEventListener("click", () => { $("colorBrand").value = brand; $("colorBrand").dispatchEvent(new Event("input", { bubbles: true })); });
    return chip;
  }));
  markBrand();
}
function markBrand() {
  const current = normalizeBrand($("colorBrand").value).toLowerCase();
  $("brandChips").querySelectorAll("button").forEach(chip => chip.setAttribute("aria-pressed", String(chip.textContent.toLowerCase() === current)));
}

/* Material: cuatro básicos en el combo; los tipos de cada uno viven en «Más opciones». */
const MORE_MATERIALS = "__mas__";
let typeFamily = "PLA";
function setMaterial(value) {
  const select = $("colorMaterial"), material = normalizeMaterial(value, state.colors);
  options("colorMaterial", BASE_MATERIALS.includes(material) ? BASE_MATERIALS : [material, ...BASE_MATERIALS]);
  const more = node("option", "", "Más opciones…"); more.value = MORE_MATERIALS; select.append(more);
  select.value = select.dataset.value = material;
}
function renderTypes() {
  const current = $("colorMaterial").dataset.value;
  $("typeFamilies").replaceChildren(...MATERIAL_FAMILIES.map(family => {
    const button = node("button", "admin-chip", familyLabel(family)); button.type = "button";
    button.setAttribute("aria-pressed", String(family === typeFamily));
    button.addEventListener("click", () => { typeFamily = family; $("typeNew").value = ""; showFormStatus("typeStatus"); renderTypes(); $("typeFamilies").querySelector('[aria-pressed="true"]').focus(); });
    return button;
  }));
  $("typeList").replaceChildren(...typesOf(typeFamily, state.colors).map(type => {
    const button = node("button", "admin-type", type === "OTRO" ? "Otro" : type === typeFamily ? `${type} normal` : type); button.type = "button";
    button.setAttribute("aria-pressed", String(type === current));
    button.addEventListener("click", () => pickType(type));
    return button;
  }));
  $("typeNewLabel").textContent = typeFamily === "OTRO" ? "Agregar otro material" : `Agregar otro tipo de ${typeFamily}`;
  $("typeNew").placeholder = typeFamily === "OTRO" ? "Ej. HIPS" : `Ej. ${typeFamily} Pastel`;
  $("typeHelp").hidden = typeFamily !== "PLA";
}
function pickType(type) {
  setMaterial(type); $("typeDialog").close();
  $("colorMaterial").dispatchEvent(new Event("input", { bubbles: true }));
}

function hideWorkspace() {
  state.dirty = false; for (const id of ["colorLab", "deleteDialog", "typeDialog"]) if ($(id).open) $(id).close();
  $("workspace").hidden = true; $("signOut").hidden = true; document.body.classList.remove("is-in");
  state.products = []; state.colors = []; state.orders = []; state.selected = null;
  setEditing(false);
  $("adminList").replaceChildren(); for (const id of Object.values(FORMS)) { $(id).reset(); clearFieldErrors($(id)); }
  $("orderItems").replaceChildren();
  for (const id of ["productStatus", "colorStatus", "orderStatus"]) showFormStatus(id);
}

function syncHeadingActions() {
  const { tab, products, colors } = state;
  const isDashboard = tab === "dashboard", isPortada = tab === "portada";
  $("dashboardView").hidden = !isDashboard; $("portadaView").hidden = !isPortada;
  $("adminHeading").hidden = isDashboard;
  $("adminColumns").hidden = isDashboard || isPortada;
  $("newItem").hidden = isDashboard || isPortada || (tab === "orders" && !state.orders);
  $("newItem").textContent = { products: "Nuevo producto", orders: "Nuevo pedido" }[tab] || "Nuevo filamento";
  const fresh = (state.orders || []).filter(o => o.estado === "nuevo").length;
  $("ordersBadge").hidden = !fresh; $("ordersBadge").textContent = fresh;
  $("importPortada").hidden = tab !== "products" || !state.portada.length;
  $("importPortada").textContent = `Traer ${state.portada.length} productos antiguos como borrador`;
  $("sectionTitle").textContent = { dashboard: "Inicio", portada: "Portada", products: "Productos", colors: "Filamentos", orders: "Pedidos" }[tab];
  const published = products.filter(p => p.publicado).length, visible = colors.filter(c => c.activo).length;
  $("adminSummary").textContent = {
    dashboard: "",
    portada: `${portadaIds().length} productos en tu página de inicio`,
    products: `${published} de ${products.length} publicados`,
    colors: `${visible} de ${colors.length} se ven en la web`,
    orders: state.orders ? `${state.orders.filter(abierto).length} por atender` : "Falta un paso para activarlos",
  }[tab];
}

async function refreshData() {
  const data = await loadAdminData();
  state.products = data.products; state.colors = data.colors; state.orders = data.orders;
  state.portada = [];
  try {
    const response = await fetch("data/modelos.json", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const json = await response.json();
      state.portada = Array.isArray(json.modelos) ? json.modelos.filter(item => !data.products.some(p => p.id === item.id)) : [];
    }
  } catch { state.portada = []; }
  syncHeadingActions();
  renderList();
  renderPortada();
  renderDashboard();
}

async function refreshAccess() {
  if (state.recovery) return;
  try {
    if (!await checkAdmin()) {
      hideWorkspace(); $("loginView").hidden = false;
      if (navigator.onLine) message("Ingresa con el correo autorizado. La confirmación del correo es necesaria.");
      else message("Sin conexión. Necesitas internet para entrar y sincronizar el panel.", "error");
      return;
    }
    await refreshData();
    $("loginView").hidden = true; $("workspace").hidden = false; $("signOut").hidden = false; document.body.classList.add("is-in");
    if (Object.values(FORMS).every(id => $(id).hidden)) {
      selectTab(state.tab);
      applyShortcut();
    }
    message();
  } catch (error) {
    hideWorkspace(); $("loginView").hidden = false;
    message(!navigator.onLine ? "Sin conexión. Necesitas internet para entrar y sincronizar el panel." : error.message, "error");
  }
}

/* ---------- Dashboard ---------- */

function statCard({ label, value, detail, go }) {
  const card = node("button", "dash-stat"); card.type = "button";
  card.addEventListener("click", go);
  card.append(node("strong", "dash-stat-value", String(value)), node("span", "dash-stat-label", label), node("span", "dash-stat-detail", detail));
  return card;
}

function namesOf(list) {
  const names = list.slice(0, 4).map(c => c.nombre).join(", ");
  return list.length > 4 ? `${names} y ${list.length - 4} más` : names;
}

function barRow(name, count, max, detail) {
  const row = node("div", "dash-bar-row"), head = node("div", "dash-bar-head");
  head.append(node("strong", "", name), node("span", "dash-bar-count", String(count)));
  const track = node("div", "dash-bar-track"), fill = node("span", "dash-bar-fill");
  fill.style.width = `${Math.round((count / max) * 100)}%`;
  track.append(fill); row.append(head, track);
  if (detail) row.append(node("small", "admin-help", detail));
  return row;
}

function chevron() {
  const holder = document.createElement("template");
  holder.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  return holder.content.firstChild;
}

function renderDashboard() {
  const s = summarizeCatalog(state.products, state.colors);
  const go = (tab, filters) => () => selectTab(tab, filters);
  const orders = state.orders || [], open = orders.filter(abierto), fresh = orders.filter(o => o.estado === "nuevo"), urgent = pedidosUrgentes(orders);
  $("dashNewOrder").hidden = !state.orders;
  const hour = new Date().getHours();
  $("dashHola").textContent = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  $("dashHolaTexto").textContent = !state.orders ? "¿Qué hacemos hoy?" : open.length ? `Tienes ${open.length} ${open.length === 1 ? "pedido" : "pedidos"} por atender.` : "No hay pedidos por atender.";
  $("dashStats").replaceChildren(
    statCard({ label: "Pedidos por atender", value: open.length, detail: state.orders ? `${fresh.length} ${fresh.length === 1 ? "nuevo" : "nuevos"}` : "Falta activarlos", go: go("orders") }),
    statCard({ label: "Productos publicados", value: s.products.published, detail: `${s.products.drafts} en borrador`, go: go("products") }),
    statCard({ label: "Filamentos con stock", value: s.inStock, detail: `de ${s.colors.total} registrados`, go: go("colors") }),
    statCard({ label: "Agotados", value: s.outOfStock.length, detail: "no se ofrecen en la web", go: go("colors", { stock: "agotado" }) })
  );

  const alerts = [];
  const clients = list => list.slice(0, 4).map(o => o.cliente).join(", ") + (list.length > 4 ? ` y ${list.length - 4} más` : "");
  if (!state.orders) alerts.push({ tone: "warn", title: "Activa los pedidos", detail: "Falta ejecutar un SQL en Supabase.", go: go("orders") });
  if (fresh.length) alerts.push({ tone: "danger", title: `Pedidos nuevos (${fresh.length})`, detail: clients(fresh), go: go("orders", { estado: "nuevo" }) });
  if (urgent.length) alerts.push({ tone: "warn", title: `Se entregan pronto (${urgent.length})`, detail: clients(urgent), go: go("orders") });
  if (!s.clickerReady.length) alerts.push({ tone: "danger", title: "El clicker no tiene colores para ofrecer", detail: "Marca con «Hay» algún filamento PLA visible.", go: go("colors") });
  if (s.outOfStock.length) alerts.push({ tone: "danger", title: `Reponer agotados (${s.outOfStock.length})`, detail: namesOf(s.outOfStock), go: go("colors", { stock: "agotado" }) });
  if (s.lowStock.length) alerts.push({ tone: "warn", title: `Queda poco (${s.lowStock.length})`, detail: namesOf(s.lowStock), go: go("colors", { stock: "bajo" }) });
  if (s.pendingStock.length) alerts.push({ title: `Falta decir si hay stock (${s.pendingStock.length})`, detail: "Se marca con un toque en la lista.", go: go("colors", { stock: "por_confirmar" }) });
  if (s.products.withoutPrice) alerts.push({ title: `Productos sin precio (${s.products.withoutPrice})`, detail: "El cliente ve «Cotizar».", go: go("products", { status: "noprice" }) });
  if (s.products.drafts) alerts.push({ title: `Borradores sin publicar (${s.products.drafts})`, detail: "El cliente todavía no los ve.", go: go("products", { status: "draft" }) });
  if (alerts.length) {
    const list = node("ul", "dash-alerts");
    list.append(...alerts.map(item => {
      const li = document.createElement("li"), button = node("button", "dash-alert"); button.type = "button";
      button.append(node("i", `dash-dot is-${item.tone || "neutral"}`), node("strong", "", item.title), node("small", "", item.detail), chevron());
      button.addEventListener("click", item.go); li.append(button);
      return li;
    }));
    $("dashAlerts").replaceChildren(list);
  } else $("dashAlerts").replaceChildren(node("p", "admin-help", "Todo en orden. No hay nada pendiente."));

  $("dashClicker").replaceChildren(...(s.clickerReady.length ? s.clickerReady.map(color => {
    const chip = node("span", "dash-chip"), swatch = node("i", "dash-chip-swatch");
    if (HEX_COLOR.test(color.hex)) swatch.style.backgroundColor = color.hex;
    chip.append(swatch, document.createTextNode(color.nombre));
    return chip;
  }) : [node("p", "admin-help", "Ninguno por ahora.")]));

  const materials = Object.keys(s.byMaterial).filter(m => s.byMaterial[m]);
  const maxMaterial = Math.max(1, ...materials.map(m => s.byMaterial[m]));
  $("dashMaterials").replaceChildren(...(materials.length ? materials.map(m => {
    const c = s.byMaterialStock[m];
    return barRow(familyLabel(m), s.byMaterial[m], maxMaterial, `${c.en_stock} con stock, ${c.bajo} con poco, ${c.agotado} agotados`);
  }) : [node("p", "admin-help", "Todavía no hay filamentos.")]));

  const categories = Object.entries(s.byCategory).sort((a, b) => b[1] - a[1]);
  const maxCategory = Math.max(1, ...categories.map(([, count]) => count));
  $("dashCategories").replaceChildren(...(categories.length ? categories.map(([name, count]) => barRow(name, count, maxCategory))
    : [node("p", "admin-help", "Todavía no hay productos.")]));
}

/* ---------- Portada ---------- */

/** Mientras nadie elija, la página de inicio muestra los seis de siempre. */
function portadaIds() {
  const chosen = enPortada(state.products).map(p => p.id);
  return chosen.length ? chosen : PORTADA_INICIAL.filter(id => state.products.some(p => p.id === id));
}
let portadaBusy = false;
async function savePortada(ids, text, { undo = true } = {}) {
  if (portadaBusy) return;
  portadaBusy = true; $("portadaView").classList.add("is-busy");
  const before = portadaIds();
  try {
    const changes = cambiosPortada(state.products, ids);
    await Promise.all(changes.map(({ id, etiquetas }) => patchProduct(id, { etiquetas })));
    changes.forEach(({ id, etiquetas }) => { state.products.find(p => p.id === id).etiquetas = etiquetas; });
    toast(text, undo ? () => savePortada(before, "Cambio deshecho.", { undo: false }) : null);
  } catch (error) {
    toast(error.message);
    try { await refreshData(); } catch { /* queda lo que se veía */ }
  } finally { portadaBusy = false; $("portadaView").classList.remove("is-busy"); }
  syncHeadingActions(); renderPortada();
}
function portadaButton(label, path, onClick, disabled = false) {
  const button = node("button", "portada-boton"); button.type = "button"; button.disabled = disabled;
  button.setAttribute("aria-label", label); button.title = label;
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  button.addEventListener("click", onClick);
  return button;
}
function renderPortada() {
  const ids = portadaIds();
  $("portadaLista").replaceChildren(...ids.map((id, i) => {
    const item = state.products.find(p => p.id === id), box = node("li", "portada-item"), open = node("button", "portada-abrir"); open.type = "button";
    const photo = imagenPortada(item), frame = node("span", `portada-foto${photo && !photo.recorte ? " is-llena" : ""}`, photo ? null : item.emoji || "🎁");
    if (photo) { const image = document.createElement("img"); image.src = photo.src; image.alt = ""; image.loading = "lazy"; frame.append(image); }
    open.append(frame, node("strong", "", item.nombre));
    if (!item.publicado) open.append(node("small", "admin-tag", "Borrador: no se ve"));
    open.setAttribute("aria-label", `Editar ${item.nombre}`);
    open.addEventListener("click", () => { selectTab("products"); editItem(state.products.find(p => p.id === id)); });
    const move = step => async () => {
      const next = [...ids]; next.splice(i, 1); next.splice(i + step, 0, id);
      await savePortada(next, `${item.nombre} cambió de lugar.`);
      $("portadaLista").children[i + step]?.querySelector(`.portada-boton:nth-child(${step < 0 ? 1 : 2})`)?.focus();
    };
    const tools = node("div", "portada-mover");
    tools.append(portadaButton(`Mover ${item.nombre} antes`, "M15 5l-7 7 7 7", move(-1), i === 0),
      portadaButton(`Mover ${item.nombre} después`, "M9 5l7 7-7 7", move(1), i === ids.length - 1),
      portadaButton(`Quitar ${item.nombre} de la portada`, "M6 6l12 12M18 6L6 18", () => savePortada(ids.filter(x => x !== id), `${item.nombre} salió de la portada.`), ids.length < 2));
    box.append(open, tools);
    return box;
  }));
  const free = state.products.filter(p => p.publicado && !ids.includes(p.id)), full = ids.length >= MAX_PORTADA;
  $("portadaSumar").replaceChildren(new Option(full ? `Ya hay ${MAX_PORTADA}: quita uno primero` : "Elige un producto…", ""), ...(full ? [] : free.map(p => new Option(p.nombre, p.id))));
  $("portadaSumar").disabled = full || !free.length;
}
$("portadaSumar").addEventListener("change", () => {
  const item = state.products.find(p => p.id === $("portadaSumar").value);
  if (item) savePortada([...portadaIds(), item.id], `${item.nombre} ya está en la portada.`);
});

/* ---------- Lista y editor ---------- */

const QUICK_STOCK = [["en_stock", "Hay"], ["bajo", "Poco"], ["agotado", "Agotado"]];

function buildFilters() {
  const colors = state.tab === "colors", orders = state.tab === "orders";
  if (orders && !state.orders) { $("adminFilters").replaceChildren(); return; }
  const key = orders ? "estado" : colors ? "stock" : "status";
  const chipsData = orders ? [["abiertos", "Por atender"], ...ESTADOS, ["all", "Todos"]] : colors
    ? [["all", "Todos"], ...QUICK_STOCK, ["por_confirmar", "Sin confirmar"], ["clicker", "En el clicker"]]
    : [["all", "Todos"], ["published", "Publicados"], ["draft", "Borradores"], ["noprice", "Sin precio"]];
  const chips = node("div", "admin-filter-chips");
  chips.setAttribute("role", "group"); chips.setAttribute("aria-label", colors ? "Filtrar por stock" : "Filtrar por estado");
  chips.append(...chipsData.map(([value, text]) => {
    const chip = node("button", "admin-chip"); chip.type = "button";
    chip.dataset.filterValue = value;
    chip.append(document.createTextNode(text), node("span", "admin-chip-count", ""));
    chip.addEventListener("click", () => { state.filters[key] = value; renderList(); });
    return chip;
  }));
  if (orders) { $("adminFilters").replaceChildren(chips); return; }
  const selectKey = colors ? "material" : "category";
  const values = colors ? MATERIAL_FAMILIES.filter(family => state.colors.some(c => familyOf(materialOf(c)) === family))
    : [...new Set(state.products.map(p => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const select = document.createElement("select");
  select.setAttribute("aria-label", colors ? "Material" : "Categoría");
  select.append(...[["all", colors ? "Todos los materiales" : "Todas las categorías"], ...values.map(v => [v, colors ? familyLabel(v) : v])].map(([value, text]) => {
    const option = node("option", "", text); option.value = value; return option;
  }));
  if (!values.includes(state.filters[selectKey])) state.filters[selectKey] = "all";
  select.value = state.filters[selectKey];
  select.addEventListener("change", () => { state.filters[selectKey] = select.value; renderList(); });
  $("adminFilters").replaceChildren(chips, ...(values.length > 1 ? [select] : []));
}

function updateFilterPressed() {
  const colors = state.tab === "colors", orders = state.tab === "orders";
  const active = state.filters[orders ? "estado" : colors ? "stock" : "status"];
  const counts = orders ? contarPedidos(state.orders || []) : colors ? countColorRows(state.colors).stock : countProductRows(state.products);
  $("adminFilters").querySelectorAll(".admin-chip").forEach(chip => {
    const value = chip.dataset.filterValue, count = counts[value] ?? 0;
    chip.setAttribute("aria-pressed", String(active === value));
    chip.querySelector(".admin-chip-count").textContent = String(count);
    chip.hidden = !count && value !== "all" && value !== "abiertos" && value !== active;
  });
}

let toastTimer = 0, toastAction = null;
/** Aviso con un botón opcional: «Deshacer» o lo que se indique. */
function toast(text, action = null, label = "Deshacer") {
  clearTimeout(toastTimer); toastAction = action;
  $("adminToast").hidden = true; void $("adminToast").offsetWidth;
  $("toastText").textContent = text; $("toastUndo").textContent = label; $("toastUndo").hidden = !action; $("adminToast").hidden = false;
  toastTimer = setTimeout(() => { $("adminToast").hidden = true; toastAction = null; }, action ? 7000 : 4500);
}

/** Guarda un solo campo desde la lista y ofrece deshacerlo. */
async function quickSave(kind, id, fields, text, { canUndo = true } = {}) {
  const color = kind === "color", order = kind === "order";
  const list = () => order ? state.orders : color ? state.colors : state.products;
  const item = list().find(entry => entry.id === id); if (!item) return;
  const before = Object.fromEntries(Object.keys(fields).map(key => [key, item[key]]));
  const controls = [...$("adminList").querySelectorAll("[data-quick]")].filter(el => el.dataset.quick.startsWith(`${id}|`));
  const focused = document.activeElement?.dataset?.quick;
  controls.forEach(el => { el.disabled = true; });
  try {
    await (order ? patchOrder : color ? patchColor : patchProduct)(id, fields);
    const current = list().find(entry => entry.id === id);
    if (current) Object.assign(current, fields);
    if (state.selected?.id === id) {
      if (order) $("orderStatusField").value = current.estado; else if (color) setStock(stockOf(current)); else $("productPublished").checked = !!current.publicado;
    }
    toast(text, canUndo ? () => quickSave(kind, id, before, "Cambio deshecho.", { canUndo: false }) : null);
  } catch (error) { toast(error.message); }
  syncHeadingActions(); renderList(); renderDashboard();
  if (focused) [...$("adminList").querySelectorAll("[data-quick]")].find(el => el.dataset.quick === focused)?.focus({ preventScroll: true });
}

function colorItem(item) {
  const box = node("div", "admin-item"), button = node("button", "admin-row"); button.type = "button";
  const icon = node("span", "admin-row-icon is-color");
  if (HEX_COLOR.test(item.hex)) icon.style.backgroundColor = item.hex;
  const copy = node("span", "admin-row-copy");
  copy.append(node("strong", "", item.nombre), node("small", "", [materialOf(item), item.marca?.trim(), item.hex].filter(Boolean).join(" · ")));
  button.append(icon, copy);
  if (!item.activo) button.append(node("span", "admin-tag", "Oculto"));
  button.addEventListener("click", () => editItem(item));
  const stock = node("div", "admin-segment quick-stock");
  stock.setAttribute("role", "group"); stock.setAttribute("aria-label", `Stock de ${item.nombre}`);
  stock.append(...QUICK_STOCK.map(([value, text]) => {
    const option = node("button", "", text); option.type = "button";
    option.dataset.quick = `${item.id}|${value}`; option.dataset.stock = value;
    option.setAttribute("aria-pressed", String(stockOf(item) === value));
    option.addEventListener("click", () => {
      if (stockOf(item) !== value) quickSave("color", item.id, { stock: value }, `${item.nombre}: ${text.toLowerCase()}.`);
    });
    return option;
  }));
  box.append(button, stock);
  return box;
}

function productItem(item) {
  const box = node("div", "admin-item admin-item-product"), button = node("button", "admin-row"); button.type = "button";
  const icon = node("span", "admin-row-icon", item.imagen && validMediaUrl(item.imagen) ? null : item.emoji || "🎁");
  if (item.imagen && validMediaUrl(item.imagen)) {
    const image = document.createElement("img"); image.src = item.imagen; image.alt = ""; image.loading = "lazy"; image.decoding = "async";
    image.addEventListener("error", () => { icon.textContent = item.emoji || "🎁"; }, { once: true });
    icon.append(image);
  }
  const copy = node("span", "admin-row-copy");
  const price = item.precio_pen == null ? "Cotizar" : `${item.precio_desde ? "Desde " : ""}S/ ${Number(item.precio_pen).toFixed(2)}`;
  copy.append(node("strong", "", item.nombre), node("small", "", `${price} · ${item.categoria}`));
  button.append(icon, copy);
  button.addEventListener("click", () => editItem(item));
  const toggle = node("button", "admin-switch"); toggle.type = "button";
  toggle.dataset.quick = `${item.id}|publicado`;
  toggle.setAttribute("role", "switch"); toggle.setAttribute("aria-checked", String(!!item.publicado));
  toggle.setAttribute("aria-label", `Publicar ${item.nombre}`);
  toggle.append(node("i", ""), node("span", "", item.publicado ? "Publicado" : "Borrador"));
  toggle.addEventListener("click", () => quickSave("product", item.id, { publicado: !item.publicado },
    item.publicado ? `${item.nombre} ya no se ve en el catálogo.` : `${item.nombre} está publicado.`));
  box.append(button, toggle);
  return box;
}

function renderList() {
  if (state.tab === "dashboard" || state.tab === "portada") return;
  const colors = state.tab === "colors", orders = state.tab === "orders", query = $("adminSearch").value;
  document.querySelector(".admin-search").hidden = orders && !state.orders;
  if (orders && !state.orders) {
    $("adminCount").textContent = "";
    $("adminList").replaceChildren(node("p", "admin-help", "Para recibir pedidos aquí, ejecuta una vez ACTIVAR_PEDIDOS.sql en el SQL Editor de Supabase y recarga el panel. Mientras tanto, los pedidos de la web te llegan por WhatsApp."));
    return;
  }
  const all = orders ? state.orders : colors ? state.colors : state.products;
  const filtered = (orders ? filtrarPedidos : colors ? filterColorRows : filterProductRows)(all, { ...state.filters, query });
  $("adminList").dataset.kind = state.tab;
  $("adminList").replaceChildren(...filtered.map(item => {
    const element = orders ? orderItem(item, { onOpen: () => editItem(item),
      onStatus: (estado, label) => quickSave("order", item.id, { estado }, `${item.cliente}: ${label.toLowerCase()}.`) }) : colors ? colorItem(item) : productItem(item);
    if (state.selected?.id === item.id) {
      element.classList.add("is-selected"); element.querySelector(".admin-row").setAttribute("aria-current", "true");
    }
    if (state.saved === item.id) element.classList.add("is-saved");
    return element;
  }));
  const filtering = filtered.length !== all.length;
  $("adminCount").textContent = filtering ? `${filtered.length} de ${all.length}` : `${all.length} en total`;
  if (!filtered.length) {
    $("adminList").append(node("p", "admin-help", all.length ? orders && !query && state.filters.estado === "abiertos" ? "No tienes pedidos por atender." : "Nada coincide con la búsqueda o el filtro." : "Aún no hay nada aquí. Crea el primero con el botón de arriba."));
    if (all.length) {
      const clear = node("button", "admin-secondary", "Ver todos"); clear.type = "button";
      clear.addEventListener("click", () => { state.filters = { ...NO_FILTERS, estado: "all" }; $("adminSearch").value = ""; buildFilters(); renderList(); });
      $("adminList").append(clear);
    }
  }
  updateFilterPressed();
}

let listScroll = 0;
history.scrollRestoration = "manual"; // al cerrar el editor la lista vuelve a su lugar, no al que recuerda el navegador
function canLeave() {
  if (state.dirty && !confirm("Tienes cambios sin guardar. ¿Salir sin guardarlos?")) return false;
  state.dirty = false; return true;
}

function resetEditor() {
  state.selected = null; state.dirty = false;
  for (const id of Object.values(FORMS)) $(id).hidden = true;
  setEditing(false);
}

function showList() {
  resetEditor(); renderList();
  window.scrollTo(0, listScroll);
  if (!state.saved) return;
  const row = $("adminList").querySelector(".is-saved"); state.saved = null;
  if (!row) return;
  const { top, bottom } = row.getBoundingClientRect();
  if (top < 0 || bottom > innerHeight - 90) row.scrollIntoView({ block: "center" });
  row.querySelector(".admin-row").focus({ preventScroll: true });
}

/** El botón «atrás» del teléfono o del navegador también cierra el editor. */
function leaveEditor() {
  if (state.editorHistory) history.back();
  else if (canLeave()) showList();
}
window.addEventListener("popstate", () => {
  if (!state.editorHistory) return;
  if (!canLeave()) { history.pushState({ adminEditor: true }, ""); return; }
  state.editorHistory = false; showList();
});
window.addEventListener("beforeunload", event => { if (state.dirty) event.preventDefault(); });

function selectTab(tab, filters = {}) {
  if (!canLeave()) return;
  state.tab = tab;
  state.filters = { ...NO_FILTERS, ...filters };
  $("adminSearch").value = "";
  resetEditor();
  for (const id of Object.values(FORMS)) clearFieldErrors($(id));
  for (const id of ["productStatus", "colorStatus", "orderStatus"]) showFormStatus(id);
  for (const [id, value] of [["dashboardTab", "dashboard"], ["productsTab", "products"], ["colorsTab", "colors"], ["ordersTab", "orders"], ["portadaTab", "portada"]]) {
    if (tab === value) $(id).setAttribute("aria-current", "page"); else $(id).removeAttribute("aria-current");
  }
  syncHeadingActions(); window.scrollTo(0, 0);
  if (tab === "dashboard") { renderDashboard(); return; }
  if (tab === "portada") { renderPortada(); return; }
  $("adminSearchLabel").textContent = { colors: "Buscar filamento", orders: "Buscar pedido" }[tab] || "Buscar producto";
  $("adminSearch").placeholder = { colors: "Buscar por color, marca o HEX", orders: "Buscar por cliente o código" }[tab] || "Buscar por nombre o categoría";
  buildFilters(); renderList();
}

function renderColorChoices(selected = []) {
  $("productColors").replaceChildren(...state.colors.map(color => {
    const label = node("label", "admin-color-choice");
    const input = document.createElement("input"); input.type = "checkbox"; input.value = color.id;
    input.checked = selected.includes(color.id);
    const swatch = node("span", "admin-swatch");
    if (HEX_COLOR.test(color.hex)) swatch.style.backgroundColor = color.hex;
    const name = node("span", "", color.nombre);
    name.append(node("small", "", [materialOf(color), STOCK_LABELS[stockOf(color)], color.activo ? "" : "Oculto"].filter(Boolean).join(" · ")));
    label.append(input, swatch, name);
    return label;
  }));
  if (!state.colors.length) $("productColors").append(node("p", "admin-help", "Primero registra colores en «Filamentos»."));
  updateColorCount();
}
function updateColorCount() {
  const count = $("productColors").querySelectorAll("input:checked").length;
  $("productColorCount").textContent = count ? `(${count})` : "(ninguno)";
}

function previewImage() {
  const value = $("productImage").value.trim();
  $("productImagePreview").replaceChildren();
  if (!value || !validMediaUrl(value)) return;
  const image = document.createElement("img"); image.src = value; image.alt = "Vista de la imagen del producto";
  $("productImagePreview").append(image);
}

function updateColorSample(hex) {
  if (!HEX_COLOR.test(hex)) return;
  $("colorSample").style.backgroundColor = hex;
  $("colorPicker").value = hex; $("colorHex").value = hex.toUpperCase();
}

/** Color leído de la foto o del selector: en un filamento nuevo también propone nombre y emoji. */
function applyHex(hex) {
  updateColorSample(hex);
  if (!state.isNew || !HEX_COLOR.test(hex)) return;
  const suggestion = suggestName(hex);
  if (state.autoEmoji) setValue("colorEmoji", suggestion.emoji);
  if (state.autoName) {
    setValue("colorName", suggestion.nombre);
    if (state.autoId) setValue("colorId", freeColorId(suggestion.nombre));
  }
}
function freeColorId(name) {
  const base = slug(name); let id = base;
  for (let n = 2; state.colors.some(c => c.id === id); n++) id = `${base.slice(0, 85)}-${n}`;
  return id;
}

function editItem(item = null) {
  if (!canLeave()) return;
  $("adminToast").hidden = true;
  if (!$("adminColumns").classList.contains("is-editing")) listScroll = window.scrollY;
  state.autoName = !item; state.autoEmoji = !item;
  state.selected = item; state.isNew = !item; state.autoId = !item;
  const product = state.tab === "products", order = state.tab === "orders";
  const form = $(FORMS[state.tab]);
  clearFieldErrors(form); showFormStatus(form.id.replace("Form", "Status"));
  for (const id of Object.values(FORMS)) $(id).hidden = id !== form.id;
  $("editorTitle").textContent = item?.nombre || item?.cliente || $("newItem").textContent;
  form.querySelectorAll("details").forEach(el => el.removeAttribute("open"));
  if (order) fillOrder(item, state.products);
  else if (product) {
    $("productForm").reset();
    for (const [field, key] of [["Name","nombre"],["Id","id"],["Category","categoria"],["Line","linea"],
      ["Family","familia"],["Type","piece"],["Description","descripcion"],["Options","personalizable"],
      ["Price","precio_pen"],["Image","imagen"],["ImageType","tipo_imagen"],["Order","orden"]]) setValue("product" + field, item?.[key]);
    if (!item) {
      setValue("productLine", "Vicunia Personas"); setValue("productFamily", "Regalos personalizados");
      setValue("productType", "regalo"); setValue("productImageType", "Foto de muestra");
      setValue("productOrder", Math.max(-1, ...state.products.map(p=>p.orden)) + 1);
    }
    setValue("productEmoji", item?.emoji || "🎁");
    setValue("productDestination", item ? designHref(item) || "" : "");
    setValue("productTags", sinMarcas(item?.etiquetas).join(", "));
    $("productPriceFrom").checked = !!item?.precio_desde;
    $("productPublished").checked = !!item?.publicado;
    $("productPortada").checked = !!item && portadaIds().includes(item.id);
    $("productId").disabled = !!item;
    renderColorChoices(item?.color_ids || []); previewImage();
  } else {
    $("colorForm").reset();
    setValue("colorName", item?.nombre); setValue("colorId", item?.id); setValue("colorEmoji", item?.emoji || "🎨");
    setValue("colorAvailability", item?.disponibilidad || "por_confirmar"); setValue("colorFinish", item?.acabado || "mate");
    setValue("colorOrder", item?.orden ?? Math.max(-1, ...state.colors.map(c=>c.orden)) + 1);
    setMaterial(item ? materialOf(item) : "PLA");
    $("deleteColor").hidden = !item;
    setBrand(item ? item.marca || "" : recentBrands()[0] || "");
    setStock(item ? stockOf(item) : "en_stock");
    setValue("colorStockNote", item?.stock_nota || "");
    $("colorBase").checked = !!item?.en_base; $("colorActive").checked = item?.activo ?? true;
    $("colorId").disabled = !!item; updateColorSample(item?.hex || "#B9A7FC");
  }
  setEditing(true);
  renderList();
  if (!state.editorHistory) { history.pushState({ adminEditor: true }, ""); state.editorHistory = true; }
  document.querySelector(".admin-editor").scrollTop = 0;
  // En celular no se abre el teclado solo: primero se ve el formulario completo.
  (narrowScreen() ? $("editorBack") : $(order ? "orderClient" : product ? "productName" : "colorName")).focus({ preventScroll: true });
}

/** Al guardar se cierra el editor, se avisa y la fila guardada queda resaltada en la lista. */
function afterSave(item, text, wasNew = false) {
  state.dirty = false; state.saved = item.id; buildFilters();
  toast(text, wasNew ? () => editItem() : null, "Crear otro");
  leaveEditor();
}

const colorLab = setupColorLab({ getColors: () => state.colors, onUse: hex => { applyHex(hex); state.dirty = true; } });

/* ---------- Sesión ---------- */

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault(); $("loginSubmit").disabled = true;
  try {
    const email = $("loginEmail").value.trim(); const password = $("loginPassword").value;
    if (state.signup) {
      if (password.length < 10) throw new Error("Usa una contraseña de al menos diez caracteres.");
      const { error } = await adminClient.auth.signUp({ email, password,
        options: { emailRedirectTo: new URL("admin", location.href).href } });
      if (error) throw error;
      $("loginPassword").value = "";
      message("Revisa tu correo y confirma tu acceso. Después podrás entrar con tu contraseña.", "success");
    } else {
      const { error } = await adminClient.auth.signInWithPassword({ email, password });
      if (error) throw new Error("No se pudo ingresar. Revisa el correo, la contraseña y la confirmación de tu cuenta.");
      $("loginPassword").value = ""; await refreshAccess();
    }
  } catch (error) { message(error.message, "error"); }
  finally { $("loginSubmit").disabled = false; }
});

$("toggleSignup").addEventListener("click", () => {
  state.signup = !state.signup;
  $("loginTitle").textContent = state.signup ? "Crea tu acceso" : "Entra a tu panel";
  $("loginSubmit").textContent = state.signup ? "Crear acceso" : "Entrar al panel";
  $("toggleSignup").textContent = state.signup ? "Ya tengo acceso" : "Crear acceso";
  $("loginPassword").autocomplete = state.signup ? "new-password" : "current-password";
  $("loginPassword").minLength = state.signup ? 10 : 1;
});

$("resetPassword").addEventListener("click", async () => {
  if (!$("loginEmail").reportValidity()) return;
  $("resetPassword").disabled = true;
  try {
    const { error } = await adminClient.auth.resetPasswordForEmail($("loginEmail").value.trim(),
      { redirectTo: new URL("admin", location.href).href });
    if (error) throw new Error("No se pudo enviar la recuperación. Inténtalo de nuevo más tarde.");
    message("Si el correo tiene acceso, recibirás un enlace para recuperar la contraseña.", "success");
  } catch (error) { message(error.message, "error"); }
  finally { $("resetPassword").disabled = false; }
});

$("recoveryForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = event.submitter; button.disabled = true;
  try {
    const { error } = await adminClient.auth.updateUser({ password: $("newPassword").value });
    if (error) throw new Error("No se pudo cambiar la contraseña. Solicita un nuevo enlace de recuperación.");
    $("newPassword").value = ""; state.recovery = false; $("recoveryView").hidden = true;
    await refreshAccess(); message("Contraseña actualizada.", "success");
  } catch (error) { message(error.message, "error"); }
  finally { button.disabled = false; }
});

$("signOut").addEventListener("click", async () => {
  const { error } = await adminClient.auth.signOut({ scope: "local" });
  if (error) { message("No se pudo cerrar la sesión. Inténtalo otra vez.", "error"); return; }
  hideWorkspace(); $("loginView").hidden = false; message("Sesión cerrada.");
});

/* ---------- Navegación y acciones ---------- */

$("dashboardTab").addEventListener("click", () => selectTab("dashboard"));
$("productsTab").addEventListener("click", () => selectTab("products"));
$("colorsTab").addEventListener("click", () => selectTab("colors"));
$("ordersTab").addEventListener("click", () => selectTab("orders"));
$("portadaTab").addEventListener("click", () => selectTab("portada"));
$("editorFondo").addEventListener("click", leaveEditor);
document.addEventListener("keydown", event => { if (event.key === "Escape" && document.body.classList.contains("is-editor-open") && !document.querySelector("dialog[open]")) leaveEditor(); });
$("dashNewOrder").addEventListener("click", () => { selectTab("orders"); editItem(); });
$("dashNewProduct").addEventListener("click", () => { selectTab("products"); editItem(); });
$("dashPhoto").addEventListener("click", () => { selectTab("colors"); editItem(); colorLab.open(); });
$("colorMaterial").addEventListener("change", () => {
  const select = $("colorMaterial");
  if (select.value !== MORE_MATERIALS) { setMaterial(select.value); return; }
  select.value = select.dataset.value; typeFamily = familyOf(select.value);
  $("typeNew").value = ""; showFormStatus("typeStatus"); renderTypes(); $("typeDialog").showModal();
});
$("colorBrand").addEventListener("input", markBrand);
$("typeForm").addEventListener("submit", event => {
  event.preventDefault();
  const type = composeMaterial(typeFamily, $("typeNew").value, state.colors);
  if (!type || type.length > MATERIAL_MAX) { showFormStatus("typeStatus", type ? "Usa un nombre más corto." : "Escribe el nombre del tipo.", "error"); $("typeNew").focus(); return; }
  pickType(type);
});
$("typeCancel").addEventListener("click", () => $("typeDialog").close());
$("deleteColor").addEventListener("click", () => {
  const color = state.selected; if (!color) return;
  const used = state.products.filter(p => (p.color_ids || []).includes(color.id)).length;
  $("deleteTitle").textContent = `¿Borrar «${color.nombre}» para siempre?`;
  $("deleteText").textContent = `No se puede deshacer.${used ? ` También dejará de ofrecerse en ${used} ${used === 1 ? "producto" : "productos"}.` : ""}`;
  $("deleteSwatch").style.backgroundColor = HEX_COLOR.test(color.hex) ? color.hex : "";
  showFormStatus("deleteStatus"); $("deleteHide").hidden = !color.activo;
  $("deleteDialog").dataset.kind = "color"; $("deleteSwatch").hidden = false;
  $("deleteDialog").dataset.id = color.id; $("deleteDialog").showModal();
});
$("deleteOrder").addEventListener("click", () => {
  const order = state.selected; if (!order) return;
  $("deleteTitle").textContent = `¿Borrar el pedido de ${order.cliente} para siempre?`;
  $("deleteText").textContent = "Se borran también sus datos de contacto. No se puede deshacer. Si solo no se hará, márcalo como «Cancelado».";
  $("deleteSwatch").hidden = $("deleteHide").hidden = true; showFormStatus("deleteStatus");
  $("deleteDialog").dataset.kind = "order"; $("deleteDialog").dataset.id = order.id; $("deleteDialog").showModal();
});
$("deleteCancel").addEventListener("click", () => $("deleteDialog").close());
$("deleteHide").addEventListener("click", async () => {
  const id = $("deleteDialog").dataset.id; $("deleteDialog").close();
  await quickSave("color", id, { activo: false }, "Filamento oculto en la web.");
  if (state.selected?.id === id) $("colorActive").checked = !!state.colors.find(c => c.id === id)?.activo;
});
$("deleteConfirm").addEventListener("click", async () => {
  if ($("deleteDialog").dataset.kind === "order") {
    const orderId = $("deleteDialog").dataset.id; $("deleteConfirm").disabled = true; showFormStatus("deleteStatus");
    try {
      await deleteOrder(orderId);
      state.orders = state.orders.filter(o => o.id !== orderId); state.dirty = false; $("deleteDialog").close();
      syncHeadingActions(); buildFilters(); leaveEditor(); toast("El pedido se borró.");
    } catch (error) { showFormStatus("deleteStatus", error.message, "error"); }
    finally { $("deleteConfirm").disabled = false; }
    return;
  }
  const id = $("deleteDialog").dataset.id, color = state.colors.find(c => c.id === id); if (!color) return;
  $("deleteConfirm").disabled = true; showFormStatus("deleteStatus");
  try {
    await deleteColor(id);
    state.colors = state.colors.filter(c => c.id !== id);
    state.products.forEach(p => { p.color_ids = (p.color_ids || []).filter(colorId => colorId !== id); });
    state.dirty = false; $("deleteDialog").close();
    syncHeadingActions(); buildFilters(); leaveEditor(); toast(`${color.nombre} se borró.`);
  } catch (error) { showFormStatus("deleteStatus", error.message, "error"); }
  finally { $("deleteConfirm").disabled = false; }
});
$("colorPhoto").addEventListener("click", () => colorLab.open(state.selected?.id));
$("toastUndo").addEventListener("click", () => { const action = toastAction; $("adminToast").hidden = true; toastAction = null; action?.(); });
$("productColors").addEventListener("change", updateColorCount);
$("adminSearch").addEventListener("input", renderList);
$("newItem").addEventListener("click", () => editItem());
$("editorBack").addEventListener("click", leaveEditor);
$("importPortada").addEventListener("click", async () => {
  $("importPortada").disabled = true;
  try {
    const order = Math.max(-1, ...state.products.map(p=>p.orden)) + 1;
    const imported = await importProducts(state.portada.map((item,index)=>portadaDraft(item,order+index)));
    await refreshData(); message(`${imported} productos importados como borrador. Revísalos antes de publicarlos.`, "success");
  } catch (error) { message(error.message, "error"); }
  finally { $("importPortada").disabled = false; }
});
for (const prefix of ["product", "color"]) {
  $(prefix + "Id").addEventListener("input", () => { state.autoId = false; });
  $(prefix + "Name").addEventListener("input", () => {
    if (state.isNew && state.autoId) setValue(prefix + "Id", prefix === "color" ? freeColorId($("colorName").value) : slug($("productName").value));
  });
}
$("productImage").addEventListener("change", previewImage);
$("colorName").addEventListener("input", () => { state.autoName = !$("colorName").value; });
$("colorEmoji").addEventListener("input", () => { state.autoEmoji = false; });
$("colorPicker").addEventListener("input", () => applyHex($("colorPicker").value));
$("colorHex").addEventListener("input", () => {
  const typed = $("colorHex").value.trim();
  applyHex(/^[0-9a-f]{6}$/i.test(typed) ? `#${typed}` : typed);
});
let filePreview = null;
$("productImageFile").addEventListener("change", () => {
  if (filePreview) URL.revokeObjectURL(filePreview);
  filePreview = null; const file = $("productImageFile").files[0];
  if (!file) { previewImage(); return; }
  filePreview = URL.createObjectURL(file);
  const image = document.createElement("img"); image.src = filePreview; image.alt = "Foto elegida";
  $("productImagePreview").replaceChildren(image);
});

for (const form of Object.values(FORMS).map($)) form.addEventListener("input", event => {
  state.dirty = true;
  const input = event.target; if (input.getAttribute("aria-invalid") !== "true") return;
  input.removeAttribute("aria-invalid");
  const described = input.getAttribute("aria-describedby");
  if (described) $(described)?.remove();
  input.removeAttribute("aria-describedby");
});

$("productForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = document.querySelector("#productForm .admin-save"), label = button.textContent; if (button.disabled) return;
  button.disabled = true; button.textContent = "Guardando…";
  clearFieldErrors($("productForm")); showFormStatus("productStatus");
  try {
    const price = parseOptionalPrice($("productPrice").value);
    let image = $("productImage").value.trim() || null;
    const file = $("productImageFile").files[0];
    const product = validateProduct({ id: $("productId").value.trim(), nombre: $("productName").value.trim(),
      emoji: $("productEmoji").value.trim() || "🎁", categoria: $("productCategory").value.trim(),
      linea: $("productLine").value, familia: $("productFamily").value, piece: $("productType").value,
      descripcion: $("productDescription").value.trim(), personalizable: $("productOptions").value.trim(),
      precio_pen: price, precio_desde: price !== null && $("productPriceFrom").checked,
      imagen: image, tipo_imagen: $("productImageType").value, orden: Number($("productOrder").value),
      publicado: $("productPublished").checked, url_destino: $("productDestination").value || null,
      etiquetas: $("productTags").value.split(",").map(t=>t.trim()).filter(Boolean),
      color_ids: [...$("productColors").querySelectorAll("input:checked")].map(input=>input.value) });
    if (file) {
      image = await uploadProductImage(file); product.imagen = image;
      setValue("productImage", image); $("productImageFile").value = "";
      product.width = null; product.height = null;
    }
    if (!product.imagen) product.tipo_imagen = "Por encargo";
    const wasNew = state.isNew, front = portadaIds(), wantsFront = $("productPortada").checked, wasFront = front.includes(product.id);
    if (wantsFront && !wasFront && front.length >= MAX_PORTADA) throw new Error(`La portada admite ${MAX_PORTADA} productos. Quita uno en «Portada» o desmarca la casilla.`);
    if (!wantsFront && wasFront && front.length < 2) throw new Error("La portada necesita al menos un producto. Agrega otro antes de quitar este.");
    const mark = posicionPortada(state.selected) >= 0 ? state.selected.etiquetas.filter(tag => !sinMarcas([tag]).length) : [];
    product.etiquetas = [...sinMarcas(product.etiquetas), ...mark];
    await saveProduct(product, wasNew); await refreshData();
    if (wantsFront !== wasFront) {
      const ids = wantsFront ? [...front, product.id] : front.filter(id => id !== product.id);
      await Promise.all(cambiosPortada(state.products, ids).map(({ id, etiquetas }) => patchProduct(id, { etiquetas }))); await refreshData();
    }
    afterSave(product, product.publicado ? `${product.nombre} se guardó y ya está en tu web.` : `${product.nombre} se guardó como borrador.`, wasNew);
  } catch (error) {
    const fieldId = productFieldFor(error.message);
    if (fieldId) fieldError(fieldId, error.message);
    showFormStatus("productStatus", error.message, "error");
  }
  finally { button.disabled = false; button.textContent = label; }
});

$("colorForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = document.querySelector("#colorForm .admin-save"), label = button.textContent; if (button.disabled) return;
  button.disabled = true; button.textContent = "Guardando…";
  clearFieldErrors($("colorForm")); showFormStatus("colorStatus");
  try {
    if (!$("colorName").value.trim()) throw new Error("Escribe el nombre del color.");
    const color = validateColor({ id: $("colorId").value.trim(), nombre: $("colorName").value.trim(),
      emoji: $("colorEmoji").value.trim(), hex: $("colorHex").value.trim(), acabado: $("colorFinish").value,
      disponibilidad: $("colorAvailability").value, en_base: $("colorBase").checked,
      activo: $("colorActive").checked, orden: Number($("colorOrder").value),
      material: $("colorMaterial").dataset.value, marca: normalizeBrand($("colorBrand").value, knownBrands()),
      stock: $("colorForm").elements.colorStock.value, stock_nota: $("colorStockNote").value });
    const wasNew = state.isNew;
    await saveColor(color, wasNew); rememberBrand(color.marca); await refreshData();
    afterSave(color, `${color.nombre} se guardó.`, wasNew);
  } catch (error) {
    const fieldId = colorFieldFor(error.message);
    if (fieldId) fieldError(fieldId, error.message);
    showFormStatus("colorStatus", error.message, "error");
  }
  finally { button.disabled = false; button.textContent = label; }
});

setupOrderForm(() => { state.dirty = true; });
$("orderForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = document.querySelector("#orderForm .admin-save"), label = button.textContent; if (button.disabled) return;
  button.disabled = true; button.textContent = "Guardando…";
  clearFieldErrors($("orderForm")); showFormStatus("orderStatus");
  try {
    const order = readOrder();
    const wasNew = state.isNew;
    await saveOrder(order, wasNew); state.orders = await loadOrders();
    syncHeadingActions(); renderDashboard();
    afterSave(order, `El pedido de ${order.cliente} se guardó.`, wasNew);
  } catch (error) {
    const fieldId = orderFieldFor(error.message);
    if (fieldId) fieldError(fieldId, error.message);
    showFormStatus("orderStatus", error.message, "error");
  }
  finally { button.disabled = false; button.textContent = label; }
});

/** Trae pedidos nuevos sin interrumpir lo que se está editando. */
async function refreshOrders() {
  if (document.hidden || $("workspace").hidden || !state.orders || !navigator.onLine || !$("orderForm").hidden || $("adminList").contains(document.activeElement)) return;
  try {
    const known = new Set(state.orders.map(o => o.id)), orders = await loadOrders();
    if (!orders || !$("orderForm").hidden || $("workspace").hidden || JSON.stringify(orders) === JSON.stringify(state.orders)) return;
    state.orders = orders; syncHeadingActions();
    if (state.tab === "dashboard") renderDashboard();
    if (state.tab === "orders") renderList();
    const fresh = orders.filter(o => !known.has(o.id) && o.origen === "web");
    if (fresh.length) toast(fresh.length === 1 ? `Pedido nuevo de ${fresh[0].cliente}.` : `${fresh.length} pedidos nuevos.`);
  } catch { /* se reintenta en el siguiente ciclo */ }
}
setInterval(refreshOrders, 60000);
document.addEventListener("visibilitychange", refreshOrders);

registerAdminServiceWorker();
setupInstallButton($("installApp"));
setupConnectionBanner($("offlineBanner"));

adminClient.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    state.recovery = true; hideWorkspace(); $("loginView").hidden = true;
    $("recoveryView").hidden = false; message("Elige tu nueva contraseña.");
  } else if (event === "SIGNED_OUT") {
    hideWorkspace(); $("loginView").hidden = false;
  } else if (event === "SIGNED_IN" && $("workspace").hidden && !state.recovery) {
    setTimeout(refreshAccess, 0);
  }
});
refreshAccess();
