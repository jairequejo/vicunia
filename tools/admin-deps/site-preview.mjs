import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(fileURLToPath(new URL("../../landing-nueva/",import.meta.url)));
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".svg":"image/svg+xml",".ico":"image/x-icon",".xml":"application/xml",".woff2":"font/woff2"};
http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,"http://localhost:8770");
 if(url.pathname==="/__blank"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});return res.end("<!doctype html><html><head><title>Control sin scripts</title></head><body><p>Control sin JavaScript de VICUNIA</p></body></html>");}
 if(url.pathname==="/__responsive"){
  const width=[390,768,1440].includes(Number(url.searchParams.get("w")))?Number(url.searchParams.get("w")):390;
  const height=({390:844,768:1024,1440:900})[width];
  const page=["admin","catalogo","clicker","personalizar","index","__blank"].includes(url.searchParams.get("page"))?url.searchParams.get("page"):"admin";
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});return res.end(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Revisión ${page} ${width}</title><style>body{margin:0;background:#E6DFFE}iframe{display:block;width:${width}px;height:${height}px;border:0;background:white}</style></head><body><iframe title="Vista de revisión" src="/${page==="index"?"index.html":page}"></iframe></body></html>`);
 }
 let name=decodeURIComponent(url.pathname.slice(1))||"index.html";if(!path.extname(name))name+=".html";
 const target=path.resolve(root,name);if(!target.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 const content=await readFile(target);res.writeHead(200,{"Content-Type":mime[path.extname(name)]||"application/octet-stream","Cache-Control":"no-store"});res.end(content);
}catch{res.writeHead(404);res.end("No encontrado");}}).listen(8770,"0.0.0.0",()=>console.log("Vista real: http://localhost:8770/admin"));
