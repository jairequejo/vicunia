import { MATERIALS, STOCK_STATES, materialOf, stockOf, isClickerReady } from "./filament-data.js?v=1";

/** Resumen del panel: productos, colores, filamentos y alertas de taller. */
export function summarizeCatalog(products = [], colors = []) {
  const items = Array.isArray(products) ? products : [];
  const palette = Array.isArray(colors) ? colors : [];
  const byMaterial = Object.fromEntries(MATERIALS.map((m) => [m, 0]));
  const byMaterialStock = Object.fromEntries(MATERIALS.map((m) =>
    [m, { en_stock: 0, bajo: 0, agotado: 0, por_confirmar: 0 }]));
  const byStock = Object.fromEntries(STOCK_STATES.map((s) => [s, 0]));
  const byCategory = {};

  for (const product of items) {
    const category = product.categoria || "Sin categoría";
    byCategory[category] = (byCategory[category] || 0) + 1;
  }
  for (const color of palette) {
    const material = materialOf(color);
    const stock = stockOf(color);
    byMaterial[material] += 1;
    byMaterialStock[material][stock] += 1;
    byStock[stock] += 1;
  }

  const published = items.filter((p) => p.publicado).length;
  const active = palette.filter((c) => c.activo !== false).length;
  const clickerReady = palette.filter(isClickerReady);
  const outOfStock = palette.filter((c) => stockOf(c) === "agotado");
  const lowStock = palette.filter((c) => stockOf(c) === "bajo");
  const pendingStock = palette.filter((c) => stockOf(c) === "por_confirmar");
  const withoutBrand = palette.filter((c) => !String(c.marca || "").trim());
  const nonPla = palette.filter((c) => c.activo !== false && materialOf(c) !== "PLA");

  return {
    products: {
      total: items.length,
      published,
      drafts: items.length - published,
      withoutPrice: items.filter((p) => p.precio_pen == null || p.precio_pen === "").length,
    },
    colors: {
      total: palette.length,
      active,
      hidden: palette.length - active,
    },
    byMaterial,
    byMaterialStock,
    byStock,
    inStock: byStock.en_stock + byStock.bajo,
    byCategory,
    clickerReady,
    outOfStock,
    lowStock,
    pendingStock,
    withoutBrand,
    nonPla,
  };
}

export function stockTone(stock) {
  return ({ en_stock: "ok", bajo: "warn", agotado: "danger", por_confirmar: "neutral" })[stock] || "neutral";
}
