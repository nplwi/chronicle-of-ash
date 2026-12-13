const BGM_MUTE_KEY = 'chronicle-of-ash:bgm-muted';

export type BgmTheme = 'off' | 'settlement' | 'wilderness' | 'combat';

// D Dorian (Settlement) & D Phrygian (Wilderness/Combat) frequencies
const DORIAN_MELODY = [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 440.0];
const PHRYGIAN_MELODY = [293.66, 311.13, 349.23, 392.0, 440.0, 466.16, 392.0, 349.23];
const COMBAT_BASS = [146.83, 146.83, 155.56, 146.83, 174.61, 164.81, 146.83, 130.81];

class BgmEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private theme: BgmTheme = 'off';
  private timerId: number | null = null;
  private step = 0;

  constructor() {
    try {
      this.muted = localStorage.getItem(BGM_MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(BGM_MUTE_KEY, String(this.muted));
    } catch {
      // ignore
    }
    if (this.muted) {
      this.stopLoop();
    } else if (this.theme !== 'off') {
      this.startLoop();
    }
    return this.muted;
  }

  public setTheme(next: BgmTheme) {
    if (this.theme === next) return;
    this.theme = next;
    this.step = 0;
    this.stopLoop();
    if (!this.muted && next !== 'off') {
      this.startLoop();
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playNote(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    filterHz = 1200
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private tick() {
    if (this.muted || this.theme === 'off') return;
    const s = this.step++;

    if (this.theme === 'settlement') {
      // Calm medieval lute plucks + warm pad every 4th step
      if (s % 2 === 0 || s % 5 === 0) {
        const note = DORIAN_MELODY[(s * 3 + (s % 4)) % DORIAN_MELODY.length];
        this.playNote(note, 0.75, 'triangle', 0.032, 1100);
      }
      if (s % 4 === 0) {
        this.playNote(146.83, 1.8, 'sine', 0.025, 500);
      }
    } else if (this.theme === 'wilderness') {
      // Sparse tense Phrygian notes + low drone
      if (s % 3 === 0) {
        const note = PHRYGIAN_MELODY[(s * 5) % PHRYGIAN_MELODY.length];
        this.playNote(note, 0.9, 'sine', 0.028, 850);
      }
      if (s % 6 === 0) {
        this.playNote(110.0, 2.4, 'triangle', 0.022, 360);
      }
    } else if (this.theme === 'combat') {
      // Urgent rhythmic bassline & sharp accent
      const bass = COMBAT_BASS[s % COMBAT_BASS.length];
      this.playNote(bass, 0.22, 'sawtooth', 0.03, 520);
      if (s % 2 === 0) {
        const lead = PHRYGIAN_MELODY[(s * 3) % PHRYGIAN_MELODY.length];
        this.playNote(lead, 0.28, 'triangle', 0.034, 1400);
      }
    }
  }

  private startLoop() {
    if (typeof window === 'undefined') return;
    const intervalMs =
      this.theme === 'combat' ? 240 : this.theme === 'wilderness' ? 680 : 520;
    this.timerId = window.setInterval(() => this.tick(), intervalMs);
  }

  private stopLoop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}

export const bgmEngine = new BgmEngine();
