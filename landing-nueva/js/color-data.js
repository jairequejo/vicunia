import { catalogConfig } from "./catalog-config.js?v=1";

export function isCatalogColor(color) {
  return color && typeof color.id === "string" && typeof color.nombre === "string" &&
    /^#[0-9a-f]{6}$/i.test(color.hex) && typeof color.emoji === "string" &&
    ["disponible", "por_confirmar", "agotado"].includes(color.disponibilidad);
}

export async function loadCatalogColors({ fetchImpl = fetch, timeoutMs = 4500 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = new URL("/rest/v1/catalogo_colores", catalogConfig.url);
    url.search = new URLSearchParams({ select: "id,nombre,hex,emoji,acabado,disponibilidad,en_base,orden,activo",
      activo: "eq.true", order: "orden.asc,id.asc", limit: "500" });
    const response = await fetchImpl(url.href, { headers: { apikey: catalogConfig.publishableKey }, signal: controller.signal });
    if (!response.ok) throw new Error("Colores no disponibles");
    const colors = await response.json();
    if (!Array.isArray(colors) || !colors.every(isCatalogColor)) throw new Error("Formato de colores no válido");
    return { colors, source: "supabase" };
  } catch { return { colors: [], source: "unavailable" }; }
  finally { clearTimeout(timer); }
}

export function productColors(product, colors) {
  if (!Array.isArray(product.color_ids) || !product.color_ids.length) return [];
  return colors.filter(color => product.color_ids.includes(color.id));
}
