/**
 * Estados de carga de VICUNIA. Script clásico y pequeño: se ejecuta antes que los módulos y el 3D.
 *  - Molde de la pieza con el nombre del cliente en [data-molde].
 *  - Siluetas de fotos hasta que llega cada imagen.
 *  - Línea superior al cambiar de página, y descarga anticipada de la página que se va a abrir.
 */
(function () {
  "use strict";
  var raiz = document.documentElement;
  raiz.classList.add("con-carga");

  /* ---------- Molde 3D ---------- */
  var LENTO = 9000;
  var PIEZA = { llavero: "tu llavero", clicker: "tu clicker", lapiz: "tu nombre para lápiz", esfera: "tu esfera" };
  var caja = document.querySelector("[data-molde]"), estado = { forma: "llavero", nombre: "", estado: "cargando", lento: false }, svg, aviso, reloj;

  function nodo(tipo, attrs, texto) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", tipo);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (texto != null) el.textContent = texto;
    return el;
  }
  function dibuja() {
    var f = estado.forma, n = estado.nombre || "VICUNIA", piezas = [], vista;
    svg.replaceChildren();
    if (f === "clicker") {
      var letras = Array.from(n.toUpperCase().replace(/[\s-]/g, "")).slice(0, 10), paso = 96;
      while (letras.length < 2) letras.push("");
      var ancho = letras.length * paso + 26;
      piezas.push(nodo("circle", { class: "m1-linea", cx: -14, cy: 61, r: 20, "stroke-width": 11 }), nodo("rect", { class: "m1", width: ancho, height: 122, rx: 30 }));
      letras.forEach(function (l, i) {
        piezas.push(nodo("rect", { class: "m2", x: 19 + i * paso, y: 19, width: 84, height: 84, rx: 20 }),
          nodo("text", { class: "m1", x: 61 + i * paso, y: 81, "text-anchor": "middle", style: "font-size:58px" }, l));
      });
      vista = [-42, -6, ancho + 48, 134];
      svg.append.apply(svg, piezas);
    } else {
      var texto = nodo("text", { class: "m2", x: 0, y: 0 }, n);
      svg.append(texto);
      var b = texto.getBBox(), w = b.width || n.length * 54, medio = -34;
      if (f === "esfera") {
        var r = Math.max(w / 2 + 34, 120), cx = w / 2;
        svg.prepend(nodo("circle", { class: "m1-linea", cx: cx, cy: medio - r - 34, r: 14, "stroke-width": 8 }),
          nodo("rect", { class: "m1", x: cx - 26, y: medio - r - 22, width: 52, height: 36, rx: 8 }), nodo("circle", { class: "m1", cx: cx, cy: medio, r: r }));
        vista = [cx - r - 6, medio - r - 56, r * 2 + 12, r * 2 + 62];
      } else {
        svg.prepend(nodo("text", { class: "m-sombra", x: 0, y: 0 }, n));
        if (f === "lapiz") {
          svg.prepend(nodo("path", { class: "m1", d: "M-120 " + (medio - 15) + "H" + (w + 80) + "L" + (w + 126) + " " + medio + "L" + (w + 80) + " " + (medio + 15) + "H-120Z" }));
          vista = [-122, -104, w + 250, 148];
        } else {
          svg.prepend(nodo("circle", { class: "m1-linea", cx: -36, cy: medio, r: 19, "stroke-width": 11 }));
          vista = [-64, -104, w + 86, 148];
        }
      }
    }
    svg.setAttribute("viewBox", vista.join(" "));
  }
  function avisa() {
    var e = estado.estado, texto = e === "red" ? "No pudimos cargar la vista 3D. Revisa tu conexión."
      : e === "sin3d" ? "Tu navegador no muestra el 3D, pero puedes diseñarlo y pedirlo igual."
      : e === "listo" ? "" : estado.lento ? "Tu conexión está lenta. Puedes seguir eligiendo mientras carga."
      : "Armando " + (PIEZA[estado.forma] || "tu pieza") + "…";
    if (aviso.textContent !== texto) aviso.textContent = texto;
    caja.dataset.estado = e; caja.dataset.forma = estado.forma;
  }
  function vigila() {
    clearTimeout(reloj); estado.lento = false;
    if (estado.estado === "cargando") reloj = setTimeout(function () { estado.lento = true; avisa(); }, LENTO);
  }
  var api = window.VicuniaCarga = {
    /** Dirección para «Reintentar»; cada página conserva ahí lo que el cliente ya eligió. */
    reintento: null,
    pon: function (nuevo) {
      if (!caja) return;
      var antes = Object.assign({}, estado); Object.assign(estado, nuevo);
      if (antes.estado !== estado.estado || (estado.estado === "cargando" && antes.forma !== estado.forma)) vigila();
      if (estado.estado !== "listo" && (antes.estado === "listo" || antes.forma !== estado.forma || antes.nombre !== estado.nombre)) dibuja();
      avisa();
    },
  };
  function guardado() { try { return localStorage.getItem("vicunia.clientName.v1") || ""; } catch (e) { return ""; } }
  if (caja) {
    var q = new URLSearchParams(location.search), forma = q.get("p") || q.get("tipo");
    estado.forma = PIEZA[forma] && caja.dataset.forma !== "clicker" ? forma : caja.dataset.forma || "llavero";
    estado.nombre = (q.get("word") || q.get("name") || q.get("n") || guardado() || caja.dataset.nombre || "VICUNIA").trim().slice(0, 16);
    svg = nodo("svg", { "aria-hidden": "true", focusable: "false" });
    aviso = document.createElement("p"); aviso.className = "molde-aviso"; aviso.setAttribute("role", "status");
    var boton = document.createElement("button"); boton.type = "button"; boton.textContent = "Reintentar";
    boton.addEventListener("click", function () { var u = api.reintento && api.reintento(); if (u) location.assign(u); else location.reload(); });
    caja.append(svg, aviso, boton);
    dibuja(); avisa(); vigila();
    if (document.fonts) document.fonts.addEventListener("loadingdone", function () { if (estado.estado !== "listo") dibuja(); });
  }

  /* ---------- Siluetas de fotos ---------- */
  var MARCOS = ".catalog-media,.catalog-detail-media,.foto,.souvenir-card-media,.par figure,.neg figure", vistas = new Set();
  function marca(img, falla) {
    var marco = img.closest && img.closest(MARCOS);
    if (!marco || marco.querySelector("img") !== img) return;
    marco.classList.add("lista"); marco.classList.toggle("sin-foto", falla);
    if (!falla) vistas.add(img.currentSrc || img.src);
  }
  function revisa(marco) {
    var img = marco.querySelector("img");
    if (!img) return;
    if (vistas.has(img.src)) return marca(img, false);
    if (img.complete && img.currentSrc) return marca(img, !img.naturalWidth);
    marco.classList.remove("lista", "sin-foto");
  }
  document.addEventListener("load", function (e) { if (e.target.tagName === "IMG") marca(e.target, false); }, true);
  document.addEventListener("error", function (e) { if (e.target.tagName === "IMG") marca(e.target, true); }, true);
  new MutationObserver(function (cambios) {
    var marcos = new Set();
    cambios.forEach(function (c) {
      c.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        var dentro = n.closest(MARCOS); if (dentro) marcos.add(dentro);
        n.querySelectorAll(MARCOS).forEach(function (m) { marcos.add(m); });
      });
    });
    marcos.forEach(revisa);
  }).observe(raiz, { childList: true, subtree: true });
  document.querySelectorAll(MARCOS).forEach(revisa);

  /* ---------- Cambio de página ---------- */
  function quita() { document.querySelectorAll(".pasando").forEach(function (l) { l.remove(); }); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target === "_blank" || a.hasAttribute("download")) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    quita(); var linea = document.createElement("div"); linea.className = "pasando"; document.body.append(linea);
    setTimeout(quita, 15000);
  });
  addEventListener("pageshow", quita);
  if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
    var reglas = document.createElement("script"); reglas.type = "speculationrules";
    reglas.textContent = JSON.stringify({ prefetch: [{ where: { and: [{ href_matches: "/*" }, { not: { href_matches: "/admin*" } }] }, eagerness: "moderate" }] });
    document.head.append(reglas);
  }
})();
