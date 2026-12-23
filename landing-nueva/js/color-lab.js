/** Lectura de color desde foto. Funciones puras: sin DOM, sin red.
 *  Corrige la luz con un punto de papel blanco de la misma foto (balance por canal en luz lineal). */

/** Reflectancia típica de una hoja bond blanca: no es un blanco perfecto. */
export const PAPER_WHITE = 0.88;

export const toLinear = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const toSrgb = (v) => {
  const c = Math.min(1, Math.max(0, v));
  return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
};
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function hexToLinear(hex) {
  return [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16)));
}
export function linearToHex(rgb) {
  return "#" + rgb.map((v) => toSrgb(v).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** Diferencia perceptual aproximada (0 = igual; hasta 2 casi no se nota). */
export function colorDistance(hexA, hexB) {
  const a = oklab(hexToLinear(hexA)), b = oklab(hexToLinear(hexB));
  return 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Promedia un círculo descartando sombras entre vueltas del filamento y brillos. */
export function samplePatch({ data, width, height }, cx, cy, radius) {
  const pixels = []; let clipped = 0;
  const x0 = Math.max(0, Math.floor(cx - radius)), x1 = Math.min(width - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius)), y1 = Math.min(height - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if ((x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) continue;
    const i = (y * width + x) * 4;
    if (Math.max(data[i], data[i + 1], data[i + 2]) >= 253) clipped++;
    const rgb = [toLinear(data[i]), toLinear(data[i + 1]), toLinear(data[i + 2])];
    pixels.push({ rgb, y: luminance(rgb) });
  }
  if (!pixels.length) return null;
  pixels.sort((a, b) => a.y - b.y);
  const from = Math.floor(pixels.length * 0.25);
  const kept = pixels.slice(from, Math.max(from + 1, Math.ceil(pixels.length * 0.8)));
  const rgb = [0, 1, 2].map((c) => kept.reduce((sum, p) => sum + p.rgb[c], 0) / kept.length);
  const at = (q) => toSrgb(pixels[Math.min(pixels.length - 1, Math.floor(pixels.length * q))].y);
  return { rgb, clipped: clipped / pixels.length, spread: at(0.9) - at(0.1) };
}

/** Devuelve el HEX corregido y qué tan confiable es la lectura. */
export function readColor(filament, paper = null) {
  const raw = linearToHex(filament.rgb);
  if (!paper) {
    return { hex: raw, raw, level: "fair", notes: ["Sin papel blanco no se corrige la luz: el color puede salir amarillento o azulado."] };
  }
  const rgb = filament.rgb.map((v, i) => (v / Math.max(paper.rgb[i], 0.001)) * PAPER_WHITE);
  const notes = []; let level = "good";
  const flag = (next, text) => { notes.push(text); if (next === "poor" || level === "good") level = next; };
  if (Math.max(...rgb) > 1.08) flag("poor", "El punto del papel es más oscuro que el filamento. Tócalo sobre la hoja, sin sombra.");
  if (paper.clipped > 0.05) flag("poor", "El papel salió quemado por exceso de luz. Repite la foto con menos brillo.");
  if (luminance(paper.rgb) < 0.12) flag("poor", "La foto está muy oscura. Acércate a una ventana.");
  if (Math.max(...paper.rgb) / Math.max(Math.min(...paper.rgb), 0.001) > 2.2) flag("fair", "La luz tiñe mucho la foto. La luz de día da mejor resultado.");
  if (filament.clipped > 0.1) flag("fair", "Hay brillo en el filamento. Toca una zona más pareja.");
  else if (filament.spread > 70) flag("fair", "La zona tiene luces y sombras. Toca una parte más pareja.");
  return { hex: linearToHex(rgb), raw, level, notes };
}

export function nearestColors(hex, colors = [], limit = 3) {
  return colors.filter((c) => /^#[0-9a-f]{6}$/i.test(c?.hex || ""))
    .map((color) => ({ color, distance: colorDistance(hex, color.hex) }))
    .sort((a, b) => a.distance - b.distance).slice(0, limit);
}

const NAMES = [
  ["Blanco", "#F5F5F2", "⚪"], ["Marfil", "#EFE6CC", "🤍"], ["Gris claro", "#C4C6C8", "🩶"], ["Gris", "#85888C", "🩶"],
  ["Gris oscuro", "#4A4D52", "🩶"], ["Negro", "#1B1B1D", "⚫"], ["Rojo", "#D0282E", "🔴"], ["Vino", "#7A1F33", "🍷"],
  ["Coral", "#F47B67", "🪸"], ["Naranja", "#F27A1A", "🟠"], ["Durazno", "#F8C09A", "🍑"], ["Mostaza", "#D19A1C", "🌻"],
  ["Amarillo", "#F8D023", "🟡"], ["Amarillo pastel", "#F8EA9C", "💛"], ["Verde lima", "#A5D13A", "🍋"], ["Verde", "#2F9E44", "🟢"],
  ["Verde bosque", "#1E5A36", "🌲"], ["Verde menta", "#A5E0C5", "🌿"], ["Verde oliva", "#75783A", "🫒"], ["Turquesa", "#1FB5B0", "🩵"],
  ["Celeste", "#92CDF2", "🩵"], ["Azul", "#1F62C4", "🔵"], ["Azul marino", "#1D2B53", "🌌"], ["Lavanda", "#B9A7FC", "💜"],
  ["Morado", "#6D3BB0", "🟣"], ["Fucsia", "#E0368C", "🌺"], ["Rosado", "#F2A7BE", "🩷"], ["Beige", "#D8BE98", "🏜️"],
  ["Marrón", "#6E4427", "🟤"], ["Terracota", "#B5583A", "🧱"],
].map(([nombre, hex, emoji]) => ({ nombre, hex, emoji }));

/** Nombre y emoji sugeridos; quien administra puede cambiarlos. */
export function suggestName(hex) {
  const { nombre, emoji } = nearestColors(hex, NAMES, 1)[0].color;
  return { nombre, emoji };
}
