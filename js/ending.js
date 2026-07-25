/**
 * PROJECT: REMEMBER
 * Ending Sequence Controller  [ending.js]
 * Phase 6 — Triggered when all 12 Memory Crystals are restored.
 *
 * Sequence:
 *   1. Particles calm (via ParticleEngine API)
 *   2. Memory Core blooms to full intensity
 *   3. Cracks on the heart disappear
 *   4. Fade into the ending overlay
 *   5. "Memory Archive Restored" headline fades in
 *   6. Progress bar animates to 100%
 *   7. 4-second pause
 *   8. Phase 1 gracefully fades out
 *   9. Crystal XIII reveals itself — floats up from below
 *  10. "OPEN FINAL MEMORY" button glows into view
 *
 * Listens for: 'remember:all-restored' (dispatched by memory-core.js)
 * Never interrupts the experience if all crystals are already restored on load.
 */

class EndingSequence {
  constructor() {
    /* ── DOM refs ── */
    this.overlay       = document.getElementById('ending-overlay');
    this.bloom         = document.getElementById('ending-bloom');
    this.phase1        = document.getElementById('ending-phase-1');
    this.phase2        = document.getElementById('ending-phase-2');
    this.percentBar    = document.getElementById('ending-percent-bar');
    this.percentNum    = document.getElementById('ending-percent-num');
    this.ctaBtn        = document.getElementById('ending-cta-btn');

    /* ── State ── */
    this.triggered = false;

    this._bindEvents();
  }

  /* ── Event binding ──────────────────────────────────── */

  _bindEvents() {
    /* Listen for the Memory Core signalling all 12 are done */
    document.addEventListener('remember:all-restored', () => {
      this.trigger();
    });

    /* CTA: "OPEN FINAL MEMORY" — use event delegation so it works dynamically */
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('#ending-cta-btn');
      if (btn) {
        this._openFinalMemory();
      }
    });

    document.addEventListener('mouseover', (e) => {
      const btn = e.target.closest('#ending-cta-btn');
      if (btn && window.SoundManager) {
        window.SoundManager.playHover();
      }
    });
  }

  /* ── Main trigger ───────────────────────────────────── */

  /**
   * Kicks off the entire ending sequence.
   * Idempotent — safe to call multiple times.
   */
  async trigger() {
    if (this.triggered) return;
    this.triggered = true;

    /* ── Step 1: Calm the environment ── */
    this._calmEnvironment();

    /* ── Step 2: Wait for the calm to settle ── */
    await this._wait(2000);

    /* ── Step 3: Show the overlay ── */
    this._showOverlay();

    /* ── Step 4: Animate the percentage bar to 100% ── */
    await this._wait(600);    // small delay for overlay to fade in
    this._animateBar();

    /* ── Step 5: Hold on "100% — Restored" ── */
    await this._wait(4200);

    /* ── Step 6: Transition from Phase 1 → Phase 2 ── */
    await this._transitionToPhase2();
  }

  /* ── Environment calming ────────────────────────────── */

  _calmEnvironment() {
    /* Slow and calm the particle field */
    if (window.ParticleEngine && window.ParticleEngine.setEndingCalmMode) {
      window.ParticleEngine.setEndingCalmMode();
    }

    /* Full-intensity glow on the heart */
    const heartGlow = document.getElementById('core-heart-glow');
    if (heartGlow) {
      heartGlow.classList.remove('intensity-1', 'intensity-2', 'intensity-3');
      heartGlow.classList.add('intensity-4', 'ending-bloom-full');
    }

    /* Heal all cracks (the CSS class fades them out) */
    const heartSvg = document.getElementById('core-heart-svg');
    if (heartSvg) {
      heartSvg.classList.add('healing', 'fully-healed');
    }

    /* Update core integrity stat to show 100% RESTORED */
    const integrityEl = document.getElementById('core-integrity-val');
    if (integrityEl) {
      integrityEl.textContent = '100% RESTORED';
      integrityEl.style.color = 'var(--color-restored)';
      integrityEl.style.textShadow = 'var(--glow-restored)';
    }
  }

  /* ── Overlay ────────────────────────────────────────── */

  _showOverlay() {
    if (!this.overlay) return;
    this.overlay.classList.add('active');
    this.overlay.removeAttribute('aria-hidden');
  }

  /* ── Percentage bar animation ───────────────────────── */

  _animateBar() {
    if (!this.percentBar || !this.percentNum) return;

    /* Kick width transition */
    this.percentBar.style.width = '100%';

    /* Count up from 0 to 100 in sync with the CSS transition (2.5s) */
    const duration = 2500;
    const start    = performance.now();

    const tick = (now) => {
      const elapsed = Math.min(now - start, duration);
      const pct     = Math.round((elapsed / duration) * 100);
      this.percentNum.textContent = `${pct}%`;
      if (elapsed < duration) {
        requestAnimationFrame(tick);
      } else {
        this.percentNum.textContent = '100%';
        /* Subtle glow pop when it hits 100 */
        this.percentNum.style.transform = 'scale(1.08)';
        setTimeout(() => {
          this.percentNum.style.transform = '';
        }, 400);
      }
    };

    requestAnimationFrame(tick);
  }

  /* ── Phase transition ───────────────────────────────── */

  async _transitionToPhase2() {
    if (!this.phase1 || !this.phase2) return;

    /* Gently fade Phase 1 out */
    this.phase1.style.transition = 'opacity 1.4s ease, transform 1.4s ease';
    this.phase1.style.opacity    = '0';
    this.phase1.style.transform  = 'translateY(-10px)';

    await this._wait(1500);

    /* Hide Phase 1, show Phase 2 */
    this.phase1.style.display = 'none';

    /* Remove the hidden class and trigger the CSS animation */
    this.phase2.classList.remove('ending-hidden');
    this.phase2.classList.add('revealed');

    /* Let the entrance animation play for a moment before the button appears */
    /* (The button is the last child; CSS stagger handles the visual order.) */
  }

  /* ── Final Memory CTA ───────────────────────────────── */

  _openFinalMemory() {
    if (window.SoundManager) window.SoundManager.playClick();

    /* 1. Navigate to the 13th Golden Memory Page (crystal-final.html) first */
    if (window.Router) {
      window.Router.navigate('memories/crystal-final.html');
    } else {
      window.location.href = 'memories/crystal-final.html';
    }
  }

  /* ── Utility ────────────────────────────────────────── */

  _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/* Global instance — ready as soon as the DOM is parsed */
window.EndingSequence = new EndingSequence();
