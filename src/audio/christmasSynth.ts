import type { HolidayTrack, VowelFormantId } from '../types/christmas';

const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

/** Authentic human soprano/choir vocal-tract formant frequencies (F1, F2, F3 in Hz) */
const VOWEL_FORMANTS: Record<VowelFormantId, [number, number, number]> = {
  ee: [310, 2350, 3050],
  ih: [420, 2000, 2650],
  oo: [340, 920, 2300],
  uh: [540, 1200, 2450],
  eh: [560, 1850, 2550],
  ae: [680, 1720, 2500],
  ah: [740, 1180, 2550],
  oh: [490, 900, 2400],
};

function noteToFrequency(note: string): number {
  const match = /^([A-G][#b]?)(\d)$/.exec(note);
  if (!match) return 440;
  const [, pitch, octaveStr] = match;
  const semitone = NOTE_SEMITONES[pitch] ?? 0;
  const octave = Number(octaveStr);
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class ChristmasMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isPlaying = false;
  private currentTrack: HolidayTrack | null = null;
  private stepIndex = 0;
  private timerId: number | null = null;
  private volume = 0.62;
  private muted = false;
  private onProgress?: (progress: number) => void;
  private onLyric?: (lyric: string | null) => void;

  // Optional user-uploaded MP3/audio element for real commercial recordings
  private customAudio: HTMLAudioElement | null = null;
  private customAudioUrl: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Pre-generate 0.5s white noise buffer for vocal consonants & sleigh bells
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, Math.floor(sampleRate * 0.5), sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setProgressListener(cb: (progress: number) => void): void {
    this.onProgress = cb;
  }

  public setLyricListener(cb: (lyric: string | null) => void): void {
    this.onLyric = cb;
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04,
      );
    }
    if (this.customAudio) {
      this.customAudio.volume = this.muted ? 0 : this.volume;
    }
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04,
      );
    }
    if (this.customAudio) {
      this.customAudio.muted = nextMuted;
    }
  }

  private startAudioElement(url: string, label: string): void {
    this.stopSynthOnly();
    this.clearCustomAudio();
    this.customAudioUrl = url;
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = this.muted ? 0 : this.volume;
    audio.muted = this.muted;
    this.customAudio = audio;
    this.isPlaying = true;
    this.onLyric?.(`♪ Đang phát: ${label}`);
    void audio.play().catch(() => {
      // Autoplay fallback handled by user toggle
    });
  }

  /** Plays a user-selected local MP3/M4A/WAV vocal song seamlessly */
  public playCustomAudioFile(file: File): void {
    const url = URL.createObjectURL(file);
    this.startAudioElement(url, file.name.replace(/\.[^.]+$/, ''));
  }

  public clearCustomAudio(): void {
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    if (this.customAudioUrl) {
      if (this.customAudioUrl.startsWith('blob:')) {
        URL.revokeObjectURL(this.customAudioUrl);
      }
      this.customAudioUrl = null;
    }
  }

  public hasCustomAudio(): boolean {
    return this.customAudio !== null;
  }

  public play(track: HolidayTrack, reset = false): void {
    if (this.customAudio && !reset) {
      this.isPlaying = true;
      void this.customAudio.play().catch(() => {});
      return;
    }
    if (reset) {
      this.clearCustomAudio();
    }

    if (track.audioSrc) {
      this.currentTrack = track;
      if (!this.customAudio || this.customAudioUrl !== track.audioSrc) {
        this.startAudioElement(track.audioSrc, track.vietnameseTitle);
      } else {
        this.isPlaying = true;
        void this.customAudio.play().catch(() => {});
      }
      return;
    }

    this.clearCustomAudio();
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (reset || this.currentTrack?.id !== track.id) {
      this.currentTrack = track;
      this.stepIndex = 0;
    }

    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }

    this.isPlaying = true;
    this.scheduleNextNote();
  }

  public pause(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
    }
  }

  public playSantaSleighChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const sparkleNotes = ['G5', 'B5', 'D6', 'G6'];
    sparkleNotes.forEach((n, idx) => {
      this.triggerBellVoice(noteToFrequency(n), now + idx * 0.09, 0.9, 'musicbox');
    });
    this.triggerSleighBell(now, 0.32);
    this.triggerSleighBell(now + 0.25, 0.25);
  }

  public playStarPluck(noteIndex = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const pentatonic = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6'];
    const note = pentatonic[Math.abs(noteIndex) % pentatonic.length];
    this.triggerBellVoice(noteToFrequency(note), ctx.currentTime, 1.15, 'celesta');
  }

  public playFireworkPop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = ['E5', 'G5', 'B5', 'D6'];
    const pick = notes[Math.floor(Math.random() * notes.length)];
    this.triggerBellVoice(noteToFrequency(pick), now, 0.55, 'warmbell');
    this.triggerSleighBell(now + 0.04, 0.16);
  }

  private stopSynthOnly(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public stop(): void {
    this.pause();
    this.stepIndex = 0;
    this.onProgress?.(0);
    this.onLyric?.(null);
  }

  public dispose(): void {
    this.stop();
    this.clearCustomAudio();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }

  private scheduleNextNote(): void {
    if (!this.isPlaying || !this.currentTrack || !this.ctx || !this.masterGain) {
      return;
    }

    const track = this.currentTrack;
    const event = track.melody[this.stepIndex];
    const beatSeconds = 60 / track.bpm;
    const durationSec = event.beats * beatSeconds;
    const now = this.ctx.currentTime;

    if (event.lyricLine) {
      this.onLyric?.(event.lyricLine);
    }

    if (event.note) {
      const freq = noteToFrequency(event.note);
      if (track.timbre === 'vocal-choir') {
        this.triggerVocalLead(
          freq,
          now,
          durationSec * 0.96,
          event.vowel ?? 'ah',
          event.consonant,
        );
        // Subtle sparkly celesta doubling for festive clarity
        this.triggerBellVoice(freq * 2, now, Math.min(durationSec * 0.9, 1.1), 'celesta', 0.045);
      } else {
        this.triggerBellVoice(
          freq,
          now,
          Math.min(durationSec * 1.4, 2.4),
          track.timbre,
        );
      }
    }

    if (event.chord && event.chord.length > 0) {
      for (const chordNote of event.chord) {
        if (track.timbre === 'vocal-choir') {
          this.triggerChoirHarmonyVoice(
            noteToFrequency(chordNote),
            now,
            Math.min(durationSec * 2.1, 2.6),
            event.vowel ?? 'oo',
          );
        } else {
          this.triggerPadVoice(
            noteToFrequency(chordNote),
            now,
            Math.min(durationSec * 2.1, 3.2),
          );
        }
      }
    }

    if (event.bell) {
      this.triggerSleighBell(now, 0.16);
    }

    const progress = (this.stepIndex + 1) / track.melody.length;
    this.onProgress?.(progress);

    this.stepIndex = (this.stepIndex + 1) % track.melody.length;
    this.timerId = window.setTimeout(
      () => this.scheduleNextNote(),
      Math.max(80, durationSec * 1000),
    );
  }

  /**
   * Multi-formant lead singing voice with gentle vibrato and breathy consonant onset.
   */
  private triggerVocalLead(
    freq: number,
    startTime: number,
    duration: number,
    vowel: VowelFormantId,
    consonant?: 's' | 'sh' | 'h' | 'ch',
  ): void {
    if (!this.ctx || !this.masterGain) return;

    // Sing soprano octave cleanly
    const vocalFreq = freq < 330 ? freq * 2 : freq;
    const [f1, f2, f3] = VOWEL_FORMANTS[vowel];

    // Glottal-like harmonic source (detuned twin sawtooth for natural human choir richness)
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'sawtooth';
    oscA.frequency.setValueAtTime(vocalFreq, startTime);
    oscB.frequency.setValueAtTime(vocalFreq * 1.0035, startTime);

    // Expressive 5.3Hz vocal vibrato
    const vibrato = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    vibrato.frequency.setValueAtTime(5.3, startTime);
    vibratoGain.gain.setValueAtTime(0, startTime);
    vibratoGain.gain.linearRampToValueAtTime(vocalFreq * 0.0085, startTime + Math.min(0.18, duration * 0.4));
    vibrato.connect(vibratoGain);
    vibratoGain.connect(oscA.frequency);
    vibratoGain.connect(oscB.frequency);

    // Master syllable amplitude envelope
    const voiceEnv = this.ctx.createGain();
    const attack = Math.min(0.055, duration * 0.25);
    const release = Math.min(0.12, duration * 0.35);
    voiceEnv.gain.setValueAtTime(0.0001, startTime);
    voiceEnv.gain.linearRampToValueAtTime(0.32, startTime + attack);
    voiceEnv.gain.setValueAtTime(0.28, Math.max(startTime + attack, startTime + duration - release));
    voiceEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.04);

    // 3 parallel vocal tract formant bandpass resonators (F1, F2, F3)
    const formantConfigs: Array<[number, number, number]> = [
      [f1, 7.5, 1.0],
      [f2, 10.0, 0.55],
      [f3, 12.0, 0.25],
    ];

    for (const [fFreq, q, weight] of formantConfigs) {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(fFreq, startTime);
      bp.Q.setValueAtTime(q, startTime);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(weight, startTime);

      oscA.connect(bp);
      oscB.connect(bp);
      bp.connect(g);
      g.connect(voiceEnv);
    }

    voiceEnv.connect(this.masterGain);

    oscA.start(startTime);
    oscB.start(startTime);
    vibrato.start(startTime);

    const stopAt = startTime + duration + 0.08;
    oscA.stop(stopAt);
    oscB.stop(stopAt);
    vibrato.stop(stopAt);

    // Breathy consonant burst onset for articulation ('sh' in wish, 's' in Christmas, 'h' in Happy)
    if (consonant && this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(
        consonant === 'sh' ? 2800 : consonant === 'h' ? 1400 : 5200,
        startTime,
      );
      filter.Q.setValueAtTime(2.4, startTime);

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, startTime);
      ng.gain.linearRampToValueAtTime(0.045, startTime + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);

      noise.connect(filter);
      filter.connect(ng);
      ng.connect(this.masterGain);
      noise.start(startTime);
      noise.stop(startTime + 0.09);
    }
  }

  private triggerChoirHarmonyVoice(
    freq: number,
    startTime: number,
    duration: number,
    vowel: VowelFormantId,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const [f1, f2] = VOWEL_FORMANTS[vowel];

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((f1 + f2) * 0.42, startTime);
    bp.Q.setValueAtTime(3.2, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.055, startTime + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.06);
  }

  private triggerSleighBell(startTime: number, level = 0.14): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(6800, startTime);
    hp.Q.setValueAtTime(4.5, startTime);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(level, startTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + 0.18);
  }

  private triggerBellVoice(
    freq: number,
    startTime: number,
    duration: number,
    timbre: 'celesta' | 'musicbox' | 'warmbell',
    customPeak?: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;

    const oscPrimary = this.ctx.createOscillator();
    const oscOvertone = this.ctx.createOscillator();
    const gainPrimary = this.ctx.createGain();
    const gainOvertone = this.ctx.createGain();

    oscPrimary.type = timbre === 'musicbox' ? 'triangle' : 'sine';
    oscPrimary.frequency.setValueAtTime(freq, startTime);

    oscOvertone.type = 'sine';
    oscOvertone.frequency.setValueAtTime(
      timbre === 'warmbell' ? freq * 2 : freq * 3,
      startTime,
    );

    const peak = customPeak ?? (timbre === 'musicbox' ? 0.16 : 0.19);
    gainPrimary.gain.setValueAtTime(0.0001, startTime);
    gainPrimary.gain.exponentialRampToValueAtTime(peak, startTime + 0.015);
    gainPrimary.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const overtonePeak = peak * 0.28;
    gainOvertone.gain.setValueAtTime(0.0001, startTime);
    gainOvertone.gain.exponentialRampToValueAtTime(overtonePeak, startTime + 0.01);
    gainOvertone.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + duration * 0.55,
    );

    oscPrimary.connect(gainPrimary);
    gainPrimary.connect(this.masterGain);
    oscOvertone.connect(gainOvertone);
    gainOvertone.connect(this.masterGain);

    oscPrimary.start(startTime);
    oscOvertone.start(startTime);
    oscPrimary.stop(startTime + duration + 0.05);
    oscOvertone.stop(startTime + duration + 0.05);
  }

  private triggerPadVoice(
    freq: number,
    startTime: number,
    duration: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.042, startTime + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }
}
