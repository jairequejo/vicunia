export const CATEGORIES = [
  "Llaveros y clickers", "Escolar y escritorio", "Figuras y mascotas",
  "Recuerdos y eventos", "Navidad", "Cajamarca", "Para empresas",
];

export const KIND_META = Object.freeze({
  real: Object.freeze({
    label: "Foto real",
    filter: "Piezas reales",
    alt: "foto real de una pieza pintada",
    hint: "La foto muestra una pieza real ya pintada. La tuya se hace desde tu foto y se coordina antes de fabricar.",
  }),
  muestra: Object.freeze({
    label: "Diseño de muestra",
    filter: "Diseños de muestra",
    alt: "diseño de muestra en 3D",
    hint: "Vista 3D referencial de un diseño de muestra. No es la pieza final: se personaliza y se acuerda contigo antes de fabricar.",
  }),
  encargo: Object.freeze({
    label: "Por encargo",
    filter: "Por encargo",
    alt: "pieza por encargo",
    hint: "Se fabrica por encargo para tu negocio, evento o lote. Coordinamos medidas, colores y cantidad por WhatsApp.",
  }),
});

export const FIGURE_STYLES = Object.freeze({
  funko: "Estilo Funko",
  realista: "Realista",
});

export const FIGURE_FINISHES = Object.freeze({
  para_pintar: Object.freeze({
    label: "Para pintar",
    filter: "Para pintar",
    hint: "Se entrega como base impresa sin pintar, como en la vista 3D. También se puede pedir pintada.",
  }),
  pintada: Object.freeze({
    label: "Ya pintada",
    filter: "Ya pintadas",
    hint: "Pieza terminada y pintada, como en la foto real. También hay versión base para pintar.",
  }),
});

// Taxonomía de figuras por id: el resto de categorías no usa estos atributos.
const FIGURE_TAXONOMY = Object.freeze({
  "figura-caricatura": { estilo: "funko", acabado: "para_pintar" },
  "figura-uniforme": { estilo: "realista", acabado: "para_pintar" },
  "figura-deportiva": { estilo: "realista", acabado: "para_pintar" },
  "figura-personalizada": { estilo: "realista", acabado: "para_pintar" },
  "figura-pareja": { estilo: "realista", acabado: "para_pintar" },
  "figura-conmemorativa": { estilo: "realista", acabado: "para_pintar" },
  "mascota-dorada-real": { estilo: "realista", acabado: "pintada" },
  "mascota-bicolor-real": { estilo: "realista", acabado: "pintada" },
  "mascota-mini-estilizada": { estilo: "realista", acabado: "pintada" },
});

const DESIGN_ROUTES = new Set([
  "clicker.html", "personalizar.html?tipo=llavero", "personalizar.html?tipo=lapiz",
  "personalizar.html?tipo=esfera",
]);

export function designHref(item) {
  const clean = typeof item.url_destino === "string" ? item.url_destino.replace(/\.html(?=\?|$)/, "") : null;
  const allowed = [...DESIGN_ROUTES].map(route => route.replace(/\.html(?=\?|$)/, ""));
  return allowed.includes(clean) ? clean : null;
}

export function productKind(item) {
  if (item.tipo_imagen === "Foto de muestra" || item.tipo_imagen === "Foto real") return "real";
  if (item.tipo_imagen === "Por encargo") return "encargo";
  return "muestra";
}

export function figureInfo(item) {
  const tax = FIGURE_TAXONOMY[item.id];
  if (!tax) return null;
  return {
    estilo: tax.estilo,
    acabado: tax.acabado,
    estiloLabel: FIGURE_STYLES[tax.estilo],
    acabadoLabel: FIGURE_FINISHES[tax.acabado].label,
  };
}

export function enrichProduct(item) {
  const kind = productKind(item);
  const meta = KIND_META[kind];
  const figure = figureInfo(item);
  return {
    ...item,
    kind,
    kindLabel: meta.label,
    kindAlt: meta.alt,
    kindHint: meta.hint,
    figureStyle: figure?.estilo || null,
    figureFinish: figure?.acabado || null,
    figureStyleLabel: figure?.estiloLabel || null,
    figureFinishLabel: figure?.acabadoLabel || null,
  };
}

export function enrichProducts(items) {
  return items.map(enrichProduct);
}

export function quoteHref(item, name = "") {
  const lines = ["Hola VICUNIA, quiero pedir:", `- Producto: ${item.nombre}`,
    `- Personalización: ${item.personalizable || "A coordinar"}`];
  if (name) lines.push(`- Nombre: ${name}`);
  const figure = figureInfo(item);
  if (figure) lines.push(`- Figura: ${figure.estiloLabel} · ${figure.acabadoLabel}`);
  lines.push("- Cantidad:", "- Fecha en que lo necesito:");
  return `https://wa.me/51907677175?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function formatProductPrice(item) {
  if (item.precio_pen == null || item.precio_pen === "") return null;
  const price = Number(item.precio_pen);
  if (!Number.isFinite(price) || price < 0) return null;
  const text = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(price);
  return item.precio_desde ? `Desde ${text}` : text;
}

const normalize = (value) => String(value || "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");

export function filterProducts(items, {
  category = "all", audience = "all", query = "",
  kind = "all", figureStyle = "all", figureFinish = "all",
} = {}) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    if (category !== "all" && item.categoria !== category) return false;
    const business = item.linea?.includes("Empresas");
    const personal = item.linea?.includes("Personas");
    if (audience === "empresas" && !business) return false;
    if (audience === "personas" && !personal) return false;
    if (kind !== "all" && productKind(item) !== kind) return false;
    const figure = figureInfo(item);
    if (figureStyle !== "all" && figure?.estilo !== figureStyle) return false;
    if (figureFinish !== "all" && figure?.acabado !== figureFinish) return false;
    const derived = [KIND_META[productKind(item)].label, KIND_META[productKind(item)].filter,
      item.tipo_imagen || ""];
    if (figure) {
      derived.push(figure.estiloLabel, figure.acabadoLabel);
      derived.push(figure.estilo === "funko" ? "funko" : "realista");
      derived.push(...(figure.acabado === "pintada" ? ["pintada"] : ["para pintar", "sin pintar"]));
    }
    const text = normalize([item.nombre, item.categoria, item.descripcion,
      item.personalizable, ...(Array.isArray(item.etiquetas) ? item.etiquetas : []),
      ...derived].join(" "));
    return words.every((word) => text.includes(word));
  });
}
