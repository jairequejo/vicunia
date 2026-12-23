/** PWA exclusiva del panel VICUNIA: service worker con scope /admin, instalación y conexión. */
const STANDALONE = typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

export function adminServiceWorkerUrls(href = location.href) {
  const script = new URL("admin-sw.js", href);
  return { script: script.href, scope: new URL("./admin", script).href };
}

export function registerAdminServiceWorker({ onUpdate } = {}) {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
  const { script, scope } = adminServiceWorkerUrls();
  navigator.serviceWorker.register(script, { scope, updateViaCache: "none" })
    .then((registration) => {
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) onUpdate?.();
        });
      });
    })
    .catch(() => { /* Sin service worker el panel sigue funcionando con red normal. */ });
}

export function setupInstallButton(button) {
  if (!button) return;
  let deferred = null;
  const refresh = () => { button.hidden = STANDALONE || !deferred; };
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event;
    refresh();
  });
  window.addEventListener("appinstalled", () => { deferred = null; refresh(); });
  button.addEventListener("click", async () => {
    if (!deferred) return;
    const promptEvent = deferred;
    deferred = null;
    button.disabled = true;
    try {
      promptEvent.prompt();
      await promptEvent.userChoice.catch(() => null);
    } finally {
      button.disabled = false;
      refresh();
    }
  });
  refresh();
}

export function setupConnectionBanner(banner) {
  if (!banner) return;
  const sync = () => { banner.hidden = navigator.onLine; };
  window.addEventListener("online", sync);
  window.addEventListener("offline", sync);
  sync();
}
