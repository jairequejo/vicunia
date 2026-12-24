import assert from "node:assert/strict";
import test from "node:test";
import { readFile, access } from "node:fs/promises";
import { CATEGORIES, filterProducts, designHref, quoteHref, productKind, figureInfo, enrichProduct } from "../../landing-nueva/js/catalog-utils.js";
import { sectionsHtml, sizesFor, designUrl, keysHtml } from "../../landing-nueva/js/catalog-view.js";

const data = JSON.parse(await readFile(new URL("../../landing-nueva/data/catalogo-base.json", import.meta.url)));
const products = data.modelos;

test("26 opciones en siete categorías, sin los cuatro productos excluidos ni precios", () => {
  assert.equal(products.length, 26);
  assert.equal(new Set(products.map((p) => p.id)).size, 26);
  assert.deepEqual([...new Set(products.map((p) => p.categoria))].sort(), [...CATEGORIES].sort());
  assert.ok(!JSON.stringify(products).match(/loki|sil[aá]bica|ferreter[ií]a|gnomo|hello.?kitty|alianza|hulk|k.?pop/i));
  assert.ok(products.every((p) => !Object.keys(p).some((key) => /price|precio/.test(key))));
});

test("buscador sin tildes y combinado con categoría y público", () => {
  assert.ok(filterProducts(products, { query: "lapiz" }).length >= 1);
  assert.ok(filterProducts(products, { query: "graduacion" }).length >= 1);
  assert.equal(filterProducts(products, { audience: "empresas" }).length, 3);
  assert.equal(filterProducts(products, { audience: "empresas", category: "Navidad" }).length, 0);
  assert.equal(filterProducts(products, { category: "Cajamarca" }).length, 2);
  assert.equal(filterProducts(products, { query: "noexiste123456" }).length, 0);
});

test("las cotizaciones incluyen el producto y usan el WhatsApp oficial", () => {
  for (const product of products) {
    const url = new URL(quoteHref(product));
    assert.equal(url.origin, "https://wa.me");
    assert.equal(url.pathname, "/51907677175");
    assert.ok(url.searchParams.get("text").includes(product.nombre));
  }
});

test("solo se abren las rutas de personalización implementadas", () => {
  assert.equal(designHref({ url_destino: "javascript:alert(1)" }), null);
  assert.equal(designHref({ url_destino: "https://example.org" }), null);
  assert.equal(designHref({ url_destino: "personalizar.html?tipo=lapiz" }), "personalizar?tipo=lapiz");
});

test("todas las fotos y vistas referenciadas existen", async () => {
  for (const product of products) {
    if (product.imagen) await access(new URL(`../../landing-nueva/${product.imagen}`, import.meta.url));
    assert.ok(["Foto de muestra", "Vista 3D referencial", "Por encargo"].includes(product.tipo_imagen));
    assert.ok(CATEGORIES.includes(product.categoria));
  }
});

test("separa piezas reales, diseños de muestra y encargos", () => {
  const counts = products.reduce((acc, item) => {
    const kind = productKind(item);
    acc[kind] = (acc[kind] || 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(counts, { real: 3, encargo: 3, muestra: 20 });
  assert.equal(filterProducts(products, { kind: "real" }).length, 3);
  assert.equal(filterProducts(products, { kind: "muestra" }).length, 20);
  assert.equal(filterProducts(products, { kind: "encargo" }).length, 3);
  assert.ok(filterProducts(products, { kind: "real" }).every((item) => item.tipo_imagen === "Foto de muestra"));
  const enriched = enrichProduct(products.find((item) => item.id === "mascota-dorada-real"));
  assert.equal(enriched.kindLabel, "Foto real");
  assert.match(enriched.kindHint, /pieza real/i);
});

test("figuras: estilo Funko o realista, para pintar o ya pintadas", () => {
  const figures = products.filter((item) => figureInfo(item));
  assert.equal(figures.length, 9);
  assert.deepEqual(products.filter((item) => figureInfo(item)?.estilo === "funko").map((item) => item.id), ["figura-caricatura"]);
  assert.equal(filterProducts(products, { figureStyle: "realista" }).length, 8);
  assert.equal(filterProducts(products, { figureFinish: "para_pintar" }).length, 6);
  assert.equal(filterProducts(products, { figureFinish: "pintada" }).length, 3);
  assert.equal(filterProducts(products, { category: "Figuras y mascotas", figureFinish: "pintada" }).length, 3);
  assert.deepEqual(filterProducts(products, { query: "funko" }).map((item) => item.id), ["figura-caricatura"]);
  assert.equal(filterProducts(products, { query: "realista" }).length, 8);
  assert.equal(filterProducts(products, { query: "pintada" }).length, 3);
});

test("las tarjetas abren el detalle completo y ya no usan botones de cotizar", async () => {
  const html = await readFile(new URL("../../landing-nueva/catalogo.html", import.meta.url), "utf8");
  assert.equal((html.match(/class="catalog-card-open"/g) || []).length, 26);
  assert.ok(!/Personalizar ↗|Cotizar ↗|Personalizar en 3D|Cotizar por WhatsApp/.test(html));
  assert.match(html, /Agregar a mi pedido/);
  assert.match(html, /Diseñar en 3D/);
  assert.equal((html.match(/class="catalog-kind"/g) || []).length, 26);
  assert.match(html, /Diseño de muestra/);
  assert.match(html, /Foto real/);
  assert.match(html, /Flores y detalles tejidos a mano/);
  const productArea = html.split('<aside class="catalog-crochet"')[0];
  assert.ok(!/hecho a mano/i.test(productArea), "hecho a mano se reserva para crochet");
});

test("el catálogo estático y el SQL conservan la selección completa", async () => {
  const html = await readFile(new URL("../../landing-nueva/catalogo.html", import.meta.url), "utf8");
  const sql = await readFile(new URL("../../supabase/actualizar_catalogo.sql", import.meta.url), "utf8");
  assert.equal((html.match(/data-product-id=/g) || []).length, 26);
  assert.equal((html.match(/id="producto-/g) || []).length, 26);
  for (const product of products) assert.ok(sql.includes(`"id": "${product.id}"`));
  assert.ok(!html.match(/\bS\/\s*\d|"price"\s*:|vicunia\.pe/));
});

test("la vista llena la rejilla sin huecos y agrupa por ocasión", () => {
  const cells = { lead: 4, wide: 2, half: 2, one: 1 };
  for (const n of [2, 3, 4, 5, 7, 8, 9, 13]) {
    const sizes = sizesFor(n);
    assert.equal(sizes.length, n);
    assert.equal(sizes.reduce((sum, size) => sum + cells[size], 0) % 4, 0, `${n} productos`);
  }
  assert.equal((sectionsHtml(products).match(/class="catalog-band /g) || []).length, 7);
  assert.match(sectionsHtml([{ ...products[0], categoria: "Día de la madre" }]), /<h2>Día de la madre<\/h2>/);
});

test("la vista escapa los textos que vienen del panel", () => {
  const html = sectionsHtml([{ ...products[0], nombre: '<img src=x onerror="a()">', imagen: 'x" onload="a()' }], { name: "<b>" });
  assert.ok(!html.includes("<img src=x") && !html.includes('" onload="') && !html.includes("<b>"));
});

test("el nombre del cliente llega al diseñador y al pedido", () => {
  assert.equal(designUrl(products[0], "José L"), "clicker?name=Jos%C3%A9%20L");
  assert.equal(designUrl(products[1], "Ana"), "personalizar?tipo=llavero&name=Ana");
  assert.equal(designUrl(products[4], "Ana"), null);
  assert.match(new URL(quoteHref(products[0], "Ana")).searchParams.get("text"), /- Nombre: Ana/);
  assert.equal((keysHtml("Maximiliano José").match(/<b>/g) || []).length, 10);
});

test("la página estática coincide con la vista", async () => {
  const html = await readFile(new URL("../../landing-nueva/catalogo.html", import.meta.url), "utf8");
  assert.ok(html.includes(sectionsHtml(products)), "ejecuta node tools/catalogo/render_catalogo.mjs");
});
