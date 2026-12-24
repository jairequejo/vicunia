/** «Mi pedido»: junta varios diseños y los envía en un solo mensaje de WhatsApp. */
import { catalogConfig } from "./catalog-config.js?v=1";
import { WHATSAPP, MAX_ITEMS, agregarItem, limpiarItem, cantidadDe, totalPiezas, nuevoCodigo, validarContacto, mensajePedido, hoyLocal } from "./pedido-datos.js?v=1";

const CART = "vicunia.pedido.v1", PENDING = "vicunia.pedido.porGuardar.v1";
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const read = (key) => { try { const value = JSON.parse(localStorage.getItem(key)); return Array.isArray(value) ? value : []; } catch { return []; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin almacenamiento, dura mientras la página esté abierta */ } };

let items = read(CART).reduce((list, item) => agregarItem(list, item || {}), []);
const root = document.createElement("div");
root.innerHTML = `
<button class="pedido-abrir" id="pedidoAbrir" type="button" hidden>Mi pedido <b id="pedidoCuenta">0</b></button>
<dialog class="pedido" id="pedidoDialogo" aria-labelledby="pedidoTitulo">
  <div class="pedido-cabeza"><h2 id="pedidoTitulo" tabindex="-1">Mi pedido</h2><button class="pedido-cerrar" id="pedidoCerrar" type="button" aria-label="Cerrar mi pedido"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
  <div id="pedidoArmar">
    <p class="pedido-aviso" id="pedidoAviso" role="status" hidden></p>
    <ul class="pedido-lista" id="pedidoLista"></ul>
    <p class="pedido-mas">Agregar más: <a href="clicker">clicker</a> <a href="personalizar?tipo=llavero">nombre 3D</a> <a href="catalogo">catálogo</a></p>
    <form id="pedidoForm" novalidate>
      <h3>¿Quién hace el pedido?</h3>
      <div class="pedido-par">
        <label>Tu nombre<input id="pedidoCliente" maxlength="80" autocomplete="name" required></label>
        <label>Tu WhatsApp<input id="pedidoTelefono" type="tel" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="9XX XXX XXX" required></label>
      </div>
      <label>¿Para cuándo? (opcional)<input id="pedidoFecha" type="date"></label>
      <label>Algo más que debamos saber (opcional)<textarea id="pedidoNota" rows="2" maxlength="600"></textarea></label>
      <p class="pedido-letra">Aún no pagas nada: por WhatsApp confirmamos precio y fecha. Usamos tu nombre y número solo para atender este pedido.</p>
      <button class="pedido-boton" type="submit">Enviar pedido por WhatsApp</button>
    </form>
  </div>
  <div id="pedidoListo" hidden>
    <p class="pedido-codigo">Pedido <strong id="pedidoCodigo"></strong></p>
    <p>Falta un paso: envía el mensaje que se abrió en WhatsApp. Así recibimos tu pedido y te respondemos por ahí.</p>
    <a class="pedido-boton" id="pedidoWhatsapp" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
    <button class="pedido-boton is-claro" id="pedidoSeguir" type="button">Seguir viendo</button>
  </div>
</dialog>`;
document.body.append(root);
const $ = (id) => root.querySelector(`#${id}`);
const dialog = $("pedidoDialogo");
const FIELDS = { cliente: "pedidoCliente", telefono: "pedidoTelefono", fecha: "pedidoFecha" };

const ink = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#222446" : "#FFFFFF"; };
function itemHtml(item, i) {
  const visual = item.imagen ? `<img src="${esc(item.imagen)}" alt="" width="72" height="72" loading="lazy">`
    : item.teclas?.length ? `<span class="pedido-teclas" aria-hidden="true">${item.teclas.map(([letra, hex]) => `<b style="background:${hex};color:${ink(hex)}">${esc(letra)}</b>`).join("")}</span>` : "";
  return `<li data-i="${i}">${visual}<div class="pedido-texto"><strong>${esc(item.producto)}</strong>
    ${item.editable ? `<label>Nombre o texto (opcional)<input data-campo="nombre" maxlength="60" value="${esc(item.nombre)}"></label>` : item.nombre ? `<span>${esc(item.nombre)}</span>` : ""}
    ${item.detalle ? `<small>${esc(item.detalle)}</small>` : ""}</div>
    <div class="pedido-cantidad" role="group" aria-label="Cantidad de ${esc(item.producto)}"><button type="button" data-paso="-1" aria-label="Quitar uno"${item.cantidad < 2 ? " disabled" : ""}>−</button><input data-campo="cantidad" inputmode="numeric" maxlength="4" value="${item.cantidad}" aria-label="Cantidad"><button type="button" data-paso="1" aria-label="Agregar uno">+</button></div>
    <button class="pedido-quitar" type="button" data-quitar>Quitar</button></li>`;
}
function badge() { const n = totalPiezas(items); $("pedidoCuenta").textContent = n; $("pedidoAbrir").hidden = !items.length; $("pedidoAbrir").setAttribute("aria-label", `Mi pedido, ${n} ${n === 1 ? "pieza" : "piezas"}`); }
function render() {
  $("pedidoLista").innerHTML = items.length ? items.map(itemHtml).join("") : "<li class=\"pedido-vacio\">Tu pedido está vacío. Diseña un clicker o elige algo del catálogo.</li>";
  $("pedidoForm").hidden = !items.length; badge();
}
function commit() { write(CART, items); badge(); }

export function abrirPedido(aviso = "") {
  $("pedidoArmar").hidden = false; $("pedidoListo").hidden = true;
  $("pedidoAviso").textContent = aviso; $("pedidoAviso").hidden = !aviso;
  $("pedidoFecha").min = hoyLocal(); render();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0; $("pedidoTitulo").focus({ preventScroll: true });
}
/** Agrega uno o varios diseños y muestra el pedido. */
export function agregarAlPedido(...nuevos) {
  const antes = items; items = nuevos.reduce(agregarItem, items); commit();
  abrirPedido(items === antes ? `Un pedido lleva hasta ${MAX_ITEMS} diseños distintos. Envía este y empieza otro.` : "Agregado a tu pedido.");
}

$("pedidoAbrir").addEventListener("click", () => abrirPedido());
$("pedidoCerrar").addEventListener("click", () => dialog.close());
$("pedidoSeguir").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
$("pedidoLista").addEventListener("click", (event) => {
  const button = event.target.closest("button"), i = Number(button?.closest("li").dataset.i); if (!button) return;
  if ("quitar" in button.dataset) { items = items.filter((_, n) => n !== i); commit(); render(); $("pedidoTitulo").focus(); return; }
  const paso = button.dataset.paso; items[i] = { ...items[i], cantidad: cantidadDe(items[i].cantidad + Number(paso)) }; commit(); render();
  const next = $("pedidoLista").querySelector(`[data-i="${i}"] [data-paso="${paso}"]`); (next.disabled ? next.parentElement.lastElementChild : next).focus();
});
$("pedidoLista").addEventListener("change", (event) => {
  const { campo } = event.target.dataset, i = Number(event.target.closest("li").dataset.i); if (!campo) return;
  const value = campo === "cantidad" ? cantidadDe(event.target.value) : event.target.value.trim().slice(0, 60);
  items[i] = { ...items[i], [campo]: value }; event.target.value = value; commit();
  if (campo === "cantidad") event.target.previousElementSibling.disabled = value < 2;
});

function showErrors(errores) {
  for (const [campo, id] of Object.entries(FIELDS)) {
    const input = $(id), old = $(`${id}Error`); old?.remove(); input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby");
    if (!errores[campo]) continue;
    input.insertAdjacentHTML("afterend", `<span class="pedido-error" id="${id}Error">${esc(errores[campo])}</span>`);
    input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", `${id}Error`);
  }
  const first = Object.keys(FIELDS).find((campo) => errores[campo]); if (first) $(FIELDS[first]).focus();
}

/** Guarda en el panel. Si falla, el mensaje de WhatsApp ya lleva todo y se reintenta en la próxima visita. */
async function guardar(pedido) {
  const response = await fetch(`${catalogConfig.url}/rest/v1/rpc/crear_pedido`, { method: "POST", keepalive: true,
    headers: { apikey: catalogConfig.publishableKey, "Content-Type": "application/json" }, body: JSON.stringify(pedido) });
  // Un rechazo por datos no mejora al repetirlo; una falla de red o de activación, sí.
  if (!response.ok && response.status !== 400) throw new Error(`No se guardó el pedido (${response.status})`);
}
async function guardarPendientes() {
  const week = Date.now() - 7 * 864e5;
  for (const entry of read(PENDING).filter((e) => e?.pedido?.p_id)) {
    if (entry.t > week) { try { await guardar(entry.pedido); } catch { continue; } }
    write(PENDING, read(PENDING).filter((e) => e?.pedido?.p_id !== entry.pedido.p_id));
  }
}
$("pedidoForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const { errores, limpio, valido } = validarContacto({ cliente: $("pedidoCliente").value, telefono: $("pedidoTelefono").value, fecha: $("pedidoFecha").value, nota: $("pedidoNota").value });
  showErrors(errores); if (!valido || !items.length) return;
  const codigo = nuevoCodigo(), finales = items.map(limpiarItem);
  const href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensajePedido({ ...limpio, codigo, items: finales }))}`;
  const pedido = { p_id: crypto.randomUUID(), p_codigo: codigo, p_cliente: limpio.cliente, p_telefono: limpio.telefono, p_items: finales, p_fecha: limpio.fecha, p_nota: limpio.nota };
  write(PENDING, [...read(PENDING), { t: Date.now(), pedido }].slice(-5));
  void guardarPendientes();
  window.open(href, "_blank", "noopener,noreferrer");
  items = []; commit(); $("pedidoFecha").value = $("pedidoNota").value = "";
  $("pedidoCodigo").textContent = codigo; $("pedidoWhatsapp").href = href;
  $("pedidoArmar").hidden = true; $("pedidoListo").hidden = false; dialog.scrollTop = 0; $("pedidoTitulo").focus({ preventScroll: true });
});
window.addEventListener("storage", (event) => { if (event.key === CART) { items = read(CART).reduce((list, item) => agregarItem(list, item || {}), []); if (dialog.open && !$("pedidoArmar").hidden) render(); else badge(); } });
badge(); void guardarPendientes();
