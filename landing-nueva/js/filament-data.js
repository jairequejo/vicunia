/** Datos compartidos de filamentos para la carta pública y el panel interno. */
/** Opciones sugeridas; el panel también permite escribir otras. */
export const MATERIALS = ["PLA", "Hyper PLA", "PLA Lite", "PLA+", "PLA Silk", "PLA Mate", "PETG", "ABS", "TPU", "OTRO"];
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

/** Hyper PLA, PLA Lite, PLA+… cuentan como PLA para los clickers. */
export function isPla(color) {
  return /(^|[^a-z])pla([^a-z]|$)/i.test(materialOf(color));
}

/** Materiales sugeridos más los que ya usa la carta, sin repetir por mayúsculas. */
export function materialOptions(colors = []) {
  const options = [...MATERIALS];
  for (const color of colors) {
    const material = materialOf(color);
    if (!options.some((option) => option.toLowerCase() === material.toLowerCase())) options.push(material);
  }
  return options;
}

/** Ordena espacios y reutiliza la forma ya registrada: «hyper  pla» → «Hyper PLA». */
export function normalizeMaterial(value, colors = []) {
  const clean = String(value ?? "").replace(/\s+/g, " ").trim();
  return materialOptions(colors).find((option) => option.toLowerCase() === clean.toLowerCase()) || clean;
}

export function stockOf(color) {
  return STOCK_STATES.includes(color?.stock) ? color.stock : "por_confirmar";
}

/** Color realmente seleccionable en el clicker: activo, PLA, con stock y publicado. */
export function isClickerReady(color) {
  return !!color && color.activo !== false && isPla(color) &&
    stockOf(color) !== "agotado" && color.disponibilidad !== "agotado";
}
