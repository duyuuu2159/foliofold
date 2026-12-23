"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const cp=require("node:child_process");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const P=require("../src/press.js");

test("a 12-page stack from the outside in",()=>{
  const plan=P.impose(12);
  assert.deepEqual(plan.faces.map(f=>f.slots),[[11,0],[1,10],[9,2],[3,8],[7,4],[5,6]]);
  assert.equal(plan.sheets,3);
  assert.equal(plan.blanks,0);
});
test("all sizes, bindings and padding positions fold back into reading order",()=>{
  for (let n=1;n<=P.MAX;n++) for(const binding of ["left","right"]) for(const pad of ["beforeLast","end"]) {
    const p=P.impose(n,{binding,pad});
    const folded=Array(4*p.sheets).fill(-1);
    for(let i=0;i<p.sheets;i++){
      const pair=p.faces.slice(i*2,i*2+2);
      assert.equal(pair[0].side,"front");assert.equal(pair[1].side,"back");
      const [fl,fr,bl,br]=pair.flatMap(f=>binding==="left"?f.slots:[...f.slots].reverse());
      folded[i*2]=fr;
      folded[i*2+1]=bl;
      folded[folded.length-2*i-1]=fl;
      folded[folded.length-2*i-2]=br;
    }
    assert.deepEqual(folded.filter(i=>i!==null),Array.from({length:n},(_,j)=>j));
    assert.equal(folded.filter(i=>i===null).length,p.blanks);
    assert.equal(folded[0],0);
    if (pad==="beforeLast" && n>1) assert.equal(folded.at(-1),n-1);
    if(pad==="end") assert.equal(folded[n-1],n-1);
  }
});
test("one page always stays on the outside",()=>{
  assert.deepEqual(P.impose(1).faces.map(f=>f.slots),[[null,0],[null,null]]);
  assert.deepEqual(P.impose(2).faces.map(f=>f.slots),[[1,0],[null,null]]);
});
test("reader proof has no blank pages and half-width sheets",()=>{
  for(const size of Object.keys(P.SHEETS)){
    const p=P.impose(7,{size,mode:"reader",binding:"right"});
    assert.deepEqual(p.faces.flatMap(f=>f.slots),[0,1,2,3,4,5,6]);
    assert.equal(p.blanks,0); assert.equal(p.width*2,P.SHEETS[size][0]);
    assert.equal(p.height,P.SHEETS[size][1]);
  }
});
test("invalid settings and bounds fail before layout",()=>{
  for(const v of [0,-1,1.1,33,NaN,"4",undefined]) assert.throws(()=>P.impose(v));
  for(const opt of [{size:"__proto__"},{binding:"up"},{mode:"other"},{marks:"false"},
    {pad:"middle"},{fit:"scale"},{margin:-1},{margin:26},{margin:NaN},{folios:1}])
    assert.throws(()=>P.settings(opt));
});
test("contain and cover honor clip rectangles for all paper sizes",()=>{
  for(const size of Object.keys(P.SHEETS)) for(const mode of ["reader","booklet"])
    for(const fit of ["contain","cover"]) for(const margin of [0,6,25])
      for (const [width,height] of [[1,8000],[500,500],[8000,1],[840,1188]]) {
        const cfg={size,mode,fit,margin,folios:true};
        const plan=P.impose(3,cfg);
        for(let k=0;k<plan.faces[0].slots.length;k++) {
          const r=P.place(plan,k,{width,height},cfg), c=r.clip;
          assert.ok(c.w>0 && c.h>0);
          assert.ok(Math.abs(r.w/r.h-width/height)<1e-7);
          assert.ok(Math.abs(r.x+r.w/2-(c.x+c.w/2))<1e-6);
          assert.ok(Math.abs(r.y+r.h/2-(c.y+c.h/2))<1e-6);
          if(fit==="contain") assert.ok(r.w<=c.w+1e-8 && r.h<=c.h+1e-8);
          else assert.ok(r.w>=c.w-1e-8 && r.h>=c.h-1e-8);
          assert.ok(r.captionY<c.y);
        }
      }
});
test("zero pixel images and non-existent slots are rejected",()=>{
  assert.throws(()=>P.place(P.impose(3),1,{width:1,height:0}));
  assert.throws(()=>P.place(P.impose(3),2,{width:1,height:2}));
});
test("reordering and quarter turns are non-mutating",()=>{
  const a=[{turn:0},{turn:1},{turn:2}];
  const b=P.move(2,0,a);
  assert.deepEqual(b.map(p=>p.turn),[2,0,1]);
  assert.deepEqual(P.rotate(0,-1,a).map(p=>p.turn),[3,1,2]);
  assert.deepEqual(P.rotate(1,8,a),a);
  assert.equal(a[0].turn,0);
  assert.throws(()=>P.move(0,-1,a));
  assert.throws(()=>P.rotate(9,1,a));
});
test("portable builder has help, rejects ambiguous arguments and never overwrites",()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"foliofold-cli-"));
  const script=path.join(__dirname,"../tools/inline.cjs");
  const run=(...args)=>cp.spawnSync(process.execPath,[script,...args],{cwd:dir,encoding:"utf8"});
  try {
    const help=run("--help");
    assert.equal(help.status,0,help.stderr);
    assert.match(help.stdout,/Usage: node tools\/inline\.cjs/);
    assert.equal(help.stderr,"");
    const extra=run("kept.html","ignored.html");
    assert.equal(extra.status,2);
    assert.match(extra.stderr,/Expected at most one output path/);
    assert.doesNotMatch(extra.stderr,/\n\s+at /);
    assert.equal(fs.existsSync(path.join(dir,"kept.html")),false);
    assert.equal(fs.existsSync(path.join(dir,"ignored.html")),false);
    const built=run("foliofold.html");
    assert.equal(built.status,0,built.stderr);
    const html=fs.readFileSync(path.join(dir,"foliofold.html"),"utf8");
    assert.equal((html.match(/<script>/g)||[]).length,3);
    assert.doesNotMatch(html,/src="src\//);
    const again=run("foliofold.html");
    assert.equal(again.status,2);
    assert.doesNotMatch(again.stderr,/\n\s+at /);
    assert.equal(fs.readFileSync(path.join(dir,"foliofold.html"),"utf8"),html);
    const nested=path.join("drafts","中 文","foliofold.html");
    const nestedBuilt=run(nested);
    assert.equal(nestedBuilt.status,0,nestedBuilt.stderr);
    const nestedPath=path.join(dir,nested);
    const nestedHtml=fs.readFileSync(nestedPath,"utf8");
    assert.equal(nestedHtml,html);
    const nestedAgain=run(nested);
    assert.equal(nestedAgain.status,2);
    assert.equal(fs.readFileSync(nestedPath,"utf8"),nestedHtml);
  } finally {
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
