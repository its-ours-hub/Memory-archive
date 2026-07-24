/**
 * PROJECT: REMEMBER
 * Cinematic Background Engine
 * Renders interactive starfields, pulsing nebula dust clouds, and shooting stars
 */

class ParticleBackground {
  constructor() {
    this.canvas = document.getElementById('particle-canvas');
    if (!this.canvas) return;
    
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.nebulae = [];
    this.shootingStars = [];
    
    this.mouse = { x: null, y: null, targetX: null, targetY: null, radius: 160 };
    
    this.init();
    this.animate();
    this.setupListeners();
  }

  init() {
    this.resizeCanvas();
    
    // Create static background stars
    const starCount = Math.min(Math.floor((this.canvas.width * this.canvas.height) / 8000), 150);
    this.particles = [];
    for (let i = 0; i < starCount; i++) {
      this.particles.push(this.createStar());
    }

    // Create 3 slow floating nebulae gradient hubs for cinematic background lighting
    this.nebulae = [
      {
        x: this.canvas.width * 0.2,
        y: this.canvas.height * 0.3,
        radius: Math.max(this.canvas.width * 0.25, 300),
        color: 'rgba(156, 39, 176, 0.06)', // Purple glow
        vx: 0.15,
        vy: 0.1
      },
      {
        x: this.canvas.width * 0.8,
        y: this.canvas.height * 0.7,
        radius: Math.max(this.canvas.width * 0.3, 350),
        color: 'rgba(0, 188, 212, 0.05)', // Cyan glow
        vx: -0.1,
        vy: -0.15
      },
      {
        x: this.canvas.width * 0.5,
        y: this.canvas.height * 0.5,
        radius: Math.max(this.canvas.width * 0.2, 250),
        color: 'rgba(255, 64, 129, 0.03)', // Pink glow
        vx: 0.08,
        vy: -0.08
      }
    ];
  }

  createStar() {
    const isSpecialColor = Math.random() > 0.85;
    let color = 'rgba(255, 255, 255, ';
    if (isSpecialColor) {
      const rand = Math.random();
      if (rand < 0.4) {
        color = 'rgba(0, 188, 212, '; // Blue star
      } else if (rand < 0.8) {
        color = 'rgba(156, 39, 176, '; // Purple star
      } else {
        color = 'rgba(255, 64, 129, '; // Pink star
      }
    }

    return {
      x: Math.random() * this.canvas.width,
      y: Math.random() * this.canvas.height,
      baseX: 0,
      baseY: 0,
      size: Math.random() * 1.8 + 0.4,
      speedX: (Math.random() - 0.5) * 0.06,
      speedY: (Math.random() - 0.5) * 0.06,
      alpha: Math.random() * 0.8 + 0.2,
      twinkleSpeed: Math.random() * 0.015 + 0.005,
      twinkleDir: Math.random() > 0.5 ? 1 : -1,
      color: color
    };
  }

  createShootingStar() {
    const startX = Math.random() * this.canvas.width * 0.8;
    const startY = Math.random() * this.canvas.height * 0.4;
    return {
      x: startX,
      y: startY,
      length: Math.random() * 80 + 40,
      speedX: Math.random() * 4 + 4,
      speedY: Math.random() * 2 + 2,
      alpha: 1,
      decay: Math.random() * 0.015 + 0.015,
      color: Math.random() > 0.5 ? 'rgba(0, 188, 212, ' : 'rgba(255, 64, 129, '
    };
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  setupListeners() {
    window.addEventListener('resize', () => {
      this.resizeCanvas();
      this.init();
    });

    window.addEventListener('mousemove', (e) => {
      this.mouse.targetX = e.clientX;
      this.mouse.targetY = e.clientY;
    });

    window.addEventListener('mouseleave', () => {
      this.mouse.targetX = null;
      this.mouse.targetY = null;
    });
  }

  drawNebula(nebula) {
    const gradient = this.ctx.createRadialGradient(
      nebula.x, nebula.y, 0,
      nebula.x, nebula.y, nebula.radius
    );
    gradient.addColorStop(0, nebula.color);
    gradient.addColorStop(1, 'transparent');
    
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
    this.ctx.fill();

    // Update position slowly
    nebula.x += nebula.vx;
    nebula.y += nebula.vy;

    // Bounce off bounds
    if (nebula.x - nebula.radius > this.canvas.width || nebula.x + nebula.radius < 0) nebula.vx *= -1;
    if (nebula.y - nebula.radius > this.canvas.height || nebula.y + nebula.radius < 0) nebula.vy *= -1;
  }

  animate() {
    // Semi-clear to create smooth rendering background
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Ease mouse coordinate transitions for liquid movement
    if (this.mouse.targetX !== null && this.mouse.targetY !== null) {
      if (this.mouse.x === null) {
        this.mouse.x = this.mouse.targetX;
        this.mouse.y = this.mouse.targetY;
      } else {
        this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.1;
        this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.1;
      }
    } else {
      this.mouse.x = null;
      this.mouse.y = null;
    }

    // 1. Draw Nebula background clouds
    this.nebulae.forEach(nebula => this.drawNebula(nebula));

    // 2. Draw Stars
    this.particles.forEach(p => {
      // Slow constant drift
      p.x += p.speedX;
      p.y += p.speedY;

      // Handle Twinkle effect
      p.alpha += p.twinkleSpeed * p.twinkleDir;
      if (p.alpha >= 1) {
        p.alpha = 1;
        p.twinkleDir = -1;
      } else if (p.alpha <= 0.15) {
        p.alpha = 0.15;
        p.twinkleDir = 1;
      }

      // Wrap around bounds
      if (p.x < 0) p.x = this.canvas.width;
      if (p.x > this.canvas.width) p.x = 0;
      if (p.y < 0) p.y = this.canvas.height;
      if (p.y > this.canvas.height) p.y = 0;

      // Interactive mouse deflection (fluid water-like movement)
      if (this.mouse.x !== null && this.mouse.y !== null) {
        const dx = p.x - this.mouse.x;
        const dy = p.y - this.mouse.y;
        const dist = Math.hypot(dx, dy);
        
        if (dist < this.mouse.radius) {
          // Non-linear force curve for smoother push
          const force = Math.pow((this.mouse.radius - dist) / this.mouse.radius, 2);
          const angle = Math.atan2(dy, dx);
          
          // Deflect star smoothly away (softer than before)
          p.x += Math.cos(angle) * force * 2.0;
          p.y += Math.sin(angle) * force * 2.0;
        }
      }

      // Draw star
      this.ctx.fillStyle = p.color + p.alpha + ')';
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    });

    // 3. Spawning and rendering shooting stars
    if (Math.random() < 0.003 && this.shootingStars.length < 2) {
      this.shootingStars.push(this.createShootingStar());
    }

    this.shootingStars.forEach((ss, idx) => {
      // Draw tail line
      const gradient = this.ctx.createLinearGradient(
        ss.x, ss.y,
        ss.x - ss.speedX * 8, ss.y - ss.speedY * 8
      );
      gradient.addColorStop(0, ss.color + ss.alpha + ')');
      gradient.addColorStop(1, 'transparent');

      this.ctx.strokeStyle = gradient;
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(ss.x, ss.y);
      this.ctx.lineTo(ss.x - ss.speedX * 6, ss.y - ss.speedY * 6);
      this.ctx.stroke();

      // Update position
      ss.x += ss.speedX;
      ss.y += ss.speedY;
      ss.alpha -= ss.decay;

      // Remove dead shooting stars
      if (ss.alpha <= 0 || ss.x > this.canvas.width || ss.y > this.canvas.height) {
        this.shootingStars.splice(idx, 1);
      }
    });

    requestAnimationFrame(() => this.animate());
  }

  /* ── Public API for Memory Core healing ────────────────────────────
     Called by memory-core.js as crystals are restored.
     Stage 1–4 progressively adds stars and warms nebula intensity.
     ------------------------------------------------------------------ */
  setHealingStage(stage) {
    if (this._healingStage >= stage) return; // Only move forward
    this._healingStage = stage;

    /* Spawn additional stars proportional to stage */
    const extraStars = stage * 25; // 25 / 50 / 75 / 100 new stars
    const currentCount = this.particles.length;
    const target = currentCount + extraStars;
    const maxAllowed = 350;

    for (let i = currentCount; i < Math.min(target, maxAllowed); i++) {
      this.particles.push(this.createStar());
    }

    /* Increase nebula glow opacity for a warmer environment */
    const warmth = [0, 0.03, 0.06, 0.10, 0.15][stage] || 0;
    this.nebulae.forEach((n, i) => {
      // Parse and boost each nebula's alpha channel
      n.color = n.color.replace(
        /rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/,
        (_, r, g, b) => `rgba(${r},${g},${b},${warmth + (i === 1 ? 0.03 : 0.01)})`
      );
    });
  }

  /* ── Public API: ending calm mode ──────────────────────────────────
     Called by ending.js when all 12 crystals are restored.
     Slowly reduces all particle velocities to near-zero so the field
     feels hushed — no sudden stops, just a long sigh.
     ------------------------------------------------------------------ */
  setEndingCalmMode() {
    if (this._endingCalm) return;
    this._endingCalm = true;

    /* Reduce speed of every existing star over ~4 seconds */
    const dampInterval = setInterval(() => {
      this.particles.forEach(p => {
        if (p.speedX) p.speedX *= 0.92;
        if (p.speedY) p.speedY *= 0.92;
        /* Slow the twinkle cycle too */
        if (p.twinkleSpeed) p.twinkleSpeed *= 0.95;
      });
    }, 80);

    /* Stop damping after 5 s — particles are essentially still */
    setTimeout(() => clearInterval(dampInterval), 5000);

    /* Dim the nebula clouds gently */
    this.nebulae.forEach(n => {
      n.color = n.color.replace(
        /rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/,
        (_, r, g, b) => `rgba(${r},${g},${b},0.03)`
      );
    });
  }
}

// Instantiate on load
window.addEventListener('DOMContentLoaded', () => {
  window.ParticleEngine = new ParticleBackground();
});
