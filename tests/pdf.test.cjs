"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const P=require("../src/press.js");
const {readFileSync}=require("node:fs"), path=require("node:path");
const image={width:8,height:8,bytes:readFileSync(path.join(__dirname,"red.jpg"))};

function inspect(count,opts={}) {
  const data=P.pdf(Array(count).fill(image),opts);
  const text=Buffer.from(data).toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4\n%"));
  const xref=Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)[1]);
  assert.equal(text.slice(xref,xref+4),"xref");
  const table=text.slice(xref).split("\n"), total=Number(table[1].split(" ")[1]);
  assert.ok(total>count+4);
  for(let i=1;i<total;i++) {
    const offset=Number(table[2+i].slice(0,10));
    assert.equal(text.slice(offset).split("\n")[0],i+" 0 obj");
  }
  const objects=[...text.matchAll(/\/Length (\d+) >>\nstream\n/g)];
  for (const r of objects) {
    const end=r.index+r[0].length+Number(r[1]);
    assert.equal(text.slice(end,end+10),"\nendstream");
  }
  assert.equal(objects.length,count+P.impose(count,opts).faces.length);
  return text;
}

test("PDF byte lengths, page counts and xref survive binary JPEG data",()=>{
  for(const count of [1,2,4,5,7,12,31,32]) {
    const text=inspect(count);
    assert.equal((text.match(/\/Type \/Page /g)||[]).length,Math.ceil(count/4)*2);
    assert.equal((text.match(/\/Subtype \/Image /g)||[]).length,count);
  }
});
test("reader writes the source order without fold marks",()=>{
  const text=inspect(3,{mode:"reader",size:"Letter",folios:true});
  assert.match(text,/\/MediaBox \[0 0 396 612\]/);
  assert.equal(text.includes("0.35 G"),false);
  assert.ok(text.indexOf("/I0 Do")<text.indexOf("/I2 Do"));
  assert.match(text,/\(3\) Tj/);
});
test("same input produces identical PDFs on repeated runs",()=>{
  assert.deepEqual(P.pdf([image,image]),P.pdf([image,image]));
});
test("booklet references outside cover and fold marks first",()=>{
  const text=inspect(8);
  assert.deepEqual([...text.matchAll(/\/I(\d+) Do/g)].map(m=>Number(m[1])),[7,0,1,6,5,2,3,4]);
  assert.equal((text.match(/0\.35 G/g)||[]).length,4);
  assert.equal(text.includes(" Tj"),false);
});
test("file paths and user labels never get into printable output",()=>{
  const bytes=P.pdf([{...image,name:"hidden-name-29.jpg"}]);
  assert.ok(!Buffer.from(bytes).includes("hidden-name-29"));
});
test("reject missing images, invalid signatures or dimensions",()=>{
  for(const images of [[],null,Array(33).fill(image),[undefined],[{...image,width:-2}],
    [{...image,bytes:new Uint8Array(99)}],[{...image,bytes:image.bytes.slice(0,-1)}]])
    assert.throws(()=>P.pdf(images));
});
