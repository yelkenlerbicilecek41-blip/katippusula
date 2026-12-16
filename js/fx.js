(function () {
  window.KA = window.KA || {};

  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.id = 'ka-fx-canvas';
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:120;';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loop() {
    if (!ctx || particles.length === 0) {
      if (ctx && canvas) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > window.innerHeight + 30) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
      }
      ctx.restore();
    }

    rafId = requestAnimationFrame(loop);
  }

  function burst(opts) {
    ensureCanvas();
    const o = opts || {};
    const count = o.count || 36;
    const x = o.x != null ? o.x : window.innerWidth * 0.5;
    const y = o.y != null ? o.y : window.innerHeight * 0.38;
    const colors = o.colors || ['#f59e0b', '#fbbf24', '#10b981', '#38bdf8', '#f43f5e', '#fde68a'];

    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI * 2);
      const speed = 2.6 + Math.random() * (o.spread || 7.5);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (o.lift != null ? o.lift : 3.2),
        gravity: 0.16 + Math.random() * 0.08,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() < 0.35 ? 'circle' : 'rect',
        life: 1,
        decay: 0.012 + Math.random() * 0.012
      });
    }

    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function celebrate() {
    burst({ count: 48, x: window.innerWidth * 0.35, y: window.innerHeight * 0.38, spread: 8.5, lift: 4.5 });
    setTimeout(() => {
      burst({ count: 48, x: window.innerWidth * 0.65, y: window.innerHeight * 0.38, spread: 8.5, lift: 4.5 });
    }, 180);
  }

  function goldSparks() {
    burst({
      count: 34,
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.26,
      spread: 6.5,
      lift: 2.5,
      colors: ['#f59e0b', '#fbbf24', '#fde68a', '#10b981']
    });
  }

  window.KA.fx = {
    burst,
    celebrate,
    goldSparks
  };
})();
