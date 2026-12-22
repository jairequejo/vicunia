import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(new URL("../admin-deps/package.json", import.meta.url));
const { Resvg } = require("@resvg/resvg-js");
const root = new URL("../../", import.meta.url);
const output = new URL("landing-nueva/assets/brand/", root);
const fonts = new URL("work/brand-assets/fonts/", root);
await mkdir(output, { recursive: true }); await mkdir(fonts, { recursive: true });

const cssResponse = await fetch("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@800&family=DM+Sans:wght@500", { headers: { "User-Agent": "VICUNIA-assets" } });
if (!cssResponse.ok) throw new Error("No se pudieron obtener las tipografías oficiales");
const css = await cssResponse.text();
const fontFiles = [];
for (const [index, match] of [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/g)].entries()) {
  const response = await fetch(match[1]); if (!response.ok) throw new Error("No se pudo descargar una tipografía");
  const target = new URL(`font-${index}.ttf`, fonts);
  await writeFile(target, Buffer.from(await response.arrayBuffer())); fontFiles.push(fileURLToPath(target));
}
if (fontFiles.length !== 2) throw new Error("Se esperaban Bricolage Grotesque y DM Sans en formato TTF");

const source = await readFile(new URL("identidad-vicunia/vicunia.svg", root), "utf8");
const inner = source.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replaceAll("#000000", "#222446");
const mark = (x,y,w,h) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 477 523">${inner}</svg>`;
const wrap = (w,h,content) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`;
const icon = wrap(512,512,`<rect width="512" height="512" rx="108" fill="#F3F0FF"/>${mark(70,48,372,416)}`);
const logo = wrap(512,512,mark(54,34,404,444));
const social = wrap(1200,630,`<rect width="1200" height="630" fill="#F3F0FF"/>
  <circle cx="1130" cy="60" r="290" fill="#C0E4FF"/><circle cx="1140" cy="590" r="190" fill="#E6DFFE"/>
  ${mark(90,95,310,350)}
  <text x="465" y="280" font-family="Bricolage Grotesque" font-weight="800" font-size="112" fill="#222446">VICUNIA</text>
  <text x="470" y="345" font-family="DM Sans" font-weight="500" font-size="29" fill="#4F4B73">Un detalle tuyo, hecho en Cajamarca.</text>
  <rect x="470" y="390" width="244" height="51" rx="25" fill="#D42068"/>
  <text x="494" y="424" font-family="DM Sans" font-weight="500" font-size="23" fill="#FFFFFF">vicuniacax.com</text>
  <circle cx="1045" cy="425" r="14" fill="#FFC24D"/>`);
const render = (svg,width) => new Resvg(svg, { fitTo: { mode: "width", value: width },
  font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "DM Sans" } }).render().asPng();
await writeFile(new URL("marca.svg", output), wrap(477,523,inner));
await writeFile(new URL("favicon.svg", output), icon);
await writeFile(new URL("social-vicunia.svg", output), social);
for (const size of [96,180,192,256]) await writeFile(new URL(`favicon-${size}.png`, output), render(icon,size));
await writeFile(new URL("logo-512.png", output), render(logo,512));
await writeFile(new URL("social-vicunia.png", output), render(social,1200));
console.log("Logo, iconos y tarjeta social exportados desde el SVG oficial, con las tipografías de VICUNIA.");
