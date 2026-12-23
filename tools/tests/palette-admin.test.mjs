import test from "node:test";
import assert from "node:assert/strict";

const rows=[
  {id:"nuevo-lavanda",nombre:"Nuevo lavanda",hex:"#B9A7FC",emoji:"💜",acabado:"mate",disponibilidad:"disponible",activo:true,en_base:false,orden:0,material:"PLA",marca:"Bambu Lab",stock:"en_stock"},
  {id:"base-crema",nombre:"Base crema",hex:"#EFE6CC",emoji:"🤍",acabado:"mate",disponibilidad:"agotado",activo:true,en_base:true,orden:1,material:"PETG",marca:"Sunlu",stock:"en_stock"},
];
test("la carta administrada actualiza HEX, emoji, base y disponibilidad del personalizador",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>({ok:true,json:async()=>rows});
  try {
    const palette=await import("../../landing-nueva/js/clicker/palette.js?test=admin");
    assert.equal(await palette.loadPalette(),true);
    assert.equal(palette.FILAMENTS.length,2); assert.equal(palette.BASE_COLORS.length,1);
    assert.equal(palette.capColor("nuevo-lavanda").hex,"#B9A7FC");
    assert.equal(palette.colorEmoji("nuevo-lavanda"),"💜");
    assert.equal(palette.capColor("base-crema").disponibilidad,"agotado");
    assert.equal(palette.capColor("nuevo-lavanda").material,"PLA");
    assert.match(palette.colorReference(palette.capColor("nuevo-lavanda")),/#B9A7FC.*Disponible/);
  } finally {globalThis.fetch=original;}
});
test("una carta vacía no recupera colores retirados de la base local",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>({ok:true,json:async()=>[]});
  try {
    const palette=await import("../../landing-nueva/js/clicker/palette.js?test=empty");
    assert.equal(await palette.loadPalette(),true);
    assert.equal(palette.FILAMENTS.length,0); assert.equal(palette.BASE_COLORS.length,0);
    assert.equal(palette.capColor("anterior").disponibilidad,"por_confirmar");
    assert.ok(palette.baseColor("anterior").hex);
  } finally {globalThis.fetch=original;}
});
const mixed=[
  {...rows[0],id:"pla-ok",material:"PLA",stock:"en_stock",en_base:true},
  {...rows[0],id:"petg-ok",material:"PETG",stock:"en_stock",en_base:false},
  {...rows[0],id:"abs-ok",material:"ABS",stock:"en_stock",en_base:false},
  {...rows[0],id:"pla-bajo",material:"Hyper PLA",stock:"bajo",en_base:false},
  {...rows[0],id:"pla-agotado",material:"PLA",stock:"agotado",en_base:true},
  {...rows[0],id:"sin-material",material:undefined,stock:undefined,en_base:false},
];
test("los clickers reciben solo colores PLA con stock en el taller",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>({ok:true,json:async()=>mixed});
  try {
    const palette=await import("../../landing-nueva/js/clicker/palette.js?test=clicker");
    assert.equal(await palette.loadPalette({material:"PLA"}),true);
    assert.deepEqual(palette.FILAMENTS.map(c=>c.id).sort(),["pla-bajo","pla-ok","sin-material"]);
    assert.deepEqual(palette.BASE_COLORS.map(c=>c.id),["pla-ok"]);
  } finally {globalThis.fetch=original;}
});
test("los demás personalizadores admiten otros materiales pero retiran el stock agotado",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>({ok:true,json:async()=>mixed});
  try {
    const palette=await import("../../landing-nueva/js/clicker/palette.js?test=others");
    assert.equal(await palette.loadPalette(),true);
    assert.deepEqual(palette.FILAMENTS.map(c=>c.id).sort(),["abs-ok","petg-ok","pla-bajo","pla-ok","sin-material"]);
  } finally {globalThis.fetch=original;}
});
