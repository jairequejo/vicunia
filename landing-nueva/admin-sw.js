/* VICUNIA · Service Worker exclusivo de la PWA privada del panel (/admin).
   - Solo controla páginas dentro de su scope (/admin y /admin.html).
   - La web pública no registra este worker ni queda controlada por él.
   - Nunca guarda respuestas de Supabase, Auth ni Storage (tampoco las del servidor de pruebas local). */
const CACHE_PREFIX = "vicunia-admin-";
const CACHE_VERSION = "v10";
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const SCRIPT_URL = new URL(self.location.href);
const BASE = new URL("./", SCRIPT_URL).pathname;
const SCOPE = new URL(self.registration.scope).pathname;
const SHELL = [
  "./admin",
  "./admin.html",
  "./admin.webmanifest",
  "./styles.css?v=36",
  "./admin.css?v=11",
  "./assets/brand/admin-pwa-180.png",
  "./assets/brand/admin-pwa-192.png",
  "./assets/brand/admin-pwa-512.png",
  "./assets/brand/admin-pwa-maskable-512.png",
  "./assets/brand/favicon-96.png?v=2",
  "./assets/mascota-oficial/saludo-512.webp",
  "./vendor/supabase-2.121.0.js",
  "./js/catalog-config.js?v=1",
  "./js/catalog-utils.js?v=1",
  "./js/filament-data.js?v=3",
  "./js/admin-validation.js?v=5",
  "./js/admin-dashboard.js?v=5",
  "./js/admin-api.js?v=4",
  "./js/color-lab.js?v=1",
  "./js/color-lab-ui.js?v=1",
  "./js/admin-pwa.js?v=1",
  "./js/admin.js?v=11",
  "./js/admin-orders.js?v=2",
  "./js/portada.js?v=1",
  "./js/pedido-datos.js?v=1",
];
const STATIC_PREFIXES = ["assets/", "js/", "vendor/"];
const STATIC_FILES = ["styles.css", "admin.css", "admin.webmanifest"];
const API_PATH = /^\/(?:rest|auth|storage|realtime)\/v1(?:\/|$)/;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(SHELL.map((url) => cache.add(new Request(url, { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

function isAdminScope(pathname) {
  return pathname.startsWith(SCOPE);
}

function isStaticAsset(pathname) {
  if (!pathname.startsWith(BASE)) return false;
  const relative = pathname.slice(BASE.length);
  return STATIC_FILES.includes(relative) || STATIC_PREFIXES.some((prefix) => relative.startsWith(prefix));
}

async function safePut(cache, request, response) {
  if (!response || !response.ok || response.type !== "basic" || response.redirected) return;
  try { await cache.put(request, response.clone()); } catch { /* almacenamiento lleno o respuesta no cacheable */ }
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  let response;
  try {
    response = await fetch(request);
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    const shell = (await cache.match(new URL("./admin", SCRIPT_URL).href)) ||
      (await cache.match(new URL("./admin.html", SCRIPT_URL).href));
    if (shell) return shell;
    return new Response("Sin conexión. Abre el panel con internet al menos una vez para guardarlo en tu dispositivo.",
      { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  await safePut(cache, request, response);
  return response;
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(async (response) => { await safePut(cache, request, response); return response; })
    .catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const response = await network;
  if (response) return response;
  return new Response("", { status: 504, statusText: "Sin conexión" });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (API_PATH.test(url.pathname)) return;
  if (url.pathname === SCRIPT_URL.pathname) return;
  if (request.mode === "navigate") {
    if (isAdminScope(url.pathname)) event.respondWith(networkFirst(request));
    return;
  }
  if (isStaticAsset(url.pathname)) event.respondWith(staleWhileRevalidate(event, request));
});
