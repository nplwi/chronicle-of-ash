import type { RaceId } from '../types/saveSlot';
import { RACE_RITUAL_META } from '../render/metamorphosisAnimations';

const MUTE_KEY = 'chronicle-of-ash:sfx-muted';

class SfxEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem(MUTE_KEY, String(mute));
    } catch {
      // ignore storage errors
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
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

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      now + durationSec
    );
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  private playNoise(durationSec: number, highpassHz: number, volume: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassHz;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playSwing() {
    this.playTone(320, 110, 0.11, 'triangle', 0.08);
    this.playNoise(0.08, 1200, 0.04);
  }

  public playHit() {
    this.playTone(160, 55, 0.1, 'square', 0.09);
    this.playNoise(0.06, 600, 0.06);
  }

  public playCoin() {
    this.playTone(987.77, 987.77, 0.08, 'sine', 0.08, 0);
    this.playTone(1318.51, 1318.51, 0.16, 'sine', 0.09, 0.065);
  }

  public playPageTurn() {
    this.playNoise(0.14, 1800, 0.06);
  }

  public playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.22, 'triangle', 0.09, idx * 0.08);
    });
  }

  public playMetamorphosisRitual(fromRace: RaceId, toRace: RaceId) {
    const fromPitch = RACE_RITUAL_META[fromRace]?.basePitchHz ?? 220;
    const toPitch = RACE_RITUAL_META[toRace]?.basePitchHz ?? 261.63;

    // Act I (0.0s): Altar Invocation drone + rising seal chime
    this.playTone(fromPitch * 0.5, fromPitch * 0.75, 0.9, 'sine', 0.07, 0);
    this.playTone(fromPitch, fromPitch * 1.25, 0.75, 'triangle', 0.06, 0.2);

    // Act II (1.0s): Origin Form Dissolution sweep
    this.playTone(fromPitch * 1.5, Math.max(45, fromPitch * 0.4), 1.0, 'sawtooth', 0.05, 1.0);
    this.playTone(fromPitch * 2, fromPitch * 0.5, 0.9, 'triangle', 0.06, 1.15);

    // Act III (2.2s): Target Form Forging climax impact + ascending surge
    this.playTone(95, 38, 0.45, 'square', 0.1, 2.2);
    this.playTone(toPitch * 0.5, toPitch * 2, 1.0, 'triangle', 0.08, 2.25);

    // Act IV (3.35s): Bloodline Coronation signature fanfare chord
    const chord = [toPitch, toPitch * 1.25, toPitch * 1.5, toPitch * 2];
    chord.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.55, 'triangle', 0.07, 3.35 + idx * 0.06);
    });
  }
}

export const sfxEngine = new SfxEngine();
