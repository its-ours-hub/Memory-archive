/**
 * PROJECT: REMEMBER
 * Sound Synth Engine (Web Audio API)
 * Synthesizes deep atmospheric drones and high-fidelity interface chime sound effects
 * without relying on external file downloads.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = true;
    this.droneOscs = [];
    this.droneGain = null;
    this.lfo = null;
    this.masterGain = null;
  }

  /**
   * Initializes the Audio Context and begins the ambient background drone.
   * Browser security requires this to be triggered after user gesture.
   */
  async init() {
    if (this.ctx) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Master volume control
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.6, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    // Launch background audio environment
    this.startAmbientDrone();
  }

  /**
   * Starts a deep, space-like ambient drone using oscillators and filter sweeps
   */
  startAmbientDrone() {
    if (!this.ctx) return;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.08, this.ctx.currentTime); // Low baseline volume
    this.droneGain.connect(this.masterGain);

    // Create a filter to warm up the oscillators
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(4, this.ctx.currentTime);
    filter.connect(this.droneGain);

    // Oscillator 1: Root deep note (Triangle at 55Hz - A1 note)
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(55, this.ctx.currentTime);
    osc1.connect(filter);

    // Oscillator 2: Slightly detuned fifth (Sine at 82.8Hz - E2-ish) for width and texture
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(82.8, this.ctx.currentTime);
    osc2.connect(filter);

    // LFO to sweep filter frequency for movement
    this.lfo = this.ctx.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.setValueAtTime(0.08, this.ctx.currentTime); // Slow sweep (12 seconds cycle)
    
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(80, this.ctx.currentTime); // sweep filter bounds
    
    this.lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    // Start everything
    osc1.start(0);
    osc2.start(0);
    this.lfo.start(0);

    // Hold reference to stop later if needed
    this.droneOscs = [osc1, osc2];
  }

  /**
   * Toggles the master mute status
   */
  toggleMute() {
    this.isMuted = !this.isMuted;
    
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      
      const targetGain = this.isMuted ? 0 : 0.6;
      this.masterGain.gain.linearRampToValueAtTime(targetGain, this.ctx.currentTime + 0.3);
    }
    
    return this.isMuted;
  }

  /**
   * Synthesizes a soft, clean UI hover tick
   */
  playHover() {
    if (!this.ctx || this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sine';
    // Fast frequency sweep up to simulate clean tech response
    osc.frequency.setValueAtTime(900, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1400, this.ctx.currentTime + 0.04);

    gainNode.gain.setValueAtTime(0.015, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.04);

    osc.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  /**
   * Synthesizes an elegant, clean interface selection chime (harmonized)
   */
  playClick() {
    if (!this.ctx || this.isMuted) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 chord
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.02); // arpeggiated slightly

      gainNode.gain.setValueAtTime(0.04, now + idx * 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.02 + 0.25);

      osc.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc.start(now + idx * 0.02);
      osc.stop(now + idx * 0.02 + 0.3);
    });
  }

  /**
   * Synthesizes a sci-fi sweep rise when linking is established
   */
  playAccessSweep() {
    if (!this.ctx || this.isMuted) return;

    const now = this.ctx.currentTime;
    
    // Low sweeping drone osc
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 1.2);
    
    // Filter to sweep along and cut harsh frequencies
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(100, now);
    filter.frequency.exponentialRampToValueAtTime(1000, now + 1.2);

    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.linearRampToValueAtTime(0.06, now + 0.6);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 1.3);
    
    // Ending chime burst
    setTimeout(() => {
      this.playClick();
    }, 1100);
  }

  /**
   * Synthesizes a digital glitch failure noise (locked or error cues)
   */
  playGlitch() {
    if (!this.ctx || this.isMuted) return;

    const now = this.ctx.currentTime;
    
    // Quick square wave pitch drop with random vibrato
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(45, now + 0.15);

    gainNode.gain.setValueAtTime(0.02, now);
    gainNode.gain.setValueAtTime(0.02, now + 0.05);
    // Glitching flutter volume
    gainNode.gain.setValueAtTime(0.005, now + 0.08);
    gainNode.gain.setValueAtTime(0.02, now + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.16);
  }
}

// Global Single Instance
window.SoundManager = new SoundEngine();
