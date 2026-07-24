/**
 * PROJECT: REMEMBER
 * SPA Router [router.js]
 * 
 * Handles seamless transitions between Memory Core, Puzzle, and Memory pages.
 * Fetches HTML partials and swaps them without hard page refreshes.
 */

class Router {
  constructor() {
    this.container = document.querySelector('.screen-container');
    this.transitionOverlay = document.createElement('div');
    this.transitionOverlay.className = 'spa-transition';
    this.transitionOverlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: #000;
      z-index: 9999;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.8s ease;
    `;
    document.body.appendChild(this.transitionOverlay);

    this.activeDynamicScreen = null;

    // Get the base directory path of the application (works for subdirectories and file://)
    this.baseUrl = new URL('.', window.location.href).href;

    // Handle browser back button
    window.addEventListener('popstate', (e) => {
      if (e.state && e.state.path) {
        this.navigate(e.state.path, true);
      } else {
        this.navigate('index.html', true);
      }
    });
  }

  /**
   * Navigate to a new path seamlessly.
   * @param {string} path - URL path to navigate to
   * @param {boolean} isPopState - True if triggered by browser back button
   */
  async navigate(path, isPopState = false) {
    // Play transition sound if available
    if (window.SoundManager && window.SoundManager.playAccessSweep) {
      window.SoundManager.playAccessSweep();
    }

    // Determine if we are returning to the hub core
    const normalizedPath = path.toLowerCase().replace(/\\/g, '/');
    const isHub = normalizedPath.includes('index.html') ||
      normalizedPath === '' ||
      normalizedPath === '/' ||
      normalizedPath === '.' ||
      normalizedPath === './' ||
      normalizedPath === '../index.html';

    const targetPath = isHub ? 'index.html' : path;

    // 1. Fade out (show black overlay)
    this.transitionOverlay.style.pointerEvents = 'all';
    this.transitionOverlay.style.opacity = '1';

    // Wait for fade out
    await new Promise(resolve => setTimeout(resolve, 800));

    // Update history (wrapped in try-catch to prevent file:// security errors)
    if (!isPopState) {
      try {
        const stateUrl = new URL(targetPath, this.baseUrl).href;
        history.pushState({ path: targetPath }, '', stateUrl);
      } catch (err) {
        console.warn('[Router] history.pushState failed (expected on file://):', err);
      }
    }

    // 2. Fetch and swap content
    if (isHub) {
      // Returning to core hub
      this._activateCoreHub();
    } else {
      // Loading a puzzle or memory page
      // Resolve the fetch target relative to the SPA base url
      const fetchUrl = new URL(targetPath, this.baseUrl).href;
      await this._loadDynamicPage(fetchUrl);
    }

    // 3. Fade in (hide black overlay)
    setTimeout(() => {
      this.transitionOverlay.style.opacity = '0';
      this.transitionOverlay.style.pointerEvents = 'none';
    }, 100);
  }

  _activateCoreHub() {
    // Remove injected page-specific styles from previous puzzle
    this._cleanDynamicStyles();

    // Hide dynamic screen if exists
    if (this.activeDynamicScreen) {
      this.activeDynamicScreen.classList.remove('active');
      this.activeDynamicScreen.remove();
      this.activeDynamicScreen = null;
    }

    // Reset URL back to the SPA base path
    try {
      history.replaceState({}, '', this.baseUrl);
    } catch (err) {
      console.warn('[Router] history.replaceState failed:', err);
    }

    // Hide all existing screens, then show hub core
    const screens = this.container.querySelectorAll('.screen');
    screens.forEach(s => s.classList.remove('active'));

    const coreScreen = document.getElementById('screen-hub-core');
    if (coreScreen) {
      coreScreen.classList.add('active');
    }

    // Refresh memory core state in case crystals were solved
    if (window.MemoryCore) {
      window.MemoryCore._replaySavedRestorations();
    }
  }

  /**
   * Remove all style nodes previously injected for a dynamic page.
   */
  _cleanDynamicStyles() {
    document.querySelectorAll('[data-dynamic-style]').forEach(el => el.remove());
  }

  /**
   * Extract <style> and <link rel="stylesheet"> from a parsed document's <head>,
   * inject them into the live document <head>, and return a Promise that resolves
   * once all external stylesheets have finished loading.
   */
  async _injectPageStyles(doc) {
    const loadPromises = [];

    doc.head.querySelectorAll('style, link[rel="stylesheet"]').forEach(node => {
      if (node.tagName === 'STYLE') {
        // Inline <style> block — clone and tag it
        const styleEl = document.createElement('style');
        styleEl.setAttribute('data-dynamic-style', '');
        styleEl.textContent = node.textContent;
        document.head.appendChild(styleEl);

      } else if (node.tagName === 'LINK') {
        // External stylesheet — resolve its href relative to the page being loaded,
        // skip if an identical href is already in the live document.
        const rawHref = node.getAttribute('href') || '';
        if (!rawHref) return;

        // Resolve href relative to the fetched page's URL (this.baseUrl points to
        // the SPA root, so puzzle stylesheets like ../css/theme.css resolve correctly)
        let resolvedHref;
        try {
          resolvedHref = new URL(rawHref, this._currentPageUrl || this.baseUrl).href;
        } catch {
          resolvedHref = rawHref;
        }

        // Skip if already loaded in the document
        const alreadyLoaded = Array.from(
          document.querySelectorAll('link[rel="stylesheet"]')
        ).some(l => l.href === resolvedHref);
        if (alreadyLoaded) return;

        const linkEl = document.createElement('link');
        linkEl.rel = 'stylesheet';
        linkEl.href = resolvedHref;
        linkEl.setAttribute('data-dynamic-style', '');

        // Wait for it to load (or fail) before we reveal the page
        const p = new Promise(resolve => {
          linkEl.addEventListener('load',  resolve);
          linkEl.addEventListener('error', resolve); // don't hang on 404
        });
        loadPromises.push(p);

        document.head.appendChild(linkEl);
      }
    });

    // Wait for all external sheets to finish loading
    if (loadPromises.length) {
      await Promise.all(loadPromises);
    }
  }

  async _loadDynamicPage(path) {
    try {
      // Store the URL of the page being loaded so relative stylesheet hrefs resolve correctly
      this._currentPageUrl = path;

      const response = await fetch(path);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();

      // Create a temporary DOM parser
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, 'text/html');

      // Collect ALL inline scripts first (before DOM is moved)
      const inlineScripts = [];
      doc.querySelectorAll('script').forEach(script => {
        // Skip external scripts (already loaded globally): puzzle.js, particles.js, sound.js, memory.js
        const src = script.getAttribute('src') || '';
        if (src) return; // skip external
        if (script.textContent.trim()) {
          inlineScripts.push(script.textContent);
        }
      });

      // ── KEY FIX: inject page-specific styles BEFORE touching the DOM ──────
      // Remove styles from any previous dynamic page first
      this._cleanDynamicStyles();
      // Inject <style> blocks and wait for <link> sheets to fully load
      await this._injectPageStyles(doc);
      // ──────────────────────────────────────────────────────────────────────

      // Hide current screens
      const screens = this.container.querySelectorAll('.screen');
      screens.forEach(s => s.classList.remove('active'));

      // Remove old dynamic screen if any
      if (this.activeDynamicScreen) {
        this.activeDynamicScreen.remove();
        this.activeDynamicScreen = null;
      }

      // Create new dynamic screen
      this.activeDynamicScreen = document.createElement('div');
      this.activeDynamicScreen.className = 'screen active dynamic-screen';
      this.activeDynamicScreen.id = 'dynamic-page';

      // Extract main content (everything in body except scripts/canvas/cursor-glow)
      doc.body.childNodes.forEach(node => {
        if (node.tagName === 'SCRIPT') return;
        if (node.tagName === 'CANVAS') return;
        if (node.id && (node.id === 'particle-canvas' || node.id === 'cursor-glow')) return;
        this.activeDynamicScreen.appendChild(node.cloneNode(true));
      });

      // Inject into screen container
      this.container.appendChild(this.activeDynamicScreen);

      // Wait a frame for DOM to settle with styles applied
      await new Promise(r => requestAnimationFrame(r));

      // Step 1: eval the PUZZLE_CONFIG / MEMORY_CONFIG script first
      for (const code of inlineScripts) {
        if (code.includes('window.PUZZLE_CONFIG') || code.includes('window.MEMORY_CONFIG')) {
          try { eval(code); } catch (e) { console.warn('[Router] Config script error:', e); }
          break;
        }
      }

      // Step 2: Run the remaining interaction/hint scripts BEFORE the engine.
      // This ensures custom keydown handlers are registered first and can use
      // stopImmediatePropagation() to intercept before the engine sees the keystroke.
      for (const code of inlineScripts) {
        if (code.includes('window.PUZZLE_CONFIG') || code.includes('window.MEMORY_CONFIG')) continue;
        const trimmed = code.trim();
        if (trimmed === 'window.Puzzle = new PuzzleEngine();' ||
          trimmed === 'window.Memory = new MemoryViewer();') continue;
        try {
          eval(code);
        } catch (e) {
          console.warn('[Router] Inline script error:', e);
        }
      }

      // Step 3: Instantiate the engine LAST (its keydown listener registers after the custom ones)
      // Skip if the page manages its own solve flow via customEngine flag
      const cfg = window.PUZZLE_CONFIG;
      if (cfg && cfg.customEngine) {
        // Page handles everything itself — do not instantiate PuzzleEngine
      } else if (cfg && path.includes('puzzle')) {
        window.Puzzle = new PuzzleEngine();
      } else if (window.MEMORY_CONFIG && path.includes('memory')) {
        window.Memory = new MemoryViewer();
      }

    } catch (err) {
      console.error('[Router] Failed to load page:', err);
      this._activateCoreHub(); // Fallback
    }
  }
}

// Instantiate globally
window.AppRouter = new Router();
