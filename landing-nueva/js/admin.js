import { adminClient, checkAdmin, loadAdminData, saveProduct, saveColor, uploadProductImage, importProducts } from "./admin-api.js?v=1";
import { CATEGORIES, designHref } from "./catalog-utils.js?v=1";
import { FAMILIES, PRODUCT_TYPES, slug, parseOptionalPrice, validateProduct, validateColor, validMediaUrl, HEX_COLOR, portadaDraft } from "./admin-validation.js?v=2";
import { MATERIALS, STOCK_STATES, STOCK_LABELS, AVAILABILITY_LABELS, materialOf, stockOf } from "./filament-data.js?v=1";
import { summarizeCatalog, stockTone } from "./admin-dashboard.js?v=1";
import { registerAdminServiceWorker, setupInstallButton, setupConnectionBanner } from "./admin-pwa.js?v=1";

const $ = (id) => document.getElementById(id);
const state = { products: [], colors: [], portada: [], tab: "dashboard", selected: null, isNew: false, signup: false, recovery: false, autoId: true };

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

function message(text, tone = "info") { $("adminMessage").textContent = text; $("adminMessage").dataset.tone = tone; }
function node(tag, className, text) {
  const element = document.createElement(tag); element.className = className;
  if (text != null) element.textContent = text;
  return element;
}
function setValue(id, value) { $(id).value = value ?? ""; }
function options(id, values) { $(id).replaceChildren(...values.map(value => { const o = node("option", "", value); o.value = value; return o; })); }
options("productFamily", FAMILIES); options("productType", PRODUCT_TYPES); options("categoryOptions", CATEGORIES); options("colorMaterial", MATERIALS);

function hideWorkspace() {
  $("workspace").hidden = true; $("signOut").hidden = true;
  state.products = []; state.colors = []; state.selected = null;
  $("adminList").replaceChildren(); $("productForm").reset(); $("colorForm").reset();
}

function syncHeadingActions() {
  const isDashboard = state.tab === "dashboard";
  $("dashboardView").hidden = !isDashboard;
  $("adminColumns").hidden = isDashboard;
  $("newItem").hidden = isDashboard;
  $("importPortada").hidden = isDashboard || state.tab !== "products" || !state.portada.length;
  $("importPortada").textContent = `Importar ${state.portada.length} borradores`;
  $("adminSummary").textContent = `${state.products.length} productos · ${state.products.filter(p=>p.publicado).length} publicados · ${state.colors.length} colores`;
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
    message("Tu estudio está listo. Los cambios guardados se reflejan en el catálogo.", "success");
  } catch (error) {
    hideWorkspace(); $("loginView").hidden = false;
    message(!navigator.onLine ? "Sin conexión. Necesitas internet para entrar y sincronizar el panel." : error.message, "error");
  }
}

/* ---------- Dashboard ---------- */

function statCard({ label, value, detail, note, tab }) {
  const card = node("button", "dash-stat"); card.type = "button";
  if (tab) card.addEventListener("click", () => selectTab(tab));
  card.append(node("span", "dash-stat-label", label), node("strong", "dash-stat-value", String(value)),
    node("span", "dash-stat-detail", detail));
  if (note) card.append(node("span", "dash-stat-note", note));
  return card;
}

function namesOf(list) { return list.map(c => `${c.emoji || "🎨"} ${c.nombre}`).join(", "); }

function renderDashboard() {
  const s = summarizeCatalog(state.products, state.colors);
  $("dashStats").replaceChildren(
    statCard({ label: "Productos", value: s.products.total, detail: `${s.products.published} publicados · ${s.products.drafts} borradores`, note: `${s.products.withoutPrice} sin precio`, tab: "products" }),
    statCard({ label: "Colores", value: s.colors.total, detail: `${s.colors.active} en carta · ${s.colors.hidden} ocultos`, note: `${s.withoutBrand.length} sin marca registrada`, tab: "colors" }),
    statCard({ label: "Filamentos en stock", value: s.inStock, detail: `${s.byStock.en_stock} en stock · ${s.byStock.bajo} poco stock`, note: `${s.byStock.agotado} agotados · ${s.byStock.por_confirmar} por confirmar`, tab: "colors" }),
    statCard({ label: "Clicker PLA", value: s.clickerReady.length, detail: "colores listos para clickers", note: s.nonPla.length ? `${s.nonPla.length} no PLA no aparecen en clickers` : "Todos los activos son PLA", tab: "colors" })
  );

  const maxMaterial = Math.max(1, ...MATERIALS.map(m => s.byMaterial[m]));
  $("dashMaterials").replaceChildren(...MATERIALS.map(m => {
    const row = node("div", "dash-bar-row");
    const head = node("div", "dash-bar-head");
    head.append(node("strong", "", m), node("span", "dash-bar-count", String(s.byMaterial[m])));
    const track = node("div", "dash-bar-track");
    const fill = node("span", `dash-bar-fill mat-${m.toLowerCase()}`);
    if (!s.byMaterial[m]) fill.classList.add("is-empty");
    fill.style.width = `${Math.round((s.byMaterial[m] / maxMaterial) * 100)}%`;
    track.append(fill);
    const counts = s.byMaterialStock[m];
    row.append(head, track, node("small", "dash-bar-detail",
      `${counts.en_stock} en stock · ${counts.bajo} poco · ${counts.agotado} agotado · ${counts.por_confirmar} por confirmar`));
    return row;
  }));

  const totalColors = Math.max(1, s.colors.total);
  $("dashStock").replaceChildren(...STOCK_STATES.map(key => {
    const row = node("div", "dash-stock-row");
    const tone = stockTone(key);
    row.append(node("span", `dash-dot tone-${tone}`), node("strong", "", STOCK_LABELS[key]), node("span", "dash-stock-count", String(s.byStock[key])));
    const track = node("div", "dash-bar-track");
    const fill = node("span", `dash-bar-fill tone-${tone}`);
    if (!s.byStock[key]) fill.classList.add("is-empty");
    fill.style.width = `${Math.round((s.byStock[key] / totalColors) * 100)}%`;
    track.append(fill); row.append(track);
    return row;
  }));

  const alerts = [];
  if (!s.clickerReady.length) alerts.push({ tone: "danger", title: "Sin colores listos para clicker", detail: "Marca un color activo como PLA, con stock y disponibilidad pública." });
  if (s.outOfStock.length) alerts.push({ tone: "danger", title: `Agotados (${s.outOfStock.length})`, detail: namesOf(s.outOfStock) });
  if (s.lowStock.length) alerts.push({ tone: "warn", title: `Poco stock (${s.lowStock.length})`, detail: namesOf(s.lowStock) });
  if (s.pendingStock.length) alerts.push({ tone: "neutral", title: `Stock por confirmar (${s.pendingStock.length})`, detail: "Actualiza el stock en «Colores y filamentos»." });
  if (s.nonPla.length) alerts.push({ tone: "neutral", title: `Colores no PLA activos (${s.nonPla.length})`, detail: `${namesOf(s.nonPla)} · No aparecen en clickers.` });
  if (s.withoutBrand.length) alerts.push({ tone: "neutral", title: `Sin marca registrada (${s.withoutBrand.length})`, detail: "Añade la marca del filamento para llevar tu control del taller." });
  if (s.products.withoutPrice) alerts.push({ tone: "neutral", title: `Productos sin precio (${s.products.withoutPrice})`, detail: "Se muestran como «Cotizar» hasta que definas un importe." });
  if (alerts.length) {
    const list = node("ul", "dash-alerts");
    list.append(...alerts.map(item => {
      const li = node("li", `dash-alert is-${item.tone}`);
      li.append(node("strong", "", item.title), node("span", "", item.detail));
      return li;
    }));
    $("dashAlerts").replaceChildren(list);
  } else {
    $("dashAlerts").replaceChildren(node("p", "admin-help", "Todo en orden: no hay alertas de stock."));
  }

  if (s.clickerReady.length) {
    $("dashClicker").replaceChildren(...s.clickerReady.map(color => {
      const chip = node("span", "dash-chip");
      const swatch = node("i", "dash-chip-swatch");
      if (HEX_COLOR.test(color.hex)) swatch.style.backgroundColor = color.hex;
      chip.append(swatch, document.createTextNode(`${color.emoji || "🎨"} ${color.nombre}`));
      return chip;
    }));
  } else {
    $("dashClicker").replaceChildren(node("p", "admin-help", "Aún no hay colores PLA listos para clickers."));
  }

  const categories = Object.entries(s.byCategory).sort((a, b) => b[1] - a[1]);
  const maxCategory = Math.max(1, ...categories.map(([, count]) => count));
  if (categories.length) {
    $("dashCategories").replaceChildren(...categories.map(([name, count]) => {
      const row = node("div", "dash-bar-row");
      const head = node("div", "dash-bar-head");
      head.append(node("strong", "", name), node("span", "dash-bar-count", String(count)));
      const track = node("div", "dash-bar-track");
      const fill = node("span", "dash-bar-fill");
      fill.style.width = `${Math.round((count / maxCategory) * 100)}%`;
      track.append(fill); row.append(head, track);
      return row;
    }));
  } else {
    $("dashCategories").replaceChildren(node("p", "admin-help", "Todavía no hay productos en el catálogo."));
  }
}

/* ---------- Lista y editor ---------- */

function renderList() {
  const search = $("adminSearch").value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const items = state.tab === "products" ? state.products : state.colors;
  const filtered = items.filter(item => {
    const haystack = state.tab === "products"
      ? `${item.nombre} ${item.categoria || ""} ${item.id} ${(item.etiquetas || []).join(" ")}`
      : `${item.nombre} ${item.id} ${item.hex} ${materialOf(item)} ${item.marca || ""} ${STOCK_LABELS[stockOf(item)]} ${AVAILABILITY_LABELS[item.disponibilidad] || ""}`;
    return haystack.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(search);
  });
  $("adminList").replaceChildren(...filtered.map(item => {
    const button = node("button", "admin-row"); button.type = "button";
    button.setAttribute("aria-label", `Editar ${item.nombre}`);
    button.setAttribute("aria-pressed", String(state.selected?.id === item.id));
    const icon = node("span", "admin-row-icon", item.emoji || "🎁");
    if (state.tab === "colors" && HEX_COLOR.test(item.hex)) icon.style.backgroundColor = item.hex;
    const copy = node("span", "admin-row-copy");
    if (state.tab === "products") {
      copy.append(node("strong", "", item.nombre), node("small", "",
        `${item.categoria} · ${item.precio_pen == null ? "Cotizar" : "S/ " + Number(item.precio_pen).toFixed(2)}`));
    } else {
      const brand = item.marca?.trim() ? ` · ${item.marca.trim()}` : "";
      copy.append(node("strong", "", item.nombre), node("small", "",
        `${materialOf(item)} · ${STOCK_LABELS[stockOf(item)]}${brand} · ${item.hex}`));
    }
    const status = node("span", "admin-row-state", state.tab === "products" ?
      (item.publicado ? "Publicado" : "Borrador") : (item.activo ? "En carta" : "Oculto"));
    button.append(icon, copy, status);
    button.addEventListener("click", () => editItem(item)); return button;
  }));
  if (!filtered.length) $("adminList").append(node("p", "admin-help", "No hay resultados. Puedes crear una opción nueva."));
}

function selectTab(tab) {
  state.tab = tab; state.selected = null;
  $("adminSearch").value = ""; $("productForm").hidden = true; $("colorForm").hidden = true;
  $("dashboardTab").setAttribute("aria-pressed", String(tab === "dashboard"));
  $("productsTab").setAttribute("aria-pressed", String(tab === "products"));
  $("colorsTab").setAttribute("aria-pressed", String(tab === "colors"));
  $("adminSearch").placeholder = tab === "colors" ? "Buscar por color, material, marca o stock…" : "Buscar por nombre o categoría…";
  syncHeadingActions();
  if (tab === "dashboard") { renderDashboard(); return; }
  $("libraryTitle").textContent = tab === "products" ? "Tus productos" : "Tu carta de colores";
  $("editorTitle").textContent = tab === "products" ? "Elige un producto" : "Elige un color";
  $("newItem").textContent = tab === "products" ? "Nuevo producto" : "Nuevo color";
  $("editorHint").hidden = false; renderList();
}

function renderColorChoices(selected = []) {
  $("productColors").replaceChildren(...state.colors.map(color => {
    const label = node("label", "admin-color-choice");
    const input = document.createElement("input"); input.type = "checkbox"; input.value = color.id;
    input.checked = selected.includes(color.id);
    const swatch = node("span", "admin-swatch");
    if (HEX_COLOR.test(color.hex)) swatch.style.backgroundColor = color.hex;
    const stock = STOCK_LABELS[stockOf(color)];
    const publicState = AVAILABILITY_LABELS[color.disponibilidad] || "Por confirmar";
    label.append(input, swatch, node("span", "",
      `${color.emoji} ${color.nombre} · ${materialOf(color)} · ${stock} · ${publicState}${color.activo ? "" : " · oculto"}`));
    return label;
  }));
  if (!state.colors.length) $("productColors").append(node("p", "admin-help", "Añade los colores en la carta antes de asignarlos."));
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

function editItem(item = null) {
  state.selected = item; state.isNew = !item; state.autoId = !item;
  $("editorHint").hidden = true;
  const product = state.tab === "products";
  $("productForm").hidden = !product; $("colorForm").hidden = product;
  $("editorKicker").textContent = product ? "Editar producto" : "Carta de colores";
  $("editorTitle").textContent = item?.nombre || (product ? "Nuevo producto" : "Nuevo color");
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
    setValue("colorMaterial", item ? materialOf(item) : "PLA");
    setValue("colorBrand", item?.marca || "");
    setValue("colorStock", item ? stockOf(item) : "por_confirmar");
    setValue("colorStockNote", item?.stock_nota || "");
    $("colorBase").checked = !!item?.en_base; $("colorActive").checked = item?.activo ?? true;
    $("colorId").disabled = !!item; updateColorSample(item?.hex || "#B9A7FC");
  }
  renderList(); $(product ? "productName" : "colorName").focus();
}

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
$("dashNewColor").addEventListener("click", () => { selectTab("colors"); editItem(); });
$("adminSearch").addEventListener("input", renderList);
$("newItem").addEventListener("click", () => editItem());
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
    if (state.isNew && state.autoId) setValue(prefix + "Id", slug($(prefix + "Name").value));
  });
}
$("productImage").addEventListener("change", previewImage);
$("colorPicker").addEventListener("input", () => updateColorSample($("colorPicker").value));
$("colorHex").addEventListener("input", () => updateColorSample($("colorHex").value));

$("productForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = event.submitter; button.disabled = true;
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
    editItem(state.products.find(item=>item.id === product.id));
    message(product.publicado ? "Producto guardado y publicado." : "Producto guardado como borrador.", "success");
  } catch (error) { message(error.message, "error"); }
  finally { button.disabled = false; }
});

$("colorForm").addEventListener("submit", async event => {
  event.preventDefault(); const button = event.submitter; button.disabled = true;
  try {
    const color = validateColor({ id: $("colorId").value.trim(), nombre: $("colorName").value.trim(),
      emoji: $("colorEmoji").value.trim(), hex: $("colorHex").value.trim(), acabado: $("colorFinish").value,
      disponibilidad: $("colorAvailability").value, en_base: $("colorBase").checked,
      activo: $("colorActive").checked, orden: Number($("colorOrder").value),
      material: $("colorMaterial").value, marca: $("colorBrand").value,
      stock: $("colorStock").value, stock_nota: $("colorStockNote").value });
    await saveColor(color, state.isNew); await refreshData();
    editItem(state.colors.find(item=>item.id === color.id)); message("Color y filamento guardados en tu carta.", "success");
  } catch (error) { message(error.message, "error"); }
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
