/**
 * PROJECT: REMEMBER
 * Puzzle Engine  [puzzle.js]
 * Phase 4 — Reusable password-puzzle controller
 *
 * Reads window.PUZZLE_CONFIG (defined inline in puzzle-template.html)
 * and manages all puzzle state: rendering, validation, feedback,
 * shake/unlock animations, and timed redirect.
 *
 * Design contracts:
 *   • NEVER calls alert() — all feedback is inline DOM
 *   • Communicates success to the Memory Core via localStorage flag
 *     ('remember:restored' JSON array) so index.html can read it on load
 *   • Fires CustomEvent 'puzzle:solved' on document for any future listeners
 *
 * Public API (accessible as window.Puzzle):
 *   Puzzle.restoreCrystal()   — call manually during development/testing
 */

class PuzzleEngine {
  constructor() {
    /* Guard — config must exist */
    if (!window.PUZZLE_CONFIG) {
      return;
    }

    this.cfg = window.PUZZLE_CONFIG;

    /* State */
    this.solved      = false;
    this.hintOpen    = false;
    this.errorTimer  = null;
    this.countdownId = null;

    /* DOM refs — populated in _bindDOM() */
    this.gemEl        = null;
    this.titleEl      = null;
    this.subtitleEl   = null;
    this.clueEl       = null;
    this.inputWrap    = null;
    this.inputEl      = null;
    this.inputIcon    = null;
    this.feedbackEl   = null;
    this.submitBtn    = null;
    this.hintBtn      = null;
    this.hintPanel    = null;
    this.hintText     = null;
    this.overlay      = null;
    this.unlockGem    = null;
    this.unlockTitle  = null;
    this.unlockSub    = null;
    this.unlockRedir  = null;
    this.progressPips = null;
    this.progressLbl  = null;
    this.backBtn      = null;
    this.cursorGlow   = null;

    /* Kick off once DOM is ready */
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this._init());
    } else {
      this._init();
    }
  }

  /* ── Initialisation ─────────────────────────────────────── */

  _init() {
    this._applyCrystalColor();
    this._bindDOM();
    this._renderContent();
    this._buildProgressPips();
    this._bindEvents();
    this._setupCursorGlow();
  }

  /**
   * Injects --puzzle-crystal-rgb onto :root so all CSS variables resolve.
   */
  _applyCrystalColor() {
    document.documentElement.style.setProperty(
      '--puzzle-crystal-rgb',
      this.cfg.crystalRgb
    );
  }

  /**
   * Caches all DOM references in one place.
   */
  _bindDOM() {
    const $ = (id) => document.getElementById(id);

    this.gemEl        = $('puzzle-gem');
    this.titleEl      = $('puzzle-title');
    this.subtitleEl   = $('puzzle-subtitle');
    this.clueEl       = $('puzzle-clue');
    this.inputWrap    = $('puzzle-input-wrap');
    this.inputEl      = $('puzzle-input');
    this.inputIcon    = $('input-icon');
    this.feedbackEl   = $('puzzle-feedback');
    this.submitBtn    = $('puzzle-submit-btn');
    this.hintBtn      = $('puzzle-hint-btn');
    this.hintPanel    = $('puzzle-hint-panel');
    this.hintText     = $('puzzle-hint-text');
    this.overlay      = $('puzzle-unlock-overlay');
    this.unlockGem    = $('unlock-gem');
    this.unlockTitle  = $('unlock-title');
    this.unlockSub    = $('unlock-subtitle');
    this.unlockRedir  = $('unlock-redirect');
    this.progressPips = $('progress-pips');
    this.progressLbl  = $('progress-label');
    this.backBtn      = $('puzzle-back-btn');
    this.cursorGlow   = $('cursor-glow');
  }

  /**
   * Populates all text content from PUZZLE_CONFIG.
   */
  _renderContent() {
    const cfg = this.cfg;

    /* Page title */
    document.title = `PROJECT: REMEMBER // ${cfg.title}`;

    /* Crystal gem colour (inline style on the preview element) */
    if (this.gemEl) {
      this.gemEl.style.setProperty('--puzzle-crystal-rgb', cfg.crystalRgb);
    }

    /* Text content */
    if (this.titleEl)    this.titleEl.textContent    = cfg.title;
    if (this.subtitleEl) this.subtitleEl.textContent = cfg.subtitle;

    /* Clue — preserve line breaks using white-space: pre-line (set in CSS),
       so backtick template literals in the config render naturally */
    if (this.clueEl) {
      this.clueEl.style.whiteSpace = 'pre-line';
      this.clueEl.textContent      = cfg.clue;
    }

    /* Hint */
    if (cfg.hint && this.hintBtn && this.hintText) {
      this.hintText.textContent = cfg.hint;
      this.hintBtn.style.display = 'block';
    }

    /* Unlock overlay subtitle */
    if (this.unlockSub) this.unlockSub.textContent = cfg.title;

    /* Unlock gem colour */
    if (this.unlockGem) {
      this.unlockGem.style.setProperty('--puzzle-crystal-rgb', cfg.crystalRgb);
    }
  }

  /**
   * Builds 12 progress pips; marks already-restored ones and the current slot.
   */
  _buildProgressPips() {
    if (!this.progressPips) return;

    this.progressPips.innerHTML = '';
    const total    = 12;
    const restored = this.cfg.restoredBefore;
    const current  = this.cfg.crystalIndex;

    for (let i = 0; i < total; i++) {
      const pip = document.createElement('div');
      pip.className = 'pip';
      pip.setAttribute('aria-hidden', 'true');

      if (i < restored) {
        pip.classList.add('restored');
      } else if (i === current) {
        pip.classList.add('current');
      }
      this.progressPips.appendChild(pip);
    }

    if (this.progressLbl) {
      this.progressLbl.textContent =
        `${restored} / ${total} Restored`;
    }
  }

  /* ── Event Binding ──────────────────────────────────────── */

  _bindEvents() {
    /* Submit on button click */
    if (this.submitBtn) {
      this.submitBtn.addEventListener('click', () => this._handleSubmit());
    }

    /* Submit on Enter key inside the input */
    if (this.inputEl) {
      this.inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this._handleSubmit();
      });

      /* Clear error state as soon as user starts typing again */
      this.inputEl.addEventListener('input', () => this._clearError());
    }

    /* Hint toggle */
    if (this.hintBtn) {
      this.hintBtn.addEventListener('click', () => this._toggleHint());
    }

    /* Back button — navigate to Memory Core */
    if (this.backBtn) {
      this.backBtn.addEventListener('click', () => {
        if (window.AppRouter) {
          window.AppRouter.navigate(this.cfg.redirectUrl);
        } else {
          window.location.href = this.cfg.redirectUrl;
        }
      });
    }

    /* Hover sound on submit button */
    if (this.submitBtn) {
      this.submitBtn.addEventListener('mouseenter', () => {
        if (window.SoundManager) window.SoundManager.playHover();
      });
    }
  }

  /* ── Custom cursor glow (mirrors app.js behaviour) ──────── */

  _setupCursorGlow() {
    if (!this.cursorGlow) return;
    window.addEventListener('mousemove', (e) => {
      this.cursorGlow.style.left = `${e.clientX}px`;
      this.cursorGlow.style.top  = `${e.clientY}px`;
    });
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest('button, a, .interactive')) {
        this.cursorGlow.classList.add('interactive-hover');
      }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest('button, a, .interactive')) {
        this.cursorGlow.classList.remove('interactive-hover');
      }
    });
  }

  /* ── Submission Logic ───────────────────────────────────── */

  /**
   * Called on submit button click or Enter key press.
   * Validates the answer and branches to success or error path.
   */
  _handleSubmit() {
    if (this.solved) return;

    const raw    = this.inputEl ? this.inputEl.value : '';
    const answer = raw.trim().toLowerCase();
    const target = (this.cfg.answer || '').trim().toLowerCase();

    if (!answer) {
      this._showError('Enter a decryption key to proceed.');
      return;
    }

    if (answer === target) {
      this._handleCorrect();
    } else {
      this._handleWrong();
    }
  }

  /* ── Correct Answer Flow ────────────────────────────────── */

  _handleCorrect() {
    this.solved = true;

    if (window.SoundManager) window.SoundManager.playAccessSweep();

    /* Disable input and button */
    if (this.inputEl)  this.inputEl.setAttribute('disabled', 'true');
    if (this.submitBtn) {
      this.submitBtn.setAttribute('disabled', 'true');
      this.submitBtn.style.opacity = '0.5';
      this.submitBtn.style.pointerEvents = 'none';
    }

    /* Transition input to unlocked visual */
    if (this.inputEl) {
      this.inputEl.classList.remove('error');
      this.inputEl.classList.add('unlocked');
      this.inputEl.value = '✦ Decryption Successful ✦';
    }

    /* Transition gem preview to unlocked */
    if (this.gemEl) {
      this.gemEl.classList.add('unlocked');
    }

    /* Show unlock overlay after a short hold */
    setTimeout(() => this._showUnlockOverlay(), 600);

    /* Persist the restoration so index.html can pick it up */
    this._persistRestoration();

    /* Fire event for any future listeners */
    document.dispatchEvent(new CustomEvent('puzzle:solved', {
      detail: {
        crystalIndex: this.cfg.crystalIndex,
        title:        this.cfg.title,
      }
    }));
  }

  /**
   * Saves the solved crystal index to localStorage so the Memory Core
   * can call MemoryCore.restoreCrystal() on next visit to index.html.
   */
  _persistRestoration() {
    try {
      const KEY   = 'remember:restored';
      const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
      const entry = { index: this.cfg.crystalIndex, title: this.cfg.title };

      /* Only add if not already present */
      if (!saved.find(e => e.index === this.cfg.crystalIndex)) {
        saved.push(entry);
        localStorage.setItem(KEY, JSON.stringify(saved));
      }
    } catch (_) {
      /* localStorage unavailable — non-fatal */
    }
  }

  /**
   * Activates the fullscreen unlock overlay and starts the redirect countdown.
   */
  _showUnlockOverlay() {
    if (!this.overlay) return;

    this.overlay.classList.add('active');
    this.overlay.setAttribute('aria-hidden', 'false');

    // Centralised Next Hint handling to ensure it is always highly visible and formatted
    const nextHintEl = document.getElementById('unlock-next-hint');
    const hasHint = !!this.cfg.nextHint;

    if (hasHint && nextHintEl) {
      // Set text content clearly
      nextHintEl.textContent = `For the next one: ${this.cfg.nextHint}`;
      // Ensure high visibility styling
      nextHintEl.style.color = '#ffffff';
      nextHintEl.style.fontSize = '0.9rem';
      nextHintEl.style.fontWeight = '500';
      nextHintEl.style.opacity = '0';
      nextHintEl.style.transition = 'opacity 1s ease';

      // Hide the redirect text initially so the focus is purely on the unlocked memory and the hint
      if (this.unlockRedir) {
        this.unlockRedir.style.opacity = '0';
        this.unlockRedir.style.transition = 'opacity 0.5s ease';
      }

      // Fade in the next hint after 1.5 seconds
      setTimeout(() => {
        nextHintEl.style.opacity = '1';
      }, 1500);

      // We wait 5500ms total before we start the countdown, so the user can read the hint.
      setTimeout(() => {
        // Now fade in the countdown and start it
        if (this.unlockRedir) {
          this.unlockRedir.style.opacity = '1';
        }
        this._startRedirectCountdown(3000); // 3 seconds countdown
      }, 5500);

    } else {
      // No hint, start countdown immediately
      if (this.unlockRedir) {
        this.unlockRedir.style.opacity = '1';
      }
      const totalMs = this.cfg.redirectDelay || 3500;
      this._startRedirectCountdown(totalMs);
    }
  }

  _startRedirectCountdown(durationMs) {
    const totalSec = Math.round(durationMs / 1000);
    let remaining = totalSec;

    const tick = () => {
      if (this.unlockRedir) {
        this.unlockRedir.textContent =
          `Returning to Memory Core in ${remaining}…`;
      }
    };
    tick();

    this.countdownId = setInterval(() => {
      remaining--;
      tick();
      if (remaining <= 0) {
        clearInterval(this.countdownId);
        if (window.AppRouter) {
          window.AppRouter.navigate(this.cfg.redirectUrl);
        } else {
          window.location.href = this.cfg.redirectUrl;
        }
      }
    }, 1000);
  }

  /* ── Wrong Answer Flow ──────────────────────────────────── */

  _handleWrong() {
    if (window.SoundManager) window.SoundManager.playGlitch();

    /* Shake the input container */
    this._triggerShake();

    /* Red glow on the input */
    if (this.inputEl) {
      this.inputEl.classList.add('error');
    }

    /* Inline error message — choose from a pool for variety */
    const ERRORS = [
      'Decryption key rejected. Memory fragment unresponsive.',
      'Access denied. The archive does not recognise this key.',
      'Incorrect sequence. The memory remains encrypted.',
      'Signal mismatch. Try a different key.',
    ];
    const msg = ERRORS[Math.floor(Math.random() * ERRORS.length)];
    this._showFeedback(msg, 'error-msg');

    /* Auto-clear error after 3 s */
    clearTimeout(this.errorTimer);
    this.errorTimer = setTimeout(() => this._clearError(), 3200);
  }

  /**
   * Adds the shake class and removes it after animation completes.
   */
  _triggerShake() {
    if (!this.inputWrap) return;
    this.inputWrap.classList.remove('shake'); // reset in case of rapid clicks
    void this.inputWrap.offsetWidth;          // force reflow to restart animation
    this.inputWrap.classList.add('shake');
    setTimeout(() => this.inputWrap.classList.remove('shake'), 600);
  }

  /* ── Feedback Helpers ───────────────────────────────────── */

  /**
   * Displays a message in the inline feedback area.
   * @param {string} text
   * @param {'error-msg'|'success-msg'} type
   */
  _showFeedback(text, type = 'error-msg') {
    if (!this.feedbackEl) return;
    this.feedbackEl.textContent = text;
    this.feedbackEl.className   = `puzzle-feedback ${type} visible`;
  }

  /**
   * A thin alias used when the input is empty.
   */
  _showError(text) {
    this._triggerShake();
    this._showFeedback(text, 'error-msg');
    clearTimeout(this.errorTimer);
    this.errorTimer = setTimeout(() => this._clearError(), 3000);
  }

  /**
   * Removes error classes and hides the feedback message.
   */
  _clearError() {
    if (this.inputEl) {
      this.inputEl.classList.remove('error');
    }
    if (this.feedbackEl) {
      this.feedbackEl.className = 'puzzle-feedback';
      this.feedbackEl.textContent = '';
    }
  }

  /* ── Hint Panel ─────────────────────────────────────────── */

  _toggleHint() {
    this.hintOpen = !this.hintOpen;

    if (this.hintPanel) {
      this.hintPanel.classList.toggle('open', this.hintOpen);
    }
    if (this.hintBtn) {
      this.hintBtn.setAttribute('aria-expanded', String(this.hintOpen));
      this.hintBtn.innerHTML = this.hintOpen
        ? '<i class="fa-solid fa-eye-slash" style="margin-right:5px;"></i>Hide Hint'
        : '<i class="fa-solid fa-circle-question" style="margin-right:5px;"></i>Request Hint';
    }

    if (window.SoundManager) window.SoundManager.playHover();
  }

  /* ── Public dev / testing API ───────────────────────────── */

  /**
   * Triggers the correct-answer flow directly — useful during development.
   * Call from the browser console: window.Puzzle.restoreCrystal()
   */
  restoreCrystal() {
    this._handleCorrect();
  }
}

/* ── Boot ───────────────────────────────────────────────────── */
window.Puzzle = new PuzzleEngine();
