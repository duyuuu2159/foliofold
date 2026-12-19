#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=file=>fs.readFileSync(path.resolve(__dirname,"..",file),"utf8");
let html=read("index.html");
const scripts=[];
html=html.replace(/<script defer src="(src\/\w+\.js)"><\/script>/g,(_,src)=>{
  scripts.push("<script>\n"+read(src).replace(/<\/script/gi,"<\\/script")+"\n</script>");
  return "";
}).replace('<link rel="stylesheet" href="src/editor.css">',()=>"<style>\n"+read("src/editor.css")+"</style>")
  .replace("</body>",()=>scripts.join("\n")+"\n<!--\n"+read("LICENSE").replaceAll("--","—")+"\n-->\n</body>");
if(scripts.length!==3||html.includes('="src/')) throw Error("Some resources are still external");
const out=process.argv[2]||"foliofold.html";
if(path.extname(out).toLowerCase()!==".html") throw Error("Choose a new .html path");
fs.writeFileSync(out,html,{flag:"wx"});
console.log("Wrote",out,Buffer.byteLength(html),"bytes");
