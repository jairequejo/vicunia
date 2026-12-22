export const CATEGORIES = [
  "Llaveros y clickers", "Escolar y escritorio", "Figuras y mascotas",
  "Recuerdos y eventos", "Navidad", "Cajamarca", "Para empresas",
];

const DESIGN_ROUTES = new Set([
  "clicker.html", "personalizar.html?tipo=llavero", "personalizar.html?tipo=lapiz",
  "personalizar.html?tipo=esfera",
]);

export function designHref(item) {
  const clean = typeof item.url_destino === "string" ? item.url_destino.replace(/\.html(?=\?|$)/, "") : null;
  const allowed = [...DESIGN_ROUTES].map(route => route.replace(/\.html(?=\?|$)/, ""));
  return allowed.includes(clean) ? clean : null;
}

export function quoteHref(item) {
  const text = ["Hola VICUNIA, quiero cotizar:", `- Producto: ${item.nombre}`,
    `- Personalización: ${item.personalizable || "A coordinar"}`,
    "- Cantidad:", "- Fecha en que lo necesito:"].join("\n");
  return `https://wa.me/51907677175?text=${encodeURIComponent(text)}`;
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

export function filterProducts(items, { category = "all", audience = "all", query = "" } = {}) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    if (category !== "all" && item.categoria !== category) return false;
    const business = item.linea?.includes("Empresas");
    const personal = item.linea?.includes("Personas");
    if (audience === "empresas" && !business) return false;
    if (audience === "personas" && !personal) return false;
    const text = normalize([item.nombre, item.categoria, item.descripcion,
      item.personalizable, ...(Array.isArray(item.etiquetas) ? item.etiquetas : [])].join(" "));
    return words.every((word) => text.includes(word));
  });
}
