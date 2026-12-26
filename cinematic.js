/* VÉRAX Cinematic layer — GSAP + ScrollTrigger, page transitions,
   magnetic buttons, original synthesized mechanical sound design.
   Loaded on every page via app.js. Everything degrades gracefully:
   no GSAP / no audio / reduced motion => site works exactly as before. */
(function(){
"use strict";
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var hoverable=window.matchMedia("(hover:hover)").matches;
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}

/* ---------- original mechanical sound design (synthesized, no files) ---------- */
var AC=null,soundOn=true,unlocked=false;
try{soundOn=localStorage.getItem("veraxSound")!=="off"}catch(e){}
function ctx(){if(!unlocked)return null;
 if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}
 if(AC&&AC.state==="suspended")AC.resume();return AC}
function click(freq,gain,dur,type){
 if(!soundOn)return;var ac=ctx();if(!ac)return;
 var t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();
 o.type=type||"square";o.frequency.value=freq;
 f.type="bandpass";f.frequency.value=freq*1.6;f.Q.value=6;
 g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(f);f.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur+.02);
}
var Snd={
 tick:function(){click(3400,.05,.045)},
 lock:function(){click(1180,.14,.09,"triangle");setTimeout(function(){click(2350,.1,.06)},55)},
 wind:function(){for(var i=0;i<9;i++)(function(i){setTimeout(function(){click(2600+i*160,.045,.04)},i*46)})(i)},
 boom:function(){ /* galaxy collision: sub swell + golden shimmer */
  if(!soundOn)return;var ac=ctx();if(!ac)return;var t=ac.currentTime;
  var o=ac.createOscillator(),g=ac.createGain();
  o.type="sine";o.frequency.setValueAtTime(38,t);
  o.frequency.exponentialRampToValueAtTime(96,t+1.1);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.32,t+.28);
  g.gain.exponentialRampToValueAtTime(.0001,t+1.9);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+2);
  [5232,6592,7840].forEach(function(fr,i){setTimeout(function(){click(fr,.028,.5,"sine")},180+i*140)});
 }
};
window.veraxSound=Snd;

/* sound toggle */
var sndBtn=document.createElement("button");
sndBtn.id="vxSound";sndBtn.type="button";
sndBtn.setAttribute("aria-label","Toggle mechanical sounds");
function sndUI(){sndBtn.className=soundOn?"on":"";
 sndBtn.innerHTML='<span class="dot"></span>'+(soundOn?"Sound On":"Sound Off")}
sndUI();document.body.appendChild(sndBtn);
sndBtn.addEventListener("click",function(){
 soundOn=!soundOn;try{localStorage.setItem("veraxSound",soundOn?"on":"off")}catch(e){}
 sndUI();if(soundOn)Snd.wind();
});
/* first interaction unlocks audio (browser rule) */
["pointerdown","keydown","touchstart"].forEach(function(ev){
 window.addEventListener(ev,function once(){unlocked=true;ctx();
  ["pointerdown","keydown","touchstart"].forEach(function(e2){window.removeEventListener(e2,once)});
 },{passive:true});
});

/* ---------- chrome: progress, aura, curtain ---------- */
var prog=document.createElement("div");prog.id="vxProgress";document.body.appendChild(prog);
var aura=document.createElement("div");aura.id="vxAura";document.body.appendChild(aura);
var curtain=document.createElement("div");curtain.id="vxCurtain";
curtain.innerHTML='<div class="vx-word">VÉRA<b>X</b></div><div class="vx-rule"></div><div class="vx-sub">Engineered Beyond Time</div>';
document.body.appendChild(curtain);
/* cover immediately for the entrance reveal (galaxy intro is its own opening);
   safety: if GSAP never arrives, lift the curtain anyway */
if(!reduced&&!$("#galaxyIntro")){
 curtain.style.transform="scaleY(1)";curtain.style.transformOrigin="top";
 $(".vx-word",curtain).style.opacity=1;
 $(".vx-rule",curtain).style.transform="scaleX(1)";
 setTimeout(function(){
  var m=getComputedStyle(curtain).transform;
  if(m==="none"||/matrix\(1, 0, 0, 0/.test(m))return; /* already lifted */
  curtain.style.transition="transform .8s cubic-bezier(.22,1,.36,1)";
  curtain.style.transformOrigin="top";
  curtain.style.transform="scaleY(0)";},1600);
}

/* reduced motion: never autoplay moving imagery */
if(reduced){$$("video[autoplay]").forEach(function(v){v.removeAttribute("autoplay");try{v.pause()}catch(e){}});}

function onScrollProg(){
 var h=document.documentElement,max=h.scrollHeight-innerHeight;
 prog.style.width=(max>0?(scrollY/max*100):0)+"%";
}
addEventListener("scroll",onScrollProg,{passive:true});onScrollProg();

if(hoverable&&!reduced){
 var ax=innerWidth/2,ay=innerHeight/2,tx=ax,ty=ay;
 addEventListener("pointermove",function(e){tx=e.clientX;ty=e.clientY;aura.style.opacity=1},{passive:true});
 (function loop(){ax+=(tx-ax)*.07;ay+=(ty-ay)*.07;
  aura.style.transform="translate("+(ax-260)+"px,"+(ay-260)+"px)";
  requestAnimationFrame(loop)})();
}

/* ---------- galaxy intro: letterbox, caption, collision sound ---------- */
var gx=$("#galaxyIntro");
if(gx){
 ["top","bot"].forEach(function(p){var b=document.createElement("div");
  b.className="vx-bar "+p;gx.appendChild(b)});
 var cap=document.createElement("div");cap.className="vx-gx-cap";
 cap.innerHTML="Two galaxies &nbsp;·&nbsp; <b>one calibre</b>";gx.appendChild(cap);
 var flash=$("#gxFlash"),boomed=false;
 var iv=setInterval(function(){
  if(!document.body.contains(gx)){clearInterval(iv);return}
  if(flash&&parseFloat(getComputedStyle(flash).opacity)>.35&&!boomed){
   boomed=true;Snd.boom();}
 },120);
}

/* ---------- page transitions ---------- */
var navigating=false;
document.addEventListener("click",function(e){
 var a=e.target.closest?e.target.closest("a[href]"):null;if(!a)return;
 var href=a.getAttribute("href")||"";
 if(navigating||e.metaKey||e.ctrlKey||e.shiftKey||a.target==="_blank")return;
 if(!/\.html(\?|#|$)/.test(href)||href.indexOf("http")===0)return;
 var dest=href.split("#")[0];
 if(dest===(location.pathname.split("/").pop()||"index.html")&&href.indexOf("#")>-1)return;
 e.preventDefault();navigating=true;Snd.tick();
 if(reduced||!window.gsap){location.href=href;return}
 /* fallback: navigation must never be trapped by a stalled timeline */
 var navDone=false;
 function go(){if(navDone)return;navDone=true;location.href=href}
 setTimeout(go,1400);
 var tl=gsap.timeline({onComplete:go});
 tl.set(curtain,{transformOrigin:"bottom"})
   .to(curtain,{scaleY:1,duration:.55,ease:"power4.inOut"})
   .to("#vxCurtain .vx-word",{opacity:1,duration:.35},"-=.18")
   .to("#vxCurtain .vx-rule",{scaleX:1,duration:.45,ease:"power3.out"},"-=.25")
   .to("#vxCurtain .vx-sub",{opacity:1,duration:.3},"-=.3")
   .to({},{duration:.18});
});
addEventListener("pageshow",function(e){ /* bfcache restore */
 navigating=false;
 if(window.gsap){gsap.set(curtain,{scaleY:0});
  gsap.set("#vxCurtain .vx-word,#vxCurtain .vx-sub",{opacity:0});
  gsap.set("#vxCurtain .vx-rule",{scaleX:0});}
});

/* ---------- magnetic buttons + shine tracking (delegated, dynamic-safe) ---------- */
if(hoverable&&!reduced){
 document.addEventListener("pointermove",function(e){
  var el=e.target.closest?e.target.closest(".btn,.card"):null;if(!el)return;
  var r=el.getBoundingClientRect();
  el.style.setProperty("--mx",((e.clientX-r.left)/r.width*100)+"%");
  el.style.setProperty("--my",((e.clientY-r.top)/r.height*100)+"%");
  if(el.classList.contains("btn")&&window.gsap){
   gsap.to(el,{x:(e.clientX-r.left-r.width/2)*.22,
    y:(e.clientY-r.top-r.height/2)*.32-2,duration:.5,ease:"power3.out",overwrite:"auto"});
  }
  if(el.classList.contains("card")&&window.gsap&&!el.closest(".footer")){
   var rx=((e.clientY-r.top)/r.height-.5)*-5,ry=((e.clientX-r.left)/r.width-.5)*6;
   gsap.to(el,{rotationX:rx,rotationY:ry,transformPerspective:900,
    duration:.6,ease:"power3.out",overwrite:"auto"});
  }
 },{passive:true});
 document.addEventListener("pointerout",function(e){
  var el=e.target.closest?e.target.closest(".btn,.card"):null;
  if(!el||el.contains(e.relatedTarget)||!window.gsap)return;
  gsap.to(el,{x:0,y:0,rotationX:0,rotationY:0,duration:.8,ease:"elastic.out(1,.55)",overwrite:"auto"});
 },{passive:true});
}

/* ---------- mechanical sounds on interactions ---------- */
document.addEventListener("click",function(e){
 var t=e.target;
 if(t.closest&&t.closest(".part-chip,.part-label,#lockPartBtn,#assembleBtn,#assembleAll")){Snd.lock();return}
 if(t.closest&&t.closest(".swatch,.chip,.opt-chips button,#dialOpts button,#caseOpts button,#strapOpts button,#bezelOpts button,#handsOpts button,#strapMatOpts button,#strapColOpts button,.preset-card")){Snd.wind();return}
 if(t.closest&&t.closest(".btn,.icon-btn,.thumb,.vx-macro button"))Snd.tick();
});

/* ---------- product: cinematic macro tour ---------- */
var viewer=$("#viewer");
if(viewer){
 var macro=document.createElement("div");macro.className="vx-macro";
 macro.setAttribute("aria-label","Cinematic camera views");
 var views=[["Front",0,0],["Macro Dial",0,3],["Crown Profile",1,2],["Case Back",2,1],["Exploded",-1,0]];
 macro.innerHTML=views.map(function(v,i){
  return '<button type="button" data-v="'+i+'"'+(i===0?' class="on"':'')+'>'+v[0]+"</button>"}).join("");
 viewer.appendChild(macro);
 macro.addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  $$("button",macro).forEach(function(x){x.classList.toggle("on",x===b)});
  var v=views[+b.dataset.v],thumbs=$$("#thumbs .thumb"),
      ex=$("#explodeBtn"),zi=$("#zoomIn"),zo=$("#zoomOut");
  if(v[0]==="Exploded"){if(ex&&ex.getAttribute("aria-pressed")!=="true")ex.click();return}
  if(ex&&ex.getAttribute("aria-pressed")==="true")ex.click();
  if(thumbs[v[1]])thumbs[v[1]].click(); /* resets zoom to 1 via existing logic */
  for(var i=0;i<v[2];i++)setTimeout(function(){if(zi)zi.click()},90*(i+1));
  if(window.gsap&&!reduced)gsap.fromTo("#stage",{scale:.965,filter:"brightness(1.25)"},
   {scale:1,filter:"brightness(1)",duration:1.1,ease:"power3.out",clearProps:"filter"});
 });
}

/* ---------- engineering lab: gear-train speed + clickable gears ---------- */
var gearRow=$("#gearRow");
if(gearRow){
 var ctl=document.createElement("div");ctl.className="vx-gearctl";
 ctl.innerHTML='<label for="vxGearSpeed">Gear Train Speed</label>'+
  '<input id="vxGearSpeed" type="range" min="25" max="300" value="100" step="5">'+
  '<output id="vxGearOut">1.0×</output>';
 gearRow.parentNode.insertBefore(ctl,gearRow.nextSibling);
 var base=[];
 function capture(){base=$$(".gear-svg",gearRow).map(function(g){
  return parseFloat((g.style.getPropertyValue("--d")||"14"))||14})}
 capture();
 var slider=$("#vxGearSpeed",ctl),out=$("#vxGearOut",ctl);
 slider.addEventListener("input",function(){
  var f=slider.value/100;out.textContent=f.toFixed(2).replace(/0$/,"")+"×";
  $$(".gear-svg",gearRow).forEach(function(g,i){
   g.style.setProperty("--d",(base[i]/f)+"s")});
 });
 $$(".gear-svg",gearRow).forEach(function(g){
  g.setAttribute("title","Click — hear the calibre tick");
  g.addEventListener("click",function(){Snd.tick();
   if(window.gsap&&!reduced)gsap.fromTo(g,{scale:1.07},{scale:1,duration:.7,ease:"elastic.out(1,.5)"});});
 });
}

/* ---------- studio: price pulse when configuration changes ---------- */
var total=$("#totalPrice");
if(total&&"MutationObserver" in window){
 new MutationObserver(function(){
  total.classList.remove("vx-pulse");void total.offsetWidth;
  total.classList.add("vx-pulse");
 }).observe(total,{childList:true,characterData:true,subtree:true});
}

/* ---------- GSAP cinematic scroll choreography ---------- */
function initGSAP(){
 if(reduced||!window.gsap)return;
 gsap.registerPlugin(ScrollTrigger);
 /* entrance curtain (skip when galaxy intro is the opening) */
 if(!gx){
  gsap.set(curtain,{scaleY:1,transformOrigin:"top"});
  gsap.set("#vxCurtain .vx-word",{opacity:1});
  gsap.set("#vxCurtain .vx-rule",{scaleX:1});
  gsap.timeline()
   .to(curtain,{scaleY:0,duration:.9,ease:"power4.inOut",delay:.15})
   .set("#vxCurtain .vx-word,#vxCurtain .vx-sub",{opacity:0})
   .set("#vxCurtain .vx-rule",{scaleX:0});
 }
 /* section headlines rise with a clip */
 $$(".sec-head h2,.page-hero h1").forEach(function(h){
  gsap.fromTo(h,{y:56,opacity:0},{y:0,opacity:1,duration:1.15,ease:"power3.out",
   scrollTrigger:{trigger:h,start:"top 86%",once:true}});
 });
 /* cards stagger in as a group */
 ScrollTrigger.batch(".card",{start:"top 92%",once:true,
  onEnter:function(els){gsap.fromTo(els,{y:44,opacity:0},
   {y:0,opacity:1,duration:1,stagger:.09,ease:"power3.out",clearProps:"opacity"})}});
 /* image parallax inside frames */
 $$(".img-frame img,.macro-card img").forEach(function(img){
  gsap.fromTo(img,{yPercent:-6},{yPercent:6,ease:"none",
   scrollTrigger:{trigger:img.closest(".img-frame,.macro-card")||img,
    start:"top bottom",end:"bottom top",scrub:1.2}});
 });
 /* stats count up (only plain numbers; existing hero counter untouched) */
 $$(".stats .num").forEach(function(n){
  var raw=n.textContent.trim(),m=raw.match(/^(\D*)(\d[\d,]*)(\D*)$/);
  if(!m||n.closest(".hero"))return;
  var target=parseInt(m[2].replace(/,/g,""),10),obj={v:0};
  ScrollTrigger.create({trigger:n,start:"top 90%",once:true,onEnter:function(){
   gsap.to(obj,{v:target,duration:1.6,ease:"power2.out",onUpdate:function(){
    n.textContent=m[1]+Math.round(obj.v).toLocaleString()+m[3]}});}});
 });
 /* footer columns drift up */
 gsap.fromTo(".footer-grid > div",{y:36,opacity:0},
  {y:0,opacity:1,duration:1,stagger:.1,ease:"power3.out",
   scrollTrigger:{trigger:".footer",start:"top 92%",once:true}});
 /* marquee reacts to scroll velocity */
 $$(".marquee-track").forEach(function(tr){
  ScrollTrigger.create({onUpdate:function(self){
   var v=Math.min(Math.abs(self.getVelocity())/900,2.2);
   tr.style.animationDuration=(36/(1+v))+"s";}});
 });
 addEventListener("load",function(){ScrollTrigger.refresh()});
}
function loadScript(src){return new Promise(function(res,rej){
 var s=document.createElement("script");s.src=src;s.onload=res;s.onerror=rej;
 document.head.appendChild(s);})}
if(!reduced){
 /* local copies first (work offline / CDN blocked), CDN as fallback */
 loadScript("gsap.min.js")
 .catch(function(){return loadScript("https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js")})
 .then(function(){return loadScript("ScrollTrigger.min.js")
   .catch(function(){return loadScript("https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js")})})
 .then(initGSAP).catch(function(){/* no GSAP: CSS layer + curtain fallback still apply */});
}
})();
