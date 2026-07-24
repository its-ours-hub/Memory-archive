/**
 * PROJECT: REMEMBER
 * Memory Archive Database & UI Controller
 * Stores the states of the memory nodes, builds the interface dynamically,
 * and manages interactions with the details slide-out drawer.
 */

class ArchiveController {
  constructor() {
    this.nodes = [
      {
        id: 'NODE_01',
        title: 'The First Spark',
        date: 'JULY 14, 2024',
        coords: '40.71° N, 74.00° W (NYC)',
        level: 'LDR // SECURE_CACHE',
        status: 'corrupted',
        locked: false,
        narrative: 'A rainy Tuesday night in Manhattan, a sunny morning in London. We established our first connection. We stayed on a call for eight hours. We spoke about nothing, and yet, we spoke about everything. This is the origin node.'
      },
      {
        id: 'NODE_02',
        title: 'Whispers in the Static',
        date: 'OCTOBER 08, 2024',
        coords: '51.50° N, 0.12° W (LDN)',
        level: 'LDR // AUDIO_CACHE',
        status: 'corrupted',
        locked: false,
        narrative: 'A voice memo of laughter compressed through deep-sea fiber optic cables. The digital static was thick, but the signal was warm. \'Can you hear me?\' followed by a long silence, then laughter. Decrypt this wave.'
      },
      {
        id: 'NODE_03',
        title: 'Gare du Nord Sanctuary',
        date: 'JANUARY 02, 2025',
        coords: '48.85° N, 2.35° E (PAR)',
        level: 'SHARED // SPATIAL_CORE',
        status: 'corrupted',
        locked: true,
        narrative: 'A physical intersection. The train station was freezing, but Gare du Nord felt like a sanctuary. A momentary collapse of distance. Latency: 0ms. The memory of physical touch that made 5,400 KM vanish.'
      },
      {
        id: 'NODE_04',
        title: 'Constellation Alignment',
        date: 'APRIL 15, 2025',
        coords: '34.05° N, 118.24° W (LAX)',
        level: 'LDR // ORBITAL_CORE',
        status: 'corrupted',
        locked: true,
        narrative: 'Stargazing through separate windows under different timezone skies. We aligned our phones to find the exact same constellation. Two coordinates, one single celestial map. An alignment of hearts.'
      }
    ];

    this.gridContainer = null;
    this.drawer = null;
    this.selectedNode = null;
  }

  /**
   * Initializes the nodes grid and binds event handlers
   */
  init(gridContainerId, drawerId) {
    this.gridContainer = document.getElementById(gridContainerId);
    this.drawer = document.getElementById(drawerId);
    
    if (!this.gridContainer) return;
    
    this.renderGrid();
    this.setupListeners();
  }

  /**
   * Generates the memory nodes dynamically in the UI
   */
  renderGrid() {
    this.gridContainer.innerHTML = '';
    
    this.nodes.forEach((node, index) => {
      const card = document.createElement('div');
      
      // Floating animation class delays
      const floatClass = `float-y-${(index % 4) + 1}`;
      
      card.className = `memory-node glass-panel interactive ${node.status} ${node.locked ? 'locked' : ''} ${floatClass}`;
      card.setAttribute('data-node-id', node.id);
      
      card.innerHTML = `
        <div class="node-meta">
          <span class="node-id">${node.id}</span>
          <span class="node-status-badge">${node.locked ? 'LOCKED' : node.status.toUpperCase()}</span>
        </div>
        
        <div class="node-info">
          <h3 class="node-title">${node.title}</h3>
          <span class="node-date">${node.date}</span>
        </div>
        
        <div class="node-lock-overlay">
          <div class="lock-icon"><i class="fa-solid fa-lock"></i></div>
          <span class="lock-label">LINK SYNC REQUIRED</span>
        </div>
      `;
      
      this.gridContainer.appendChild(card);
    });
  }

  /**
   * Sets up drawer click listeners and node interactions
   */
  setupListeners() {
    // Click on node card
    this.gridContainer.addEventListener('click', (e) => {
      const card = e.target.closest('.memory-node');
      if (!card) return;

      const nodeId = card.getAttribute('data-node-id');
      const node = this.nodes.find(n => n.id === nodeId);
      
      if (node) {
        if (node.locked) {
          // Play synth error
          if (window.SoundManager) window.SoundManager.playGlitch();
          // Log feedback in console
          if (window.Terminal) {
            window.Terminal.typeLine(
              document.getElementById('terminal-logs-stream'),
              `ACCESS DENIED: ${node.id} is encrypted. Restore previous blocks first.`,
              0,
              'log-warning'
            );
          }
        } else {
          // Open details drawer
          this.openNodeDetails(node);
        }
      }
    });

    // Close details drawer
    const closeBtn = document.getElementById('details-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeDrawer());
    }

    // Restore node trigger (placeholder for future puzzle entry)
    const restoreBtn = document.getElementById('restore-node-btn');
    if (restoreBtn) {
      restoreBtn.addEventListener('click', () => {
        if (window.SoundManager) window.SoundManager.playClick();
        if (window.Terminal && this.selectedNode) {
          window.Terminal.typeLine(
            document.getElementById('terminal-logs-stream'),
            `CONNECTING DECRYPTION DECK TO ${this.selectedNode.id}... SYNCING PUZZLE_ENGINE.`,
            0,
            'log-info'
          );
        }
      });
    }
  }

  /**
   * Populates the details drawer and slides it in
   */
  openNodeDetails(node) {
    this.selectedNode = node;
    
    // Play interaction sound
    if (window.SoundManager) window.SoundManager.playClick();

    // Populate drawer elements
    document.getElementById('detail-node-id').textContent = node.id;
    document.getElementById('detail-node-title').textContent = node.title;
    document.getElementById('detail-node-coords').textContent = node.coords;
    document.getElementById('detail-node-level').textContent = node.level;
    document.getElementById('detail-node-date').textContent = node.date;
    
    const statusVal = document.getElementById('detail-node-status');
    statusVal.textContent = node.status.toUpperCase();
    
    // Reset visualizer condition styles
    const visualizerBox = document.getElementById('details-visualizer');
    const restoreBtn = document.getElementById('restore-node-btn');
    
    visualizerBox.className = 'details-visualizer-box';
    if (node.status === 'corrupted') {
      visualizerBox.classList.add('corrupted');
      statusVal.style.color = 'var(--color-corrupted)';
      restoreBtn.style.display = 'block';
      restoreBtn.textContent = 'Establish Decryption Bridge';
    } else {
      visualizerBox.classList.add('restored');
      statusVal.style.color = 'var(--color-restored)';
      restoreBtn.style.display = 'none'; // No need to restore completed nodes
    }

    // Type narrative explanation
    const narrativeEl = document.getElementById('detail-node-narrative');
    narrativeEl.textContent = '';
    
    // Trigger typing effect
    if (window.Terminal) {
      window.Terminal.typeLine(narrativeEl, node.narrative, 0, 'narrative-txt', 8);
    } else {
      narrativeEl.textContent = node.narrative;
    }

    // Slide in
    this.drawer.classList.add('active');
    
    // Add hover sound triggers to buttons inside drawer
    restoreBtn.addEventListener('mouseenter', () => {
      if (window.SoundManager) window.SoundManager.playHover();
    });
  }

  /**
   * Slides drawer out of view
   */
  closeDrawer() {
    if (this.drawer) {
      this.drawer.classList.remove('active');
      this.selectedNode = null;
      if (window.SoundManager) window.SoundManager.playHover();
    }
  }
}

// Global Single Instance
window.Archive = new ArchiveController();
