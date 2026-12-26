/* ============================================================
   VÉRAX — frontend application layer
   ------------------------------------------------------------
   VERAX_DATA below is the storefront catalogue fallback.
   Real customers, orders and reviews live ONLY in Supabase
   (profiles / orders / reviews) — no demo data anywhere.
   Once admin-setup.sql is run, the products table overrides
   catalogue price/stock/name over the fallback below.
   Cart / wishlist / saved configurations persist in
   localStorage (keys: verax_cart, verax_wishlist, verax_saved).
   ============================================================ */
(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
function money(n){return "$"+Number(n||0).toLocaleString("en-US")}
window.veraxMoney=money;

/* ---------------- catalogue (real storefront data) ----------------
   No demo customers/orders/reviews anywhere. Products below are the
   storefront catalogue fallback; once admin-setup.sql is run, the
   products table is the source of truth and overrides price/stock. */
var VERAX_DATA={
 collections:[
  {id:"obsidian",name:"The Obsidian Collection",tag:"Black ceramic. Absolute presence.",count:4},
  {id:"chronograph",name:"The Chronograph Collection",tag:"Precision measured in heartbeats.",count:4},
  {id:"skeleton",name:"The Skeleton Collection",tag:"The movement, laid bare.",count:4},
  {id:"titanium",name:"The Titanium Collection",tag:"Aerospace metal, feather weight.",count:3},
  {id:"heritage",name:"The Heritage Collection",tag:"Classical codes, future engineering.",count:3},
  {id:"limited",name:"The Limited Edition",tag:"Numbered pieces. Never repeated.",count:2}
 ],
 products:[
  {id:"obsidian-one",ref:"VX-OB01",name:"Obsidian One",collection:"obsidian",price:18400,badge:"Signature",dial:"#0B0C10",caseTone:"#2A2D36",strap:"#101116",accent:"#D6B46A",rating:0,reviews:0,stock:14,desc:"A monolith of black ceramic and champagne gold. The watch that started the VÉRAX universe.",specs:{Movement:"VX-900 automatic",Case:"42mm black ceramic",Crystal:"Sapphire, double AR",Water:"100m",Reserve:"72 hours",Frequency:"28,800 vph"}},
  {id:"noir-chronograph",ref:"VX-CH07",name:"Noir Chronograph",collection:"chronograph",price:22750,oldPrice:25900,badge:"Best Seller",dial:"#10131B",caseTone:"#3A3E4A",strap:"#17130E",accent:"#8CEBFF",rating:0,reviews:0,stock:9,desc:"A flyback chronograph with ice-blue mechanical detailing and a column-wheel heart.",specs:{Movement:"VX-710 flyback chrono",Case:"43mm graphite steel",Crystal:"Sapphire, double AR",Water:"100m",Reserve:"65 hours",Frequency:"28,800 vph"}},
  {id:"skeleton-prime",ref:"VX-SK03",name:"Skeleton Prime",collection:"skeleton",price:31200,badge:"New Arrival",dial:"#14100A",caseTone:"#D6B46A",strap:"#1C150C",accent:"#EBD29A",rating:0,reviews:0,stock:6,desc:"Every bridge hand-bevelled, every gear visible. 214 components in open architecture.",specs:{Movement:"VX-214 skeleton",Case:"41mm champagne gold",Crystal:"Sapphire front & back",Water:"50m",Reserve:"80 hours",Frequency:"21,600 vph"}},
  {id:"titanium-abyss",ref:"VX-TI11",name:"Titanium Abyss",collection:"titanium",price:19800,dial:"#0A1620",caseTone:"#9AA1AD",strap:"#0E1A24",accent:"#8CEBFF",rating:0,reviews:0,stock:21,desc:"Grade-5 titanium rated to 300 metres, finished like liquid metal.",specs:{Movement:"VX-880 automatic",Case:"44mm grade-5 titanium",Crystal:"Sapphire, double AR",Water:"300m",Reserve:"72 hours",Frequency:"28,800 vph"}},
  {id:"heritage-1962",ref:"VX-HE62",name:"Heritage 1962",collection:"heritage",price:14600,dial:"#F1EDE3",caseTone:"#D6B46A",strap:"#3A2415",accent:"#8A6D33",rating:0,reviews:0,stock:18,desc:"Warm ivory lacquer, gilt markers and a hand-wound calibre in the classical manner.",specs:{Movement:"VX-620 hand-wound",Case:"39mm champagne gold",Crystal:"Domed sapphire",Water:"50m",Reserve:"60 hours",Frequency:"21,600 vph"}},
  {id:"aurum-tourbillon",ref:"VX-LTD01",name:"Aurum Tourbillon",collection:"limited",price:68500,badge:"Limited · 88 Pieces",dial:"#171106",caseTone:"#D6B46A",strap:"#120D06",accent:"#EBD29A",rating:0,reviews:0,stock:3,desc:"A flying tourbillon suspended in gold. Eighty-eight pieces, each numbered by hand.",specs:{Movement:"VX-100 flying tourbillon",Case:"42mm champagne gold",Crystal:"Sapphire front & back",Water:"30m",Reserve:"96 hours",Frequency:"21,600 vph"}},
  {id:"obsidian-gmt",ref:"VX-OB09",name:"Obsidian GMT",collection:"obsidian",price:21300,dial:"#0D0E13",caseTone:"#23262F",strap:"#0C0D11",accent:"#8CEBFF",rating:0,reviews:0,stock:12,desc:"Two time zones, one black ceramic monolith, an ice-blue GMT hand.",specs:{Movement:"VX-905 GMT automatic",Case:"42mm black ceramic",Crystal:"Sapphire, double AR",Water:"100m",Reserve:"72 hours",Frequency:"28,800 vph"}},
  {id:"veloce-racing",ref:"VX-CH12",name:"Veloce Racing",collection:"chronograph",price:16950,dial:"#160F0A",caseTone:"#C4C8D0",strap:"#241207",accent:"#D6B46A",rating:0,reviews:0,stock:16,desc:"A tachymeter chronograph tuned like a racing instrument.",specs:{Movement:"VX-712 chronograph",Case:"42mm titanium steel",Crystal:"Sapphire, double AR",Water:"100m",Reserve:"60 hours",Frequency:"28,800 vph"}},
  {id:"phantom-skeleton",ref:"VX-SK08",name:"Phantom Skeleton",collection:"skeleton",price:35400,badge:"New Arrival",dial:"#0A0D12",caseTone:"#3A3E4A",strap:"#0B0C10",accent:"#8CEBFF",rating:0,reviews:0,stock:5,desc:"Anthracite bridges, ice-blue jewels, a movement floating in darkness.",specs:{Movement:"VX-218 skeleton",Case:"42mm anthracite steel",Crystal:"Sapphire front & back",Water:"50m",Reserve:"80 hours",Frequency:"21,600 vph"}},
  {id:"titanium-solstice",ref:"VX-TI04",name:"Titanium Solstice",collection:"titanium",price:17200,dial:"#1A1408",caseTone:"#AEB4BE",strap:"#201809",accent:"#D6B46A",rating:0,reviews:0,stock:19,desc:"Brushed titanium against a molten-gold dial. Light, warm, exact.",specs:{Movement:"VX-860 automatic",Case:"41mm grade-5 titanium",Crystal:"Sapphire, double AR",Water:"100m",Reserve:"70 hours",Frequency:"28,800 vph"}},
  {id:"heritage-ivory",ref:"VX-HE71",name:"Heritage Ivory",collection:"heritage",price:12900,oldPrice:14800,dial:"#EFE7D6",caseTone:"#C4C8D0",strap:"#2A1B10",accent:"#8A6D33",rating:0,reviews:0,stock:24,desc:"Ivory, silver and restraint — the dress watch, re-engineered.",specs:{Movement:"VX-640 automatic",Case:"38mm polished steel",Crystal:"Domed sapphire",Water:"50m",Reserve:"64 hours",Frequency:"28,800 vph"}},
  {id:"eclipse-limited",ref:"VX-LTD02",name:"Eclipse No. 9",collection:"limited",price:49900,badge:"Limited · 99 Pieces",dial:"#07080C",caseTone:"#1E2129",strap:"#08090C",accent:"#8CEBFF",rating:0,reviews:0,stock:2,desc:"A moonphase that tracks the eclipse cycle. Ninety-nine pieces only.",specs:{Movement:"VX-990 moonphase",Case:"43mm black ceramic",Crystal:"Sapphire front & back",Water:"50m",Reserve:"84 hours",Frequency:"21,600 vph"}}
 ],
 orders:[],   /* real orders live in Supabase only */
 customers:[], /* real customers live in Supabase only */
 articles:[
  {id:"inside-vx900",cat:"Engineering",title:"Inside the VX-900: Anatomy of a Calibre",date:"12 Dec 2026",read:"8 min",excerpt:"214 components, one heartbeat. We open the movement that powers the Obsidian One."},
  {id:"gold-and-gravity",cat:"Watchmaking",title:"Gold and Gravity: Finishing by Hand",date:"28 Nov 2026",read:"6 min",excerpt:"Why a single bevel takes eleven hours — and why it matters."},
  {id:"collectors-guide",cat:"Luxury Lifestyle",title:"The Collector's First Five",date:"15 Nov 2026",read:"10 min",excerpt:"Five references that anchor a serious collection, chosen by our master watchmaker."},
  {id:"skeleton-story",cat:"Product Stories",title:"Skeleton Prime: The Movement, Laid Bare",date:"02 Nov 2026",read:"7 min",excerpt:"Removing the dial was the easy part. Making what remained beautiful was not."},
  {id:"ice-blue",cat:"Innovation",title:"Why Ice Blue? The Colour of Precision",date:"21 Oct 2026",read:"5 min",excerpt:"From blued screws to luminous ceramics — a short history of a mechanical colour."},
  {id:"atelier-opens",cat:"Company News",title:"The VÉRAX Atelier Opens Its Doors",date:"04 Oct 2026",read:"4 min",excerpt:"Collectors are invited inside the Geneva workshop for the first time."}
 ]
};
window.VERAX_DATA=VERAX_DATA;
/* Admin-panel overrides cached from Supabase on a previous visit:
   applied synchronously so prices/stock/names render correctly.
   Fresh values are fetched at the end of this file. */
try{
 var _vxOv=JSON.parse(localStorage.getItem("verax_product_overrides")||"{}");
 VERAX_DATA.products.forEach(function(p){var o=_vxOv[p.id];if(!o)return;
  ["name","price","oldPrice","stock","badge","desc"].forEach(function(k){
   if(o[k]!==undefined&&o[k]!==null&&o[k]!=="")p[k]=o[k];});});
}catch(e){}
window.veraxProduct=function(id){return VERAX_DATA.products.filter(function(p){return p.id===id})[0]||VERAX_DATA.products[0]};
window.veraxCollectionName=function(id){var c=VERAX_DATA.collections.filter(function(x){return x.id===id})[0];return c?c.name:id};

/* ---------------- SVG watch renderer (instant paint + fallback) ----
   Real 3D lives in watch3d.js (Three.js geometry model) and
   replaces these SVGs wherever it is loaded. Element contract:
   <div data-watch data-product="id">                            */
var uid=0;
function gear(cx,cy,r,teeth,color,op,dur,rev){
 var d="",i,a;
 for(i=0;i<teeth;i++){a=(i/teeth)*Math.PI*2;
  d+="M"+(cx+Math.cos(a)*r).toFixed(1)+" "+(cy+Math.sin(a)*r).toFixed(1)+"L"+(cx+Math.cos(a)*(r+7)).toFixed(1)+" "+(cy+Math.sin(a)*(r+7)).toFixed(1)+" ";}
 return '<g opacity="'+op+'"><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="'+color+'" stroke-width="5"/>'+
 '<path d="'+d+'" stroke="'+color+'" stroke-width="4"/>'+
 '<circle cx="'+cx+'" cy="'+cy+'" r="'+(r*.45)+'" fill="none" stroke="'+color+'" stroke-width="3"/>'+
 '<circle cx="'+cx+'" cy="'+cy+'" r="4" fill="'+color+'"/>'+
 '<animateTransform attributeName="transform" type="rotate" from="0 '+cx+' '+cy+'" to="'+(rev?-360:360)+' '+cx+' '+cy+'" dur="'+dur+'s" repeatCount="indefinite"/></g>';
}
window.veraxWatchSVG=function(o){
 o=o||{};uid++;var g="g"+uid;
 var dial=o.dial||"#0B0C10",caseT=o.caseTone||"#2A2D36",strap=o.strap||"#101116",accent=o.accent||"#D6B46A";
 /* realistic luxury styles (original VÉRAX renders): two-tone datejust,
    steel/gold diver, chronograph, skeleton — picked by collection */
 var col=o.collection||"";
 var style=col==="chronograph"?"chrono":col==="skeleton"?"skeleton":(col==="heritage"||col==="limited")?"datejust":"diver";
 var goldCase=/d6b46a|ebd29a/i.test(caseT),darkCase=/1e2129|23262f|2a2d36|0c0d11/i.test(caseT);
 var twoTone=style==="datejust"&&!goldCase;
 var metalA=goldCase?"#F7E3AC":darkCase?"#5A5F6B":"#F2F4F7";
 var metalB=goldCase?"#D6B46A":darkCase?"#23262F":"#B9BFC9";
 var metalC=goldCase?"#8A6D33":darkCase?"#0C0E13":"#6E7582";
 var centerA=twoTone||goldCase?"#F7E3AC":metalA,centerB=twoTone||goldCase?"#D6B46A":metalB,centerC=twoTone||goldCase?"#8A6D33":metalC;
 var lightDial=/f1ede3|efe7d6/i.test(dial);
 var i,a,x,y,markers="",ticks="",rays="",links="",flutes="",bezNums="";
 /* sunburst dial rays */
 for(i=0;i<72;i++){a=i*Math.PI/36;rays+='<line x1="150" y1="230" x2="'+(150+Math.sin(a)*94).toFixed(1)+'" y2="'+(230-Math.cos(a)*94).toFixed(1)+'" stroke="'+(i%2?"rgba(255,255,255,.05)":"rgba(0,0,0,.14)")+'" stroke-width="2.4"/>';}
 /* minute track */
 for(i=0;i<60;i++){a=i*Math.PI/30;
  ticks+='<line x1="'+(150+Math.sin(a)*86).toFixed(1)+'" y1="'+(230-Math.cos(a)*86).toFixed(1)+'" x2="'+(150+Math.sin(a)*91).toFixed(1)+'" y2="'+(230-Math.cos(a)*91).toFixed(1)+'" stroke="'+(lightDial?"#5C4718":"#E8E2D2")+'" stroke-width="'+(i%5===0?1.8:.8)+'" opacity=".8"/>';}
 /* applied indices / diamond markers */
 for(i=0;i<12;i++){if(i===3&&style!=="chrono")continue;a=i*Math.PI/6;x=150+Math.sin(a)*72;y=230-Math.cos(a)*72;
  if(style==="datejust"){
   markers+='<g transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate(45)"><rect x="-6" y="-6" width="12" height="12" fill="url(#'+g+'gold)" stroke="#5C4718" stroke-width="1"/><rect x="-3.6" y="-3.6" width="7.2" height="7.2" fill="#FFFFFF"/><path d="M-3.6 0 L0 -3.6 L3.6 0 L0 3.6 Z" fill="#DFF4FF"/></g>';
  }else if(style==="diver"&&(i===6||i===9)){
   markers+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="7.5" fill="#F4F7E8" stroke="url(#'+g+'gold)" stroke-width="2.4"/>';
  }else if(style==="diver"&&i===0){
   markers+='<path d="M150 146 L161 166 L139 166 Z" fill="#F4F7E8" stroke="url(#'+g+'gold)" stroke-width="2.4" stroke-linejoin="round"/>';
  }else{
   markers+='<rect x="'+(x-3.4).toFixed(1)+'" y="'+(y-9).toFixed(1)+'" width="6.8" height="18" rx="1.6" fill="'+(style==="skeleton"?"url(#"+g+"gold)":"#F4F7E8")+'" stroke="#5C4718" stroke-width="1" transform="rotate('+(i*30)+' '+x.toFixed(1)+' '+y.toFixed(1)+')"/>';
  }}
 /* oyster / president bracelet links */
 function bracelet(top){
  var out="",row,yy,w,dir=top?-1:1,startY=top?128:332;
  for(row=0;row<6;row++){yy=startY+dir*row*21;w=86-row*3.4;
   var lx=150-w/2,cw=w*0.34,ow=(w-cw)/2,h=19;
   out+='<g>'+
   '<rect x="'+lx.toFixed(1)+'" y="'+(yy-(top?h:0)).toFixed(1)+'" width="'+ow.toFixed(1)+'" height="'+h+'" rx="6" fill="url(#'+g+'steel)" stroke="rgba(0,0,0,.45)"/>'+
   '<rect x="'+(lx+ow+cw).toFixed(1)+'" y="'+(yy-(top?h:0)).toFixed(1)+'" width="'+ow.toFixed(1)+'" height="'+h+'" rx="6" fill="url(#'+g+'steel)" stroke="rgba(0,0,0,.45)"/>'+
   '<rect x="'+(lx+ow).toFixed(1)+'" y="'+(yy-(top?h+1.5:-1.5)).toFixed(1)+'" width="'+cw.toFixed(1)+'" height="'+(h+3)+'" rx="7" fill="url(#'+g+'center)" stroke="rgba(0,0,0,.45)"/>'+
   '<line x1="'+(lx+4).toFixed(1)+'" y1="'+(yy-(top?h-3:-3)).toFixed(1)+'" x2="'+(lx+ow-4).toFixed(1)+'" y2="'+(yy-(top?h-3:-3)).toFixed(1)+'" stroke="rgba(255,255,255,.5)" stroke-width="1.2"/>'+
   '</g>';}
  return out;
 }
 links=bracelet(true)+bracelet(false);
 /* bezel variants */
 var bezel="";
 if(style==="datejust"){
  for(i=0;i<60;i++){a=i*Math.PI/30;flutes+='<line x1="'+(150+Math.sin(a)*99).toFixed(1)+'" y1="'+(230-Math.cos(a)*99).toFixed(1)+'" x2="'+(150+Math.sin(a)*111).toFixed(1)+'" y2="'+(230-Math.cos(a)*111).toFixed(1)+'" stroke="'+(i%2?"#8A6D33":"#FFE9B0")+'" stroke-width="2.6"/>';}
  bezel='<circle cx="150" cy="230" r="105" fill="none" stroke="url(#'+g+'gold)" stroke-width="15"/>'+flutes;
 }else if(style==="diver"){
  var bezCol=darkCase?"#101216":(/16202|1a24/i.test(dial)?"#0A2E4A":"#0B3D2E");
  for(i=0;i<12;i++){a=i*Math.PI/6;if(i===0)continue;x=150+Math.sin(a)*104;y=230-Math.cos(a)*104;
   bezNums+='<text x="'+x.toFixed(1)+'" y="'+(y+4).toFixed(1)+'" text-anchor="middle" fill="#F1EDE3" font-family="Manrope,sans-serif" font-weight="700" font-size="12">'+(i*5)+'</text>';}
  bezel='<circle cx="150" cy="230" r="105" fill="none" stroke="'+bezCol+'" stroke-width="16"/>'+
   '<circle cx="150" cy="230" r="105" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="16" stroke-dasharray="2 9"/>'+bezNums+
   '<path d="M150 118 L159 134 L141 134 Z" fill="#F1EDE3"/><circle cx="150" cy="128" r="3.4" fill="#BFE8D8"/>';
 }else{
  bezel='<circle cx="150" cy="230" r="105" fill="none" stroke="url(#'+g+'case)" stroke-width="15"/>'+
   '<circle cx="150" cy="230" r="105" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="15" stroke-dasharray="1.6 6"/>';
 }
 var isTb=!!(o&&(o.tourbillon||o.id==="aurum-tourbillon"||/tourbillon/i.test((o.specs&&o.specs.Movement)||"")));
 /* subdials / skeleton gears */
 var inner="";
 if(style==="chrono"){
  [[104,230],[196,230],[150,278]].forEach(function(c,idx){
   inner+='<circle cx="'+c[0]+'" cy="'+c[1]+'" r="25" fill="rgba(0,0,0,.55)" stroke="'+accent+'" stroke-width="1.6"/>';
   for(var k=0;k<12;k++){var aa=k*Math.PI/6;inner+='<line x1="'+(c[0]+Math.sin(aa)*20)+'" y1="'+(c[1]-Math.cos(aa)*20)+'" x2="'+(c[0]+Math.sin(aa)*23)+'" y2="'+(c[1]-Math.cos(aa)*23)+'" stroke="#E8E2D2" stroke-width="1"/>';}
   inner+='<line x1="'+c[0]+'" y1="'+c[1]+'" x2="'+c[0]+'" y2="'+(c[1]-17)+'" stroke="'+accent+'" stroke-width="2"><animateTransform attributeName="transform" type="rotate" from="0 '+c[0]+' '+c[1]+'" to="360 '+c[0]+' '+c[1]+'" dur="'+(60*(idx+1))+'s" repeatCount="indefinite"/></line><circle cx="'+c[0]+'" cy="'+c[1]+'" r="2.6" fill="'+accent+'"/>';
  });
 }else if(style==="skeleton"){
  inner=gear(112,268,30,12,accent,.95,14,false)+gear(190,198,22,10,"#8CEBFF",.8,9,true)+gear(198,284,16,9,accent,.75,7,false)+gear(104,186,15,10,"#C4C8D0",.7,11,true)+
   '<circle cx="150" cy="230" r="62" fill="none" stroke="'+accent+'" stroke-width="1.4" opacity=".55"/>';
 }
 if(isTb){
  inner+='<circle cx="150" cy="287" r="27" fill="#08090C" stroke="'+accent+'" stroke-width="2"/>'+
   '<g><circle cx="150" cy="287" r="20" fill="none" stroke="url(#'+g+'gold)" stroke-width="2.4"/>'+
   '<path d="M130 287 H170 M140 270 L160 304 M160 270 L140 304" stroke="'+accent+'" stroke-width="1.6"/>'+
   '<circle cx="150" cy="287" r="11" fill="none" stroke="#EBD29A" stroke-width="2"/>'+
   '<circle cx="150" cy="287" r="3" fill="#B3122E"/>'+
   '<animateTransform attributeName="transform" type="rotate" from="0 150 287" to="360 150 287" dur="60s" repeatCount="indefinite"/></g>'+
   '<path d="M124 280 L176 294" stroke="url(#'+g+'gold)" stroke-width="5" stroke-linecap="round"/>';
 }
 /* hands */
 var hourHand,minuteHand;
 if(style==="diver"){
  hourHand='<g transform="rotate(-52 150 230)"><rect x="146.5" y="196" width="7" height="42" fill="url(#'+g+'gold)"/><circle cx="150" cy="182" r="13" fill="none" stroke="url(#'+g+'gold)" stroke-width="5"/><path d="M150 169 L150 195 M139 188 L161 188" stroke="url(#'+g+'gold)" stroke-width="3.4"/></g>';
  minuteHand='<g transform="rotate(52 150 230)"><path d="M150 146 L156 162 L153 238 L147 238 L144 162 Z" fill="url(#'+g+'gold)" stroke="#5C4718"/><path d="M150 156 L152.6 166 L151.4 230 L148.6 230 L147.4 166 Z" fill="#F4F7E8"/></g>';
 }else{
  hourHand='<g transform="rotate(-52 150 230)"><path d="M150 170 L156 184 L153.5 238 L146.5 238 L144 184 Z" fill="url(#'+g+'gold)" stroke="#5C4718" stroke-width="1.2"/><path d="M150 170 L150 238 L146.5 238 L144 184 Z" fill="#FFF3D0" opacity=".8"/></g>';
  minuteHand='<g transform="rotate(52 150 230)"><path d="M150 144 L155.5 160 L153 238 L147 238 L144.5 160 Z" fill="url(#'+g+'gold)" stroke="#5C4718" stroke-width="1.2"/><path d="M150 144 L150 238 L147 238 L144.5 160 Z" fill="#FFF3D0" opacity=".8"/></g>';
 }
 var dateWin=style==="chrono"?"":'<rect x="202" y="217" width="32" height="26" rx="3" fill="#F7F3E8" stroke="#8A6D33" stroke-width="1.6"/><text x="218" y="237" text-anchor="middle" fill="#111" font-family="Manrope,sans-serif" font-weight="800" font-size="17">24</text>';
 var modelLine=isTb?"TOURBILLON · VX-100":style==="diver"?"ABYSS · 300m":style==="chrono"?"CHRONOGRAPH":style==="skeleton"?"SKELETON · 214 PARTS":"DIAMOND INDICES";
 return '<svg class="watch-svg" viewBox="0 0 300 470" role="img" aria-label="VÉRAX watch" xmlns="http://www.w3.org/2000/svg">'+
 '<defs>'+
 '<linearGradient id="'+g+'case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+metalA+'"/><stop offset=".38" stop-color="'+metalB+'"/><stop offset=".62" stop-color="'+metalC+'"/><stop offset="1" stop-color="'+metalB+'"/></linearGradient>'+
 '<linearGradient id="'+g+'steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+metalC+'"/><stop offset=".3" stop-color="'+metalA+'"/><stop offset=".55" stop-color="'+metalB+'"/><stop offset="1" stop-color="'+metalC+'"/></linearGradient>'+
 '<linearGradient id="'+g+'center" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+centerC+'"/><stop offset=".32" stop-color="'+centerA+'"/><stop offset=".58" stop-color="'+centerB+'"/><stop offset="1" stop-color="'+centerC+'"/></linearGradient>'+
 '<linearGradient id="'+g+'gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3D0"/><stop offset=".4" stop-color="#D6B46A"/><stop offset=".7" stop-color="#8A6D33"/><stop offset="1" stop-color="#EBD29A"/></linearGradient>'+
 '<radialGradient id="'+g+'d" cx=".38" cy=".3" r="1"><stop offset="0" stop-color="'+dial+'"/><stop offset=".68" stop-color="'+dial+'"/><stop offset="1" stop-color="'+(lightDial?"#C9BBA0":"#000")+'"/></radialGradient>'+
 '<radialGradient id="'+g+'glass" cx=".32" cy=".24" r="1"><stop offset="0" stop-color="rgba(255,255,255,.20)"/><stop offset=".45" stop-color="rgba(255,255,255,.03)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/></radialGradient></defs>'+
 '<ellipse cx="150" cy="452" rx="86" ry="12" fill="rgba(0,0,0,.55)"/>'+
 links+
 /* lugs + crown */
 '<path d="M104 148 L122 118 L136 132 L122 158 Z" fill="url(#'+g+'case)"/><path d="M196 148 L178 118 L164 132 L178 158 Z" fill="url(#'+g+'case)"/>'+
 '<path d="M104 312 L122 342 L136 328 L122 302 Z" fill="url(#'+g+'case)"/><path d="M196 312 L178 342 L164 328 L178 302 Z" fill="url(#'+g+'case)"/>'+
 '<rect x="258" y="215" width="19" height="30" rx="5" fill="url(#'+g+'gold)" stroke="rgba(0,0,0,.45)"/><path d="M263 217 V243 M268 217 V243 M273 217 V243" stroke="#5C4718" stroke-width="2"/>'+
 '<circle cx="150" cy="230" r="113" fill="url(#'+g+'case)"/>'+
 bezel+
 '<circle cx="150" cy="230" r="96" fill="url(#'+g+'d)"/>'+
 '<g clip-path="url(#'+g+'clip)"><clipPath id="'+g+'clip"><circle cx="150" cy="230" r="96"/></clipPath>'+rays+
 '<ellipse cx="104" cy="168" rx="72" ry="42" fill="rgba(255,255,255,.08)" transform="rotate(-30 104 168)"/></g>'+
 '<circle cx="150" cy="230" r="93" fill="none" stroke="rgba(214,180,106,.35)" stroke-width="1.2"/>'+ticks+inner+markers+dateWin+
 '<text x="150" y="182" text-anchor="middle" fill="'+(lightDial?"#3A2C12":"#F1EDE3")+'" font-family="Cormorant Garamond,serif" font-weight="600" font-size="19" letter-spacing="5">VÉRAX</text>'+
 '<text x="150" y="197" text-anchor="middle" fill="'+accent+'" font-family="Manrope,sans-serif" font-size="7" letter-spacing="3">GENÈVE</text>'+
 '<text x="150" y="284" text-anchor="middle" fill="'+accent+'" font-family="Manrope,sans-serif" font-size="8.5" letter-spacing="2.4">'+modelLine+'</text>'+
 '<text x="150" y="297" text-anchor="middle" fill="'+(lightDial?"#6B5A38":"#A79F8E")+'" font-family="Manrope,sans-serif" font-size="6.5" letter-spacing="2.4">AUTOMATIC · CHRONOMETER</text>'+
 hourHand+minuteHand+
 '<g><line x1="150" y1="256" x2="150" y2="152" stroke="'+accent+'" stroke-width="2"/><circle cx="150" cy="176" r="5" fill="none" stroke="'+accent+'" stroke-width="2.6"/><circle cx="150" cy="250" r="4.4" fill="url(#'+g+'gold)" stroke="#5C4718"/><animateTransform attributeName="transform" type="rotate" from="0 150 230" to="360 150 230" dur="60s" repeatCount="indefinite"/></g>'+
 '<circle cx="150" cy="230" r="6.5" fill="url(#'+g+'gold)" stroke="rgba(0,0,0,.4)"/>'+
 '<circle cx="150" cy="230" r="96" fill="url(#'+g+'glass)"/>'+
 (style==="chrono"?"":'<ellipse cx="218" cy="230" rx="21" ry="17" fill="rgba(190,240,255,.16)" stroke="rgba(190,240,255,.65)" stroke-width="1.6"/><ellipse cx="211" cy="222" rx="8" ry="4.4" fill="#fff" opacity=".35" transform="rotate(-24 211 222)"/>')+
 '<polygon points="92,318 198,130 222,130 120,330" fill="rgba(255,255,255,.07)"/>'+
 (o.engraving?'<text x="150" y="448" text-anchor="middle" fill="'+accent+'" font-family="Cormorant Garamond,serif" font-style="italic" font-size="15">'+o.engraving+'</text>':"")+
 '</svg>';
};
function renderWatches(scope){
 $$("[data-watch]",scope).forEach(function(el){
  if(el.dataset.done)return;el.dataset.done="1";
  var p=el.dataset.product?window.veraxProduct(el.dataset.product):null;
  var opts=p||{dial:el.dataset.dial,caseTone:el.dataset.case,strap:el.dataset.strap,accent:el.dataset.accent};
  /* SVG paints instantly; real 3D (watch3d.js) replaces it when ready.
     Cards get a shared-renderer 3D snapshot + live 3D on hover;
     large stage watches get a live drag/auto-rotate viewer. */
  el.innerHTML=window.veraxWatchSVG(opts);
  if(!window.Verax3D)return;
  var inCard=!!el.closest(".product-card,.coll-card");
  if(inCard){
   var snapIt=function(){window.Verax3D.snapshot(opts).then(function(url){
    el.classList.add("watch3d");
    el.innerHTML='<img class="watch3d-snap" alt="VÉRAX 3D watch" src="'+url+'">';
    /* no live renderer on card hover: the hover preview already shows
       the live 3D model; a second WebGL context per hover stuttered */   }).catch(function(){/* keep SVG */});};
   if("IntersectionObserver" in window){
    var ioS=new IntersectionObserver(function(es){
     if(es[0].isIntersecting){ioS.disconnect();snapIt();}
    },{rootMargin:"350px"});
    ioS.observe(el);
   }else snapIt();
  }else{
   /* live viewer, mounted lazily as it nears the viewport */
   var mountLive=function(){
    window.Verax3D.mount(el,opts,{autoRotate:true,drag:true}).catch(function(){/* keep SVG */});
   };
   if("IntersectionObserver" in window){
    var io3=new IntersectionObserver(function(es){
     if(es[0].isIntersecting){io3.disconnect();mountLive();}
    },{rootMargin:"500px"});
    io3.observe(el);
   }else mountLive();
  }
 });
}
window.veraxRenderWatches=renderWatches;

/* material / movement derived from the real spec text */
window.veraxMaterial=function(p){var c=((p.specs&&p.specs.Case)||"").toLowerCase();
 if(c.indexOf("ceramic")>-1)return "Ceramic";
 if(c.indexOf("gold")>-1)return "Champagne Gold";
 if(c.indexOf("titanium")>-1)return "Titanium";
 if(c.indexOf("steel")>-1)return "Steel";
 return "Other"};
window.veraxMovementType=function(p){var m=((p.specs&&p.specs.Movement)||"").toLowerCase();
 if(m.indexOf("tourbillon")>-1)return "Tourbillon";
 if(m.indexOf("chrono")>-1)return "Chronograph";
 if(m.indexOf("skeleton")>-1)return "Skeleton";
 if(m.indexOf("gmt")>-1)return "GMT";
 if(m.indexOf("moonphase")>-1)return "Moonphase";
 if(m.indexOf("hand-wound")>-1)return "Hand-Wound";
 return "Automatic"};

/* ---------------- product card ---------------- */
window.veraxCard=function(p){
 return '<article class="product-card" data-tilt>'+
 (p.badge?'<span class="badge'+(p.badge.indexOf("Limited")>-1?" ice-b":"")+'">'+p.badge+'</span>':"")+
 '<button class="wish-btn" data-wish="'+p.id+'" aria-label="Add to wishlist">♡</button>'+
 '<a href="product.html?id='+p.id+'"><div class="product-media" data-watch data-product="'+p.id+'"></div></a>'+
 '<div class="product-info"><div class="coll">'+window.veraxCollectionName(p.collection)+'</div>'+
 '<h3><a href="product.html?id='+p.id+'">'+p.name+'</a></h3><div class="ref">REF '+p.ref+'</div>'+
 (p.rating>0?'<div class="stars">'+"★★★★★".slice(0,Math.round(p.rating))+' <span class="muted" style="letter-spacing:0">('+p.reviews+')</span></div>':'<div class="muted" style="font-size:12.5px;margin:4px 0">No reviews yet</div>')+
 '<div class="price">'+(p.oldPrice?'<s>'+money(p.oldPrice)+'</s>':"")+money(p.price)+'</div>'+
 '<div class="product-actions"><button class="btn small buy-now-btn" data-buy-now="'+p.id+'">Buy Now</button>'+
 '<button class="btn small ghost" data-add-cart="'+p.id+'">Add to Cart</button>'+
 '<button class="btn small ghost" data-quick="'+p.id+'">Quick View</button></div>'+
 '<button class="compare-btn" data-compare="'+p.id+'" type="button" aria-pressed="false">+ Compare</button></div></article>';
};

/* ---------------- cart + wishlist state ---------------- */
function load(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var cart=load("verax_cart",[]),wish=load("verax_wishlist",[]);
window.veraxCart={
 items:function(){return cart},
 count:function(){return cart.reduce(function(s,i){return s+i.qty},0)},
 total:function(){return cart.reduce(function(s,i){return s+i.qty*i.price},0)},
 add:function(item){var f=cart.filter(function(i){return i.key===item.key})[0];
  if(f)f.qty+=item.qty||1;else cart.push({key:item.key,id:item.id||"",name:item.name,ref:item.ref||"",price:item.price,qty:item.qty||1,meta:item.meta||"",engraving:item.engraving||"",markerStyle:item.markerStyle||"",casebackStyle:item.casebackStyle||"",dial:item.dial,caseTone:item.caseTone,strap:item.strap,accent:item.accent});
  save("verax_cart",cart);syncCartUI();},
 setQty:function(key,q){cart.forEach(function(i){if(i.key===key)i.qty=Math.max(1,q)});save("verax_cart",cart);syncCartUI()},
 remove:function(key){cart=cart.filter(function(i){return i.key!==key});save("verax_cart",cart);syncCartUI()},
 clear:function(){cart=[];save("verax_cart",cart);syncCartUI()}
};
window.veraxWish={
 has:function(id){return wish.indexOf(id)>-1},
 toggle:function(id){var i=wish.indexOf(id);if(i>-1)wish.splice(i,1);else wish.push(id);save("verax_wishlist",wish);syncWishUI();return i===-1},
 items:function(){return wish}
};
function syncWishUI(){$$("[data-wish]").forEach(function(b){var on=window.veraxWish.has(b.dataset.wish);b.classList.toggle("on",on);b.textContent=on?"♥":"♡"})}

/* ---------------- compare (2-3 real references, specs table) ---------------- */
var compare=load("verax_compare",[]).filter(function(id){
 return VERAX_DATA.products.some(function(p){return p.id===id})}).slice(0,3);
window.veraxCompare={
 items:function(){return compare.slice()},
 has:function(id){return compare.indexOf(id)>-1},
 toggle:function(id){
  var i=compare.indexOf(id);
  if(i>-1)compare.splice(i,1);
  else{if(compare.length>=3)return "full";compare.push(id)}
  save("verax_compare",compare);syncCompareUI();return i===-1},
 clear:function(){compare=[];save("verax_compare",compare);syncCompareUI()}
};
var cmpTray=document.createElement("div");cmpTray.className="compare-tray";
cmpTray.setAttribute("role","region");cmpTray.setAttribute("aria-label","Compare watches");
document.body.appendChild(cmpTray);
var cmpModal=document.createElement("div");cmpModal.className="compare-modal";
cmpModal.setAttribute("role","dialog");cmpModal.setAttribute("aria-modal","true");
cmpModal.setAttribute("aria-label","Watch comparison");cmpModal.style.display="none";
document.body.appendChild(cmpModal);
function syncCompareUI(){
 $$("[data-compare]").forEach(function(b){
  var on=window.veraxCompare.has(b.dataset.compare);
  b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");
  b.textContent=on?"\u2713 In Compare":"+ Compare"});
 if(!compare.length){cmpTray.classList.remove("show");cmpTray.innerHTML="";return}
 var names=compare.map(function(id){return window.veraxProduct(id).name}).join(" \u00b7 ");
 cmpTray.innerHTML='<span class="compare-names">Compare: <b>'+window.veraxEsc(names)+'</b> ('+compare.length+'/3)</span>'+
  '<button class="btn small" data-cmp-open type="button" '+(compare.length<2?"disabled":"")+'>Compare Now</button>'+
  '<button class="btn small ghost" data-cmp-clear type="button">Clear</button>';
 cmpTray.classList.add("show");
}
function openCompare(){
 if(compare.length<2)return;
 var ps=compare.map(function(id){return window.veraxProduct(id)});
 function row(label,fn){return "<tr><th>"+label+"</th>"+ps.map(function(p){
  return "<td>"+window.veraxEsc(fn(p))+"</td>"}).join("")+"</tr>"}
 cmpModal.innerHTML='<div class="compare-box"><button class="x-btn compare-x" data-cmp-close aria-label="Close comparison">\u2715</button>'+
  '<span class="eyebrow">Side by Side</span><h2 class="serif compare-title">Compare <em>references</em></h2>'+
  '<div class="compare-scroll"><table class="compare-table"><thead><tr><th></th>'+
  ps.map(function(p){return '<th><a href="product.html?id='+p.id+'">'+window.veraxEsc(p.name)+'</a><div class="ref">REF '+window.veraxEsc(p.ref)+'</div></th>'}).join("")+
  "</tr></thead><tbody>"+
  row("Price",function(p){return money(p.price)})+
  row("Collection",function(p){return window.veraxCollectionName(p.collection)})+
  row("Availability",function(p){return p.stock>0?(p.stock<=3?"Only "+p.stock+" remaining":"In stock ("+p.stock+")"):"Out of stock"})+
  row("Case",function(p){return (p.specs&&p.specs.Case)||"\u2014"})+
  row("Material",function(p){return window.veraxMaterial(p)})+
  row("Movement",function(p){return (p.specs&&p.specs.Movement)||"\u2014"})+
  row("Power Reserve",function(p){return (p.specs&&p.specs.Reserve)||"\u2014"})+
  row("Frequency",function(p){return (p.specs&&p.specs.Frequency)||"\u2014"})+
  row("Crystal",function(p){return (p.specs&&p.specs.Crystal)||"\u2014"})+
  row("Water Resistance",function(p){return (p.specs&&p.specs.Water)||"\u2014"})+
  '<tr><th></th>'+ps.map(function(p){
   return '<td><button class="btn small buy-now-btn" data-buy-now="'+p.id+'" type="button">Buy Now</button></td>'}).join("")+"</tr>"+
  "</tbody></table></div></div>";
 cmpModal.style.display="flex";
 var x=cmpModal.querySelector("[data-cmp-close]");if(x)x.focus();
}
function closeCompare(){cmpModal.style.display="none"}
cmpTray.addEventListener("click",function(e){
 if(e.target.closest("[data-cmp-open]"))openCompare();
 if(e.target.closest("[data-cmp-clear]"))window.veraxCompare.clear();
});
cmpModal.addEventListener("click",function(e){
 if(e.target===cmpModal||e.target.closest("[data-cmp-close]"))closeCompare();
});
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeCompare()});

/* ---------------- injected UI: toast, drawer, search, quick view ---------------- */
var toastEl=document.createElement("div");toastEl.className="toast";document.body.appendChild(toastEl);
window.veraxEsc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var toastT;window.veraxToast=function(html){/* escape everything, allow only <b> */toastEl.innerHTML=window.veraxEsc(html).replace(/&lt;(\/?)b&gt;/g,"<$1b>");toastEl.classList.add("show");clearTimeout(toastT);toastT=setTimeout(function(){toastEl.classList.remove("show")},3600)};

var scrim=document.createElement("div");scrim.className="scrim";document.body.appendChild(scrim);
var drawer=document.createElement("aside");drawer.className="drawer";drawer.setAttribute("aria-label","Shopping cart");
drawer.innerHTML='<div class="drawer-head"><h3>Your Cart</h3><button class="x-btn" data-close aria-label="Close cart">✕</button></div><div class="drawer-body" id="drawerBody"></div><div class="drawer-foot" id="drawerFoot"></div>';
document.body.appendChild(drawer);
function openDrawer(){drawer.classList.add("open");scrim.classList.add("open")}
function closeAll(){drawer.classList.remove("open");scrim.classList.remove("open");searchOv.classList.remove("open");qv.classList.remove("open");disposeQV()}
window.veraxOpenCart=openDrawer;
scrim.addEventListener("click",closeAll);
drawer.addEventListener("click",function(e){if(e.target.closest("[data-close]"))closeAll()});
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeAll()});

function syncCartUI(){
 $$(".cart-count").forEach(function(el){el.textContent=window.veraxCart.count()});
 var body=$("#drawerBody"),foot=$("#drawerFoot");if(!body)return;
 if(!cart.length){body.innerHTML='<div class="empty"><h3>Your cart is empty</h3><p>Time, however, is not. Explore the collections.</p><br><a class="btn small" href="collections.html">Explore Collections</a></div>';foot.innerHTML="";return}
 body.innerHTML=cart.map(function(i){
  return '<div class="cart-line"><div class="thumb">'+window.veraxWatchSVG(i)+'</div><div style="flex:1"><h4>'+window.veraxEsc(i.name)+'</h4><div class="meta">'+(i.ref?"REF "+window.veraxEsc(i.ref)+" · ":"")+window.veraxEsc(i.meta)+'</div>'+
  '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><span class="qty"><button data-dec="'+window.veraxEsc(i.key)+'">−</button><span>'+i.qty+'</span><button data-inc="'+window.veraxEsc(i.key)+'">+</button></span><b class="gold">'+money(i.price*i.qty)+'</b></div>'+
  '<button class="icon-btn danger" data-remove="'+window.veraxEsc(i.key)+'" style="margin-top:10px">Remove</button></div></div>';
 }).join("");
 foot.innerHTML='<div class="summary-row"><span>Subtotal</span><span>'+money(window.veraxCart.total())+'</span></div>'+
 '<p class="muted" style="font-size:12.5px;margin:6px 0 18px">Complimentary insured delivery worldwide. Duties calculated at checkout.</p>'+
 '<a class="btn block" href="checkout.html">Proceed to Checkout</a><br><a class="btn ghost block" href="cart.html">View Full Cart</a>';
 $$("[data-inc]",body).forEach(function(b){b.onclick=function(){var i=cart.filter(function(x){return x.key===b.dataset.inc})[0];window.veraxCart.setQty(i.key,i.qty+1);document.dispatchEvent(new CustomEvent("verax:cart"))}});
 $$("[data-dec]",body).forEach(function(b){b.onclick=function(){var i=cart.filter(function(x){return x.key===b.dataset.dec})[0];window.veraxCart.setQty(i.key,i.qty-1);document.dispatchEvent(new CustomEvent("verax:cart"))}});
 $$("[data-remove]",body).forEach(function(b){b.onclick=function(){window.veraxCart.remove(b.dataset.remove);document.dispatchEvent(new CustomEvent("verax:cart"))}});
}
window.veraxSyncCart=syncCartUI;

var searchOv=document.createElement("div");searchOv.className="search-overlay";
searchOv.innerHTML='<div class="search-inner"><div style="display:flex;justify-content:space-between;align-items:center"><span class="eyebrow">Search VÉRAX</span><button class="x-btn" data-close aria-label="Close search">✕</button></div>'+
'<input class="search-input" id="searchInput" placeholder="Obsidian, skeleton, tourbillon…"><div class="search-results" id="searchResults"></div></div>';
document.body.appendChild(searchOv);
function renderSearch(q){
 q=(q||"").toLowerCase();
 var hits=VERAX_DATA.products.filter(function(p){return !q||(p.name+" "+p.ref+" "+p.collection+" "+p.desc).toLowerCase().indexOf(q)>-1});
 $("#searchResults").innerHTML=hits.length?hits.map(function(p){
  return '<a class="search-hit" href="product.html?id='+p.id+'"><span><span class="serif" style="font-size:24px">'+p.name+'</span><br><span class="mono muted">REF '+p.ref+' · '+window.veraxCollectionName(p.collection).toUpperCase()+'</span></span><b class="gold">'+money(p.price)+'</b></a>';
 }).join(""):'<div class="empty"><h3>No references found</h3><p>Try “obsidian”, “skeleton” or “tourbillon”.</p></div>';
}
searchOv.addEventListener("click",function(e){if(e.target.closest("[data-close]"))closeAll()});
$("#searchInput").addEventListener("input",function(){renderSearch(this.value)});
window.veraxOpenSearch=function(){searchOv.classList.add("open");renderSearch("");setTimeout(function(){$("#searchInput").focus()},80)};

var qv=document.createElement("div");qv.className="modal qv-modal";
qv.innerHTML='<div class="modal-box qv-box"><button class="x-btn" data-close aria-label="Close quick view">✕</button><div id="qvBody"></div></div>';
document.body.appendChild(qv);
qv.addEventListener("click",function(e){if(e.target.closest("[data-close]")||e.target===qv)closeAll()});

/* quick view: full 3D viewer (watch3d.js) + specifications.
   SVG paints instantly; the real 3D model replaces it when
   Three.js is ready. Controller is disposed on close so no
   WebGL contexts leak between products. */
var qvCtrl=null,qvSpin=null,qvToken=0;
function disposeQV(){
 qvToken++;
 if(qvSpin){clearInterval(qvSpin);qvSpin=null}
 if(qvCtrl){try{qvCtrl.dispose()}catch(e){}qvCtrl=null}
}
function ensureWatch3D(){
 if(window.Verax3D)return Promise.resolve(true);
 return new Promise(function(res){
  var sc=document.createElement("script");sc.src="watch3d.js";
  sc.onload=function(){res(!!window.Verax3D)};
  sc.onerror=function(){res(false)};
  document.head.appendChild(sc);
 });
}
function qvSpecs(p){
 var sp=p.specs||{};
 var dials={obsidian:"Black sunburst, applied indices",chronograph:"Sunburst, triple subdial register",
  skeleton:"Openworked, exposed gear train",titanium:"Deep sunburst, luminous indices",
  heritage:"Warm ivory lacquer, gilt markers",limited:"Black lacquer, hand-finished"};
 var straps={obsidian:"President bracelet, black ceramic",chronograph:"Oyster bracelet, brushed steel",
  skeleton:"Alligator leather, hand-stitched",titanium:"Oyster bracelet, grade-5 titanium",
  heritage:"Calf leather, hand-stitched",limited:"Alligator leather, hand-stitched"};
 var rows=[
  ["Case",sp.Case],["Dial",dials[p.collection]||"Sunburst, applied indices"],
  ["Movement",sp.Movement],["Crystal",sp.Crystal],
  ["Water Resistance",sp.Water],["Power Reserve",sp.Reserve],
  ["Frequency",sp.Frequency],["Strap",straps[p.collection]||"President bracelet"],
  ["Warranty","5-year international"]
 ];
 return rows.filter(function(r){return r[1]}).map(function(r){
  return '<div><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>'}).join("");
}
window.veraxQuickView=function(id){
 var p=window.veraxProduct(id);
 disposeQV();var token=qvToken;
 $("#qvBody").innerHTML=
 '<div class="qv-grid">'+
  '<div class="qv-viewer" id="qvViewer">'+
   '<span class="qv-badge">360° · 3D</span>'+
   '<div class="qv-stage" id="qvStage">'+window.veraxWatchSVG(p)+'</div>'+
   '<div class="qv-controls">'+
    '<button class="icon-btn" id="qvExplode" type="button" aria-pressed="false">Exploded View</button>'+
    '<button class="icon-btn" id="qvReset" type="button">Reset View</button>'+
   '</div>'+
   '<p class="qv-hint">Drag to rotate · Scroll to zoom</p>'+
  '</div>'+
  '<div class="qv-info">'+
   '<span class="eyebrow">'+window.veraxCollectionName(p.collection)+'</span>'+
   '<h2>'+p.name+'</h2>'+
   '<div class="mono muted">REF '+p.ref+'</div>'+
   (p.rating>0?'<div class="stars" style="margin:12px 0">'+"★★★★★".slice(0,Math.round(p.rating))+' <span class="muted">('+p.reviews+' reviews)</span></div>':'<div class="muted" style="margin:12px 0">No reviews yet</div>')+
   '<p class="muted">'+p.desc+'</p>'+
   '<div class="price qv-price">'+(p.oldPrice?'<s>'+money(p.oldPrice)+'</s>':"")+money(p.price)+'</div>'+
   '<p style="margin-bottom:20px"><span class="pill '+(p.stock>5?"green":"red")+'">'+(p.stock>5?"In Stock":"Only "+p.stock+" Remaining")+'</span></p>'+
   '<h3 class="qv-spec-title">Specifications</h3>'+
   '<dl class="spec-list qv-specs">'+qvSpecs(p)+'</dl>'+
   '<div class="qv-actions"><button class="btn small buy-now-btn" data-buy-now="'+p.id+'">Buy Now</button>'+
   '<button class="btn small ghost" data-add-cart="'+p.id+'">Add to Cart</button>'+
   '<a class="btn small ghost" href="product.html?id='+p.id+'">Full Details</a></div>'+
  '</div>'+
 '</div>';
 qv.classList.add("open");bindDynamic($("#qvBody"));
 var stage=$("#qvStage"),explodeBtn=$("#qvExplode"),exploded=false;
 explodeBtn.addEventListener("click",function(){
  exploded=!exploded;
  explodeBtn.setAttribute("aria-pressed",exploded?"true":"false");
  explodeBtn.textContent=exploded?"Assemble":"Exploded View";
  explodeBtn.classList.toggle("on",exploded);
  if(qvCtrl){qvCtrl.setExplode(exploded);qvCtrl.setZoom(exploded?0.72:1)}
 });
 $("#qvReset").addEventListener("click",function(){
  exploded=false;explodeBtn.setAttribute("aria-pressed","false");
  explodeBtn.textContent="Exploded View";explodeBtn.classList.remove("on");
  if(qvCtrl){qvCtrl.setExplode(false);qvCtrl.rotateTo(-18,4);qvCtrl.setZoom(1)}
 });
 ensureWatch3D().then(function(ok){
  if(!ok||token!==qvToken||!qv.classList.contains("open"))return;
  return window.Verax3D.mount(stage,
   {dial:p.dial,caseTone:p.caseTone,strap:p.strap,accent:p.accent,collection:p.collection},
   {autoRotate:true,drag:true,wheelZoom:true,camZ:9.4,scale:1.05,rotY:-18,rotX:4});
 }).then(function(c){
  if(!c)return;
  if(token!==qvToken||!qv.classList.contains("open")){c.dispose();return}
  qvCtrl=c;if(exploded)c.setExplode(true);
  /* gentle showcase spin until the visitor grabs the watch;
     watch3d's own auto-rotate resumes after idle */
  var ang=-18,tilt=4,holdUntil=0;
  stage.addEventListener("pointerdown",function(){holdUntil=Date.now()+3500});
  stage.addEventListener("wheel",function(){holdUntil=Date.now()+3500},{passive:true});
  qvSpin=setInterval(function(){
   if(!qvCtrl||Date.now()<holdUntil)return;
   ang+=0.55;if(ang>180)ang-=360;
   qvCtrl.rotateTo(ang,tilt);
  },50);
 }).catch(function(){/* SVG fallback stays */});
};

/* ---------------- hover preview: 3D + specifications ----------------
   Cursor kisi collection/product card par le jao (click nahi) to
   card ke side par bara floating box khulta hai: left mein ghumta
   hua real 3D model (watch3d.js), right mein saari specifications.
   Cursor hatate hi box band, 3D dispose. Touch par nahi chalta. */
var hp=document.createElement("div");
hp.className="hover-preview";hp.setAttribute("aria-hidden","true");
document.body.appendChild(hp);
var hpCard=null,hpPending=null,hpTimer=null,hpCtrl=null,hpSpin=null,hpToken=0;
var hpReduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function hpProduct(card){
 var w=card.querySelector("[data-watch][data-product]");
 if(w)return window.veraxProduct(w.dataset.product);
 var q=card.querySelector("[data-quick]");
 if(q)return window.veraxProduct(q.dataset.quick);
 var href=card.getAttribute&&card.getAttribute("href")||"";
 var m=href.match(/[?&]c=([^&]+)/);
 if(m){var list=VERAX_DATA.products.filter(function(p){return p.collection===decodeURIComponent(m[1])});
  if(list.length)return list[0]}
 return null;
}
function hpDispose(){
 hpToken++;
 if(hpSpin){clearInterval(hpSpin);hpSpin=null}
 if(hpCtrl){try{hpCtrl.dispose()}catch(e){}hpCtrl=null}
}
function hideHover(){
 if(hpTimer){clearTimeout(hpTimer);hpTimer=null}
 hpPending=null;hpCard=null;hpDispose();
 hp.classList.remove("show");
}
function hpPlace(card){
 var r=card.getBoundingClientRect(),W=hp.offsetWidth,H=hp.offsetHeight;
 var vw=window.innerWidth,vh=window.innerHeight,gap=18;
 var left,flip=false;
 if(r.right+gap+W<=vw-12)left=r.right+gap;
 else if(r.left-gap-W>=12){left=r.left-gap-W;flip=true}
 else left=Math.max(12,Math.min(r.right-W,vw-W-12));
 var top=Math.max(12,Math.min(r.top,vh-H-12));
 hp.style.left=left+"px";hp.style.top=top+"px";
 hp.classList.toggle("flip",flip);
}
function showHover(card){
 var p=hpProduct(card);if(!p)return;
 if(qv.classList.contains("open")||drawer.classList.contains("open")||searchOv.classList.contains("open"))return;
 hpCard=card;hpDispose();var token=hpToken;
 hp.innerHTML=
 '<span class="hp-arrow"></span>'+
 '<div class="hp-grid">'+
  '<div class="hp-viewer"><span class="qv-badge">360° · 3D</span>'+
   '<div class="hp-stage" id="hpStage">'+window.veraxWatchSVG(p)+'</div>'+
   '<p class="hp-hint">Live 3D · Click card for full view</p></div>'+
  '<div class="hp-info">'+
   '<span class="eyebrow">'+window.veraxCollectionName(p.collection)+'</span>'+
   '<h3>'+p.name+'</h3>'+
   '<div class="mono muted">REF '+p.ref+'</div>'+
   (p.rating>0?'<div class="stars" style="margin:10px 0">'+"★★★★★".slice(0,Math.round(p.rating))+' <span class="muted">('+p.reviews+' reviews)</span></div>':'<div class="muted" style="margin:10px 0">No reviews yet</div>')+
   '<p class="muted hp-desc">'+p.desc+'</p>'+
   '<div class="price hp-price">'+(p.oldPrice?'<s>'+money(p.oldPrice)+'</s>':"")+money(p.price)+
   ' <span class="pill '+(p.stock>5?"green":"red")+'">'+(p.stock>5?"In Stock":"Only "+p.stock+" Remaining")+'</span></div>'+
   '<h4 class="qv-spec-title">Specifications</h4>'+
   '<dl class="spec-list hp-specs">'+qvSpecs(p)+'</dl>'+
  '</div>'+
 '</div>';
 hp.classList.add("show");
 hpPlace(card);
 var stage=$("#hpStage",hp);
 /* cached 3D snapshot paints instantly, live model replaces it */
 if(window.Verax3D)window.Verax3D.snapshot({dial:p.dial,caseTone:p.caseTone,strap:p.strap,accent:p.accent,collection:p.collection}).then(function(url){
  if(token===hpToken&&hpCard===card&&!hpCtrl)stage.innerHTML='<img class="hp-snap" alt="VÉRAX 3D watch" src="'+url+'">';
 }).catch(function(){});
 ensureWatch3D().then(function(ok){
  if(!ok||token!==hpToken||hpCard!==card)return null;
  return window.Verax3D.mount(stage,
   {dial:p.dial,caseTone:p.caseTone,strap:p.strap,accent:p.accent,collection:p.collection},
   {autoRotate:false,drag:false,interactive:false,camZ:9.4,scale:1.05,rotY:-18,rotX:4});
 }).then(function(c){
  if(!c)return;
  if(token!==hpToken||hpCard!==card){c.dispose();return}
  hpCtrl=c;
  if(hpReduced)return;
  var ang=-18;
  hpSpin=setInterval(function(){
   if(!hpCtrl)return;
   ang+=0.7;if(ang>180)ang-=360;
   hpCtrl.rotateTo(ang,4);
  },50);
 }).catch(function(){/* SVG fallback stays */});
}
/* warm the 3D engine at idle only. Snapshots are NOT preloaded for
   every product: building/rendering ~20 watches up front blocked the
   main thread and made the whole page stutter. Card snapshots are
   lazy (near viewport) and already cache the exact watch its hover
   preview shows, so hover stays instant without the preload cost. */
(function warmHover(){
 var run=function(){ensureWatch3D().then(function(ok){
  if(ok&&window.Verax3D&&window.Verax3D.ready)window.Verax3D.ready().catch(function(){});
 }).catch(function(){})};
 if("requestIdleCallback" in window)requestIdleCallback(run,{timeout:4000});
 else setTimeout(run,2500);
})();
if(window.matchMedia("(hover:hover) and (pointer:fine)").matches){
 document.addEventListener("mouseover",function(e){
  var card=e.target.closest?e.target.closest(".product-card,.coll-card"):null;
  if(!card||card===hpCard||card===hpPending)return;
  if(hpCard)hideHover();
  hpPending=card;
  if(hpTimer)clearTimeout(hpTimer);
  hpTimer=setTimeout(function(){
   hpTimer=null;
   if(hpPending===card){hpPending=null;showHover(card)}
  },30);
 });
 document.addEventListener("mouseout",function(e){
  var card=e.target.closest?e.target.closest(".product-card,.coll-card"):null;
  if(!card)return;
  if(e.relatedTarget&&card.contains(e.relatedTarget))return;
  if(card===hpPending){hpPending=null;if(hpTimer){clearTimeout(hpTimer);hpTimer=null}}
  if(card===hpCard)hideHover();
 });
 window.addEventListener("scroll",function(){if(hpCard||hpPending)hideHover()},{passive:true});
 window.addEventListener("resize",function(){if(hpCard||hpPending)hideHover()});
 document.addEventListener("click",function(){if(hpCard||hpPending)hideHover()},true);
 document.addEventListener("keydown",function(e){if(e.key==="Escape")hideHover()});
}


/* ---------------- footer hover mega-box ----------------
   Hovering a footer link opens a large floating panel: a live 3D
   watch on the left, specifications / information and quick links
   on the right. It closes when the cursor leaves. Desktop only. */
var fm=document.createElement("div");
fm.className="footer-mega";fm.setAttribute("aria-hidden","true");
document.body.appendChild(fm);
var fmAnchor=null,fmPending=null,fmShowTimer=null,fmHideTimer=null,fmCtrl=null,fmSpin=null,fmToken=0;
function fmDispose(){
 fmToken++;
 if(fmSpin){clearInterval(fmSpin);fmSpin=null}
 if(fmCtrl){try{fmCtrl.dispose()}catch(e){}fmCtrl=null}
}
function hideFooterMega(){
 if(fmShowTimer){clearTimeout(fmShowTimer);fmShowTimer=null}
 if(fmHideTimer){clearTimeout(fmHideTimer);fmHideTimer=null}
 fmPending=null;fmAnchor=null;fmDispose();
 fm.classList.remove("show");
}
function fmScheduleHide(){
 if(fmHideTimer)clearTimeout(fmHideTimer);
 fmHideTimer=setTimeout(function(){
  fmHideTimer=null;
  if(fm.matches(":hover")||(fmAnchor&&fmAnchor.matches&&fmAnchor.matches(":hover")))return;
  hideFooterMega();
 },200);
}
function fmCancelHide(){
 if(fmHideTimer){clearTimeout(fmHideTimer);fmHideTimer=null}
}
var FM_INFO={
 "studio.html":{p:"skeleton-prime",eyebrow:"Custom Studio",title:"Build Your Own VÉRAX",desc:"Choose every part yourself — case, dial, bezel, hands and strap. Click a part and it locks into place while the price updates live.",rows:[["Parts","9 live 3D components"],["Options","Dial · Bezel · Strap · Hands"],["Engraving","Case back, your words"],["From","$16,400"]],links:[["Open Custom Studio","studio.html"],["See Engineering Lab","engineering-lab.html"]]},
 "our-story.html":{p:"aurum-tourbillon",eyebrow:"Maison",title:"Machines Should Have Souls",desc:"214 parts agreeing, 28,800 times an hour, to keep a promise. That agreement is the luxury — every watch is made by hand in the Geneva atelier.",rows:[["Atelier","Geneva, Switzerland"],["Components","214 per calibre"],["Guarantee","100-year service"],["Flagship","Aurum Tourbillon · 88 pieces"]],links:[["Read Our Story","our-story.html"],["Our Craftsmanship","craftsmanship.html"]]},
 "craftsmanship.html":{p:"heritage-1962",eyebrow:"Maison",title:"Finished By Hand",desc:"Eleven hours on a single bevel. Every bridge is hand-bevelled and every dial hand-lacquered — which is why no two VÉRAX watches are exactly alike.",rows:[["Bevelling","11 hours per bridge"],["Dial","Hand lacquered"],["Assembly","One watchmaker, start to finish"],["Testing","21 days, 5 positions"]],links:[["Explore Craftsmanship","craftsmanship.html"],["Engineering Lab","engineering-lab.html"]]},
 "engineering-lab.html":{p:"skeleton-prime",eyebrow:"Maison",title:"Inside The Machine",desc:"Take the watch apart and inspect every component. Click a part to lock it home — gear train, balance wheel and tolerances, all in live 3D.",rows:[["Movement","VX-214 skeleton"],["Components","214, open architecture"],["Power Reserve","80 hours"],["Frequency","21,600 vph"]],links:[["Enter Engineering Lab","engineering-lab.html"],["Custom Studio","studio.html"]]},
 "journal.html":{p:"heritage-ivory",eyebrow:"Maison",title:"The VÉRAX Journal",desc:"Calibre anatomy, gold finishing, collector guides and atelier stories — a new dispatch every month.",rows:[["Latest","Inside the VX-900"],["Categories","Engineering · Watchmaking"],["Reading","4–10 minute stories"],["Dispatch","One a month"]],links:[["Read The Journal","journal.html"],["Join The Circle","contact.html"]]},
 "contact.html":{p:"obsidian-one",eyebrow:"Client Care",title:"Contact & Support",desc:"Questions, servicing or a private viewing — our client care team replies every day.",rows:[["Response","Within 24 hours"],["Atelier","Geneva, Switzerland"],["Warranty","5-year international"],["Service","100-year guarantee"]],links:[["Contact Us","contact.html"],["Order Tracking","order-tracking.html"]]},
 "order-tracking.html":{p:"titanium-abyss",eyebrow:"Client Care",title:"Track Your Order",desc:"Enter your order number and follow your watch from the atelier to your door, step by step.",rows:[["Delivery","Insured, worldwide"],["Duties","Calculated at checkout"],["Packaging","VÉRAX presentation case"],["Returns","30 days, unworn"]],links:[["Track An Order","order-tracking.html"],["My Account","account.html"]]},
 "account.html":{p:"heritage-1962",eyebrow:"Client Care",title:"My Account",desc:"Orders, wishlist, saved configurations and addresses — everything in one place, under your name.",rows:[["Orders","Full history + tracking"],["Wishlist","Saved references"],["Studio","Your configurations"],["Circle","Member previews"]],links:[["Open My Account","account.html"],["Shopping Cart","cart.html"]]},
 "cart.html":{p:"noir-chronograph",eyebrow:"Client Care",title:"Shopping Cart",desc:"Your chosen watches live here. Delivery and payment are shown clearly at checkout — no surprises.",rows:[["Delivery","Complimentary, insured"],["Payment","Bank · JazzCash · Easypaisa · COD"],["Discount","VERAX10 · 10% off"],["Returns","30 days, unworn"]],links:[["View Cart","cart.html"],["Continue Shopping","collections.html"]]},
 "circle":{p:"aurum-tourbillon",eyebrow:"The VÉRAX Circle",title:"Private Previews First",desc:"Limited editions are shown to Circle members first. One dispatch a month — private previews and atelier stories, never spam.",rows:[["Previews","Before public launch"],["Limited Editions","88-piece runs, first access"],["Dispatch","One a month"],["Joining","Free, email only"]],links:[["Join Below In Footer","contact.html"],["See Limited Edition","collections.html?c=limited"]]},

 "index.html":{p:"aurum-tourbillon",eyebrow:"VÉRAX Genève",title:"Engineered Beyond Time",desc:"Futuristic Swiss watchmaking — a story that begins with colliding galaxies and ends as hand-finished mechanical art.",rows:[["Flagship","Aurum Tourbillon"],["Collections","6 · 12 references"],["Atelier","Geneva, Switzerland"],["Warranty","5-year international"]],links:[["Explore Collections","collections.html"],["Custom Studio","studio.html"]]}
};
function fmContent(anchor){
 var href=(anchor.getAttribute&&anchor.getAttribute("href"))||"";
 var text=(anchor.textContent||"").trim().toLowerCase();
 var colMatch=href.match(/[?&]c=([^&]+)/);
 if(anchor.dataset&&anchor.dataset.fm==="circle")return FM_INFO["circle"];
 if(colMatch){
  var list=VERAX_DATA.products.filter(function(p){return p.collection===decodeURIComponent(colMatch[1])});
  if(list.length)return{watch:list[0]};
 }
 if(href==="collections.html"||text==="collections")return{watch:window.veraxProduct("aurum-tourbillon"),all:true};
 if(FM_INFO[href])return FM_INFO[href];
 var heads={"collections":"collections.html","maison":"our-story.html","client care":"contact.html","the vérax circle":"circle"};
 if(heads[text])return heads[text]==="circle"?FM_INFO["circle"]:(heads[text]==="collections.html"?{watch:window.veraxProduct("aurum-tourbillon"),all:true}:FM_INFO[heads[text]]);
 return null;
}
function fmPlace(anchor){
 var r=anchor.getBoundingClientRect(),W=fm.offsetWidth,H=fm.offsetHeight;
 var vw=window.innerWidth,vh=window.innerHeight;
 var left=Math.max(12,Math.min(r.left+r.width/2-W/2,vw-W-12));
 var top=r.top-H-16;
 if(top<12)top=Math.min(r.bottom+16,vh-H-12);
 fm.style.left=left+"px";fm.style.top=top+"px";
 var arrow=$(".fm-arrow",fm);
 if(arrow)arrow.style.left=Math.max(28,Math.min(r.left+r.width/2-left,W-28))+"px";
 fm.classList.toggle("below",top>r.top);
}
function showFooterMega(anchor){
 fmCancelHide();
 var c=fmContent(anchor);if(!c)return;
 if(qv.classList.contains("open")||drawer.classList.contains("open")||searchOv.classList.contains("open"))return;
 hideHover();
 fmAnchor=anchor;fmDispose();var token=++fmToken;
 var p=c.watch||window.veraxProduct(c.p);
 var right="";
 if(c.watch){
  right='<span class="eyebrow">'+window.veraxCollectionName(p.collection)+'</span>'+
   '<h3>'+p.name+'</h3>'+
   '<div class="mono muted">REF '+p.ref+'</div>'+
   (p.rating>0?'<div class="stars" style="margin:10px 0">'+"★★★★★".slice(0,Math.round(p.rating))+' <span class="muted">('+p.reviews+' reviews)</span></div>':'<div class="muted" style="margin:10px 0">No reviews yet</div>')+
   '<p class="muted hp-desc">'+p.desc+'</p>'+
   '<div class="price hp-price">'+(p.oldPrice?'<s>'+money(p.oldPrice)+'</s>':"")+money(p.price)+
   ' <span class="pill '+(p.stock>5?"green":"red")+'">'+(p.stock>5?"In Stock":"Only "+p.stock+" Remaining")+'</span></div>'+
   '<h4 class="qv-spec-title">Specifications</h4>'+
   '<dl class="spec-list hp-specs">'+qvSpecs(p)+'</dl>'+
   '<div class="fm-links">'+(c.all
     ?'<a href="collections.html?c=obsidian">Obsidian</a><a href="collections.html?c=skeleton">Skeleton</a><a href="collections.html?c=limited">Limited Edition</a><a href="collections.html">All Watches →</a>'
     :'<a href="product.html?id='+p.id+'">Full Details →</a><a href="collections.html?c='+p.collection+'">More From This Collection</a>')+'</div>';
 }else{
  right='<span class="eyebrow">'+c.eyebrow+'</span>'+
   '<h3>'+c.title+'</h3>'+
   '<p class="muted hp-desc" style="margin-top:12px">'+c.desc+'</p>'+
   '<dl class="spec-list hp-specs" style="margin-top:16px">'+c.rows.map(function(r){
     return '<div><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>'}).join("")+'</dl>'+
   '<div class="fm-links">'+c.links.map(function(l){
     return '<a href="'+l[1]+'">'+l[0]+' →</a>'}).join("")+'</div>';
 }
 fm.innerHTML='<span class="fm-arrow"></span>'+
  '<div class="hp-grid">'+
   '<div class="hp-viewer"><span class="qv-badge">360° · 3D</span>'+
    '<div class="hp-stage fm-stage" id="fmStage">'+window.veraxWatchSVG(p)+'</div>'+
    '<p class="hp-hint">Live 3D · '+p.name+'</p></div>'+
   '<div class="hp-info fm-info">'+right+'</div>'+
  '</div>';
 fm.classList.add("show");
 fmPlace(anchor);
 var stage=$("#fmStage",fm);
 if(window.Verax3D)window.Verax3D.snapshot({dial:p.dial,caseTone:p.caseTone,strap:p.strap,accent:p.accent,collection:p.collection}).then(function(url){
  if(token===fmToken&&fmAnchor===anchor)stage.innerHTML='<img class="hp-snap" alt="VÉRAX 3D watch" src="'+url+'">';
 }).catch(function(){});
 ensureWatch3D().then(function(ok){
  if(!ok||token!==fmToken||fmAnchor!==anchor)return null;
  return window.Verax3D.mount(stage,
   {dial:p.dial,caseTone:p.caseTone,strap:p.strap,accent:p.accent,collection:p.collection},
   {autoRotate:false,drag:false,interactive:false,camZ:9.4,scale:1.05,rotY:-18,rotX:4});
 }).then(function(ctrl){
  if(!ctrl)return;
  if(token!==fmToken||fmAnchor!==anchor){ctrl.dispose();return}
  fmCtrl=ctrl;
  if(hpReduced)return;
  var ang=-18;
  fmSpin=setInterval(function(){
   if(!fmCtrl)return;
   ang+=0.7;if(ang>180)ang-=360;
   fmCtrl.rotateTo(ang,4);
  },50);
 }).catch(function(){/* SVG fallback stays */});
}
if(window.matchMedia("(hover:hover) and (pointer:fine)").matches){
 var fmAnchorOf=function(t){
  if(!t||!t.closest)return null;
  var a=t.closest(".footer a,.footer h4");
  if(a)return a;
  var col=t.closest(".footer-grid > div:last-child");
  if(col&&t.closest("form,p")){col.dataset.fm="circle";return col}
  return null;
 };
 document.addEventListener("mouseover",function(e){
  var a=fmAnchorOf(e.target);
  if(!a||a===fmAnchor||a===fmPending)return;
  fmCancelHide();
  fmPending=a;
  if(fmShowTimer)clearTimeout(fmShowTimer);
  fmShowTimer=setTimeout(function(){
   fmShowTimer=null;
   if(fmPending===a){fmPending=null;showFooterMega(a)}
  },60);
 });
 document.addEventListener("mouseout",function(e){
  var a=fmAnchorOf(e.target);
  if(!a)return;
  if(e.relatedTarget&&(a.contains(e.relatedTarget)||fm.contains(e.relatedTarget)))return;
  if(a===fmPending){fmPending=null;if(fmShowTimer){clearTimeout(fmShowTimer);fmShowTimer=null}}
  if(a===fmAnchor)fmScheduleHide();
 });
 fm.addEventListener("mouseenter",fmCancelHide);
 fm.addEventListener("mouseleave",fmScheduleHide);
 /* box footer ke kuch links ke upar aa sakta hai; agar cursor box ke
    neeche chhupe kisi aur footer link par ruke to content usi ka ho
    jaye, taaki column badalne ke liye pehle bahar na jana pare */
 var fmSwitchTimer=null,fmSwitchTo=null;
 fm.addEventListener("mousemove",function(e){
  if(e.target.closest&&e.target.closest(".fm-links a")){fmSwitchTo=null;if(fmSwitchTimer){clearTimeout(fmSwitchTimer);fmSwitchTimer=null}return}
  var under=document.elementsFromPoint(e.clientX,e.clientY),found=null;
  for(var i=0;i<under.length;i++){
   if(under[i]===fm||fm.contains(under[i]))continue;
   found=fmAnchorOf(under[i]);if(found)break;
  }
  if(!found||found===fmAnchor){fmSwitchTo=null;if(fmSwitchTimer){clearTimeout(fmSwitchTimer);fmSwitchTimer=null}return}
  if(found===fmSwitchTo)return;
  fmSwitchTo=found;
  if(fmSwitchTimer)clearTimeout(fmSwitchTimer);
  fmSwitchTimer=setTimeout(function(){
   fmSwitchTimer=null;
   if(fmSwitchTo===found&&fmAnchor!==found){fmPending=null;showFooterMega(found)}
  },260);
 });
 document.addEventListener("focusin",function(e){
  var a=e.target.closest?e.target.closest(".footer a"):null;
  if(a&&a!==fmAnchor)showFooterMega(a);
 });
 document.addEventListener("focusout",function(e){
  if(fmAnchor&&!(e.relatedTarget&&fm.contains(e.relatedTarget)))fmScheduleHide();
 });
 window.addEventListener("scroll",function(){if(fmAnchor||fmPending)hideFooterMega()},{passive:true});
 window.addEventListener("resize",function(){if(fmAnchor||fmPending)hideFooterMega()});
 document.addEventListener("keydown",function(e){if(e.key==="Escape")hideFooterMega()});
}

/* ---------------- global click delegation ---------------- */
function bindDynamic(scope){
 renderWatches(scope);syncWishUI();
 $$("[data-tilt]",scope).forEach(function(card){
  if(card.dataset.tiltBound||!window.matchMedia("(hover:hover)").matches)return;card.dataset.tiltBound="1";
  var tiltRaf=0;
  card.addEventListener("mousemove",function(e){var cx=e.clientX,cy=e.clientY;
   if(tiltRaf)return;
   tiltRaf=requestAnimationFrame(function(){tiltRaf=0;var r=card.getBoundingClientRect();
    var x=(cx-r.left)/r.width-.5,y=(cy-r.top)/r.height-.5;
    card.style.transform="perspective(950px) rotateY("+(x*9)+"deg) rotateX("+(-y*9)+"deg) translateY(-6px)"});});
  card.addEventListener("mouseleave",function(){card.style.transform=""});
 });
}
window.veraxBind=function(root){bindDynamic(root);syncCompareUI();syncWishUI()};
document.addEventListener("click",function(e){
 var buy=e.target.closest("[data-buy-now]");
 if(buy){var bp=window.veraxProduct(buy.dataset.buyNow);
  window.veraxCart.add({key:bp.id,id:bp.id,name:bp.name,ref:bp.ref,price:bp.price,meta:window.veraxCollectionName(bp.collection),dial:bp.dial,caseTone:bp.caseTone,strap:bp.strap,accent:bp.accent});
  location.href="checkout.html";return}
 var add=e.target.closest("[data-add-cart]");
 if(add){var p=window.veraxProduct(add.dataset.addCart);
  window.veraxCart.add({key:p.id,id:p.id,name:p.name,ref:p.ref,price:p.price,meta:window.veraxCollectionName(p.collection),dial:p.dial,caseTone:p.caseTone,strap:p.strap,accent:p.accent});
  window.veraxToast("<b>"+p.name+"</b> added to your cart.");openDrawer();document.dispatchEvent(new CustomEvent("verax:cart"));return}
 var wishBtn=e.target.closest("[data-wish]");
 if(wishBtn){var on=window.veraxWish.toggle(wishBtn.dataset.wish);
  window.veraxToast(on?"Saved to your <b>wishlist</b>.":"Removed from wishlist.");return}
 var cmp=e.target.closest("[data-compare]");
 if(cmp){var r=window.veraxCompare.toggle(cmp.dataset.compare);
  if(r==="full")window.veraxToast("Compare holds <b>3 watches</b> — remove one first.");
  else window.veraxToast(r?"Added to <b>compare</b>.":"Removed from compare.");
  return}
 var quick=e.target.closest("[data-quick]");
 if(quick){window.veraxQuickView(quick.dataset.quick);return}
 if(e.target.closest("[data-open-cart]")){openDrawer();return}
 if(e.target.closest("[data-open-search]")){window.veraxOpenSearch();return}
});

/* ---------------- nav, reveal, magnetic, accordion, tabs ---------------- */
var nav=$(".nav");
function onScroll(){if(nav)nav.classList.toggle("scrolled",window.scrollY>40)}
window.addEventListener("scroll",onScroll,{passive:true});onScroll();
var menuBtn=$(".menu-btn"),navLinks=$(".nav-links");
if(menuBtn){menuBtn.setAttribute("aria-label","Open menu");menuBtn.setAttribute("aria-expanded","false")}
$$("[data-open-search]").forEach(function(b){b.setAttribute("aria-label","Search watches")});
$$("[data-open-cart]").forEach(function(b){b.setAttribute("aria-label","Open shopping cart")});
if(menuBtn&&navLinks)menuBtn.addEventListener("click",function(){navLinks.classList.toggle("open");var open=navLinks.classList.contains("open");menuBtn.textContent=open?"✕":"☰";menuBtn.setAttribute("aria-expanded",open?"true":"false");menuBtn.setAttribute("aria-label",open?"Close menu":"Open menu")});
var page=(location.pathname.split("/").pop()||"index.html").toLowerCase();
$$(".nav-links a,.side-link").forEach(function(a){
 var href=(a.getAttribute("href")||"").split("#")[0].toLowerCase();
 if(href===page)a.classList.add("active");
});
var io=("IntersectionObserver" in window)?new IntersectionObserver(function(es){
 es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target)}});
},{threshold:.1}):null;
window.veraxReveal=function(scope){$$(".reveal",scope).forEach(function(el){if(io)io.observe(el);else el.classList.add("in")})};
if(window.matchMedia("(hover:hover)").matches){
 $$(".btn").forEach(function(b){
  b.addEventListener("mousemove",function(e){var r=b.getBoundingClientRect();
   b.style.transform="translate("+((e.clientX-r.left-r.width/2)*.14)+"px,"+((e.clientY-r.top-r.height/2)*.22-2)+"px)"});
  b.addEventListener("mouseleave",function(){b.style.transform=""});
 });
}
$$(".acc-head").forEach(function(h){
 h.addEventListener("click",function(){
  var item=h.parentElement,body=$(".acc-body",item),open=item.classList.contains("open");
  $$(".acc-item").forEach(function(i){i.classList.remove("open");$(".acc-body",i).style.maxHeight="0"});
  if(!open){item.classList.add("open");body.style.maxHeight=body.scrollHeight+"px"}
 });
});
$$("[data-tabs]").forEach(function(wrap){
 var tabs=$$(".tab",wrap);
 tabs.forEach(function(t){t.addEventListener("click",function(){
  tabs.forEach(function(x){x.classList.remove("on")});t.classList.add("on");
  $$("[data-panel]",wrap).forEach(function(p){p.style.display=p.dataset.panel===t.dataset.tab?"":"none"});
 })});
});

/* ---------------- form validation helper ---------------- */
window.veraxValidate=function(form){
 var ok=true;
 $$("[required]",form).forEach(function(inp){
  if(inp.checkVisibility&&!inp.checkVisibility())return; /* hidden fields never block */
  var field=inp.closest(".field")||inp.parentElement;
  var v=(inp.value||"").trim(),valid=v.length>0;
  if(inp.type==="email")valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  if(inp.dataset.min)valid=v.length>=Number(inp.dataset.min);
  if(inp.type==="checkbox")valid=inp.checked;
  inp.classList.toggle("err",!valid);
  if(field)field.classList.toggle("invalid",!valid);
  if(!valid)ok=false;
 });
 var pw=$("[data-match]",form);
 if(pw){var other=$(pw.dataset.match,form);var match=other&&pw.value===other.value&&pw.value.length>0;
  pw.classList.toggle("err",!match);var f=pw.closest(".field");if(f)f.classList.toggle("invalid",!match);if(!match)ok=false}
 return ok;
};
/* Honest contact route: messages go through the visitor's own email
   app to the contact email published in the admin Content Manager
   (site_content.contact.email). If no contact email is published yet,
   say so plainly — never pretend a message was sent or saved. */
function veraxContactEmail(){
 try{
  var c=JSON.parse(localStorage.getItem("verax_site_content")||"null");
  if(c&&c.contact&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.contact.email||""))return Promise.resolve(c.contact.email);
 }catch(e){}
 var ctrl=("AbortController" in window)?new AbortController():null;
 var timer=ctrl?setTimeout(function(){ctrl.abort()},6000):null;
 return fetch("https://vnafwdcxjqrrbealhiub.supabase.co/rest/v1/site_content?select=value&key=eq.contact&published=eq.true",
  {headers:{"apikey":"sb_publishable_8YEPYx7F4wQ8hCn6OqfyWw_ybTGdCm5",
            "Authorization":"Bearer sb_publishable_8YEPYx7F4wQ8hCn6OqfyWw_ybTGdCm5"},
   signal:ctrl?ctrl.signal:undefined})
  .then(function(r){return r.ok?r.json():[]})
  .then(function(rows){
   var em=rows&&rows[0]&&rows[0].value?rows[0].value.email:"";
   return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em||"")?em:"";
  }).catch(function(){return ""})
  .then(function(em){if(timer)clearTimeout(timer);return em});
}
function veraxMailto(subject,bodyLines){
 return veraxContactEmail().then(function(email){
  if(!email){
   window.veraxToast("Our contact email is <b>not published yet</b>, so nothing was sent. Please try again soon.");
   return false;
  }
  location.href="mailto:"+encodeURIComponent(email)+
   "?subject="+encodeURIComponent(subject)+
   "&body="+encodeURIComponent(bodyLines.join("\n"));
  window.veraxToast("Opening your email app — press <b>Send</b> there to reach the atelier.");
  return true;
 });
}
$$("form[data-validate]").forEach(function(form){
 form.addEventListener("submit",function(e){
  e.preventDefault();
  if(!window.veraxValidate(form)){window.veraxToast("Please complete the highlighted fields.");return}
  var lines=[],subject="VÉRAX website message";
  $$("input,select,textarea",form).forEach(function(inp){
   var v=(inp.value||"").trim();if(!v)return;
   var label=inp.name||inp.id||"Field";
   if(label==="subject"||label==="type")subject="VÉRAX — "+v;
   lines.push(label+": "+v);
  });
  veraxMailto(subject,lines);
 });
});
$$(".newsletter").forEach(function(f){
 f.addEventListener("submit",function(e){e.preventDefault();
  var inp=$("input",f);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value)){window.veraxToast("Please enter a valid email address.");return}
  veraxMailto("Join the VÉRAX Circle",["Please add this email to the VÉRAX Circle: "+inp.value.trim()])
   .then(function(ok){if(ok)f.reset()});
 });
});


/* Phase 6 accessibility + loader release: skip link, main landmark,
   aria-current on the active nav item, canonical follows query ids. */
(function(){
 document.body.classList.add("vx-loaded");
 var main=document.querySelector("main");
 if(!main){
  main=document.querySelector(".page-hero,.section,section");
  if(main)main.setAttribute("role","main");
 }
 if(main){
  if(!main.id)main.id="main-content";
  main.setAttribute("tabindex","-1");
  if(!document.querySelector(".skip-link")){
   var skip=document.createElement("a");
   skip.className="skip-link";skip.href="#"+main.id;
   skip.textContent="Skip to content";
   document.body.insertBefore(skip,document.body.firstChild);
  }
 }
 var page=(location.pathname.split("/").pop()||"index.html").toLowerCase();
 $$(".nav-links a[href]").forEach(function(a){
  var href=(a.getAttribute("href")||"").split(/[?#]/)[0].toLowerCase();
  if(href===page)a.setAttribute("aria-current","page");
 });
 if(/^(product|journal-article|collections)\.html$/.test(page)&&location.search){
  var url=location.origin+location.pathname+location.search;
  var can=document.querySelector('link[rel="canonical"]');
  if(can)can.href=url;
  var og=document.querySelector('meta[property="og:url"]');
  if(og)og.setAttribute("content",url);
 }
})();

/* favicon + Terms/Privacy footer links on every storefront page */
(function(){
 if(!document.querySelector('link[rel="icon"]')){
  var fav=document.createElement("link");fav.rel="icon";fav.type="image/svg+xml";fav.href="favicon.svg";
  document.head.appendChild(fav);
 }
 $$(".footer-bottom").forEach(function(fb){
  if(fb.querySelector('a[href="terms.html"]'))return;
  var span=document.createElement("span");
  span.innerHTML='<a href="terms.html">Terms of Sale</a> · <a href="privacy.html">Privacy Policy</a>';
  fb.appendChild(span);
 });
})();

/* init */
bindDynamic(document);window.veraxReveal(document);syncCartUI();syncWishUI();

/* Supabase real auth (session, header name, admin gate) — every page */
(function(){
 var js=document.createElement("script");js.src="auth.js";js.defer=true;
 document.body.appendChild(js);
})();

/* cinematic upgrade layer (GSAP scroll, transitions, sound) — every page */
(function(){
 var css=document.createElement("link");css.rel="stylesheet";css.href="cinematic.css";
 document.head.appendChild(css);
 var js=document.createElement("script");js.src="cinematic.js";js.defer=true;
 document.body.appendChild(js);
})();
})();

/* ============================================================
   Admin-panel content loader (2026-12-26)
   Reads PUBLISHED site content + product overrides from Supabase
   (public-read RLS policies in admin-setup.sql) and applies them
   over the hardcoded defaults. If the tables do not exist yet or
   the network fails, the site silently keeps its current content.
   The publishable key is public by design; RLS protects the data.
   ============================================================ */
(function(){
"use strict";
if(/admin(-[a-z]+)?\.html$/i.test(location.pathname))return;
var SB_URL="https://vnafwdcxjqrrbealhiub.supabase.co";
var SB_KEY="sb_publishable_8YEPYx7F4wQ8hCn6OqfyWw_ybTGdCm5";
function get(path){
 return fetch(SB_URL+path,{headers:{"apikey":SB_KEY,"Authorization":"Bearer "+SB_KEY}})
  .then(function(r){if(!r.ok)throw new Error(r.status);return r.json()});
}
/* Real approved reviews only — resolves [] when none / setup pending.
   No fake collector reviews are ever shown. */
window.veraxApprovedReviews=function(slug){
 var q="/rest/v1/reviews?select=customer_name,product_slug,rating,title,body,featured,created_at"+
  "&status=eq.approved&order=created_at.desc&limit=24";
 if(slug)q+="&product_slug=eq."+encodeURIComponent(slug);
 return get(q).catch(function(){return []});
};
function applyContent(c){
 if(!c)return;
 try{
  var ann=c.announcement;
  if(ann&&ann.enabled&&ann.text&&!document.getElementById("vxAnnouncement")){
   var bar=document.createElement("div");bar.id="vxAnnouncement";
   bar.style.cssText="position:relative;z-index:60;background:#14110a;color:#EBD29A;"+
    "text-align:center;padding:10px 16px;font:500 12px/1.5 Manrope,system-ui,sans-serif;letter-spacing:.14em";
   bar.textContent=ann.text;
   if(ann.linkText&&ann.link){
    var a=document.createElement("a");a.href=ann.link;a.textContent=" "+ann.linkText;
    a.style.cssText="color:#D6B46A;text-decoration:underline;margin-left:8px";
    bar.appendChild(a);
   }
   document.body.insertBefore(bar,document.body.firstChild);
  }
  var hero=c.hero;
  if(hero){
   var eb=document.querySelector(".hero .eyebrow");
   if(eb&&hero.eyebrow)eb.textContent=hero.eyebrow;
   var lead=document.querySelector(".hero .lead");
   if(lead&&hero.lead)lead.textContent=hero.lead;
   var cta=document.querySelector(".hero-ctas a, .hero-ctas button");
   if(cta&&hero.ctaText)cta.textContent=hero.ctaText;
   if(cta&&hero.ctaLink&&cta.tagName==="A")cta.setAttribute("href",hero.ctaLink);
  }
  var foot=c.footer;
  if(foot&&foot.text){
   var fp=document.querySelector(".footer-grid > div p, footer .footer-grid p");
   if(fp)fp.textContent=foot.text;
  }
  var contact=c.contact;
  if(contact){
   var digits=String(contact.phone||"").replace(/[^0-9]/g,"");
   if(digits.indexOf("0")===0)digits="92"+digits.slice(1);
   var hasPhone=digits.length>=10;
   document.querySelectorAll("[data-contact-phone]").forEach(function(a){
    if(hasPhone){a.href="tel:+"+digits;a.textContent=contact.phone;a.style.display=""}
    else a.style.display="none"});
   document.querySelectorAll("[data-whatsapp]").forEach(function(a){
    if(hasPhone){a.href="https://wa.me/"+digits+"?text="+encodeURIComponent("Hello V\u00c9RAX, I have a question about a watch.");
     a.style.display=""}
    else a.style.display="none"});
  }
  if(contact&&contact.email){
   document.querySelectorAll('a[href^="mailto:"],a[data-contact-email]').forEach(function(a){
    a.href="mailto:"+contact.email;
    if(/@/.test(a.textContent)||a.hasAttribute("data-contact-email"))a.textContent=contact.email;
   });
  }
 }catch(e){}
}
/* cached content paints immediately, fresh copy follows */
try{applyContent(JSON.parse(localStorage.getItem("verax_site_content")||"null"))}catch(e){}
get("/rest/v1/site_content?select=key,value&published=eq.true").then(function(rows){
 var c={};(rows||[]).forEach(function(r){c[r.key]=r.value});
 try{localStorage.setItem("verax_site_content",JSON.stringify(c))}catch(e){}
 applyContent(c);
}).catch(function(){});
get("/rest/v1/products?select=slug,name,price,old_price,stock,badge,description&published=eq.true&archived=eq.false")
 .then(function(rows){
  if(!rows||!rows.length)return;
  var ov={};
  rows.forEach(function(r){ov[r.slug]={name:r.name,price:Number(r.price),
   oldPrice:r.old_price==null?null:Number(r.old_price),stock:r.stock,
   badge:r.badge||"",desc:r.description||""}});
  try{localStorage.setItem("verax_product_overrides",JSON.stringify(ov))}catch(e){}
  if(window.VERAX_DATA)window.VERAX_DATA.products.forEach(function(p){
   var o=ov[p.id];if(!o)return;
   ["name","price","stock"].forEach(function(k){if(o[k]!=null&&o[k]!=="")p[k]=o[k]});
   if(o.oldPrice)p.oldPrice=o.oldPrice;else delete p.oldPrice;
   if(o.badge)p.badge=o.badge; if(o.desc)p.desc=o.desc;
  });
 }).catch(function(){});
})();
