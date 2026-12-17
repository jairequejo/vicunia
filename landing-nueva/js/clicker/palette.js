/**
 * Datos de producción del clicker.
 * La lista base son los filamentos que Vicunia tiene en carta; además se puede
 * elegir cualquier color con el selector, porque el filamento se pide por código.
 */

export const SHEET_ID = '18SaIP026gPdkxcBpeUq4QAwRZFLW80b3hhPBGzC5Nfg';
export const SHEET_TAB = 'Colores';
const SHEET_CACHE_KEY = 'vicunia.palette.v2';

export const FILAMENTS = [
  { id: 'blanco', name: 'Blanco', hex: '#F3F0E9', finish: 'mate', emoji: '⚪' },
  { id: 'marmol-blanco', name: 'Mármol blanco', hex: '#E6E2DA', finish: 'mate', emoji: '🪨' },
  { id: 'plata', name: 'Plata', hex: '#B9C0CC', finish: 'seda', emoji: '🩶' },
  { id: 'rosa-pastel', name: 'Rosa pastel', hex: '#F49AC1', finish: 'mate', emoji: '🩷' },
  { id: 'fucsia', name: 'Fucsia', hex: '#E61E7A', finish: 'mate', emoji: '🌺' },
  { id: 'rojo', name: 'Rojo', hex: '#D2262B', finish: 'mate', emoji: '🔴' },
  { id: 'granate', name: 'Granate', hex: '#7A1C2E', finish: 'mate', emoji: '🍷' },
  { id: 'violeta', name: 'Violeta', hex: '#5A4FE0', finish: 'mate', emoji: '🟣' },
  { id: 'azul', name: 'Azul', hex: '#1F4FD8', finish: 'mate', emoji: '🔵' },
  { id: 'verde', name: 'Verde', hex: '#2E9B4F', finish: 'mate', emoji: '🟢' },
  { id: 'mango', name: 'Amarillo mango', hex: '#F7B21C', finish: 'mate', emoji: '🟡' },
  { id: 'oro', name: 'Dorado (Oro)', hex: '#D9A93E', finish: 'seda', emoji: '✨' },
  { id: 'arena', name: 'Arena', hex: '#E7C39B', finish: 'mate', emoji: '🏜️' },
  { id: 'marron', name: 'Marrón', hex: '#6F4E37', finish: 'mate', emoji: '🟤' },
  { id: 'negro', name: 'Negro', hex: '#1B1B1A', finish: 'mate', emoji: '⚫' }
];

export const BASE_COLORS = [
  { id: 'blanco', name: 'Blanco', hex: '#F3F0E9', finish: 'mate', emoji: '⚪' },
  { id: 'marmol-blanco', name: 'Mármol blanco', hex: '#E6E2DA', finish: 'mate', emoji: '🪨' },
  { id: 'plata', name: 'Plata', hex: '#B9C0CC', finish: 'seda', emoji: '🩶' },
  { id: 'arena', name: 'Arena', hex: '#E7C39B', finish: 'mate', emoji: '🏜️' },
  { id: 'rosa-pastel', name: 'Rosa pastel', hex: '#F49AC1', finish: 'mate', emoji: '🩷' },
  { id: 'oro', name: 'Dorado (Oro)', hex: '#D9A93E', finish: 'seda', emoji: '✨' },
  { id: 'marron', name: 'Marrón', hex: '#6F4E37', finish: 'mate', emoji: '🟤' },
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
  if (!Array.isArray(filaments) || !filaments.length) return false;
  FILAMENTS.splice(0, FILAMENTS.length, ...filaments);
  if (Array.isArray(bases) && bases.length) {
    BASE_COLORS.splice(0, BASE_COLORS.length, ...bases);
  }
  rebuildMaps();
  return true;
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parsePaletteCsv(csv) {
  const lines = String(csv || '').split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return null;
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name) => headers.indexOf(name);
  const iId = idx('id');
  const iName = idx('nombre') >= 0 ? idx('nombre') : idx('name');
  const iHex = idx('hex');
  const iFinish = idx('acabado') >= 0 ? idx('acabado') : idx('finish');
  const iBase = idx('en_base') >= 0 ? idx('en_base') : idx('base');
  const iActive = idx('activo') >= 0 ? idx('activo') : idx('active');
  if (iId < 0 || iName < 0 || iHex < 0) return null;

  const truthy = (v) => /^(si|sí|true|1|yes|x)$/i.test(String(v || '').trim());
  const filaments = [];
  const bases = [];

  for (let r = 1; r < lines.length; r += 1) {
    const cols = parseCsvLine(lines[r]);
    const id = (cols[iId] || '').trim().toLowerCase();
    const name = (cols[iName] || '').trim();
    const rawHex = (cols[iHex] || '').trim();
    const hex = rawHex.startsWith('#') ? rawHex.toUpperCase() : `#${rawHex.toUpperCase()}`;
    if (!id || !name || !HEX.test(hex)) continue;
    const active = iActive < 0 ? true : truthy(cols[iActive]);
    if (!active) continue;
    const finish = (iFinish >= 0 && cols[iFinish] ? cols[iFinish] : 'mate').toLowerCase() === 'seda' ? 'seda' : 'mate';
    const item = { id, name, hex, finish };
    filaments.push(item);
    if (iBase >= 0 && truthy(cols[iBase])) bases.push(item);
  }
  return filaments.length ? { filaments, bases } : null;
}

// Aplica caché local inmediata si existe
try {
  const cached = typeof localStorage !== 'undefined' ? JSON.parse(localStorage.getItem(SHEET_CACHE_KEY) || 'null') : null;
  if (cached?.filaments?.length) applyPaletteData(cached.filaments, cached.bases);
} catch {
  /* sin caché */
}

let sheetLoadPromise = null;

/** Carga los colores desde Google Sheets (CSV público) con caché y respaldo local. */
export function loadPalette() {
  if (sheetLoadPromise) return sheetLoadPromise;
  sheetLoadPromise = (async () => {
    if (!SHEET_ID || typeof fetch !== 'function') return false;
    const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(SHEET_ID)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(SHEET_TAB)}`;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 7000) : 0;
    try {
      const res = await fetch(url, { signal: controller?.signal, cache: 'no-store' });
      if (!res.ok) return false;
      const text = await res.text();
      if (text.trim().startsWith('<')) return false; // HTML de login si la hoja aún es privada
      const parsed = parsePaletteCsv(text);
      if (!parsed) return false;
      applyPaletteData(parsed.filaments, parsed.bases);
      try {
        localStorage.setItem(SHEET_CACHE_KEY, JSON.stringify(parsed));
      } catch {
        /* sin cuota */
      }
      return true;
    } catch {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  })();
  return sheetLoadPromise;
}

const custom = (hex) => ({
  id: hex.toLowerCase(),
  name: 'Color propio',
  hex: hex.toUpperCase(),
  finish: 'mate'
});

const LEGACY_ALIASES = {
  rosado: 'fucsia',
  seda: 'oro',
  marfil: 'blanco',
  lavanda: 'violeta',
  'azul-hielo': 'azul',
  turquesa: 'verde',
  lima: 'verde',
  naranja: 'mango',
  coral: 'rosa-pastel',
  'verde-sierra': 'verde'
};

export function capColor(id) {
  if (typeof id === 'string' && HEX.test(id)) return custom(id);
  const resolved = LEGACY_ALIASES[id] || id;
  return CAP_BY_ID.get(resolved) || FILAMENTS[0];
}

export function baseColor(id) {
  if (typeof id === 'string' && HEX.test(id)) return custom(id);
  const resolved = LEGACY_ALIASES[id] || id;
  return BASE_BY_ID.get(resolved) || CAP_BY_ID.get(resolved) || BASE_COLORS[0];
}

export function isValidColor(id) {
  const resolved = LEGACY_ALIASES[id] || id;
  return (typeof id === 'string' && HEX.test(id)) || CAP_BY_ID.has(resolved) || BASE_BY_ID.has(resolved);
}

/** Emoji representativo del color de filamento para mensajes de WhatsApp. */
export function colorEmoji(id) {
  const resolved = LEGACY_ALIASES[id] || id;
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
