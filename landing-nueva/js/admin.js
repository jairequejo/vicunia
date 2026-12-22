import { adminClient, checkAdmin, loadAdminData, saveProduct, saveColor, uploadProductImage, importProducts } from "./admin-api.js?v=1";
import { CATEGORIES, designHref } from "./catalog-utils.js?v=1";
import { FAMILIES, PRODUCT_TYPES, slug, parseOptionalPrice, validateProduct, validateColor, validMediaUrl, HEX_COLOR, portadaDraft } from "./admin-validation.js?v=1";

const $ = (id) => document.getElementById(id);
const state = { products: [], colors: [], portada: [], tab: "products", selected: null, isNew: false, signup: false, recovery: false, autoId: true };
const availability = { disponible: "Disponible", por_confirmar: "Por confirmar", agotado: "Agotado" };

function message(text, tone = "info") { $("adminMessage").textContent = text; $("adminMessage").dataset.tone = tone; }
function node(tag, className, text) {
  const element = document.createElement(tag); element.className = className;
  if (text != null) element.textContent = text;
  return element;
}
function setValue(id, value) { $(id).value = value ?? ""; }
function options(id, values) { $(id).replaceChildren(...values.map(value => { const o = node("option", "", value); o.value = value; return o; })); }
options("productFamily", FAMILIES); options("productType", PRODUCT_TYPES); options("categoryOptions", CATEGORIES);

function hideWorkspace() {
  $("workspace").hidden = true; $("signOut").hidden = true;
  state.products = []; state.colors = []; state.selected = null;
  $("adminList").replaceChildren(); $("productForm").reset(); $("colorForm").reset();
}

async function refreshData() {
  const data = await loadAdminData();
  state.products = data.products; state.colors = data.colors;
  state.portada = [];
  try {
    const response = await fetch("data/modelos.json", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const json = await response.json();
      state.portada = Array.isArray(json.modelos) ? json.modelos.filter(item=>!data.products.some(p=>p.id===item.id)) : [];
    }
  } catch { state.portada = []; }
  $("importPortada").hidden = !state.portada.length;
  $("importPortada").textContent = `Importar ${state.portada.length} borradores`;
  $("adminSummary").textContent = `${data.products.length} productos · ${data.products.filter(p=>p.publicado).length} publicados · ${data.colors.length} colores`;
  renderList();
}

async function refreshAccess() {
  if (state.recovery) return;
  try {
    if (!await checkAdmin()) {
      hideWorkspace(); $("loginView").hidden = false;
      message("Ingresa con el correo autorizado. La confirmación del correo es necesaria.");
      return;
    }
    await refreshData();
    $("loginView").hidden = true; $("workspace").hidden = false; $("signOut").hidden = false;
    message("Tu estudio está listo. Los cambios guardados se reflejan en el catálogo.", "success");
  } catch (error) {
    hideWorkspace(); $("loginView").hidden = false; message(error.message, "error");
  }
}

function renderList() {
  const search = $("adminSearch").value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const items = state.tab === "products" ? state.products : state.colors;
  const filtered = items.filter(item => `${item.nombre} ${item.categoria || ""} ${item.id}`
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(search));
  $("adminList").replaceChildren(...filtered.map(item => {
    const button = node("button", "admin-row"); button.type = "button";
    button.setAttribute("aria-label", `Editar ${item.nombre}`);
    button.setAttribute("aria-pressed", String(state.selected?.id === item.id));
    const icon = node("span", "admin-row-icon", item.emoji || "🎁");
    if (state.tab === "colors" && HEX_COLOR.test(item.hex)) icon.style.backgroundColor = item.hex;
    const copy = node("span", "admin-row-copy");
    copy.append(node("strong", "", item.nombre), node("small", "", state.tab === "products" ?
      `${item.categoria} · ${item.precio_pen == null ? "Cotizar" : "S/ " + Number(item.precio_pen).toFixed(2)}` : `${item.hex} · ${availability[item.disponibilidad]}`));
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
  $("productsTab").setAttribute("aria-pressed", String(tab === "products"));
  $("colorsTab").setAttribute("aria-pressed", String(tab === "colors"));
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
    label.append(input, swatch, node("span", "", `${color.emoji} ${color.nombre} · ${availability[color.disponibilidad]}${color.activo ? "" : " · oculto"}`));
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
    $("colorBase").checked = !!item?.en_base; $("colorActive").checked = item?.activo ?? true;
    $("colorId").disabled = !!item; updateColorSample(item?.hex || "#B9A7FC");
  }
  renderList(); $(product ? "productName" : "colorName").focus();
}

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
$("productsTab").addEventListener("click", () => selectTab("products"));
$("colorsTab").addEventListener("click", () => selectTab("colors"));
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
      activo: $("colorActive").checked, orden: Number($("colorOrder").value) });
    await saveColor(color, state.isNew); await refreshData();
    editItem(state.colors.find(item=>item.id === color.id)); message("Color guardado en tu carta.", "success");
  } catch (error) { message(error.message, "error"); }
  finally { button.disabled = false; }
});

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
