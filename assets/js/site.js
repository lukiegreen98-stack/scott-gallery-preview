/* Scott Laurenson — online viewing room, v2.
   Intro, Lenis smooth scroll, line reveals, "lights on" pictures, pinned horizontal halls,
   custom cursor, full-screen viewer (zoom, whole/detail), view-on-wall. No dependencies besides vendored Lenis. */
(function(){
  'use strict';
  var doc=document, root=doc.documentElement, win=window;
  var $=function(s,c){return (c||doc).querySelector(s)}, $$=function(s,c){return Array.prototype.slice.call((c||doc).querySelectorAll(s))};
  var clamp=function(v,a,b){return v<a?a:v>b?b:v};
  var reduce=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine=win.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var mqHz=win.matchMedia('(min-width: 900px)');
  var hz=false, vw=win.innerWidth, vh=win.innerHeight;
  if(reduce) root.classList.add('reduce');
  root.classList.remove('no-js'); root.classList.add('js');

  /* ---------- smooth scroll ---------- */
  var lenis=null;
  if(!reduce && typeof win.Lenis==='function'){
    lenis=new win.Lenis({lerp:.085, wheelMultiplier:.9, smoothWheel:true});
  }
  function scrollY(){return win.scrollY||win.pageYOffset||0}
  function scrollToY(y, opts){
    opts=opts||{};
    if(lenis) lenis.scrollTo(y, {duration:opts.duration||1.4, immediate:!!opts.immediate, force:true, lock:!!opts.lock,
      easing:function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}});
    else win.scrollTo({top:y, behavior:(opts.immediate||reduce)?'auto':'smooth'});
  }
  function lockScroll(on){
    if(lenis){on?lenis.stop():lenis.start()}
    root.style.overflow=on?'hidden':'';
  }

  /* ---------- intro (first visit per session only) ---------- */
  var hero=$('#hero'), intro=$('#intro');
  function heroIn(){hero.classList.add('in'); $$('.ln', hero).forEach(function(l){l.classList.add('in')})}
  if(root.classList.contains('intro')){
    try{sessionStorage.setItem('sl-intro','1')}catch(e){}
    lockScroll(true);
    var ended=false, endIntro=function(skip){
      if(ended) return; ended=true;
      if(skip) intro.classList.add('skip');
      setTimeout(heroIn, skip?150:350);
      setTimeout(function(){root.classList.remove('intro'); lockScroll(false)}, skip?520:900);
    };
    var t=setTimeout(function(){endIntro(false)}, 2000);
    ['click','keydown','wheel','touchstart'].forEach(function(ev){
      win.addEventListener(ev, function h(){clearTimeout(t); endIntro(true); win.removeEventListener(ev, h)}, {passive:true});
    });
  } else heroIn();

  /* ---------- text: paragraphs wrap natively; a soft mask sweeps down them line by line (CSS) ---------- */
  var splitAll=function(){};
  /* stagger multi-line display headings */
  $$('h1,h2').forEach(function(h){$$('.ln', h).forEach(function(l,k){l.firstElementChild.style.transitionDelay=(k*.12)+'s'})});

  /* ---------- reveals + "lights on" ---------- */
  function light(box){
    var im=$('img', box); if(!im) return;
    var go=function(){box.classList.add('lit')};
    if(im.complete && im.naturalWidth) go(); else {im.addEventListener('load', go, {once:true}); im.addEventListener('error', go, {once:true}); setTimeout(go, 1400);}
  }
  var revealEls=$$('.rv, .lines, .sec .ln, .hall-intro .ln, .lit-img');
  if('IntersectionObserver' in win && !reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting) return;
      if(e.target.classList.contains('lit-img')) light(e.target); else e.target.classList.add('in');
      io.unobserve(e.target);
    })},{rootMargin:'0px 0px -9% 0px', threshold:.12});
    revealEls.forEach(function(el){io.observe(el)});
  } else revealEls.forEach(function(el){el.classList.contains('lit-img')?el.classList.add('lit'):el.classList.add('in')});

  /* ---------- top bar ---------- */
  var bar=$('.topbar'), darkEls=$$('[data-theme=dark]');
  function updateBar(){
    var onDark=false, y=38;
    for(var i=0;i<darkEls.length;i++){var r=darkEls[i].getBoundingClientRect(); if(r.top<=y && r.bottom>y){onDark=true; break;}}
    bar.classList.toggle('on-dark', onDark);
    bar.classList.toggle('at-hero', hero.getBoundingClientRect().bottom>80);
  }

  /* ---------- full-screen menu ---------- */
  var menu=$('#menu'), menuBtn=$('.menu-btn'), menuOpen=false, preview=$('.menu-preview', menu), pimg=$('img', preview);
  var mlinks=$$('.menu-list a', menu);
  mlinks.forEach(function(a,k){a.style.setProperty('--k',k)});
  function setPreview(a){
    if(!a) return; var src=a.dataset.preview;
    if(pimg.getAttribute('src')===src){preview.classList.add('show'); return;}
    preview.classList.remove('show');
    var im=new Image(); im.onload=function(){pimg.src=src; preview.classList.add('show')}; im.src=src;
  }
  function openMenu(){
    if(menuOpen) return; menuOpen=true; menu.hidden=false; menu.offsetWidth;
    menu.classList.add('open'); root.classList.add('menu-open'); menuBtn.setAttribute('aria-expanded','true'); lockScroll(true);
    setPreview($('a.cur', menu)||mlinks[0]);
  }
  function closeMenu(){
    if(!menuOpen) return; menuOpen=false; menu.classList.remove('open'); root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded','false'); lockScroll(false);
    setTimeout(function(){if(!menuOpen) menu.hidden=true}, 960);
  }
  menuBtn.addEventListener('click', function(e){menuOpen?closeMenu():openMenu(); if(e.detail) menuBtn.blur();});
  mlinks.forEach(function(a){a.addEventListener('mouseenter', function(){setPreview(a)}); a.addEventListener('focus', function(){setPreview(a)})});

  /* anchors */
  function goTo(id){
    var el=doc.getElementById(id); if(!el) return;
    scrollToY(el.getBoundingClientRect().top+scrollY(), {duration:1.6});
  }
  $$('a[href^="#"]').forEach(function(a){a.addEventListener('click', function(e){
    var id=a.getAttribute('href').slice(1); if(!id) return; e.preventDefault();
    if(menuOpen){closeMenu(); setTimeout(function(){scrollToY(doc.getElementById(id).getBoundingClientRect().top+scrollY(), {immediate:true})}, 380);}
    else goTo(id);
  })});
  var navSecs=mlinks.map(function(a){return doc.getElementById(a.getAttribute('href').slice(1))});
  function updateCur(){
    var idx=-1; for(var i=0;i<navSecs.length;i++){if(navSecs[i] && navSecs[i].getBoundingClientRect().top<vh*.5) idx=i;}
    if(idx>=3 && idx<=4){ /* rooms: the hall itself follows its intro */ }
    mlinks.forEach(function(a,k){a.classList.toggle('cur', k===idx)});
  }

  /* ---------- halls ---------- */
  var halls=$$('.hall').map(function(el){
    var h={el:el, pin:$('.hall-pin', el), track:$('.track', el), slides:$$('.slide', el), x:0, idx:0, top:0, range:1,
      cur:$('.hm-count .cur', el), barI:$('.hall-bar i', el), prev:$('.prev', el), next:$('.next', el)};
    h.n=h.slides.length;
    h.parts=h.slides.map(function(s){return {s:s, work:$('.work', s), label:$('.label', s), dim:$('.dim', s), img:$('.art img', s)}});
    h.prev.addEventListener('click', function(){goSlide(h, h.idx-1)});
    h.next.addEventListener('click', function(){goSlide(h, h.idx+1)});
    return h;
  });
  function measure(){
    vw=win.innerWidth; vh=win.innerHeight;
    halls.forEach(function(h){
      var r=h.el.getBoundingClientRect(); h.top=r.top+scrollY(); h.range=Math.max(1, h.el.offsetHeight-vh);
    });
  }
  function setMode(){
    var want=mqHz.matches;
    if(want===hz) return; hz=want; root.classList.toggle('hz', hz);
    halls.forEach(function(h){
      h.track.style.transform=''; h.track.scrollLeft=0;
      h.parts.forEach(function(p){p.work.style.transform=''; p.label.style.transform=''; p.label.style.opacity=''; p.dim.style.opacity='';});
    });
  }
  function lightSlide(p){
    if(p.s.classList.contains('lit')) return;
    var im=p.img, go=function(){p.s.classList.add('lit')};
    if(im.complete && im.naturalWidth) go();
    else if(!p.wait){p.wait=1; im.loading='eager'; im.addEventListener('load', go, {once:true}); im.addEventListener('error', go, {once:true}); setTimeout(go, 1400);}
  }
  function updateHall(h){
    var x;
    if(hz){
      var p=clamp((scrollY()-h.top)/h.range, 0, 1);
      x=p*(h.n-1);
      var near=scrollY()>h.top-vh*1.2 && scrollY()<h.top+h.range+vh*1.2;
      if(near){
        h.track.style.transform='translate3d('+(-x*vw).toFixed(1)+'px,0,0)';
        h.parts.forEach(function(q,i){
          var d=i-x, a=Math.min(Math.abs(d),1);
          if(Math.abs(d)>1.6) return;
          if(reduce){q.dim.style.opacity=(a*.4).toFixed(3); return;}
          q.work.style.transform='translate3d('+(-d*vw*.16).toFixed(1)+'px,0,0) scale('+(1-a*.07).toFixed(4)+')';
          q.label.style.transform='translate3d('+(d*vw*.22).toFixed(1)+'px,0,0)';
          q.label.style.opacity=(1-Math.min(Math.abs(d)*1.7,1)).toFixed(3);
          q.dim.style.opacity=(a*.55).toFixed(3);
        });
      }
      h.barI.style.transform='scaleX('+(.0001+p).toFixed(4)+')';
      var inView=scrollY()>h.top-vh*.6 && scrollY()<h.top+h.range+vh*.4;
      if(inView) h.parts.forEach(function(q,i){if(Math.abs(i-x)<.45) lightSlide(q)});
    } else {
      var w=h.track.clientWidth||1; x=h.track.scrollLeft/w;
      h.barI.style.transform='scaleX('+(.0001+(h.n>1?x/(h.n-1):1)).toFixed(4)+')';
      var r=h.el.getBoundingClientRect();
      if(r.top<vh*.7 && r.bottom>vh*.3) h.parts.forEach(function(q,i){if(Math.abs(i-x)<.45) lightSlide(q)});
    }
    h.x=x;
    var idx=clamp(Math.round(x),0,h.n-1);
    if(idx!==h.idx || !h.inited){h.inited=1; h.idx=idx; h.cur.textContent=(idx<9?'0':'')+(idx+1);
      h.prev.disabled=idx===0; h.next.disabled=idx===h.n-1;}
  }
  function goSlide(h, i, opts){
    i=clamp(i,0,h.n-1); measure();
    if(hz) scrollToY(h.top+i*(h.range/(h.n-1||1)), {duration:(opts&&opts.duration)||1.3});
    else h.track.scrollTo({left:i*h.track.clientWidth, behavior:reduce?'auto':'smooth'});
  }
  halls.forEach(function(h){
    h.track.addEventListener('scroll', function(){if(!hz) updateHall(h)}, {passive:true});
    h.parts.forEach(function(p){p.img.addEventListener('load', function(){updateHall(h)})});
  });
  function activeHall(){
    var y=scrollY(); measure();
    for(var i=0;i<halls.length;i++){var h=halls[i];
      if(hz){ if(y>=h.top-vh*.5 && y<=h.top+h.range+vh*.5) return h; }
      else { var r=h.el.getBoundingClientRect(); if(r.top<vh*.5 && r.bottom>vh*.5) return h; }
    }
    return null;
  }
  /* snap to the nearest painting once scrolling settles inside a pinned hall */
  var snapT=null, dragging=null;
  function scheduleSnap(){
    clearTimeout(snapT);
    if(!hz || reduce) return;
    snapT=setTimeout(function(){
      if(dragging || menuOpen) return;
      var y=scrollY(); measure();
      halls.forEach(function(h){
        if(y>h.top+2 && y<h.top+h.range-2){
          var step=h.range/(h.n-1), target=h.top+Math.round((y-h.top)/step)*step;
          if(Math.abs(target-y)>2) scrollToY(target, {duration:.9});
        }
      });
    }, 200);
  }
  /* drag the wall (desktop) */
  var suppressClick=false;
  halls.forEach(function(h){
    h.track.addEventListener('pointerdown', function(e){
      if(!hz || e.button!==0 || e.pointerType==='touch') return;
      if(e.target.closest('.acts')) return;
      dragging={h:h, x0:e.clientX, y0:scrollY(), moved:false, idx:h.idx, id:e.pointerId};
    });
  });
  win.addEventListener('pointermove', function(e){
    if(!dragging) return; var dx=e.clientX-dragging.x0;
    if(!dragging.moved && Math.abs(dx)>6){dragging.moved=true; dragging.h.track.classList.add('dragging'); clearTimeout(snapT);}
    if(dragging.moved){var h=dragging.h, step=h.range/(h.n-1);
      scrollToY(clamp(dragging.y0-dx*step/vw, h.top, h.top+h.range), {immediate:true});}
  });
  win.addEventListener('pointerup', function(e){
    if(!dragging) return; var d=dragging; dragging=null; d.h.track.classList.remove('dragging');
    if(!d.moved) return;
    suppressClick=true; setTimeout(function(){suppressClick=false}, 0);
    var dx=e.clientX-d.x0, i=d.idx;
    if(dx<-50) i=d.idx+1; else if(dx>50) i=d.idx-1;
    goSlide(d.h, i, {duration:1});
  });
  doc.addEventListener('click', function(e){if(suppressClick){e.preventDefault(); e.stopPropagation(); suppressClick=false;}}, true);

  /* ---------- slide actions ---------- */
  function slideItem(s){
    var det=s.classList.contains('is-detail'), d=s.dataset;
    return {low:$('.art img', s).currentSrc||$('.art img', s).src, full:d.full, fw:+d.fw, fh:+d.fh,
      det:d.detFull?{low:d.detFull, full:d.detFull, fw:+d.detFw, fh:+d.detFh}:null, showDet:det,
      en:d.en, zh:d.zh+'　'+d.size+' cm　布面油画', slide:s};
  }
  var allSlides=$$('.slide');
  function setDetail(s, on){
    var im=$('.art img', s), b=$('.act-det', s); if(!b) return;
    s.classList.toggle('is-detail', on); b.setAttribute('aria-pressed', on);
    im.classList.add('swap');
    setTimeout(function(){
      im.srcset=on?s.dataset.detSrcset:s.dataset.srcset; im.src=(on?s.dataset.detSrcset:s.dataset.srcset).split(' ')[0];
      var done=function(){im.classList.remove('swap')};
      if(im.complete) requestAnimationFrame(done); else im.addEventListener('load', done, {once:true});
    }, 420);
  }
  allSlides.forEach(function(s){
    $('.art', s).addEventListener('click', function(){Viewer.open(slideItem(s))});
    $('.act-full', s).addEventListener('click', function(){Viewer.open(slideItem(s))});
    $('.act-wall', s).addEventListener('click', function(){Wall.open(allSlides.indexOf(s))});
    var b=$('.act-det', s); if(b) b.addEventListener('click', function(){setDetail(s, !s.classList.contains('is-detail'))});
  });
  $$('.ideas .th').forEach(function(b){b.addEventListener('click', function(){
    var im=$('img', b); Viewer.open({low:im.currentSrc||im.src, full:b.dataset.full, fw:+b.dataset.fw, fh:+b.dataset.fh, en:b.dataset.en, zh:b.dataset.zh});
  })});

  /* ---------- full-screen viewer: zoom + pan, whole / detail ---------- */
  var Viewer=(function(){
    var box=$('#lightbox'), canvas=$('.lb-canvas', box), img=$('img', canvas), capEl=$('.lb-cap', box), pct=$('.lb-pct', box);
    var viewG=$('.lb-view', box), vbtn=$$('.lb-view button', box);
    var W=1, Hh=1, fit=1, s=1, tx=0, ty=0, open=false, lastFocus=null, ptrs={}, pinch=null, drag=null, item=null;
    function cw(){return canvas.clientWidth} function ch(){return canvas.clientHeight}
    function clampT(){
      var w=W*s, h=Hh*s;
      tx = w<=cw() ? (cw()-w)/2 : Math.min(0, Math.max(cw()-w, tx));
      ty = h<=ch() ? (ch()-h)/2 : Math.min(0, Math.max(ch()-h, ty));
    }
    function apply(anim){
      clampT();
      img.style.transition = anim&&!reduce ? 'transform .55s cubic-bezier(.22,.61,.12,1)' : 'none';
      img.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+s+')';
      pct.textContent=Math.round(s/fit*100)+'%';
    }
    function zoomAt(ns, cx, cy, anim){
      ns=Math.max(fit, Math.min(Math.max(fit*3, 1.6), ns));
      tx=cx-(cx-tx)*ns/s; ty=cy-(cy-ty)*ns/s; s=ns; apply(anim);
    }
    function reset(anim){
      var m=cw()<700;
      fit=Math.min(cw()*(m?1:.86)/W, ch()*(m?.66:.8)/Hh);
      s=fit; tx=(cw()-W*s)/2; ty=(ch()-Hh*s)/2*(m?.86:.94); apply(anim);
    }
    function zoomBy(f){zoomAt(s*f, cw()/2, ch()/2, true)}
    canvas.addEventListener('wheel', function(e){e.preventDefault(); var r=canvas.getBoundingClientRect();
      zoomAt(s*Math.exp(-e.deltaY*.0022), e.clientX-r.left, e.clientY-r.top, false);}, {passive:false});
    canvas.addEventListener('dblclick', function(e){var r=canvas.getBoundingClientRect();
      if(s>fit*1.05) reset(true); else zoomAt(fit*2.6, e.clientX-r.left, e.clientY-r.top, true);});
    canvas.addEventListener('pointerdown', function(e){
      canvas.setPointerCapture(e.pointerId); ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
      var k=Object.keys(ptrs);
      if(k.length===2){var a=ptrs[k[0]], b=ptrs[k[1]]; pinch={d:Math.hypot(a.x-b.x,a.y-b.y), s:s}; drag=null;}
      else {drag={x:e.clientX, y:e.clientY, tx:tx, ty:ty, t:Date.now()}; canvas.classList.add('drag');}
    });
    canvas.addEventListener('pointermove', function(e){
      if(!ptrs[e.pointerId]) return; ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
      var k=Object.keys(ptrs), r=canvas.getBoundingClientRect();
      if(pinch && k.length===2){var a=ptrs[k[0]], b=ptrs[k[1]];
        zoomAt(pinch.s*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d, (a.x+b.x)/2-r.left, (a.y+b.y)/2-r.top, false);}
      else if(drag){tx=drag.tx+e.clientX-drag.x; ty=drag.ty+e.clientY-drag.y; apply(false);}
    });
    function up(e){
      var tap = drag && Math.hypot(e.clientX-drag.x, e.clientY-drag.y)<6 && Date.now()-drag.t<300;
      delete ptrs[e.pointerId]; if(Object.keys(ptrs).length<2) pinch=null;
      drag=null; canvas.classList.remove('drag');
      if(tap && s<=fit*1.01){var r=img.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) close();}
    }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    $$('.lb-zoom button', box).forEach(function(b){b.addEventListener('click', function(){
      if(b.dataset.act==='reset') reset(true); else zoomBy(b.dataset.act==='in'?1.5:1/1.5);
    })});
    function show(useDet, anim){
      var v=useDet&&item.det?item.det:item;
      W=v.fw; Hh=v.fh; img.style.width=W+'px'; img.style.height=Hh+'px';
      img.src=v.low; img.dataset.want=v.full;
      if(v.full!==v.low){var hi=new Image(); hi.onload=function(){if(open && img.dataset.want===v.full) img.src=v.full}; hi.src=v.full;}
      vbtn.forEach(function(b){b.setAttribute('aria-pressed', (b.dataset.view==='detail')===!!(useDet&&item.det))});
      capEl.innerHTML='<em lang="en"></em><span></span>'; capEl.firstChild.textContent=item.en;
      capEl.lastChild.textContent=item.zh+(useDet&&item.det?'　局部':'');
      img.alt=item.zh; reset(false);
      if(anim && !reduce){img.animate([{opacity:0},{opacity:1}],{duration:500,easing:'ease'})}
    }
    vbtn.forEach(function(b){b.addEventListener('click', function(){
      var det=b.dataset.view==='detail'; if(!item || !item.det) return;
      show(det, true); if(item.slide && item.slide.classList.contains('is-detail')!==det) setDetail(item.slide, det);
    })});
    function openV(it){
      item=it; lastFocus=doc.activeElement; viewG.hidden=!it.det;
      box.hidden=false; open=true; lockScroll(true);
      show(!!it.showDet, false);
      requestAnimationFrame(function(){box.classList.add('open')});
      $('.lb-close', box).focus({preventScroll:true});
    }
    function close(){
      if(!open) return; open=false; box.classList.remove('open'); lockScroll(false);
      setTimeout(function(){if(!open) box.hidden=true}, 600);
      if(lastFocus) lastFocus.focus({preventScroll:true});
    }
    $('.lb-close', box).addEventListener('click', close);
    win.addEventListener('resize', function(){if(open) reset(false)});
    return {open:openV, close:close, zoomBy:zoomBy, isOpen:function(){return open}};
  })();

  /* ---------- view on wall: true scale above a 220 cm sofa ---------- */
  var Wall=(function(){
    var box=$('#vow'), art=$('.vow-art', box), aimg=$('img', art), cap=$('.vow-cap', box), count=$('.vow-count', box);
    var maxH=Math.max.apply(null, allSlides.map(function(s){return +s.dataset.hcm})), open=false, i=0, lastFocus=null;
    function scale(){
      var m=win.innerWidth<900, floor=Math.round(win.innerHeight*(m?.3:.13));
      var availH=win.innerHeight-floor-(m?150:110);
      var sc=Math.min(availH/(84+22+maxH+6), win.innerWidth*(m?.9:.62)/220);
      box.style.setProperty('--s', sc.toFixed(3)); box.style.setProperty('--floor', floor+'px');
    }
    function show(k, anim){
      i=(k+allSlides.length)%allSlides.length; var s=allSlides[i], d=s.dataset;
      var set=function(){
        art.style.setProperty('--wcm', d.wcm); art.style.setProperty('--hcm', d.hcm);
        aimg.src=d.srcset.split(' ')[0]; aimg.alt=d.zh;
        cap.innerHTML='<span class="n"></span><em lang="en"></em><span class="z"></span>';
        cap.children[0].textContent=d.no; cap.children[1].textContent=d.en; cap.children[2].textContent=d.zh+'　'+d.size+' cm　价格私询';
        count.textContent=d.no+' / '+(allSlides.length<10?'0':'')+allSlides.length;
        art.classList.remove('swap');
      };
      if(anim && !reduce){art.classList.add('swap'); setTimeout(set, 380);} else set();
    }
    function openW(k){lastFocus=doc.activeElement; scale(); show(k,false); box.hidden=false; open=true; lockScroll(true);
      requestAnimationFrame(function(){box.classList.add('open')}); $('.vow-close', box).focus({preventScroll:true});}
    function close(){if(!open) return; open=false; box.classList.remove('open'); lockScroll(false);
      setTimeout(function(){if(!open) box.hidden=true}, 600); if(lastFocus) lastFocus.focus({preventScroll:true});}
    $('.vow-close', box).addEventListener('click', close);
    $('.vow-prev', box).addEventListener('click', function(){show(i-1,true)});
    $('.vow-next', box).addEventListener('click', function(){show(i+1,true)});
    var sx=null; box.addEventListener('touchstart', function(e){sx=e.touches[0].clientX}, {passive:true});
    box.addEventListener('touchend', function(e){if(sx===null) return; var dx=e.changedTouches[0].clientX-sx; sx=null; if(Math.abs(dx)>50) show(i+(dx<0?1:-1), true)});
    win.addEventListener('resize', function(){if(open) scale()});
    return {open:openW, close:close, prev:function(){show(i-1,true)}, next:function(){show(i+1,true)}, isOpen:function(){return open}};
  })();

  /* ---------- keyboard ---------- */
  doc.addEventListener('keydown', function(e){
    if(Viewer.isOpen()){
      if(e.key==='Escape') Viewer.close();
      else if(e.key==='+'||e.key==='=') Viewer.zoomBy(1.4);
      else if(e.key==='-') Viewer.zoomBy(1/1.4);
      return;
    }
    if(Wall.isOpen()){
      if(e.key==='Escape') Wall.close(); else if(e.key==='ArrowLeft') Wall.prev(); else if(e.key==='ArrowRight') Wall.next();
      return;
    }
    if(menuOpen){ if(e.key==='Escape') closeMenu(); return; }
    if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    var h=activeHall(); if(!h) return;
    e.preventDefault(); goSlide(h, h.idx+(e.key==='ArrowRight'?1:-1));
  });

  /* ---------- custom cursor ---------- */
  var cur=$('.cursor'), ring=cur&&$('.c-ring b', cur), mx=-100, my=-100, cx=-100, cy=-100, curOn=false;
  if(fine && cur){
    root.classList.add('has-cursor'); curOn=true;
    win.addEventListener('pointermove', function(e){
      if(e.pointerType!=='mouse') return; mx=e.clientX; my=e.clientY; cur.classList.remove('is-hidden');
      var t=e.target, lab=t.closest&&t.closest('[data-cursor]'), wall=hz&&t.closest&&t.closest('[data-cursor-wall]');
      var link=t.closest && t.closest('a,button:not(.art):not(.th)');
      var text=lab?lab.dataset.cursor:(wall&&!link?wall.dataset.cursorWall:'');
      if(lab && lab.classList.contains('lb-canvas') && !dragging) text='';
      cur.classList.toggle('is-label', !!text);
      if(text && ring.textContent!==text) ring.textContent=text;
    }, {passive:true});
    doc.addEventListener('mouseleave', function(){cur.classList.add('is-hidden')});
  }

  /* ---------- frame loop ---------- */
  var lastY=-1;
  function frame(t){
    if(lenis) lenis.raf(t);
    var y=scrollY();
    if(y!==lastY){lastY=y; measure(); updateBar(); updateCur(); if(hz) halls.forEach(updateHall); else halls.forEach(function(h){updateHall(h)}); scheduleSnap();}
    if(curOn){var k=reduce?1:.2; cx+=(mx-cx)*k; cy+=(my-cy)*k; cur.style.transform='translate3d('+cx.toFixed(1)+'px,'+cy.toFixed(1)+'px,0)';}
    requestAnimationFrame(frame);
  }
  setMode(); measure(); halls.forEach(updateHall); updateBar();
  requestAnimationFrame(frame);
  var rT=null, lastW=vw;
  win.addEventListener('resize', function(){clearTimeout(rT); rT=setTimeout(function(){
    setMode(); measure(); lastY=-1;
    if(win.innerWidth!==lastW){lastW=win.innerWidth; splitAll();}
  }, 120)});
  win.addEventListener('load', function(){measure(); lastY=-1});
})();
