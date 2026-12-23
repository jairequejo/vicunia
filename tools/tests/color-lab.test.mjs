import test from "node:test";
import assert from "node:assert/strict";
import { samplePatch, readColor, hexToLinear, toSrgb, colorDistance, nearestColors, suggestName, PAPER_WHITE } from "../../landing-nueva/js/color-lab.js";

/** Foto sintética: papel a la izquierda, filamento a la derecha, con vueltas oscuras y brillos. */
function photo(hex, light) {
  const width = 200, height = 100, data = new Uint8ClampedArray(width * height * 4);
  const plastic = hexToLinear(hex);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const groove = x >= 100 && y % 10 < 2 ? 0.35 : 1, shine = x >= 100 && y % 10 === 5;
    const i = (y * width + x) * 4;
    for (let c = 0; c < 3; c++) {
      const surface = x < 100 ? PAPER_WHITE : shine ? 0.9 : plastic[c] * groove;
      data[i + c] = toSrgb(surface * light[c]);
    }
    data[i + 3] = 255;
  }
  return { data, width, height };
}
const paperAt = (img) => samplePatch(img, 50, 50, 15);
const filamentAt = (img) => samplePatch(img, 150, 50, 15);
const lights = { día: [0.9, 0.9, 0.9], foco: [0.95, 0.72, 0.45], sombra: [0.5, 0.58, 0.7] };

test("recupera el HEX real con luz de día, foco cálido y sombra azulada", () => {
  for (const hex of ["#B9A7FC", "#F0357E", "#1E6B3A", "#FFC24D", "#222446", "#EFE6CC"]) for (const [name, light] of Object.entries(lights)) {
    const img = photo(hex, light);
    const read = readColor(filamentAt(img), paperAt(img));
    assert.ok(colorDistance(hex, read.hex) < 2, `${hex} con ${name} dio ${read.hex}`);
  }
});

test("la corrección con papel mejora mucho la lectura bajo foco cálido", () => {
  const img = photo("#B9A7FC", lights.foco);
  const read = readColor(filamentAt(img), paperAt(img));
  assert.ok(colorDistance("#B9A7FC", read.raw) > 8);
  assert.ok(colorDistance("#B9A7FC", read.hex) < 2);
});

test("avisa cuando la foto no sirve o falta el papel", () => {
  const img = photo("#B9A7FC", lights.día);
  assert.equal(readColor(filamentAt(img)).level, "fair");
  const burnt = photo("#B9A7FC", [1.6, 1.6, 1.6]);
  assert.equal(readColor(filamentAt(burnt), paperAt(burnt)).level, "poor");
  const dark = photo("#B9A7FC", [0.05, 0.05, 0.05]);
  assert.equal(readColor(filamentAt(dark), paperAt(dark)).level, "poor");
  assert.equal(readColor(paperAt(img), filamentAt(photo("#222446", lights.día))).level, "poor");
});

test("un aviso leve posterior no rebaja una lectura mala", () => {
  const paper = { rgb: [0.9, 0.9, 0.9], clipped: 1, spread: 0 };
  assert.equal(readColor({ rgb: [0.3, 0.3, 0.3], clipped: 0, spread: 120 }, paper).level, "poor");
});

test("sugiere nombre y detecta colores parecidos de la carta", () => {
  assert.equal(suggestName("#B9A7FC").nombre, "Lavanda");
  assert.equal(suggestName("#101010").nombre, "Negro");
  assert.deepEqual(nearestColors("#B9A7FC", [{ id: "a", hex: "#000000" }, { id: "b", hex: "#B8A6FB" }, { id: "c", hex: "x" }], 1).map((n) => n.color.id), ["b"]);
  assert.deepEqual(nearestColors("#B9A7FC", []), []);
});
