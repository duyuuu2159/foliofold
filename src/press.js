/* Foliofold: imposition in PDF points, and a minimal PDF writer for JPEG pages. */
(function (root, make) {
  const press = make();
  if (typeof module === "object" && module.exports) module.exports = press;
  else root.Press = press;
})(globalThis, function () {
  "use strict";
  const MM = 72 / 25.4;
  const SHEETS = Object.freeze({
    A4: Object.freeze([297 * MM, 210 * MM]),
    Letter: Object.freeze([792, 612]),
    A3: Object.freeze([420 * MM, 297 * MM])
  });
  const MAX = 32;
  function check(condition, message) {
    if (!condition) throw new RangeError(message);
  }
  function settings(options = {}) {
    const result = {
      size: options.size ?? "A4", mode: options.mode ?? "booklet",
      binding: options.binding ?? "left", margin: options.margin ?? 6,
      marks: options.marks ?? true, folios: options.folios ?? false,
      fit: options.fit ?? "contain", pad: options.pad ?? "beforeLast"
    };
    check(Object.hasOwn(SHEETS, result.size) && typeof result.size === "string", "Unknown paper");
    check(["booklet","reader"].includes(result.mode), "Unknown output mode");
    check(["left","right"].includes(result.binding), "Invalid binding");
    check(["beforeLast","end"].includes(result.pad), "Invalid padding placement");
    check(["contain","cover"].includes(result.fit), "Invalid image fit");
    check(typeof result.folios === "boolean" && typeof result.marks === "boolean", "Invalid switches");
    check(Number.isFinite(result.margin) && result.margin >= 0 && result.margin <= 25, "Margin must be 0–25 mm");
    return result;
  }

  // Indices are zero-based; null denotes an automatically inserted blank.
  function impose(count, options = {}) {
    check(Number.isInteger(count) && count >= 1 && count <= MAX, "Expected 1–32 pages");
    const config = settings(options);
    const order = Array.from({length:count},(_,i) => i);
    const [w,h] = SHEETS[config.size];
    const faces = [];
    if (config.mode === "reader") {
      for (const index of order) faces.push({sheet:index+1,side:"page",slots:[index]});
      return {width:w/2, height:h, faces, blanks:0, sheets:count, order};
    }
    const blanks = (4 - count % 4) % 4;
    // The first page is always the front cover; with two or more pages
    // preserve the last as the outside back cover unless explicitly disabled.
    order.splice(config.pad === "beforeLast" && count > 1 ? count-1 : count, 0, ...Array(blanks).fill(null));
    function add(sheet, side, a, b) {
      const slots = [order[a],order[b]];
      if (config.binding === "right") slots.reverse();
      faces.push({sheet,side,slots});
    }
    const sheets=order.length/4;
    for (let s=0;s<sheets;s++) {
      const start=2*s, end=order.length-1-start;
      add(s+1,"front",end,start);
      add(s+1,"back",start+1,end-1);
    }
    return {width:w,height:h,faces,blanks,sheets,order};
  }

  // Coordinates are from the lower left in PDF points. Both the preview and
  // the file writer use these extents. Rotate the raster before calling place.
  function place(plan, index, image, options = {}) {
    const cfg = settings(options);
    const columns = cfg.mode === "booklet" ? 2 : 1;
    check(Number.isInteger(index) && index >= 0 && index < columns, "No such slot");
    const {width, height} = image;
    check(Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0 &&
      width <= 32768 && height <= 32768, "Invalid pixel dimensions");
    const gap = cfg.margin * MM;
    const foot = cfg.folios ? 14 : 0;
    const panel = plan.width/columns;
    const clip = {x:panel*index+gap, y:gap+foot, w:panel-2*gap, h:plan.height-2*gap-foot};
    const scale = (cfg.fit === "contain" ? Math.min : Math.max)(clip.w/width, clip.h/height);
    const w=scale*width,h=scale*height;
    return {clip, x:clip.x+(clip.w-w)/2, y:clip.y+(clip.h-h)/2, w, h,
      captionX:panel*(index+.5), captionY:gap+3};
  }
  function num(x) { return String(Number(x.toFixed(4))); }
  const numbers = (...values) => values.map(num).join(" ");
  function commands(plan, face, images, cfg) {
    const ops=[];
    face.slots.forEach((id,k) => {
      if (id===null) return;
      const p=place(plan,k,images[id],cfg), c=p.clip;
      ops.push("q", numbers(c.x,c.y,c.w,c.h)+" re W n",
        numbers(p.w,0,0,p.h,p.x,p.y)+" cm","/I"+id+" Do","Q");
      if (cfg.folios) {
        const folio=String(id+1);
        ops.push("BT /F1 9 Tf 0.28 g "+numbers(p.captionX-2.5*folio.length,p.captionY)+" Td ("+folio+") Tj ET");
      }
    });
    if (cfg.marks && cfg.mode==="booklet") {
      const x=num(plan.width/2), y=num(plan.height), y2=num(plan.height-10);
      ops.push("q 0.35 G 0.45 w "+x+" 0 m "+x+" 10 l "+x+" "+y+" m "+x+" "+y2+" l S Q");
    }
    return ops.join("\n")+"\n";
  }
  const encoder = new TextEncoder();
  function pdf(images, options={}) {
    check(Array.isArray(images), "Expected image array");
    const cfg=settings(options), plan=impose(images.length,cfg);
    const blocks = [], offsets = [0];
    let total=0;
    function append(chunk) {
      const bytes=typeof chunk==="string" ? encoder.encode(chunk) : chunk;
      blocks.push(bytes);
      total+=bytes.byteLength;
      check(total<=128*1024*1024, "PDF exceeds 128 MiB");
    }
    function begin() {
      const id=offsets.length;
      offsets.push(total);
      append(id+" 0 obj\n");
    }
    function plain(obj) { begin(); append(obj+"\nendobj\n"); }
    function stream(dict,bytes) {
      begin();
      append("<< "+dict+" /Length "+bytes.byteLength+" >>\nstream\n");
      append(bytes); append("\nendstream\nendobj\n");
    }
    append("%PDF-1.4\n%");
    append(Uint8Array.from([241,242,243,244,10]));
    // 1 catalog, 2 page tree, 3 folio font, 4.. images, then [page, stream].
    const pageBase=4+images.length;
    plain("<< /Type /Catalog /Pages 2 0 R >>");
    const kids=plan.faces.map((_,i) => (pageBase+i*2)+" 0 R").join(" ");
    plain("<< /Type /Pages /Kids ["+kids+"] /Count "+plan.faces.length+" >>");
    plain("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    for (const image of images) {
      check(image && image.bytes instanceof Uint8Array,"Expected JPEG bytes");
      const {width,height,bytes}=image;
      check(bytes.length>4 && bytes[0]===255 && bytes[1]===216 &&
        bytes.at(-2)===255 && bytes.at(-1)===217, "Expected JPEG stream");
      place(plan,0,image,cfg);
      stream("/Type /XObject /Subtype /Image /Width "+width+" /Height "+height+
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",bytes);
    }
    for (let i=0;i<plan.faces.length;i++) {
      const face=plan.faces[i];
      const refs=face.slots.filter(id=>id!==null).map(id=>"/I"+id+" "+(4+id)+" 0 R").join(" ");
      plain("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+numbers(plan.width,plan.height)+
        "] /Resources << /Font << /F1 3 0 R >> /XObject << "+refs+
        " >> >> /Contents "+(pageBase+2*i+1)+" 0 R >>");
      stream("",encoder.encode(commands(plan,face,images,cfg)));
    }
    const start=total;
    append("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
    for (const x of offsets.slice(1)) append(String(x).padStart(10,"0")+" 00000 n \n");
    append("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n");
    const bytes = new Uint8Array(total);
    let pos=0;
    for (const block of blocks) { bytes.set(block,pos); pos+=block.length; }
    return bytes;
  }
  function rotate(index,amount,items) {
    check(Number.isInteger(index) && items[index] && Number.isInteger(amount), "Invalid rotation");
    return items.map((obj,i) => i===index ? {...obj,turn:(((obj.turn || 0)+amount)%4+4)%4} : obj);
  }
  function move(from,to,items) {
    check([from,to].every(i=>Number.isInteger(i) && i>=0 && i<items.length), "Invalid destination");
    const list=items.slice();
    list.splice(to,0,...list.splice(from,1));
    return list;
  }
  return Object.freeze({MAX, MM, SHEETS, settings, impose, place, pdf, rotate, move});
});
