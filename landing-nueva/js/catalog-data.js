import { catalogConfig } from "./catalog-config.js?v=1";

const PUBLIC_FIELDS = [
  "id", "nombre", "categoria", "linea", "familia", "piece", "imagen",
  "imagen_referencia", "width", "height", "personalizable", "tiempo_aprox",
  "descripcion", "icono", "modelo_3d_url", "tipo_imagen", "url_destino", "etiquetas",
  "precio_pen", "precio_desde", "color_ids", "emoji",
].join(",");

function validateModels(models) {
  if (!Array.isArray(models) || models.some((item) =>
    !item || typeof item.id !== "string" || !item.id.trim() ||
    typeof item.nombre !== "string" || !item.nombre.trim() ||
    typeof item.categoria !== "string" || !item.categoria.trim()
  )) {
    throw new Error("El catálogo recibido no tiene el formato esperado");
  }
  return models;
}

async function readJson(url, fetchImpl, timeoutMs, headers) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, { headers, signal: controller.signal });
    if (!response.ok) throw new Error(`No se pudo consultar el catálogo (${response.status})`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function loadCatalog({ fetchImpl = fetch, timeoutMs = 4500 } = {}) {
  const url = new URL(`/rest/v1/${catalogConfig.table}`, catalogConfig.url);
  url.search = new URLSearchParams({
    select: PUBLIC_FIELDS,
    publicado: "eq.true",
    order: "orden.asc,id.asc",
    limit: "1000",
  });
  try {
    const models = validateModels(await readJson(url.href, fetchImpl, timeoutMs, {
      apikey: catalogConfig.publishableKey,
      Accept: "application/json",
    }));
    // Una lista vacía válida permite retirar todos los productos publicados.
    return { models, source: "supabase" };
  } catch {
    console.warn("Catálogo remoto no disponible; se usará el catálogo local de VICUNIA.");
  }

  const local = await readJson("data/catalogo-base.json", fetchImpl, timeoutMs);
  return { models: validateModels(local.modelos), source: "local" };
}
