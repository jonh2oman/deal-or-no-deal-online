/**
 * Seasonal Stage Effects Engine (GPU-friendly sprite-cached rendering)
 * - christmas: Falling snow, twinkling string lights, and mouse pixie-dust trail
 * - new-years: Rising champagne gold/silver sparkles & occasional firework bursts
 * - halloween: Floating glowing pumpkin embers & purple wisps
 */
(function () {
  const FLAKE_COUNT = 140;
  const MAX_DUST = 320;
  const DUST_COLORS = ['#fef08a', '#fbbf24', '#ffffff', '#bae6fd', '#fde047', '#f87171', '#4ade80'];
  const NY_COLORS = ['#fde047', '#fbbf24', '#ffffff', '#e2e8f0', '#fef08a'];
  const HALLOWEEN_COLORS = ['#f97316', '#fb923c', '#c084fc', '#fde047', '#ef4444'];
  const BULB_COLORS = ['red', 'gold', 'green', 'blue'];

  function createGlowOrbSprite(color, size = 32) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const half = size / 2;
    const grad = g.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, color);
    grad.addColorStop(0.65, color + '66');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function createGlowStarSprite(color, size = 40) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const half = size / 2;

    // Soft halo behind star (replaces expensive per-frame shadowBlur)
    const halo = g.createRadialGradient(half, half, 0, half, half, half);
    halo.addColorStop(0, color + 'cc');
    halo.addColorStop(0.45, color + '55');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, size, size);

    // Crisp 4-point star
    const outer = half * 0.78;
    const inner = half * 0.18;
    g.fillStyle = color;
    g.beginPath();
    for (let s = 0; s < 8; s++) {
      const rad = s % 2 === 0 ? outer : inner;
      const a = (s * Math.PI) / 4;
      const px = half + Math.cos(a) * rad;
      const py = half + Math.sin(a) * rad;
      if (s === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    return c;
  }

  class SeasonalEffectsEngine {
    constructor() {
      this.canvas = null;
      this.lightsEl = null;
      this.ctx = null;
      this.running = false;
      this.activeTheme = null;
      this.rafId = null;
      this.flakes = [];
      this.dust = [];
      this.width = 0;
      this.height = 0;
      this.orbSprites = new Map();
      this.starSprites = new Map();

      this.handleResize = this.resize.bind(this);
      this.handleMouseMove = this.onMouseMove.bind(this);
      this.loop = this.tick.bind(this);
    }

    getOrbSprite(color) {
      let s = this.orbSprites.get(color);
      if (!s) {
        s = createGlowOrbSprite(color);
        this.orbSprites.set(color, s);
      }
      return s;
    }

    getStarSprite(color) {
      let s = this.starSprites.get(color);
      if (!s) {
        s = createGlowStarSprite(color);
        this.starSprites.set(color, s);
      }
      return s;
    }

    getActiveSeasonalTheme() {
      const htmlTheme = document.documentElement.getAttribute('data-theme');
      const bodyTheme = document.body ? document.body.getAttribute('data-theme') : '';
      const t = bodyTheme || htmlTheme || '';
      if (t === 'christmas' || t === '288-ardent-christmas') return 'christmas';
      if (t === 'new-years' || t === 'halloween') return t;
      return null;
    }

    start(theme) {
      if (this.running && this.activeTheme === theme) return;
      if (this.running) this.stop();
      this.running = true;
      this.activeTheme = theme;

      if (!this.canvas) {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'christmas-snow-canvas';
        Object.assign(this.canvas.style, {
          position: 'fixed',
          top: '0',
          left: '0',
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: '9998',
          willChange: 'transform',
          transform: 'translateZ(0)'
        });
        document.body.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
      }

      this.resize();
      this.initParticles();
      if (this.activeTheme === 'christmas') {
        this.renderLights();
        window.addEventListener('mousemove', this.handleMouseMove, { passive: true });
      }
      window.addEventListener('resize', this.handleResize);
      this.rafId = requestAnimationFrame(this.loop);
    }

    stop() {
      if (!this.running) return;
      this.running = false;
      this.activeTheme = null;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      window.removeEventListener('resize', this.handleResize);
      window.removeEventListener('mousemove', this.handleMouseMove);
      if (this.canvas && this.canvas.parentNode) {
        this.canvas.parentNode.removeChild(this.canvas);
      }
      if (this.lightsEl && this.lightsEl.parentNode) {
        this.lightsEl.parentNode.removeChild(this.lightsEl);
      }
      this.canvas = null;
      this.lightsEl = null;
      this.ctx = null;
      this.flakes = [];
      this.dust = [];
    }

    renderLights() {
      if (!this.running || this.activeTheme !== 'christmas') return;
      if (!this.lightsEl) {
        this.lightsEl = document.createElement('div');
        this.lightsEl.id = 'christmas-lights-overlay';
        this.lightsEl.setAttribute('aria-hidden', 'true');
        document.body.appendChild(this.lightsEl);
      }

      const w = this.width || window.innerWidth;
      const bulbCount = Math.max(16, Math.floor(w / 42));
      const step = w / bulbCount;
      let wirePath = `M 0 12`;
      for (let i = 0; i < bulbCount; i++) {
        const xMid = i * step + step * 0.5;
        const xEnd = (i + 1) * step;
        wirePath += ` Q ${xMid.toFixed(1)} 22, ${xEnd.toFixed(1)} 12`;
      }

      let html = `<svg class="xmas-wire" viewBox="0 0 ${w} 28" preserveAspectRatio="none"><path d="${wirePath}" stroke="#14532d" stroke-width="2.5" fill="none"/></svg>`;
      for (let i = 0; i < bulbCount; i++) {
        const color = BULB_COLORS[i % BULB_COLORS.length];
        html += `<div class="xmas-bulb-wrap"><div class="xmas-socket"></div><div class="xmas-bulb ${color}"></div></div>`;
      }
      this.lightsEl.innerHTML = html;
    }

    onMouseMove(e) {
      if (!this.running || this.activeTheme !== 'christmas') return;
      const count = 6;
      for (let i = 0; i < count; i++) {
        if (this.dust.length >= MAX_DUST) this.dust.shift();
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 1.6 + 0.25;
        this.dust.push({
          x: e.clientX + (Math.random() - 0.5) * 12,
          y: e.clientY + (Math.random() - 0.5) * 12,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + 0.3,
          r: Math.random() * 3.0 + 1.6,
          color: DUST_COLORS[Math.floor(Math.random() * DUST_COLORS.length)],
          life: 1.0,
          decay: Math.random() * 0.012 + 0.012,
          isStar: Math.random() < 0.6,
          twinklePhase: Math.random() * Math.PI * 2
        });
      }
    }

    resize() {
      if (!this.canvas) return;
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = this.width;
      this.canvas.height = this.height;
      if (this.activeTheme === 'christmas') this.renderLights();
    }

    initParticles() {
      const isMobile = (this.width || window.innerWidth) <= 640;
      const count = this.activeTheme === 'christmas' ? (isMobile ? 45 : FLAKE_COUNT) : (isMobile ? 35 : 90);
      this.flakes = Array.from({ length: count }, () => this.createParticle(true));
    }

    createParticle(randomY = false) {
      const w = this.width || window.innerWidth;
      const h = this.height || window.innerHeight;
      if (this.activeTheme === 'christmas') {
        const r = Math.random() * 2.8 + 1.4;
        return {
          x: Math.random() * w,
          y: randomY ? Math.random() * h : -10 - Math.random() * 30,
          r,
          vy: 0.55 + r * 0.35 + Math.random() * 0.3,
          vx: (Math.random() - 0.5) * 0.35,
          swayAmp: Math.random() * 0.55 + 0.15,
          swayFreq: Math.random() * 0.018 + 0.006,
          phase: Math.random() * Math.PI * 2,
          opacity: Math.random() * 0.4 + 0.55,
          color: '#ffffff'
        };
      }

      const palette = this.activeTheme === 'new-years' ? NY_COLORS : HALLOWEEN_COLORS;
      const r = Math.random() * 2.6 + 1.2;
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : h + 10 + Math.random() * 30,
        r,
        vy: -(0.5 + Math.random() * 1.1),
        vx: (Math.random() - 0.5) * 0.4,
        swayAmp: Math.random() * 0.5 + 0.15,
        swayFreq: Math.random() * 0.02 + 0.008,
        phase: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.45 + 0.45,
        color: palette[Math.floor(Math.random() * palette.length)]
      };
    }

    tick() {
      if (!this.running || !this.ctx) return;

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Occasional gentle firework burst in New Year's mode
      if (this.activeTheme === 'new-years' && Math.random() < 0.018 && this.dust.length < MAX_DUST) {
        const cx = Math.random() * this.width * 0.8 + this.width * 0.1;
        const cy = Math.random() * this.height * 0.45 + this.height * 0.1;
        for (let i = 0; i < 18; i++) {
          const angle = (Math.PI * 2 * i) / 18;
          const spd = Math.random() * 2.4 + 1.0;
          this.dust.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            r: Math.random() * 2.4 + 1.4,
            color: NY_COLORS[Math.floor(Math.random() * NY_COLORS.length)],
            life: 1.0,
            decay: 0.02,
            isStar: i % 2 === 0,
            twinklePhase: Math.random() * Math.PI * 2
          });
        }
      }

      // Draw falling snow / rising sparkles using pre-rendered glow sprites
      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        f.phase += f.swayFreq;
        f.x += f.vx + Math.sin(f.phase) * f.swayAmp;
        f.y += f.vy;

        if (f.x < -10) f.x = this.width + 10;
        if (f.x > this.width + 10) f.x = -10;
        if (this.activeTheme === 'christmas' && f.y > this.height + 10) {
          Object.assign(f, this.createParticle(false));
        } else if (this.activeTheme !== 'christmas' && f.y < -10) {
          Object.assign(f, this.createParticle(false));
        }

        const sprite = this.getOrbSprite(f.color);
        const drawSize = f.r * 3.4;
        ctx.globalAlpha = f.opacity;
        ctx.drawImage(sprite, f.x - drawSize * 0.5, f.y - drawSize * 0.5, drawSize, drawSize);
      }

      // Draw pixie dust / firework bursts using pre-rendered star & orb sprites
      for (let i = this.dust.length - 1; i >= 0; i--) {
        const p = this.dust[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.025;
        p.life -= p.decay;
        p.twinklePhase += 0.25;

        if (p.life <= 0) {
          this.dust.splice(i, 1);
          continue;
        }

        const alpha = Math.max(0, p.life * (0.75 + 0.25 * Math.sin(p.twinklePhase)));
        const radius = p.r * (0.4 + 0.6 * p.life);
        const sprite = p.isStar ? this.getStarSprite(p.color) : this.getOrbSprite(p.color);
        const drawSize = p.isStar ? radius * 6.0 : radius * 4.2;

        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, p.x - drawSize * 0.5, p.y - drawSize * 0.5, drawSize, drawSize);
      }

      ctx.globalAlpha = 1;
      this.rafId = requestAnimationFrame(this.loop);
    }

    syncWithTheme() {
      const theme = this.getActiveSeasonalTheme();
      if (theme) {
        this.start(theme);
      } else {
        this.stop();
      }
    }
  }

  const engine = new SeasonalEffectsEngine();
  window.christmasSnow = engine;

  function setupObserver() {
    engine.syncWithTheme();
    const observer = new MutationObserver(() => engine.syncWithTheme());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (document.body) {
      observer.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupObserver);
  } else {
    setupObserver();
  }
})();
