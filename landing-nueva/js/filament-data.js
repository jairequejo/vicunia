/** Datos compartidos de filamentos para la carta pública y el panel interno. */
/** Material base y sus tipos. En el panel se pueden escribir más; quedan en la carta al usarlos. */
export const MATERIAL_TYPES = {
  PLA: ["Hyper PLA", "PLA Lite", "PLA+", "PLA Mate", "PLA Silk", "PLA Galaxy", "PLA Mármol", "PLA Madera", "PLA Metálico", "PLA Translúcido", "PLA Multicolor", "PLA Glow", "PLA-CF"],
  PETG: ["Hyper PETG", "PETG HF", "PETG Translúcido", "PETG-CF"],
  ABS: ["Hyper ABS", "ABS+", "ABS-GF"],
  TPU: ["TPU 95A", "TPU 85A", "TPU para AMS"],
  OTRO: ["ASA", "Nylon", "PC", "PVA"],
};
export const FAMILIES = Object.keys(MATERIAL_TYPES);
export const BASE_MATERIALS = FAMILIES.filter((family) => family !== "OTRO");
export const familyLabel = (family) => family === "OTRO" ? "Otros" : family;
const MATERIALS = Object.entries(MATERIAL_TYPES).flat(2);
export const MATERIAL_MAX = 40;
export const STOCK_STATES = ["en_stock", "bajo", "agotado", "por_confirmar"];
export const STOCK_LABELS = {
  en_stock: "En stock",
  bajo: "Poco stock",
  agotado: "Agotado",
  por_confirmar: "Por confirmar",
};
export const AVAILABILITY_LABELS = {
  disponible: "Disponible",
  por_confirmar: "Por confirmar",
  agotado: "Agotado",
};

export function materialOf(color) {
  const material = typeof color?.material === "string" ? color.material.trim() : "";
  return material && material.length <= MATERIAL_MAX ? material : "PLA";
}

/** «Hyper PLA», «PLA Lite» o «PLA-CF» son PLA; lo que no nombra un material base va en OTRO. */
export function familyOf(material) {
  return BASE_MATERIALS.find((family) => new RegExp(`(^|[^a-z])${family}([^a-z]|$)`, "i").test(material)) || "OTRO";
}

/** Los clickers aceptan cualquier tipo de PLA. */
export function isPla(color) {
  return familyOf(materialOf(color)) === "PLA";
}

const addMissing = (list, values) => {
  for (const value of values) if (!list.some((known) => known.toLowerCase() === value.toLowerCase())) list.push(value);
  return list;
};

/** Tipos de un material: los sugeridos más los que ya usa la carta. */
export function typesOf(family, colors = []) {
  return addMissing([family, ...MATERIAL_TYPES[family]], colors.map(materialOf).filter((material) => familyOf(material) === family));
}

/** Ordena espacios y reutiliza la forma ya registrada: «hyper  pla» → «Hyper PLA». */
export function normalizeMaterial(value, colors = []) {
  const clean = String(value ?? "").replace(/\s+/g, " ").trim();
  return addMissing([...MATERIALS], colors.map(materialOf)).find((option) => option.toLowerCase() === clean.toLowerCase()) || clean;
}

/** Un tipo escrito dentro de PLA conserva su material: «Arcoíris» → «PLA Arcoíris». */
export function composeMaterial(family, text, colors = []) {
  const type = normalizeMaterial(text, colors);
  return !type || family === "OTRO" || familyOf(type) !== "OTRO" ? type : normalizeMaterial(`${family} ${type}`, colors);
}

const cleanBrand = (value) => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 60) : "";

/** Marcas para elegir: primero las usadas hace poco en este equipo y luego las de la carta. */
export function brandsOf(colors = [], recent = []) {
  return addMissing([], [...recent, ...colors.map((color) => color.marca)].map(cleanBrand).filter(Boolean));
}

/** Reutiliza la forma ya guardada: «bambu lab» → «Bambu Lab». */
export function normalizeBrand(value, brands = []) {
  const brand = cleanBrand(value);
  return brands.find((known) => known.toLowerCase() === brand.toLowerCase()) || brand;
}

export function stockOf(color) {
  return STOCK_STATES.includes(color?.stock) ? color.stock : "por_confirmar";
}

/** Color realmente seleccionable en el clicker: activo, PLA, con stock y publicado. */
export function isClickerReady(color) {
  return !!color && color.activo !== false && isPla(color) &&
    stockOf(color) !== "agotado" && color.disponibilidad !== "agotado";
}
