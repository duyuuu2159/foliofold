// Original, deterministic sample edition. Every motif is drawn from basic
// geometry, not external images, licensed typefaces or remote requests.
(() => {
  const ink = "#282449", cream="#fff0cc", red="#ff623e", mauve="#bdacef", lime="#ebfa72";
  const palettes=[
    [mauve, ink, red, cream], [ink, lime, mauve, red],
    [cream, red, ink, mauve], [red, cream, ink, lime],
    [lime, ink, red, cream], [ink, cream, mauve, red],
    [mauve, red, cream, ink], [cream, ink, red, mauve]
  ];
  function artwork(index) {
    const c=document.createElement("canvas");
    c.width=1000; c.height=1414;
    const g=c.getContext("2d"), [bg,fg,a,b]=palettes[index];
    function block(x,y,w,h,col) {g.fillStyle=col;g.fillRect(x,y,w,h);}
    function circle(x,y,r,col) {
      g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
    }
    function type(value,x,y,size,color=fg,bold=true,family="Arial") {
      g.fillStyle=color;g.font=(bold?"bold ":"")+size+"px "+family;
      g.fillText(value,x,y);
    }
    function orbit(x,y,r,n,color,offset=0) {
      g.save();g.translate(x,y);g.rotate(offset);
      for(let i=0;i<n;i++) {
        g.rotate(2*Math.PI/n);
        g.fillStyle=color;g.beginPath();
        g.ellipse(0,-.52*r,.14*r,.51*r,0,0,Math.PI*2);g.fill();
      }
      g.restore();
    }
    block(0,0,1000,1414,bg);
    if (index===0) {
      type("SHAPE",50,226,246);type("NOTES",50,428,240);
      circle(508,875,380,a);
      orbit(508,875,353,17,fg,.1);circle(508,875,114,b);
      circle(508,875,50,a);
      block(63,1314,874,3,fg);
      type("A SMALL FIELD GUIDE",64,1372,35);
      type("VOL. 01",786,1372,35);
    } else if (index===7) {
      type("FIG. 07",60,95,36);
      type("AFTERIMAGE",706,95,36);
      g.save();g.translate(500,674);g.rotate(-Math.PI/6);
      for(let i=-6;i<=6;i++) {
        const w=Math.sqrt(49-i*i)*53;
        block(-w,i*63-24,w*2,48,i%3===0?a:fg);
      }
      g.restore();
      circle(516,701,157,b);orbit(516,701,153,10,fg,.1);circle(516,701,33,bg);
      type("Printed in a single fold.",63,1260,52,fg,false,"Georgia");
      block(64,1314,872,3,fg);
      type("FOLIOFOLD",64,1372,34);type("08 / 08",796,1372,34);
    } else {
      const names=["","Phase","Flock","Drift","Rhythm","Weight","Echo"];
      type("PLATE 0"+index,62,96,36);
      type("STUDY  /  "+String(index+1).padStart(2,"0"),693,96,36);
      block(64,148,872,3,fg);
      if(index===1) {
        for(let y=0;y<4;y++) for(let x=0;x<4;x++) {
          const cx=186+x*210,cy=322+y*210;
          circle(cx,cy,95,fg);
          circle(cx+(x-1.5)*32,cy+(y-1.5)*32,64,a);
        }
      } else if(index===2) {
        for(let i=0;i<28;i++) {
          const ang=i*2.4,r=Math.sqrt(i)*75;
          orbit(500+Math.sin(ang)*r,640+Math.cos(ang)*r,60+(i%4)*8,7,i%2?fg:a,i);
        }
      } else if(index===3) {
        for(let i=0;i<8;i++) {
          g.beginPath();g.moveTo(0,270+i*103);
          g.bezierCurveTo(370,470+i*103,630,70+i*103,1000,270+i*103);
          g.strokeStyle=i%2===0?a:fg;g.lineWidth=65;g.stroke();
        }
        circle(500,650,195,b);circle(500,650,120,fg);
      } else if(index===4) {
        for(let i=0;i<21;i++) {
          const h=215+Math.sin(i/3)*150;
          block(80+i*41,660-h,29,h*2,i%2?a:fg);
        }
      } else if(index===5) {
        circle(500,585,370,a);
        for(let i=0;i<7;i++) block(60,345+i*105,880,40,fg);
        circle(500,625,174,b);
        block(64,1036,872,25,fg);
      } else {
        for(let j=14;j>0;j--) circle(500+Math.sin(j/3)*113,660,j*30,[fg,a,b][j%3]);
      }
      block(64,1174,872,3,fg);type(names[index],56,1348,175,fg,false,"Georgia");
    }
    return {name:index===0?"Cover":index===7?"Back cover":"Study 0"+index,turn:0,canvas:c};
  }
  window.SampleEdition=()=>Array.from({length:8},(_,i)=>artwork(i));
})();
