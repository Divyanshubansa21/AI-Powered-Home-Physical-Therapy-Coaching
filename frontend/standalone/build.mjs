import { build } from "esbuild";
import { copyFile, cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const out = "../public/standalone";
await mkdir(out,{recursive:true});
await build({ entryPoints:["entry.tsx"], outfile:path.join(out,"app.js"), bundle:true, minify:true,
  jsx:"automatic", format:"iife", target:["safari16","chrome100"], define:{"process.env.NODE_ENV":'"production"'} });
const model = await readFile("pose_landmarker_lite.task");
if (createHash("sha256").update(model).digest("hex") !== "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a")
  throw Error("Unexpected pose model checksum");
await writeFile(path.join(out,"pose.task"),model);
await cp("node_modules/@mediapipe/tasks-vision/wasm",path.join(out,"wasm"),{recursive:true});
for (const name of ["app-192.png","app-512.png","app-maskable.png","studio-preview.webp"])
  await copyFile("../public/"+name,path.join(out,name));
await cp("../public/type",path.join(out,"type"),{recursive:true});
await copyFile("../node_modules/react/LICENSE",path.join(out,"React-LICENSE.txt"));
await copyFile("index.html",path.join(out,"index.html"));
await copyFile("NOTICE.txt",path.join(out,"NOTICE.txt"));
await copyFile("Apache-2.0.txt",path.join(out,"Apache-2.0.txt"));
const css = (await readFile("../app/globals.css","utf8")).replace('@import "tailwindcss";',"")
  .replaceAll('url("/','url("./');
await writeFile(path.join(out,"app.css"),css+"\nbutton{color:inherit}h1{margin:0}.offline-status{text-align:center;background:#eaf2df;color:#253229;font:13px/1.7 system-ui;padding:3px}");
const manifest = JSON.parse(await readFile("../public/manifest.webmanifest","utf8"));
Object.assign(manifest,{id:"./index.html",start_url:"./index.html",scope:"./",name:"Physio Coach Offline",short_name:"Physio Coach"});
for(const icon of manifest.icons) icon.src="."+icon.src;
await writeFile(path.join(out,"manifest.webmanifest"),JSON.stringify(manifest));
const files = (await readdir(out,{recursive:true,withFileTypes:true}))
  .filter(e=>e.isFile() && e.name!=="offline.js").map(e=>path.relative(out,path.join(e.parentPath,e.name)).replaceAll("\\","/")).sort();
const hash = createHash("sha256");
for(const name of files) hash.update(name).update(await readFile(path.join(out,name)));
const template = await readFile("offline.template.js","utf8");
await writeFile(path.join(out,"offline.js"),template.replace("__VERSION__",hash.digest("hex").slice(0,16))
  .replace('"__ASSETS__"',JSON.stringify(files)));


