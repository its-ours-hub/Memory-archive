/**
 * PROJECT: REMEMBER
 * Final Chapter Controller  [final-chapter.js]
 * Phase 7 — Triggered by EndingSequence when "OPEN FINAL MEMORY" is clicked.
 *
 * Full sequence:
 *   1.  Fade ending overlay → black
 *   2.  Reveal .fc-overlay (master black canvas)
 *   3.  Show Layer 1: fullscreen video (placeholder if no src)
 *   4.  Video ends (or skip after placeholder delay) → fade video out
 *   5.  Show Layer 2: starry night canvas
 *   6.  Typewriter: "Until the day we meet again..."
 *   7.  Long pause (breathe)
 *   8.  Fade message layer out
 *   9.  Show Layer 3: re-encryption terminal
 *  10.  Status: "Re-encrypting Memory Archive..."
 *  11.  Progress bar fills 0 → 100% over ~8 s
 *       — Simultaneously: crystals dim, core dims, stars fade
 *  12.  Log lines appear as encryption progresses
 *  13.  "Memory Archive Secured" fades in
 *  14.  "PROJECT: REMEMBER / Mission Complete / ..." footer fades in
 *  15.  Pause 2 s
 *  16.  "Connection Lost" replaces the status line
 *  17.  Full fade-to-black curtain drawn
 *  18.  2 s silence in black
 *  19.  Auto-restart: reset DOM state → fire 'remember:intro-complete'
 *       so the opening transmission begins again
 */

class FinalChapter {
  constructor() {
    /* ── Master overlay ── */
    this.overlay         = document.getElementById('fc-overlay');
    this.curtain         = null;   // injected in trigger()

    /* ── Layer 1: Video ── */
    this.videoLayer      = document.getElementById('fc-video-layer');
    this.video           = document.getElementById('fc-video');
    this.videoPlaceholder= document.getElementById('fc-video-placeholder');
    this.playBtn         = document.getElementById('fc-play-btn');
    this.progressFill    = document.getElementById('fc-progress-fill');
    this.timeEl          = document.getElementById('fc-time');
    this.iconPlay        = this.overlay ? this.overlay.querySelector('.fc-icon-play')  : null;
    this.iconPause       = this.overlay ? this.overlay.querySelector('.fc-icon-pause') : null;

    /* ── Layer 2: Typewriter ── */
    this.messageLayer    = document.getElementById('fc-message-layer');
    this.messageEl       = document.getElementById('fc-message');
    this.messageCaret    = document.getElementById('fc-message-caret');
    this.starsCanvas1    = document.getElementById('fc-stars-canvas');

    /* ── Layer 3: Re-encryption ── */
    this.reencryptLayer  = document.getElementById('fc-reencrypt-layer');
    this.reencryptStatus = document.getElementById('fc-reencrypt-status');
    this.reencryptBar    = document.getElementById('fc-reencrypt-bar');
    this.reencryptPct    = document.getElementById('fc-reencrypt-pct');
    this.reencryptLog    = document.getElementById('fc-reencrypt-log');
    this.finalStatus     = document.getElementById('fc-final-status');
    this.starsCanvas2    = document.getElementById('fc-stars-canvas-2');

    /* ── State ── */
    this.triggered   = false;
    this.starsCtx1   = null;
    this.starsCtx2   = null;
    this.starParticles = [];
    this.starAnimId  = null;
  }

  /* ────────────────────────────────────────────────────────
     PUBLIC: called by EndingSequence._openFinalMemory()
     ──────────────────────────────────────────────────────── */

  async trigger() {
    if (this.triggered) return;
    this.triggered = true;

    /* Build the fade curtain once */
    this.curtain = document.createElement('div');
    this.curtain.className = 'fc-curtain';
    this.overlay.appendChild(this.curtain);

    /* ── Step 1: Fade the ending overlay away ── */
    const endingOverlay = document.getElementById('ending-overlay');
    if (endingOverlay) {
      endingOverlay.style.transition = 'opacity 1.4s ease';
      endingOverlay.style.opacity    = '0';
      await this._wait(1500);
      endingOverlay.style.display = 'none';
    }

    /* ── Step 2: Reveal the FC master overlay ── */
    this.overlay.classList.add('fc-visible');
    await this._wait(400);

    /* ── Step 3: Show video layer ── */
    await this._runVideoPhase();

    /* ── Step 4: Typewriter message ── */
    await this._runMessagePhase();

    /* ── Step 5: Re-encryption terminal ── */
    await this._runReencryptPhase();

    /* ── Step 6: Fade to black and restart ── */
    await this._runFinalBlackout();
  }

  /* ──────────────────────────────────────────────────────
     PHASE A — VIDEO
     ────────────────────────────────────────────────────── */

  async _runVideoPhase() {
    /* Show video layer */
    this.videoLayer.classList.add('fc-layer-active');

    /* Check whether the video has a source */
    const hasSource = this.video &&
      (this.video.currentSrc || this.video.querySelector('source'));

    if (hasSource) {
      /* Hide placeholder, show video */
      if (this.videoPlaceholder) this.videoPlaceholder.style.display = 'none';
      this._bindVideoControls();

      /* Auto-play */
      try { await this.video.play(); } catch (_) { /* autoplay blocked — controls still work */ }

      /* Wait for video to end */
      await new Promise(resolve => {
        this.video.addEventListener('ended', resolve, { once: true });
      });

    } else {
      /* No source — show the golden placeholder for a moment */
      if (this.videoPlaceholder) {
        this.videoPlaceholder.style.display = 'flex';
      }
      /* Let them read the placeholder for a few seconds */
      await this._wait(4500);
    }

    /* Fade the video layer out */
    this.videoLayer.style.transition = 'opacity 1.8s ease';
    this.videoLayer.style.opacity    = '0';
    await this._wait(2000);
    this.videoLayer.classList.remove('fc-layer-active');
    this.videoLayer.style.opacity = '';
  }

  _bindVideoControls() {
    if (!this.video || !this.playBtn) return;

    /* Play / pause toggle */
    this.playBtn.addEventListener('click', () => {
      if (this.video.paused) {
        this.video.play();
        this._setPlayState(true);
      } else {
        this.video.pause();
        this._setPlayState(false);
      }
    });

    /* Track progress */
    this.video.addEventListener('timeupdate', () => {
      if (!this.video.duration) return;
      const pct = (this.video.currentTime / this.video.duration) * 100;
      if (this.progressFill) this.progressFill.style.width = `${pct}%`;
      if (this.timeEl) this.timeEl.textContent = this._formatTime(this.video.currentTime);
    });

    /* Click on progress bar to seek */
    const track = document.getElementById('fc-progress-track');
    if (track) {
      track.addEventListener('click', e => {
        const rect = track.getBoundingClientRect();
        const pct  = (e.clientX - rect.left) / rect.width;
        this.video.currentTime = pct * this.video.duration;
      });
    }

    this._setPlayState(true);
  }

  _setPlayState(playing) {
    if (this.iconPlay)  this.iconPlay.style.display  = playing ? 'none'  : 'block';
    if (this.iconPause) this.iconPause.style.display = playing ? 'block' : 'none';
  }

  _formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, '0')}`;
  }

  /* ──────────────────────────────────────────────────────
     PHASE B — TYPEWRITER MESSAGE ON STARRY NIGHT
     ────────────────────────────────────────────────────── */

  async _runMessagePhase() {
    /* Boot the custom star field for this layer */
    this._initStars(this.starsCanvas1, 'warm');

    /* Show the message layer */
    this.messageLayer.classList.add('fc-layer-active');

    /* Breathing room before text starts */
    await this._wait(2200);

    /* Type the message */
    await this._typeMessage('Until the day we meet again\u2026');

    /* Blink the caret for several seconds — let it breathe */
    await this._wait(5500);

    /* Hide caret */
    if (this.messageCaret) this.messageCaret.classList.add('hidden');
    await this._wait(500);

    /* Fade message layer out */
    this.messageLayer.style.transition = 'opacity 2s ease';
    this.messageLayer.style.opacity    = '0';
    await this._wait(2200);
    this.messageLayer.classList.remove('fc-layer-active');
    this.messageLayer.style.opacity = '';
    this._stopStars();
  }

  async _typeMessage(text) {
    if (!this.messageEl) return;
    this.messageEl.textContent = '';

    for (const char of text) {
      this.messageEl.textContent += char;
      await this._wait(68);   // slow, deliberate — one breath per character
    }
  }

  /* ──────────────────────────────────────────────────────
     PHASE C — RE-ENCRYPTION
     ────────────────────────────────────────────────────── */

  async _runReencryptPhase() {
    /* Boot a cooler star field for this layer */
    this._initStars(this.starsCanvas2, 'cool');

    /* Show re-encryption layer */
    this.reencryptLayer.classList.add('fc-layer-active');
    await this._wait(800);

    /* Status line */
    if (this.reencryptStatus) {
      this.reencryptStatus.textContent = 'Re-encrypting Memory Archive\u2026';
    }
    await this._wait(1000);

    /* Run the progress animation (8 seconds total) */
    await this._animateEncryption();

    /* "Memory Archive Secured" */
    await this._wait(800);
    if (this.finalStatus) {
      this.finalStatus.textContent = 'Memory Archive Secured';
      this.finalStatus.classList.add('fc-status-visible');
    }

    /* Show the mission-complete footer */
    await this._wait(1800);
    this._showMissionFooter();

    /* Hold on it */
    await this._wait(3500);

    /* "Connection Lost" */
    if (this.reencryptStatus) {
      this.reencryptStatus.style.transition = 'opacity 0.8s ease';
      this.reencryptStatus.style.opacity    = '0';
      await this._wait(900);
      this.reencryptStatus.textContent = 'Connection Lost';
      this.reencryptStatus.style.color = 'rgba(255,255,255,0.4)';
      this.reencryptStatus.style.opacity = '1';
    }

    await this._wait(2500);
  }

  async _animateEncryption() {
    const DURATION = 8000; // 8 s

    /* Log messages that appear as encryption progresses */
    const logs = [
      { at: 0.08,  text: 'Initialising quantum cipher protocol...' },
      { at: 0.18,  text: 'Flushing crystal resonance cache...' },
      { at: 0.30,  text: 'Compressing fragment index 01–04...' },
      { at: 0.42,  text: 'Crystal integrity sealed [04/12]' },
      { at: 0.54,  text: 'Encrypting emotional payload...' },
      { at: 0.66,  text: 'Purging cognitive bridge signatures...' },
      { at: 0.78,  text: 'Sealing memory vault containers...' },
      { at: 0.88,  text: 'Archiving fragment index 09–12...' },
      { at: 0.96,  text: 'Finalising encryption checksum...' },
    ];

    const start = performance.now();
    let  lastLogIdx = 0;

    return new Promise(resolve => {
      const tick = (now) => {
        const elapsed = Math.min(now - start, DURATION);
        const pct     = elapsed / DURATION;
        const pctInt  = Math.round(pct * 100);

        /* Update bar & counter */
        if (this.reencryptBar) this.reencryptBar.style.width = `${pctInt}%`;
        if (this.reencryptPct) this.reencryptPct.textContent = `${pctInt}%`;

        /* Dim the Memory Core environment proportionally */
        this._dimEnvironment(pct);

        /* Emit log lines at their trigger percentages */
        for (let i = lastLogIdx; i < logs.length; i++) {
          if (pct >= logs[i].at) {
            this._addLogLine(logs[i].text);
            lastLogIdx = i + 1;
          }
        }

        if (elapsed < DURATION) {
          requestAnimationFrame(tick);
        } else {
          if (this.reencryptBar) this.reencryptBar.style.width = '100%';
          if (this.reencryptPct) this.reencryptPct.textContent = '100%';
          resolve();
        }
      };

      requestAnimationFrame(tick);
    });
  }

  _addLogLine(text) {
    if (!this.reencryptLog) return;
    const line = document.createElement('p');
    line.className = 'fc-log-line';
    line.textContent = `> ${text}`;
    this.reencryptLog.appendChild(line);

    /* Keep only the last 5 visible */
    const lines = this.reencryptLog.querySelectorAll('.fc-log-line');
    if (lines.length > 5) {
      lines[0].style.transition = 'opacity 0.5s ease';
      lines[0].style.opacity    = '0';
      setTimeout(() => lines[0].remove(), 500);
    }
  }

  /* Progressively dims crystals, core, and particle field */
  _dimEnvironment(pct) {
    /* Crystal slots fade toward translucent */
    const slots = document.querySelectorAll('.crystal-gem.restored');
    slots.forEach(gem => {
      gem.style.opacity = `${Math.max(1 - pct, 0.08)}`;
    });

    /* Core heart dims */
    const heartSvg = document.getElementById('core-heart-svg');
    if (heartSvg) {
      heartSvg.style.opacity = `${Math.max(1 - pct * 0.85, 0.12)}`;
    }

    /* Core glow dims */
    const heartGlow = document.getElementById('core-heart-glow');
    if (heartGlow) {
      heartGlow.style.opacity = `${Math.max(1 - pct, 0.0)}`;
    }

    /* Particle field dims */
    const particleCanvas = document.getElementById('particle-canvas');
    if (particleCanvas) {
      particleCanvas.style.opacity = `${Math.max(1 - pct * 0.9, 0.05)}`;
    }

    /* Counter dims */
    const counter = document.querySelector('.crystal-counter');
    if (counter) {
      counter.style.opacity = `${Math.max(1 - pct, 0.0)}`;
    }
  }

  _showMissionFooter() {
    /* Inject the footer if it doesn't exist yet */
    let footer = this.reencryptLayer.querySelector('.fc-mission-footer');
    if (!footer) {
      footer = document.createElement('div');
      footer.className = 'fc-mission-footer';
      footer.innerHTML = `
        <span class="fc-mission-project">PROJECT: REMEMBER</span>
        <span class="fc-mission-complete">Mission Complete</span>
        <span class="fc-mission-sub">Memory Archive Fully Restored</span>
      `;
      this.reencryptLayer.appendChild(footer);
    }

    /* Trigger transition */
    requestAnimationFrame(() => {
      footer.classList.add('fc-footer-visible');
    });
  }

  /* ──────────────────────────────────────────────────────
     PHASE D — FINAL BLACKOUT + RESTART
     ────────────────────────────────────────────────────── */

  async _runFinalBlackout() {
    /* Draw the curtain */
    this.curtain.classList.add('fc-curtain-drawn');
    await this._wait(2800);   // silence inside black

    /* Stop stars */
    this._stopStars();

    /* Restart: reset everything back to the intro state */
    this._resetToIntro();
  }

  _resetToIntro() {
    /* ── Remove the FC overlay ── */
    if (this.overlay) {
      this.overlay.style.transition = 'none';
      this.overlay.style.opacity    = '0';
      this.overlay.classList.remove('fc-visible');
    }

    /* ── Reset particle canvas opacity ── */
    const particleCanvas = document.getElementById('particle-canvas');
    if (particleCanvas) particleCanvas.style.opacity = '1';

    /* ── Re-initialise the Memory Core if still mounted ── */
    const coreScreen = document.getElementById('screen-hub-core');
    if (coreScreen) {
      coreScreen.classList.remove('active');

      /* Reset heart */
      const heartSvg  = document.getElementById('core-heart-svg');
      const heartGlow = document.getElementById('core-heart-glow');
      if (heartSvg)  { heartSvg.style.opacity  = ''; heartSvg.classList.remove('healing', 'fully-healed'); }
      if (heartGlow) { heartGlow.style.opacity = ''; heartGlow.className = 'core-heart-glow'; }

      /* Clear orbit slots — they'll be rebuilt by MemoryCore.init() */
      const orbitScene = document.getElementById('orbit-scene');
      if (orbitScene) orbitScene.innerHTML = '<div class="orbit-ring" aria-hidden="true"></div>';

      /* Append the heart back */
      const heartWrap = document.querySelector('.memory-core-center');
      if (heartWrap && orbitScene) orbitScene.appendChild(heartWrap);
    }

    /* ── Reset ending overlay ── */
    const endingOverlay = document.getElementById('ending-overlay');
    if (endingOverlay) {
      endingOverlay.style.display = '';
      endingOverlay.style.opacity = '';
      endingOverlay.classList.remove('active');
      endingOverlay.setAttribute('aria-hidden', 'true');
    }

    /* ── Clear localStorage so crystals start fresh ── */
    try { localStorage.removeItem('remember:restored'); } catch (_) {}

    /* ── Reset controllers ── */
    if (window.EndingSequence) window.EndingSequence.triggered = false;
    this.triggered = false;

    /* ── Reset MemoryCore state ── */
    if (window.MemoryCore) {
      window.MemoryCore.restoredCount = 0;
      window.MemoryCore.slots.forEach(s => {
        s.restored = false;
        s.title = null;
      });
    }

    /* ── Re-show the intro screen ── */
    const introScreen = document.getElementById('screen-intro');
    if (introScreen) {
      introScreen.style.display = '';
      introScreen.style.opacity = '';
      introScreen.classList.remove('fading-out');
      introScreen.classList.add('active');

      /* Clear old lines */
      const linesContainer = introScreen.querySelector('.intro-lines');
      if (linesContainer) linesContainer.innerHTML = '';
    }

    /* Hide landing and boot screens */
    ['screen-landing', 'screen-boot'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('active');
        el.style.display = '';
        el.style.opacity = '';
      }
    });

    /* ── Small breathing pause then re-fire the intro ── */
    setTimeout(() => {
      if (window.Intro) window.Intro._runSequence();
    }, 800);
  }

  /* ──────────────────────────────────────────────────────
     STAR FIELD — a minimal canvas starfield used for
     the message layer and the re-encryption layer
     ────────────────────────────────────────────────────── */

  _initStars(canvas, palette) {
    if (!canvas) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx     = canvas.getContext('2d');

    const isWarm = palette === 'warm';

    /* Generate stars */
    const count = Math.min(Math.floor((canvas.width * canvas.height) / 7000), 160);
    this.starParticles = Array.from({ length: count }, () => ({
      x:     Math.random() * canvas.width,
      y:     Math.random() * canvas.height,
      r:     Math.random() * 1.2 + 0.3,
      alpha: Math.random() * 0.5 + 0.1,
      speed: Math.random() * 0.0004 + 0.0002,
      phase: Math.random() * Math.PI * 2,
      /* Warm = amber/rose tints; cool = blue/cyan tints */
      hue:   isWarm
        ? (Math.random() > 0.7 ? 'rgba(255,210,130,' : 'rgba(220,180,255,')
        : (Math.random() > 0.7 ? 'rgba(0,188,212,'   : 'rgba(180,160,255,'),
    }));

    /* Store refs for the animation loop */
    if (palette === 'warm') {
      this.starsCtx1 = ctx;
    } else {
      this.starsCtx2 = ctx;
    }

    this._animateStars(canvas, ctx);
  }

  _animateStars(canvas, ctx) {
    const draw = (t) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.starParticles.forEach(s => {
        const a = s.alpha * (0.6 + 0.4 * Math.sin(t * s.speed * 1000 + s.phase));
        ctx.fillStyle = s.hue + a.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      this.starAnimId = requestAnimationFrame(draw);
    };
    this.starAnimId = requestAnimationFrame(draw);
  }

  _stopStars() {
    if (this.starAnimId) {
      cancelAnimationFrame(this.starAnimId);
      this.starAnimId = null;
    }
  }

  /* ──────────────────────────────────────────────────────
     UTILITY
     ────────────────────────────────────────────────────── */

  _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/* Global single instance */
window.FinalChapter = new FinalChapter();
