import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { adminServiceWorkerUrls } from "../../landing-nueva/js/admin-pwa.js";

const root = path.resolve(fileURLToPath(new URL("../../landing-nueva/", import.meta.url)));
const read = (name) => readFile(path.join(root, name), "utf8");
const exists = async (name) => { try { await access(path.join(root, name)); return true; } catch { return false; } };
const pngSize = async (name) => {
  const bytes = await readFile(path.join(root, name));
  assert.equal(bytes.toString("ascii", 1, 4), "PNG", `${name} debe ser PNG`);
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
};

test("la PWA es exclusiva del panel: solo admin.html enlaza el manifest", async () => {
  const admin = await read("admin.html");
  assert.match(admin, /<link rel="manifest" href="admin\.webmanifest">/);
  const pages = (await readdir(root)).filter((name) => name.endsWith(".html"));
  for (const page of pages.filter((name) => name !== "admin.html")) {
    const html = await read(page);
    assert.ok(!/rel=["']manifest["']/i.test(html), `${page} no debe enlazar el manifest del admin`);
  }
});

test("el manifest define una app instalable dentro de /admin con iconos reales", async () => {
  const manifest = JSON.parse(await read("admin.webmanifest"));
  assert.equal(manifest.start_url, "./admin");
  assert.equal(manifest.scope, "./admin");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.theme_color, "#B9A7FC");
  assert.equal(manifest.background_color, "#F3F0FF");
  assert.ok(manifest.name.includes("VICUNIA Admin"));
  const purposes = new Set();
  for (const icon of manifest.icons) {
    assert.ok(await exists(icon.src), `falta ${icon.src}`);
    assert.equal(await pngSize(icon.src), icon.sizes, `${icon.src} debe medir ${icon.sizes}`);
    purposes.add(icon.purpose);
  }
  assert.ok(purposes.has("any") && purposes.has("maskable"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192" && icon.purpose === "any"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512" && icon.purpose === "maskable"));
  for (const shortcut of manifest.shortcuts) {
    assert.ok(shortcut.url.startsWith("./admin?"), "los accesos directos deben quedar dentro del scope");
  }
});

test("admin.html declara PWA, CSP para el worker e icono táctil del panel", async () => {
  const admin = await read("admin.html");
  assert.match(admin, /worker-src 'self'/);
  assert.match(admin, /manifest-src 'self'/);
  assert.match(admin, /<meta name="theme-color" content="#B9A7FC">/);
  assert.match(admin, /name="apple-mobile-web-app-capable" content="yes"/);
  assert.match(admin, /rel="apple-touch-icon" href="\/assets\/brand\/admin-pwa-180\.png"/);
  assert.ok(await exists("assets/brand/admin-pwa-180.png"));
  assert.match(admin, /id="offlineBanner"/);
  assert.match(admin, /id="installApp"/);
});

test("el service worker es válido, precachea el panel y excluye la API de Supabase", async () => {
  const sw = await read("admin-sw.js");
  assert.doesNotThrow(() => new vm.Script(sw), "admin-sw.js debe tener sintaxis válida");
  assert.match(sw, /const CACHE_PREFIX = "vicunia-admin-";/);
  assert.match(sw, /const CACHE_VERSION = "v\d+";/);
  const shellBlock = sw.match(/const SHELL = \[([\s\S]*?)\];/)?.[1] || "";
  const shell = [...shellBlock.matchAll(/"\.\/([^"]+)"/g)].map((match) => match[1]);
  assert.ok(shell.includes("admin") && shell.includes("admin.html") && shell.includes("admin.webmanifest"));
  assert.ok(shell.includes("js/admin-pwa.js?v=1") && shell.includes("js/admin.js?v=10"));
  assert.ok(shell.includes("admin.css?v=10"));
  for (const entry of shell) {
    const file = entry.split("?")[0] === "admin" ? "admin.html" : entry.split("?")[0];
    assert.ok(await exists(file), `el precache referencia ${file}, que no existe`);
  }
  const adminHtml = await read("admin.html");
  for (const ref of [...adminHtml.matchAll(/(?:href|src)="((?:admin\.css|js\/admin\.js)\?v=\d+)"/g)].map((m) => m[1])) {
    assert.ok(shell.includes(ref), `el precache debe incluir ${ref} para que funcione sin conexión`);
  }
  const regexMatch = sw.match(/const API_PATH = (\/.*\/);/);
  assert.ok(regexMatch, "admin-sw.js debe declarar API_PATH");
  const apiPath = vm.runInNewContext(regexMatch[1]);
  for (const pathname of ["/rest/v1/catalogo_colores", "/auth/v1/token", "/storage/v1/object/public/x", "/realtime/v1/websocket"]) {
    assert.ok(apiPath.test(pathname), `${pathname} no debe guardarse en caché`);
  }
  assert.ok(!apiPath.test("/admin") && !apiPath.test("/js/admin.js"));
  const fetchHandler = sw.slice(sw.indexOf('addEventListener("fetch"'));
  assert.ok(fetchHandler.indexOf("if (API_PATH.test(url.pathname)) return;") < fetchHandler.indexOf("respondWith"),
    "la API debe descartarse antes de responder desde caché");
  assert.match(fetchHandler, /request\.method !== "GET"/);
});

test("la web pública no registra el service worker del panel", async () => {
  const files = (await readdir(root)).filter((name) => name.endsWith(".js") || name.endsWith(".html"));
  for (const file of files.filter((name) => name !== "admin.html" && name !== "admin-sw.js")) {
    const content = await read(file);
    if (file === "js/admin.js") continue;
    assert.ok(!/serviceWorker\.register|beforeinstallprompt/.test(content), `${file} no debe registrar la PWA`);
    assert.ok(!/rel=["']manifest["']/i.test(content), `${file} no debe enlazar el manifest`);
  }
});

test("el registro del worker resuelve el scope /admin en producción y en subruta local", () => {
  assert.deepEqual(adminServiceWorkerUrls("https://vicuniacax.com/admin"),
    { script: "https://vicuniacax.com/admin-sw.js", scope: "https://vicuniacax.com/admin" });
  assert.deepEqual(adminServiceWorkerUrls("https://vicuniacax.com/admin.html"),
    { script: "https://vicuniacax.com/admin-sw.js", scope: "https://vicuniacax.com/admin" });
  assert.deepEqual(adminServiceWorkerUrls("http://localhost:8080/landing-nueva/admin.html"),
    { script: "http://localhost:8080/landing-nueva/admin-sw.js", scope: "http://localhost:8080/landing-nueva/admin" });
  assert.deepEqual(adminServiceWorkerUrls("http://localhost:8768/admin"),
    { script: "http://localhost:8768/admin-sw.js", scope: "http://localhost:8768/admin" });
});
