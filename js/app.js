/* بوابة ثانوية سلوى — كل بيانات الكتب تُقرأ من books.json (لا توجد كتب مكتوبة داخل الكود). المقررات والمسارات في courses.json */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var low=(navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
if(low)document.documentElement.classList.add('lite');
window.PORTAL_FLAGS={reduce:reduce,low:low};
var CO=[],TR=[],BK=[];
var state={lane:'',course:'',q:''};

function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function courseOf(b){return CO.filter(function(c){return c.id===String(b.course||'').trim()})[0]}
function isSoon(b){return String(b.status||'').toLowerCase()==='soon'||!b.link}
function img(b){return 'img/books/'+encodeURI(b.image||'')}
function chip(c){return '<span class="code" dir="ltr">'+esc(c.code)+'</span>'}

function card(b,i){
  var c=courseOf(b),soon=isSoon(b);
  return '<button type="button" class="card'+(soon?' soon':'')+'" data-b="'+BK.indexOf(b)+'" style="--i:'+(i%10)+'">'+
   '<div class="im"><img src="'+img(b)+'" alt="" loading="lazy" decoding="async"><div class="dots">'+
   (c?'<i style="background:'+c.color+'"></i>':'')+'</div>'+(soon?'<span class="badge">قريباً</span>':'')+'</div>'+
   '<div class="bd"><small>'+esc(b.subject)+(c?' · <span dir="ltr">'+esc(c.code)+'</span>':'')+'</small><h3>'+esc(b.title)+'</h3><div class="go"><b>'+(soon?'قريباً':'التفاصيل')+'</b></div></div></button>';
}
function stats(){
  var pub=BK.filter(function(b){return !isSoon(b)}).length,soon=BK.length-pub;
  $('#stats').innerHTML=[[pub,'كتب تفاعلية'],[CO.length,'مقررات تأسيسية'],[soon,'كتب قريباً']].map(function(s){return '<div class="stat"><b>'+s[0]+'</b><span>'+s[1]+'</span></div>'}).join('');
}
function chips(sel,cur,attr,all){
  var h='<button class="tc'+(cur?'':' on')+'" '+attr+'=""><i></i>'+all+'</button>'+CO.map(function(c){return '<button class="tc'+(cur==c.id?' on':'')+'" style="--c:'+c.color+'" '+attr+'="'+c.id+'"><i style="background:'+c.color+'"></i>'+esc(c.name)+' <small dir="ltr">'+esc(c.code)+'</small></button>'}).join('');
  $(sel).innerHTML=h;
}
function courseChips(){chips('#courseChips',state.lane,'data-l','كل المقررات')}
function allChips(){chips('#allChips',state.course,'data-a','الكل')}
function lanes(){
  $('#lanes').innerHTML=CO.filter(function(t){return !state.lane||t.id==state.lane}).map(function(t,i){
    var bs=BK.filter(function(b){return courseOf(b)===t}).sort(function(a,b){return isSoon(a)-isSoon(b)});
    return '<div class="lane" data-t="'+esc(t.id)+'" style="--c:'+t.color+'"><div class="ar"><b>'+esc(t.name)+'</b>'+chip(t)+(t.note?'<span class="note">'+esc(t.note)+'</span>':'')+'</div><div class="bk">'+
     (bs.length?bs.map(function(b){return '<button type="button" class="mini'+(isSoon(b)?' soonm':'')+'" data-b="'+BK.indexOf(b)+'"><img src="'+img(b)+'" alt="" loading="lazy" decoding="async"><div><b>'+esc(b.title)+'</b><small>'+esc(b.subject)+(isSoon(b)?' · قريباً':'')+'</small></div></button>'}).join(''):'<div class="mini none">كتب هذا المقرر قريباً</div>')+
     '</div></div>';}).join('');
}
function tracksInfo(){
  $('#tracksInfo').innerHTML=TR.map(function(t){return '<div class="tinfo" style="--c:'+t.color+'"><span class="n">'+t.id+'</span><div><b>'+esc(t.name)+'</b><small>'+esc(t.outcome)+'</small></div><span class="sp2">قريباً</span></div>'}).join('');
}
function allGrid(){
  var q=state.q.trim().toLowerCase();
  var list=BK.filter(function(b){
    var c=courseOf(b);
    if(state.course&&(!c||c.id!==state.course))return false;
    if(q&&(b.title+' '+b.subject+' '+(c?c.name+' '+c.code:'')+' '+(b.description||'')).toLowerCase().indexOf(q)<0)return false;
    return true;}).sort(function(a,b){return isSoon(a)-isSoon(b)});
  $('#allGrid').innerHTML=list.map(card).join('');
  $('#count').textContent=list.length+' من '+BK.length+' كتاباً';
  $('#empty').hidden=list.length>0;
  observe($('#allGrid'));
}
var io=null;
function observe(root){
  var els=root.querySelectorAll('.card:not(.in)');
  if(reduce||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}
  if(!io)io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.05});
  els.forEach(function(e){io.observe(e)});
}
var lastFocus=null;
function openSheet(i){
  var b=BK[i];if(!b)return;lastFocus=document.activeElement;
  var c=courseOf(b),soon=isSoon(b);
  $('#shImg').src=img(b);$('#shImg').alt=b.title;
  $('#shTitle').textContent=b.title;
  $('#shTags').innerHTML='<span style="--c:#12305a">السنة التأسيسية المشتركة</span>'+(c?'<span style="--c:'+c.color+'">'+esc(c.name)+' · <span dir="ltr">'+esc(c.code)+'</span></span>':'');
  $('#shMeta').textContent=b.subject+' · الصف '+b.grade;
  $('#shDesc').textContent=b.description||'';
  var o=$('#shOpen');
  if(soon){o.removeAttribute('href');o.textContent='قريباً';o.classList.add('off')}else{o.href=b.link;o.textContent='افتح الكتاب';o.classList.remove('off')}
  $('#sheetWrap').hidden=false;document.body.style.overflow='hidden';$('#shClose').focus();
}
function closeAll(){
  ['sheetWrap','guideWrap'].forEach(function(id){$('#'+id).hidden=true});
  document.body.style.overflow='';if(lastFocus&&lastFocus.focus)lastFocus.focus();
}
var deferred=null;
var standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(standalone)$('#installBtn').hidden=true;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferred=e;$('#gInstall').hidden=false});
window.addEventListener('appinstalled',function(){deferred=null;$('#installBtn').hidden=true;closeAll()});
function install(){
  if(deferred){deferred.prompt();deferred.userChoice.finally(function(){deferred=null;$('#gInstall').hidden=true})}
  else{$('#guideWrap').hidden=false;document.body.style.overflow='hidden';$('#gClose').focus()}
}
function bind(){
  document.addEventListener('click',function(e){
    var c=e.target.closest('[data-b]');if(c){openSheet(+c.dataset.b);return}
    var l=e.target.closest('[data-l]');if(l){state.lane=l.dataset.l;courseChips();lanes();document.dispatchEvent(new Event('portal:layout'));return}
    var a=e.target.closest('[data-a]');if(a){state.course=a.dataset.a;allChips();allGrid();return}
  });
  $('#shClose').onclick=closeAll;$('#gClose').onclick=closeAll;
  ['sheetWrap','guideWrap'].forEach(function(id){$('#'+id).addEventListener('click',function(e){if(e.target.id===id)closeAll()})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeAll()});
  $('#installBtn').onclick=install;$('#gInstall').onclick=install;
  $('#guideBtn').onclick=function(){$('#guideWrap').hidden=false;document.body.style.overflow='hidden'};
  $('#q').oninput=function(e){state.q=e.target.value;allGrid()};
  $('#heroSearch').onsubmit=function(e){e.preventDefault();state.q=$('#heroQ').value;$('#q').value=state.q;allGrid();$('#all').scrollIntoView({behavior:reduce?'auto':'smooth'})};
  $('#tabSearch').onclick=function(){$('#all').scrollIntoView({behavior:reduce?'auto':'smooth'});setTimeout(function(){$('#q').focus({preventScroll:true})},500)};
  var secs=['home','f','all','t'].map(function(id){return document.getElementById(id)});
  if('IntersectionObserver' in window){
    var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){document.querySelectorAll('.menu a,.tabbar a').forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id)})}})},{rootMargin:'-40% 0px -55% 0px'});
    secs.forEach(function(s){so.observe(s)});
  }
  if(!reduce&&!low&&matchMedia('(hover:hover) and (pointer:fine)').matches){
    document.addEventListener('pointermove',function(e){
      var c=e.target.closest&&e.target.closest('.card.in');
      if(!c)return;var r=c.getBoundingClientRect();
      c.classList.add('tilt');
      c.style.setProperty('--ry',(((e.clientX-r.left)/r.width-.5)*-9).toFixed(1)+'deg');
      c.style.setProperty('--rx',(((e.clientY-r.top)/r.height-.5)*7).toFixed(1)+'deg');
    },{passive:true});
    document.addEventListener('pointerout',function(e){var c=e.target.closest&&e.target.closest('.card');if(c){c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg');c.classList.remove('tilt')}},{passive:true});
  }
}
function load(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(u);return r.json()})}
Promise.all([load('courses.json'),load('books.json')]).then(function(d){
  CO=d[0].courses;TR=d[0].tracks;BK=d[1].books;
  stats();courseChips();lanes();allChips();allGrid();tracksInfo();bind();
  document.dispatchEvent(new Event('portal:ready'));
}).catch(function(err){
  $('#lanes').innerHTML='<div class="empty">تعذّر تحميل قائمة الكتب. تأكد من الاتصال ثم حدّث الصفحة.</div>';console.error(err);
});
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(e){console.warn('sw',e)})})}
})();
