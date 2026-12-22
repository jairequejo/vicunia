import assert from "node:assert/strict";
import test from "node:test";
import { readFile, access } from "node:fs/promises";
import { CATEGORIES, filterProducts, designHref, quoteHref } from "../../landing-nueva/js/catalog-utils.js";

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

test("el catálogo estático y el SQL conservan la selección completa", async () => {
  const html = await readFile(new URL("../../landing-nueva/catalogo.html", import.meta.url), "utf8");
  const sql = await readFile(new URL("../../supabase/actualizar_catalogo.sql", import.meta.url), "utf8");
  assert.equal((html.match(/data-product-id=/g) || []).length, 26);
  assert.equal((html.match(/id="producto-/g) || []).length, 26);
  for (const product of products) assert.ok(sql.includes(`"id": "${product.id}"`));
  assert.ok(!html.match(/\bS\/\s*\d|"price"\s*:|vicunia\.pe/));
});
