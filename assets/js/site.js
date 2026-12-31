(function(){
  var doc=document, root=doc.documentElement;
  root.classList.remove('no-js');
  var $=function(s,c){return (c||doc).querySelector(s)}, $$=function(s,c){return Array.prototype.slice.call((c||doc).querySelectorAll(s))};

  /* ---------- top bar ---------- */
  var bar=$('.topbar'), hero=$('#hero'), menuBtn=$('.menu-btn');
  function onScroll(){bar.classList.toggle('solid', window.scrollY > hero.offsetHeight - 80);}
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
  menuBtn.addEventListener('click', function(){
    var open=!bar.classList.contains('open');
    bar.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? '关闭目录' : '打开目录');
  });
  $$('.menu a').forEach(function(a){a.addEventListener('click', function(){bar.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false);});});

  /* ---------- reveal + current section ---------- */
  var sections=$$('main > section');
  if('IntersectionObserver' in window){
    var rio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in'); rio.unobserve(e.target);}})},{threshold:.18});
    sections.forEach(function(s){rio.observe(s)});
    var links={}; $$('.menu a').forEach(function(a){links[a.getAttribute('href').slice(1)]=a});
    var nio=new IntersectionObserver(function(es){es.forEach(function(e){
      var a=links[e.target.id]; if(!a) return;
      if(e.isIntersecting){$$('.menu a.cur').forEach(function(x){x.classList.remove('cur')}); a.classList.add('cur');}
    })},{rootMargin:'-45% 0px -50% 0px'});
    sections.forEach(function(s){if(s.id) nio.observe(s)});
  } else sections.forEach(function(s){s.classList.add('in')});

  /* ---------- halls ---------- */
  var halls=$$('.hall').map(function(el){
    var slides=$$('.slide', el), h={el:el, slides:slides, i:0,
      prev:$('.prev', el), next:$('.next', el), cur:$('.hall-count .cur', el), ticks:$$('.ticks li', el)};
    function src(s){return s.classList.contains('is-detail') ? s.dataset.detWall : s.dataset.wall;}
    function load(s){
      if(!s) return; var im=$('.wall img', s), want=src(s);
      if(im.getAttribute('src') === want) return;
      im.classList.remove('ready');
      im.onload=function(){im.classList.add('ready')};
      im.src=want;
      if(im.complete && im.naturalWidth) im.classList.add('ready');
    }
    h.load=load;
    h.go=function(n){
      if(n<0 || n>=slides.length || n===h.i && slides[n].classList.contains('active')) return;
      slides[h.i].classList.remove('active'); h.i=n; slides[n].classList.add('active');
      load(slides[n]); load(slides[n+1]); load(slides[n-1]);
      h.prev.disabled = n===0; h.next.disabled = n===slides.length-1;
      h.cur.textContent=(n<9?'0':'')+(n+1);
      h.ticks.forEach(function(t,k){t.classList.toggle('on', k===n)});
    };
    h.prev.addEventListener('click', function(){h.go(h.i-1)});
    h.next.addEventListener('click', function(){h.go(h.i+1)});
    h.prev.disabled=true;
    slides.forEach(function(s){
      $$('.vt', s).forEach(function(b){b.addEventListener('click', function(){
        var det=b.dataset.view==='detail';
        s.classList.toggle('is-detail', det);
        $$('.vt', s).forEach(function(x){var on=x===b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on)});
        load(s);
      })});
      $('.art-btn', s).addEventListener('click', function(){
        if(moved) return;
        var det=s.classList.contains('is-detail');
        var cap=s.dataset.cap.split('|');
        Lightbox.open(det?s.dataset.detWall:s.dataset.wall, det?s.dataset.detFull:s.dataset.full,
          +(det?s.dataset.detFw:s.dataset.fw), +(det?s.dataset.detFh:s.dataset.fh), cap[0], cap[1]+(det?' · 局部':''));
      });
    });
    /* swipe (touch / pen / mouse drag) */
    var stage=$('.stage', el), x0=null, y0=0, moved=false;
    stage.addEventListener('pointerdown', function(e){if(e.button) return; x0=e.clientX; y0=e.clientY; moved=false;});
    stage.addEventListener('pointermove', function(e){if(x0!==null && Math.abs(e.clientX-x0)>10) moved=true;});
    stage.addEventListener('pointerup', function(e){
      if(x0===null) return; var dx=e.clientX-x0, dy=e.clientY-y0; x0=null;
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.2) h.go(h.i+(dx<0?1:-1));
      setTimeout(function(){moved=false}, 0);
    });
    stage.addEventListener('pointercancel', function(){x0=null});
    $$('img', stage).forEach(function(im){im.addEventListener('dragstart', function(e){e.preventDefault()})});
    return h;
  });
  /* lazy: load a hall's first slides only when it approaches the viewport */
  if('IntersectionObserver' in window){
    var hio=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting) return; var h=halls.filter(function(x){return x.el===e.target})[0];
      h.load(h.slides[h.i]); h.load(h.slides[h.i+1]); hio.unobserve(e.target);
    })},{rootMargin:'100% 0px'});
    halls.forEach(function(h){hio.observe(h.el)});
  } else halls.forEach(function(h){h.load(h.slides[0])});

  function hallInView(){
    var best=null, bestV=0, vh=window.innerHeight;
    halls.forEach(function(h){var r=h.el.getBoundingClientRect(), v=Math.min(r.bottom,vh)-Math.max(r.top,0); if(v>bestV){bestV=v; best=h;}});
    return bestV>vh*.4 ? best : null;
  }
  doc.addEventListener('keydown', function(e){
    if(Lightbox.isOpen()){
      if(e.key==='Escape') Lightbox.close();
      else if(e.key==='+'||e.key==='=') Lightbox.zoomBy(1.4);
      else if(e.key==='-') Lightbox.zoomBy(1/1.4);
      return;
    }
    if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    var h=hallInView(); if(!h) return;
    e.preventDefault(); h.go(h.i+(e.key==='ArrowRight'?1:-1));
  });

  /* sold references open in the same viewer */
  $$('.ideas .th').forEach(function(b){b.addEventListener('click', function(){
    var cap=b.dataset.cap.split('|'), im=$('img', b);
    Lightbox.open(im.currentSrc||im.src, b.dataset.full, +b.dataset.fw, +b.dataset.fh, cap[0], cap[1]);
  })});

  /* ---------- lightbox: zoom + pan ---------- */
  var Lightbox=(function(){
    var box=$('#lightbox'), canvas=$('.lb-canvas', box), img=$('img', canvas), capEl=$('.lb-cap', box), pct=$('.lb-pct', box);
    var W=1, Hh=1, fit=1, s=1, tx=0, ty=0, open=false, lastFocus=null, ptrs={}, pinch=null, drag=null;
    function vw(){return canvas.clientWidth} function vh(){return canvas.clientHeight}
    function clamp(){
      var w=W*s, h=Hh*s;
      tx = w<=vw() ? (vw()-w)/2 : Math.min(0, Math.max(vw()-w, tx));
      ty = h<=vh() ? (vh()-h)/2 : Math.min(0, Math.max(vh()-h, ty));
    }
    function apply(anim){
      clamp();
      img.style.transition = anim ? 'transform .45s cubic-bezier(.2,.7,.2,1)' : 'none';
      img.style.transform='translate('+tx+'px,'+ty+'px) scale('+s+')';
      pct.textContent=Math.round(s/fit*100)+'%';
    }
    function zoomAt(ns, cx, cy, anim){
      ns=Math.max(fit, Math.min(Math.max(fit*2, 1.5), ns));
      tx=cx-(cx-tx)*ns/s; ty=cy-(cy-ty)*ns/s; s=ns; apply(anim);
    }
    function reset(anim){
      var mobile=vw()<700;
      fit=Math.min(vw()*(mobile?1:.9)/W, vh()*(mobile?.72:.84)/Hh);
      s=fit; tx=(vw()-W*s)/2; ty=(vh()-Hh*s)/2; apply(anim);
    }
    canvas.addEventListener('wheel', function(e){e.preventDefault(); var r=canvas.getBoundingClientRect();
      zoomAt(s*Math.exp(-e.deltaY*.0022), e.clientX-r.left, e.clientY-r.top, false);}, {passive:false});
    canvas.addEventListener('dblclick', function(e){var r=canvas.getBoundingClientRect();
      if(s>fit*1.05) reset(true); else zoomAt(fit*3, e.clientX-r.left, e.clientY-r.top, true);});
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
      /* single tap outside the picture at fit size closes */
      if(tap && s<=fit*1.01){var r=img.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) close();}
    }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    $$('.lb-tools button', box).forEach(function(b){b.addEventListener('click', function(){
      if(b.dataset.act==='reset') reset(true); else zoomBy(b.dataset.act==='in'?1.5:1/1.5);
    })});
    function zoomBy(f){zoomAt(s*f, vw()/2, vh()/2, true)}
    $('.lb-close', box).addEventListener('click', close);
    window.addEventListener('resize', function(){if(open) reset(false)});
    function openLB(low, full, fw, fh, en, zh){
      lastFocus=doc.activeElement; W=fw; Hh=fh;
      img.style.width=W+'px'; img.style.height=Hh+'px'; img.style.left='0'; img.style.top='0';
      img.src=low; img.alt=zh;
      var hi=new Image(); hi.onload=function(){if(open && img.dataset.want===full) img.src=full}; img.dataset.want=full; hi.src=full;
      capEl.innerHTML='<em lang="en"></em><span></span>'; capEl.firstChild.textContent=en; capEl.lastChild.textContent=zh;
      box.hidden=false; open=true; root.style.overflow='hidden';
      reset(false); requestAnimationFrame(function(){box.classList.add('open')});
      $('.lb-close', box).focus({preventScroll:true});
    }
    function close(){
      if(!open) return; open=false; box.classList.remove('open'); root.style.overflow='';
      setTimeout(function(){if(!open) box.hidden=true}, 450);
      if(lastFocus) lastFocus.focus({preventScroll:true});
    }
    return {open:openLB, close:close, zoomBy:zoomBy, isOpen:function(){return open}};
  })();
})();
