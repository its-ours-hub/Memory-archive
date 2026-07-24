/**
 * PROJECT: REMEMBER
 * Main Application Orchestrator
 * Coordinates boot sequences, screen transitions, custom cursor glow,
 * clock synchronizers, and overall component bindings.
 *
 * Phase 2 update: boot sequence is now deferred until after the
 * cinematic intro (intro.js) fires 'remember:intro-complete'.
 */

class Application {
  constructor() {
    this.bootScreen     = null;
    this.hubScreen      = null;  // legacy archive console — reserved for puzzle entry
    this.hubCoreScreen  = null;  // Phase 3: Memory Core hub
    this.scanner        = null;
    this.enterBtn       = null;
    this.clockInterval  = null;
    this.init();
  }

  init() {
    window.addEventListener('DOMContentLoaded', () => {
      // Screen references
      this.bootScreen    = document.getElementById('screen-boot');
      this.hubScreen     = document.getElementById('screen-hub');      // legacy
      this.hubCoreScreen = document.getElementById('screen-hub-core'); // Phase 3

      // Controls
      this.scanner  = document.getElementById('scanner-sync');
      this.enterBtn = document.getElementById('enter-archive-btn');

      // Init elements inside components
      window.Terminal.setContainers('boot-diagnostics-box', 'terminal-logs-stream');

      // Set up global listeners (cursor glow, audio, etc.) immediately
      this.setupGlobalListeners();

      // Kick off the cinematic intro sequence
      window.Intro.init();

      // Wait for intro to signal completion before showing the boot screen
      document.addEventListener('remember:intro-complete', () => {
        this.bootScreen.classList.add('active');
        this.runBootSequence();
      }, { once: true });
    });
  }

  /**
   * Diagnostic typing logs during first load
   */
  async runBootSequence() {
    const box = document.getElementById('boot-diagnostics-box');
    if (!box) return;
    
    window.Terminal.clear(box);
    
    await window.Terminal.typeLine(box, 'INITIALIZING ARCHIVE CONSOLE...', 'log-info', 10);
    await window.Terminal.typeLine(box, 'LOADING CRYPTO DESIGN LANGUAGE...', '', 8);
    await window.Terminal.typeLine(box, 'COMMENCING COGNITIVE NODE SCAN...', '', 8);
    await window.Terminal.typeLine(box, 'LATENCY CHECK: 5,400 KM (TRANSATLANTIC FIBER LINK)...', 'log-warning', 10);
    await window.Terminal.typeLine(box, 'DETECTION: 4 MEMORY VECTORS CORRUPTED AND LOCKED.', 'log-warning', 8);
    await window.Terminal.typeLine(box, 'LINK STABILITY: DESYNCED // SECURE BRIDGE REQUIRED.', 'log-warning', 10);
    await window.Terminal.typeLine(box, 'AWAITING USER IDENTITY MATRIX FOR SYNC...', 'log-success', 12);
    
    // Enable authentication trigger elements
    if (this.enterBtn) {
      this.enterBtn.style.opacity = '1';
      this.enterBtn.style.pointerEvents = 'all';
      this.enterBtn.textContent = 'Establish Neural Link';
    }
  }

  /**
   * Sets up mouse glow coordinates, UI hover audio clips, and button events
   */
  setupGlobalListeners() {
    // Custom cursor light follow positioning
    const cursorGlow = document.getElementById('cursor-glow');
    window.addEventListener('mousemove', (e) => {
      if (cursorGlow) {
        cursorGlow.style.left = `${e.clientX}px`;
        cursorGlow.style.top = `${e.clientY}px`;
      }
    });

    // Expand flashlight glow circle when hovering clickable entities
    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest('.interactive, button, a, .scanner-container');
      if (target) {
        cursorGlow.classList.add('interactive-hover');
        if (window.SoundManager && target.classList.contains('interactive')) {
          // Soft ticking on card hovers
          window.SoundManager.playHover();
        }
      }
    });

    document.addEventListener('mouseout', (e) => {
      const target = e.target.closest('.interactive, button, a, .scanner-container');
      if (target) {
        cursorGlow.classList.remove('interactive-hover');
      }
    });

    // Audio Mute System Switcher
    const audioBtn = document.getElementById('audio-btn');
    const audioText = document.getElementById('audio-status-text');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        // Initialize browser audio nodes context dynamically
        window.SoundManager.init();
        
        const isMuted = window.SoundManager.toggleMute();
        
        if (isMuted) {
          audioBtn.classList.remove('active');
          audioText.textContent = 'Sound Off';
        } else {
          audioBtn.classList.add('active');
          audioText.textContent = 'Sound On';
          window.SoundManager.playClick();
        }
      });
      
      audioBtn.addEventListener('mouseenter', () => {
        if (window.SoundManager) window.SoundManager.playHover();
      });
    }

    // Fingerprint Scanner Sync Trigger
    if (this.scanner) {
      this.scanner.addEventListener('click', () => this.triggerSyncTransition());
    }

    // Establish link button trigger
    if (this.enterBtn) {
      this.enterBtn.addEventListener('click', () => this.triggerSyncTransition());
      this.enterBtn.addEventListener('mouseenter', () => {
        if (window.SoundManager) window.SoundManager.playHover();
      });
    }
  }

  /**
   * Transition sequence moving from Boot Portal to Archive Console
   */
  async triggerSyncTransition() {
    if (this.scanner.classList.contains('syncing')) return;

    // Start audio context on click fallback
    window.SoundManager.init();
    
    // Play transition sweep sound
    window.SoundManager.playAccessSweep();

    // Trigger fingerprint laser animation
    this.scanner.classList.add('syncing');
    if (this.enterBtn) {
      this.enterBtn.textContent = 'Synchronizing Link...';
      this.enterBtn.style.pointerEvents = 'none';
      this.enterBtn.style.opacity = '0.7';
    }

    const box = document.getElementById('boot-diagnostics-box');
    await window.Terminal.typeLine(box, 'SYNC PROTOCOL: COMMENCING PAIRING...', 'log-info', 10);
    await window.Terminal.typeLine(box, 'IDENTITY VERIFIED: TARGET LINK MATCH CONFIRMED.', 'log-success', 10);
    await window.Terminal.typeLine(box, 'COGNITIVE BRIDGE: ONLINE. REDIRECTING ARCHIVE...', 'log-success', 10);

    // Wait for cinematic laser scan loop completion
    setTimeout(() => {
      // Transition to the Memory Core hub (Phase 3)
      this.bootScreen.classList.remove('active');
      this.hubCoreScreen.classList.add('active');

      // Initialise the Memory Core orbit + crystal slots
      window.MemoryCore.init();

      // Start live clock in core nav
      this.startCoreClock();

      /* Legacy archive console disabled for now — will be used for
         individual puzzle entry screens in a future phase. */
      // window.Archive.init('nodes-grid-container', 'details-drawer');
      // this.startConsoleTelemetry();
    }, 1200);
  }

  /**
   * Drives the #core-clock live timestamp in the Memory Core nav.
   */
  startCoreClock() {
    const clockEl = document.getElementById('core-clock');
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const d = new Date();
      if (clockEl) {
        clockEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      }
    };
    tick();
    this.clockInterval = setInterval(tick, 1000);
  }

  /**
   * Types active greeting telemetry log items once dashboard opens
   */
  async startConsoleTelemetry() {
    const consoleBox = document.getElementById('terminal-logs-stream');
    if (!consoleBox) return;

    window.Terminal.clear(consoleBox);
    
    await window.Terminal.typeLine(consoleBox, 'SYSTEM STATUS: COGNITIVE BRIDGE ONLINE.', 'log-success', 12);
    await window.Terminal.typeLine(consoleBox, 'CONNECTION LATENCY: 5,400 KM // 120ms (TRANSATLANTIC FIBER).', 'log-warning', 10);
    await window.Terminal.typeLine(consoleBox, 'INTEGRITY AUDIT: 4 CORE SECTORS DETECTED AS CORRUPTED.', 'log-warning', 12);
    await window.Terminal.typeLine(consoleBox, 'GUIDANCE: Select an active memory node to attempt recovery.', '', 10);
  }

  /**
   * Updates coordinates clocks in console headers
   */
  startSyncClocks() {
    const timeVal = document.getElementById('stat-time');
    
    const updateTime = () => {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      if (timeVal) {
        timeVal.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} UT`;
      }
    };
    
    updateTime();
    this.clockInterval = setInterval(updateTime, 1000);
  }
}

// Global Single Instance
window.App = new Application();
