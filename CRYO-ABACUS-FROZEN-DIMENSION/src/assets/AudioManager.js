/**
 * AudioManager
 * Synthesizes fantasy background music, environmental wind/waterfall shimmer,
 * and crystal sound effects using the Web Audio API (no external audio files required).
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.musicVolume = 0.7;
    this.sfxVolume = 0.8;
    this._musicTimer = null;
    this._noteIndex = 0;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (this.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, Number(val) / 100));
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(val) / 100));
  }

  startMusic() {
    if (!this.musicEnabled || this._musicTimer) return;
    this._ensureContext();
    // Ethereal D-Dorian fantasy arpeggio notes (Hz)
    const notes = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66];
    this._musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx) return;
      const freq = notes[this._noteIndex % notes.length];
      this._noteIndex += 1;
      this._playTone(freq, 1.4, 'sine', 0.04 * this.musicVolume);
    }, 900);
  }

  stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  playButton() {
    if (!this.sfxEnabled) return;
    this._ensureContext();
    this._playTone(660, 0.08, 'triangle', 0.08);
  }

  playLaunch() {
    if (!this.sfxEnabled) return;
    this._ensureContext();
    this._playTone(440, 0.14, 'sine', 0.09, 680);
  }

  playBumperHit() {
    if (!this.sfxEnabled) return;
    this._ensureContext();
    this._playTone(880, 0.1, 'triangle', 0.1);
  }

  playFractureHit() {
    if (!this.sfxEnabled) return;
    this._ensureContext();
    this._playTone(180, 0.22, 'sawtooth', 0.08, 90);
  }

  playScore() {
    if (!this.sfxEnabled) return;
    this._ensureContext();
    this._playTone(523.25, 0.12, 'sine', 0.1);
    setTimeout(() => this._playTone(659.25, 0.14, 'sine', 0.1), 80);
    setTimeout(() => this._playTone(783.99, 0.22, 'sine', 0.1), 160);
  }

  _playTone(freq, duration, type = 'sine', volume = 0.08, endFreq = null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(volume * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
}
