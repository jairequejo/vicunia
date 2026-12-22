import test from "node:test";
import assert from "node:assert/strict";

const rows=[
  {id:"nuevo-lavanda",nombre:"Nuevo lavanda",hex:"#B9A7FC",emoji:"💜",acabado:"mate",disponibilidad:"disponible",activo:true,en_base:false,orden:0},
  {id:"base-crema",nombre:"Base crema",hex:"#EFE6CC",emoji:"🤍",acabado:"mate",disponibilidad:"agotado",activo:true,en_base:true,orden:1},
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
