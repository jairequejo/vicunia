/** Reglas de los pedidos, compartidas por la web pública y el panel. Sin acceso a la página. */
export const ESTADOS = [["nuevo", "Nuevo"], ["confirmado", "Confirmado"], ["en_proceso", "En taller"], ["listo", "Listo"], ["entregado", "Entregado"], ["cancelado", "Cancelado"]];
export const estadoLabel = (estado) => ESTADOS.find(([id]) => id === estado)?.[1] || "Nuevo";
export const MAX_ITEMS = 20;
export const WHATSAPP = "51907677175";
const SITE = "https://vicuniacax.com";

const text = (value, max) => String(value ?? "").trim().slice(0, max);
export const cantidadDe = (value) => Math.min(9999, Math.max(1, Math.floor(Number(value)) || 1));

/** Los diseños se guardan siempre con la dirección pública, también desde una vista de prueba. */
export function enlacePublico(href) {
  if (!href) return "";
  try { const url = new URL(href, `${SITE}/`); return /^https?:$/.test(url.protocol) ? `${SITE}${url.pathname}${url.search}${url.hash}`.slice(0, 900) : ""; } catch { return ""; }
}

export function limpiarItem(item = {}) {
  return { producto: text(item.producto, 160), nombre: text(item.nombre, 60), detalle: text(item.detalle, 600),
    cantidad: cantidadDe(item.cantidad), url: enlacePublico(item.url) };
}

const claveDe = (item) => [item.producto, item.nombre, item.detalle, item.url].join("|").toLowerCase();

/** Un diseño idéntico suma cantidad; uno distinto entra como otra línea. */
export function agregarItem(items, nuevo) {
  const limpio = { ...limpiarItem(nuevo), imagen: text(nuevo.imagen, 400), editable: !!nuevo.editable,
    teclas: (Array.isArray(nuevo.teclas) ? nuevo.teclas : []).filter((t) => Array.isArray(t) && /^#[0-9a-f]{6}$/i.test(t[1])).slice(0, 10).map(([letra, hex]) => [text(letra, 2), hex]) };
  if (!limpio.producto) return items;
  const igual = items.findIndex((item) => claveDe(item) === claveDe(limpio));
  if (igual >= 0) return items.map((item, i) => i === igual ? { ...item, cantidad: cantidadDe(item.cantidad + limpio.cantidad) } : item);
  return items.length >= MAX_ITEMS ? items : [...items, limpio];
}

export const totalPiezas = (items = []) => items.reduce((sum, item) => sum + cantidadDe(item.cantidad), 0);

/** Celular peruano en nueve cifras; otros países con código («+56…»). Devuelve "" si no sirve. */
export function normalizarTelefono(value) {
  const raw = String(value ?? "").trim(), digits = raw.replace(/\D/g, "").replace(/^00/, "");
  const local = digits.replace(/^51(?=9\d{8}$)/, "");
  if (/^9\d{8}$/.test(local)) return local;
  return /^(\+|00)/.test(raw) && digits.length >= 8 && digits.length <= 15 ? `+${digits}` : "";
}
export function whatsappDe(telefono, mensaje = "") {
  const digits = String(telefono || "").replace(/\D/g, "");
  if (digits.length < 8) return "";
  return `https://wa.me/${/^9\d{8}$/.test(digits) ? "51" : ""}${digits}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ""}`;
}

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function nuevoCodigo(random = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  return `V${[...random(5)].map((byte) => LETRAS[byte % LETRAS.length]).join("")}`;
}

export function hoyLocal(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function fechaCorta(iso) {
  const [y, m, d] = String(iso || "").slice(0, 10).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d).toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short" }) : "";
}

/** Revisa los datos del cliente. Cada error indica su campo. */
export function validarContacto({ cliente, telefono, fecha, nota }, hoy = hoyLocal()) {
  const errores = {}, limpio = { cliente: text(cliente, 80), telefono: normalizarTelefono(telefono), fecha: fecha || null, nota: text(nota, 600) };
  if (limpio.cliente.length < 2) errores.cliente = "Escribe tu nombre.";
  if (!limpio.telefono) errores.telefono = "Escribe tu WhatsApp: nueve cifras, empieza con 9.";
  if (limpio.fecha && limpio.fecha < hoy) errores.fecha = "Elige una fecha desde hoy.";
  return { errores, limpio, valido: !Object.keys(errores).length };
}

export function mensajePedido({ codigo, cliente, telefono, fecha, nota, items }) {
  const build = (links) => [
    "✨ ¡Hola VICUNIA! Quiero hacer este pedido:", `*Pedido ${codigo}*`, "",
    ...items.flatMap((item, i) => [`${i + 1}. *${item.producto}* × ${item.cantidad}`,
      item.nombre ? `   Nombre: ${item.nombre}` : null, item.detalle ? `   ${item.detalle}` : null,
      links && item.url ? `   Ver diseño: ${item.url}` : null]), "",
    `👤 *Nombre:* ${cliente}`, `📱 *WhatsApp:* ${telefono}`,
    fecha ? `📅 *Lo necesito para:* ${fechaCorta(fecha)}` : null, nota ? `📝 *Nota:* ${nota}` : null,
  ].filter((line) => line !== null).join("\n");
  // Un enlace demasiado largo puede fallar al abrir WhatsApp: los diseños quedan igual en el panel.
  const full = build(true);
  return full.length > 3500 ? build(false) : full;
}

/* ---------- Panel ---------- */
const CERRADOS = ["entregado", "cancelado"];
export const abierto = (pedido) => !CERRADOS.includes(pedido.estado);
const plain = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Primero lo que se entrega antes; lo cerrado queda al final, de lo más reciente a lo más antiguo. */
export function ordenarPedidos(pedidos = []) {
  return [...pedidos].sort((a, b) => abierto(b) - abierto(a) ||
    (abierto(a) ? (a.fecha_entrega || "9999").localeCompare(b.fecha_entrega || "9999") : 0) ||
    String(b.creado || "").localeCompare(String(a.creado || "")));
}
export function filtrarPedidos(pedidos = [], { estado = "abiertos", query = "" } = {}) {
  const words = plain(query).trim();
  return ordenarPedidos(pedidos).filter((pedido) =>
    (estado === "all" || (estado === "abiertos" ? abierto(pedido) : pedido.estado === estado)) &&
    (!words || plain([pedido.codigo, pedido.cliente, pedido.telefono, pedido.nota, ...(pedido.items || []).flatMap((i) => [i.producto, i.nombre])].join(" ")).includes(words)));
}
export function contarPedidos(pedidos = []) {
  const counts = { all: pedidos.length, abiertos: pedidos.filter(abierto).length };
  for (const [estado] of ESTADOS) counts[estado] = pedidos.filter((p) => p.estado === estado).length;
  return counts;
}
/** Abiertos que vencen hasta pasado mañana o ya vencieron. */
export function pedidosUrgentes(pedidos = [], today = new Date()) {
  const limit = hoyLocal(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2));
  return ordenarPedidos(pedidos).filter((p) => abierto(p) && p.estado !== "listo" && p.fecha_entrega && p.fecha_entrega <= limit);
}
export function saldoDe(total, adelanto) {
  return total == null ? null : Math.max(0, Math.round((Number(total) - Number(adelanto || 0)) * 100) / 100);
}
export function resumenItems(items = []) {
  const [first, ...rest] = items;
  if (!first) return "Sin productos";
  return `${first.cantidad > 1 ? `${first.cantidad} × ` : ""}${first.producto}${first.nombre ? ` «${first.nombre}»` : ""}${rest.length ? ` y ${rest.length} más` : ""}`;
}
export function validarPedido(input) {
  const pedido = { ...input, cliente: text(input.cliente, 80), nota: text(input.nota, 600), nota_interna: text(input.nota_interna, 600),
    telefono: input.telefono?.trim() ? normalizarTelefono(input.telefono) : "", fecha_entrega: input.fecha_entrega || null,
    items: (input.items || []).map(limpiarItem).filter((item) => item.producto).slice(0, MAX_ITEMS), adelanto_pen: input.adelanto_pen ?? 0 };
  if (pedido.cliente.length < 2) throw new Error("Escribe el nombre del cliente.");
  if (input.telefono?.trim() && !pedido.telefono) throw new Error("Revisa el WhatsApp: nueve cifras, o con código de país si es de fuera.");
  if (!pedido.items.length) throw new Error("Agrega al menos un producto.");
  if (pedido.total_pen != null && pedido.adelanto_pen > pedido.total_pen) throw new Error("El adelanto no puede ser mayor que el total.");
  if (!ESTADOS.some(([id]) => id === pedido.estado)) throw new Error("Elige un estado.");
  return pedido;
}
