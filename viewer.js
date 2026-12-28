/* Non-scripted readers can always follow the original image links. */
(() => {
  const header = document.querySelector('header.top');
  const toTop = document.querySelector('.to-top');
  if (header && toTop && 'IntersectionObserver' in window) {
    toTop.hidden = true;
    new IntersectionObserver(([entry]) => {
      toTop.hidden = entry.isIntersecting;
    }).observe(header);
  }
  // Older bookmarks point to the former section on the home page.
  if (document.body.classList.contains('home')) {
    const openAbout = () => { if (location.hash === '#about') location.replace('about.html'); };
    window.addEventListener('hashchange',openAbout);
    openAbout();
  }
  // Existing bookmarks for the short projects now point to their feature gallery.
  if (document.getElementById('features')) {
    const openFeatures = () => {
      if (location.hash === '#process' || location.hash === '#final-product') location.replace('#features');
    };
    window.addEventListener('hashchange',openFeatures);
    openFeatures();
  }
  const links = Array.from(document.querySelectorAll('a[data-zoom]'));
  if (!links.length || !window.HTMLDialogElement) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer';
  dialog.setAttribute('aria-labelledby','photo-title');
  dialog.innerHTML = `<div class="viewer-tools">
    <strong id="photo-title"></strong>
    <div class="paging">
      <button type="button" data-act="prev" aria-label="이전 이미지">‹</button>
      <span aria-live="polite"></span>
      <button type="button" data-act="next" aria-label="다음 이미지">›</button>
    </div>
    <div class="magnify">
      <button type="button" data-act="minus" aria-label="이미지 축소">−</button>
      <button type="button" data-act="fit" aria-label="화면에 맞추기" title="화면에 맞추기">100%</button>
      <button type="button" data-act="plus" aria-label="이미지 확대">+</button>
    </div>
    <button type="button" data-act="close" aria-label="이미지 닫기" autofocus>×</button>
  </div>
  <div class="viewer-space" tabindex="0" aria-label="확대 이미지">
    <div class="viewer-plane"></div>
  </div>`;
  document.body.append(dialog);
  const stage = dialog.querySelector('.viewer-space');
  const plane = stage.querySelector('.viewer-plane');
  const picture = new Image();
  picture.draggable = false;
  const paging = dialog.querySelector('.paging');
  const tools = Object.fromEntries([...dialog.querySelectorAll('button')].map(b => [b.dataset.act,b]));
  const baseLevels = [1, 1.5, 2, 3, 4, 6];
  let levels = baseLevels;
  let opener, group, index, level=0, anchor, dragging, ignoreClick=false;
  const fitScale = () => Math.min((stage.clientWidth-26)/picture.naturalWidth,
                                  (stage.clientHeight-26)/picture.naturalHeight,1.6);
  function resize(next=level, point=null) {
    const x = point?.x ?? .5, y = point?.y ?? .5;
    level = Math.max(0,Math.min(next,levels.length-1));
    const zoom = levels[level];
    const fit = fitScale();
    if (!picture.naturalWidth || !fit) return;
    picture.style.width = Math.round(picture.naturalWidth * fit * zoom)+'px';
    picture.style.height = Math.round(picture.naturalHeight * fit * zoom)+'px';
    stage.scrollLeft = (stage.scrollWidth-picture.clientWidth)/2+picture.clientWidth*x-stage.clientWidth/2;
    stage.scrollTop = (stage.scrollHeight-picture.clientHeight)/2+picture.clientHeight*y-stage.clientHeight/2;
    dialog.classList.toggle('enlarged',level>0);
    tools.minus.disabled = level===0;
    tools.plus.disabled = level===levels.length-1;
    tools.fit.textContent = Math.round(zoom*100)+'%';
  }
  function show(i) {
    index = (i+group.length)%group.length;
    const a=group[index];
    level=0;
    picture.style.visibility='hidden';
    picture.alt=a.dataset.zoom;
    dialog.querySelector('strong').textContent=picture.alt;
    paging.hidden=group.length<2;
    paging.querySelector('span').textContent=(index+1)+' / '+group.length;
    picture.onload=()=>{
      // Long web pages open at reading width. Start wide dashboards at the upper left.
      levels=baseLevels;
      let initial=0;
      if(a.dataset.pageWidth){
        const available=stage.clientWidth-42;
        const width=Math.min(a.hasAttribute('data-dashboard')?Math.max(850,available):available,Number(a.dataset.pageWidth));
        const scale=width/(fitScale()*picture.naturalWidth);
        if(scale>1.08){
          levels=baseLevels.filter(v=>Math.abs(v-scale)>.08).concat(scale).sort((x,y)=>x-y);
          initial=levels.indexOf(scale);
        }
      }
      resize(initial,{x:a.hasAttribute('data-dashboard')?0:.5,y:0});
      picture.style.visibility='visible';
    };
    picture.onerror=()=>{picture.style.visibility='visible';picture.alt='이미지를 열 수 없습니다.';};
    picture.src=a.href;
    if(!picture.isConnected) plane.append(picture);
  }
  for (const a of links) a.addEventListener('click',e=>{
    if (e.button!==0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !dialog.showModal) return;
    e.preventDefault();
    opener=a;
    group=links.filter(b=>b.dataset.group===a.dataset.group);
    document.documentElement.classList.add('viewing');
    dialog.showModal();
    show(group.indexOf(a));
  });
  dialog.addEventListener('close',()=>{
    document.documentElement.classList.remove('viewing');
    picture.onload=null;
    picture.onerror=null;
    picture.remove();
    picture.removeAttribute('src');
    opener?.focus({preventScroll:true});
  });
  const actions={
    close:()=>dialog.close(), prev:()=>show(index-1), next:()=>show(index+1),
    minus:()=>resize(level-1), plus:()=>resize(level+1), fit:()=>resize(0)
  };
  for(const [key,button] of Object.entries(tools))button.onclick=actions[key];
  dialog.onkeydown=e=>{
    const key=({ArrowLeft:'prev',ArrowRight:'next','+':'plus','=':'plus','-':'minus','0':'fit'})[e.key];
    if(!key || e.ctrlKey || e.metaKey || e.altKey || (key==='prev'||key==='next')&&(group.length===1||stage.scrollWidth>stage.clientWidth))return;
    e.preventDefault(); actions[key]();
  };
  picture.onpointerdown=e=>{
    ignoreClick=false;
    if(level===0||e.button!==0||e.pointerType!=='mouse')return;
    anchor=[e.clientX,e.clientY,stage.scrollLeft,stage.scrollTop];
    dragging=e.pointerId;
    picture.setPointerCapture(e.pointerId);
  };
  picture.onpointermove=e=>{
    if(e.pointerId!==dragging)return;
    const dx=e.clientX-anchor[0],dy=e.clientY-anchor[1];
    if(Math.abs(dx)+Math.abs(dy)>4)ignoreClick=true;
    if(ignoreClick){stage.scrollLeft=anchor[2]-dx;stage.scrollTop=anchor[3]-dy;}
  };
  picture.onlostpointercapture=picture.onpointercancel=()=>{dragging=undefined;};
  stage.onclick=e=>{
    if(ignoreClick){ignoreClick=false;return;}
    if(e.target!==picture){dialog.close();return;}
    const box=picture.getBoundingClientRect();
    resize(level===0?2:0,{x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height});
  };
  window.addEventListener('resize',()=>{if(dialog.open)resize();});
})();
