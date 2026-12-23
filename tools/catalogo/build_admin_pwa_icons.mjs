// Iconos de la PWA privada del panel VICUNIA (/admin).
// Usa el símbolo oficial (identidad-vicunia/vicunia.svg) y la paleta de marca.
// Uso: node tools/catalogo/build_admin_pwa_icons.mjs
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(new URL("../admin-deps/package.json", import.meta.url));
const { Resvg } = require("@resvg/resvg-js");
const root = new URL("../../", import.meta.url);
const output = new URL("landing-nueva/assets/brand/", root);
await mkdir(output, { recursive: true });

const source = await readFile(new URL("identidad-vicunia/vicunia.svg", root), "utf8");
const inner = source.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replaceAll("#000000", "#222446");
const fontFile = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";
const label = (x, y, size, spacing) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="DejaVu Sans" font-weight="700" font-size="${size}" letter-spacing="${spacing}" fill="#FFFFFF">ADMIN</text>`;

const rounded = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><clipPath id="r"><rect width="512" height="512" rx="112"/></clipPath></defs>
  <g clip-path="url(#r)">
    <rect width="512" height="512" fill="#E6DFFE"/>
    <circle cx="474" cy="38" r="150" fill="#C0E4FF"/>
    <circle cx="34" cy="496" r="116" fill="#F3F0FF"/>
    <svg x="126" y="62" width="260" height="285" viewBox="0 0 477 523">${inner}</svg>
    <rect x="166" y="372" width="180" height="58" rx="29" fill="#222446"/>
    ${label(256, 411, 30, 4)}
  </g>
</svg>`;

const maskable = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#E6DFFE"/>
  <circle cx="474" cy="38" r="150" fill="#C0E4FF"/>
  <circle cx="34" cy="496" r="116" fill="#F3F0FF"/>
  <svg x="161" y="92" width="190" height="208" viewBox="0 0 477 523">${inner}</svg>
  <rect x="196" y="324" width="120" height="40" rx="20" fill="#222446"/>
  ${label(256, 351, 21, 2.5)}
</svg>`;

const render = (svg, width) => new Resvg(svg, {
  fitTo: { mode: "width", value: width },
  font: { fontFiles: [fontFile], loadSystemFonts: false, defaultFontFamily: "DejaVu Sans" },
}).render().asPng();

await writeFile(new URL("admin-pwa-512.png", output), render(rounded, 512));
await writeFile(new URL("admin-pwa-192.png", output), render(rounded, 192));
await writeFile(new URL("admin-pwa-maskable-512.png", output), render(maskable, 512));
await writeFile(new URL("admin-pwa-180.png", output), render(maskable, 180));
console.log("Iconos PWA del panel exportados desde el símbolo oficial de VICUNIA.");
