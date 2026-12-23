import test from "node:test";
import assert from "node:assert/strict";
import { parseOptionalPrice, validateColor, validateProduct, validMediaUrl, slug, portadaDraft } from "../../landing-nueva/js/admin-validation.js";
import { formatProductPrice } from "../../landing-nueva/js/catalog-utils.js";
import { loadCatalogColors, productColors } from "../../landing-nueva/js/color-data.js";

const color={id:"lavanda",nombre:"Lavanda",hex:"#b9a7fc",emoji:"💜",acabado:"mate",disponibilidad:"por_confirmar",orden:0,activo:true,en_base:false};
test("precio opcional, decimales y formato público sin inventar importes",()=>{
  assert.equal(parseOptionalPrice(""),null); assert.equal(parseOptionalPrice("12,50"),12.5);
  assert.equal(parseOptionalPrice("0"),0); assert.throws(()=>parseOptionalPrice("-1"));
  assert.throws(()=>parseOptionalPrice("1e3")); assert.throws(()=>parseOptionalPrice("1.234"));
  assert.equal(formatProductPrice({precio_pen:null}),null);
  assert.match(formatProductPrice({precio_pen:12.5,precio_desde:true}),/^Desde .*12[.,]50$/);
});
test("los colores aceptan HEX de seis cifras y disponibilidad explícita",()=>{
  assert.equal(validateColor(color).hex,"#B9A7FC");
  assert.throws(()=>validateColor({...color,hex:"red"}));
  assert.throws(()=>validateColor({...color,hex:"#fff"}));
  assert.throws(()=>validateColor({...color,disponibilidad:"supuesto"}));
  assert.throws(()=>validateColor({...color,emoji:""}));
});
test("el color guarda material, marca y stock interno del taller",()=>{
  const full=validateColor({...color,material:"PETG",marca:"  Sunlu  ",stock:"bajo",stock_nota:"  Tramo final  "});
  assert.equal(full.material,"PETG"); assert.equal(full.marca,"Sunlu");
  assert.equal(full.stock,"bajo"); assert.equal(full.stock_nota,"Tramo final");
  const defaults=validateColor(color);
  assert.equal(defaults.material,"PLA"); assert.equal(defaults.stock,"por_confirmar"); assert.equal(defaults.marca,"");
  assert.equal(validateColor({...color,material:" Hyper PLA "}).material,"Hyper PLA");
  assert.throws(()=>validateColor({...color,material:"  "}));
  assert.throws(()=>validateColor({...color,material:"x".repeat(41)}));
  assert.throws(()=>validateColor({...color,stock:"mucho"}));
  assert.throws(()=>validateColor({...color,marca:"x".repeat(61)}));
  assert.throws(()=>validateColor({...color,stock_nota:"x".repeat(201)}));
});
test("las imágenes y códigos rechazan protocolos y rutas no válidos",()=>{
  assert.ok(validMediaUrl("https://example.invalid/foto.webp"));
  assert.ok(validMediaUrl("assets/catalogo/foto.webp"));
  assert.ok(!validMediaUrl("javascript:alert(1)"));
  assert.ok(!validMediaUrl("assets/../../secreto"));
  assert.ok(!validMediaUrl("https://user:password@example.invalid/foto"));
  assert.equal(slug("Ángel con Nombre"),"angel-con-nombre");
});
test("validación de producto conserva los precios vacíos",()=>{
  const product={id:"nuevo",nombre:"Nuevo",categoria:"Regalos",linea:"Vicunia Personas",familia:"Regalos personalizados",piece:"regalo",descripcion:"Detalle",personalizable:"Nombre",imagen:null,orden:0,precio_pen:null,color_ids:[]};
  assert.equal(validateProduct(product).precio_pen,null);
  assert.throws(()=>validateProduct({...product,id:"../otro"}));
  assert.throws(()=>validateProduct({...product,precio_pen:-1}));
});
test("la carta pública usa la clave publicable y mantiene agotados identificables",async()=>{
  const result=await loadCatalogColors({fetchImpl:async(url,options)=>{
    assert.equal(new URL(url).pathname,"/rest/v1/catalogo_colores");
    assert.equal(new URL(url).searchParams.get("activo"),"eq.true");
    assert.ok(new URL(url).searchParams.get("select").includes("material"));
    assert.ok(new URL(url).searchParams.get("select").includes("stock"));
    assert.ok(!new URL(url).searchParams.get("select").includes("marca"));
    assert.ok(options.headers.apikey.startsWith("sb_publishable_"));
    return {ok:true,json:async()=>[{...color,disponibilidad:"agotado",material:"PETG",stock:"bajo"}]};
  }});
  assert.equal(result.source,"supabase"); assert.equal(result.colors[0].disponibilidad,"agotado");
  assert.equal(result.colors[0].material,"PETG"); assert.equal(result.colors[0].stock,"bajo");
  assert.equal(productColors({color_ids:["lavanda"]},result.colors).length,1);
  assert.deepEqual(productColors({color_ids:[]},result.colors),[]);
});
test("antes de la migración de filamentos la carta pública reintenta con la selección anterior",async()=>{
  const calls=[];
  const result=await loadCatalogColors({fetchImpl:async(url)=>{
    const params=new URL(url).searchParams; calls.push(params.get("select"));
    if(calls.length===1) return {ok:false,json:async()=>({message:"column material does not exist"})};
    return {ok:true,json:async()=>[{...color,material:undefined,stock:undefined}]};
  }});
  assert.equal(calls.length,2);
  assert.ok(calls[0].includes("material") && calls[0].includes("stock"));
  assert.ok(!calls[1].includes("material") && !calls[1].includes("stock") && !calls[1].includes("marca"));
  assert.equal(result.source,"supabase");
  assert.equal(result.colors[0].id,"lavanda");
  assert.equal(result.colors[0].material,undefined);
});
test("un error de colores no inventa disponibilidad",async()=>{
  const result=await loadCatalogColors({fetchImpl:async()=>{throw new Error("Red");}});
  assert.deepEqual(result,{colors:[],source:"unavailable"});
});
test("la importación de portada no publica ni asigna precios automáticamente",()=>{
  const product=portadaDraft({id:"gatito",nombre:"Gatito",categoria:"Mascotas y Regalos",piece:"funko",familia:"Regalos personalizados",descripcion:"Figura",personalizable:"Desde foto",imagen:"assets/fotos/gato.webp"},26);
  assert.equal(product.publicado,false); assert.equal(product.precio_pen,null);
  assert.equal(product.piece,"figura"); assert.equal(product.categoria,"Figuras y mascotas");
});
test("el crochet conserva una categoría de regalos sin salir de la familia permitida",()=>{
  const product=portadaDraft({id:"ramo",nombre:"Ramo de crochet",categoria:"Mascotas y Regalos",piece:"regalo",familia:"Regalos personalizados",descripcion:"Ramo",personalizable:"Colores"},27);
  assert.equal(product.categoria,"Regalos y flores"); assert.equal(product.familia,"Regalos personalizados");
});
