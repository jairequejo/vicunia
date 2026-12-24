// Servidor exclusivo de pruebas locales. No se distribuye en landing-nueva.
// El panel servido aquí lleva un aviso visible y nunca accede a Supabase real.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(fileURLToPath(new URL("../../landing-nueva/", import.meta.url)));
const products = JSON.parse(await readFile(path.join(root, "data/catalogo-base.json"), "utf8")).modelos
  .map(p=>({ ...p, precio_pen: null, precio_desde: false, color_ids: [], emoji: "🎁" }));
const colors = JSON.parse(await readFile(new URL("seed-colors.json", import.meta.url), "utf8"));
const user = { id: "11111111-1111-4111-8111-111111111111", email: "preview-admin@example.invalid",
  aud: "authenticated", role: "authenticated", email_confirmed_at: new Date().toISOString(),
  app_metadata: {}, user_metadata: {} };
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const access = `${encode({alg:"none",typ:"JWT"})}.${encode({sub:user.id,exp:Math.floor(Date.now()/1000)+3600,role:"authenticated"})}.local-preview-only`;
const orders = [];
// PEDIDOS=0 simula una base donde aún no se ejecutó ACTIVAR_PEDIDOS.sql.
const withOrders = process.env.PEDIDOS !== "0";
const assets = new Map();
const mime = { ".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css", ".json":"application/json", ".webmanifest":"application/manifest+json", ".png":"image/png", ".webp":"image/webp", ".ico":"image/x-icon", ".svg":"image/svg+xml" };
function json(res, status, value) { res.writeHead(status,{"Content-Type":"application/json"}); res.end(JSON.stringify(value)); }
const fixture = (url) => {
  const width = [390,768,1440].includes(Number(url.searchParams.get("w"))) ? Number(url.searchParams.get("w")) : 390;
  const height = ({390:844,768:1024,1440:900})[width];
  const page = ["admin","catalogo","clicker","personalizar","index"].includes(url.searchParams.get("page")) ? url.searchParams.get("page") : "admin";
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Revisión ${page} ${width}</title><style>body{margin:0;background:#E6DFFE}iframe{display:block;width:${width}px;height:${height}px;border:0;background:white}</style></head><body><iframe title="Vista de revisión" src="/${page === "index" ? "index.html" : page}"></iframe></body></html>`;
};
const server = http.createServer(async (req,res)=>{
  try {
    const url = new URL(req.url,"http://localhost:8768");
    const chunks=[]; for await (const chunk of req) chunks.push(chunk);
    const bytes=Buffer.concat(chunks);
    const authorized=req.headers.authorization===`Bearer ${access}`;
    if(url.pathname==="/auth/v1/token") {
      const data=JSON.parse(bytes.toString()||"{}");
      if(data.email!==user.email || data.password!=="prueba-local-1234") return json(res,400,{msg:"Invalid login credentials"});
      return json(res,200,{access_token:access,token_type:"bearer",expires_in:3600,refresh_token:"local-preview-refresh",user});
    }
    if(url.pathname==="/auth/v1/user") return json(res,authorized?200:401,authorized?user:{msg:"No session"});
    if(url.pathname==="/auth/v1/logout") return json(res,200,{});
    if(url.pathname==="/rest/v1/rpc/vicunia_admin_status") return json(res,authorized?200:403,authorized?true:{message:"Denied"});
    if(url.pathname==="/rest/v1/rpc/crear_pedido" && withOrders) {
      const p=JSON.parse(bytes.toString()||"{}"), now=new Date().toISOString();
      if(!orders.some(o=>o.id===p.p_id)) orders.unshift({id:p.p_id,codigo:p.p_codigo,origen:"web",estado:"nuevo",cliente:p.p_cliente,telefono:p.p_telefono,items:p.p_items,fecha_entrega:p.p_fecha,nota:p.p_nota,total_pen:null,adelanto_pen:0,nota_interna:"",creado:now,actualizado:now});
      res.writeHead(204); return res.end();
    }
    if(url.pathname.startsWith("/rest/v1/")) {
      const table=url.pathname.split("/").pop();
      const collection=table==="catalogo_modelos"?products:table==="catalogo_colores"?colors:table==="pedidos"&&authorized&&withOrders?orders:null;
      if(!collection) return json(res,404,{code:"PGRST205"});
      if(req.method==="GET") {
        let rows=[...collection];
        if(!authorized && table==="catalogo_modelos") rows=rows.filter(p=>p.publicado);
        if(!authorized && table==="catalogo_colores") rows=rows.filter(p=>p.activo);
        return json(res,200,rows);
      }
      if(!authorized) return json(res,403,{message:"Denied"});
      const input=JSON.parse(bytes.toString()||"{}");
      if(req.method==="POST") {
        const rows=Array.isArray(input)?input:[input];
        if(rows.some(row=>collection.some(p=>p.id===row.id))) return json(res,409,{code:"23505"});
        if(table==="pedidos") rows.forEach(row=>{row.creado??=new Date().toISOString();});
        collection.push(...rows); return json(res,201,Array.isArray(input)?rows.map(row=>({id:row.id})):{id:input.id});
      }
      if(req.method==="PATCH") {
        const id=url.searchParams.get("id")?.replace(/^eq\./,"");
        const row=collection.find(p=>p.id===id);
        if(!row) return json(res,404,{message:"Missing"});
        Object.assign(row,input); return json(res,200,{id:row.id});
      }
      if(req.method==="DELETE" && ["catalogo_colores","pedidos"].includes(table)) {
        const id=url.searchParams.get("id")?.replace(/^eq\./,"");
        const index=collection.findIndex(p=>p.id===id);
        return json(res,200,index<0?[]:collection.splice(index,1).map(row=>({id:row.id})));
      }
      return json(res,405,{});
    }
    if(url.pathname.startsWith("/storage/v1/object/")) {
      const key=url.pathname.replace(/^\/storage\/v1\/object\/(public\/)?/,"");
      if(req.method==="POST") {
        if(!authorized) return json(res,403,{});
        assets.set(key,{bytes,type:req.headers["content-type"]});
        return json(res,200,{Key:key});
      }
      const asset=assets.get(key); if(!asset) return json(res,404,{});
      res.writeHead(200,{"Content-Type":asset.type}); return res.end(asset.bytes);
    }
    if(url.pathname==="/__responsive") { res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}); return res.end(fixture(url)); }
    if(url.pathname==="/mobile-preview.html") {
      const content=await readFile(new URL("mobile-preview.html",import.meta.url));
      res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}); return res.end(content);
    }
    let name=url.pathname==="/"?"admin.html":decodeURIComponent(url.pathname.slice(1));
    if (!path.extname(name)) name += ".html";
    const target=path.resolve(root,name);
    if(!target.startsWith(root+path.sep)) return json(res,403,{});
    let content=await readFile(target);
    if(name==="js/catalog-config.js") content=Buffer.from(content.toString().replace("https://idrcidmbmwndrdjspgpb.supabase.co",`http://localhost:${port}`));
    if(name==="admin.html") content=Buffer.from(content.toString().replace('<main>', '<main><p class="admin-message">VISTA DE PRUEBAS LOCAL · Los cambios aquí no modifican Supabase.</p>'));
    res.writeHead(200,{"Content-Type":mime[path.extname(target)]||"application/octet-stream","Cache-Control":"no-store"}); res.end(content);
  } catch { json(res,404,{message:"No encontrado"}); }
});
const port=Number(process.env.PORT)||8768;
server.listen(port,"0.0.0.0",()=>console.log(`Pruebas locales: http://localhost:${port}/admin.html · preview-admin@example.invalid / prueba-local-1234`));
