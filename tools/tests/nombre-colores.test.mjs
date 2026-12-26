import test from "node:test";
import assert from "node:assert/strict";
import { generoDe } from "../../landing-nueva/js/nombre-colores.js";

test("reconoce nombres de mujer, de hombre y neutros", () => {
  for (const n of ["Camila", "MARÍA", "María José", "Rosario", "Rocío", "Isabel", "Milagros", "Nicole"]) assert.equal(generoDe(n), "f", n);
  for (const n of ["Mateo", "José María", "Luca", "Joshua", "Ángel", "Elías", "Bautista", "Jhordan"]) assert.equal(generoDe(n), "m", n);
  for (const n of ["Alex", "Ariel", "Noa", "VICUNIA", "Xyz", "Ma", "", null]) assert.equal(generoDe(n), "", String(n));
});
