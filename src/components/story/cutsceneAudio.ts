import { soundEngine } from '../game/soundEngine';

/**
 * Lightweight Web Audio foley & mood stings exclusively for Storymode cutscenes.
 * Zero external assets, mute-aware, and cleans up every scheduled node cleanly on beat/skip.
 */
class CutsceneAudio {
  private ctx: AudioContext | null = null;
  private timers: number[] = [];
  private activeNodes: AudioScheduledSourceNode[] = [];

  private getCtx(): AudioContext | null {
    if (soundEngine.isMuted() || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === 'running' ? this.ctx : null;
  }

  stopAll(): void {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers = [];
    for (const node of this.activeNodes) {
      try {
        node.stop();
      } catch {
        // already ended
      }
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];
  }

  private schedule(ms: number, fn: () => void): void {
    const id = window.setTimeout(fn, ms);
    this.timers.push(id);
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.025, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
    this.activeNodes.push(osc);
  }

  private noiseBurst(duration: number, freq: number, q: number, volume: number, delaySec = 0): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const len = Math.max(256, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    const now = ctx.currentTime + delaySec;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
    this.activeNodes.push(src);
  }

  playBeatCue(cutsceneId: string, beatIndex: number, variant: string): void {
    this.stopAll();
    if (soundEngine.isMuted()) return;

    if (cutsceneId === 'wake_up') {
      if (beatIndex === 0) {
        // Digital alarm clock double-beep + groggy sheet rustle
        [0, 0.14, 0.72, 0.86].forEach((d) => this.tone(940, 940, 0.09, 'square', 0.018, d));
        this.schedule(450, () => this.noiseBurst(0.32, 420, 0.9, 0.045));
      } else if (beatIndex === 1) {
        // Cheeky door creak + light comedic pluck when Brother peeks
        soundEngine.playWoodCreak(true);
        this.tone(523, 659, 0.18, 'triangle', 0.038, 0.08);
        this.tone(784, 740, 0.22, 'triangle', 0.032, 0.22);
      } else {
        // Urgent morning wake sting
        this.tone(440, 587, 0.16, 'triangle', 0.035, 0.0);
        this.tone(587, 523, 0.25, 'triangle', 0.028, 0.15);
      }
      return;
    }

    if (cutsceneId === 'date_departure') {
      if (beatIndex === 0) {
        // Warm morning phone chime + cheerful acoustic chord
        this.tone(660, 660, 0.14, 'sine', 0.038, 0.0);
        this.tone(880, 880, 0.26, 'sine', 0.035, 0.11);
        this.tone(330, 330, 0.9, 'triangle', 0.02, 0.25);
        this.tone(415, 415, 0.9, 'triangle', 0.018, 0.32);
        this.tone(494, 494, 0.9, 'triangle', 0.018, 0.39);
      } else {
        // Scooter engine purr ramping into a playful zip-off!
        this.tone(78, 128, 1.4, 'sawtooth', 0.02, 0.1);
        this.schedule(1800, () => {
          this.tone(110, 240, 1.1, 'sawtooth', 0.024, 0.0);
          this.noiseBurst(0.75, 1100, 1.2, 0.035, 0.05);
        });
      }
      return;
    }

    if (cutsceneId === 'cafe_arrival') {
      if (beatIndex === 0) {
        if (variant === 'bumpy') {
          // Tire screech + metallic clatter + comic rubber cone bonk!
          this.noiseBurst(0.28, 1650, 3.0, 0.038, 0.0);
          this.tone(240, 88, 0.22, 'sawtooth', 0.045, 0.18);
          this.tone(460, 210, 0.2, 'triangle', 0.05, 0.32);
        } else {
          // Cozy café door bell chime + warm greeting chord
          this.tone(1046.5, 1046.5, 0.45, 'sine', 0.035, 0.0);
          this.tone(1318.5, 1318.5, 0.55, 'sine', 0.028, 0.14);
        }
      } else {
        // Playful cheeky shrug chord
        this.tone(392, 440, 0.18, 'triangle', 0.03, 0.02);
        this.tone(523, 523, 0.26, 'triangle', 0.028, 0.16);
      }
      return;
    }

    if (cutsceneId === 'date_ending') {
      if (variant === 'good') {
        if (beatIndex === 0) {
          // Dreamy golden major-7th arpeggio
          [392.0, 493.88, 587.33, 739.99, 987.77].forEach((f, i) =>
            this.tone(f, f, 1.0, 'sine', 0.028, i * 0.11),
          );
        } else {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
            this.tone(f, f, 0.8, 'triangle', 0.025, i * 0.08),
          );
        }
      } else if (variant === 'mid') {
        // Lighthearted amused pluck
        [392.0, 493.88, 523.25, 659.25].forEach((f, i) =>
          this.tone(f, f, 0.45, 'triangle', 0.028, i * 0.12),
        );
      } else {
        if (beatIndex === 0) {
          // Gentle rainy dusk hiss + awkward minor sigh
          this.noiseBurst(2.2, 1350, 0.5, 0.012, 0.0);
          this.tone(293.66, 277.18, 0.35, 'sawtooth', 0.016, 0.08);
          this.tone(261.63, 246.94, 0.4, 'sawtooth', 0.016, 0.45);
        } else {
          // Classic comic descending wah-wah-wahhh
          this.tone(233.08, 220.0, 0.35, 'sawtooth', 0.018, 0.0);
          this.tone(220.0, 207.65, 0.35, 'sawtooth', 0.018, 0.38);
          this.tone(207.65, 165.0, 0.85, 'sawtooth', 0.02, 0.78);
        }
      }
    }
  }
}

export const cutsceneAudio = new CutsceneAudio();
