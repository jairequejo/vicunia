import { MATERIAL_MAX, STOCK_STATES } from "./filament-data.js?v=3";

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;
export const PRODUCT_TYPES = ["clicker", "llavero", "lapiz", "esfera", "figura", "recuerdo", "empresa", "regalo"];
export const FAMILIES = ["Llaveros personalizados por lote", "Recuerdos para eventos", "Regalos personalizados",
  "Merchandising de pequeño lote", "Señalética decorativa", "Displays y decoración personalizada"];

export function validMediaUrl(value) {
  if (!value) return true;
  if (/^assets\/[a-z0-9_./-]+$/i.test(value) && !value.includes("..")) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; }
  catch { return false; }
}

export function slug(value) {
  return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}

export function parseOptionalPrice(value) {
  if (value === "" || value == null) return null;
  const input = String(value).trim().replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(input)) throw new Error("Escribe un precio válido, con hasta dos decimales.");
  return Number(input);
}

export function validateProduct(input) {
  const faltan = { nombre: "Escribe el nombre del producto.", descripcion: "Escribe la descripción del producto.",
    personalizable: "Escribe qué puede personalizarse.", categoria: "Escribe la categoría del producto." };
  for (const key of ["nombre", "descripcion", "personalizable", "categoria", "linea", "familia"]) {
    if (typeof input[key] !== "string" || !input[key].trim()) throw new Error(faltan[key] || "Selecciona una familia y una línea de producto.");
  }
  if (!/^[a-z0-9][a-z0-9-]{0,89}$/.test(input.id)) throw new Error("El código usa letras minúsculas, números y guiones.");
  if (!FAMILIES.includes(input.familia) || !PRODUCT_TYPES.includes(input.piece)) throw new Error("Selecciona una familia y un tipo de producto válidos.");
  if (!validMediaUrl(input.imagen)) throw new Error("La imagen debe tener una dirección HTTPS o una ruta de assets.");
  if (!Number.isInteger(input.orden) || input.orden < 0) throw new Error("La posición debe ser un número entero positivo o cero.");
  if (input.precio_pen !== null && (!Number.isFinite(input.precio_pen) || input.precio_pen < 0)) throw new Error("Revisa el precio.");
  if (!Array.isArray(input.color_ids)) throw new Error("Revisa los colores del producto.");
  return input;
}

export function validateColor(input) {
  if (!/^[a-z0-9][a-z0-9-]{0,89}$/.test(input.id)) throw new Error("Revisa el código del color.");
  if (!input.nombre?.trim()) throw new Error("Escribe el nombre del color.");
  if (!HEX_COLOR.test(input.hex)) throw new Error("El código hexadecimal debe tener seis caracteres: #B9A7FC.");
  if (!input.emoji?.trim()) throw new Error("Añade un emoji referencial para el color.");
  if (!["disponible", "por_confirmar", "agotado"].includes(input.disponibilidad)) throw new Error("Revisa la disponibilidad.");
  if (!["mate", "seda"].includes(input.acabado)) throw new Error("Revisa el acabado.");
  if (!Number.isInteger(input.orden) || input.orden < 0) throw new Error("Revisa la posición del color.");
  const material = input.material == null ? "PLA" : String(input.material).trim();
  if (!material || material.length > MATERIAL_MAX) throw new Error(`Escribe el material, con hasta ${MATERIAL_MAX} caracteres.`);
  const stock = input.stock == null ? "por_confirmar" : input.stock;
  if (!STOCK_STATES.includes(stock)) throw new Error("Revisa el stock del taller.");
  const marca = typeof input.marca === "string" ? input.marca.trim() : "";
  if (marca.length > 60) throw new Error("La marca del filamento admite hasta 60 caracteres.");
  const stock_nota = typeof input.stock_nota === "string" ? input.stock_nota.trim() : "";
  if (stock_nota.length > 200) throw new Error("La nota de stock admite hasta 200 caracteres.");
  return { ...input, hex: input.hex.toUpperCase(), material, marca, stock, stock_nota };
}

export function portadaDraft(item, order) {
  const piece = item.piece === "funko" ? "figura" : (PRODUCT_TYPES.includes(item.piece) ? item.piece : "regalo");
  let categoria = item.categoria;
  if (categoria === "Mascotas y Regalos") categoria = /crochet|flores/i.test(item.nombre) ? "Regalos y flores" : "Figuras y mascotas";
  if (/Souvenirs|Primera Comunión/.test(categoria)) categoria = "Recuerdos y eventos";
  if (categoria === "Llaveros y Clickers") categoria = "Llaveros y clickers";
  if (categoria === "Empresas") categoria = "Para empresas";
  return validateProduct({ id: item.id, nombre: item.nombre, categoria,
    linea: item.linea?.includes("Empresas") ? "Vicunia Empresas" : "Vicunia Personas",
    familia: FAMILIES.includes(item.familia) ? item.familia : "Regalos personalizados",
    piece, descripcion: item.descripcion, personalizable: item.personalizable,
    imagen: item.imagen || null, width: item.width || null, height: item.height || null,
    tipo_imagen: item.imagen ? "Imagen referencial" : "Por encargo",
    orden: order, publicado: false, precio_pen: null, precio_desde: false,
    color_ids: [], emoji: "🎁", etiquetas: [], url_destino: null });
}
