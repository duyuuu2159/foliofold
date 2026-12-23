(() => {
  "use strict";
  const P = window.Press;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const languages = {
    en: {
      pages:"Pages", add:"Add", export:"Export PDF", help:"Print guide", empty:"New",
      earlier:"Move up", later:"Move down", turn:"Rotate clockwise", remove:"Remove", undo:"Undo page edit",
      booklet:"Booklet", reader:"Reading proof", sample:"Load sample", settings:"Print settings",
      paper:"Sheet size", binding:"Binding", left:"Left edge", right:"Right edge", fit:"Image fit",
      contain:"Fit entire page", cover:"Fill and crop", pad:"Insert blanks", end:"At the end",
      beforeLast:"Before back cover", margin:"Margin", folios:"Page numbers", marks:"Fold marks",
      hint:"Drop JPG, PNG or WebP files • up to 32 pages • no uploads",
      prev:"Previous side", next:"Next side", front:"Front", back:"Back", page:"Page",
      sheet:"Sheet", sheets:"sheet(s)", sides:"sides", blanks:"blank(s)", close:"Close",
      browse:"Add images to start", blank:"Blank", emptyTip:"Add page images in reading order.",
      printTip:"Print double-sided at actual size, flip on the short edge. Nest sheets, then fold.",
      readerTip:"One page per side, in reading order. No automatic blanks or fold marks.",
      guide:"Start a new project, then add JPG, PNG or WebP page images in reading order. The example is an original, exportable eight-page edition. This is not a PDF importer.",
      guide2:"For a booklet, the desk pairs pages on each side of the sheet. By default the last image is the back cover. Change blank placement if it is a content page. The grey preview seam is not printed.",
      guide3:"Print landscape, two-sided, actual size, short-edge flip. Do not enable the printer’s own booklet mode. Test one sheet first. Stack the outermost sheet around the rest and fold down the middle.",
      guide4:"All work is in memory. Export before closing this tab. JPEG compression, rotating and downsampling to 2400 px can affect print sharpness. Use ← / → for sides, R to rotate, Ctrl or Cmd + Z to undo page edits.",
      loading:"Preparing images…", exporting:"Preparing PDF…", exported:"PDF prepared.",
      invalid:"Could not load this batch. Use JPG, PNG or WebP under 16 MiB and 32 MP each.",
      full:"No changes: the edition would exceed 32 pages.", failed:"PDF creation failed. Try fewer or smaller pages.",
      coverName:"Cover", backName:"Back cover", study:"Study", reset:"New blank project", proof:"Reading proof",
      private:"Local session only", busy:"Please wait…", noImage:"No pages", pp:"pages"
    },
    zh: {
      pages:"页面", add:"添加", export:"导出 PDF", help:"打印说明", empty:"新建", earlier:"上移",
      later:"下移", turn:"顺时针旋转", remove:"移除", undo:"撤销页面操作", booklet:"小册子拼版",
      reader:"阅读校样", sample:"加载示例", settings:"打印设置", paper:"纸张尺寸", binding:"装订方向",
      left:"左侧装订", right:"右侧装订", fit:"图片适配", contain:"保留全图", cover:"铺满并裁切",
      pad:"补白位置", end:"末尾补白", beforeLast:"在封底前补白", margin:"边距",
      folios:"原稿页码", marks:"折线标记", hint:"拖入 JPG、PNG 或 WebP 图片 · 最多 32 页 · 不上传",
      prev:"上一面", next:"下一面", front:"正面", back:"背面", page:"页", sheet:"纸张",
      sheets:"张纸", sides:"面", blanks:"页补白", close:"关闭", browse:"添加图片开始排版", blank:"空白",
      emptyTip:"按阅读顺序添加图片。", printTip:"横向双面，按实际尺寸打印，沿短边翻转。将纸张依次套叠后对折。",
      readerTip:"按阅读顺序逐页导出，不拼版、不补白、无折线标记。",
      guide:"点击「新建」清空示例，再按阅读顺序添加 JPG、PNG 或 WebP。默认示例为可直接导出的原创八页小册子。本工具不导入 PDF。",
      guide2:"小册子模式预览每张纸正反面的配对顺序。最后一张图片默认为封底；若为正文，可改用末尾补白。灰色的预览中缝不会印出。",
      guide3:"使用横向双面、实际尺寸、沿短边翻转。不要再开启打印机的小册子模式。先试印一张；将第一张纸放在最外层，套叠后沿中线对折。",
      guide4:"页面仅保存在内存中，关闭前请导出。图片最长边限制为 2400 像素，JPEG 压缩可能影响细节。← / → 翻面，R 旋转，Ctrl 或 Cmd + Z 撤销页面操作。",
      loading:"正在处理图片…", exporting:"正在生成 PDF…", exported:"PDF 已生成。",
      invalid:"本批导入失败。请使用不超过 16 MiB、3200 万像素的 JPG、PNG 或 WebP。",
      full:"未更改工程：合计将超过 32 页。", failed:"导出失败，请尝试减少页数或缩小图片。",
      coverName:"封面", backName:"封底", study:"图版", reset:"空白工程", proof:"阅读校样",
      private:"仅保留本次会话", busy:"请稍候…", noImage:"还没有页面", pp:"页"
    }
  };
  const linkedLocale = new URLSearchParams(location.search).get("lang")?.toLowerCase();
  const linkedLanguage = ["zh", "zh-cn", "zh-hans"].includes(linkedLocale) ? "zh"
    : linkedLocale === "en" ? "en" : null;
  let lang = linkedLanguage ?? (/^zh/i.test(navigator.language) ? "zh" : "en");
  let pages=window.SampleEdition(), selected=0, side=0, busy=false, fromDrag=null;
  let config=P.settings(), plan=null;
  const past=[];
  const t=key=>languages[lang][key];
  const status=(key="") => { $("#status").textContent=t(key) || ""; };
  const size=item=>item.turn%2 ?
    {width:item.canvas.height, height:item.canvas.width} : {width:item.canvas.width,height:item.canvas.height};
  function draw(g,item,x,y,w,h) {
    g.save();
    g.translate(x+w/2,y+h/2);
    g.rotate(Math.PI*item.turn/2);
    const [a,b]=item.turn%2?[h,w]:[w,h];
    g.drawImage(item.canvas,-a/2,-b/2,a,b);
    g.restore();
  }
  function displayName(item) {
    if (!item.sample) return item.name;
    if (item.name==="Cover") return t("coverName");
    if (item.name==="Back cover") return t("backName");
    return t("study")+" "+item.name.slice(-2);
  }
  function showOrder(face) {
    $("#order").replaceChildren();
    for (const id of face.slots) {
      const chip = document.createElement("span");
      chip.textContent=id===null?t("blank"):String(id+1).padStart(2,"0");
      $("#order").append(chip);
    }
  }
  function preview() {
    const canvas=$("#proof"), empty=!pages.length, print=config.mode==="booklet";
    canvas.hidden=empty;
    $("#browse").hidden=!empty;
    $("#export").disabled=busy||empty;
    $("#order").hidden=empty;
    $("#pageCount").textContent=pages.length;
    $("#paper").textContent=config.size+"  /  "+(print?"2-up":"1-up");
    $("#distance").textContent=config.margin+" mm";
    for(const key of ["booklet","reader"]) $("#"+key).setAttribute("aria-pressed",config.mode===key);
    $$(".print").forEach(el=>el.hidden=!print);
    if (empty) {
      plan=null;
      $("#totals").textContent=t("noImage");
      $("#instruction").textContent=t("emptyTip");
      $("#count").textContent="0 / 0"; $("#face").textContent=t("reset");
      $("#prev").disabled=$("#next").disabled=true;
      return;
    }
    plan=P.impose(pages.length,config);
    side=Math.max(0,Math.min(side,plan.faces.length-1));
    const face=plan.faces[side];
    $("#prev").disabled=side===0;$("#next").disabled=side===plan.faces.length-1;
    $("#count").textContent=(side+1)+" / "+plan.faces.length;
    $("#face").textContent=print?t("sheet")+" "+face.sheet+" · "+t(face.side):t("page")+" "+(side+1);
    const unit=(n,key)=>lang==="en"?(n===1?t(key).replace("(s)",""):t(key).replace("(s)","s")):t(key);
    $("#totals").textContent=print?[plan.sheets+" "+unit(plan.sheets,"sheets"),plan.faces.length+" "+t("sides"),plan.blanks+" "+unit(plan.blanks,"blanks")].join(" · "):pages.length+" "+t("pp");
    $("#instruction").textContent=t(print?"printTip":"readerTip");
    showOrder(face);
    const scale=1800/Math.max(plan.width,plan.height);
    canvas.width=Math.round(plan.width*scale);
    canvas.height=Math.round(plan.height*scale);
    canvas.setAttribute("aria-label",$("#face").textContent+" · "+face.slots.map(i=>i===null?t("blank"):i+1).join(", "));
    const g=canvas.getContext("2d");
    g.scale(scale,scale);
    g.fillStyle="white";
    g.fillRect(0,0,plan.width+1,plan.height+1);
    face.slots.forEach((id,k)=>{
      if (id===null) return;
      const item=pages[id];
      const p=P.place(plan,k,size(item),config), c=p.clip;
      g.save();g.beginPath();g.rect(c.x,plan.height-c.y-c.h,c.w,c.h);g.clip();
      draw(g,item,p.x,plan.height-p.y-p.h,p.w,p.h);
      g.restore();
      if (config.folios) {
        g.font="9px Arial";g.fillStyle="#474747";g.textAlign="center";
        g.fillText(String(id+1),p.captionX,plan.height-p.captionY);
      }
    });
    if (print) {
      const center=plan.width/2;
      g.fillStyle="rgba(0,0,0,.14)";g.fillRect(center-.35,0,.7,plan.height);
      if(config.marks) {
        g.fillStyle="#595959";g.fillRect(center-.225,0,.45,10);
        g.fillRect(center-.225,plan.height-10,.45,10);
      }
    }
    resize();
  }
  function resize() {
    if (!plan) return;
    const desk=$("#desk");
    const w=Math.max(100,Math.min(desk.clientWidth*.89,(desk.clientHeight-82)*plan.width/plan.height));
    $("#proof").style.width=w+"px";
    $("#order").style.width=w+"px";
  }
  function changeSide(n) {
    if (!plan||busy) return;
    side=Math.min(plan.faces.length-1,Math.max(0,n));
    preview();
  }
  function remember() {
    past.push({pages,selected,side});
    // Moving pages only copies arrays. Bound retained raster memory as well.
    const retained=new Set(pages.map(p=>p.canvas));
    let budget=0;
    for(let i=past.length-1;i>=0;i--) {
      for(const p of past[i].pages) if(!retained.has(p.canvas)) {
        retained.add(p.canvas);budget+=p.canvas.width*p.canvas.height;
      }
      if (budget>60e6 || past.length-i>30) {past.splice(0,i+1);break;}
    }
  }
  function focusSide() {
    if (!pages.length) {side=selected=0;return;}
    selected=Math.max(0,Math.min(selected,pages.length-1));
    side=P.impose(pages.length,config).faces.findIndex(face=>face.slots.includes(selected));
  }
  function change(items,index) {
    if(busy) return;
    remember();
    pages=items;selected=index;
    focusSide();render(true);status();
  }
  function move(from,to) {
    if(from!==to && from>=0 && to>=0 && from<pages.length && to<pages.length)
      change(P.move(from,to,pages),to);
  }
  function render(reveal=false) {
    const root=$("#list"), pos=root.scrollTop;
    root.replaceChildren();
    pages.forEach((item,i)=>{
      const el=document.createElement("button");
      el.className="item";el.setAttribute("aria-pressed",selected===i);
      el.draggable=true;el.dataset.id=i;
      const thumb=document.createElement("canvas");
      const {width,height}=size(item), ratio=Math.min(72/width,94/height);
      thumb.width=Math.max(1,Math.round(width*ratio));
      thumb.height=Math.max(1,Math.round(height*ratio));
      draw(thumb.getContext("2d"),item,0,0,thumb.width,thumb.height);
      const name=document.createElement("span"), number=document.createElement("small");
      name.textContent=displayName(item);name.title=name.textContent;number.textContent=String(i+1).padStart(2,"0");
      el.append(thumb,name,number);
      el.onclick=()=>{if(!busy){selected=i;focusSide();render();$("#list").children[i].focus({preventScroll:true});}};
      el.ondragstart=e=>{fromDrag=i;e.dataTransfer.setData("text/plain",String(i));};
      el.ondragover=e=>{e.preventDefault();if(fromDrag!==null)el.classList.add("over");};
      el.ondragleave=()=>el.classList.remove("over");
      el.ondragend=()=>{fromDrag=null;el.classList.remove("over");};
      el.ondrop=e=>{
        el.classList.remove("over");
        if(fromDrag===null)return;
        e.preventDefault();e.stopPropagation();
        const origin=fromDrag;fromDrag=null;move(origin,i);
      };
      root.append(el);
    });
    root.scrollTop=pos;
    if(reveal) root.children[selected]?.scrollIntoView({block:"nearest",inline:"nearest"});
    $("#earlier").disabled=selected<=0;
    $("#later").disabled=selected>=pages.length-1;
    $("#remove").disabled=$("#turn").disabled=!pages.length;
    $("#undo").disabled=!past.length;
    $("#add").disabled=pages.length>=P.MAX;
    preview();
  }
  function localize() {
    document.documentElement.lang=lang==="zh"?"zh-CN":"en";
    $$("[data-t]").forEach(el=>el.textContent=t(el.dataset.t));
    $$("[data-hint]").forEach(el=>{ el.title=t(el.dataset.hint); el.setAttribute("aria-label",el.title); });
    $("#language").textContent=lang==="en"?"中文":"EN";
    status("private");
    render();
  }
  function lock(value) {
    busy=value;
    $("main").inert=value;
    $("header").inert=value;
    $("#export").disabled=busy || !pages.length;
  }
  async function fromFile(file) {
    if(!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size>16*1024*1024)
      throw Error("Image format or size");
    const bitmap=await createImageBitmap(file);
    try {
      if(bitmap.width*bitmap.height>32e6 || bitmap.width>16384 || bitmap.height>16384)
        throw Error("Too many pixels");
      const canvas=document.createElement("canvas");
      const scale=Math.min(2400/Math.max(bitmap.width,bitmap.height),1);
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const g=canvas.getContext("2d");
      g.fillStyle="#fff";g.fillRect(0,0,canvas.width,canvas.height);
      g.imageSmoothingQuality="high";
      g.drawImage(bitmap,0,0,canvas.width,canvas.height);
      return {canvas,name:file.name,turn:0};
    } finally {bitmap.close();}
  }
  async function importFiles(files) {
    if(busy||!files.length) return;
    if(files.length+pages.length>P.MAX) {status("full");return;}
    const items=[];
    lock(true);status("loading");
    try {
      for(const file of files) items.push(await fromFile(file));
      lock(false);
      change(pages.concat(items),pages.length);
    } catch { status("invalid"); }
    finally { lock(false); }
  }
  async function jpeg(item) {
    const {width,height}=size(item);
    let c=item.canvas;
    if (item.turn) {
      c=document.createElement("canvas");c.width=width;c.height=height;
      draw(c.getContext("2d"),item,0,0,width,height);
    }
    const blob=await new Promise(resolve=>c.toBlob(resolve,"image/jpeg",.94));
    if (!blob || blob.type!=="image/jpeg") throw Error("JPEG unavailable");
    const bytes=new Uint8Array(await blob.arrayBuffer());
    return {bytes,width,height};
  }
  async function publish() {
    if (!pages.length||busy)return;
    lock(true);status("exporting");
    try {
      const images=[];
      for(const item of pages) images.push(await jpeg(item));
      const file=new Blob([P.pdf(images,config)],{type:"application/pdf"});
      const link=document.createElement("a");
      link.href=URL.createObjectURL(file);
      link.download="foliofold-"+config.mode+"-"+config.size+".pdf";
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      status("exported");
    } catch {status("failed");}
    finally {lock(false);}
  }
  for(const key of Object.keys(config)) {
    if(key==="mode")continue;
    const el=$("#"+key);
    if (el.type==="checkbox") el.checked=config[key];
    else el.value=config[key];
    el.oninput=()=>{
      config[key]=el.type==="checkbox"?el.checked:el.type==="range"?Number(el.value):el.value;
      preview();
    };
  }
  for(const mode of ["reader","booklet"]) $("#"+mode).onclick=()=>{
    config.mode=mode;focusSide();preview();
  };
  $("#add").onclick=$("#browse").onclick=()=>$("#images").click();
  $("#images").onchange=e=>{
    const files=Array.from(e.target.files);
    e.target.value="";importFiles(files);
  };
  document.addEventListener("dragover",e=>{e.preventDefault();if(e.dataTransfer.types.includes("Files")) $("#desk").classList.add("drop");});
  document.addEventListener("dragleave",e=>{if(!e.relatedTarget)$("#desk").classList.remove("drop");});
  document.addEventListener("drop",e=>{
    e.preventDefault();$("#desk").classList.remove("drop");
    if(e.dataTransfer.files.length) importFiles(Array.from(e.dataTransfer.files));
    fromDrag=null;
  });
  $("#prev").onclick=()=>changeSide(side-1);
  $("#next").onclick=()=>changeSide(side+1);
  $("#earlier").onclick=()=>move(selected,selected-1);
  $("#later").onclick=()=>move(selected,selected+1);
  $("#remove").onclick=()=>change(pages.filter((_,i)=>i!==selected),selected);
  $("#turn").onclick=()=>change(P.rotate(selected,1,pages),selected);
  $("#undo").onclick=()=>{
    if(busy || !past.length)return;
    ({pages,selected,side}=past.pop());render(true);status();
  };
  $("#language").onclick=()=>{lang=lang==="zh"?"en":"zh";localize();};
  $("#sample").onclick=()=>change(sample,0);
  $("#empty").onclick=()=>{if(pages.length) change([],0);};
  $("#export").onclick=publish;
  $("#help").onclick=()=>$("#guide").showModal();
  $("#close").onclick=()=>$("#guide").close();
  document.addEventListener("keydown",e=>{
    if(busy||$("#guide").open||e.target.matches("input,select")||e.altKey||e.repeat)return;
    if(e.ctrlKey||e.metaKey) {
      if(e.key.toLowerCase()==="z") {e.preventDefault(); $("#undo").click();}
      return;
    }
    if(e.key==="ArrowLeft") changeSide(side-1);
    if(e.key==="ArrowRight") changeSide(side+1);
    if(e.key.toLowerCase()==="r") $("#turn").click();
  });
  new ResizeObserver(resize).observe($("#desk"));
  pages.forEach(p=>{p.sample=true;});
  const sample=pages;
  localize();
})();
