import { AmbientSoundType } from '../types';

const CHORD_PROGRESSIONS: Record<'lofi_chords' | 'ambient_piano' | 'synth_pad', number[][]> = {
  // Warm Lo-Fi Jazz chords (Fmaj7 - Em7 - Dm9 - Cmaj9)
  lofi_chords: [
    [174.61, 220.0, 261.63, 329.63],
    [164.81, 196.0, 246.94, 293.66],
    [146.83, 174.61, 220.0, 261.63, 329.63],
    [130.81, 164.81, 196.0, 246.94, 293.66],
  ],
  // Felt Piano arpeggio notes (Am7 - Fmaj7 - Cmaj7 - G6)
  ambient_piano: [
    [220.0, 261.63, 329.63, 392.0, 523.25],
    [174.61, 220.0, 261.63, 329.63, 440.0],
    [130.81, 196.0, 246.94, 329.63, 392.0],
    [196.0, 246.94, 293.66, 329.63, 440.0],
  ],
  // Deep Synth Pad (Dm9 - Bbmaj7 - Fmaj7 - Csus4)
  synth_pad: [
    [146.83, 220.0, 261.63, 329.63],
    [116.54, 174.61, 220.0, 293.66],
    [174.61, 261.63, 329.63, 440.0],
    [130.81, 196.0, 261.63, 293.66],
  ],
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private activeSource: AudioNode | null = null;
  private activeSource2: AudioNode | null = null;
  private gainNode: GainNode | null = null;
  private musicTimer: number | null = null;
  private currentType: AmbientSoundType = 'none';

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public stopAmbient(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      if (this.activeSource && 'stop' in this.activeSource && typeof (this.activeSource as AudioScheduledSourceNode).stop === 'function') {
        (this.activeSource as AudioScheduledSourceNode).stop();
      }
      if (this.activeSource2 && 'stop' in this.activeSource2 && typeof (this.activeSource2 as AudioScheduledSourceNode).stop === 'function') {
        (this.activeSource2 as AudioScheduledSourceNode).stop();
      }
      this.activeSource?.disconnect();
      this.activeSource2?.disconnect();
      this.gainNode?.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
    this.activeSource = null;
    this.activeSource2 = null;
    this.gainNode = null;
    this.currentType = 'none';
  }

  public setVolume(volume: number): void {
    if (this.gainNode && this.ctx) {
      const clamped = Math.max(0, Math.min(1, volume));
      this.gainNode.gain.setTargetAtTime(clamped * 0.35, this.ctx.currentTime, 0.08);
    }
  }

  public startAmbient(type: AmbientSoundType, volume: number): void {
    if (type === 'none') {
      this.stopAmbient();
      return;
    }

    if (this.currentType === type && this.gainNode) {
      this.setVolume(volume);
      return;
    }

    this.stopAmbient();
    const ctx = this.ensureContext();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)) * 0.35, ctx.currentTime);
    masterGain.connect(ctx.destination);
    this.gainNode = masterGain;
    this.currentType = type;

    if (type === 'lofi_chords' || type === 'ambient_piano' || type === 'synth_pad') {
      this.startMusicLoop(ctx, masterGain, type);
      return;
    }

    if (type === 'binaural') {
      const merger = ctx.createChannelMerger(2);
      const oscLeft = ctx.createOscillator();
      const oscRight = ctx.createOscillator();
      oscLeft.type = 'sine';
      oscRight.type = 'sine';
      oscLeft.frequency.value = 180;
      oscRight.frequency.value = 220;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.25;

      oscLeft.connect(merger, 0, 0);
      oscRight.connect(merger, 0, 1);
      merger.connect(subGain);
      subGain.connect(masterGain);

      oscLeft.start();
      oscRight.start();
      this.activeSource = oscLeft;
      this.activeSource2 = oscRight;
      return;
    }

    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else if (type === 'pink' || type === 'rain') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        data[i] *= 0.11;
        b6 = white * 0.115926;
      }
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    if (type === 'rain') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.65;
      noise.connect(filter);
      filter.connect(masterGain);
    } else {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = type === 'brown' ? 420 : 1200;
      noise.connect(lowpass);
      lowpass.connect(masterGain);
    }

    noise.start();
    this.activeSource = noise;
  }

  private startMusicLoop(
    ctx: AudioContext,
    masterGain: GainNode,
    mode: 'lofi_chords' | 'ambient_piano' | 'synth_pad'
  ): void {
    const chords = CHORD_PROGRESSIONS[mode];
    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = mode === 'synth_pad' ? 750 : mode === 'lofi_chords' ? 1100 : 1650;
    warmFilter.connect(masterGain);

    let step = 0;

    const triggerBar = () => {
      if (!this.gainNode || this.currentType !== mode) return;
      const now = ctx.currentTime;
      const chord = chords[step % chords.length];
      step++;

      if (mode === 'ambient_piano') {
        chord.forEach((freq, idx) => {
          const noteTime = now + idx * 0.55;
          const osc = ctx.createOscillator();
          const noteGain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, noteTime);
          noteGain.gain.setValueAtTime(0.001, noteTime);
          noteGain.gain.linearRampToValueAtTime(0.22, noteTime + 0.04);
          noteGain.gain.exponentialRampToValueAtTime(0.001, noteTime + 2.4);
          osc.connect(noteGain);
          noteGain.connect(warmFilter);
          osc.start(noteTime);
          osc.stop(noteTime + 2.5);
        });
      } else {
        const duration = mode === 'synth_pad' ? 4.2 : 3.4;
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const noteGain = ctx.createGain();
          osc.type = mode === 'synth_pad' ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          if (idx % 2 === 1) {
            osc.detune.setValueAtTime(6, now);
          }

          const peak = mode === 'synth_pad' ? 0.09 : 0.14;
          noteGain.gain.setValueAtTime(0.001, now);
          noteGain.gain.linearRampToValueAtTime(peak, now + (mode === 'synth_pad' ? 0.9 : 0.15));
          noteGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

          osc.connect(noteGain);
          noteGain.connect(warmFilter);
          osc.start(now);
          osc.stop(now + duration + 0.1);
        });
      }
    };

    triggerBar();
    const intervalMs = mode === 'ambient_piano' ? 3000 : mode === 'synth_pad' ? 4000 : 3200;
    this.musicTimer = window.setInterval(triggerBar, intervalMs);
  }

  public playChime(kind: 'complete' | 'nudge' = 'complete'): void {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;

      const freqs = kind === 'complete' ? [523.25, 659.25, 783.99] : [440, 392];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.001, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.12 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.7);
      });
    } catch {
      // Audio playback blocked before user gesture
    }
  }
}

export const soundEngine = new SoundEngine();
