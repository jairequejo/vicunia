/** VICUNIA · Diseñador de clickers: nombre, colores y dibujos con la pieza siempre a la vista. */
import {
  FILAMENTS, BASE_COLORS, SYMBOLS, baseColor, capColor, colorEmoji, colorReference,
  inkFor, isValidColor, loadPalette, normalizeWord,
} from "./js/clicker/palette.js?v=12";
import { TRAZOS, EMOJIS } from "./js/clicker/dibujos.js?v=1";
import { sound } from "./js/clicker/sound.js?v=2";
import { agregarAlPedido } from "./js/pedido.js?v=1";
import { COMBO_NOMBRE, generoDe } from "./js/nombre-colores.js?v=1";
import { getSavedName, resolveInitialName, saveClientName } from "./js/shared-name.js?v=2";

const WHATSAPP = "51907677175";
const MAX = 10;
const MIN = 2;
const NUMEROS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

/* Cada color prueba primero el código de la carta del panel y luego el de respaldo. */
const COMBOS = [
  { id: "arcoiris", nombre: "Arcoíris", colores: ["lila", "celeste", "amarillo-mango amarillo-girasol"] },
  { id: "pastel", nombre: "Pastel", colores: ["rosado-pastel rosa-pastel", "celeste", "beige crema", "lila"] },
  { id: "lavanda", nombre: "Fucsia y morado", colores: ["violeta", "rosado fucsia", "lila"] },
  { id: "atardecer", nombre: "Atardecer", colores: ["rojo", "naranja", "amarillo-mango amarillo-girasol"] },
  { id: "mar", nombre: "Mar", colores: ["azul-2 azul", "celeste", "verde-turquesa turquesa"] },
  { id: "bosque", nombre: "Bosque", colores: ["verde-hierba verde-bosque", "verde", "marron terracota"] },
  { id: "oscuro", nombre: "Rojo y negro", colores: ["negro-2 negro", "rojo"] },
  { id: "blanco-negro", nombre: "Blanco y negro", colores: ["marmol blanco", "negro-2 negro"] },
];
const EXTRAS = {
  llavero: { nombre: "Llavero 3D con nombre", corto: "Llavero" },
  lapiz: { nombre: "Nombre 3D para lápiz", corto: "Para el lápiz" },
  esfera: { nombre: "Esfera navideña con nombre", corto: "Esfera navideña" },
};

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nombreDibujo = (id) => SYMBOLS.find((s) => s.id === id)?.name || "Dibujo";
const trazo = (id, lado = 22) => `<svg viewBox="0 0 24 24" width="${lado}" height="${lado}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[id]}</svg>`;
const hay = (lista) => lista.split(" ").find((id) => FILAMENTS.some((f) => f.id === id));
const coloresDe = (combo) => combo.colores.map(hay).filter(Boolean);
const disponibles = () => FILAMENTS.filter((f) => f.disponibilidad !== "agotado");
const bases = () => BASE_COLORS.filter((b) => b.disponibilidad !== "agotado");

/* ---------- Estado ---------- */
/** Una tecla lleva `char` (letra escrita) y, si se eligió, `symbol` encima. Sin `char` es una tecla solo de dibujo. */
const params = new URLSearchParams(location.search);
const state = {
  caps: [], base: "blanco", sel: 0, pinta: "todas", patron: ["lila"], combo: "", cantidad: 1,
  extras: new Set(), giro: false, sonido: true, elegido: false,
};
/** Colores de arranque según el nombre; en cuanto el cliente elige, mandan los suyos. */
const comboDe = (nombre) => COMBOS.find((c) => c.id === COMBO_NOMBRE[generoDe(nombre)]) || COMBOS[0];
const pideColores = (params.get("caps") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

(function leeEnlace() {
  const escrito = params.get("word") || params.get("name") || "";
  const palabra = normalizeWord(escrito).length >= MIN ? normalizeWord(escrito) : normalizeWord(resolveInitialName("VICUNIA"));
  if (normalizeWord(escrito).length >= MIN) saveClientName(escrito);
  const pedido = COMBOS.find((c) => c.id === params.get("preset")), combo = pedido || comboDe(getSavedName() || palabra);
  state.elegido = !!pedido || pideColores.length > 0;
  state.patron = coloresDe(combo);
  if (pideColores.some(isValidColor)) state.patron = pideColores.filter(isValidColor);
  else state.combo = combo.id;
  state.caps = [...palabra].map((char, i) => ({ char, symbol: "", color: state.patron[i % state.patron.length] }));
  const sueltas = Math.min(Number.parseInt(params.get("extra"), 10) || 0, state.caps.length - 1);
  (params.get("syms") || "").split(",").forEach((par) => {
    const [i, id] = par.split(":");
    if (state.caps[i] && TRAZOS[id]) state.caps[i].symbol = id;
  });
  state.caps.forEach((cap, i) => { if (i >= state.caps.length - sueltas && cap.symbol) cap.char = ""; });
  const base = (params.get("base") || "").toLowerCase();
  if (isValidColor(base)) state.base = base;
})();

const letras = () => state.caps.map((c) => c.char).join("");
const vacias = () => state.caps.filter((c) => c.char || c.symbol).length < MIN;
function nombreCliente() {
  const guardado = getSavedName(), texto = letras();
  return guardado && normalizeWord(guardado) === texto ? guardado : texto || "VICUNIA";
}
/** El visor siempre muestra al menos dos teclas, aunque falten letras. */
const teclas = () => {
  const lista = state.caps.map((c) => ({ ...c }));
  while (lista.length < MIN) lista.push({ char: "", symbol: "", color: state.patron[lista.length % state.patron.length] });
  return lista;
};

/* ---------- Visor 3D ---------- */
let visor = null;
function encuadra() {
  if (!visor?.camera) return;
  visor.camera.zoom = innerWidth <= 860 ? 1.16 : 1.1;
  visor.scene.environmentIntensity = 0.36;
  visor.renderer.toneMappingExposure = 0.94;
  visor.camera.updateProjectionMatrix();
  visor.canvas.style.touchAction = "pan-y";
  visor.redraw();
}
function mandaAlVisor() {
  const caps = teclas();
  visor?.select(state.pinta === "tecla" || pestana === "dibujos" ? state.sel : -1);
  window.VicuniaCarga?.pon({ nombre: letras() });
  visor?.setState({ slots: caps.length, baseColor: state.base, caps });
  if (!$("respaldo").hidden) $("respaldoTeclas").innerHTML = hileraHtml();
}
function ola() { teclas().forEach((_, i) => setTimeout(() => visor?.press(i), i * 70)); }

/* ---------- Pintar la interfaz ---------- */
let pestana = "nombre";
const teclaHtml = (cap, lado) => {
  const hex = capColor(cap.color).hex;
  return `style="background:${hex};color:${inkFor(hex)}">${cap.symbol ? trazo(cap.symbol, lado) : esc(cap.char)}`;
};
const hileraHtml = () => `<span class="ed-hilera" style="background:${baseColor(state.base).hex}">${teclas().map((c) => `<b ${teclaHtml(c, 18)}</b>`).join("")}</span>`;

function pintaTira() {
  const conMas = pestana === "dibujos" && state.caps.length < MAX;
  $("tira").hidden = pestana === "nombre" || (pestana === "colores" && state.pinta !== "tecla");
  $("colores").hidden = pestana !== "colores";
  $("tira").innerHTML = state.caps.map((cap, i) => `<button type="button" data-tecla="${i}" aria-pressed="${i === state.sel}" aria-label="Tecla ${i + 1}: ${cap.symbol ? nombreDibujo(cap.symbol) : cap.char}" ${teclaHtml(cap, 22)}</button>`).join("")
    + (conMas ? `<button type="button" class="ed-mas" data-tecla="mas" aria-pressed="${state.sel === state.caps.length}" aria-label="Agregar una tecla con dibujo">+</button>` : "");
}
function pintaColores() {
  const enBase = state.pinta === "base", lista = enBase ? bases() : disponibles();
  const usados = enBase ? [baseColor(state.base).id] : state.pinta === "tecla" ? [capColor(state.caps[state.sel]?.color).id] : [...new Set(state.caps.map((c) => capColor(c.color).id))];
  $("colores").innerHTML = lista.map((f) => `<button type="button" data-color="${esc(f.id)}" aria-pressed="${usados.length === 1 && usados[0] === f.id}" aria-label="${esc(f.name)}" title="${esc(f.name)}"><i style="background:${f.hex}"></i></button>`).join("");
  const nombres = usados.map((id) => (enBase ? baseColor(id) : capColor(id)).name);
  $("colorNombre").textContent = nombres.length > 1 ? "" : nombres[0];
  document.querySelectorAll("[data-pinta]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pinta === state.pinta)));
}
function pintaCombos() {
  $("combos").innerHTML = COMBOS.map((c) => ({ ...c, ids: coloresDe(c) })).filter((c) => c.ids.length > 1)
    .map((c) => `<button type="button" data-combo="${c.id}" aria-pressed="${c.id === state.combo}"><span>${[0, 1, 2].map((i) => `<i style="background:${capColor(c.ids[i % c.ids.length]).hex}"></i>`).join("")}</span>${c.nombre}</button>`).join("");
}
function pintaDibujos() {
  const cap = state.caps[state.sel];
  $("dibujos").innerHTML = SYMBOLS.map((s) => `<button type="button" data-dibujo="${s.id}" aria-pressed="${cap?.symbol === s.id}" aria-label="${s.name}" title="${s.name}">${trazo(s.id, 28)}</button>`).join("");
  $("quitaDibujo").hidden = !cap?.symbol;
  $("quitaDibujo").textContent = cap?.char ? `Volver a la letra ${cap.char}` : "Quitar esta tecla";
}
function pintaTodo() {
  const n = state.caps.length;
  if (state.sel > n) state.sel = Math.max(0, n - 1);
  if (state.sel === n && (pestana !== "dibujos" || n >= MAX)) state.sel = Math.max(0, n - 1);
  $("cuenta").textContent = `${n} de ${MAX}`;
  $("falta").hidden = !vacias();
  pintaTira(); pintaColores(); pintaCombos(); pintaDibujos();
  document.querySelectorAll("[data-de]").forEach((e) => { e.textContent = nombreCliente(); });
  pintaExtras($("tambien"), false);
  mandaAlVisor();
}
function abre(cual, foco = false) {
  pestana = cual;
  document.querySelectorAll("[data-pestana]").forEach((b) => {
    const activa = b.dataset.pestana === cual;
    b.setAttribute("aria-selected", String(activa)); b.tabIndex = activa ? 0 : -1;
    if (activa && foco) b.focus();
  });
  for (const id of ["nombre", "colores", "dibujos"]) $(`p-${id}`).hidden = id !== cual;
  pintaTodo();
}

/* ---------- Nombre ---------- */
$("palabra").value = letras();
$("palabra").addEventListener("input", () => {
  const sueltas = state.caps.filter((c) => !c.char), antes = state.caps.filter((c) => c.char);
  const nuevas = [...normalizeWord($("palabra").value)].slice(0, MAX - sueltas.length);
  state.caps = nuevas.map((char, i) => ({
    char, symbol: antes[i]?.char === char ? antes[i].symbol : "",
    color: antes[i]?.color || state.patron[i % state.patron.length],
  })).concat(sueltas);
  if (nuevas.length >= MIN) saveClientName($("palabra").value);
  const sugerido = comboDe($("palabra").value);
  if (!state.elegido && state.combo && sugerido.id !== state.combo) {
    state.combo = sugerido.id; state.patron = coloresDe(sugerido);
    state.caps.forEach((cap, i) => { cap.color = state.patron[i % state.patron.length]; });
  }
  state.sel = Math.max(0, nuevas.length - 1);
  pintaTodo();
  if (nuevas.length > antes.length) visor?.press(state.sel);
});
$("palabra").addEventListener("focus", () => { $("palabra").select(); document.body.classList.add("ed-escribe"); });
$("palabra").addEventListener("blur", () => {
  document.body.classList.remove("ed-escribe");
  $("palabra").value = letras();
});
$("palabra").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("palabra").blur(); if (!vacias()) abre("colores"); } });

/* ---------- Colores ---------- */
function ponPatron(ids, combo) {
  state.patron = ids; state.combo = combo; state.elegido = true;
  state.caps.forEach((cap, i) => { cap.color = ids[i % ids.length]; });
  pintaTodo(); ola();
}
$("combos").addEventListener("click", (e) => {
  const id = e.target.closest("[data-combo]")?.dataset.combo;
  if (id) ponPatron(coloresDe(COMBOS.find((c) => c.id === id)), id);
});
$("sorpresa").addEventListener("click", () => {
  const mezcla = disponibles().map((f) => f.id).sort(() => Math.random() - 0.5);
  ponPatron(mezcla.slice(0, 2 + Math.floor(Math.random() * 2)), "");
});
document.querySelectorAll("[data-pinta]").forEach((b) => b.addEventListener("click", () => { state.pinta = b.dataset.pinta; pintaTodo(); }));
$("colores").addEventListener("click", (e) => {
  const id = e.target.closest("[data-color]")?.dataset.color; if (!id) return;
  if (state.pinta === "base") state.base = id;
  else if (state.pinta === "todas") { ponPatron([id], ""); return; }
  else { state.caps[state.sel].color = id; state.combo = ""; visor?.press(state.sel); }
  const pos = e.target.closest("[data-color]").dataset.color;
  pintaTodo(); $("colores").querySelector(`[data-color="${CSS.escape(pos)}"]`)?.focus({ preventScroll: true });
});

/* ---------- Dibujos ---------- */
$("tira").addEventListener("click", (e) => {
  const cual = e.target.closest("[data-tecla]")?.dataset.tecla; if (cual == null) return;
  state.sel = cual === "mas" ? state.caps.length : Number(cual);
  pintaTodo(); visor?.press(state.sel);
});
$("dibujos").addEventListener("click", (e) => {
  const id = e.target.closest("[data-dibujo]")?.dataset.dibujo; if (!id) return;
  if (state.sel >= state.caps.length) state.caps.push({ char: "", symbol: id, color: state.patron[state.caps.length % state.patron.length] });
  else state.caps[state.sel].symbol = id;
  pintaTodo(); visor?.press(state.sel);
  $("dibujos").querySelector(`[data-dibujo="${id}"]`)?.focus({ preventScroll: true });
});
$("quitaDibujo").addEventListener("click", () => {
  const cap = state.caps[state.sel]; if (!cap) return;
  if (cap.char) cap.symbol = ""; else state.caps.splice(state.sel, 1);
  state.sel = Math.min(state.sel, state.caps.length - 1);
  pintaTodo();
});

/* ---------- Pestañas y botones del visor ---------- */
document.querySelectorAll("[data-pestana]").forEach((b) => {
  b.addEventListener("click", () => abre(b.dataset.pestana));
  b.addEventListener("keydown", (e) => {
    const orden = ["nombre", "colores", "dibujos"], paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (paso) abre(orden[(orden.indexOf(pestana) + paso + 3) % 3], true);
  });
});
$("suena").addEventListener("click", ola);
$("mudo").addEventListener("click", () => {
  state.sonido = !state.sonido; sound.setEnabled(state.sonido);
  $("mudo").setAttribute("aria-pressed", String(!state.sonido));
  $("mudo").title = state.sonido ? "Quitar sonido" : "Poner sonido";
});
$("gira").addEventListener("click", () => {
  state.giro = !state.giro; visor?.setAutoRotate(state.giro);
  $("gira").setAttribute("aria-pressed", String(state.giro));
  if (!state.giro) visor?.setView("iso");
});

/* ---------- Pedido ---------- */
function enlace() {
  const url = new URL(location.href), q = new URLSearchParams();
  q.set("word", state.caps.map((c) => c.char || "A").join(""));
  q.set("base", state.base);
  q.set("caps", state.caps.map((c) => c.color).join(","));
  const syms = state.caps.map((c, i) => (c.symbol ? `${i}:${c.symbol}` : "")).filter(Boolean);
  if (syms.length) q.set("syms", syms.join(","));
  const sueltas = state.caps.filter((c) => !c.char).length;
  if (sueltas) q.set("extra", sueltas);
  url.pathname = url.pathname.replace(/\.html$/i, ""); url.search = q; url.hash = "";
  return url.toString();
}
const enTexto = () => state.caps.map((c) => (c.symbol ? `[${nombreDibujo(c.symbol)}]` : c.char)).join("");
function mensaje() {
  const base = baseColor(state.base);
  return ["✨ ¡Hola VICUNIA! Diseñé mi clicker y quiero cotizarlo:", "",
    `🔤 *Texto (${state.caps.length} teclas):* ${enTexto()}`,
    `🧱 *Base:* ${colorReference(base)}`, "⌨️ *Tecla por tecla:*",
    ...state.caps.map((c, i) => `${NUMEROS[i]} ${c.symbol ? `${EMOJIS[c.symbol] || "✨"} ${nombreDibujo(c.symbol)}` : `*${c.char}*`} → ${colorEmoji(capColor(c.color).id)} ${capColor(c.color).name} (${capColor(c.color).hex})`),
    "", `📦 *Cantidad:* ${state.cantidad}`,
    ...(state.extras.size ? [`🎁 *También con el nombre ${nombreCliente()}:* ${[...state.extras].map((k) => EXTRAS[k].nombre).join(", ")}`] : []),
    `🔗 *Ver mi diseño:* ${enlace()}`].join("\n");
}
/** La misma palabra en las otras piezas, con los colores del clicker. */
function piezaSvg(tipo, nombre) {
  const [a, b] = [state.caps[0]?.color, state.caps[1]?.color].map((c) => capColor(c || "lila").hex);
  const n = nombre.length, px = Math.min(44, 230 / Math.max(3, n) / 0.6), t = esc(nombre), medio = Math.min(118, n * px * 0.3);
  const letra = `text-anchor="middle" font-family="'Bricolage Grotesque',sans-serif" font-weight="800"`;
  if (tipo === "llavero") return `<svg viewBox="${116 - medio} ${65 - Math.max(34, px * 0.8)} ${2 * medio + 74} ${Math.max(68, px * 1.6)}" aria-hidden="true"><circle cx="${140 - medio}" cy="65" r="14" fill="none" stroke="#8F8AAE" stroke-width="4"/><circle cx="${158 - medio}" cy="65" r="13" fill="${a}"/><circle cx="${156 - medio}" cy="65" r="5" fill="#fff"/><text x="172" y="${65 + px * 0.34}" ${letra} font-size="${px}" fill="${inkFor(a)}" stroke="${a}" stroke-width="17" stroke-linejoin="round" paint-order="stroke">${t}</text></svg>`;
  if (tipo === "lapiz") return `<svg viewBox="0 26 308 80" aria-hidden="true"><path d="M12 60h266v12H12z" fill="#F5C542"/><path d="M278 60l24 6-24 6z" fill="#E7C39A"/><path d="M294 64l8 2-8 2z" fill="#222446"/><rect x="6" y="59" width="16" height="14" rx="4" fill="#E88DAF"/><text x="150" y="${66 + px * 0.35}" ${letra} font-size="${px}" fill="${a}" stroke="#fff" stroke-width="3" paint-order="stroke">${t}</text></svg>`;
  const chico = Math.min(26, 96 / Math.max(3, n) / 0.6);
  return `<svg viewBox="0 0 320 130" aria-hidden="true"><circle cx="160" cy="10" r="6" fill="none" stroke="${a}" stroke-width="3"/><circle cx="160" cy="71" r="51" fill="#fff" stroke="${a}" stroke-width="8"/><path d="M112 71h96" stroke="${b}" stroke-width="${chico + 8}" stroke-linecap="round"/><g stroke="${b}" stroke-width="2.6" stroke-linecap="round"><path d="M160 32v12M154.800 35l10.400 6M165.200 35l-10.400 6M160 98v12M154.800 101l10.400 6M165.200 101l-10.400 6"/></g><text x="160" y="${71 + chico * 0.35}" ${letra} font-size="${chico}" fill="${inkFor(b)}">${t}</text></svg>`;
}
function pintaExtras(caja, sumar) {
  const nombre = nombreCliente(), q = encodeURIComponent(nombre);
  caja.innerHTML = Object.entries(EXTRAS).map(([k, x]) => {
    const url = `personalizar?tipo=${k}&name=${q}`;
    return `<li><a href="${url}" aria-label="Diseñar: ${x.nombre}">${piezaSvg(k, nombre)}</a><strong>${x.corto}</strong>${sumar
      ? `<button type="button" data-extra="${k}" aria-pressed="${state.extras.has(k)}" aria-label="Sumar ${x.nombre}">${state.extras.has(k) ? "Sumado" : "Sumar"}</button>`
      : `<a class="ed-link" href="${url}">Diseñarlo</a>`}</li>`;
  }).join("");
}
function pintaPedido() {
  const usados = [...new Set(state.caps.map((c) => capColor(c.color).name))];
  $("pedidoHilera").innerHTML = hileraHtml();
  $("pedidoDatos").textContent = `${state.caps.length} teclas, base ${baseColor(state.base).name.toLowerCase()}. Colores: ${usados.join(", ").toLowerCase()}.`;
  $("cantidad").textContent = state.cantidad; $("menos").disabled = state.cantidad < 2;
  $("enviar").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje())}`;
  pintaExtras($("extras"), true);
}
document.querySelectorAll("[data-pedir]").forEach((b) => b.addEventListener("click", () => {
  if (vacias()) { abre("nombre"); $("palabra").focus(); return; }
  $("pedidoAviso2").textContent = ""; pintaPedido(); $("pedir").showModal(); $("pedir").scrollTop = 0;
}));
$("cierra").addEventListener("click", () => $("pedir").close());
$("pedir").addEventListener("click", (e) => { if (e.target === $("pedir")) $("pedir").close(); });
$("menos").addEventListener("click", () => { state.cantidad = Math.max(1, state.cantidad - 1); pintaPedido(); });
$("mas").addEventListener("click", () => { state.cantidad = Math.min(999, state.cantidad + 1); pintaPedido(); });
$("extras").addEventListener("click", (e) => {
  const k = e.target.closest("[data-extra]")?.dataset.extra; if (!k) return;
  if (!state.extras.delete(k)) state.extras.add(k);
  pintaPedido(); $("extras").querySelector(`[data-extra="${k}"]`).focus({ preventScroll: true });
});
$("alPedido").addEventListener("click", () => {
  const nombre = nombreCliente();
  $("pedir").close();
  agregarAlPedido({
    producto: "Clicker 3D con nombre", nombre: enTexto(), url: enlace(), cantidad: state.cantidad,
    detalle: `${state.caps.length} teclas · Base ${baseColor(state.base).name} · ${state.caps.map((c) => `${c.symbol ? nombreDibujo(c.symbol) : c.char}: ${capColor(c.color).name}`).join(", ")}`,
    teclas: state.caps.map((c) => [c.symbol ? EMOJIS[c.symbol] || "✨" : c.char, capColor(c.color).hex]),
  }, ...[...state.extras].map((k) => ({ producto: EXTRAS[k].nombre, nombre, detalle: "Colores por coordinar", url: `/personalizar?tipo=${k}&name=${encodeURIComponent(nombre)}` })));
});
$("copiar").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(enlace()); $("pedidoAviso2").textContent = "Enlace copiado. Pégalo donde quieras."; }
  catch { $("pedidoAviso2").textContent = enlace(); }
});
$("foto").addEventListener("click", async () => {
  const blob = await visor?.snapshot({ background: "#1A1C33" });
  if (!blob) { $("pedidoAviso2").textContent = "La vista 3D no está lista. Inténtalo en unos segundos."; return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `clicker-${(letras() || "vicunia").toLowerCase()}.png`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $("pedidoAviso2").textContent = "Foto guardada en tus descargas.";
});

/* ---------- Menú del celular ---------- */
const menu = $("mainNav"), abreMenu = $("navToggle");
function cierraMenu() { menu.classList.remove("open"); abreMenu.setAttribute("aria-expanded", "false"); }
abreMenu.addEventListener("click", () => abreMenu.setAttribute("aria-expanded", String(menu.classList.toggle("open"))));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) cierraMenu(); });
document.addEventListener("click", (e) => { if (!menu.contains(e.target) && !abreMenu.contains(e.target)) cierraMenu(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("open")) { cierraMenu(); abreMenu.focus(); } });

/* ---------- Arranque ---------- */
abre("nombre");
/* El 3D baja aparte: se puede escribir, pintar y pedir mientras aparece el molde. */
const molde = (estado) => window.VicuniaCarga?.pon({ estado });
if (window.VicuniaCarga) window.VicuniaCarga.reintento = () => new URL(enlace()).search;
mandaAlVisor();
import("./js/clicker/clicker3d.js?v=15").then(({ ClickerPreview }) => {
visor = new ClickerPreview($("lienzo"), {
  sound,
  onReady() { encuadra(); molde("listo"); },
  onSelect(i) {
    if (i < 0 || i >= state.caps.length) return;
    state.sel = i;
    if (pestana === "colores") state.pinta = "tecla";
    pintaTodo();
  },
  onError(motivo) {
    if (motivo === "timeout" || motivo === "geometry") { molde("red"); return; }
    molde("listo"); $("respaldo").hidden = false; $("respaldoTeclas").innerHTML = hileraHtml(); },
});
visor.setAutoRotate(state.giro);
mandaAlVisor();
visor.init();
}).catch(() => molde("red"));

/* Los códigos propios del panel solo se reconocen cuando carga la carta: se reaplican los del enlace que nadie cambió. */
const alEmpezar = state.caps.map((c) => c.color), baseInicial = state.base;
loadPalette({ material: "PLA" }).then((ok) => {
  if (!ok || !FILAMENTS.length) return;
  const intactos = state.caps.every((c, i) => c.color === (alEmpezar[i] ?? c.color));
  if (intactos && pideColores.length) state.caps.forEach((c, i) => { const id = pideColores[i % pideColores.length]; if (isValidColor(id)) c.color = id; });
  else if (state.combo) {
    state.patron = coloresDe(COMBOS.find((c) => c.id === state.combo));
    if (!state.patron.length) state.patron = [FILAMENTS[0].id];
    state.caps.forEach((c, i) => { c.color = state.patron[i % state.patron.length]; });
  }
  const pedida = (params.get("base") || "").toLowerCase();
  if (state.base === baseInicial && isValidColor(pedida)) state.base = pedida;
  state.patron = state.patron.filter(isValidColor); if (!state.patron.length) state.patron = [FILAMENTS[0].id];
  pintaTodo();
}).catch(() => {});
