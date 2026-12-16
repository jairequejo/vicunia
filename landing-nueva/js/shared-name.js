/**
 * Memoria compartida del nombre del cliente entre el Estudio Clicker 3D
 * y las sugerencias de piezas personalizadas (Lápiz 3D, Llavero y Bola de Nieve).
 */

export const NAME_STORAGE_KEY = 'vicunia.clientName.v1';

const ALLOWED_RE = /[^A-Z0-9ÁÉÍÓÚÜÑ -]/g;

/** Limpia y normaliza el nombre manteniendo caracteres imprimibles legibles. */
export function sanitizeClientName(raw, maxLen = 18) {
  return String(raw || '')
    .trim()
    .toLocaleUpperCase('es')
    .normalize('NFC')
    .replace(ALLOWED_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/** Lee el nombre guardado previamente en localStorage si existe. */
export function getSavedName() {
  if (typeof localStorage === 'undefined') return '';
  try {
    return sanitizeClientName(localStorage.getItem(NAME_STORAGE_KEY) || '');
  } catch {
    return '';
  }
}

/** Guarda el nombre en localStorage cuando tiene al menos un carácter alfanumérico. */
export function saveClientName(raw) {
  const clean = sanitizeClientName(raw);
  if (!/[A-Z0-9ÁÉÍÓÚÜÑ]/.test(clean)) return clean;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(NAME_STORAGE_KEY, clean);
    } catch {
      /* almacenamiento no disponible */
    }
  }
  return clean;
}

/** Resuelve el nombre inicial priorizando URL (?word / ?name) y luego localStorage. */
export function resolveInitialName(fallback = 'VICUNIA') {
  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = sanitizeClientName(params.get('word') || params.get('name') || '');
      if (fromUrl) {
        saveClientName(fromUrl);
        return fromUrl;
      }
    } catch {
      /* sin query string válida */
    }
  }
  return getSavedName() || sanitizeClientName(fallback) || 'VICUNIA';
}
