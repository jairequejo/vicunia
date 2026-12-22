import assert from "node:assert/strict";
import test from "node:test";
import { loadCatalog } from "../../landing-nueva/js/catalog-data.js";
import { catalogConfig } from "../../landing-nueva/js/catalog-config.js";

const item = { id: "llavero", nombre: "Llavero", categoria: "Llaveros y Clickers" };
const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

test("consulta solo filas publicadas y campos públicos con la clave publicable", async () => {
  let calls = 0;
  const result = await loadCatalog({ fetchImpl: async (url, options) => {
    calls++;
    const endpoint = new URL(url);
    assert.equal(endpoint.origin, catalogConfig.url);
    assert.equal(endpoint.pathname, "/rest/v1/catalogo_modelos");
    assert.equal(endpoint.searchParams.get("publicado"), "eq.true");
    assert.equal(endpoint.searchParams.get("order"), "orden.asc,id.asc");
    assert.equal(endpoint.searchParams.get("limit"), "1000");
    assert.ok(!endpoint.searchParams.get("select").includes("archivo_3mf"));
    assert.equal(options.headers.apikey, catalogConfig.publishableKey);
    assert.equal(options.headers.Authorization, undefined);
    return json([item]);
  }});
  assert.deepEqual(result, { models: [item], source: "supabase" });
  assert.equal(calls, 1);
});

test("un catálogo remoto vacío no vuelve a publicar productos del respaldo", async () => {
  let calls = 0;
  const result = await loadCatalog({ fetchImpl: async () => { calls++; return json([]); } });
  assert.deepEqual(result, { models: [], source: "supabase" });
  assert.equal(calls, 1);
});

for (const [name, remote] of [
  ["tabla ausente", async () => json({ code: "PGRST205" }, 404)],
  ["permiso insuficiente", async () => json({}, 403)],
  ["red desconectada", async () => { throw new TypeError("Network error"); }],
  ["JSON inválido", async () => ({ ok: true, json: async () => { throw new SyntaxError(); } })],
  ["filas mal formadas", async () => json([{ id: "incompleto" }])],
]) {
  test(`${name}: conserva el catálogo local`, async () => {
    const result = await loadCatalog({ fetchImpl: async (url) =>
      url === "data/catalogo-base.json" ? json({ modelos: [item] }) : remote()
    });
    assert.deepEqual(result, { models: [item], source: "local" });
  });
}

test("el plazo también cancela la descarga del cuerpo de la respuesta", async () => {
  const result = await loadCatalog({ timeoutMs: 15, fetchImpl: async (url, options) => {
    if (url === "data/catalogo-base.json") return json({ modelos: [item] });
    return { ok: true, json: () => new Promise((resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(new Error("Abort")), { once: true });
    }) };
  }});
  assert.equal(result.source, "local");
});

test("si tampoco existe respaldo válido, informa el fallo", async () => {
  await assert.rejects(loadCatalog({ fetchImpl: async (url) =>
    url === "data/catalogo-base.json" ? json({ modelos: "error" }) : json({}, 503)
  }), /formato esperado/);
});
