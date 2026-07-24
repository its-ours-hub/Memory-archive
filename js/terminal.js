/**
 * PROJECT: REMEMBER
 * Typewriter & Diagnostic Log Engine
 * Creates typewriter animations for terminal readouts and system telemetry logs
 */

class TerminalLogger {
  constructor() {
    this.bootBox = null;
    this.consoleBox = null;
  }

  /**
   * Sets the elements to log to
   */
  setContainers(bootElementId, consoleElementId) {
    this.bootBox = document.getElementById(bootElementId);
    this.consoleBox = document.getElementById(consoleElementId);
  }

  /**
   * Helper to fetch formatted current time string [HH:MM:SS]
   */
  getTimeString() {
    const d = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    return `[${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}]`;
  }

  /**
   * Types a single line character by character in the designated terminal box.
   * Supports custom delays and styling classes.
   * Returns a Promise that resolves when typing is complete.
   */
  typeLine(container, text, classType = '', charSpeed = 15) {
    return new Promise((resolve) => {
      if (!container) {
        resolve();
        return;
      }

      const lineDiv = document.createElement('div');
      lineDiv.className = `log-line ${classType}`;
      
      // Timestamp prefix
      const timeSpan = document.createElement('span');
      timeSpan.className = 'log-time';
      timeSpan.textContent = this.getTimeString();
      lineDiv.appendChild(timeSpan);

      // System prefix
      const prefixSpan = document.createElement('span');
      prefixSpan.className = 'log-prefix';
      prefixSpan.textContent = ' SYS // ';
      lineDiv.appendChild(prefixSpan);

      // Content span to type text into
      const contentSpan = document.createElement('span');
      lineDiv.appendChild(contentSpan);

      // Caret indicator during typing
      const caret = document.createElement('span');
      caret.className = 'terminal-caret';
      caret.textContent = '▋';
      caret.style.animation = 'pulse-opacity 0.2s infinite';
      lineDiv.appendChild(caret);

      container.appendChild(lineDiv);
      container.scrollTop = container.scrollHeight;

      let idx = 0;
      
      const typeNextChar = () => {
        if (idx < text.length) {
          contentSpan.textContent += text.charAt(idx);
          idx++;
          container.scrollTop = container.scrollHeight;
          
          // Randomize speed slightly for a more human/cinematic feel (±40%)
          const jitter = charSpeed * 0.4;
          const delay = charSpeed + (Math.random() * jitter * 2 - jitter);
          setTimeout(typeNextChar, delay);
        } else {
          caret.remove(); // Remove active caret when finished
          resolve();
        }
      };
      
      // Start typing
      setTimeout(typeNextChar, charSpeed);
    });
  }

  /**
   * Appends a log line immediately without typing animation (useful for fast back-logging)
   */
  writeLine(container, text, classType = '') {
    if (!container) return;

    const lineDiv = document.createElement('div');
    lineDiv.className = `log-line ${classType}`;

    const timeSpan = document.createElement('span');
    timeSpan.className = 'log-time';
    timeSpan.textContent = this.getTimeString();
    lineDiv.appendChild(timeSpan);

    const prefixSpan = document.createElement('span');
    prefixSpan.className = 'log-prefix';
    prefixSpan.textContent = ' SYS // ';
    lineDiv.appendChild(prefixSpan);

    const contentSpan = document.createElement('span');
    contentSpan.textContent = text;
    lineDiv.appendChild(contentSpan);

    container.appendChild(lineDiv);
    container.scrollTop = container.scrollHeight;
  }

  /**
   * Clears a terminal container
   */
  clear(container) {
    if (container) {
      container.innerHTML = '';
    }
  }
}

// Global Single Instance
window.Terminal = new TerminalLogger();
