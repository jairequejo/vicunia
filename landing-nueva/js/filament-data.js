/** Datos compartidos de filamentos para la carta pública y el panel interno. */
export const MATERIALS = ["PLA", "PETG", "ABS", "TPU", "OTRO"];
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
  return MATERIALS.includes(color?.material) ? color.material : "PLA";
}

export function stockOf(color) {
  return STOCK_STATES.includes(color?.stock) ? color.stock : "por_confirmar";
}

/** Color realmente seleccionable en el clicker: activo, PLA, con stock y publicado. */
export function isClickerReady(color) {
  return !!color && color.activo !== false && materialOf(color) === "PLA" &&
    stockOf(color) !== "agotado" && color.disponibilidad !== "agotado";
}
