// Genera landing-nueva/catalogo.html desde catalogo-base.json con la misma vista que usa el navegador.
import { readFile, writeFile } from "node:fs/promises";
import { sectionsHtml } from "../../landing-nueva/js/catalog-view.js";
const at = (path) => new URL(`../../${path}`, import.meta.url);
const { modelos } = JSON.parse(await readFile(at("landing-nueva/data/catalogo-base.json"), "utf8"));
const structured = { "@context": "https://schema.org", "@type": "ItemList", name: "Catálogo VICUNIA", numberOfItems: modelos.length,
  itemListElement: modelos.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.nombre, url: `https://vicuniacax.com/catalogo#producto-${p.id}` })) };
const values = { COUNT: String(modelos.length), CATALOG: sectionsHtml(modelos), STRUCTURED_DATA: JSON.stringify(structured).replace(/</g, "\\u003c") };
const template = await readFile(at("tools/catalogo/catalogo.template.html"), "utf8");
await writeFile(at("landing-nueva/catalogo.html"), template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]));
console.log(`catalogo.html: ${modelos.length} productos.`);
