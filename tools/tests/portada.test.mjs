import test from "node:test";
import assert from "node:assert/strict";
import { anchas, cambiosPortada, enPortada, imagenPortada, posicionPortada, sinMarcas } from "../../landing-nueva/js/portada.js";

const items = [{ id: "a", etiquetas: ["regalo"] }, { id: "b", etiquetas: ["portada-01", "colegio"] }, { id: "c", etiquetas: null }];
const aplicar = (lista, cambios) => lista.map((p) => ({ ...p, ...cambios.find((c) => c.id === p.id) }));

test("la portada se ordena por su etiqueta y conserva las demás", () => {
  const nuevos = aplicar(items, cambiosPortada(items, ["c", "b"]));
  assert.deepEqual(enPortada(nuevos).map((p) => p.id), ["c", "b"]);
  assert.deepEqual(sinMarcas(nuevos[1].etiquetas), ["colegio"]);
  assert.equal(posicionPortada(nuevos[0]), -1);
});
test("solo cambian los productos que se movieron", () => {
  assert.deepEqual(cambiosPortada(items, ["b"]), []);
  assert.deepEqual(cambiosPortada(items, ["b", "a"]).map((c) => c.id), ["a"]);
});
test("las tarjetas siempre completan filas de cuatro", () => {
  for (let n = 2; n <= 12; n++) assert.equal((n + anchas(n).length) % 4, 0, `con ${n}`);
});
test("una foto nueva reemplaza al recorte original", () => {
  assert.equal(imagenPortada({ id: "birrete-graduacion", imagen: "assets/catalogo/birrete-graduacion.webp" }).recorte, true);
  assert.equal(imagenPortada({ id: "birrete-graduacion", imagen: "https://x/y.webp" }).src, "https://x/y.webp");
});
