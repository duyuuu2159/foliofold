#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=file=>fs.readFileSync(path.resolve(__dirname,"..",file),"utf8");
const usage="Usage: node tools/inline.cjs [--help | new-output.html]";
function main(args) {
  if(args.length===1&&["-h","--help"].includes(args[0])) {
    console.log(usage);
    return 0;
  }
  if(args.length>1) throw Error("Expected at most one output path.");
  const out=args.length?args[0]:"foliofold.html";
  if(path.extname(out).toLowerCase()!==".html") throw Error("Choose a new .html path");
  let html=read("index.html");
  const scripts=[];
  html=html.replace(/<script defer src="(src\/\w+\.js)"><\/script>/g,(_,src)=>{
    scripts.push("<script>\n"+read(src).replace(/<\/script/gi,"<\\/script")+"\n</script>");
    return "";
  }).replace('<link rel="stylesheet" href="src/editor.css">',()=>"<style>\n"+read("src/editor.css")+"</style>")
    .replace("</body>",()=>scripts.join("\n")+"\n<!--\n"+read("LICENSE").replaceAll("--","—")+"\n-->\n</body>");
  if(scripts.length!==3||html.includes('="src/')) throw Error("Some resources are still external");
  fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
  fs.writeFileSync(out,html,{flag:"wx"});
  console.log("Wrote",out,Buffer.byteLength(html),"bytes");
  return 0;
}
try {
  process.exitCode=main(process.argv.slice(2));
} catch(error) {
  console.error("foliofold: "+error.message);
  console.error(usage);
  process.exitCode=2;
}
