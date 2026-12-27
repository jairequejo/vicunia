import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const lee = (file) => readFile(new URL(`../../landing-nueva/${file}`, import.meta.url), "utf8");
const count = (text, part) => text.split(part).length - 1;

test("todas las páginas públicas cargan los estados de carga y no esperan a las fuentes", async () => {
  for (const page of ["index", "clicker", "personalizar", "souvenirs", "catalogo"]) {
    const html = await lee(`${page}.html`);
    assert.equal(count(html, "carga.css?v=1"), 1, page);
    assert.equal(count(html, '<script src="js/carga.js?v=1"></script>'), 1, page);
    assert.match(html, /fonts\.googleapis\.com\/css2[^>]+media="print" onload=/, page);
  }
});

test("el 3D se descarga aparte y nunca bloquea los controles", async () => {
  for (const file of ["index.html", "clicker.js", "personalizar.js"]) {
    assert.doesNotMatch(await lee(file), /^import .*(studio3d|clicker3d)\.js/m, file);
  }
  for (const page of ["index.html", "clicker.html", "personalizar.html"]) {
    const html = await lee(page);
    assert.equal(count(html, "data-molde "), 1, page);
    assert.ok(html.indexOf("data-molde") < html.indexOf("js/carga.js?v=1"), page);
    assert.match(html, /onerror="VicuniaCarga\.pon\(\{estado:'red'\}\)"/, page);
    assert.doesNotMatch(html, /<script[^>]+jscad/, page);
  }
});

test("las precargas usan la misma versión que se importa", async () => {
  const version = (text) => text.match(/clicker3d\.js\?v=(\d+)/)[1];
  const [index, page, code] = await Promise.all(["index.html", "clicker.html", "clicker.js"].map(lee));
  assert.equal(version(index), version(code)); assert.equal(version(page), version(code));
  const studio = (text) => text.match(/studio3d\.js\?v=(\d+)/)[1], loader = studio(await lee("js/studio/carga-estudio.js"));
  assert.equal(studio(index), loader); assert.equal(studio(await lee("personalizar.html")), loader);
});
