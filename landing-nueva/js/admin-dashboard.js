import { STOCK_STATES, STOCK_LABELS, AVAILABILITY_LABELS, materialOf, materialOptions, normalizeMaterial, isPla, stockOf, isClickerReady } from "./filament-data.js?v=2";

const sameMaterial = (color, material) => materialOf(color).toLowerCase() === material.toLowerCase();
const normalizeText = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Resumen del panel: productos, colores, filamentos y alertas de taller. */
export function summarizeCatalog(products = [], colors = []) {
  const items = Array.isArray(products) ? products : [];
  const palette = Array.isArray(colors) ? colors : [];
  const byMaterial = Object.fromEntries(materialOptions(palette).map((m) => [m, 0]));
  const byMaterialStock = Object.fromEntries(materialOptions(palette).map((m) =>
    [m, { en_stock: 0, bajo: 0, agotado: 0, por_confirmar: 0 }]));
  const byStock = Object.fromEntries(STOCK_STATES.map((s) => [s, 0]));
  const byCategory = {};

  for (const product of items) {
    const category = product.categoria || "Sin categoría";
    byCategory[category] = (byCategory[category] || 0) + 1;
  }
  for (const color of palette) {
    const material = normalizeMaterial(materialOf(color), palette);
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
  const nonPla = palette.filter((c) => c.activo !== false && !isPla(c));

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

/** Conteos para los filtros del panel de colores: material y stock (incluye "clicker"). */
export function countColorRows(colors = []) {
  const palette = Array.isArray(colors) ? colors : [];
  const material = { all: palette.length };
  for (const value of materialOptions(palette)) material[value] = palette.filter((color) => sameMaterial(color, value)).length;
  const stock = { all: palette.length, clicker: palette.filter(isClickerReady).length };
  for (const value of STOCK_STATES) stock[value] = palette.filter((color) => stockOf(color) === value).length;
  return { material, stock };
}

/** Filtra la lista de colores del panel por material, stock (o "clicker") y texto libre. */
export function filterColorRows(colors = [], { material = "all", stock = "all", query = "" } = {}) {
  const palette = Array.isArray(colors) ? colors : [];
  const text = normalizeText(query).trim();
  return palette.filter((color) => {
    if (material !== "all" && !sameMaterial(color, material)) return false;
    if (stock === "clicker") { if (!isClickerReady(color)) return false; }
    else if (stock !== "all" && stockOf(color) !== stock) return false;
    if (!text) return true;
    const haystack = normalizeText([
      color.nombre, color.id, color.hex, materialOf(color), color.marca,
      STOCK_LABELS[stockOf(color)], AVAILABILITY_LABELS[color.disponibilidad] || "",
    ].join(" "));
    return haystack.includes(text);
  });
}

const PRODUCT_STATUS = {
  all: () => true,
  published: (item) => !!item.publicado,
  draft: (item) => !item.publicado,
  noprice: (item) => item.precio_pen == null || item.precio_pen === "",
};

/** Conteos para los filtros de productos. */
export function countProductRows(products = []) {
  return Object.fromEntries(Object.entries(PRODUCT_STATUS).map(([key, test]) => [key, (products || []).filter(test).length]));
}

/** Filtra productos por estado, categoría y texto (todas las palabras, sin tildes). */
export function filterProductRows(products = [], { status = "all", category = "all", query = "" } = {}) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  const matches = PRODUCT_STATUS[status] || PRODUCT_STATUS.all;
  return (products || []).filter((item) => {
    if (!matches(item) || (category !== "all" && item.categoria !== category)) return false;
    const text = normalizeText([item.nombre, item.categoria, item.id, ...(item.etiquetas || [])].join(" "));
    return words.every((word) => text.includes(word));
  });
}
