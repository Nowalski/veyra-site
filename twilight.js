// The sky is independent from the rest of the site. It can fail to load without blocking the tour.
(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const art = document.getElementById('panorama');
  const canvas = document.getElementById('starlight');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || root.classList.contains('still');
  const reveals = new Set();
  const entering = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      entering.unobserve(target);
      if (still() || target.getBoundingClientRect().top < 80) continue;
      const siblings = target.parentElement;
      const order = siblings.matches('.bento,.hush,.isles') ? [...siblings.children].indexOf(target) % 3 : 0;
      const reveal = target.animate(
        [{opacity:.28, transform:'translateY(31px)'}, {opacity:1, transform:'none'}],
        {duration:680, delay:order * 55, easing:'cubic-bezier(.17,.83,.28,1)', fill:'backwards'});
      reveals.add(reveal);
      reveal.oncancel = reveal.onfinish = () => reveals.delete(reveal);
      target.addEventListener('focusin', () => reveal.cancel(), {once:true});
    }
  }, {rootMargin:'0px 0px 45px'});
  if (Element.prototype.animate) {
    document.querySelectorAll('#demo > div,section .head,.bento article,.hush article,.isles li,.build,.bot-copy,.bot-demo,.judge,.langs,.route .card,.shore .wrap')
      .forEach(node => entering.observe(node));
  }
  function stopReveals() { if (still()) for (const a of reveals) a.cancel(); }
  new MutationObserver(stopReveals).observe(root, {attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change', stopReveals);

  const ctx = canvas.getContext('2d');
  if (!ctx || !window.WebAssembly) return;
  // Cache the two light textures. Rendering a frame never reads pixels back from the canvas.
  function glow(warm) {
    const c = document.createElement('canvas');
    c.width = c.height = 72;
    const pen = c.getContext('2d'), fill = pen.createRadialGradient(36,36,0,36,36,36);
    fill.addColorStop(0,'#fff');
    fill.addColorStop(.10, warm ? '#fff3aa' : '#edf6ff');
    fill.addColorStop(.18, warm ? '#ffba6399' : '#96cbff88');
    fill.addColorStop(.42, warm ? '#ffa03d44' : '#8d94ff35');
    fill.addColorStop(1, warm ? '#ff853000' : '#8d94ff00');
    pen.fillStyle = fill;
    pen.fillRect(0,0,72,72);
    return c;
  }
  const pearl = glow(false), gold = glow(true);
  const env = {
    v_light(kind, x, y, radius, alpha) {
      ctx.globalAlpha = alpha;
      if (kind === 0) {
        ctx.fillStyle = '#e5ecff';
        ctx.beginPath();
        ctx.arc(x,y,radius,0,2*Math.PI);
        ctx.fill();
        return;
      }
      const r = radius * (kind === 2 ? 8 : 5);
      ctx.drawImage(kind === 2 ? gold : pearl, x-r, y-r, 2*r, 2*r);
      if (kind === 1) {
        ctx.fillStyle='#f4f6ff';
        ctx.beginPath();
        ctx.moveTo(x-r*.62,y);
        ctx.quadraticCurveTo(x,y,x,y-r);
        ctx.quadraticCurveTo(x,y,x+r*.62,y);
        ctx.quadraticCurveTo(x,y,x,y+r);
        ctx.quadraticCurveTo(x,y,x-r*.62,y);
        ctx.fill();
      }
    },
    v_stroke(kind,x,y,tx,ty,alpha) {
      ctx.globalAlpha = alpha;
      if (kind === 1) {
        const grad=ctx.createLinearGradient(x,y,tx,ty);
        grad.addColorStop(0,'#ffffff');
        grad.addColorStop(.22,'#bde5ffc9');
        grad.addColorStop(1,'#98a9ff00');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.45;
      } else if (kind === 2) {
        ctx.strokeStyle = '#fff5e0';
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.6;
      } else {
        ctx.strokeStyle = '#c2caff';
        ctx.lineWidth = .85;
      }
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(tx,ty);
      ctx.stroke();
    },
    v_beacon(x,y,length,slope,alpha) {
      if (alpha < .005) return;
      const end = x+length, center = y+slope*length, spread = length*.11;
      const grad = ctx.createLinearGradient(x,y,end,center);
      grad.addColorStop(0,'#fff0a9');
      grad.addColorStop(.4,'#ffdda8bb');
      grad.addColorStop(1,'#ffeeb300');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(end,center+spread);
      ctx.lineTo(end,center-spread);
      ctx.fill();
    },
    v_fold(x,y,size,angle,alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.scale(size, size);
      ctx.fillStyle = '#fff9ea';
      ctx.beginPath();
      ctx.moveTo(-.54,-.45);
      ctx.lineTo(.62,0);
      ctx.lineTo(-.54,.37);
      ctx.lineTo(-.3,0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle='#8a86ce';
      ctx.beginPath();
      ctx.moveTo(-.3,0);
      ctx.lineTo(.62,0);
      ctx.lineTo(-.54,.37);
      ctx.fill();
      ctx.fillStyle='#dbdafd';
      ctx.beginPath();
      ctx.moveTo(-.12,.02);
      ctx.lineTo(.62,0);
      ctx.lineTo(-.31,.5);
      ctx.fill();
      ctx.restore();
    },
    v_flight(x,y,r,tilt,flap) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(tilt);
      ctx.scale(r,r);
      ctx.globalAlpha = .89;
      ctx.fillStyle = '#33245f';
      ctx.beginPath();
      ctx.moveTo(-1,-.42*flap);
      ctx.quadraticCurveTo(-.43,-.23,0,0);
      ctx.quadraticCurveTo(.49,-.4,.92,-.6*flap);
      ctx.quadraticCurveTo(.28,-.22,0,.19);
      ctx.quadraticCurveTo(-.3,-.03,-1,-.42*flap);
      ctx.fill();
      ctx.restore();
    }
  };

  async function init() {
    // Portable downloads carry the same binary inside the document for file://.
    const inline = document.getElementById('sky-module');
    let bytes;
    if (inline) bytes = Uint8Array.from(atob(inline.textContent), c => c.charCodeAt(0));
    else {
      const response = await fetch(new URL('sky.wasm', art.src));
      if (!response.ok) throw new Error('Sky module missing');
      bytes = await response.arrayBuffer();
    }
    const {instance:{exports:scene}} = await WebAssembly.instantiate(bytes, {env});
    scene.__wasm_call_ctors?.();
    let width, height, offset, artHeight, clock = 0;
    let pointerX = -1000, pointerY = -1000, hitX = 0, hitY = 0, hitTime = -10;
    let visible = false, frame = 0, previous;
    function draw() {
      ctx.clearRect(0,0,width,height);
      scene.v_frame(clock,width,height,offset,artHeight,pointerX,pointerY,hitX,hitY,clock-hitTime);
    }
    function resize() {
      width=hero.clientWidth;
      height=hero.clientHeight;
      offset=art.offsetTop;
      artHeight=art.offsetHeight;
      const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2800000 / (width*height)));
      canvas.width = Math.round(width*scale);
      canvas.height = Math.round(height*scale);
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      draw();
    }
    const active = () => visible && !document.hidden && !still();
    function tick(now) {
      frame = 0;
      if (!active()) return;
      const dt = previous === undefined ? 0 : now-previous;
      if (previous === undefined || dt >= 1000/60-1) {
        clock += Math.min(dt, 70)/1000;
        previous = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = undefined;
      if (active()) frame = requestAnimationFrame(tick);
    }
    function leave() { pointerX = pointerY = -1000; }
    hero.addEventListener('pointermove', e => {
      if (!active() || e.pointerType === 'touch') return;
      const bounds = hero.getBoundingClientRect();
      pointerX = e.clientX-bounds.x;
      pointerY = e.clientY-bounds.y;
    }, {passive:true});
    hero.addEventListener('pointerleave', leave);
    hero.addEventListener('pointerdown', e => {
      if (!active() || e.button !== 0 || e.target.closest('a,button')) return;
      const bounds = hero.getBoundingClientRect();
      hitX = e.clientX-bounds.x;
      hitY = e.clientY-bounds.y;
      hitTime = clock;
    }, {passive:true});
    new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
    new IntersectionObserver(([e]) => {visible=e.isIntersecting;sync();}).observe(hero);
    const observer = new ResizeObserver(resize);
    observer.observe(hero);
    observer.observe(art);
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);
    resize();
    canvas.dataset.renderer = 'blood';
  }
  init().catch(() => { canvas.hidden = true; });
})();
