/**
 * Gander Festival of Flight - Stage Soundboard Engine
 * Supports both MP3 soundboard tracks and Web Audio API synthesis for maximum reliability.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ringInterval = null;
    try {
      const savedSfx = parseFloat(localStorage.getItem('gander_sfx_volume'));
      const savedAmb = parseFloat(localStorage.getItem('gander_ambient_volume'));
      this.sfxVolume = Number.isFinite(savedSfx) ? Math.min(1, Math.max(0, savedSfx)) : 0.8;
      this.ambientVolume = Number.isFinite(savedAmb) ? Math.min(1, Math.max(0, savedAmb)) : 0.5;
    } catch (e) {
      this.sfxVolume = 0.8;
      this.ambientVolume = 0.5;
    }

    // Local MP3 soundboard tracks
    this.mp3Tracks = {
      open: new Audio('sounds/case_open.mp3'),
      ring: new Audio('sounds/phone_ring.mp3'),
      banker: new Audio('sounds/banker_offer.mp3'),
      deal: new Audio('sounds/deal.mp3'),
      noDeal: new Audio('sounds/no_deal.mp3'),
      win: new Audio('sounds/win.mp3'),
      theme: new Audio('sounds/theme.mp3')
    };

    // Pre-load audio
    Object.values(this.mp3Tracks).forEach(a => {
      a.preload = 'auto';
      a.volume = this.sfxVolume;
    });

    this.mp3Tracks.ring.loop = true;
    this.ambientNodes = [];
    this.ambientGainNode = null;
    this.ambientInterval = null;
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.min(1, Math.max(0, Number(val) || 0));
    try { localStorage.setItem('gander_sfx_volume', String(this.sfxVolume)); } catch (e) {}
    Object.values(this.mp3Tracks).forEach(a => { a.volume = this.sfxVolume; });
  }

  setAmbientVolume(val) {
    this.ambientVolume = Math.min(1, Math.max(0, Number(val) || 0));
    try { localStorage.setItem('gander_ambient_volume', String(this.ambientVolume)); } catch (e) {}
    if (this.ambientGainNode && this.ctx) {
      this.ambientGainNode.gain.setValueAtTime(0.08 * this.ambientVolume, this.ctx.currentTime);
    }
  }

  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopAll();
    }
    return this.muted;
  }

  stopAll() {
    this.stopAmbient();
    if (this.ringInterval) {
      clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
    Object.values(this.mp3Tracks).forEach(audio => {
      audio.pause();
      audio.currentTime = 0;
    });
  }

  // Ambient Soundscapes Engine (Flight Deck Hum & Radar Atmospheric Chatter)
  startAmbient(type) {
    this.stopAmbient();
    if (this.muted || !type || type === 'none') return;
    this.initContext();
    if (!this.ctx) return;

    this.ambientNodes = [];
    const now = this.ctx.currentTime;

    if (type === 'flight-hum') {
      // Warm low cabin & jet hum using dual oscillators & lowpass filter
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(55, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(110, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);

      gain.gain.setValueAtTime(0.08 * this.ambientVolume, now);
      this.ambientGainNode = gain;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      this.ambientNodes.push(osc1, osc2, gain);
    } else if (type === 'radar-pulse') {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.03, now);
      gain.connect(this.ctx.destination);

      this.ambientInterval = setInterval(() => {
        if (this.muted || !this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, t);
        osc.frequency.exponentialRampToValueAtTime(440, t + 0.15);
        g.gain.setValueAtTime(0.04, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(g);
        g.connect(gain);
        osc.start(t);
        osc.stop(t + 0.15);
      }, 2500);
    }
  }

  stopAmbient() {
    if (this.ambientInterval) {
      clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
    if (this.ambientNodes) {
      this.ambientNodes.forEach(node => {
        try { if (node.stop) node.stop(); else if (node.disconnect) node.disconnect(); } catch (e) {}
      });
      this.ambientNodes = [];
    }
  }

  // Play explicit MP3 track with Web Audio synth fallback
  playMp3OrSynth(trackName, synthFallbackFn) {
    if (this.muted) return;
    const mp3 = this.mp3Tracks[trackName];
    if (mp3) {
      mp3.currentTime = 0;
      mp3.play().catch(err => {
        console.warn(`MP3 track '${trackName}' fallback to synth:`, err);
        if (synthFallbackFn) synthFallbackFn();
      });
    } else if (synthFallbackFn) {
      synthFallbackFn();
    }
  }

  getActiveTheme() {
    const raw = (
      (document.body && document.body.getAttribute('data-theme')) ||
      document.documentElement.getAttribute('data-theme') ||
      'runway-blue'
    );
    return raw === '288-ardent-christmas' ? 'christmas' : raw;
  }

  playNoteSequence(sequence, waveType = 'triangle', peakGain = 0.22) {
    if (this.muted) return;
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const vol = peakGain * (typeof this.sfxVolume === 'number' ? this.sfxVolume : 0.8);
    sequence.forEach(({ freq, delay = 0, dur = 0.28 }) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + delay;
      osc.type = waveType;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(Math.max(0.001, vol), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    });
  }

  // Hover / Selection Chime
  playSelect() {
    if (this.muted) return;
    this.initContext();
    if (!this.ctx) return;

    const theme = this.getActiveTheme();
    if (theme === 'christmas') {
      this.playNoteSequence([
        { freq: 1567.98, delay: 0, dur: 0.12 },
        { freq: 2093.00, delay: 0.04, dur: 0.16 }
      ], 'sine', 0.14);
      return;
    }
    if (theme === 'halloween') {
      this.playNoteSequence([
        { freq: 659.25, delay: 0, dur: 0.12 },
        { freq: 493.88, delay: 0.06, dur: 0.16 }
      ], 'triangle', 0.15);
      return;
    }
    if (theme === 'new-years') {
      this.playNoteSequence([
        { freq: 1046.50, delay: 0, dur: 0.1 },
        { freq: 1318.51, delay: 0.04, dur: 0.15 }
      ], 'sine', 0.15);
      return;
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.15 * this.sfxVolume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  // Case Open Sound
  playOpen() {
    const theme = this.getActiveTheme();
    if (theme === 'christmas') {
      this.playNoteSequence([
        { freq: 659.25, delay: 0, dur: 0.14 },
        { freq: 659.25, delay: 0.12, dur: 0.14 },
        { freq: 659.25, delay: 0.24, dur: 0.26 },
        { freq: 1318.51, delay: 0.28, dur: 0.3 }
      ], 'sine', 0.24);
      return;
    }
    if (theme === 'halloween') {
      this.playNoteSequence([
        { freq: 293.66, delay: 0, dur: 0.35 },
        { freq: 349.23, delay: 0.07, dur: 0.35 },
        { freq: 440.00, delay: 0.14, dur: 0.35 },
        { freq: 554.37, delay: 0.21, dur: 0.45 }
      ], 'sawtooth', 0.14);
      return;
    }
    if (theme === 'new-years') {
      this.playNoteSequence([
        { freq: 523.25, delay: 0, dur: 0.15 },
        { freq: 659.25, delay: 0.06, dur: 0.15 },
        { freq: 783.99, delay: 0.12, dur: 0.18 },
        { freq: 1046.50, delay: 0.18, dur: 0.25 },
        { freq: 1567.98, delay: 0.24, dur: 0.35 }
      ], 'triangle', 0.22);
      return;
    }

    this.playMp3OrSynth('open', () => {
      this.playNoteSequence([
        { freq: 523.25, delay: 0, dur: 0.25 },
        { freq: 659.25, delay: 0.05, dur: 0.25 },
        { freq: 783.99, delay: 0.10, dur: 0.25 },
        { freq: 1046.50, delay: 0.15, dur: 0.25 }
      ], 'triangle', 0.2);
    });
  }

  // Telephone Ringing Pattern
  startRing() {
    if (this.muted) return;
    this.mp3Tracks.ring.currentTime = 0;
    this.mp3Tracks.ring.play().catch(() => {
      this.initContext();
      if (!this.ctx || this.ringInterval) return;
      const ringBurst = () => {
        if (this.muted || !this.ctx) return;
        const t = this.ctx.currentTime;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc1.type = 'sine';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(440, t);
        osc2.frequency.setValueAtTime(480, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.ctx.destination);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + 1.2);
        osc2.stop(t + 1.2);
      };
      ringBurst();
      this.ringInterval = setInterval(ringBurst, 2000);
    });
  }

  stopRing() {
    this.mp3Tracks.ring.pause();
    this.mp3Tracks.ring.currentTime = 0;
    if (this.ringInterval) {
      clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
  }

  // Banker Tension Sound
  playBanker() {
    this.playMp3OrSynth('banker');
  }

  // Deal Accepted Sound
  playDeal() {
    this.stopRing();
    const theme = this.getActiveTheme();
    if (theme === 'christmas') {
      this.playNoteSequence([
        { freq: 523.25, delay: 0, dur: 0.2 },
        { freq: 659.25, delay: 0.1, dur: 0.2 },
        { freq: 783.99, delay: 0.2, dur: 0.2 },
        { freq: 1046.50, delay: 0.3, dur: 0.35 },
        { freq: 1318.51, delay: 0.4, dur: 0.45 }
      ], 'sine', 0.26);
      return;
    }
    if (theme === 'halloween') {
      this.playNoteSequence([
        { freq: 293.66, delay: 0, dur: 0.22 },
        { freq: 440.00, delay: 0.12, dur: 0.22 },
        { freq: 587.33, delay: 0.24, dur: 0.35 },
        { freq: 880.00, delay: 0.38, dur: 0.5 }
      ], 'sawtooth', 0.16);
      return;
    }
    if (theme === 'new-years') {
      this.playNoteSequence([
        { freq: 523.25, delay: 0, dur: 0.2 },
        { freq: 698.46, delay: 0.14, dur: 0.25 },
        { freq: 880.00, delay: 0.28, dur: 0.3 },
        { freq: 1046.50, delay: 0.42, dur: 0.5 }
      ], 'triangle', 0.25);
      return;
    }

    this.playMp3OrSynth('deal', () => {
      this.playNoteSequence([
        { freq: 440, delay: 0, dur: 0.4 },
        { freq: 554.37, delay: 0.08, dur: 0.4 },
        { freq: 659.25, delay: 0.16, dur: 0.4 },
        { freq: 880, delay: 0.24, dur: 0.4 },
        { freq: 1108.73, delay: 0.32, dur: 0.4 },
        { freq: 1318.51, delay: 0.40, dur: 0.4 }
      ], 'sine', 0.25);
    });
  }

  // No Deal Sound
  playNoDeal() {
    this.stopRing();
    const theme = this.getActiveTheme();
    if (theme === 'christmas') {
      this.playNoteSequence([
        { freq: 783.99, delay: 0, dur: 0.12 },
        { freq: 1046.50, delay: 0.09, dur: 0.22 }
      ], 'sine', 0.22);
      return;
    }
    if (theme === 'halloween') {
      this.playNoteSequence([
        { freq: 440.00, delay: 0, dur: 0.14 },
        { freq: 311.13, delay: 0.12, dur: 0.26 }
      ], 'sawtooth', 0.14);
      return;
    }

    this.playMp3OrSynth('noDeal', () => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(440, this.ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.2 * this.sfxVolume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.35);
    });
  }

  // Victory Fanfare Sound
  playFanfare() {
    this.stopRing();
    const theme = this.getActiveTheme();
    if (theme === 'christmas') {
      // Jingle Bells chorus motif
      this.playNoteSequence([
        { freq: 659.25, delay: 0.00, dur: 0.16 },
        { freq: 659.25, delay: 0.16, dur: 0.16 },
        { freq: 659.25, delay: 0.32, dur: 0.28 },
        { freq: 659.25, delay: 0.62, dur: 0.16 },
        { freq: 659.25, delay: 0.78, dur: 0.16 },
        { freq: 659.25, delay: 0.94, dur: 0.28 },
        { freq: 659.25, delay: 1.24, dur: 0.16 },
        { freq: 783.99, delay: 1.40, dur: 0.16 },
        { freq: 523.25, delay: 1.56, dur: 0.20 },
        { freq: 587.33, delay: 1.76, dur: 0.14 },
        { freq: 659.25, delay: 1.90, dur: 0.55 }
      ], 'sine', 0.26);
      return;
    }
    if (theme === 'halloween') {
      // Spooky Toccata motif
      this.playNoteSequence([
        { freq: 440.00, delay: 0.00, dur: 0.14 },
        { freq: 392.00, delay: 0.14, dur: 0.14 },
        { freq: 440.00, delay: 0.28, dur: 0.40 },
        { freq: 349.23, delay: 0.70, dur: 0.18 },
        { freq: 329.63, delay: 0.88, dur: 0.18 },
        { freq: 293.66, delay: 1.06, dur: 0.60 }
      ], 'sawtooth', 0.16);
      return;
    }
    if (theme === 'new-years') {
      // Auld Lang Syne motif
      this.playNoteSequence([
        { freq: 523.25, delay: 0.00, dur: 0.22 },
        { freq: 698.46, delay: 0.24, dur: 0.34 },
        { freq: 698.46, delay: 0.60, dur: 0.18 },
        { freq: 698.46, delay: 0.78, dur: 0.22 },
        { freq: 880.00, delay: 1.02, dur: 0.32 },
        { freq: 783.99, delay: 1.36, dur: 0.22 },
        { freq: 698.46, delay: 1.60, dur: 0.22 },
        { freq: 783.99, delay: 1.84, dur: 0.22 },
        { freq: 880.00, delay: 2.08, dur: 0.22 },
        { freq: 698.46, delay: 2.32, dur: 0.55 }
      ], 'triangle', 0.25);
      return;
    }
    this.playMp3OrSynth('win');
  }

  // Stage Theme Background Music
  playTheme() {
    const theme = this.getActiveTheme();
    if (theme === 'christmas' || theme === 'halloween' || theme === 'new-years') {
      this.playFanfare();
      return;
    }
    this.playMp3OrSynth('theme');
  }

  // Family Feud Survey Ding (Answer Reveal)
  playDing() {
    if (this.muted) return;
    this.initContext();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.50, now); // C6 bell tone
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  // Family Feud Strike / Wrong Answer Buzzer
  playBuzzer() {
    if (this.muted) return;
    this.initContext();
    if (!this.ctx) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(130, now); // Harsh low 130Hz
    osc2.frequency.setValueAtTime(138, now); // Dissonant 138Hz
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.7);
    osc2.stop(now + 0.7);
  }

  // Fast Money Ticking Clock
  playClock() {
    if (this.muted) return;
    this.initContext();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, now);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  // Jeopardy Board Clue Selection Chime
  playChime() {
    if (this.muted) return;
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + (idx * 0.06);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  // Daily Double Fanfare
  playDailyDouble() {
    if (this.muted) return;
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880, 1108.73].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + (idx * 0.08);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }
}

// Global Sound Engine Singleton
const sounds = new SoundEngine();
