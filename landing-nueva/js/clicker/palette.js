import { loadCatalogColors } from "../color-data.js?v=4";
import { materialOf, stockOf, isPla } from "../filament-data.js?v=2";

/**
 * Carta de colores de los personalizadores de VICUNIA.
 * Supabase proporciona los colores administrados y su disponibilidad.
 * Los valores base son referencias para la vista previa cuando no hay conexión.
 */

const FALLBACK_COLOR = { id: 'por-confirmar', name: 'Por confirmar', hex: '#F3F0E9', emoji: '🎨', finish: 'mate', disponibilidad: 'por_confirmar' };

export const FILAMENTS = [
  { id: 'blanco', name: 'Blanco', hex: '#F3F0E9', finish: 'mate', emoji: '⚪' },
  { id: 'crema', name: 'Crema / Marfil', hex: '#EFE6CC', finish: 'mate', emoji: '🤍' },
  { id: 'rosa-pastel', name: 'Rosa pastel', hex: '#EEB5C4', finish: 'mate', emoji: '🩷' },
  { id: 'fucsia', name: 'Fucsia', hex: '#F04692', finish: 'mate', emoji: '🌺' },
  { id: 'rojo', name: 'Rojo vibrante', hex: '#EC4138', finish: 'mate', emoji: '🔴' },
  { id: 'naranja', name: 'Naranja brillante', hex: '#F88E2B', finish: 'mate', emoji: '🟠' },
  { id: 'amarillo-girasol', name: 'Amarillo girasol', hex: '#F2C91D', finish: 'mate', emoji: '🟡' },
  { id: 'amarillo-limon', name: 'Amarillo limón', hex: '#F7E308', finish: 'mate', emoji: '🍋' },
  { id: 'verde-bosque', name: 'Verde bosque', hex: '#1E6B3A', finish: 'mate', emoji: '🌲' },
  { id: 'verde', name: 'Verde esmeralda', hex: '#0EB55B', finish: 'mate', emoji: '🟢' },
  { id: 'turquesa', name: 'Verde turquesa', hex: '#00C19A', finish: 'mate', emoji: '💎' },
  { id: 'celeste', name: 'Celeste pastel', hex: '#80C2F7', finish: 'mate', emoji: '🩵' },
  { id: 'azul', name: 'Azul vibrante', hex: '#0E77E8', finish: 'mate', emoji: '🔵' },
  { id: 'lila', name: 'Lila / Lavanda', hex: '#BC7BE2', finish: 'mate', emoji: '💜' },
  { id: 'violeta', name: 'Violeta vibrante', hex: '#6C3ED6', finish: 'mate', emoji: '🟣' },
  { id: 'terracota', name: 'Terracota', hex: '#A6562E', finish: 'mate', emoji: '🤎' },
  { id: 'negro', name: 'Negro', hex: '#1B1B1A', finish: 'mate', emoji: '⚫' }
];

export const BASE_COLORS = [
  { id: 'blanco', name: 'Blanco', hex: '#F3F0E9', finish: 'mate', emoji: '⚪' },
  { id: 'negro', name: 'Negro', hex: '#1B1B1A', finish: 'mate', emoji: '⚫' }
];

/** Formas incluidas en la malla real: todas existen como relieve imprimible. */
export const SYMBOLS = [
  { id: 'heart', name: 'Corazón' },
  { id: 'star', name: 'Estrella' },
  { id: 'paw', name: 'Huella' },
  { id: 'cat', name: 'Gato' },
  { id: 'cloud', name: 'Nube' },
  { id: 'fire', name: 'Fuego' },
  { id: 'lightning', name: 'Rayo' },
  { id: 'moon', name: 'Luna' },
  { id: 'music', name: 'Nota musical' },
  { id: 'flower', name: 'Flor' },
  { id: 'clover', name: 'Trébol' },
  { id: 'ribbon', name: 'Lazo' },
  { id: 'duck', name: 'Pato' },
  { id: 'coffee', name: 'Café' },
  { id: 'airplane', name: 'Avión' }
];

/** Caracteres que la malla trae como relieve. */
export const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÁÉÍÓÚÜÑ&?!@$:;';

const CAP_BY_ID = new Map(FILAMENTS.map((c) => [c.id, c]));
const BASE_BY_ID = new Map(BASE_COLORS.map((c) => [c.id, c]));
const HEX = /^#[0-9a-f]{6}$/i;

function rebuildMaps() {
  CAP_BY_ID.clear();
  FILAMENTS.forEach((c) => CAP_BY_ID.set(c.id, c));
  BASE_BY_ID.clear();
  BASE_COLORS.forEach((c) => BASE_BY_ID.set(c.id, c));
}

function applyPaletteData(filaments, bases) {
  if (!Array.isArray(filaments)) return false;
  FILAMENTS.splice(0, FILAMENTS.length, ...filaments);
  if (Array.isArray(bases)) {
    BASE_COLORS.splice(0, BASE_COLORS.length, ...bases);
  }
  rebuildMaps();
  return true;
}

const paletteLoads = new Map();

/**
 * La carta administrada en Supabase es la fuente de colores y disponibilidad.
 * `material: 'PLA'` deja solo la familia PLA: Hyper PLA, PLA Lite, etc. (regla de los clickers).
 * La base del clicker acepta cualquier material: manda la casilla «usar para la base» del panel.
 * Los colores sin stock en el taller se retiran de la carta pública.
 */
export function loadPalette({ material = null } = {}) {
  const key = material || 'all';
  if (paletteLoads.has(key)) return paletteLoads.get(key);
  const promise = (async () => {
    const { colors, source } = await loadCatalogColors();
    if (source !== 'supabase') return false;
    const usable = colors.filter(c => stockOf(c) !== 'agotado' && (!material || (material === 'PLA' ? isPla(c) : materialOf(c) === material)));
    const asFilament = (c) => ({ id: c.id, name: c.nombre, hex: c.hex, emoji: c.emoji,
      finish: c.acabado, disponibilidad: c.disponibilidad, material: materialOf(c), stock: stockOf(c) });
    return applyPaletteData(usable.map(asFilament), colors.filter(c => c.en_base && stockOf(c) !== 'agotado').map(asFilament));
  })();
  paletteLoads.set(key, promise);
  return promise;
}

export function colorReference(color) {
  const label = { disponible: 'Disponible', por_confirmar: 'Por confirmar', agotado: 'Agotado' };
  return `${color.emoji || '🎨'} ${color.name} (${color.hex}) · ${label[color.disponibilidad] || 'Por confirmar'}`;
}

const custom = (hex) => ({
  id: hex.toLowerCase(),
  name: 'Color propio',
  hex: hex.toUpperCase(),
  finish: 'mate'
});

const LEGACY_ALIASES = {
  rosado: 'fucsia',
  lavanda: 'lila',
  'azul-hielo': 'celeste',
  lima: 'verde-bosque',
  'verde-lima': 'verde-bosque',
  'verde-sierra': 'verde',
  coral: 'rojo',
  marfil: 'crema',
  arena: 'crema',
  'marmol-blanco': 'blanco',
  plata: 'blanco',
  granate: 'rojo',
  oro: 'amarillo-girasol',
  seda: 'amarillo-girasol',
  mango: 'amarillo-girasol',
  marron: 'terracota'
};

/** Un código presente en la carta manda; el alias solo cubre enlaces antiguos. */
const resolveId = (id) => (CAP_BY_ID.has(id) || BASE_BY_ID.has(id) ? id : LEGACY_ALIASES[id] || id);

export function capColor(id) {
  if (typeof id === 'string' && HEX.test(id)) return custom(id);
  const resolved = resolveId(id);
  return CAP_BY_ID.get(resolved) || FILAMENTS[0] || FALLBACK_COLOR;
}

export function baseColor(id) {
  if (typeof id === 'string' && HEX.test(id)) return custom(id);
  const resolved = resolveId(id);
  return BASE_BY_ID.get(resolved) || CAP_BY_ID.get(resolved) || BASE_COLORS[0] || FALLBACK_COLOR;
}

export function isValidColor(id) {
  const resolved = resolveId(id);
  return (typeof id === 'string' && HEX.test(id)) || CAP_BY_ID.has(resolved) || BASE_BY_ID.has(resolved);
}

/** Emoji representativo del color de filamento para mensajes de WhatsApp. */
export function colorEmoji(id) {
  const resolved = resolveId(id);
  return (CAP_BY_ID.get(resolved) || BASE_BY_ID.get(resolved))?.emoji || '🎨';
}

/**
 * Tinta de la letra/símbolo impreso sobre una tecla.
 * Regla física VICUNIA: todas las teclas de color llevan letra blanca (#FFFDF8);
 * solo las teclas blancas/mármol blanco/marfil llevan letra negra (#1B1B1A) para que contraste.
 */
export function inkFor(hex) {
  const [r, g, b] = hexToRgb(hex);
  const lum = luminance(r, g, b);
  const spread = Math.max(r, g, b) - Math.min(r, g, b);
  if (lum >= 0.75 && spread <= 40) return '#1B1B1A';
  return '#FFFDF8';
}

/** Color de texto/ícono que contrasta sobre una muestra. */
export function contrastInk(hex) {
  const [r, g, b] = hexToRgb(hex);
  return luminance(r, g, b) > 0.55 ? '#183E36' : '#FFF8F1';
}

export function shade(hex, factor) {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return rgbToHex(clamp(r), clamp(g), clamp(b));
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function luminance(r, g, b) {
  const chan = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

/**
 * Normaliza lo que escribe la gente: mayúsculas y solo caracteres que existen
 * en la malla (letras, números, Ñ y acentos).
 */
export function normalizeChar(value) {
  if (!value) return '';
  const clean = value
    .normalize('NFC')
    .toUpperCase()
    .split('')
    .find((char) => CHARS.includes(char));
  return clean || '';
}

/** Las comillas, tildes raras y espacios no aportan nada a un llavero. */
export function normalizeWord(value) {
  return Array.from((value || '').normalize('NFC').toUpperCase())
    .filter((char) => CHARS.includes(char))
    .join('')
    .slice(0, 10);
}
