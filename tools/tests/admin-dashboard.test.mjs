import test from "node:test";
import assert from "node:assert/strict";
import { summarizeCatalog, stockTone, filterColorRows, countColorRows, filterProductRows, countProductRows } from "../../landing-nueva/js/admin-dashboard.js";
import { isClickerReady, materialOf, stockOf, MATERIALS, isPla, materialOptions, normalizeMaterial } from "../../landing-nueva/js/filament-data.js";

const colors = [
  { id: "pla-ok", nombre: "PLA listo", hex: "#B9A7FC", disponibilidad: "disponible", activo: true, material: "PLA", marca: "Bambu Lab", stock: "en_stock" },
  { id: "pla-bajo", nombre: "PLA poco", hex: "#C0E4FF", disponibilidad: "disponible", activo: true, material: "PLA", marca: "eSun", stock: "bajo" },
  { id: "pla-agotado", nombre: "PLA agotado", hex: "#F0357E", disponibilidad: "disponible", activo: true, material: "PLA", marca: "Sunlu", stock: "agotado" },
  { id: "petg-ok", nombre: "PETG", hex: "#FFC24D", disponibilidad: "disponible", activo: true, material: "PETG", marca: "", stock: "en_stock" },
  { id: "pla-oculto", nombre: "Oculto", hex: "#222446", disponibilidad: "disponible", activo: false, material: "PLA", marca: "Bambu Lab", stock: "en_stock" },
  { id: "pla-publico-agotado", nombre: "Público agotado", hex: "#4F4B73", disponibilidad: "agotado", activo: true, material: "PLA", marca: "Bambu Lab", stock: "en_stock" },
];
const none = Object.fromEntries(MATERIALS.map((m) => [m, 0]));
const products = [
  { id: "a", nombre: "A", categoria: "Llaveros y clickers", publicado: true, precio_pen: 12 },
  { id: "b", nombre: "B", categoria: "Navidad", publicado: false, precio_pen: null },
  { id: "c", nombre: "C", categoria: "Navidad", publicado: true, precio_pen: null },
];

test("resumen del panel cuenta productos, carta, materiales y stock", () => {
  const s = summarizeCatalog(products, colors);
  assert.deepEqual(s.products, { total: 3, published: 2, drafts: 1, withoutPrice: 2 });
  assert.deepEqual(s.colors, { total: 6, active: 5, hidden: 1 });
  assert.equal(s.byMaterial.PLA, 5);
  assert.equal(s.byMaterial.PETG, 1);
  assert.equal(s.byStock.en_stock, 4);
  assert.equal(s.byStock.bajo, 1);
  assert.equal(s.byStock.agotado, 1);
  assert.equal(s.byStock.por_confirmar, 0);
  assert.equal(s.byMaterialStock.PLA.en_stock, 3);
  assert.equal(s.inStock, 5);
  assert.deepEqual(s.byCategory, { "Llaveros y clickers": 1, "Navidad": 2 });
  assert.equal(s.withoutBrand.length, 1);
  assert.equal(s.nonPla.length, 1);
  assert.deepEqual(s.clickerReady.map((c) => c.id), ["pla-ok", "pla-bajo"]);
  assert.deepEqual(s.outOfStock.map((c) => c.id), ["pla-agotado"]);
  assert.deepEqual(s.lowStock.map((c) => c.id), ["pla-bajo"]);
});

test("solo los colores PLA con stock y publicados llegan al clicker", () => {
  assert.equal(isClickerReady(colors[0]), true);
  assert.equal(isClickerReady(colors[1]), true);
  assert.equal(isClickerReady(colors[2]), false);
  assert.equal(isClickerReady(colors[3]), false);
  assert.equal(isClickerReady(colors[4]), false);
  assert.equal(isClickerReady(colors[5]), false);
  assert.equal(materialOf({}), "PLA");
  assert.equal(stockOf({}), "por_confirmar");
  assert.equal(stockTone("en_stock"), "ok");
  assert.equal(stockTone("bajo"), "warn");
  assert.equal(stockTone("agotado"), "danger");
});

test("el resumen tolera catálogos vacíos", () => {
  const s = summarizeCatalog([], []);
  assert.equal(s.products.total, 0);
  assert.equal(s.colors.total, 0);
  assert.deepEqual(s.clickerReady, []);
  assert.equal(s.inStock, 0);
});

test("los filtros de colores combinan material, stock y texto", () => {
  assert.deepEqual(filterColorRows(colors, { material: "PLA" }).map((c) => c.id),
    ["pla-ok", "pla-bajo", "pla-agotado", "pla-oculto", "pla-publico-agotado"]);
  assert.deepEqual(filterColorRows(colors, { material: "PETG" }).map((c) => c.id), ["petg-ok"]);
  assert.deepEqual(filterColorRows(colors, { stock: "en_stock" }).map((c) => c.id), ["pla-ok", "petg-ok", "pla-oculto", "pla-publico-agotado"]);
  assert.deepEqual(filterColorRows(colors, { stock: "clicker" }).map((c) => c.id), ["pla-ok", "pla-bajo"]);
  assert.deepEqual(filterColorRows(colors, { material: "PLA", stock: "clicker" }).map((c) => c.id), ["pla-ok", "pla-bajo"]);
  assert.deepEqual(filterColorRows(colors, { material: "PETG", stock: "clicker" }), []);
  assert.deepEqual(filterColorRows(colors, { query: "bambu" }).map((c) => c.id), ["pla-ok", "pla-oculto", "pla-publico-agotado"]);
  assert.deepEqual(filterColorRows(colors, { material: "PLA", stock: "en_stock", query: "listo" }).map((c) => c.id), ["pla-ok"]);
  assert.deepEqual(filterColorRows(colors, { query: "no existe" }), []);
  assert.equal(filterColorRows(null, {}).length, 0);
});

test("los filtros muestran conteos reales por material y stock", () => {
  const counts = countColorRows(colors);
  assert.deepEqual(counts.material, { all: 6, ...none, PLA: 5, PETG: 1 });
  assert.deepEqual(counts.stock, { all: 6, clicker: 2, en_stock: 4, bajo: 1, agotado: 1, por_confirmar: 0 });
  assert.deepEqual(countColorRows([]).material, { all: 0, ...none });
});

test("los productos se filtran por estado, precio, categoría y texto", () => {
  const ids = (options) => filterProductRows(products, options).map((p) => p.id);
  assert.deepEqual(countProductRows(products), { all: 3, published: 2, draft: 1, noprice: 2 });
  assert.deepEqual(ids({ status: "draft" }), ["b"]);
  assert.deepEqual(ids({ status: "noprice", category: "Navidad" }), ["b", "c"]);
  assert.deepEqual(ids({ query: "clickers llaveros" }), ["a"]);
  assert.deepEqual(filterProductRows(null), []);
});

test("los materiales nuevos se cuentan, se filtran y la familia PLA sale en clickers", () => {
  const base = colors[0];
  const rows = [{ ...base, id: "h", material: "Hyper PLA" }, { ...base, id: "g", material: "PLA Galaxy" }, { ...base, id: "g2", material: "pla galaxy" }, { ...base, id: "n", material: "Nylon" }];
  assert.deepEqual(rows.map(isPla), [true, true, true, false]);
  assert.equal(isPla({ material: "Plastico" }), false);
  assert.deepEqual(materialOptions(rows).slice(MATERIALS.length), ["PLA Galaxy", "Nylon"]);
  assert.equal(normalizeMaterial("  hyper   pla "), "Hyper PLA");
  assert.equal(normalizeMaterial("NYLON", rows), "Nylon");
  const s = summarizeCatalog([], rows);
  assert.equal(s.byMaterial["PLA Galaxy"], 2);
  assert.equal(s.byMaterialStock["Hyper PLA"].en_stock, 1);
  assert.deepEqual(s.clickerReady.map((c) => c.id), ["h", "g", "g2"]);
  assert.deepEqual(filterColorRows(rows, { material: "PLA Galaxy" }).map((c) => c.id), ["g", "g2"]);
  assert.equal(countColorRows(rows).material.Nylon, 1);
});
