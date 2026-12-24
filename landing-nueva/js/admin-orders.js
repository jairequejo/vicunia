/** Sección «Pedidos» del panel: filas de la lista y formulario. */
import { ESTADOS, estadoLabel, abierto, cantidadDe, enlacePublico, fechaCorta, hoyLocal, nuevoCodigo, resumenItems, saldoDe, validarPedido, whatsappDe } from "./pedido-datos.js?v=1";
import { parseOptionalPrice } from "./admin-validation.js?v=4";

const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => { const el = document.createElement(tag); if (className) el.className = className; if (text != null) el.textContent = text; return el; };
const field = (label, input) => { const box = make("label", "", label); box.append(input); return box; };
function input(name, value, props = {}) { const el = Object.assign(document.createElement(props.rows ? "textarea" : "input"), props); el.dataset.campo = name; el.value = value ?? ""; return el; }

const saludo = (pedido) => `Hola ${pedido.cliente}, te escribe VICUNIA por tu pedido ${pedido.codigo}.`;
function vence(pedido) {
  if (!pedido.fecha_entrega) return "sin fecha";
  const late = abierto(pedido) && pedido.fecha_entrega < hoyLocal();
  return `${late ? "venció" : "para"} ${fechaCorta(pedido.fecha_entrega)}`;
}

export function orderItem(pedido, { onOpen, onStatus }) {
  const box = make("div", "admin-item"), button = make("button", "admin-row"); button.type = "button";
  const copy = make("span", "admin-row-copy");
  copy.append(make("strong", "", pedido.cliente), make("small", "", resumenItems(pedido.items)), make("small", "", `${pedido.codigo} · ${vence(pedido)}`));
  button.append(copy); button.addEventListener("click", onOpen);
  const actions = make("div", "order-actions"), select = make("select", "order-status");
  select.setAttribute("aria-label", `Estado del pedido de ${pedido.cliente}`); select.dataset.quick = `${pedido.id}|estado`; select.dataset.estado = pedido.estado;
  select.append(...ESTADOS.map(([id, label]) => new Option(label, id))); select.value = pedido.estado;
  select.addEventListener("change", () => onStatus(select.value, estadoLabel(select.value)));
  actions.append(select);
  const href = whatsappDe(pedido.telefono, saludo(pedido));
  if (href) { const link = make("a", "admin-secondary", "WhatsApp"); link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer"; link.setAttribute("aria-label", `Escribir a ${pedido.cliente} por WhatsApp`); actions.append(link); }
  box.append(button, actions);
  return box;
}

function itemRow(item = {}) {
  const row = make("fieldset", "order-item"), number = $("orderItems").children.length + 1;
  row.append(make("legend", "admin-sr", `Producto ${number}`));
  const top = make("div", "order-item-top");
  const producto = input("producto", item.producto, { maxLength: 160, placeholder: "Ej. Clicker con tu nombre" }); producto.setAttribute("list", "orderProducts");
  top.append(field("Producto", producto), field("Cantidad", input("cantidad", item.cantidad ?? 1, { inputMode: "numeric", maxLength: 4 })));
  row.append(top, field("Nombre o texto", input("nombre", item.nombre, { maxLength: 60 })), field("Colores y detalles", input("detalle", item.detalle, { rows: 2, maxLength: 600 })));
  row.dataset.url = enlacePublico(item.url);
  const foot = make("div", "order-item-foot");
  if (row.dataset.url) { const link = make("a", "", "Ver diseño 3D"); link.href = row.dataset.url; link.target = "_blank"; link.rel = "noopener noreferrer"; foot.append(link); }
  const remove = make("button", "admin-text-button", "Quitar"); remove.type = "button"; remove.dataset.remove = ""; foot.append(remove);
  row.append(foot);
  return row;
}
function syncRemove() { const rows = $("orderItems").children; for (const row of rows) row.querySelector("[data-remove]").hidden = rows.length < 2; }
function readMoney(id, name) { try { return parseOptionalPrice($(id).value); } catch { throw new Error(`Revisa el ${name}: escribe solo un monto en soles.`); } }
function syncBalance() {
  let text = "";
  try { const saldo = saldoDe(readMoney("orderTotal", "total"), readMoney("orderPaid", "adelanto")); if (saldo != null) text = saldo ? `Falta cobrar S/ ${saldo.toFixed(2)}` : "Pagado por completo"; } catch { /* se avisa al guardar */ }
  $("orderBalance").textContent = text;
}

let editing = null;
export function fillOrder(pedido, products) {
  editing = pedido || { id: crypto.randomUUID(), codigo: nuevoCodigo(), origen: "panel" };
  $("orderForm").reset();
  $("orderProducts").replaceChildren(...products.map((p) => new Option("", p.nombre)));
  $("orderStatusField").replaceChildren(...ESTADOS.map(([id, label]) => new Option(label, id)));
  $("orderStatusField").value = pedido?.estado || "confirmado";
  $("orderClient").value = pedido?.cliente || ""; $("orderPhone").value = pedido?.telefono || "";
  $("orderDate").value = pedido?.fecha_entrega || ""; $("orderNote").value = pedido?.nota || "";
  $("orderTotal").value = pedido?.total_pen ?? ""; $("orderPaid").value = Number(pedido?.adelanto_pen) || ""; $("orderInternal").value = pedido?.nota_interna || "";
  $("orderItems").replaceChildren(); for (const item of pedido?.items?.length ? pedido.items : [{}]) $("orderItems").append(itemRow(item));
  $("orderMeta").textContent = pedido ? `${pedido.codigo} · ${pedido.origen === "web" ? "Llegó por la web" : "Registrado en el panel"} el ${new Date(pedido.creado).toLocaleString("es-PE", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : `Código ${editing.codigo}`;
  const href = pedido ? whatsappDe(pedido.telefono, saludo(pedido)) : "";
  $("orderWhatsapp").hidden = !href; if (href) $("orderWhatsapp").href = href;
  $("deleteOrder").hidden = !pedido; syncRemove(); syncBalance();
}
export function readOrder() {
  return validarPedido({ id: editing.id, codigo: editing.codigo, origen: editing.origen, estado: $("orderStatusField").value,
    cliente: $("orderClient").value, telefono: $("orderPhone").value, fecha_entrega: $("orderDate").value, nota: $("orderNote").value,
    total_pen: readMoney("orderTotal", "total"), adelanto_pen: readMoney("orderPaid", "adelanto") ?? 0, nota_interna: $("orderInternal").value,
    items: [...$("orderItems").children].map((row) => ({ ...Object.fromEntries([...row.querySelectorAll("[data-campo]")].map((el) => [el.dataset.campo, el.value])), url: row.dataset.url })) });
}
export function orderFieldFor(text) {
  return [[/cliente/i, "orderClient"], [/WhatsApp/, "orderPhone"], [/adelanto/i, "orderPaid"], [/total/i, "orderTotal"]].find(([pattern]) => pattern.test(text))?.[1] || null;
}
export function setupOrderForm(onChange) {
  $("orderAddItem").addEventListener("click", () => { const row = itemRow(); $("orderItems").append(row); syncRemove(); onChange(); row.querySelector("input").focus(); });
  $("orderItems").addEventListener("click", (event) => { const button = event.target.closest("[data-remove]"); if (!button) return; button.closest("fieldset").remove(); syncRemove(); onChange(); $("orderAddItem").focus(); });
  $("orderItems").addEventListener("change", (event) => { if (event.target.dataset.campo === "cantidad") event.target.value = cantidadDe(event.target.value); });
  for (const id of ["orderTotal", "orderPaid"]) $(id).addEventListener("input", syncBalance);
}
