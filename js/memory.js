/**
 * PROJECT: REMEMBER
 * Memory Viewer Engine  [memory.js]
 * Phase 5 — Recovered memory page controller
 *
 * Reads window.MEMORY_CONFIG (defined inline at the top of the HTML)
 * and orchestrates a soft, staggered cinematic entrance:
 *
 *   [black curtain] → lift  →  crystal floats in
 *                            →  title fades in
 *                            →  image panel rises
 *                            →  description appears
 *                            →  footer metadata arrives
 *                            →  nav becomes visible
 *
 * Design contracts:
 *   • Zero alerts — this page is read-only, no interactions
 *   • Communicates nothing outward; this is a peaceful dead-end
 *   • Back button returns to index.html (the Memory Core)
 *
 * Public instance: window.Memory
 */

class MemoryViewer {
  constructor() {
    if (!window.MEMORY_CONFIG) {
      return;
    }

    this.cfg = window.MEMORY_CONFIG;

    /* Entrance stage timings (ms) — adjust here to change the rhythm */
    this.TIMINGS = {
      curtainLift:  200,   // delay before the black curtain starts lifting
      crystal:      500,   // crystal floats in
      header:       1100,  // title fades up
      imagePanel:   1700,  // image panel rises
      description:  2350,  // description appears
      footer:       2950,  // metadata arrives
      nav:          3200,  // back button becomes visible
    };

    /* DOM refs — populated in _bindDOM() */
    this.curtain     = null;
    this.atmosphere  = null;
    this.gemEl       = null;
    this.crystalStage = null;
    this.headerEl    = null;
    this.badgeEl     = null;
    this.titleEl     = null;
    this.imagePanel  = null;
    this.photoEl     = null;
    this.placeholderEl = null;
    this.descriptionEl = null;
    this.descWrapEl  = null;
    this.footerEl    = null;
    this.dateValEl   = null;
    this.coordsValEl = null;
    this.navEl       = null;
    this.backBtn     = null;
    this.fragmentNavEl = null;
    this.cursorGlow  = null;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this._init());
    } else {
      this._init();
    }
  }

  /* ── Initialisation ─────────────────────────────────────── */

  _init() {
    this._applyColor();
    this._bindDOM();
    this._renderContent();
    this._setupCursorGlow();
    this._setupBackButton();
    this._runEntrance();
  }

  /**
   * Injects --memory-crystal-rgb onto :root so all CSS colour vars resolve.
   */
  _applyColor() {
    document.documentElement.style.setProperty(
      '--memory-crystal-rgb',
      this.cfg.crystalRgb
    );
  }

  _bindDOM() {
    const $ = (id) => document.getElementById(id);

    this.curtain       = $('memory-curtain');
    this.atmosphere    = $('memory-atmosphere');
    this.crystalStage  = $('memory-crystal-stage');
    this.gemEl         = $('memory-crystal-gem');
    this.headerEl      = $('memory-header');
    this.badgeEl       = $('memory-fragment-badge');
    this.titleEl       = $('memory-title');
    this.imagePanel    = $('memory-image-panel');
    this.photoEl       = $('memory-photo');
    this.placeholderEl = $('memory-placeholder');
    this.descWrapEl    = $('memory-description-wrap');
    this.descriptionEl = $('memory-description');
    this.footerEl      = $('memory-footer');
    this.dateValEl     = $('memory-date-val');
    this.coordsValEl   = $('memory-coords-val');
    this.navEl         = $('memory-nav');
    this.backBtn       = $('memory-back-btn');
    this.fragmentNavEl = $('memory-fragment-nav');
    this.cursorGlow    = $('cursor-glow');
  }

  /**
   * Populates all dynamic text and image content from MEMORY_CONFIG.
   */
  _renderContent() {
    const cfg = this.cfg;

    /* Page <title> */
    document.title = `PROJECT: REMEMBER // ${cfg.title}`;

    /* Fragment badge & title */
    if (this.badgeEl)    this.badgeEl.textContent    = cfg.fragmentId || `FRAGMENT_${String(cfg.crystalIndex + 1).padStart(2, '0')}`;
    if (this.titleEl)    this.titleEl.textContent    = cfg.title;
    if (this.fragmentNavEl) this.fragmentNavEl.textContent = cfg.fragmentId || `FRAGMENT_${String(cfg.crystalIndex + 1).padStart(2, '0')}`;

    /* Description — multi-line via white-space: pre-line in CSS */
    if (this.descriptionEl) {
      this.descriptionEl.textContent = cfg.description || '';
    }

    /* Footer metadata */
    if (this.dateValEl)   this.dateValEl.textContent   = cfg.date        || '—';
    if (this.coordsValEl) this.coordsValEl.textContent = cfg.coordinates || '—';

    /* Image — show photo if path provided, otherwise keep placeholder */
    if (cfg.imagePath && this.photoEl) {
      this.photoEl.src = cfg.imagePath;
      this.photoEl.alt = cfg.title;
      this.photoEl.onload = () => {
        this.photoEl.classList.add('loaded');
        if (this.placeholderEl) this.placeholderEl.style.display = 'none';
      };
      this.photoEl.onerror = () => {
        /* Image failed to load — keep placeholder visible, hide broken img */
        this.photoEl.style.display = 'none';
      };
    } else if (this.photoEl) {
      /* No image configured — hide the <img> tag entirely */
      this.photoEl.style.display = 'none';
    }
  }

  /* ── Entrance Sequence ──────────────────────────────────── */

  /**
   * Lifts the black curtain then reveals each section with a stagger.
   * Each section gets the `.visible` class which triggers its CSS transition.
   */
  _runEntrance() {
    const { TIMINGS } = this;

    const reveal = (el, delay) => {
      if (!el) return;
      setTimeout(() => el.classList.add('visible'), delay);
    };

    /* Lift the black opening curtain */
    setTimeout(() => {
      if (this.curtain) this.curtain.classList.add('lifted');
    }, TIMINGS.curtainLift);

    /* Stagger each section */
    reveal(this.crystalStage,  TIMINGS.crystal);
    reveal(this.headerEl,      TIMINGS.header);
    reveal(this.imagePanel,    TIMINGS.imagePanel);
    reveal(this.descWrapEl,    TIMINGS.description);
    reveal(this.footerEl,      TIMINGS.footer);
    reveal(this.navEl,         TIMINGS.nav);
  }

  /* ── Cursor Glow ────────────────────────────────────────── */

  _setupCursorGlow() {
    if (!this.cursorGlow) return;
    window.addEventListener('mousemove', (e) => {
      this.cursorGlow.style.left = `${e.clientX}px`;
      this.cursorGlow.style.top  = `${e.clientY}px`;
    });
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest('button, a')) {
        this.cursorGlow.classList.add('interactive-hover');
      }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest('button, a')) {
        this.cursorGlow.classList.remove('interactive-hover');
      }
    });
  }

  /* ── Back Navigation ────────────────────────────────────── */

  _setupBackButton() {
    if (!this.backBtn) return;
    this.backBtn.addEventListener('click', () => {
      /* Fade out before navigating — feels intentional */
      if (this.curtain) {
        this.curtain.style.opacity = '1';
        this.curtain.style.transition = 'opacity 0.8s ease';
        this.curtain.classList.remove('lifted');
      }
      setTimeout(() => {
        if (window.AppRouter) {
          window.AppRouter.navigate(this.cfg.backUrl || '../index.html');
        } else {
          window.location.href = this.cfg.backUrl || '../index.html';
        }
      }, 820);
    });
  }
}

/* ── Boot ───────────────────────────────────────────────── */
window.Memory = new MemoryViewer();
