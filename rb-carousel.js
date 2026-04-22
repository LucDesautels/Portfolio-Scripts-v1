(function(){
  var N=5, T=4000, K=40;
  var idx=0, paused=false, t=0;

  function q(s){return document.querySelectorAll(s)}
  function id(s){return document.getElementById(s)}

  // Show slide i on column c, optionally skip syncing other col
  function show(c,i,noSync){
    // Images
    q('#rb-car-'+c+' img').forEach(function(m,j){
      m.style.opacity = j===i ? '1' : '0';
    });
    // Caption
    var imgs = q('#rb-car-'+c+' img');
    var cap = id('rb-cap-'+c);
    if(cap && imgs[i]) cap.textContent = imgs[i].getAttribute('data-caption')||'';
    // Progress bars
    q('#rb-prog-'+c+' .rb-fill').forEach(function(f,j){
      f.style.width = j<i ? '100%' : j===i ? Math.round(t/T*100)+'%' : '0%';
    });
    // Row highlight
    q('#rb-rows-'+c+' .rb-row').forEach(function(r,j){
      r.classList.toggle('rb-row-active', j===i);
    });
    if(!noSync){
      idx=i;
    }
  }

  // Tick every K ms
  function tick(){
    if(paused) return;
    t += K;
    if(t >= T){
      t = 0;
      var n = (idx+1)%N;
      idx = n;
      show('sailfish', n, true);
      show('ftc', n, true);
    } else {
      var pct = Math.round(t/T*100)+'%';
      ['sailfish','ftc'].forEach(function(c){
        var fills = q('#rb-prog-'+c+' .rb-fill');
        if(fills[idx]) fills[idx].style.width = pct;
      });
    }
  }

  // Equal height rows
  function eqRows(){
    var a=q('#rb-rows-sailfish .rb-row'), b=q('#rb-rows-ftc .rb-row');
    for(var i=0;i<N;i++){
      if(!a[i]||!b[i]) continue;
      a[i].style.minHeight=''; b[i].style.minHeight='';
      var h = Math.max(a[i].offsetHeight, b[i].offsetHeight);
      a[i].style.minHeight=h+'px'; b[i].style.minHeight=h+'px';
    }
  }

  // Hover with 500ms delay
  var hoverTimer=null;
  function bindRows(){
    ['sailfish','ftc'].forEach(function(c){
      q('#rb-rows-'+c+' .rb-row').forEach(function(r){
        r.addEventListener('mouseenter', function(){
          clearTimeout(hoverTimer);
          hoverTimer = setTimeout(function(){
            var i = +r.getAttribute('data-idx');
            paused = true;
            t = 0;
            idx = i;
            show('sailfish', i, true);
            show('ftc', i, true);
          }, 500);
        });
        r.addEventListener('mouseleave', function(){
          clearTimeout(hoverTimer);
          paused = false;
        });
        r.addEventListener('click', function(){
          var i = +r.getAttribute('data-idx');
          openLB(c, i);
        });
      });
      var car = id('rb-car-'+c);
      if(car) car.addEventListener('click', function(){ openLB(c, idx); });
    });
  }

  // ---- LIGHTBOX ----
  var lbCol, lbIdx, lbT=0, lbIv=null, tutDone=false;

  function buildLB(){
    var o = document.createElement('div');
    o.id='rblb';
    o.style.cssText='display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.93);flex-direction:column;align-items:stretch';

    // Progress bar row
    var bar = document.createElement('div');
    bar.id='lbbar';
    bar.style.cssText='display:flex;gap:4px;padding:14px 5% 8px;flex-shrink:0';
    for(var i=0;i<N;i++){
      var seg=document.createElement('div');
      seg.style.cssText='flex:1;height:3px;background:#333;border-radius:2px;overflow:hidden';
      var fill=document.createElement('div');
      fill.style.cssText='height:100%;background:#fff;width:0%;transition:none';
      seg.appendChild(fill); bar.appendChild(seg);
    }
    o.appendChild(bar);

    // Body
    var body=document.createElement('div');
    body.style.cssText='flex:1;display:flex;gap:32px;padding:0 5% 32px;min-height:0;align-items:center';

    // Image wrapper
    var iw=document.createElement('div');
    iw.style.cssText='position:relative;flex:1.4;display:flex;align-items:center;min-height:0';
    var img=document.createElement('img');
    img.id='lbimg';
    img.style.cssText='width:100%;max-height:70vh;border-radius:8px;object-fit:cover;display:block';
    var hl=document.createElement('div');
    hl.id='lbhl';
    hl.style.cssText='position:absolute;inset:0;width:50%;cursor:w-resize';
    var hr=document.createElement('div');
    hr.id='lbhr';
    hr.style.cssText='position:absolute;top:0;bottom:0;right:0;width:50%;cursor:e-resize';
    iw.appendChild(img); iw.appendChild(hl); iw.appendChild(hr);

    // Info panel
    var info=document.createElement('div');
    info.style.cssText='flex:1;color:#fff;display:flex;flex-direction:column;justify-content:center';
    ['lbrowlbl','lbrowtitle','lbrowtext','lbcap'].forEach(function(sid,j){
      var el=document.createElement(j===1?'div':j===2?'p':'div');
      el.id=sid;
      if(j===0) el.style.cssText='font-size:11px;text-transform:uppercase;letter-spacing:2px;color:#888;margin-bottom:6px';
      if(j===1) el.style.cssText='font-size:24px;font-weight:600;margin-bottom:12px';
      if(j===2) el.style.cssText='font-size:15px;line-height:1.65;color:#aaa;margin-bottom:16px';
      if(j===3) el.style.cssText='font-size:12px;color:#666;font-style:italic';
      info.appendChild(el);
    });

    body.appendChild(iw); body.appendChild(info);
    o.appendChild(body);

    // X button
    var x=document.createElement('button');
    x.id='lbx';
    x.innerHTML='&#x2715;';
    x.style.cssText='position:fixed;top:14px;right:20px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);color:#fff;width:34px;height:34px;border-radius:50%;font-size:15px;cursor:pointer;z-index:10;display:flex;align-items:center;justify-content:center';
    o.appendChild(x);

    // Tutorial overlay
    var tut=document.createElement('div');
    tut.id='lbtut';
    tut.style.cssText='display:none;position:absolute;inset:0;background:rgba(0,0,0,.72);z-index:20;flex-direction:column;align-items:center;justify-content:center;color:#fff';
    tut.innerHTML='<div style="display:flex;gap:80px;margin-bottom:16px"><div style="text-align:center"><div style="font-size:42px">&#8592;</div><p style="font-size:13px;color:#ccc;margin-top:4px">Previous</p></div><div style="text-align:center"><div style="font-size:42px">&#8594;</div><p style="font-size:13px;color:#ccc;margin-top:4px">Next</p></div></div><p style="font-size:12px;color:#888">Click to dismiss</p>';
    o.appendChild(tut);

    document.body.appendChild(o);

    x.onclick = closeLB;
    o.addEventListener('click', function(e){ if(e.target===o) closeLB(); });
    id('lbhl').onclick = function(){ lbNav(-1); };
    id('lbhr').onclick = function(){ lbNav(1); };
    tut.addEventListener('click', function(){ tut.style.display='none'; }, true);
  }

  function lbUpdateBars(){
    var fills = id('lbbar').querySelectorAll('div div');
    fills.forEach(function(f,j){
      f.style.width = j < lbIdx ? '100%' : '0%';
    });
    lbT = 0;
    clearInterval(lbIv);
    lbIv = setInterval(function(){
      lbT += K;
      if(lbT >= T){
        lbNav(1);
      } else {
        var fills2 = id('lbbar').querySelectorAll('div div');
        if(fills2[lbIdx]) fills2[lbIdx].style.width = Math.round(lbT/T*100)+'%';
      }
    }, K);
  }

  function lbUpdate(){
    var imgs = q('#rb-car-'+lbCol+' img');
    var rows = q('#rb-rows-'+lbCol+' .rb-row');
    var img = imgs[lbIdx], row = rows[lbIdx];
    id('lbimg').src = img ? img.src : '';
    id('lbcap').textContent = img ? (img.getAttribute('data-caption')||'') : '';
    id('lbrowlbl').textContent = row ? row.querySelector('.rb-row-lbl').textContent : '';
    id('lbrowtitle').textContent = row ? row.querySelector('.rb-row-title').textContent : '';
    id('lbrowtext').textContent = row ? row.querySelector('.rb-row-text').textContent : '';
    lbUpdateBars();
  }

  function lbNav(d){
    lbIdx = (lbIdx + d + N) % N;
    lbUpdate();
  }

  function closeLB(){
    clearInterval(lbIv);
    id('rblb').style.display = 'none';
  }

  function openLB(c, i){
    lbCol=c; lbIdx=i;
    id('rblb').style.display='flex';
    lbUpdate();
    if(!tutDone){
      tutDone=true;
      var tut=id('lbtut');
      tut.style.display='flex';
      setTimeout(function(){ tut.style.display='none'; }, 2500);
    }
  }

  // ---- INIT ----
  document.addEventListener('DOMContentLoaded', function(){
    buildLB();
    show('sailfish', 0, true);
    show('ftc', 0, true);
    setInterval(tick, K);
    setTimeout(eqRows, 400);
    bindRows();
  });

})();
