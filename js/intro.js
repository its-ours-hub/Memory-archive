/**
 * PROJECT: REMEMBER
 * Cinematic Intro & Landing Controller  [intro.js]
 *
 * Responsibilities:
 *   1. Run the full-screen black typewriter intro sequence.
 *   2. Fade the intro screen out.
 *   3. Reveal the landing screen (title + subtitle + CTA).
 *   4. Hand control to app.js via a custom DOM event when the
 *      user clicks START MISSION.
 *
 * Architecture note:
 *   This module is self-contained and fires a CustomEvent
 *   ('remember:intro-complete') when finished so that app.js
 *   can start the boot sequence without any direct coupling.
 */

class IntroController {
  constructor() {
    /* ── Timing constants (ms) ───────────────────────────────────────
       Adjust here only; never scatter magic numbers across methods.   */
    this.CHAR_SPEED      = 38;   // ms per character — slow, deliberate
    this.POST_LINE_PAUSE = 1100; // ms to hold after each full line
    this.PRE_FADE_PAUSE  = 1600; // ms to hold "Connection Established." before fading
    this.FADE_DURATION   = 1400; // ms — matches the CSS animation duration
    this.LANDING_DELAY   = 200;  // ms after intro is gone before landing appears

    /* ── Transmission messages ───────────────────────────────────── */
    this.lines = [
      { text: 'Incoming Transmission...', cls: ''           },
      { text: 'Decrypting Memory Archive...', cls: ''       },
      { text: 'Searching...', cls: ''                       },
      { text: 'Connection Established.', cls: 'line-final'  },
    ];

    this.introScreen  = null;
    this.landingScreen = null;
    this.linesContainer = null;
    this.ctaBtn        = null;
  }

  /* ── Public entry point ─────────────────────────────────────────── */

  init() {
    this.introScreen   = document.getElementById('screen-intro');
    this.landingScreen = document.getElementById('screen-landing');
    this.linesContainer = document.querySelector('.intro-lines');
    this.ctaBtn        = document.getElementById('landing-cta-btn');

    if (!this.introScreen || !this.landingScreen) return;

    this._bindCTA();
    this._runSequence();
  }

  /* ── Internal helpers ───────────────────────────────────────────── */

  /**
   * Orchestrates the full intro → landing flow.
   */
  async _runSequence() {
    // Small breathing room before the first word appears
    await this._pause(800);

    // Type each line in sequence
    for (let i = 0; i < this.lines.length; i++) {
      const { text, cls } = this.lines[i];

      // Build the line element
      const el = document.createElement('p');
      el.className = `intro-line ${cls}`.trim();
      this.linesContainer.appendChild(el);

      // Slide-in reveal
      await this._pause(20); // one frame grace
      el.classList.add('visible');

      // Type the text
      await this._typeText(el, text);

      // Hold on the completed line
      const holdTime = (i === this.lines.length - 1)
        ? this.PRE_FADE_PAUSE   // extra hold on the final line
        : this.POST_LINE_PAUSE;
      await this._pause(holdTime);
    }

    // Fade intro screen out
    await this._fadeIntroOut();

    // Reveal landing
    await this._pause(this.LANDING_DELAY);
    this._revealLanding();
  }

  /**
   * Types text one character at a time into the given element,
   * appending a blinking caret that is removed when done.
   */
  _typeText(el, text) {
    return new Promise((resolve) => {
      // Caret
      const caret = document.createElement('span');
      caret.className = 'intro-caret';
      el.appendChild(caret);

      let i = 0;
      const tick = setInterval(() => {
        if (i < text.length) {
          // Insert character before the caret
          caret.insertAdjacentText('beforebegin', text[i]);
          i++;
        } else {
          clearInterval(tick);
          // Brief caret linger, then remove
          setTimeout(() => caret.remove(), 350);
          resolve();
        }
      }, this.CHAR_SPEED);
    });
  }

  /**
   * Triggers the CSS fade-out on the intro screen and waits for it.
   */
  _fadeIntroOut() {
    return new Promise((resolve) => {
      this.introScreen.classList.add('fading-out');
      setTimeout(() => {
        this.introScreen.style.display = 'none'; // remove from paint tree
        resolve();
      }, this.FADE_DURATION);
    });
  }

  /**
   * Activates the landing screen and its staggered CSS transitions.
   */
  _revealLanding() {
    this.landingScreen.classList.add('active');
    this._spawnAmbientDots();
  }

  /**
   * Spawns a handful of small floating ambient dots around the title
   * for the "breathing" feel requested — pure CSS animation.
   */
  _spawnAmbientDots() {
    const landing = this.landingScreen;
    const count = 6;
    const colors = [
      'rgba(156,39,176,0.35)',
      'rgba(0,188,212,0.3)',
      'rgba(255,64,129,0.25)',
    ];

    for (let i = 0; i < count; i++) {
      const dot = document.createElement('div');
      dot.className = 'landing-ambient-dot';

      const size   = Math.random() * 4 + 2; // 2–6 px
      const color  = colors[i % colors.length];
      const dur    = Math.random() * 5 + 6;  // 6–11 s float cycle
      const delay  = Math.random() * -8;
      const left   = Math.random() * 80 + 10; // 10–90 % of screen
      const top    = Math.random() * 60 + 15;

      Object.assign(dot.style, {
        width            : `${size}px`,
        height           : `${size}px`,
        background       : color,
        left             : `${left}%`,
        top              : `${top}%`,
        animationDuration: `${dur}s`,
        animationDelay   : `${delay}s`,
        boxShadow        : `0 0 ${size * 3}px ${color}`,
      });

      landing.appendChild(dot);
    }
  }

  /**
   * Wires the START MISSION button.
   * Fires 'remember:intro-complete' so app.js transitions to the boot screen.
   */
  _bindCTA() {
    if (!this.ctaBtn) return;

    this.ctaBtn.addEventListener('click', () => {
      // Sound feedback
      if (window.SoundManager) {
        window.SoundManager.init();
        window.SoundManager.playAccessSweep();
      }

      // Fade landing out, then trigger boot screen
      this.landingScreen.style.transition = 'opacity 1.0s ease';
      this.landingScreen.style.opacity    = '0';
      this.landingScreen.style.pointerEvents = 'none';

      setTimeout(() => {
        this.landingScreen.style.display = 'none';
        // Signal app.js that the intro is done
        document.dispatchEvent(new CustomEvent('remember:intro-complete'));
      }, 1000);
    });

    // Hover sound
    this.ctaBtn.addEventListener('mouseenter', () => {
      if (window.SoundManager) window.SoundManager.playHover();
    });
  }

  /* ── Utility ─────────────────────────────────────────────────────── */

  _pause(ms) {
    return new Promise(r => setTimeout(r, ms));
  }
}

// Instantiate and expose globally; app.js will call window.Intro.init()
window.Intro = new IntroController();
