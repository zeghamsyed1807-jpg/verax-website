/* ============================================================
   VÉRAX — real 3D watch engine (Three.js, geometry-built)
   ------------------------------------------------------------
   Every watch is modelled from geometry: lathe case, fluted /
   diver / tachymeter bezel, canvas-texture dial with applied
   3D markers + date, extruded hands, signed crown, curved
   president/oyster bracelet links, sapphire crystal + cyclops,
   and a geared movement inside. Metallic PBR materials lit by
   a procedural studio environment (PMREM).
   Branding is VÉRAX only — original renders, no other brand's
   name, logo or photography.

   API:
     Verax3D.ready                      -> Promise (CDN load)
     Verax3D.mount(el, opts, cfg)       -> Promise<controller>
        opts {dial,caseTone,strap,accent,collection,engraving}
        cfg  {autoRotate,drag,zoom,rotY,rotX,onRotate,interactive}
        controller {parts,secHand,setExplode,setAssembly,
                    rotateTo,setZoom,update,dispose,canvas}
     Verax3D.snapshot(opts)             -> Promise<dataURL>
        (one shared offscreen renderer, cached)
   If WebGL / CDN is unavailable, callers keep the SVG watch.
   ============================================================ */
(function(){
"use strict";
var CDN="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.158.0/three.min.js";
var threePromise=null;
function loadThree(){
  if(window.THREE)return Promise.resolve(window.THREE);
  if(threePromise)return threePromise;
  threePromise=new Promise(function(res,rej){
    /* local copy first (works offline / CDN blocked), CDN as fallback */
    var s=document.createElement("script");s.src="three.min.js";s.async=true;
    s.onload=function(){window.THREE?res(window.THREE):rej(new Error("three missing"))};
    s.onerror=function(){
      var c=document.createElement("script");c.src=CDN;c.async=true;
      c.onload=function(){window.THREE?res(window.THREE):rej(new Error("three missing"))};
      c.onerror=function(){rej(new Error("three CDN failed"))};
      document.head.appendChild(c);
    };
    document.head.appendChild(s);
  });
  return threePromise;
}

/* ---------- colour helpers ---------- */
function hexRGB(h){h=(h||"#000000").replace("#","");if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
  return [parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)];}
function shade(h,f){var c=hexRGB(h);return "rgb("+c.map(function(v){return Math.max(0,Math.min(255,Math.round(v*f)))}).join(",")+")";}
function isLight(h){var c=hexRGB(h);return (c[0]*.299+c[1]*.587+c[2]*.114)>150;}

function styleOf(o){
  var col=o.collection||"";
  if(col==="chronograph")return "chrono";
  if(col==="skeleton")return "skeleton";
  if(col==="heritage"||col==="limited")return "datejust";
  if(col==="obsidian"||col==="titanium")return "diver";
  return o.style||"datejust"; /* homepage hero watch */
}

function isTourbillon(o){
  return !!(o&&(o.tourbillon||o.id==="aurum-tourbillon"||
    /tourbillon/i.test((o.specs&&o.specs.Movement)||o.movement||"")));
}

/* ---------- dial texture (canvas) ---------- */
function dialTexture(THREE,o,style){
  var S=512,c=document.createElement("canvas");c.width=c.height=S;
  var x=c.getContext("2d"),C=S/2,dial=o.dial||"#0B0C10",accent=o.accent||"#D6B46A";
  var light=isLight(dial);
  var g=x.createRadialGradient(C*.82,C*.78,60,C,C,C);
  g.addColorStop(0,shade(dial,1.55));g.addColorStop(.55,dial);g.addColorStop(1,shade(dial,.35));
  x.fillStyle=g;x.beginPath();x.arc(C,C,C,0,7);x.fill();
  /* sunburst rays */
  for(var i=0;i<180;i++){var a=i*Math.PI/90;
    x.strokeStyle=i%2?"rgba(255,255,255,.055)":"rgba(0,0,0,.16)";x.lineWidth=5;
    x.beginPath();x.moveTo(C,C);x.lineTo(C+Math.sin(a)*C,C-Math.cos(a)*C);x.stroke();}
  /* rehaut / chapter ring */
  x.strokeStyle=light?"rgba(90,70,30,.5)":"rgba(214,180,106,.4)";x.lineWidth=3;
  x.beginPath();x.arc(C,C,C*.955,0,7);x.stroke();
  x.strokeStyle=light?"rgba(90,70,30,.25)":"rgba(255,255,255,.14)";x.lineWidth=2;
  x.beginPath();x.arc(C,C,C*.845,0,7);x.stroke();
  /* minute track */
  for(i=0;i<60;i++){a=i*Math.PI/30;var r1=C*(i%5===0?.885:.905),r2=C*.94;
    x.strokeStyle=light?"#5C4718":"#E8E2D2";x.globalAlpha=.85;x.lineWidth=i%5===0?5:2.4;
    x.beginPath();x.moveTo(C+Math.sin(a)*r1,C-Math.cos(a)*r1);
    x.lineTo(C+Math.sin(a)*r2,C-Math.cos(a)*r2);x.stroke();}
  x.globalAlpha=1;
  if(style==="chrono"){
    [[.36,.5],[.64,.5],[.5,.68]].forEach(function(p){
      var px=p[0]*S,py=p[1]*S;
      x.fillStyle="rgba(0,0,0,.55)";x.beginPath();x.arc(px,py,S*.105,0,7);x.fill();
      x.strokeStyle=accent;x.lineWidth=3;x.beginPath();x.arc(px,py,S*.105,0,7);x.stroke();
      for(var k=0;k<12;k++){var aa=k*Math.PI/6;
        x.strokeStyle="#E8E2D2";x.lineWidth=2.4;x.beginPath();
        x.moveTo(px+Math.sin(aa)*S*.085,py-Math.cos(aa)*S*.085);
        x.lineTo(px+Math.sin(aa)*S*.098,py-Math.cos(aa)*S*.098);x.stroke();}
    });
  }
  if(style==="skeleton"){
    x.strokeStyle=accent;x.globalAlpha=.5;x.lineWidth=3;
    x.beginPath();x.arc(C,C,C*.62,0,7);x.stroke();x.globalAlpha=1;
  }
  /* date window at 3 (under the cyclops) */
  if(style!=="chrono"){
    var dw=S*.145,dh=S*.115,dx=C+C*.63-dw/2,dy=C-dh/2;
    x.fillStyle="#F7F3E8";x.strokeStyle="#8A6D33";x.lineWidth=5;
    x.beginPath();x.rect(dx,dy,dw,dh);x.fill();x.stroke();
    x.fillStyle="#111";x.font="800 "+(S*.082)+"px Manrope,Arial,sans-serif";
    x.textAlign="center";x.textBaseline="middle";x.fillText("24",C+C*.63,C+S*.004);
  }
  /* branding — VÉRAX only */
  x.textAlign="center";x.textBaseline="middle";
  x.fillStyle=light?"#3A2C12":"#F1EDE3";
  x.font="600 "+(S*.06)+"px 'Cormorant Garamond',Georgia,serif";
  try{x.letterSpacing=(S*.018)+"px";}catch(e){}
  x.fillText("VÉRAX",C,C-S*.165);
  x.fillStyle=accent;x.font="600 "+(S*.026)+"px Manrope,Arial,sans-serif";
  try{x.letterSpacing=(S*.014)+"px";}catch(e){}
  x.fillText("G E N È V E",C,C-S*.112);
  if(isTourbillon(o)){
    /* open aperture at 6 o'clock — the rotating cage sits in it (3D) */
    var ax=C,ay=C+S*.295,ar=S*.155;
    var ag=x.createRadialGradient(ax,ay-ar*.4,ar*.1,ax,ay,ar);
    ag.addColorStop(0,"#23242B");ag.addColorStop(.75,"#0A0B0F");ag.addColorStop(1,"#050608");
    x.fillStyle=ag;x.beginPath();x.arc(ax,ay,ar,0,7);x.fill();
    x.strokeStyle=accent;x.lineWidth=5;
    x.beginPath();x.arc(ax,ay,ar,0,7);x.stroke();
    x.strokeStyle="rgba(255,255,255,.28)";x.lineWidth=2;
    x.beginPath();x.arc(ax,ay,ar*.92,Math.PI*1.05,Math.PI*1.75);x.stroke();
    for(var sk=0;sk<4;sk++){var sa=sk*Math.PI/2+Math.PI/4;
      x.fillStyle=accent;x.beginPath();
      x.arc(ax+Math.sin(sa)*ar*.9,ay-Math.cos(sa)*ar*.9,4.5,0,7);x.fill();}
    x.fillStyle=accent;x.font="600 "+(S*.028)+"px Manrope,Arial,sans-serif";
    x.fillText("TOURBILLON · VX-100",C,C+S*.155);
  }else{
    var line=o.markerStyle==="arabic"?"ARABIC NUMERALS":o.markerStyle==="roman"?"ROMAN NUMERALS":
             o.markerStyle==="baton"?"APPLIED BATONS":
             style==="diver"?"ABYSS · 300m":style==="chrono"?"CHRONOGRAPH":
             style==="skeleton"?"SKELETON · 214 PARTS":"DIAMOND INDICES";
    x.font="600 "+(S*.03)+"px Manrope,Arial,sans-serif";
    x.fillText(line,C,C+S*.205);
    x.fillStyle=light?"#6B5A38":"#A79F8E";x.font="500 "+(S*.023)+"px Manrope,Arial,sans-serif";
    x.fillText("AUTOMATIC · CHRONOMETER",C,C+S*.252);
  }
  if(o.engraving){x.fillStyle=accent;x.font="italic 600 "+(S*.04)+"px 'Cormorant Garamond',Georgia,serif";
    x.fillText(o.engraving,C,C+S*.34);}
  var t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return t;
}

/* bezel insert face texture (diver numerals / tachymeter) */
function bezelTexture(THREE,o,style){
  var S=1024,c=document.createElement("canvas");c.width=c.height=S;
  var x=c.getContext("2d"),C=S/2;
  var bg=style==="diver"?(/#16202|1a24/i.test(o.dial||"")?"#0A2E4A":/0b0c10|0d0e13|07080c/i.test(o.dial||"")?"#101216":"#0B3D2E"):"#101116";
  x.fillStyle=bg;x.beginPath();x.arc(C,C,C,0,7);x.fill();
  var g=x.createRadialGradient(C*.8,C*.75,80,C,C,C);
  g.addColorStop(0,"rgba(255,255,255,.22)");g.addColorStop(.5,"rgba(255,255,255,0)");g.addColorStop(1,"rgba(0,0,0,.5)");
  x.fillStyle=g;x.beginPath();x.arc(C,C,C,0,7);x.fill();
  x.strokeStyle="rgba(255,255,255,.35)";x.lineWidth=3;
  x.beginPath();x.arc(C,C,C*.985,0,7);x.stroke();
  x.beginPath();x.arc(C,C,C*.80,0,7);x.stroke();
  x.fillStyle="#F1EDE3";x.textAlign="center";x.textBaseline="middle";
  if(style==="diver"){
    for(var i=1;i<12;i++){var a=i*Math.PI/6,r=C*.895;
      x.save();x.translate(C+Math.sin(a)*r,C-Math.cos(a)*r);x.rotate(a);
      x.font="700 "+(S*.052)+"px Manrope,Arial,sans-serif";x.fillText(String(i*5),0,0);x.restore();}
    /* triangle + lume pip at 12 */
    x.beginPath();x.moveTo(C,C*.055);x.lineTo(C+S*.045,C*.155);x.lineTo(C-S*.045,C*.155);x.closePath();
    x.strokeStyle="#F1EDE3";x.lineWidth=5;x.stroke();
    x.fillStyle="#BFE8D8";x.beginPath();x.arc(C,C*.125,S*.02,0,7);x.fill();
    for(i=0;i<15;i++){a=(i+1)*Math.PI/30; /* minute dots first quarter */
      x.fillStyle="#F1EDE3";x.beginPath();
      x.arc(C+Math.sin(a)*C*.895,C-Math.cos(a)*C*.895,S*.008,0,7);x.fill();}
  }else{ /* tachymeter */
    var nums=[60,75,90,120,160,240,400];
    nums.forEach(function(n,i){var a=(i/nums.length)*Math.PI*1.5+Math.PI*.75,r=C*.895;
      x.save();x.translate(C+Math.sin(a)*r,C-Math.cos(a)*r);x.rotate(a);
      x.font="700 "+(S*.04)+"px Manrope,Arial,sans-serif";x.fillText(String(n),0,0);x.restore();});
    x.font="600 "+(S*.03)+"px Manrope,Arial,sans-serif";x.fillStyle=o.accent||"#D6B46A";
    x.fillText("TACHYMÈTRE",C,C*.115);
  }
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return t;
}

/* case-back engraving texture */
function casebackTexture(THREE,o){
  var S=1024,c=document.createElement("canvas");c.width=c.height=S;
  var x=c.getContext("2d"),C=S/2;
  var g=x.createRadialGradient(C*.8,C*.75,60,C,C,C);
  g.addColorStop(0,"#3A3E48");g.addColorStop(.6,"#191B21");g.addColorStop(1,"#08090C");
  x.fillStyle=g;x.beginPath();x.arc(C,C,C,0,7);x.fill();
  for(var r=C*.96;r>C*.3;r-=14){x.strokeStyle="rgba(255,255,255,.05)";x.lineWidth=5;
    x.beginPath();x.arc(C,C,r,0,7);x.stroke();}
  x.strokeStyle="rgba(214,180,106,.65)";x.lineWidth=4;
  x.beginPath();x.arc(C,C,C*.9,0,7);x.stroke();
  x.beginPath();x.arc(C,C,C*.34,0,7);x.stroke();
  x.fillStyle="#EBD29A";x.textAlign="center";x.textBaseline="middle";
  x.font="600 "+(S*.11)+"px 'Cormorant Garamond',Georgia,serif";x.fillText("VÉRAX",C,C-S*.03);
  x.font="600 "+(S*.032)+"px Manrope,Arial,sans-serif";x.fillStyle="#C4C8D0";
  x.fillText("G E N È V E",C,C+S*.075);
  if(o.engraving){
    x.font="italic 600 "+(S*.052)+"px 'Cormorant Garamond',Georgia,serif";
    x.fillStyle="#EBD29A";
    x.fillText("\u201C"+o.engraving+"\u201D",C,C+S*.19);
    x.font="600 "+(S*.024)+"px Manrope,Arial,sans-serif";x.fillStyle="#A79F8E";
    x.fillText("H A N D   E N G R A V E D",C,C+S*.255);
  }
  var txt="ENGINEERED BEYOND TIME \u00B7 SAPPHIRE \u00B7 ";
  x.font="600 "+(S*.034)+"px Manrope,Arial,sans-serif";x.fillStyle="#D6B46A";
  for(var i=0;i<txt.length;i++){var a=i/txt.length*Math.PI*2;
    x.save();x.translate(C+Math.sin(a)*C*.76,C-Math.cos(a)*C*.76);x.rotate(a);
    x.fillText(txt[i],0,0);x.restore();}
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return t;
}

/* exhibition caseback: engraved outer ring, transparent sapphire centre */
function exhibitionTexture(THREE,o){
  var S=1024,c=document.createElement("canvas");c.width=c.height=S;
  var x=c.getContext("2d"),C=S/2;
  x.clearRect(0,0,S,S);
  var g=x.createRadialGradient(C*.8,C*.75,60,C,C,C);
  g.addColorStop(0,"#454A56");g.addColorStop(.72,"#1B1E26");g.addColorStop(1,"#08090C");
  x.fillStyle=g;x.beginPath();x.arc(C,C,C,0,7);x.arc(C,C,C*.62,0,7,true);x.fill();
  x.strokeStyle="rgba(214,180,106,.8)";x.lineWidth=5;
  x.beginPath();x.arc(C,C,C*.97,0,7);x.stroke();
  x.beginPath();x.arc(C,C,C*.635,0,7);x.stroke();
  x.strokeStyle="rgba(255,255,255,.16)";x.lineWidth=2;
  x.beginPath();x.arc(C,C,C*.8,0,7);x.stroke();
  x.fillStyle="#EBD29A";x.textAlign="center";x.textBaseline="middle";
  var txt="VÉRAX GENÈVE · EXHIBITION SAPPHIRE · VX-900 · ";
  x.font="600 "+(S*.04)+"px Manrope,Arial,sans-serif";
  for(var i=0;i<txt.length;i++){var a=i/txt.length*Math.PI*2;
    x.save();x.translate(C+Math.sin(a)*C*.795,C-Math.cos(a)*C*.795);x.rotate(a);
    x.fillText(txt[i],0,0);x.restore();}
  if(o.engraving){
    x.font="italic 600 "+(S*.045)+"px 'Cormorant Garamond',Georgia,serif";
    x.fillStyle="#F1EDE3";x.fillText("\u201C"+o.engraving+"\u201D",C,C+S*.405);}
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return t;
}
/* applied numeral marker (Arabic / Roman) as a crisp gold plane */
function numeralTexture(THREE,text,accent){
  var S=192,c=document.createElement("canvas");c.width=c.height=S;
  var x=c.getContext("2d");x.clearRect(0,0,S,S);
  x.textAlign="center";x.textBaseline="middle";
  x.shadowColor="rgba(0,0,0,.75)";x.shadowBlur=7;x.shadowOffsetY=4;
  x.fillStyle=accent||"#EBD29A";
  x.font="600 "+(text.length>2?S*.34:S*.52)+"px 'Cormorant Garamond',Georgia,serif";
  x.fillText(text,S/2,S/2+3);
  x.shadowBlur=0;x.shadowOffsetY=0;
  x.strokeStyle="rgba(255,246,220,.65)";x.lineWidth=1.4;
  x.strokeText(text,S/2,S/2+3);
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return t;
}

/* ---------- geometry helpers ---------- */
function roundedBox(THREE,w,h,d,r){
  var s=new THREE.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  var geo=new THREE.ExtrudeGeometry(s,{depth:Math.max(.01,d-r*1.2),bevelEnabled:true,
    bevelThickness:r*.6,bevelSize:r*.6,bevelSegments:3,curveSegments:6});
  geo.center();return geo;
}
function gearGeo(THREE,r,teeth,depth){
  var s=new THREE.Shape(),inner=r*.82;
  for(var i=0;i<teeth;i++){
    var a0=i/teeth*Math.PI*2,a1=a0+Math.PI/teeth*.55,a2=a0+Math.PI/teeth,a3=a0+Math.PI/teeth*1.55;
    var pts=[[inner,a0],[r,a1],[r,a2],[inner,a3]];
    pts.forEach(function(p,j){
      var px=Math.cos(p[1])*p[0],py=Math.sin(p[1])*p[0];
      if(i===0&&j===0)s.moveTo(px,py);else s.lineTo(px,py);});
  }
  s.closePath();
  var hole=new THREE.Path();hole.absarc(0,0,r*.22,0,Math.PI*2,true);s.holes.push(hole);
  for(var k=0;k<4;k++){var h=new THREE.Path();
    h.absarc(Math.cos(k*Math.PI/2+.4)*r*.52,Math.sin(k*Math.PI/2+.4)*r*.52,r*.16,0,Math.PI*2,true);
    s.holes.push(h);}
  var geo=new THREE.ExtrudeGeometry(s,{depth:depth,bevelEnabled:true,
    bevelThickness:.008,bevelSize:.008,bevelSegments:1,curveSegments:24});
  geo.center();return geo;
}
function escapeGeo(THREE,r,teeth,depth){
  /* pointed, forward-raked escape-wheel teeth */
  var s=new THREE.Shape(),inner=r*.66;
  for(var i=0;i<teeth;i++){
    var a0=i/teeth*Math.PI*2,a1=a0+Math.PI/teeth*1.25,a2=a0+Math.PI/teeth*1.7;
    [[inner,a0],[r,a1],[inner,a2]].forEach(function(p,j){
      var px=Math.cos(p[1])*p[0],py=Math.sin(p[1])*p[0];
      if(i===0&&j===0)s.moveTo(px,py);else s.lineTo(px,py);});
  }
  s.closePath();
  var hole=new THREE.Path();hole.absarc(0,0,r*.2,0,Math.PI*2,true);s.holes.push(hole);
  for(var k=0;k<4;k++){var h=new THREE.Path();
    h.absarc(Math.cos(k*Math.PI/2+.4)*r*.42,Math.sin(k*Math.PI/2+.4)*r*.42,r*.13,0,Math.PI*2,true);
    s.holes.push(h);}
  var geo=new THREE.ExtrudeGeometry(s,{depth:depth,bevelEnabled:false,curveSegments:20});
  geo.center();return geo;
}
function handGeo(THREE,len,w,tail){
  var s=new THREE.Shape();
  s.moveTo(-w/2,-tail);s.lineTo(-w*.32,len*.72);s.lineTo(0,len);
  s.lineTo(w*.32,len*.72);s.lineTo(w/2,-tail);s.closePath();
  var geo=new THREE.ExtrudeGeometry(s,{depth:.022,bevelEnabled:true,
    bevelThickness:.006,bevelSize:.006,bevelSegments:1});
  return geo;
}
function flutedCylinder(THREE,r,h,flutes,amp,open){
  var geo=new THREE.CylinderGeometry(r,r,h,flutes*4,1,!!open);
  var pos=geo.attributes.position;
  for(var i=0;i<pos.count;i++){
    var px=pos.getX(i),pz=pos.getZ(i),rr=Math.hypot(px,pz);
    if(rr>r*.5){var a=Math.atan2(pz,px),f=1+amp*Math.sin(a*flutes);
      pos.setX(i,px*f);pos.setZ(i,pz*f);}
  }
  geo.computeVertexNormals();return geo;
}

/* ---------- strap surface textures (alligator / calf / rubber) ---------- */
function strapTexture(THREE,kind,color){
  var S=256,c=document.createElement("canvas");c.width=c.height=S;
  var x=c.getContext("2d");
  x.fillStyle=color;x.fillRect(0,0,S,S);
  if(kind==="alligator"){
    /* large irregular scale plates with dark seams + highlight */
    var rows=5,cols=4;
    for(var r=0;r<rows;r++)for(var q=0;q<cols;q++){
      var w=S/cols,h=S/rows,px=q*w+(r%2?w*.28:0)-w*.14,py=r*h;
      x.fillStyle="rgba(255,255,255,"+(0.05+((r+q)%3)*0.035)+")";
      x.strokeStyle="rgba(0,0,0,.72)";x.lineWidth=5;
      x.beginPath();
      x.moveTo(px+6,py+h*.18);x.quadraticCurveTo(px+w*.5,py-4,px+w-6,py+h*.2);
      x.quadraticCurveTo(px+w+2,py+h*.62,px+w*.72,py+h-5);
      x.quadraticCurveTo(px+w*.34,py+h+3,px+8,py+h*.8);
      x.quadraticCurveTo(px-3,py+h*.45,px+6,py+h*.18);
      x.fill();x.stroke();
      x.fillStyle="rgba(255,255,255,.10)";
      x.beginPath();x.ellipse(px+w*.42,py+h*.36,w*.2,h*.12,-.5,0,7);x.fill();
    }
  }else if(kind==="rubber"){
    for(var i=0;i<8;i++){
      x.fillStyle=i%2?"rgba(255,255,255,.07)":"rgba(0,0,0,.28)";
      x.fillRect(0,i*S/8,S,S/16);
    }
    x.fillStyle="rgba(0,0,0,.35)";
    for(var j=0;j<40;j++)x.fillRect((j*53)%S,(j*97)%S,3,3);
  }else{ /* calf grain */
    for(var k=0;k<2600;k++){
      x.fillStyle=k%2?"rgba(255,255,255,.05)":"rgba(0,0,0,.16)";
      x.fillRect((k*73)%S,(k*149)%S,2.2,1.4);
    }
    x.strokeStyle="rgba(0,0,0,.12)";x.lineWidth=1;
    for(var m=0;m<26;m++){x.beginPath();x.moveTo(0,m*10+((m*37)%7));
      x.bezierCurveTo(S*.3,m*10+6,S*.7,m*10-6,S,m*10+3);x.stroke();}
  }
  var t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.4,1.4);
  return t;
}

/* ---------- materials ---------- */
function materials(THREE,o,style){
  var caseT=o.caseTone||"#2A2D36";
  var goldCase=/d6b46a|ebd29a/i.test(caseT);
  var darkCase=/1e2129|23262f|2a2d36|0c0d11|3a3e4a/i.test(caseT);
  var twoTone=(style==="datejust"&&!goldCase)||o.twoTone;
  function metal(color,rough){return new THREE.MeshStandardMaterial({
    color:new THREE.Color(color),metalness:1,roughness:rough,envMapIntensity:1.58});}
  var gold=metal(0xD8B26A,.16),goldPolished=metal(0xE3C078,.08);
  var steel=metal(0xB4BAC6,.3),steelPolished=metal(0xE8ECF2,.1);
  var dark=metal(0x2A2D36,.34);
  /* real material variants (Studio): roughness/metalness/clearcoat differ,
     not just colour */
  var ceramic=new THREE.MeshPhysicalMaterial({color:0x17181D,metalness:.12,roughness:.26,
    clearcoat:.85,clearcoatRoughness:.18,envMapIntensity:1.25});
  var titanium=new THREE.MeshStandardMaterial({color:0x8E959F,metalness:.96,roughness:.52,envMapIntensity:1.0});
  var dlc=new THREE.MeshStandardMaterial({color:0x33363F,metalness:.78,roughness:.58,envMapIntensity:.85});
  var ceramicBracelet=new THREE.MeshPhysicalMaterial({color:0x101116,metalness:.15,roughness:.2,
    clearcoat:.9,clearcoatRoughness:.14,envMapIntensity:1.35});
  var caseVariants={ceramic:ceramic,titanium:titanium,steel:steelPolished,gold:gold,dlc:dlc};
  var caseMat=caseVariants[o.caseMaterial]||(goldCase?gold:darkCase?dark:steel);
  var bezelMat=(style==="datejust"&&!o.caseMaterial)?goldPolished:caseMat;
  var centerMat=(twoTone||goldCase)?goldPolished:steelPolished;
  var outerMat=darkCase?dark:steel;
  if(style==="diver"&&darkCase){outerMat=dark;centerMat=metal(0x3A3E48,.25);}
  if(o.strapStyle==="titanium"){outerMat=titanium;centerMat=titanium;}
  if(o.strapStyle==="ceramic"){outerMat=ceramicBracelet;centerMat=ceramicBracelet;}
  if(o.caseMaterial==="gold"){centerMat=goldPolished;outerMat=gold;}
  var strapKind=o.strapMaterial||(o.strapStyle==="rubber"?"rubber":"calf");
  var strapTex=(o.strapStyle==="leather"||o.strapStyle==="rubber"||o.strapMaterial)
    ?strapTexture(THREE,strapKind,o.strap||"#101116"):null;
  return {
    gold:gold,goldPolished:goldPolished,steel:steel,steelPolished:steelPolished,
    dark:dark,caseMat:caseMat,bezelMat:bezelMat,centerMat:centerMat,outerMat:outerMat,
    accent:metal(new THREE.Color(o.accent||"#D6B46A").getHex(),.25),
    lume:new THREE.MeshStandardMaterial({color:0xF4F7E8,roughness:.5,metalness:0,
      emissive:0x9DB89A,emissiveIntensity:.35}),
    diamond:new THREE.MeshStandardMaterial({color:0xFFFFFF,metalness:0,roughness:.05,
      envMapIntensity:2.2,emissive:0xDFF4FF,emissiveIntensity:.25}),
    crystal:new THREE.MeshStandardMaterial({color:0xEAF6FF,metalness:0,roughness:.04,
      transparent:true,opacity:.1,envMapIntensity:1.2,depthWrite:false}),
    plate:new THREE.MeshStandardMaterial({color:0x1C1F27,metalness:.85,roughness:.42,envMapIntensity:1}),
    handGold:new THREE.MeshStandardMaterial({color:0xE8C87E,metalness:.92,roughness:.18,envMapIntensity:1.5,emissive:0x2A1D05,emissiveIntensity:.6}),
    strap:new THREE.MeshStandardMaterial({map:strapTex,color:strapTex?0xFFFFFF:new THREE.Color(o.strap||"#101116"),
      metalness:strapKind==="rubber"?.02:.06,roughness:strapKind==="alligator"?.48:strapKind==="rubber"?.92:.78,envMapIntensity:strapKind==="alligator"?.85:.5}),
    strapDark:new THREE.MeshStandardMaterial({color:new THREE.Color(o.strap||"#101116").multiplyScalar(.55),metalness:.05,roughness:.9,envMapIntensity:.4}),
    ceramic:ceramic,titanium:titanium,dlc:dlc
  };
}

/* ---------- build the watch ---------- */
function buildWatch(THREE,o){
  o=o||{};var style=styleOf(o),M=materials(THREE,o,style);
  var root=new THREE.Group(),parts={},gears=[];
  function part(name){var g=new THREE.Group();g.name=name;parts[name]=g;root.add(g);return g;}
  function mesh(geo,mat,parent,x,y,z){
    var m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);parent.add(m);return m;}

  /* ---- case (lathe profile) ---- */
  var caseG=part("case");
  var profPts=(o.casebackStyle==="exhibition"
    ?[[.55,-.17],[.82,-.155],[.96,-.09],[1.0,-.01],[1.0,.07],[.97,.14],[.92,.17],[.88,.17]]
    :[[0,-.17],[.55,-.17],[.82,-.155],[.96,-.09],[1.0,-.01],[1.0,.07],[.97,.14],[.92,.17],[.88,.17]]);
  var prof=profPts.map(function(p){return new THREE.Vector2(p[0],p[1])});
  var caseMesh=mesh(new THREE.LatheGeometry(prof,64),M.caseMat,caseG);
  caseMesh.rotation.x=Math.PI/2;
  /* case back: solid engraved, or exhibition sapphire over the movement */
  var exhibition=o.casebackStyle==="exhibition";
  if(exhibition){
    var exRing=mesh(new THREE.CircleGeometry(.88,72),
      new THREE.MeshStandardMaterial({map:exhibitionTexture(THREE,o),transparent:true,
        metalness:.9,roughness:.28,envMapIntensity:1.15}),caseG,0,0,-.174);
    exRing.rotation.y=Math.PI;
    var exGlass=mesh(new THREE.CircleGeometry(.545,64),M.crystal,caseG,0,0,-.176);
    exGlass.rotation.y=Math.PI;exGlass.renderOrder=6;
    var exRim=mesh(new THREE.TorusGeometry(.55,.022,12,80),M.goldPolished,caseG,0,0,-.172);
    exRim.scale.z=.6;
    /* miniature movement seen through the sapphire: barrel, train,
       escape wheel, balance — all animated with the main movement */
    var exMov=new THREE.Group();exMov.position.z=-.125;caseG.add(exMov);
    var exPlate=mesh(new THREE.CircleGeometry(.545,64),
      new THREE.MeshStandardMaterial({color:0x14161E,metalness:.45,roughness:.62,envMapIntensity:.35}),
      exMov,0,0,.035);
    exPlate.rotation.y=Math.PI;
    var exBarrel=new THREE.Group();exBarrel.position.set(-.24,-.2,0);exMov.add(exBarrel);
    mesh(gearGeo(THREE,.2,28,.035),M.gold,exBarrel);
    var drum=mesh(new THREE.CylinderGeometry(.155,.155,.045,48),M.dark,exBarrel,0,0,-.012);
    drum.rotation.x=Math.PI/2;
    for(var spr=0;spr<4;spr++)
      mesh(new THREE.TorusGeometry(.045+spr*.032,.006,8,48),M.accent,exBarrel,0,0,-.038);
    exBarrel.userData.speed=.22;gears.push(exBarrel);
    [[.2,.16,.13,14,M.goldPolished,-.5],[.27,-.18,.095,12,M.steelPolished,.85],
     [-.02,.3,.08,10,M.accent,-1.2]].forEach(function(d){
      var gm2=mesh(gearGeo(THREE,d[2],d[3],.032),d[4],exMov,d[0],d[1],0);
      gm2.userData.speed=d[5];gears.push(gm2);
      mesh(new THREE.OctahedronGeometry(.024),
        new THREE.MeshStandardMaterial({color:0xB3122E,metalness:.1,roughness:.15,
          emissive:0x5A0212,emissiveIntensity:.8}),exMov,d[0],d[1],-.03).scale.z=.6;});
    var exEsc=mesh(escapeGeo(THREE,.085,15,.028),M.steelPolished,exMov,.02,-.02,-.01);
    exEsc.userData.speed=2.4;gears.push(exEsc);
    var exBal=new THREE.Group();exBal.position.set(-.28,.26,-.02);exMov.add(exBal);
    mesh(new THREE.TorusGeometry(.115,.02,12,48),M.goldPolished,exBal);
    mesh(new THREE.BoxGeometry(.22,.022,.02),M.gold,exBal);
    mesh(new THREE.BoxGeometry(.022,.22,.02),M.gold,exBal);
    exBal.userData.balance=true;gears.push(exBal);
    /* Geneva-striped bridge over the train */
    var exBridge=mesh(roundedBox(THREE,.56,.12,.025,.05),M.gold,exMov,.02,.24,-.028);
    exBridge.rotation.z=.5;
    [-1,1].forEach(function(sd){
      var bs=mesh(new THREE.CylinderGeometry(.028,.028,.02,20),M.accent,exMov,
        .02+sd*Math.cos(.5)*.23,.24+sd*Math.sin(.5)*.23,-.045);
      bs.rotation.x=Math.PI/2;});
  }else{
    var back=mesh(new THREE.CircleGeometry(.84,72),
      new THREE.MeshStandardMaterial({map:casebackTexture(THREE,o),metalness:.9,roughness:.3,envMapIntensity:1.1}),
      caseG,0,0,-.172);
    back.rotation.y=Math.PI;
    /* six caseback screws with slots + polished engraved ring */
    var cbRing=mesh(new THREE.TorusGeometry(.79,.014,10,90),M.goldPolished,caseG,0,0,-.176);
    cbRing.scale.z=.55;
    for(var cbs=0;cbs<6;cbs++){var cba=cbs/6*Math.PI*2+.26;
      var screw2=mesh(new THREE.CylinderGeometry(.032,.032,.018,20),M.steelPolished,caseG,
        Math.sin(cba)*.7,Math.cos(cba)*.7,-.178);
      screw2.rotation.x=Math.PI/2;
      var slot=mesh(new THREE.BoxGeometry(.045,.009,.006),M.dark,caseG,
        Math.sin(cba)*.7,Math.cos(cba)*.7,-.188);
      slot.rotation.z=cba*1.7;}
  }
  if(!exhibition)mesh(new THREE.CircleGeometry(.92,72),M.plate,caseG,0,0,-.09);
  /* lugs: curved, tapered horns flowing from case to strap */
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(function(L){
    var sx=L[0],sy=L[1];
    var ls=new THREE.Shape();
    ls.moveTo(-.085,0);
    ls.quadraticCurveTo(-.09,.18,-.06,.3);   /* outer flank curving in */
    ls.quadraticCurveTo(-.025,.37,.03,.37);   /* rounded tip */
    ls.quadraticCurveTo(.07,.29,.075,.15);   /* inner flank */
    ls.quadraticCurveTo(.085,.05,.07,0);
    ls.closePath();
    var lugGeo=new THREE.ExtrudeGeometry(ls,{depth:.15,bevelEnabled:true,
      bevelThickness:.035,bevelSize:.032,bevelSegments:3,curveSegments:14});
    lugGeo.translate(0,0,-.075);
    var lug=mesh(lugGeo,M.caseMat,caseG,sx*.375,sy*.88,-.03);
    lug.scale.set(sx,sy,1);
    lug.rotation.z=sx*sy*-.1;
    lug.rotation.x=sy*-.3;                    /* tips dive toward the wrist */
    /* spring-bar pin between each lug pair */
    if(sx<0){
      var pin=mesh(new THREE.CylinderGeometry(.021,.021,.62,14),M.steelPolished,caseG,0,sy*1.16,-.1);
      pin.rotation.z=Math.PI/2;}
  });
  /* crown guards */
  [[.14],[-.14]].forEach(function(g2){
    var guard=mesh(roundedBox(THREE,.2,.13,.18,.05),M.caseMat,caseG,1.0,g2[0],0);
    guard.rotation.z=g2[0]>0?-.5:.5;});

  /* ---- movement (gears + balance) ---- */
  var movG=part("movement");
  var plate=mesh(new THREE.CylinderGeometry(.9,.9,.07,72),M.plate,movG,0,0,-.05);
  plate.rotation.x=Math.PI/2;
  /* gear train: adjacent wheels counter-rotate, speed ~ inverse teeth */
  var gearDefs=[[-.36,-.34,.3,28,M.gold,.32],[.38,.3,.22,20,M.steelPolished,-.45],
                [.42,-.42,.17,16,M.gold,.56],[-.05,.5,.15,14,M.accent,-.64],
                [.08,-.08,.24,24,M.goldPolished,-.38]];
  var jewelMat=new THREE.MeshStandardMaterial({color:0xB3122E,metalness:.1,roughness:.15,
    emissive:0x5A0212,emissiveIntensity:.8,envMapIntensity:1.6});
  gearDefs.forEach(function(d){
    var gm=mesh(gearGeo(THREE,d[2],d[3],.045),d[4],movG,d[0],d[1],.02);
    gm.userData.speed=d[5];gears.push(gm);
    mesh(new THREE.CylinderGeometry(.035,.035,.09,16),M.accent,movG,d[0],d[1],.03)
      .rotation.x=Math.PI/2;
    var jw=mesh(new THREE.OctahedronGeometry(.03),jewelMat,movG,d[0],d[1],.068);
    jw.scale.z=.6;});
  /* mainspring barrel: toothed drum, visible coiled spring, arbor */
  var barrel=new THREE.Group();barrel.position.set(-.36,-.34,.028);movG.add(barrel);
  var drum2=mesh(new THREE.CylinderGeometry(.21,.21,.05,56),M.dark,barrel);
  drum2.rotation.x=Math.PI/2;
  mesh(new THREE.TorusGeometry(.21,.014,10,64),M.goldPolished,barrel,0,0,.026);
  for(var bsp=0;bsp<5;bsp++)
    mesh(new THREE.TorusGeometry(.04+bsp*.034,.007,8,56),M.accent,barrel,0,0,.03);
  mesh(new THREE.CylinderGeometry(.04,.04,.09,6),M.steelPolished,barrel,0,0,.02)
    .rotation.x=Math.PI/2;
  barrel.userData.speed=.32;gears.push(barrel);
  /* escape wheel + rocking pallet fork with ruby stones */
  var escapeW=mesh(escapeGeo(THREE,.13,15,.04),M.steelPolished,movG,-.3,.08,.055);
  escapeW.userData.speed=1.9;gears.push(escapeW);
  mesh(new THREE.OctahedronGeometry(.026),jewelMat,movG,-.3,.08,.1).scale.z=.6;
  var pallet=new THREE.Group();pallet.position.set(-.42,.24,.052);movG.add(pallet);
  var palletArm=mesh(roundedBox(THREE,.3,.045,.03,.018),M.goldPolished,pallet,.07,-.06,0);
  palletArm.rotation.z=-.62;
  [[.16,-.14],[.02,-.2]].forEach(function(pp){
    var stone=mesh(new THREE.BoxGeometry(.055,.03,.035),jewelMat,pallet,pp[0],pp[1],0);
    stone.rotation.z=-.6;});
  mesh(new THREE.CylinderGeometry(.028,.028,.07,16),M.accent,pallet).rotation.x=Math.PI/2;
  pallet.userData.pallet=true;gears.push(pallet);
  /* bridges with Geneva stripes + screws over the train */
  [[.18,.42,.62,-.42],[-.5,-.02,.5,1.1]].forEach(function(br){
    var bridge2=mesh(roundedBox(THREE,br[2],.15,.028,.055),M.steel,movG,br[0],br[1],.058);
    bridge2.rotation.z=br[3];
    for(var gst=-2;gst<=2;gst++){
      var stripe=mesh(new THREE.BoxGeometry(.035,.13,.006),
        new THREE.MeshStandardMaterial({color:0xD8DCE6,metalness:.95,roughness:.22,envMapIntensity:1.3}),
        movG,br[0]+Math.cos(br[3])*gst*.11,br[1]+Math.sin(br[3])*gst*.11,.075);
      stripe.rotation.z=br[3];}
    var bscr=mesh(new THREE.CylinderGeometry(.03,.03,.022,20),M.accent,movG,
      br[0]+Math.cos(br[3])*br[2]*.42,br[1]+Math.sin(br[3])*br[2]*.42,.078);
    bscr.rotation.x=Math.PI/2;});
  var balance=new THREE.Group();balance.position.set(-.48,.42,.05);movG.add(balance);
  mesh(new THREE.TorusGeometry(.17,.028,12,48),M.goldPolished,balance);
  mesh(new THREE.BoxGeometry(.32,.03,.025),M.gold,balance);
  var bSpoke=mesh(new THREE.BoxGeometry(.03,.32,.025),M.gold,balance);
  mesh(new THREE.CylinderGeometry(.04,.04,.07,16),M.accent,balance).rotation.x=Math.PI/2;
  for(var tsc=0;tsc<10;tsc++){var tsa=tsc/10*Math.PI*2;
    mesh(new THREE.CylinderGeometry(.016,.016,.04,10),M.goldPolished,balance,
      Math.sin(tsa)*.17,Math.cos(tsa)*.17,0).rotation.x=Math.PI/2;}
  /* blued hairspring: flat spiral tube that breathes with the balance */
  var hsPts=[];
  for(var hsi=0;hsi<=140;hsi++){var hsa=hsi/140*Math.PI*9,hsr=.018+hsi/140*.105;
    hsPts.push(new THREE.Vector3(Math.cos(hsa)*hsr,Math.sin(hsa)*hsr,.018));}
  var hairspring=mesh(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(hsPts),180,.0045,6),
    new THREE.MeshStandardMaterial({color:0x2A4BD8,metalness:.7,roughness:.3,
      emissive:0x0A1A66,emissiveIntensity:.7,envMapIntensity:1.4}),balance);
  gears.push(balance);balance.userData.balance=true;

  /* ---- dial + applied markers ---- */
  var dialG=part("dial");
  var dialFinish={lacquer:{m:.08,r:.16,e:1.15},molten:{m:.68,r:.3,e:1.25},
    sunburst:{m:.42,r:.36,e:.95},matte:{m:.12,r:.62,e:.6}}[o.dialFinish]||{m:.35,r:.42,e:.8};
  var dialMat=new THREE.MeshStandardMaterial({map:dialTexture(THREE,o,style),
    metalness:dialFinish.m,roughness:dialFinish.r,envMapIntensity:dialFinish.e,
    transparent:style==="skeleton",opacity:style==="skeleton"?.82:1});
  mesh(new THREE.CircleGeometry(.885,64),dialMat,dialG,0,0,.1);
  var dialSide=mesh(new THREE.CylinderGeometry(.885,.885,.035,64,1,true),M.dark,dialG,0,0,.085);
  dialSide.rotation.x=Math.PI/2;
  for(var i=0;i<12;i++){
    if(i===3&&style!=="chrono")continue; /* date window */
    if(i===6&&isTourbillon(o))continue; /* tourbillon aperture */
    var a=i*Math.PI/6,mx=Math.sin(a)*.68,my=Math.cos(a)*.68;
    if(o.markerStyle==="arabic"||o.markerStyle==="roman"){
      var ROMAN=["XII","I","II","III","IIII","V","VI","VII","VIII","IX","X","XI"];
      var numTxt=o.markerStyle==="roman"?ROMAN[i]:String(i===0?12:i);
      var numPlane=mesh(new THREE.PlaneGeometry(.24,.24),
        new THREE.MeshStandardMaterial({map:numeralTexture(THREE,numTxt,
          isLight(o.dial||"#0B0C10")?"#6B4E14":"#EBD29A"),
          transparent:true,metalness:.55,roughness:.3,envMapIntensity:1.2,
          polygonOffset:true,polygonOffsetFactor:-2}),dialG,mx,my,.128);
      /* small applied pip under each numeral */
      var pipN=mesh(new THREE.CylinderGeometry(.016,.016,.03,14),M.goldPolished,dialG,
        Math.sin(a)*.82,Math.cos(a)*.82,.12);
      pipN.rotation.x=Math.PI/2;
    }else if(o.markerStyle==="baton"||(o.markerStyle!=="diamond"&&style!=="datejust"&&style!=="diver")){
      var baton2=mesh(roundedBox(THREE,i%3===0?.085:.062,i%3===0?.2:.17,.045,.015),M.goldPolished,dialG,mx,my,.118);
      baton2.rotation.z=-a;
      var lume2=mesh(new THREE.BoxGeometry(.04,.14,.05),M.lume,dialG,mx,my,.12);
      lume2.rotation.z=-a;
    }else if(o.markerStyle==="diamond"||style==="datejust"){
      var set=mesh(new THREE.BoxGeometry(.105,.105,.035),M.goldPolished,dialG,mx,my,.115);
      set.rotation.z=Math.PI/4-a;
      var dia=mesh(new THREE.OctahedronGeometry(.052),M.diamond,dialG,mx,my,.145);
      dia.scale.z=.55;dia.rotation.z=-a;
    }else if(style==="diver"&&(i===6||i===9)){
      var ring=mesh(new THREE.CylinderGeometry(.082,.082,.035,32),M.goldPolished,dialG,mx,my,.115);
      ring.rotation.x=Math.PI/2;
      var pip=mesh(new THREE.CylinderGeometry(.062,.062,.042,32),M.lume,dialG,mx,my,.118);
      pip.rotation.x=Math.PI/2;
    }else if(style==="diver"&&i===0){
      var tri=new THREE.Shape();tri.moveTo(0,.11);tri.lineTo(.095,-.075);tri.lineTo(-.095,-.075);tri.closePath();
      var tg=new THREE.ExtrudeGeometry(tri,{depth:.035,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1});
      mesh(tg,M.goldPolished,dialG,mx,my,.1);
      var tri2=new THREE.Shape();tri2.moveTo(0,.082);tri2.lineTo(.068,-.052);tri2.lineTo(-.068,-.052);tri2.closePath();
      mesh(new THREE.ExtrudeGeometry(tri2,{depth:.04,bevelEnabled:false}),M.lume,dialG,mx,my,.105);
    }else{
      var baton=mesh(roundedBox(THREE,.062,.17,.04,.015),M.goldPolished,dialG,mx,my,.115);
      baton.rotation.z=-a;
      var lumeIn=mesh(new THREE.BoxGeometry(.034,.13,.045),M.lume,dialG,mx,my,.118);
      lumeIn.rotation.z=-a;
    }
  }

  /* ---- tourbillon aperture: rotating cage + oscillating balance ---- */
  if(isTourbillon(o)){
    var tb=new THREE.Group();tb.position.set(0,-.52,.108);dialG.add(tb);
    var recess=mesh(new THREE.CylinderGeometry(.275,.275,.03,64),M.plate,tb,0,0,-.012);
    recess.rotation.x=Math.PI/2;
    var tbRing=mesh(new THREE.TorusGeometry(.272,.02,14,80),M.goldPolished,tb,0,0,.012);
    tbRing.scale.z=.7;
    /* fixed polished bridge across the aperture */
    var bridge=mesh(roundedBox(THREE,.56,.075,.028,.03),M.goldPolished,tb,0,.02,.045);
    bridge.rotation.z=-.32;
    [-1,1].forEach(function(sd){
      var screw=mesh(new THREE.CylinderGeometry(.026,.026,.02,20),M.steelPolished,tb,
        sd*Math.cos(-.32)*.245,.02-sd*Math.sin(-.32)*.245,.058);
      screw.rotation.x=Math.PI/2;});
    var cage=new THREE.Group();cage.position.z=.02;tb.add(cage);
    mesh(new THREE.TorusGeometry(.205,.016,12,72),M.goldPolished,cage);
    for(var ci=0;ci<3;ci++){
      var spoke=mesh(new THREE.BoxGeometry(.4,.028,.02),M.gold,cage);
      spoke.rotation.z=ci*Math.PI/3;}
    var tbBalance=new THREE.Group();tbBalance.position.z=.028;cage.add(tbBalance);
    mesh(new THREE.TorusGeometry(.125,.02,12,56),M.goldPolished,tbBalance);
    mesh(new THREE.BoxGeometry(.24,.024,.02),M.gold,tbBalance);
    var tbSpoke=mesh(new THREE.BoxGeometry(.024,.24,.02),M.gold,tbBalance);
    for(var bi=0;bi<8;bi++){var ba2=bi/8*Math.PI*2;
      mesh(new THREE.CylinderGeometry(.013,.013,.03,10),M.goldPolished,tbBalance,
        Math.sin(ba2)*.125,Math.cos(ba2)*.125,0).rotation.x=Math.PI/2;}
    var jewel=mesh(new THREE.OctahedronGeometry(.032),
      new THREE.MeshStandardMaterial({color:0xB3122E,metalness:.1,roughness:.15,
        emissive:0x5A0212,emissiveIntensity:.8,envMapIntensity:1.6}),tbBalance,0,0,.02);
    jewel.scale.z=.6;
    cage.userData.speed=.35;gears.push(cage);          /* one slow revolution */
    tbBalance.userData.balance=true;gears.push(tbBalance); /* oscillation */
  }

  /* ---- bezel ---- */
  var bezG=part("bezel");
  var bezelStyle=o.bezelStyle||(style==="datejust"?"fluted":(style==="diver"||style==="chrono")?"insert":"smooth");
  if(bezelStyle==="smooth"){
    var smooth=mesh(new THREE.TorusGeometry(.945,.085,20,96),M.bezelMat,bezG,0,0,.14);
    smooth.scale.z=.72;
    var smoothLip=mesh(new THREE.TorusGeometry(.885,.026,12,80),M.goldPolished,bezG,0,0,.185);
    smoothLip.scale.z=.6;
  }else if(bezelStyle==="gem"){
    var gemBase=mesh(flutedCylinder(THREE,1.0,.16,60,.016,true),M.goldPolished,bezG,0,0,.12);
    gemBase.rotation.x=Math.PI/2;gemBase.material=M.goldPolished.clone();gemBase.material.flatShading=true;
    var gemRing=mesh(new THREE.TorusGeometry(.945,.05,20,120),M.goldPolished,bezG,0,0,.195);
    gemRing.scale.z=.6;
    for(var gi=0;gi<36;gi++){var ga=gi/36*Math.PI*2;
      var gem=mesh(new THREE.OctahedronGeometry(.042),M.diamond,bezG,Math.sin(ga)*.945,Math.cos(ga)*.945,.225);
      gem.scale.z=.6;gem.rotation.z=-ga;}
  }else if(bezelStyle==="fluted"){
    var fluted=mesh(flutedCylinder(THREE,1.0,.17,60,.02,true),M.bezelMat,bezG,0,0,.12);
    fluted.rotation.x=Math.PI/2;fluted.material=M.bezelMat.clone();
    fluted.material.flatShading=true;
    var topRing=mesh(new THREE.TorusGeometry(.945,.045,20,120),M.goldPolished,bezG,0,0,.2);
    topRing.scale.z=.55;
  }else if(bezelStyle==="insert"){
    var insert=mesh(new THREE.RingGeometry(.885,1.03,120),
      new THREE.MeshStandardMaterial({map:bezelTexture(THREE,o,style==="chrono"?"chrono":"diver"),metalness:.55,roughness:.28,envMapIntensity:1.1}),
      bezG,0,0,.195);
    var coin=mesh(flutedCylinder(THREE,1.03,.16,90,.012,true),M.caseMat,bezG,0,0,.11);
    coin.rotation.x=Math.PI/2;coin.material=M.caseMat.clone();coin.material.flatShading=true;
    var lip=mesh(new THREE.TorusGeometry(.9,.028,16,120),M.steelPolished,bezG,0,0,.19);
    lip.scale.z=.6;
  }else{ /* skeleton: polished chapter ring */
    var ring2=mesh(new THREE.TorusGeometry(.95,.075,24,120),M.bezelMat,bezG,0,0,.14);
    ring2.scale.z=.8;
  }

  /* ---- hands ---- */
  var handsG=part("hands");
  var hourPivot=new THREE.Group(),minPivot=new THREE.Group(),secPivot=new THREE.Group();
  hourPivot.position.z=.17;minPivot.position.z=.205;secPivot.position.z=.24;
  handsG.add(hourPivot);handsG.add(minPivot);handsG.add(secPivot);
  var handsStyle=o.handsStyle||(style==="diver"?"mercedes":"baton");
  var handMat=handsStyle==="sword"?M.accent:M.handGold;
  if(handsStyle==="sword"){hourPivot.scale.x=1.35;minPivot.scale.x=1.35;}
  if(handsStyle==="mercedes"){
    mesh(handGeo(THREE,.42,.075,.1),handMat,hourPivot);
    var merc=mesh(new THREE.TorusGeometry(.105,.032,14,40),M.goldPolished,hourPivot,0,.52,0);
    mesh(new THREE.BoxGeometry(.19,.028,.03),M.goldPolished,hourPivot,0,.52,0);
    mesh(new THREE.BoxGeometry(.028,.19,.03),M.goldPolished,hourPivot,0,.52,0);
    mesh(handGeo(THREE,.72,.09,.12),handMat,minPivot);
    var minLume=mesh(handGeo(THREE,.62,.045,.02),M.lume,minPivot,0,.03,.012);
  }else if(handsStyle==="skeleton"){
    [ [.55,.1,hourPivot],[.8,.09,minPivot] ].forEach(function(hd){
      var frame=mesh(handGeo(THREE,hd[0],hd[1],.1),M.goldPolished,hd[2]);
      var cut=mesh(handGeo(THREE,hd[0]*.78,hd[1]*.45,.02),
        new THREE.MeshStandardMaterial({color:0x0B0C10,metalness:.4,roughness:.5}),hd[2],0,.05,.014);
    });
  }else if(handsStyle==="luminous"){
    /* broad baton hands filled with luminous material, polished frame */
    mesh(handGeo(THREE,.56,.13,.11),M.steelPolished,hourPivot);
    mesh(handGeo(THREE,.82,.115,.12),M.steelPolished,minPivot);
    mesh(handGeo(THREE,.48,.085,.02),M.lume,hourPivot,0,.03,.014);
    mesh(handGeo(THREE,.72,.072,.02),M.lume,minPivot,0,.03,.014);
  }else if(handsStyle==="dauphine"){
    /* faceted dauphine: two angled halves, one bright one shaded */
    [[.58,.1,hourPivot],[.84,.09,minPivot]].forEach(function(hd){
      var left=mesh(handGeo(THREE,hd[0],hd[1],.1),M.goldPolished,hd[2]);
      left.scale.x=.52;left.position.x=-hd[1]*.24;left.rotation.y=.32;
      var right=mesh(handGeo(THREE,hd[0],hd[1],.1),
        new THREE.MeshStandardMaterial({color:0x9A7A3E,metalness:1,roughness:.34,envMapIntensity:1.1}),hd[2]);
      right.scale.x=.52;right.position.x=hd[1]*.24;right.rotation.y=-.32;
    });
  }else{
    mesh(handGeo(THREE,.55,.085,.11),handMat,hourPivot);
    mesh(handGeo(THREE,.8,.075,.12),handMat,minPivot);
    var hLume=mesh(handGeo(THREE,.44,.04,.02),M.lume,hourPivot,0,.04,.012);
    var mLume=mesh(handGeo(THREE,.68,.036,.02),M.lume,minPivot,0,.04,.012);
  }
  hourPivot.rotation.z=.91;minPivot.rotation.z=-.91; /* 10:10 */
  var secMat=(style==="diver"||style==="chrono"||style==="skeleton")?M.accent:M.goldPolished;
  mesh(new THREE.BoxGeometry(.016,.86,.014),secMat,secPivot,0,.2,0);
  if(style==="diver"){
    var lol=mesh(new THREE.CylinderGeometry(.05,.05,.02,24),M.lume,secPivot,0,.5,0);
    lol.rotation.x=Math.PI/2;
    var lolRing=mesh(new THREE.TorusGeometry(.05,.012,10,28),secMat,secPivot,0,.5,0);
  }
  var counter=mesh(new THREE.CylinderGeometry(.045,.045,.025,24),M.goldPolished,secPivot,0,-.24,0);
  counter.rotation.x=Math.PI/2;
  var cap=mesh(new THREE.CylinderGeometry(.055,.07,.05,32),M.goldPolished,handsG,0,0,.25);
  cap.rotation.x=Math.PI/2;

  /* ---- crown (+ chrono pushers) ---- */
  var crownG=part("crown");
  var stem=mesh(new THREE.CylinderGeometry(.045,.045,.16,20),M.steel,crownG,1.04,0,0);
  stem.rotation.z=Math.PI/2;
  var crown=mesh(flutedCylinder(THREE,.118,.16,28,.085),
    style==="datejust"?M.goldPolished:M.caseMat,crownG,1.17,0,0);
  crown.rotation.z=Math.PI/2;crown.material=crown.material.clone();crown.material.flatShading=true;
  /* grip rings at both crown edges */
  [.1,1.24].forEach(function(cx){
    var grip=mesh(new THREE.TorusGeometry(.112,.014,10,48),
      style==="datejust"?M.goldPolished:M.caseMat,crownG,cx===.1?1.1:cx,0,0);
    grip.rotation.y=Math.PI/2;});
  var crownCap=mesh(new THREE.CylinderGeometry(.088,.108,.032,36),
    style==="datejust"?M.goldPolished:M.caseMat,crownG,1.26,0,0);
  crownCap.rotation.z=Math.PI/2;
  /* signed crown cap: engraved V */
  var capFace=mesh(new THREE.CircleGeometry(.082,36),
    new THREE.MeshStandardMaterial({map:numeralTexture(THREE,"V","#EBD29A"),
      transparent:true,metalness:.8,roughness:.25,envMapIntensity:1.3}),crownG,1.278,0,0);
  capFace.rotation.y=Math.PI/2;
  if(style==="chrono"){
    [.62,-.62].forEach(function(py){
      var px=Math.sqrt(Math.max(0,1-py*py))+.06;
      var pusher=mesh(new THREE.CylinderGeometry(.055,.065,.17,24),M.caseMat,crownG,px,py,0);
      pusher.rotation.z=Math.PI/2-Math.asin(py)*.9;});
  }

  /* ---- bracelet (curved president / oyster links) ---- */
  function bracelet(top){
    var g=part(top?"strapTop":"strapBottom"),rows=6;
    var strapStyle=o.strapStyle||"president";
    if(strapStyle==="leather"||strapStyle==="rubber"){
      for(var r2=0;r2<4;r2++){
        var t2=r2/3,w2=.86-t2*.16;
        var seg=new THREE.Group();
        seg.position.set(0,(top?1:-1)*(1.14+r2*.3),-.05-Math.pow(r2,1.7)*.06);
        seg.rotation.x=(top?-1:1)*(.08+r2*.14);g.add(seg);
        mesh(roundedBox(THREE,w2,.34,.11,.05),strapStyle==="rubber"?M.strapDark:M.strap,seg);
        mesh(new THREE.BoxGeometry(w2*.55,.3,.012),M.strapDark,seg,0,0,.062);
        /* saddle stitching: two dashed rows of raised thread */
        var threadMat=new THREE.MeshStandardMaterial({color:0xE4D9BE,roughness:.85,metalness:0});
        [-1,1].forEach(function(sd){
          for(var st=0;st<4;st++){
            var stitch=mesh(new THREE.BoxGeometry(.02,.052,.016),threadMat,seg,
              sd*(w2/2-.075),-.125+st*.083,.066);
            stitch.rotation.z=sd*.28;}});
        /* adjustment holes down the lower strap */
        if(!top&&r2>0){
          var hole=mesh(new THREE.CylinderGeometry(.032,.032,.02,20),M.dark,seg,0,0,.058);
          hole.rotation.x=Math.PI/2;
          var eyelet=mesh(new THREE.TorusGeometry(.034,.009,8,24),M.goldPolished,seg,0,0,.064);
          eyelet.scale.z=.6;}
        /* keeper loop on the upper strap */
        if(top&&r2===2){
          [-1,1].forEach(function(sd2){
            mesh(roundedBox(THREE,.05,.1,.16,.02),M.strap,seg,sd2*(w2/2+.01),0,0);});
          mesh(roundedBox(THREE,w2+.06,.1,.045,.02),M.strap,seg,0,0,.075);}
        /* pin buckle at the end of the upper strap */
        if(top&&r2===3){
          var buckle=new THREE.Group();buckle.position.set(0,.3,.01);seg.add(buckle);
          mesh(roundedBox(THREE,.78,.07,.06,.028),M.caseMat,buckle,0,.24,0);
          [-1,1].forEach(function(sd3){
            mesh(roundedBox(THREE,.07,.52,.06,.028),M.caseMat,buckle,sd3*.365,0,0);});
          var bBar=mesh(new THREE.CylinderGeometry(.026,.026,.62,16),M.caseMat,buckle,0,-.14,0);
          bBar.rotation.z=Math.PI/2;
          var bPin=mesh(new THREE.CylinderGeometry(.013,.006,.34,12),M.goldPolished,buckle,0,.02,.045);
          bPin.rotation.x=.35;}
      }
      return g;
    }
    for(var r=0;r<rows;r++){
      var t=r/(rows-1),w=.92-t*.18,h=.225;
      var y=(top?1:-1)*(1.1+r*.218);
      var z=-.035-Math.pow(r,1.65)*.045;
      var tilt=(top?-1:1)*(.09+r*.115);
      var row=new THREE.Group();row.position.set(0,y,z);row.rotation.x=tilt;g.add(row);
      var sideW=w*.31,midW=w*.38;
      [-1,1].forEach(function(s){
        mesh(roundedBox(THREE,sideW,h,.125,.035),M.outerMat,row,s*(midW/2+sideW/2),0,0);});
      var oyster=(o.strapStyle==="oyster"||o.strapStyle==="titanium"||o.strapStyle==="ceramic");
      var centre=mesh(roundedBox(THREE,midW,h+.012,oyster?.125:.155,oyster?.03:.055),M.centerMat,row,0,0,oyster?.006:.018);
      /* polished bevel strip on centre link */
      mesh(new THREE.BoxGeometry(midW*.26,h*.78,.01),
        new THREE.MeshStandardMaterial({color:0xFFF6DC,metalness:1,roughness:.05,envMapIntensity:1.6}),
        row,0,0,oyster?.074:.1);
    }
    return g;
  }
  bracelet(true);bracelet(false);

  /* ---- crystal + cyclops ---- */
  var cryG=part("crystal");
  var R=2.6,theta=Math.asin(.93/R);
  var dome=mesh(new THREE.SphereGeometry(R,48,18,0,Math.PI*2,0,theta),M.crystal,cryG,0,0,.2-R*Math.cos(theta));
  dome.rotation.x=Math.PI/2;dome.renderOrder=5;
  var cryRim=mesh(new THREE.TorusGeometry(.925,.016,10,80),
    new THREE.MeshStandardMaterial({color:0xCFEFFF,metalness:.1,roughness:.08,transparent:true,opacity:.55,envMapIntensity:1.6}),
    cryG,0,0,.205);
  cryRim.renderOrder=6;
  if(style!=="chrono"){
    var cyc=mesh(new THREE.SphereGeometry(.34,32,16,0,Math.PI*2,0,.5),M.crystal,cryG,.63,0,.16);
    cyc.rotation.x=Math.PI/2;cyc.scale.set(1.25,.95,.55);cyc.renderOrder=6;
  }

  root.userData={parts:parts,gears:gears,secPivot:secPivot,style:style};
  return root;
}

/* ---------- studio environment (procedural PMREM) ---------- */
function makeEnv(THREE,renderer){
  var scene=new THREE.Scene();
  scene.background=new THREE.Color(0x050608);
  function panel(color,intensity,w,h,x,y,z,rx,ry){
    var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity)}));
    m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,0);scene.add(m);}
  panel(0xFFFFFF,7,7,3.2,0,5,2,-.9,0);          /* overhead softbox */
  panel(0xFFF0C4,5,2.2,6,-6,1,2,0,.9);          /* gold key, left */
  panel(0x8CEBFF,3.4,2,6,6,.5,1,0,-.9);         /* ice rim, right */
  panel(0xFFFFFF,2.4,6,1.4,0,-4,4,.7,0);        /* floor bounce */
  panel(0xD6B46A,4,5,1.1,0,2.5,-6,0,Math.PI);   /* gold back strip */
  panel(0xFFFFFF,9,1.1,7,-2.5,0,6,0,.35);       /* vertical highlight strip */
  panel(0xFFF6E0,3.2,9,5.5,0,1,8,0,Math.PI);   /* front softbox (camera side) */
  panel(0xD6B46A,2.6,3,7,5,0,6,0,Math.PI-.5);  /* warm front-right */
  panel(0xFFFFFF,6,.55,8,3.4,0,5,0,Math.PI-.28); /* slim edge strip — case flank line */
  panel(0xFFE9BC,3.6,8,.7,0,-3.2,5,.5,0);       /* low warm sweep under bracelet */
  var pmrem=new THREE.PMREMGenerator(renderer);
  var tex=pmrem.fromScene(scene,.06).texture;
  pmrem.dispose();return tex;
}
function makeScene(THREE,renderer){
  var scene=new THREE.Scene();
  scene.environment=makeEnv(THREE,renderer);
  var key=new THREE.DirectionalLight(0xFFF3D0,2.1);key.position.set(-3,4,5);scene.add(key);
  var fill=new THREE.DirectionalLight(0xFFFFFF,.85);fill.position.set(1.5,.5,8);scene.add(fill);
  var rim=new THREE.DirectionalLight(0x8CEBFF,.55);rim.position.set(5,2,-4);scene.add(rim);
  scene.add(new THREE.AmbientLight(0x2A2D36,.7));
  return scene;
}

/* exploded offsets per part (product viewer) */
var EXPLODE={
  crystal:[-1.35,.95,.55],bezel:[1.45,1.05,.45],hands:[-1.5,.05,.7],dial:[1.55,-.2,.55],
  movement:[-1.45,-1.15,-.1],case:[0,0,-.55],crown:[.55,-1.4,.2],
  strapTop:[0,.85,-.4],strapBottom:[0,-.85,-.4]
};
var EXPLODE_ROT={
  crystal:[.5,-.6,.2],bezel:[-.35,.55,-.15],hands:[.2,-.5,.5],dial:[-.25,-.45,-.3],
  movement:[.45,.5,.25],case:[0,0,0],crown:[0,.8,.4],
  strapTop:[-.5,0,.12],strapBottom:[.5,0,-.12]
};

/* ---------- mount a live viewer ---------- */
function mount(el,opts,cfg){
  cfg=cfg||{};
  return loadThree().then(function(THREE){
    el.innerHTML="";
    el.classList.add("watch3d");
    var canvas=document.createElement("canvas");
    canvas.className="watch3d-canvas";
    canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label","VÉRAX 3D watch — drag to rotate");
    if(cfg.interactive===false)canvas.style.pointerEvents="none";
    el.appendChild(canvas);
    var renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:true});
    var PR=Math.min(window.devicePixelRatio||1,1.25);renderer.setPixelRatio(PR);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.22;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    var scene=makeScene(THREE,renderer);
    /* soft shadow catcher behind the watch (studio backdrop) */
    var shadowPlane=new THREE.Mesh(new THREE.PlaneGeometry(11,11),
      new THREE.ShadowMaterial({opacity:.34}));
    shadowPlane.position.set(.35,-.3,-1.5);shadowPlane.receiveShadow=true;
    scene.add(shadowPlane);
    scene.traverse(function(n){
      if(n.isDirectionalLight&&n.intensity>1.5){
        n.castShadow=true;
        n.shadow.mapSize.set(1024,1024);
        n.shadow.camera.left=-3.4;n.shadow.camera.right=3.4;
        n.shadow.camera.top=3.4;n.shadow.camera.bottom=-3.4;
        n.shadow.camera.near=1;n.shadow.camera.far=18;
        n.shadow.radius=6;n.shadow.bias=-.0004;}});
    var camera=new THREE.PerspectiveCamera(34,1,.1,60);
    var camZ=cfg.camZ||9.0;
    camera.position.set(0,.12,camZ);
    var watch=buildWatch(THREE,opts);
    function shadowify(g){g.traverse(function(n){
      if(n.isMesh&&!(n.material&&n.material.transparent)){
        n.castShadow=true;n.receiveShadow=true;}});}
    shadowify(watch);
    var holder=new THREE.Group();holder.add(watch);scene.add(holder);
    if(cfg.scale)holder.scale.set(cfg.scale,cfg.scale,cfg.scale);
    var baseY=(cfg.rotY||0)*Math.PI/180,baseX=(cfg.rotX||0)*Math.PI/180;
    var rotY=baseY,rotX=baseX,velY=0,velX=0,dragging=false,lastX=0,lastY=0,lastInteract=performance.now();
    var explodeT=0,explodeTarget=0,zoom=1,disposed=false,visible=true,sliderK=null,tourTimers=[];
    var viewTween=null; /* {y,x,z,fromY,fromX,fromZ,t} smooth camera move */
    var scrollCamP=null,userRotated=false; /* homepage scroll camera */
    /* per-part assembly state: asmT 0 = separated floating, 1 = locked in place */
    var partState={};
    function initParts(preserve){
      Object.keys(watch.userData.parts).forEach(function(name){
        var prev=preserve&&preserve[name];
        partState[name]=prev?{t:prev.t,target:prev.target,pulse:0}
          :{t:cfg.startSeparated?0:1,target:cfg.startSeparated?0:1,pulse:0};
      });
    }
    initParts(null);
    var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var autoRotate=cfg.autoRotate!==false&&!reduced;

    function resize(){
      var w=el.clientWidth||300,h=el.clientHeight||Math.round(w*1.45);
      renderer.setSize(w,h,false);
      camera.aspect=w/h;camera.updateProjectionMatrix();
    }
    resize();
    var ro=("ResizeObserver" in window)?new ResizeObserver(resize):null;
    if(ro)ro.observe(el);window.addEventListener("resize",resize);
    var io=("IntersectionObserver" in window)?new IntersectionObserver(function(es){
      visible=es[0].isIntersecting;},{threshold:.02}):null;
    if(io)io.observe(el);

    if(cfg.drag!==false&&cfg.interactive!==false){
      canvas.style.cursor="grab";canvas.style.touchAction="pan-y";
      canvas.addEventListener("pointerdown",function(e){
        dragging=true;viewTween=null;userRotated=true;scrollCamP=null;
        tourTimers.forEach(clearTimeout);tourTimers=[];
        lastX=e.clientX;lastY=e.clientY;velY=velX=0;
        canvas.setPointerCapture(e.pointerId);canvas.style.cursor="grabbing";
        lastInteract=performance.now();});
      canvas.addEventListener("pointermove",function(e){
        if(!dragging)return;
        var dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
        rotY+=dx*.011;rotX+=dy*.006;
        rotX=Math.max(-.75,Math.min(.75,rotX));
        velY=dx*.011;velX=dy*.006;lastInteract=performance.now();
        if(cfg.onRotate)cfg.onRotate(rotY*180/Math.PI,rotX*180/Math.PI);});
      ["pointerup","pointercancel"].forEach(function(ev){
        canvas.addEventListener(ev,function(){dragging=false;canvas.style.cursor="grab";
          lastInteract=performance.now();});});
      if(cfg.pickParts){
        var ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),downX=0,downY=0,downT=0;
        function pick(e){
          var r=canvas.getBoundingClientRect();
          ndc.x=((e.clientX-r.left)/r.width)*2-1;
          ndc.y=-((e.clientY-r.top)/r.height)*2+1;
          ray.setFromCamera(ndc,camera);
          var hits=ray.intersectObjects(watch.children,true);
          for(var i=0;i<hits.length;i++){
            var n=hits[i].object;
            while(n&&n.parent!==watch)n=n.parent;
            if(n&&EXPLODE[n.name])return n.name;
          }
          return null;
        }
        canvas.addEventListener("pointerdown",function(e){downX=e.clientX;downY=e.clientY;downT=performance.now();});
        canvas.addEventListener("pointerup",function(e){
          if(Math.hypot(e.clientX-downX,e.clientY-downY)>7||performance.now()-downT>450)return;
          var name=pick(e);
          if(name&&cfg.onPartClick)cfg.onPartClick(name);
        });
        canvas.addEventListener("pointermove",function(e){
          if(dragging)return;
          var name=pick(e);
          canvas.style.cursor=name?"pointer":"grab";
          if(cfg.onPartHover)cfg.onPartHover(name);
        });
      }
      if(cfg.wheelZoom){
        canvas.addEventListener("wheel",function(e){
          e.preventDefault();
          zoom=Math.max(.65,Math.min(1.8,zoom+(e.deltaY<0?.08:-.08)));
          lastInteract=performance.now();},{passive:false});
      }
    }

    var clock=new THREE.Clock(),emaDt=16,slowFrames=0,lastOff=0;
    function frame(){
      if(disposed)return;
      requestAnimationFrame(frame);
      if(document.hidden)return;
      var dt=Math.min(clock.getDelta(),.12),t=clock.elapsedTime;
      if(!visible){
        /* offscreen: no render, no gears/rotation. In partsMode keep
           lock progress moving (throttled) so Studio/Lab state and
           labels stay correct when scrolled back into view. */
        if(cfg.partsMode&&performance.now()-lastOff>120){
          lastOff=performance.now();
          Object.keys(partState).forEach(function(name){
            var st=partState[name];
            if(st.t!==st.target){
              st.t=Math.max(0,Math.min(1,st.t+(st.target>st.t?1:-1)*.16));
              if(st.t===st.target){
                if(st.target===1){st.pulse=1;if(cfg.onPartLock)cfg.onPartLock(name);}
                else if(cfg.onPartRelease)cfg.onPartRelease(name);
              }
            }});
          if(cfg.onFrame&&typeof ctrl!=="undefined"&&ctrl)cfg.onFrame(ctrl);
        }
        return;
      }
      /* adaptive quality: sustained slow frames -> drop to pixelRatio 1 */
      emaDt=emaDt*.92+dt*1000*.08;
      if(PR>1&&emaDt>26){if(++slowFrames>90){PR=1;renderer.setPixelRatio(1);resize();}}
      else slowFrames=0;
      if(viewTween&&!dragging){
        viewTween.t=Math.min(1,viewTween.t+dt/(viewTween.dur||1.15));
        var ve=viewTween.t*viewTween.t*(3-2*viewTween.t);
        /* shortest angular path */
        var dy=((viewTween.y-viewTween.fromY+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
        rotY=viewTween.fromY+dy*ve;
        rotX=viewTween.fromX+(viewTween.x-viewTween.fromX)*ve;
        zoom=viewTween.fromZ+(viewTween.z-viewTween.fromZ)*ve;
        velY=velX=0;lastInteract=performance.now();
        if(viewTween.t>=1)viewTween=null;
      }else if(scrollCamP!=null&&!dragging&&!userRotated&&!reduced){
        /* subtle scroll-driven camera: arc + gentle push-in, capped */
        var sp=scrollCamP,sy=(-20+40*sp)*Math.PI/180,sx=(11-6*sp)*Math.PI/180,
            sz=.94+.18*Math.sin(Math.PI*sp);
        rotY+=(sy-rotY)*.055;rotX+=(sx-rotX)*.055;zoom+=(sz-zoom)*.055;
        velY=velX=0;
      }else if(!dragging){
        rotY+=velY;rotX+=velX;velY*=.94;velX*=.94;
        rotX=Math.max(-.75,Math.min(.75,rotX));
        if(autoRotate&&performance.now()-lastInteract>4200&&Math.abs(velY)<.0006){
          rotY+=dt*.17; /* slow showcase rotation */
          rotX+=(baseX-rotX)*dt*.8;
        }
      }
      holder.rotation.y=rotY;holder.rotation.x=rotX;
      holder.position.y=cfg.float===false?0:Math.sin(t*.9)*.045;
      camera.position.z+=(camZ/zoom-camera.position.z)*.12;
      camera.lookAt(0,0,0);
      if(cfg.driveSeconds!==false){
        var now=new Date(),secs=now.getSeconds()+now.getMilliseconds()/1000;
        watch.userData.secPivot.rotation.z=-secs*Math.PI/30;
      }
      /* movement life */
      watch.userData.gears.forEach(function(g){
        if(g.userData.balance)g.rotation.z=Math.sin(t*9)*.85;
        else if(g.userData.pallet)g.rotation.z=Math.sin(t*9)*.14;
        else g.rotation.z+=dt*g.userData.speed;});
      /* per-part assembly animation (Studio / Lab) */
      if(cfg.partsMode){
        var parts2=watch.userData.parts;
        Object.keys(EXPLODE).forEach(function(name,idx){
          var g=parts2[name],st=partState[name];if(!g||!st)return;
          if(st.t!==st.target){
            var dir=st.target>st.t?1:-1;
            st.t=Math.max(0,Math.min(1,st.t+dir*dt*1.35));
            if(st.t===st.target){
              if(st.target===1){st.pulse=1;if(cfg.onPartLock)cfg.onPartLock(name);}
              else if(cfg.onPartRelease)cfg.onPartRelease(name);
            }
          }
          var e=st.t*st.t*(3-2*st.t),k=(sliderK!=null?sliderK:1-e),o=EXPLODE[name],rr=EXPLODE_ROT[name];
          var bob=reduced?0:Math.sin(t*1.15+idx*1.7)*.05*k;
          g.position.set(o[0]*k,o[1]*k+bob,o[2]*k);
          g.rotation.set(rr[0]*k,rr[1]*k,rr[2]*k+(reduced?0:Math.sin(t*.7+idx)*.03*k));
          if(st.pulse>0)st.pulse=Math.max(0,st.pulse-dt*2.6);
          var sc=1+Math.sin(st.pulse*Math.PI)*.045;
          g.scale.set(sc,sc,sc);
        });
      }
      if(cfg.onFrame&&typeof ctrl!=="undefined"&&ctrl)cfg.onFrame(ctrl);
      /* exploded interpolation */
      if(!cfg.partsMode&&(Math.abs(explodeTarget-explodeT)>.0005||explodeT>0)){
        explodeT+=(explodeTarget-explodeT)*Math.min(1,dt*4.5);
        if(Math.abs(explodeTarget-explodeT)<.0005)explodeT=explodeTarget;
        var parts=watch.userData.parts;
        Object.keys(EXPLODE).forEach(function(name){
          var p=parts[name];if(!p||p.userData.asm)return;
          var o=EXPLODE[name];
          p.position.set(o[0]*explodeT,o[1]*explodeT,o[2]*explodeT);});
      }
      renderer.render(scene,camera);
    }
    frame();

    var ctrl={
      canvas:canvas,watch:watch,
      get parts(){return watch.userData.parts},
      get secHand(){return watch.userData.secPivot},
      setExplode:function(on){explodeTarget=on?1:0;},
      setExplodeAmount:function(k){
        sliderK=(k==null)?null:Math.max(0,Math.min(1,k));
        lastInteract=performance.now();return sliderK;},
      getExplodeAmount:function(){return sliderK;},
      cinematicTour:function(onStep){
        tourTimers.forEach(clearTimeout);tourTimers=[];
        var shots=[
          {name:"Dial macro",y:-8,x:8,z:1.75},
          {name:"Crown & case flank",y:62,x:12,z:1.6},
          {name:"Case back",y:180,x:8,z:1.55},
          {name:"Full watch",y:0,x:6,z:1}];
        shots.forEach(function(sh,i){
          tourTimers.push(setTimeout(function(){
            viewTween={y:sh.y*Math.PI/180,x:sh.x*Math.PI/180,z:sh.z,
              fromY:rotY,fromX:rotX,fromZ:zoom,t:reduced?1:0,dur:1.5};
            velY=velX=0;lastInteract=performance.now();
            if(onStep)onStep(sh.name,i,shots.length);
          },i*1900));});
        return shots.length;},
      setPart:function(name,assembled){sliderK=null;
        if(partState[name])partState[name].target=assembled?1:0;},
      togglePart:function(name){sliderK=null;
        if(!partState[name])return null;
        partState[name].target=partState[name].target===1?0:1;
        return partState[name].target===1;},
      setAllParts:function(assembled,stagger){sliderK=null;
        Object.keys(partState).forEach(function(name,i){
          if(stagger){setTimeout(function(){if(partState[name])partState[name].target=assembled?1:0;},i*130);}
          else partState[name].target=assembled?1:0;});},
      partProgress:function(){
        var names=Object.keys(partState),locked=0,sum=0;
        names.forEach(function(n){sum+=partState[n].t;if(partState[n].t===1)locked++;});
        return{locked:locked,total:names.length,fraction:names.length?sum/names.length:1,
          states:Object.keys(partState).reduce(function(a,n){a[n]=partState[n].target===1;return a;},{})};},
      projectPart:function(name,anchor){
        var g=watch.userData.parts[name];if(!g)return null;
        var v=new THREE.Vector3(anchor?anchor[0]:0,anchor?anchor[1]:0,anchor?anchor[2]:0);
        v.add(g.position);
        watch.updateMatrixWorld();watch.localToWorld(v);v.project(camera);
        var r=canvas.getBoundingClientRect();
        return{x:(v.x*.5+.5)*r.width,y:(-v.y*.5+.5)*r.height,behind:v.z>1};
      },
      rotateTo:function(yDeg,xDeg){rotY=yDeg*Math.PI/180;
        if(xDeg!=null)rotX=xDeg*Math.PI/180;velY=velX=0;viewTween=null;lastInteract=performance.now();},
      viewTo:function(name){
        var V={front:{y:0,x:6,z:1},side:{y:76,x:10,z:1.08},back:{y:180,x:6,z:1.05},
               threequarter:{y:-24,x:10,z:1}};
        var v=V[name]||V.front;
        viewTween={y:v.y*Math.PI/180,x:v.x*Math.PI/180,z:v.z,
          fromY:rotY,fromX:rotX,fromZ:zoom,t:reduced?1:0};
        velY=velX=0;lastInteract=performance.now();return name;},
      setScrollCamera:function(p){
        if(reduced||userRotated)return;
        scrollCamP=Math.max(0,Math.min(1,p));},
      macroTo:function(name){
        var V={dial:{y:-8,x:8,z:1.75},movement:{y:152,x:14,z:1.65},
               crown:{y:62,x:12,z:1.6},full:{y:-14,x:6,z:1}};
        var v=V[name]||V.full;
        viewTween={y:v.y*Math.PI/180,x:v.x*Math.PI/180,z:v.z,
          fromY:rotY,fromX:rotX,fromZ:zoom,t:reduced?1:0,dur:1.35};
        velY=velX=0;lastInteract=performance.now();return name;},
      getRotation:function(){return{y:rotY*180/Math.PI,x:rotX*180/Math.PI,zoom:zoom};},
      setZoom:function(z){zoom=z;},
      /* homepage assembly: cfgParts = [{id,dx,dy,dz,rot,win}] in 3D units */
      setAssembly:function(p,cfgParts,floatT){
        var parts=watch.userData.parts;
        cfgParts.forEach(function(cp){
          var g=parts[cp.id];if(!g)return;g.userData.asm=true;
          var lp=Math.max(0,Math.min(1,(p-cp.win[0])/(cp.win[1]-cp.win[0])));
          lp=1-Math.pow(1-lp,3);var k=1-lp;
          var floatY=reduced?0:Math.sin((floatT||0)/560+cp.dx*40)*.035*k;
          g.position.set(cp.dx*k,cp.dy*k+floatY,(cp.dz||0)*k);
          g.rotation.set((cp.rotX||0)*k,cp.rotY?cp.rotY*k:0,(cp.rot||0)*k);
          var s=(cp.sc||.92)+(1-(cp.sc||.92))*lp;g.scale.set(s,s,s);
          cp._lp=lp;});
      },
      update:function(newOpts){
        var old=watch,preserve=partState;
        watch=buildWatch(THREE,newOpts);shadowify(watch);
        holder.remove(old);holder.add(watch);ctrl.watch=watch;
        initParts(preserve);
        disposeGroup(old);
      },
      dispose:function(){
        tourTimers.forEach(clearTimeout);tourTimers=[];
        disposed=true;if(ro)ro.disconnect();if(io)io.disconnect();
        window.removeEventListener("resize",resize);
        disposeGroup(watch);renderer.dispose();
        if(canvas.parentNode)canvas.parentNode.removeChild(canvas);
      }
    };
    function disposeGroup(g){
      g.traverse(function(n){
        if(n.geometry)n.geometry.dispose();
        if(n.material){(Array.isArray(n.material)?n.material:[n.material]).forEach(function(m){
          if(m.map)m.map.dispose();m.dispose();});}});
    }
    return ctrl;
  });
}

/* ---------- shared-renderer snapshots (collection cards) ---------- */
var snapRenderer=null,snapScene=null,snapCamera=null,snapCache={},snapQueue=Promise.resolve();
function snapshot(opts){
  var key=[opts.dial,opts.caseTone,opts.strap,opts.accent,opts.collection,opts.engraving||"",
    opts.bezelStyle||"",opts.handsStyle||"",opts.strapStyle||"",opts.caseMaterial||"",
    opts.dialFinish||"",opts.strapMaterial||"",opts.markerStyle||"",opts.casebackStyle||""].join("|");
  if(snapCache[key])return Promise.resolve(snapCache[key]);
  var job=snapQueue.then(function(){
    if(snapCache[key])return snapCache[key];
    return new Promise(function(res){
      var go=function(){res()};
      if(window.requestIdleCallback)requestIdleCallback(go,{timeout:1200});
      else setTimeout(go,16);
    }).then(function(){return renderSnapshot(opts,key)});
  });
  snapQueue=job.catch(function(){});
  return job;
}
function renderSnapshot(opts,key){
  return loadThree().then(function(THREE){
    if(!snapRenderer){
      snapRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
      snapRenderer.setPixelRatio(1);
      snapRenderer.setSize(320,467,false);
      snapRenderer.toneMapping=THREE.ACESFilmicToneMapping;
      snapRenderer.toneMappingExposure=1.22;
      snapRenderer.outputColorSpace=THREE.SRGBColorSpace;
      snapScene=makeScene(THREE,snapRenderer);
      snapCamera=new THREE.PerspectiveCamera(34,320/467,.1,60);
      snapCamera.position.set(0,.15,10.2);snapCamera.lookAt(0,0,0);
    }
    var watch=buildWatch(THREE,opts);
    watch.rotation.y=-.38;watch.rotation.x=.07;watch.scale.set(.88,.88,.88);
    snapScene.add(watch);
    snapRenderer.render(snapScene,snapCamera);
    var url=snapRenderer.domElement.toDataURL("image/png");
    snapScene.remove(watch);
    watch.traverse(function(n){if(n.geometry)n.geometry.dispose();
      if(n.material){if(n.material.map)n.material.map.dispose();n.material.dispose();}});
    snapCache[key]=url;return url;
  });
}

window.Verax3D={ready:loadThree,mount:mount,snapshot:snapshot,
  buildWatch:function(opts){return loadThree().then(function(T){return buildWatch(T,opts)})}};
})();
