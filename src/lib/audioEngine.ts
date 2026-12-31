import { ChordSpec, MasterFxState, MixerMap, SongProduction, StemId } from "../types";

const SCALE_INTERVALS: Record<SongProduction["scale"], number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
  pentatonic: [0, 2, 4, 7, 9, 12, 14, 16],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  phrygian: [0, 1, 3, 5, 7, 8, 10, 12],
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function getChordNotes(chord: ChordSpec, pitchShift: number): number[] {
  const root = chord.rootMidi + pitchShift;
  switch (chord.quality) {
    case "min":
      return [root, root + 3, root + 7, root + 12];
    case "maj7":
      return [root, root + 4, root + 7, root + 11];
    case "min7":
      return [root, root + 3, root + 7, root + 10];
    case "dom7":
      return [root, root + 4, root + 7, root + 10];
    case "sus4":
      return [root, root + 5, root + 7, root + 12];
    default:
      return [root, root + 4, root + 7, root + 12];
  }
}

function createNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 1.0;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function createImpulseBuffer(ctx: BaseAudioContext, duration = 1.8, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

export function effectiveStemGain(stemId: StemId, mixer: MixerMap): number {
  const anySolo = (Object.keys(mixer) as StemId[]).some((k) => mixer[k].solo);
  const state = mixer[stemId];
  if (state.muted) return 0;
  if (anySolo && !state.solo) return 0;
  return state.volume;
}

function triggerDrum(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noiseBuffer: AudioBuffer,
  time: number,
  type: "kick" | "snare" | "hat" | "perc",
  gainValue: number
) {
  if (gainValue <= 0.001) return;

  if (type === "kick") {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    g.gain.setValueAtTime(0.95 * gainValue, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.34);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.36);
  } else if (type === "snare") {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(950, time);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.45 * gainValue, time);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(dest);
    noise.start(time);
    noise.stop(time + 0.2);

    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(190, time);
    body.frequency.exponentialRampToValueAtTime(110, time + 0.08);
    bg.gain.setValueAtTime(0.28 * gainValue, time);
    bg.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    body.connect(bg);
    bg.connect(dest);
    body.start(time);
    body.stop(time + 0.14);
  } else if (type === "hat") {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(6800, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18 * gainValue, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    noise.connect(filter);
    filter.connect(g);
    g.connect(dest);
    noise.start(time);
    noise.stop(time + 0.07);
  } else {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, time);
    osc.frequency.exponentialRampToValueAtTime(260, time + 0.06);
    g.gain.setValueAtTime(0.24 * gainValue, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.1);
  }
}

function triggerBass(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  duration: number,
  midi: number,
  gainValue: number
) {
  if (gainValue <= 0.001) return;
  const freq = midiToFreq(midi - 12);
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(freq, time);
  sub.type = "sine";
  sub.frequency.setValueAtTime(freq, time);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(520, time);
  filter.frequency.exponentialRampToValueAtTime(160, time + duration * 0.9);

  g.gain.setValueAtTime(0.001, time);
  g.gain.linearRampToValueAtTime(0.32 * gainValue, time + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, time + duration);

  osc.connect(filter);
  sub.connect(filter);
  filter.connect(g);
  g.connect(dest);

  osc.start(time);
  sub.start(time);
  osc.stop(time + duration + 0.04);
  sub.stop(time + duration + 0.04);
}

function triggerKeysChord(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  duration: number,
  notes: number[],
  gainValue: number
) {
  if (gainValue <= 0.001) return;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2100, time);
  filter.connect(dest);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, time);
  g.gain.linearRampToValueAtTime(0.14 * gainValue, time + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, time + duration);
  g.connect(filter);

  for (const midi of notes) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(midiToFreq(midi + 12), time);
    osc.connect(g);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }
}

function triggerEnsemblePad(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  duration: number,
  notes: number[],
  gainValue: number
) {
  if (gainValue <= 0.001) return;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1150, time);
  filter.connect(dest);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, time);
  g.gain.linearRampToValueAtTime(0.09 * gainValue, time + 0.32);
  g.gain.setValueAtTime(0.075 * gainValue, time + Math.max(0.35, duration - 0.35));
  g.gain.exponentialRampToValueAtTime(0.001, time + duration + 0.12);
  g.connect(filter);

  for (const midi of notes.slice(0, 3)) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "sawtooth";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(midiToFreq(midi + 12), time);
    osc2.frequency.setValueAtTime(midiToFreq(midi + 12), time);
    osc1.detune.setValueAtTime(-7, time);
    osc2.detune.setValueAtTime(7, time);
    osc1.connect(g);
    osc2.connect(g);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.16);
    osc2.stop(time + duration + 0.16);
  }
}

function triggerLeadNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  time: number,
  duration: number,
  midi: number,
  gainValue: number
) {
  if (gainValue <= 0.001) return;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(midiToFreq(midi), time);

  const harmonic = ctx.createOscillator();
  harmonic.type = "triangle";
  harmonic.frequency.setValueAtTime(midiToFreq(midi + 12), time);
  const hg = ctx.createGain();
  hg.gain.setValueAtTime(0.22, time);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2800, time);

  g.gain.setValueAtTime(0.001, time);
  g.gain.linearRampToValueAtTime(0.18 * gainValue, time + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, time + duration);

  osc.connect(filter);
  harmonic.connect(hg);
  hg.connect(filter);
  filter.connect(g);
  g.connect(dest);

  osc.start(time);
  harmonic.start(time);
  osc.stop(time + duration + 0.05);
  harmonic.stop(time + duration + 0.05);
}

export const DEFAULT_MIXER: MixerMap = {
  drums: { volume: 0.85, muted: false, solo: false },
  bass: { volume: 0.8, muted: false, solo: false },
  keys: { volume: 0.72, muted: false, solo: false },
  ensemble: { volume: 0.62, muted: false, solo: false },
  lead: { volume: 0.68, muted: false, solo: false },
};

export const DEFAULT_FX: MasterFxState = {
  eqLow: 1,
  eqMid: 0,
  eqHigh: 1,
  reverb: 0.24,
  pitchShift: 0,
};

export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lowEq: BiquadFilterNode | null = null;
  private midEq: BiquadFilterNode | null = null;
  private highEq: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  public analyser: AnalyserNode | null = null;

  private timerId: number | null = null;
  private currentStep = 0; // 0..63 (4 bars of 16 steps)
  private nextStepTime = 0;
  private isPlaying = false;
  private song: SongProduction | null = null;
  private mixer: MixerMap = DEFAULT_MIXER;
  private fx: MasterFxState = DEFAULT_FX;
  private masterVolume = 0.82;
  private onStepChange?: (step: number) => void;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.noiseBuffer = createNoiseBuffer(this.ctx);

      this.lowEq = this.ctx.createBiquadFilter();
      this.lowEq.type = "lowshelf";
      this.lowEq.frequency.value = 180;

      this.midEq = this.ctx.createBiquadFilter();
      this.midEq.type = "peaking";
      this.midEq.frequency.value = 1100;
      this.midEq.Q.value = 1.0;

      this.highEq = this.ctx.createBiquadFilter();
      this.highEq.type = "highshelf";
      this.highEq.frequency.value = 5200;

      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = createImpulseBuffer(this.ctx);

      this.dryGain = this.ctx.createGain();
      this.wetGain = this.ctx.createGain();
      this.masterGain = this.ctx.createGain();

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;

      this.lowEq.connect(this.midEq);
      this.midEq.connect(this.highEq);

      this.highEq.connect(this.dryGain);
      this.highEq.connect(this.convolver);
      this.convolver.connect(this.wetGain);

      this.dryGain.connect(this.masterGain);
      this.wetGain.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.applyFxNodes();
    }
    return this.ctx;
  }

  private applyFxNodes() {
    if (!this.lowEq || !this.midEq || !this.highEq || !this.dryGain || !this.wetGain || !this.masterGain) return;
    this.lowEq.gain.value = this.fx.eqLow;
    this.midEq.gain.value = this.fx.eqMid;
    this.highEq.gain.value = this.fx.eqHigh;
    this.wetGain.gain.value = this.fx.reverb * 0.6;
    this.dryGain.gain.value = 1 - this.fx.reverb * 0.2;
    this.masterGain.gain.value = this.masterVolume;
  }

  public updateState(song: SongProduction, mixer: MixerMap, fx: MasterFxState, masterVolume: number) {
    this.song = song;
    this.mixer = mixer;
    this.fx = fx;
    this.masterVolume = masterVolume;
    this.applyFxNodes();
  }

  public setStepListener(cb?: (step: number) => void) {
    this.onStepChange = cb;
  }

  public async start(song: SongProduction, mixer: MixerMap, fx: MasterFxState, masterVolume: number, startStep = 0) {
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    this.updateState(song, mixer, fx, masterVolume);
    this.currentStep = startStep % 64;
    this.nextStepTime = ctx.currentTime + 0.04;
    this.isPlaying = true;
    this.stopTimer();
    this.timerId = window.setInterval(() => this.scheduler(), 25);
  }

  public seek(step: number) {
    this.currentStep = Math.max(0, Math.min(63, step));
    this.onStepChange?.(this.currentStep);
  }

  public stop() {
    this.isPlaying = false;
    this.stopTimer();
  }

  private stopTimer() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private scheduler() {
    if (!this.isPlaying || !this.ctx || !this.song || !this.lowEq || !this.noiseBuffer) return;
    const lookahead = 0.12;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      const stepDuration = 60 / Math.max(60, Math.min(180, this.song.bpm)) / 4;
      this.nextStepTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private scheduleStep(globalStep: number, time: number) {
    if (!this.ctx || !this.song || !this.lowEq || !this.noiseBuffer) return;
    const song = this.song;
    const localStep = globalStep % 16;
    const barIndex = Math.floor(globalStep / 16) % Math.max(1, song.chords.length);
    const chord = song.chords[barIndex] || song.chords[0];
    const stepDuration = 60 / Math.max(60, Math.min(180, song.bpm)) / 4;
    const chordNotes = getChordNotes(chord, this.fx.pitchShift);
    const scaleOffsets = SCALE_INTERVALS[song.scale] || SCALE_INTERVALS.minor;
    const keyRoot = (song.chords[0]?.rootMidi ?? 57) + this.fx.pitchShift;

    // Drums
    const drumGain = effectiveStemGain("drums", this.mixer);
    if (song.drumPattern.kick[localStep]) triggerDrum(this.ctx, this.lowEq, this.noiseBuffer, time, "kick", drumGain);
    if (song.drumPattern.snare[localStep]) triggerDrum(this.ctx, this.lowEq, this.noiseBuffer, time, "snare", drumGain);
    if (song.drumPattern.hat[localStep]) triggerDrum(this.ctx, this.lowEq, this.noiseBuffer, time, "hat", drumGain);
    if (song.drumPattern.perc[localStep]) triggerDrum(this.ctx, this.lowEq, this.noiseBuffer, time, "perc", drumGain);

    // Bass
    const bassOffset = song.bassLine[localStep];
    if (bassOffset !== undefined && bassOffset >= 0) {
      triggerBass(
        this.ctx,
        this.lowEq,
        time,
        stepDuration * 2.2,
        chord.rootMidi + this.fx.pitchShift + bassOffset,
        effectiveStemGain("bass", this.mixer)
      );
    }

    // Keys chords (beat 1 & syncopated accent on step 6 or 8)
    if (localStep === 0 || localStep === 8) {
      triggerKeysChord(
        this.ctx,
        this.lowEq,
        time,
        stepDuration * 7.5,
        chordNotes,
        effectiveStemGain("keys", this.mixer)
      );
    }

    // Ensemble swell pad on downbeat of each bar
    if (localStep === 0) {
      triggerEnsemblePad(
        this.ctx,
        this.lowEq,
        time,
        stepDuration * 15.5,
        chordNotes,
        effectiveStemGain("ensemble", this.mixer)
      );
    }

    // Melody / Lead
    const leadDeg = song.leadPattern[localStep];
    if (leadDeg !== undefined && leadDeg >= 0) {
      const semi = scaleOffsets[leadDeg % scaleOffsets.length] ?? 0;
      triggerLeadNote(
        this.ctx,
        this.lowEq,
        time,
        stepDuration * 2.4,
        keyRoot + 12 + semi,
        effectiveStemGain("lead", this.mixer)
      );
    }

    // UI sync
    const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
    const stepSnapshot = globalStep;
    window.setTimeout(() => {
      if (this.isPlaying) this.onStepChange?.(stepSnapshot);
    }, delayMs);
  }
}

// Convert AudioBuffer to standard 16-bit PCM WAV Blob
function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = buffer.length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) channels.push(buffer.getChannelData(ch));

  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export async function renderSongToWavBlob(
  song: SongProduction,
  mixer: MixerMap,
  fx: MasterFxState,
  bars = 8,
  isolateStem?: StemId
): Promise<Blob> {
  const sampleRate = 44100;
  const stepDuration = 60 / Math.max(60, Math.min(180, song.bpm)) / 4;
  const totalSteps = bars * 16;
  const durationSec = totalSteps * stepDuration + 1.2;

  const offCtx = new OfflineAudioContext(2, Math.ceil(durationSec * sampleRate), sampleRate);
  const noiseBuffer = createNoiseBuffer(offCtx);

  const lowEq = offCtx.createBiquadFilter();
  lowEq.type = "lowshelf";
  lowEq.frequency.value = 180;
  lowEq.gain.value = fx.eqLow;

  const midEq = offCtx.createBiquadFilter();
  midEq.type = "peaking";
  midEq.frequency.value = 1100;
  midEq.gain.value = fx.eqMid;

  const highEq = offCtx.createBiquadFilter();
  highEq.type = "highshelf";
  highEq.frequency.value = 5200;
  highEq.gain.value = fx.eqHigh;

  const convolver = offCtx.createConvolver();
  convolver.buffer = createImpulseBuffer(offCtx);

  const dry = offCtx.createGain();
  dry.gain.value = 1 - fx.reverb * 0.2;
  const wet = offCtx.createGain();
  wet.gain.value = fx.reverb * 0.55;

  lowEq.connect(midEq);
  midEq.connect(highEq);
  highEq.connect(dry);
  highEq.connect(convolver);
  convolver.connect(wet);
  dry.connect(offCtx.destination);
  wet.connect(offCtx.destination);

  const stemGain = (id: StemId) => {
    if (isolateStem) return id === isolateStem ? Math.max(0.7, mixer[id].volume) : 0;
    return effectiveStemGain(id, mixer);
  };

  const scaleOffsets = SCALE_INTERVALS[song.scale] || SCALE_INTERVALS.minor;
  const keyRoot = (song.chords[0]?.rootMidi ?? 57) + fx.pitchShift;

  for (let globalStep = 0; globalStep < totalSteps; globalStep++) {
    const time = globalStep * stepDuration;
    const localStep = globalStep % 16;
    const barIndex = Math.floor(globalStep / 16) % Math.max(1, song.chords.length);
    const chord = song.chords[barIndex] || song.chords[0];
    const chordNotes = getChordNotes(chord, fx.pitchShift);

    const dGain = stemGain("drums");
    if (dGain > 0) {
      if (song.drumPattern.kick[localStep]) triggerDrum(offCtx, lowEq, noiseBuffer, time, "kick", dGain);
      if (song.drumPattern.snare[localStep]) triggerDrum(offCtx, lowEq, noiseBuffer, time, "snare", dGain);
      if (song.drumPattern.hat[localStep]) triggerDrum(offCtx, lowEq, noiseBuffer, time, "hat", dGain);
      if (song.drumPattern.perc[localStep]) triggerDrum(offCtx, lowEq, noiseBuffer, time, "perc", dGain);
    }

    const bGain = stemGain("bass");
    const bassOffset = song.bassLine[localStep];
    if (bGain > 0 && bassOffset !== undefined && bassOffset >= 0) {
      triggerBass(offCtx, lowEq, time, stepDuration * 2.2, chord.rootMidi + fx.pitchShift + bassOffset, bGain);
    }

    const kGain = stemGain("keys");
    if (kGain > 0 && (localStep === 0 || localStep === 8)) {
      triggerKeysChord(offCtx, lowEq, time, stepDuration * 7.5, chordNotes, kGain);
    }

    const eGain = stemGain("ensemble");
    if (eGain > 0 && localStep === 0) {
      triggerEnsemblePad(offCtx, lowEq, time, stepDuration * 15.5, chordNotes, eGain);
    }

    const lGain = stemGain("lead");
    const leadDeg = song.leadPattern[localStep];
    if (lGain > 0 && leadDeg !== undefined && leadDeg >= 0) {
      const semi = scaleOffsets[leadDeg % scaleOffsets.length] ?? 0;
      triggerLeadNote(offCtx, lowEq, time, stepDuration * 2.4, keyRoot + 12 + semi, lGain);
    }
  }

  const rendered = await offCtx.startRendering();
  return audioBufferToWavBlob(rendered);
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugifyFilename(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "musicgenius-track";
}
