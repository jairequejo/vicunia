import { adminClient, checkAdmin, loadAdminData, saveProduct, saveColor, patchProduct, patchColor, deleteColor, uploadProductImage, importProducts } from "./admin-api.js?v=3";
import { CATEGORIES, designHref } from "./catalog-utils.js?v=1";
import { FAMILIES, PRODUCT_TYPES, slug, parseOptionalPrice, validateProduct, validateColor, validMediaUrl, HEX_COLOR, portadaDraft } from "./admin-validation.js?v=4";
import { STOCK_LABELS, MATERIAL_MAX, FAMILIES as MATERIAL_FAMILIES, BASE_MATERIALS, familyLabel, familyOf, typesOf, composeMaterial, brandsOf, normalizeBrand, materialOf, normalizeMaterial, stockOf } from "./filament-data.js?v=3";
import { summarizeCatalog, filterColorRows, countColorRows, filterProductRows, countProductRows } from "./admin-dashboard.js?v=5";
import { suggestName } from "./color-lab.js?v=1";
import { setupColorLab } from "./color-lab-ui.js?v=1";
import { registerAdminServiceWorker, setupInstallButton, setupConnectionBanner } from "./admin-pwa.js?v=1";

const $ = (id) => document.getElementById(id);
const state = { products: [], colors: [], portada: [], tab: "dashboard", selected: null, isNew: false, signup: false, recovery: false, autoId: true,
  autoName: false, autoEmoji: false, dirty: false, editorHistory: false, filters: {} };
const NO_FILTERS = { material: "all", stock: "all", status: "all", category: "all" };
state.filters = { ...NO_FILTERS };
const narrowScreen = () => window.matchMedia("(max-width: 850px)").matches;

const shortcut = (() => {
  const params = new URLSearchParams(location.search);
  if (params.get("accion") === "nuevo-producto") return "nuevo-producto";
  if (params.get("tab") === "colores") return "colores";
  if (params.get("tab") === "productos") return "productos";
  return null;
})();
let shortcutPending = !!shortcut;

function applyShortcut() {
  if (!shortcutPending) return;
  shortcutPending = false;
  if (shortcut === "colores") selectTab("colors");
  else if (shortcut === "productos") selectTab("products");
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
  if (/precio/i.test(text)) return "productPrice";
  if (/código/i.test(text)) return "productId";
  if (/familia|tipo de producto/i.test(text)) return "productFamily";
  if (/imagen/i.test(text)) return "productImage";
  if (/posición/i.test(text)) return "productOrder";
  if (/Completa los datos/i.test(text)) return ["productName", "productCategory", "productDescription", "productOptions"].find(id => !$(id).value.trim());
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
  $("workspace").classList.toggle("is-editor-open", open);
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
  $("workspace").hidden = true; $("signOut").hidden = true;
  state.products = []; state.colors = []; state.selected = null;
  setEditing(false);
  $("adminList").replaceChildren(); $("productForm").reset(); $("colorForm").reset();
  clearFieldErrors($("productForm")); clearFieldErrors($("colorForm"));
  showFormStatus("productStatus"); showFormStatus("colorStatus");
}

function syncHeadingActions() {
  const { tab, products, colors } = state;
  const isDashboard = tab === "dashboard";
  $("dashboardView").hidden = !isDashboard;
  $("adminColumns").hidden = isDashboard;
  $("newItem").hidden = isDashboard;
  $("newItem").textContent = tab === "products" ? "Nuevo producto" : "Nuevo filamento";
  $("importPortada").hidden = tab !== "products" || !state.portada.length;
  $("importPortada").textContent = `Importar ${state.portada.length} borradores de la portada`;
  $("sectionTitle").textContent = { dashboard: "Inicio", products: "Productos", colors: "Filamentos" }[tab];
  const published = products.filter(p => p.publicado).length, visible = colors.filter(c => c.activo).length;
  $("adminSummary").textContent = {
    dashboard: "Así está tu taller hoy.",
    products: `${published} de ${products.length} publicados`,
    colors: `${visible} de ${colors.length} se ven en la web`,
  }[tab];
}

async function refreshData() {
  const data = await loadAdminData();
  state.products = data.products; state.colors = data.colors;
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
    $("loginView").hidden = true; $("workspace").hidden = false; $("signOut").hidden = false;
    if ($("productForm").hidden && $("colorForm").hidden) {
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
  $("dashStats").replaceChildren(
    statCard({ label: "Productos publicados", value: s.products.published, detail: `${s.products.drafts} en borrador`, go: go("products") }),
    statCard({ label: "Filamentos con stock", value: s.inStock, detail: `de ${s.colors.total} registrados`, go: go("colors") }),
    statCard({ label: "Por acabarse", value: s.lowStock.length, detail: "marcados con poco", go: go("colors", { stock: "bajo" }) }),
    statCard({ label: "Agotados", value: s.outOfStock.length, detail: "no se ofrecen en la web", go: go("colors", { stock: "agotado" }) })
  );

  const alerts = [];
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

/* ---------- Lista y editor ---------- */

const QUICK_STOCK = [["en_stock", "Hay"], ["bajo", "Poco"], ["agotado", "Agotado"]];

function buildFilters() {
  const colors = state.tab === "colors";
  const key = colors ? "stock" : "status";
  const chipsData = colors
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
  const colors = state.tab === "colors";
  const active = state.filters[colors ? "stock" : "status"];
  const counts = colors ? countColorRows(state.colors).stock : countProductRows(state.products);
  $("adminFilters").querySelectorAll(".admin-chip").forEach(chip => {
    const value = chip.dataset.filterValue, count = counts[value] ?? 0;
    chip.setAttribute("aria-pressed", String(active === value));
    chip.querySelector(".admin-chip-count").textContent = String(count);
    chip.hidden = !count && value !== "all" && value !== active;
  });
}

let toastTimer = 0, toastUndo = null;
function toast(text, undo = null) {
  clearTimeout(toastTimer); toastUndo = undo;
  $("toastText").textContent = text; $("toastUndo").hidden = !undo; $("adminToast").hidden = false;
  toastTimer = setTimeout(() => { $("adminToast").hidden = true; toastUndo = null; }, undo ? 7000 : 4000);
}

/** Guarda un solo campo desde la lista y ofrece deshacerlo. */
async function quickSave(kind, id, fields, text, { canUndo = true } = {}) {
  const color = kind === "color";
  const list = () => color ? state.colors : state.products;
  const item = list().find(entry => entry.id === id); if (!item) return;
  const before = Object.fromEntries(Object.keys(fields).map(key => [key, item[key]]));
  const controls = [...$("adminList").querySelectorAll("[data-quick]")].filter(el => el.dataset.quick.startsWith(`${id}|`));
  const focused = document.activeElement?.dataset?.quick;
  controls.forEach(el => { el.disabled = true; });
  try {
    await (color ? patchColor : patchProduct)(id, fields);
    const current = list().find(entry => entry.id === id);
    if (current) Object.assign(current, fields);
    if (state.selected?.id === id) {
      if (color) setStock(stockOf(current)); else $("productPublished").checked = !!current.publicado;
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
  if (state.tab === "dashboard") return;
  const colors = state.tab === "colors", query = $("adminSearch").value;
  const all = colors ? state.colors : state.products;
  const filtered = (colors ? filterColorRows : filterProductRows)(all, { ...state.filters, query });
  $("adminList").replaceChildren(...filtered.map(item => {
    const element = colors ? colorItem(item) : productItem(item);
    if (state.selected?.id === item.id) {
      element.classList.add("is-selected"); element.querySelector(".admin-row").setAttribute("aria-current", "true");
    }
    return element;
  }));
  const filtering = filtered.length !== all.length;
  $("adminCount").textContent = filtering ? `${filtered.length} de ${all.length}` : `${all.length} en total`;
  if (!filtered.length) {
    $("adminList").append(node("p", "admin-help", all.length ? "Nada coincide con la búsqueda o el filtro." : "Aún no hay nada aquí. Crea el primero con el botón de arriba."));
    if (all.length) {
      const clear = node("button", "admin-secondary", "Ver todos"); clear.type = "button";
      clear.addEventListener("click", () => { state.filters = { ...NO_FILTERS }; $("adminSearch").value = ""; buildFilters(); renderList(); });
      $("adminList").append(clear);
    }
  }
  updateFilterPressed();
}

let listScroll = 0;
function canLeave() {
  if (state.dirty && !confirm("Tienes cambios sin guardar. ¿Salir sin guardarlos?")) return false;
  state.dirty = false; return true;
}

function resetEditor() {
  state.selected = null; state.dirty = false;
  $("productForm").hidden = true; $("colorForm").hidden = true; $("editorHint").hidden = false;
  $("editorTitle").textContent = state.tab === "products" ? "Elige un producto" : "Elige un filamento";
  setEditing(false);
}

function showList() {
  resetEditor(); renderList();
  if (narrowScreen()) window.scrollTo(0, listScroll);
}

/** En celular, el botón «atrás» del teléfono también vuelve a la lista. */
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
  clearFieldErrors($("productForm")); clearFieldErrors($("colorForm"));
  showFormStatus("productStatus"); showFormStatus("colorStatus");
  for (const [id, value] of [["dashboardTab", "dashboard"], ["productsTab", "products"], ["colorsTab", "colors"]]) {
    if (tab === value) $(id).setAttribute("aria-current", "page"); else $(id).removeAttribute("aria-current");
  }
  syncHeadingActions(); window.scrollTo(0, 0);
  if (tab === "dashboard") { renderDashboard(); return; }
  $("adminSearchLabel").textContent = tab === "colors" ? "Buscar filamento" : "Buscar producto";
  $("adminSearch").placeholder = tab === "colors" ? "Buscar por color, marca o HEX" : "Buscar por nombre o categoría";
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
  if (!$("adminColumns").classList.contains("is-editing")) listScroll = window.scrollY;
  state.autoName = !item; state.autoEmoji = !item;
  state.selected = item; state.isNew = !item; state.autoId = !item;
  $("editorHint").hidden = true;
  const product = state.tab === "products";
  const form = $(product ? "productForm" : "colorForm");
  clearFieldErrors(form); showFormStatus(product ? "productStatus" : "colorStatus");
  $("productForm").hidden = !product; $("colorForm").hidden = product;
  $("editorTitle").textContent = item?.nombre || (product ? "Nuevo producto" : "Nuevo filamento");
  form.querySelectorAll("details").forEach(el => el.removeAttribute("open"));
  if (product) {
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
    setValue("productTags", (item?.etiquetas || []).join(", "));
    $("productPriceFrom").checked = !!item?.precio_desde;
    $("productPublished").checked = !!item?.publicado;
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
  if (narrowScreen()) {
    if (!state.editorHistory) { history.pushState({ adminEditor: true }, ""); state.editorHistory = true; }
    window.scrollTo(0, 0); $("editorBack").focus({ preventScroll: true });
  } else {
    document.querySelector(".admin-editor").scrollTop = 0;
    $(product ? "productName" : "colorName").focus({ preventScroll: true });
  }
}

/** Tras guardar: en celular vuelve a la lista; en escritorio sigue en el editor. */
function afterSave(statusId, item, text) {
  state.dirty = false; buildFilters();
  if (narrowScreen()) { toast(text); leaveEditor(); return; }
  editItem(item); showFormStatus(statusId, text, "success");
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
  $("loginTitle").textContent = state.signup ? "Crea tu acceso al estudio" : "Bienvenido a tu estudio";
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
  $("deleteDialog").dataset.id = color.id; $("deleteDialog").showModal();
});
$("deleteCancel").addEventListener("click", () => $("deleteDialog").close());
$("deleteHide").addEventListener("click", async () => {
  const id = $("deleteDialog").dataset.id; $("deleteDialog").close();
  await quickSave("color", id, { activo: false }, "Filamento oculto en la web.");
  if (state.selected?.id === id) $("colorActive").checked = !!state.colors.find(c => c.id === id)?.activo;
});
$("deleteConfirm").addEventListener("click", async () => {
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
$("toastUndo").addEventListener("click", () => { const undo = toastUndo; $("adminToast").hidden = true; toastUndo = null; undo?.(); });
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

for (const form of [$("productForm"), $("colorForm")]) form.addEventListener("input", event => {
  state.dirty = true;
  const input = event.target; if (input.getAttribute("aria-invalid") !== "true") return;
  input.removeAttribute("aria-invalid");
  const described = input.getAttribute("aria-describedby");
  if (described) $(described)?.remove();
  input.removeAttribute("aria-describedby");
});

$("productForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = event.submitter; button.disabled = true;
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
    await saveProduct(product, state.isNew); await refreshData();
    afterSave("productStatus", state.products.find(item=>item.id === product.id),
      product.publicado ? "Producto guardado y publicado." : "Producto guardado como borrador.");
  } catch (error) {
    const fieldId = productFieldFor(error.message);
    if (fieldId) fieldError(fieldId, error.message);
    showFormStatus("productStatus", error.message, "error");
  }
  finally { button.disabled = false; }
});

$("colorForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = event.submitter; button.disabled = true;
  clearFieldErrors($("colorForm")); showFormStatus("colorStatus");
  try {
    const color = validateColor({ id: $("colorId").value.trim(), nombre: $("colorName").value.trim(),
      emoji: $("colorEmoji").value.trim(), hex: $("colorHex").value.trim(), acabado: $("colorFinish").value,
      disponibilidad: $("colorAvailability").value, en_base: $("colorBase").checked,
      activo: $("colorActive").checked, orden: Number($("colorOrder").value),
      material: $("colorMaterial").dataset.value, marca: normalizeBrand($("colorBrand").value, knownBrands()),
      stock: $("colorForm").elements.colorStock.value, stock_nota: $("colorStockNote").value });
    await saveColor(color, state.isNew); rememberBrand(color.marca); await refreshData();
    afterSave("colorStatus", state.colors.find(item=>item.id === color.id), `${color.nombre} guardado.`);
  } catch (error) {
    const fieldId = colorFieldFor(error.message);
    if (fieldId) fieldError(fieldId, error.message);
    showFormStatus("colorStatus", error.message, "error");
  }
  finally { button.disabled = false; }
});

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
