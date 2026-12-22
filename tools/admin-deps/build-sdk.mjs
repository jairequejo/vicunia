import { build } from "esbuild";
import { readFile, writeFile, readdir, access } from "node:fs/promises";
import path from "node:path";
const result=await build({entryPoints:["sdk-entry.js"],bundle:true,format:"esm",platform:"browser",minify:true,legalComments:"eof",metafile:true,outfile:"../../landing-nueva/vendor/supabase-2.121.0.js"});
const packages=new Map();
for(const input of Object.keys(result.metafile.inputs)){
 let directory=path.dirname(path.resolve(input));
 while(directory.includes("node_modules")){
  try{const pkg=JSON.parse(await readFile(path.join(directory,"package.json"),"utf8"));
   if(pkg.name){packages.set(pkg.name,{pkg,directory});break;}
  }catch{}
  directory=path.dirname(directory);
 }
}
let notices="THIRD-PARTY NOTICES - SDK Supabase 2.121.0\n";
for(const {pkg,directory} of packages.values()){
 const files=(await readdir(directory)).filter(file=>/^licen[cs]e(?:\.|$)/i.test(file));
 if(!files.length)throw new Error(`Falta el texto de licencia de ${pkg.name}`);
 notices+=`\n\n${pkg.name} ${pkg.version}\n`;
 for(const file of files) notices+="\n"+(await readFile(path.join(directory,file),"utf8")).replace(/\r\n/g,"\n");
}
await writeFile("../../landing-nueva/vendor/THIRD_PARTY_NOTICES.txt",notices);
console.log(`SDK y licencias: ${[...packages.keys()].join(", ")}`);
