"use strict";
const {chromium}=require("playwright-core");
const path=require("node:path"),fs=require("node:fs"),os=require("node:os");
const {pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
async function main() {
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),"foliofold-qa-"));
  const output=process.env.QA_OUT||scratch;
  const errors=[],net=[];
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXE});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900},locale:"en-US",acceptDownloads:true});
    page.setDefaultTimeout(8500);
    page.on("pageerror",e=>errors.push(e.message));
    page.on("request",r=>{if(/^https?:/i.test(r.url()))net.push(r.url());});
    const launch=process.env.STUDIO_PATH||path.resolve(__dirname,"../index.html");
    await page.goto(pathToFileURL(launch).href);
    const click=s=>page.locator(s).click(), text=s=>page.locator(s).textContent();
    const order=()=>page.locator("#order span").allTextContents();
    const screenshot=async n=>page.screenshot({path:path.join(output,n+".png"),fullPage:true});
    async function download(name) {
      const pending=page.waitForEvent("download");
      await click("#export");
      const dl=await pending;
      const file=path.join(output,name+".pdf");
      await dl.saveAs(file);
      const bytes=fs.readFileSync(file);
      assert.equal(bytes.subarray(0,8).toString(),"%PDF-1.4");
      assert.ok(bytes.subarray(-8).toString().includes("%%EOF"));
      console.log(name,bytes.length,dl.suggestedFilename());
      return bytes;
    }
    assert.equal(await text("#pageCount"),"8");
    assert.deepEqual(await order(),["08","01"]);
    await screenshot("desktop");
    const book=await download("shapenotes");
    assert.equal((book.toString("latin1").match(/\/Type \/Page /g)||[]).length,4);
    await click("#next");assert.deepEqual(await order(),["02","07"]);
    await click("#next");assert.deepEqual(await order(),["06","03"]);
    await click("#next");assert.deepEqual(await order(),["04","05"]);
    assert.ok(await page.isDisabled("#next"));
    await page.selectOption("#binding","right");
    assert.deepEqual(await order(),["05","04"]);
    await click("#reader");
    assert.deepEqual(await order(),["01"]);
    assert.equal(await page.locator("label.print:visible").count(),0);
    await click("#folios");
    const reader=await download("reader");
    assert.equal((reader.toString("latin1").match(/\/Type \/Page /g)||[]).length,8);
    await click("#booklet");
    await page.selectOption("#binding","left");
    await click("#remove");
    assert.equal(await text("#pageCount"),"7");
    assert.deepEqual(await order(),["07","01"]);
    await page.selectOption("#pad","end");
    assert.deepEqual(await order(),["Blank","01"]);
    await click("#undo");
    await click("#later");
    assert.equal(await text(".item:first-child span"),"Study 01");
    await page.keyboard.press("Control+z");
    assert.equal(await text(".item:first-child span"),"Cover");
    await page.locator(".item").first().dragTo(page.locator(".item").nth(2));
    assert.equal(await text(".item:nth-child(3) span"),"Cover");
    await click("#empty");
    assert.ok(await page.isDisabled("#export"));
    const red=fs.readFileSync(path.join(__dirname,"red.jpg"));
    const good={name:"我的夏天.jpg",mimeType:"image/jpeg",buffer:red};
    const bad={name:"bad.jpg",mimeType:"image/jpeg",buffer:Buffer.from("oops")};
    await page.setInputFiles("#images",[good,bad]);
    await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("Could not"));
    assert.equal(await text("#pageCount"),"0");
    await page.setInputFiles("#images",Array.from({length:33},()=>good));
    assert.match(await text("#status"),/exceed/);
    const png=await page.screenshot({clip:{x:0,y:0,width:150,height:90}});
    await page.setInputFiles("#images",[good,{name:"page.png",mimeType:"image/png",buffer:png}]);
    await page.waitForFunction(()=>document.querySelector("#pageCount").textContent==="2");
    assert.equal(await text(".item:first-child span"),"我的夏天.jpg");
    await click("#later");await click(".item:first-child");await click("#turn");
    await page.selectOption("#size","Letter");
    await page.selectOption("#fit","cover");
    await page.selectOption("#pad","beforeLast");
    const proof=await download("imported");
    assert.equal((proof.toString("latin1").match(/\/Subtype \/Image /g)||[]).length,2);
    assert.ok(proof.toString("latin1").includes("/Width 90 /Height 150"));
    assert.ok(!proof.includes("page.png"));
    await click("#sample");
    await click("#language");
    assert.equal(await text("#export span"),"导出 PDF");
    await click("#help");
    assert.ok(await page.isVisible("#guide"));
    await page.keyboard.press("Escape");
    await page.selectOption("#size","A4");
    await page.selectOption("#fit","contain");
    await click("#folios");
    for(const width of [320,360,390,412,460,540,680,681,740,900,901,1000,1310,1600]) {
      await page.setViewportSize({width,height:844});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      const check=await page.evaluate(()=>{
        const box=s=>document.querySelector(s).getBoundingClientRect();
        return {width:document.documentElement.scrollWidth,
          proof:box("#proof").width,desk:box("#desk").width,bottom:box("#proof").bottom,
          nav:box(".navigation").top};
      });
      assert.ok(check.width<=width&&check.proof<=check.desk&&check.proof>200&&check.bottom<=check.nav,JSON.stringify({width,check}));
      if(width===390)await screenshot("mobile");
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(net,[]);
    console.log("PASS: 14 viewports, real image imports, three PDF downloads, all sides, padding, rotations, drag, undo, language. Zero HTTP.");
  } finally {await browser.close();fs.rmSync(scratch,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
