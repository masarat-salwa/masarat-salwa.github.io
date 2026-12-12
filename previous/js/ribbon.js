/* شريط المسار المتحرك مع التمرير: transform و opacity و stroke-dashoffset فقط */
(function(){
'use strict';
var F=window.PORTAL_FLAGS||{};
var reduce=F.reduce;
var page=document.getElementById('page'),svg=document.getElementById('ribbon');
if(!page||!svg)return;
var NS='http://www.w3.org/2000/svg';
var M=null,introT0=0,introDone=false,raf=0,lastHead=-1;

function el(n,a){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);return e}
function rel(e){var r=e.getBoundingClientRect(),p=page.getBoundingClientRect();return {l:r.left-p.left,t:r.top-p.top,r:r.right-p.left,b:r.bottom-p.top,w:r.width,h:r.height}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function ease(t){return 1-Math.pow(1-t,3)}
function smooth(p){
  var d='M'+p[0][0].toFixed(1)+' '+p[0][1].toFixed(1);
  for(var i=0;i<p.length-1;i++){
    var p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;
    d+=' C'+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+' '+(p1[1]+(p2[1]-p0[1])/6).toFixed(1)+','+(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+' '+(p2[1]-(p3[1]-p1[1])/6).toFixed(1)+','+p2[0].toFixed(1)+' '+p2[1].toFixed(1);
  }
  return d;
}
function headShape(cls,fill){return el('path',{class:cls,d:'M0 0L-20 -13L-14 0L-20 13Z',fill:fill,stroke:'#fff','stroke-width':2.2,'stroke-linejoin':'round',visibility:'hidden'})}

function build(){
  var home=document.getElementById('home'),shelf=document.getElementById('f'),tr=document.getElementById('lanes');
  if(!home||!shelf||!tr)return;
  while(svg.firstChild)svg.removeChild(svg.firstChild);
  var W=page.clientWidth,H=page.scrollHeight,mob=W<760,sw=mob?7:14;
  svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('viewBox','0 0 '+W+' '+H);
  var h=rel(home),f=rel(shelf),t=rel(tr),lanes=[].slice.call(document.querySelectorAll('.lane'));
  var spineX=W-(mob?11:26),lx=mob?10:30;
  var L=lanes.map(function(l){var r=rel(l);return {el:l,id:l.dataset.t,color:getComputedStyle(l).getPropertyValue('--c').trim()||'#f5b800',ex:r.r+2,ey:r.t+r.h/2}});
  var lastY=L.length?L[L.length-1].ey:t.t+80;
  var pts;
  if(mob){
    var imgB=h.t+(document.getElementById('heroImg').getBoundingClientRect().height||236);
    /* الهاتف: يبدأ الشريط من سهم الصورة ويلتف فوق عنوان القسم وينتهي دون النزول على حواف الشاشة */
    var st=rel(document.getElementById('stats'));
    pts=[[W+10,imgB-44],[W-13,imgB-2],[W-13,imgB+34],[W*.70,st.t-6],[W*.5,f.t+2]];
  }else{
    pts=[[W+16,h.t+h.h*.74],[W-92,h.b-18],[W*.55,f.t+22],[W*.2,f.t+14],[lx,f.t+f.h*.28],[lx,f.b-70],[W*.3,t.t+14],[W*.62,t.t+14],[spineX,t.t+74]];
  }
  if(mob){pts.push([W*.34,f.t+22]);}else{pts.push([spineX,Math.max(lastY,t.t+130)]);}
  var d=smooth(pts);
  var gid='rg'+Date.now()%1e5;
  var defs=el('defs',{}),g=el('linearGradient',{id:gid,gradientUnits:'userSpaceOnUse',x1:0,y1:h.t+h.h*.7,x2:0,y2:Math.max(lastY,t.t+200)});
  ['#ff5a4f','#ff8a1f','#f5b800','#7cc628','#2f8bf0'].forEach(function(c,i,a){g.appendChild(el('stop',{offset:(i/(a.length-1)),'stop-color':c}))});
  defs.appendChild(g);svg.appendChild(defs);
  var shadow=el('path',{d:d,fill:'none',stroke:'rgba(18,48,90,.16)','stroke-width':sw+4,'stroke-linecap':'round',transform:'translate(0 5)'});
  var trunk=el('path',{d:d,fill:'none',stroke:'url(#'+gid+')','stroke-width':sw,'stroke-linecap':'round'});
  var hi=el('path',{d:d,fill:'none',stroke:'rgba(255,255,255,.55)','stroke-width':Math.max(2,sw*.22),'stroke-linecap':'round',transform:'translate(0 -'+(sw*.22)+')'});
  [shadow,trunk,hi].forEach(function(p){svg.appendChild(p)});
  var Ltot=trunk.getTotalLength(),N=260,tbl=[];
  for(var i=0;i<=N;i++){var ln=Ltot*i/N,p=trunk.getPointAtLength(ln);tbl.push([ln,p.y])}
  var head=headShape('hd','#ff7a2f');
  var br=(mob?[]:L).map(function(b){
    var sy=Math.max(t.t+70,b.ey-(mob?46:64));
    var bd='M'+spineX+' '+sy+' C'+spineX+' '+(sy+(b.ey-sy)*.6)+','+(spineX-(spineX-b.ex)*.35)+' '+b.ey+','+b.ex+' '+b.ey;
    var sh=el('path',{d:bd,fill:'none',stroke:'rgba(18,48,90,.16)','stroke-width':sw*.8+3,'stroke-linecap':'round',transform:'translate(0 4)'});
    var p=el('path',{d:bd,fill:'none',stroke:b.color,'stroke-width':sw*.8,'stroke-linecap':'round'});
    var hd=headShape('bh',b.color);
    svg.appendChild(sh);svg.appendChild(p);svg.appendChild(hd);
    return {b:b,sy:sy,sh:sh,p:p,hd:hd,len:p.getTotalLength(),done:false};
  });
  svg.appendChild(head);
  M={W:W,H:H,mob:mob,h:h,sw:sw,trunk:trunk,shadow:shadow,hi:hi,L:Ltot,tbl:tbl,head:head,br:br,lastY:lastY};
  br.forEach(function(x){[x.sh,x.p].forEach(function(e){e.setAttribute('stroke-dasharray',x.len);e.setAttribute('stroke-dashoffset',x.len)})});
  [shadow,trunk,hi].forEach(function(e){e.setAttribute('stroke-dasharray',Ltot);e.setAttribute('stroke-dashoffset',Ltot)});
  lastHead=-1;
  if(reduce){br.forEach(function(x){x.b.el.classList.add('in')});draw(1e9);}
  else draw(currentHead());
}
function lenAtY(y){
  var T=M.tbl;if(y<=T[0][1])return 0;
  for(var i=1;i<T.length;i++){if(T[i][1]>=y){var a=T[i-1],b=T[i],k=(y-a[1])/Math.max(.001,b[1]-a[1]);return a[0]+(b[0]-a[0])*k}}
  return M.L;
}
function setHead(e,x,y,ang,s){e.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+ang.toFixed(1)+') scale('+s.toFixed(2)+')');e.setAttribute('visibility','visible')}
function draw(headY){
  if(!M)return;
  var len=lenAtY(headY),off=M.L-len;
  M.trunk.setAttribute('stroke-dashoffset',off);M.shadow.setAttribute('stroke-dashoffset',off);M.hi.setAttribute('stroke-dashoffset',off);
  var s=M.sw/11;
  if(!reduce&&len>3&&len<M.L-3){
    var p=M.trunk.getPointAtLength(len),q=M.trunk.getPointAtLength(Math.min(M.L,len+2));
    setHead(M.head,p.x,p.y,Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI,s*1.15);
  }else M.head.setAttribute('visibility','hidden');
  M.br.forEach(function(x){
    var p=reduce?1:clamp((headY-x.sy)/((x.b.ey-x.sy)+70),0,1),o=x.len*(1-ease(p));
    x.p.setAttribute('stroke-dashoffset',o);x.sh.setAttribute('stroke-dashoffset',o);
    if(p>.5&&!x.done){x.done=true;x.b.el.classList.add('in')}
    if(!reduce&&p>0&&p<1){var e=ease(p),pt=x.p.getPointAtLength(x.len*e),q=x.p.getPointAtLength(Math.min(x.len,x.len*e+2));setHead(x.hd,pt.x,pt.y,Math.atan2(q.y-pt.y,q.x-pt.x)*180/Math.PI,s*.8)}
    else x.hd.setAttribute('visibility','hidden');
  });
}
function scrollHead(){
  var pageTop=page.getBoundingClientRect().top+window.scrollY;
  return window.scrollY+window.innerHeight*.78-pageTop;
}
function currentHead(){
  var h=scrollHead();
  if(M&&!introDone&&!reduce){
    var t=clamp((performance.now()-introT0-500)/1900,0,1);
    var iy=(M.h.t+M.h.h*.74)+((M.h.b+60)-(M.h.t+M.h.h*.74))*ease(t);
    if(t>=1)introDone=true;
    return Math.max(h,t>0?iy:-1e9);
  }
  return h;
}
function tick(){
  raf=0;if(!M)return;
  var h=currentHead();
  if(Math.abs(h-lastHead)>.4){lastHead=h;draw(h)}
  if(!introDone&&!reduce)raf=requestAnimationFrame(tick);
}
function observeLanesMob(){
  if(!matchMedia('(max-width:760px)').matches)return;
  var ls=[].slice.call(document.querySelectorAll('.lane:not(.in)'));
  if(reduce||!('IntersectionObserver' in window)){ls.forEach(function(e){e.classList.add('in')});return}
  if(!window.__lio)window.__lio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');window.__lio.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px',threshold:.05});
  ls.forEach(function(e){window.__lio.observe(e)});
}
function schedule(){if(!raf)raf=requestAnimationFrame(tick)}

var rb=0;
function rebuild(){clearTimeout(rb);rb=setTimeout(function(){build();schedule()},120)}
introT0=performance.now();
document.addEventListener('portal:ready',function(){setTimeout(observeLanesMob,200)});
document.addEventListener('portal:layout',function(){setTimeout(observeLanesMob,200)});
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',rebuild);
document.addEventListener('portal:ready',rebuild);
document.addEventListener('portal:layout',rebuild);
window.addEventListener('load',rebuild);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(rebuild);
if('ResizeObserver' in window){var ro=new ResizeObserver(function(){if(M&&Math.abs(page.scrollHeight-M.H)>2)rebuild()});ro.observe(page)}
})();
