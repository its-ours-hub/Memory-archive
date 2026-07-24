/**
 * PROJECT: REMEMBER
 * Memory Core Controller  [memory-core.js]
 * Phase 3 — Central crystal-orbit hub
 *
 * Responsibilities:
 *   • Render the SVG crystal heart with damage cracks
 *   • Place 12 crystal slots in a perfect circular orbit via CSS transforms
 *   • Maintain restore count and update the counter + progress bar
 *   • Animate a crystal flying into its slot when restorecrystal() is called
 *   • Progressively heal the environment:
 *       – increase particle density via ParticleEngine API
 *       – intensify the core glow
 *       – warm the background lighting
 *   • Expose window.MemoryCore.restoreCrystal(index, title) for future puzzle modules
 *
 * Architecture:
 *   • Zero coupling to intro.js or app.js internals
 *   • Communicates outward only via CustomEvents:
 *       'remember:crystal-restored' — payload: { index, title, total }
 *       'remember:all-restored'     — all 12 crystals recovered
 */

class MemoryCoreController {
  constructor() {
    /* ── Data ─────────────────────────────────────────────── */
    this.TOTAL_SLOTS   = 12;
    this.restoredCount = 0;

    /* Crystal colour palette — one per slot, cycling if needed.
       Each entry is an "r,g,b" string for use in rgba() via --crystal-rgb. */
    this.CRYSTAL_COLORS = [
      '156,39,176',   // purple
      '0,188,212',    // cyan
      '255,64,129',   // pink
      '16,185,129',   // teal
      '99,102,241',   // indigo
      '245,158,11',   // amber
      '236,72,153',   // fuchsia
      '14,165,233',   // sky blue
      '139,92,246',   // violet
      '34,211,238',   // light cyan
      '251,113,133',  // rose
      '52,211,153',   // emerald
    ];

    /* Slots array — each entry tracks restore state */
    this.slots = Array.from({ length: this.TOTAL_SLOTS }, (_, i) => ({
      index:    i,
      restored: false,
      title:    null,
      color:    this.CRYSTAL_COLORS[i % this.CRYSTAL_COLORS.length],
    }));

    /* ── DOM refs (populated in init) ─────────────────────── */
    this.screen      = null;
    this.orbitScene  = null;
    this.slotEls     = [];   // Array of .crystal-slot elements
    this.heartSvg    = null;
    this.heartGlow   = null;
    this.coreLabel   = null;
    this.counterNum  = null;
    this.counterBar  = null;
  }

  /* ── Public entry ────────────────────────────────────────── */

  init() {
    this.screen     = document.getElementById('screen-hub-core');
    this.orbitScene = document.getElementById('orbit-scene');
    if (!this.screen || !this.orbitScene) return;

    this.heartSvg  = document.getElementById('core-heart-svg');
    this.heartGlow = document.getElementById('core-heart-glow');
    this.coreLabel = document.getElementById('core-label');
    this.counterNum = document.getElementById('crystal-counter-num');
    this.counterBar = document.getElementById('crystal-counter-bar');

    this._buildSlots();
    this._positionSlots();
    this._updateCounter();

    /* Re-position on resize */
    window.addEventListener('resize', () => this._positionSlots());

    /* Replay any crystals solved in previous puzzle sessions */
    this._replaySavedRestorations();
  }

  /**
   * Reads the 'remember:restored' localStorage key written by puzzle.js
   * and animates each previously-solved crystal into its orbit slot.
   * Called once during init() with a stagger so the entries fly in
   * gracefully rather than all at once.
   */
  _replaySavedRestorations() {
    try {
      const KEY   = 'remember:restored';
      const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (!saved.length) return;

      /* Stagger each crystal by 350 ms so they fly in sequentially */
      saved.forEach((entry, i) => {
        setTimeout(() => {
          this.restoreCrystal(entry.index, entry.title || '');
        }, 400 + i * 350);
      });
    } catch (_) {
      /* localStorage unavailable — silent fail */
    }
  }

  /**
   * Restores a crystal at the given slot index with an optional title.
   * Safe to call multiple times; already-restored slots are ignored.
   * This is the main API for future puzzle modules.
   *
   * @param {number} index  — 0-based slot index (0–11)
   * @param {string} [title] — memory title shown on hover
   */
  restoreCrystal(index, title = '') {
    const slot = this.slots[index];
    if (!slot || slot.restored) return;

    slot.restored = true;
    slot.title    = title;
    this.restoredCount++;

    this._animateCrystalIn(index, title);
    this._updateCounter();
    this._healEnvironment();

    /* Dispatch event for other modules */
    document.dispatchEvent(new CustomEvent('remember:crystal-restored', {
      detail: { index, title, total: this.restoredCount }
    }));

    if (this.restoredCount === this.TOTAL_SLOTS) {
      setTimeout(() => {
        document.dispatchEvent(new CustomEvent('remember:all-restored'));
      }, 2000);
    }
  }

  /* ── Internal builders ──────────────────────────────────── */

  /**
   * Creates 12 .crystal-slot + .crystal-gem elements and appends to orbit scene.
   */
  _buildSlots() {
    this.slotEls = [];

    this.slots.forEach((slot) => {
      const slotEl = document.createElement('div');
      slotEl.className = 'crystal-slot inactive-slot';
      slotEl.id = `crystal-slot-${slot.index}`;

      const gem = document.createElement('div');
      gem.className = 'crystal-gem inactive';
      gem.id = `crystal-gem-${slot.index}`;

      slotEl.appendChild(gem);
      this.orbitScene.appendChild(slotEl);
      this.slotEls.push(slotEl);

      /* ── Click handler ── */
      slotEl.setAttribute('role', 'button');
      slotEl.setAttribute('aria-label', `Unlock Crystal ${slot.index + 1}`);
      slotEl.setAttribute('tabindex', '0');

      const handleSlotClick = () => {
        if (slot.restored) {
          /* Individual memory pages removed — restored crystals are inert.
             The final memory opens via the ending sequence after all 12 are solved. */
          return;
        }

        /* Open puzzle */
        if (window.SoundManager) window.SoundManager.playClick();
        const paddedIndex = String(slot.index).padStart(2, '0');
        if (window.AppRouter) window.AppRouter.navigate(`puzzles/crystal-${paddedIndex}.html`);
        else window.location.href = `puzzles/crystal-${paddedIndex}.html`;
      };

      slotEl.addEventListener('click', handleSlotClick);
      slotEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') handleSlotClick();
      });
    });
  }

  /**
   * Computes the orbit radius from the orbit-scene's current size and
   * applies transform: rotate(θ) translateX(r) rotate(-θ) to each slot
   * so they form a perfect circle regardless of screen size.
   */
  _positionSlots() {
    if (!this.orbitScene || !this.slotEls.length) return;

    const sceneSz = this.orbitScene.offsetWidth;
    /* Orbit radius = half scene width minus slot half-size (23px) and a small margin */
    const radius  = sceneSz / 2 - 23 - 10;

    /* Store on CSS var for the ring border */
    this.orbitScene.style.setProperty('--orbit-radius', `${radius}px`);

    const step = (2 * Math.PI) / this.TOTAL_SLOTS;

    this.slotEls.forEach((slotEl, i) => {
      /* Angle starts at top (−π/2) and goes clockwise */
      const angle  = -Math.PI / 2 + step * i;
      const x = Math.round(Math.cos(angle) * radius);
      const y = Math.round(Math.sin(angle) * radius);

      /* Translate from center (slot is already positioned at 50%/50% via CSS) */
      slotEl.style.transform = `translate(${x}px, ${y}px)`;
    });
  }

  /**
   * Animates a gem flying in and locking, then updates its visual state.
   */
  _animateCrystalIn(index, title) {
    const slotEl = this.slotEls[index];
    const gemEl  = document.getElementById(`crystal-gem-${index}`);
    if (!slotEl || !gemEl) return;

    const slot = this.slots[index];

    /* Set colour variable before animation starts */
    gemEl.style.setProperty('--crystal-rgb', slot.color);

    /* Mark as restored; remove inactive styling */
    gemEl.classList.remove('inactive');
    gemEl.classList.add('restored', 'flying-in');

    /* Lock flash after fly-in completes */
    setTimeout(() => {
      gemEl.classList.remove('flying-in');
      slotEl.classList.remove('inactive-slot');
      slotEl.classList.add('just-locked');

      /* Set tooltip title on slot */
      if (title) {
        slotEl.setAttribute('data-title', title);
      }

      /* Remove lock flash class after its animation finishes */
      setTimeout(() => slotEl.classList.remove('just-locked'), 900);

      /* Sound feedback */
      if (window.SoundManager) window.SoundManager.playClick();

      /* Restored crystals are now inert — no individual memory pages.
         Update aria-label and cursor to reflect this. */
      slotEl.setAttribute('aria-label', `Crystal ${index + 1} — Restored`);
      slotEl.style.cursor = 'default';
      
    }, 1750);
  }

  /**
   * Updates the counter text, progress bar, and integrity stat.
   */
  _updateCounter() {
    if (!this.counterNum || !this.counterBar) return;

    const n = this.restoredCount;
    this.counterNum.innerHTML =
      `Memory Crystals Restored &nbsp;` +
      `<span>${n}</span> / ${this.TOTAL_SLOTS}`;

    const pct = (n / this.TOTAL_SLOTS) * 100;
    this.counterBar.style.width = `${pct}%`;

    /* All restored state */
    if (n === this.TOTAL_SLOTS) {
      this.counterNum.classList.add('all-restored');
    }

    /* Update nav integrity stat if it exists */
    const integrityEl = document.getElementById('core-integrity-val');
    if (integrityEl) {
      const intPct = Math.round(pct);
      integrityEl.textContent = `${intPct}% ${intPct < 50 ? 'CRITICAL' : intPct < 100 ? 'HEALING' : 'RESTORED'}`;
      integrityEl.style.color = intPct < 50
        ? 'var(--color-corrupted)'
        : intPct < 100
          ? 'var(--color-accent)'
          : 'var(--color-restored)';
    }
  }

  /**
   * Progressive environmental healing — called each time a crystal is restored.
   * Intensity increases in 4 thresholds: 3, 6, 9, 12 crystals.
   */
  _healEnvironment() {
    const n = this.restoredCount;

    /* ── Core glow intensity ── */
    if (this.heartGlow) {
      // Remove old intensity classes
      this.heartGlow.className = 'core-heart-glow';
      if      (n >= 12) this.heartGlow.classList.add('intensity-4');
      else if (n >= 9)  this.heartGlow.classList.add('intensity-3');
      else if (n >= 6)  this.heartGlow.classList.add('intensity-2');
      else if (n >= 3)  this.heartGlow.classList.add('intensity-1');
    }

    /* ── Core label colour ── */
    if (this.coreLabel && n > 0) {
      this.coreLabel.classList.add('healing');
    }

    /* ── Heart crack healing ── */
    if (this.heartSvg && n >= 6) {
      this.heartSvg.classList.add('healing');
    }

    /* ── Particle density increase (calls public API on ParticleEngine) ── */
    if (window.ParticleEngine) {
      if (n >= 3)  window.ParticleEngine.setHealingStage(1);
      if (n >= 6)  window.ParticleEngine.setHealingStage(2);
      if (n >= 9)  window.ParticleEngine.setHealingStage(3);
      if (n >= 12) window.ParticleEngine.setHealingStage(4);
    }
  }
}

/* Global single instance */
window.MemoryCore = new MemoryCoreController();
