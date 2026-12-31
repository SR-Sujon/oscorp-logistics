/**
 * Procedural Web Audio API soundscape & VTS / Ship Captain VHF Marine Radio
 * for the Oscorp Container Port Terminal (TOS).
 * Synthesizes harbor water ambience, ship foghorns, STS crane twistlock steel clunks,
 * RTG/RMG gantry chimes, intermodal freight train horns, gatehouse OCR ticks,
 * and natural-voice Harbor Control <-> Captain VHF radio clearances.
 */

import type { PortEventType, PortSimulationState } from '../engine/port/types';

class PortTerminalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private seagullTimerId: number | null = null;
  private waveTimerId: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isRunning = false;

  // Rate-limiting & state tracking
  private lastPlayed: Record<string, number> = {};
  private lastEventId = '';
  private seenApproaching = new Set<string>();
  private seenDocking = new Set<string>();
  private seenBerthed = new Set<string>();
  private seenUndocking = new Set<string>();
  private seenUndockHorns = new Set<string>();
  private seenDeparting = new Set<string>();
  private lastRailPhase: string | null = null;
  private lastSimSec = -1;

  // VHF Marine Channel 12/16 speech queue (non-overlapping, natural voices, exact approval callbacks)
  private radioQueue: Array<{
    speaker: 'CAPTAIN' | 'VTS';
    text: string;
    onDone?: () => void;
  }> = [];
  private currentOnDone: (() => void) | null = null;
  private radioSpeaking = false;
  private lastRadioEndMs = 0;
  private vtsVoice: SpeechSynthesisVoice | null = null;
  private captainVoice: SpeechSynthesisVoice | null = null;
  private voicesBound = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.24;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink/brown noise for gentle harbor swell & wind
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.014) * 1.8));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private canPlay(key: string, cooldownMs: number): boolean {
    const now = performance.now();
    if (now - (this.lastPlayed[key] ?? 0) < cooldownMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  public setActive(active: boolean): void {
    if (active === this.isRunning) return;
    if (active) {
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain) return;
      this.isRunning = true;
      this.refreshVoices();
      this.startAmbience(ctx);
    } else {
      this.isRunning = false;
      this.stopAmbience();
      this.stopRadio();
    }
  }

  public dispose(): void {
    this.isRunning = false;
    this.stopAmbience();
    this.stopRadio();
    this.seenApproaching.clear();
    this.seenDocking.clear();
    this.seenBerthed.clear();
    this.seenUndocking.clear();
    this.seenUndockHorns.clear();
    this.seenDeparting.clear();
    this.lastEventId = '';
    this.lastRailPhase = null;
  }

  /** Prefer modern Natural / Neural / Online / Google English voices over legacy robotic voices */
  private refreshVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      const all = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith('en'));
      if (all.length === 0) return;

      const scoreVoice = (v: SpeechSynthesisVoice): number => {
        const n = v.name.toLowerCase();
        let score = 0;
        if (/natural|neural|online/.test(n)) score += 100;
        if (/google us english|google uk english/.test(n)) score += 90;
        if (
          /aria|jenny|guy|ryan|sonia|libby|eric|steffan|ava|andrew|emma|brian|samantha|daniel|karen|alex/.test(
            n
          )
        ) {
          score += 50;
        }
        if (v.lang.toLowerCase().startsWith('en-gb')) score += 15;
        else if (v.lang.toLowerCase().startsWith('en-us')) score += 14;
        if (/desktop|david|zira|mark/.test(n) && !/online|natural/.test(n)) score -= 40;
        return score;
      };

      const ranked = all.slice().sort((a, b) => scoreVoice(b) - scoreVoice(a));
      this.vtsVoice = ranked[0] ?? null;
      this.captainVoice =
        ranked.find((v) => v.name !== this.vtsVoice?.name) ?? this.vtsVoice;
    };

    pick();
    if (!this.voicesBound) {
      this.voicesBound = true;
      window.speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }

  private stopRadio(): void {
    // Release any vessel holds waiting on a cancelled transmission so ships never stay paused
    const pendingCallbacks: Array<() => void> = [];
    if (this.currentOnDone) {
      pendingCallbacks.push(this.currentOnDone);
      this.currentOnDone = null;
    }
    for (const item of this.radioQueue) {
      if (item.onDone) pendingCallbacks.push(item.onDone);
    }
    this.radioQueue = [];
    this.radioSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    for (const cb of pendingCallbacks) {
      try {
        cb();
      } catch {
        // Ignore
      }
    }
  }

  /** Brief VHF marine radio mic-key squelch burst */
  private playRadioSquelch(opening: boolean): void {
    if (!this.isRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    try {
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(opening ? 1850 : 1450, now);
      bp.Q.setValueAtTime(2.3, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.06);
    } catch {
      // Ignore
    }
  }

  private queueRadioExchange(
    lines: Array<{ speaker: 'CAPTAIN' | 'VTS'; text: string; onDone?: () => void }>,
    priority = false
  ): boolean {
    if (!this.isRunning || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      for (const l of lines) l.onDone?.();
      return false;
    }
    if (priority) {
      // Allow docking/undocking approval exchanges to queue cleanly even if one call is finishing
      if (this.radioQueue.length > 3) {
        for (const l of lines) l.onDone?.();
        return false;
      }
    } else {
      if (this.radioSpeaking || this.radioQueue.length > 0) return false;
      if (performance.now() - this.lastRadioEndMs < 2800) return false;
    }
    this.radioQueue.push(...lines);
    this.pumpRadioQueue();
    return true;
  }

  private pumpRadioQueue(): void {
    if (!this.isRunning || this.radioSpeaking || this.radioQueue.length === 0) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (!this.vtsVoice) this.refreshVoices();

    const next = this.radioQueue.shift()!;
    this.radioSpeaking = true;
    this.currentOnDone = next.onDone ?? null;

    const finishUtterance = () => {
      const cb = this.currentOnDone;
      this.currentOnDone = null;
      this.radioSpeaking = false;
      if (cb) {
        try {
          cb();
        } catch {
          // Ignore
        }
      }
      if (this.radioQueue.length > 0 && this.isRunning) {
        window.setTimeout(() => this.pumpRadioQueue(), 100);
      } else {
        this.lastRadioEndMs = performance.now();
      }
    };

    try {
      const utter = new SpeechSynthesisUtterance(next.text);
      utter.lang = 'en-US';
      // Keep native voice pitch (1.0 / 0.99) and conversational rate so voices sound like real people
      utter.rate = next.speaker === 'VTS' ? 1.12 : 1.08;
      utter.pitch = next.speaker === 'VTS' ? 1.0 : 0.99;
      utter.volume = 0.62;

      const chosen = next.speaker === 'VTS' ? this.vtsVoice : this.captainVoice;
      if (chosen) utter.voice = chosen;

      utter.onstart = () => {
        this.playRadioSquelch(true);
      };
      utter.onend = () => {
        this.playRadioSquelch(false);
        finishUtterance();
      };
      utter.onerror = () => {
        finishUtterance();
      };

      window.speechSynthesis.speak(utter);
    } catch {
      finishUtterance();
    }
  }

  /** Continuous subtle harbor swell + distant diesel terminal hum */
  private startAmbience(ctx: AudioContext): void {
    if (!this.masterGain || this.ambientNodes.length > 0) return;
    try {
      const now = ctx.currentTime;
      const ambGain = ctx.createGain();
      ambGain.gain.setValueAtTime(0.0001, now);
      ambGain.gain.linearRampToValueAtTime(0.2, now + 0.7);
      ambGain.connect(this.masterGain);
      this.ambientGain = ambGain;

      // 1. Gentle ocean swell (LFO-modulated lowpass filtered pink noise)
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      noise.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(260, now);

      const waveLfo = ctx.createOscillator();
      waveLfo.type = 'sine';
      waveLfo.frequency.setValueAtTime(0.14, now);
      const waveDepth = ctx.createGain();
      waveDepth.gain.setValueAtTime(85, now);
      waveLfo.connect(waveDepth);
      waveDepth.connect(lp.frequency);

      noise.connect(lp);
      lp.connect(ambGain);
      noise.start(now);
      waveLfo.start(now);

      // 2. Faint distant port generator / ship auxiliary diesel hum (~82 Hz)
      const hum = ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(82, now);
      const humGain = ctx.createGain();
      humGain.gain.setValueAtTime(0.03, now);
      hum.connect(humGain);
      humGain.connect(ambGain);
      hum.start(now);

      this.ambientNodes = [noise, lp, waveLfo, waveDepth, hum, humGain, ambGain];
      this.scheduleSeagulls();
      this.scheduleHarborWaves();
    } catch {
      // Ignore Web Audio errors
    }
  }

  /** Schedule gentle rhythmic water waves rolling in and lapping against the concrete harbor wall */
  private scheduleHarborWaves(): void {
    this.clearHarborWaves();
    if (!this.isRunning || typeof window === 'undefined') return;
    const delayMs = 3400 + Math.random() * 2800;
    this.waveTimerId = window.setTimeout(() => {
      this.waveTimerId = null;
      if (!this.isRunning) return;
      this.playHarborWaveLap();
      this.scheduleHarborWaves();
    }, delayMs);
  }

  private clearHarborWaves(): void {
    if (this.waveTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.waveTimerId);
      this.waveTimerId = null;
    }
  }

  /** Synthesize a single gentle harbor wave swell & soft foamy splash against the pier */
  private playHarborWaveLap(): void {
    if (!this.isRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const riseDur = 0.85 + Math.random() * 0.4;
    const washDur = 1.45 + Math.random() * 0.55;
    const totalDur = riseDur + washDur;

    try {
      // Low body of the wave rolling against the quay
      const swell = ctx.createBufferSource();
      swell.buffer = this.getNoiseBuffer(ctx);
      swell.loop = true;

      const swellLp = ctx.createBiquadFilter();
      swellLp.type = 'lowpass';
      swellLp.frequency.setValueAtTime(160, now);
      swellLp.frequency.exponentialRampToValueAtTime(420, now + riseDur);
      swellLp.frequency.exponentialRampToValueAtTime(150, now + totalDur);

      const swellGain = ctx.createGain();
      swellGain.gain.setValueAtTime(0.0001, now);
      swellGain.gain.linearRampToValueAtTime(0.085, now + riseDur);
      swellGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

      swell.connect(swellLp);
      swellLp.connect(swellGain);
      swellGain.connect(this.masterGain);
      swell.start(now, Math.random() * 1.5);
      swell.stop(now + totalDur + 0.05);

      // Soft foamy splash crest hitting the harbor stone wall
      const splash = ctx.createBufferSource();
      splash.buffer = this.getNoiseBuffer(ctx);
      splash.loop = true;

      const splashBp = ctx.createBiquadFilter();
      splashBp.type = 'bandpass';
      splashBp.Q.setValueAtTime(0.85, now + riseDur * 0.7);
      splashBp.frequency.setValueAtTime(520, now + riseDur * 0.7);
      splashBp.frequency.exponentialRampToValueAtTime(1050, now + riseDur + 0.2);
      splashBp.frequency.exponentialRampToValueAtTime(310, now + totalDur);

      const splashGain = ctx.createGain();
      splashGain.gain.setValueAtTime(0.0001, now + riseDur * 0.65);
      splashGain.gain.linearRampToValueAtTime(0.052, now + riseDur + 0.14);
      splashGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

      splash.connect(splashBp);
      splashBp.connect(splashGain);
      splashGain.connect(this.masterGain);
      splash.start(now + riseDur * 0.65, Math.random() * 1.5);
      splash.stop(now + totalDur + 0.05);
    } catch {
      // Ignore
    }
  }

  /** Schedule occasional soft, far-away harbor seagull calls (every 7-15s) */
  private scheduleSeagulls(): void {
    this.clearSeagulls();
    if (!this.isRunning || typeof window === 'undefined') return;
    const delayMs = 6500 + Math.random() * 8500;
    this.seagullTimerId = window.setTimeout(() => {
      this.seagullTimerId = null;
      if (!this.isRunning) return;
      this.playDistantSeagull();
      this.scheduleSeagulls();
    }, delayMs);
  }

  private clearSeagulls(): void {
    if (this.seagullTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.seagullTimerId);
      this.seagullTimerId = null;
    }
  }

  /** Distant, low-volume coastal seagull call with subtle pitch bend & gentle bandpass warmth */
  private playDistantSeagull(): void {
    if (!this.isRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // 1 or 2 soft distant cries ("kreee... kreee-ah")
    const cryCount = Math.random() < 0.65 ? 2 : 1;
    const baseFreq = 1650 + Math.random() * 320;

    try {
      for (let i = 0; i < cryCount; i++) {
        const start = now + i * (0.58 + Math.random() * 0.16);
        const dur = 0.42 + Math.random() * 0.16;

        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq * 0.92, start);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, start + dur * 0.28);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, start + dur);

        // Subtle organic vocal flutter
        const vib = ctx.createOscillator();
        vib.type = 'sine';
        vib.frequency.setValueAtTime(26 + Math.random() * 6, start);
        const vibGain = ctx.createGain();
        vibGain.gain.setValueAtTime(28, start);
        vib.connect(vibGain);
        vibGain.connect(osc.frequency);

        // Far-away distance filter (soft, muffled harbor air attenuation)
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1650, start);
        bp.Q.setValueAtTime(1.4, start);

        const g = ctx.createGain();
        const peak = 0.022 + Math.random() * 0.012;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peak, start + dur * 0.22);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain);

        osc.start(start);
        vib.start(start);
        osc.stop(start + dur + 0.04);
        vib.stop(start + dur + 0.04);
      }
    } catch {
      // Ignore
    }
  }

  private stopAmbience(): void {
    this.clearSeagulls();
    this.clearHarborWaves();
    if (!this.ctx || !this.ambientGain) {
      this.ambientNodes = [];
      return;
    }
    try {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(
        Math.max(0.0001, this.ambientGain.gain.value),
        now
      );
      this.ambientGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      const nodesToStop = this.ambientNodes;
      this.ambientNodes = [];
      this.ambientGain = null;
      window.setTimeout(() => {
        for (const n of nodesToStop) {
          try {
            if ('stop' in n && typeof (n as AudioScheduledSourceNode).stop === 'function') {
              (n as AudioScheduledSourceNode).stop();
            }
            n.disconnect();
          } catch {
            // Already stopped
          }
        }
      }, 300);
    } catch {
      this.ambientNodes = [];
      this.ambientGain = null;
    }
  }

  /** Deep resonant container ship tyfon horn (single blast on every arrival, double blast on every departure) */
  private playShipHorn(doubleBlast: boolean): void {
    if (!this.isRunning || !this.canPlay(doubleBlast ? 'horn_dep' : 'horn_arr', 650)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const blasts = doubleBlast ? [0, 1.05] : [0];

    try {
      for (const offset of blasts) {
        const dur = doubleBlast ? 0.78 : 1.55;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(310, now + offset);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(0.16, now + offset + 0.16);
        g.gain.setValueAtTime(0.14, now + offset + dur - 0.34);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

        lp.connect(g);
        g.connect(this.masterGain);

        for (const freq of [84, 126, 168]) {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now + offset);
          osc.connect(lp);
          osc.start(now + offset);
          osc.stop(now + offset + dur + 0.06);
        }
      }
    } catch {
      // Ignore
    }
  }

  /** STS Quay Crane hoist cable whir + steel container twistlock clunk */
  private playStsCraneMove(): void {
    if (!this.isRunning || !this.canPlay('sts', 1350)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      // Electric hoist motor whine
      const hoist = ctx.createOscillator();
      const hg = ctx.createGain();
      hoist.type = 'triangle';
      hoist.frequency.setValueAtTime(210, now);
      hoist.frequency.linearRampToValueAtTime(285, now + 0.24);
      hg.gain.setValueAtTime(0.0001, now);
      hg.gain.linearRampToValueAtTime(0.045, now + 0.04);
      hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      hoist.connect(hg);
      hg.connect(this.masterGain);
      hoist.start(now);
      hoist.stop(now + 0.3);

      // Heavy steel twistlock thump
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(148, now + 0.22);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.34);
      tg.gain.setValueAtTime(0.0001, now + 0.22);
      tg.gain.linearRampToValueAtTime(0.14, now + 0.235);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      thump.connect(tg);
      tg.connect(this.masterGain);
      thump.start(now + 0.22);
      thump.stop(now + 0.38);
    } catch {
      // Ignore
    }
  }

  /** RTG / RMG yard gantry travel warning chime */
  private playYardGantryChime(): void {
    if (!this.isRunning || !this.canPlay('rtg', 1900)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.04, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch {
      // Ignore
    }
  }

  /** Distant intermodal freight train chime horn */
  private playRailHorn(): void {
    if (!this.isRunning || !this.canPlay('rail', 4200)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.07, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      lp.connect(g);
      g.connect(this.masterGain);

      for (const freq of [277, 330, 415]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.connect(lp);
        osc.start(now);
        osc.stop(now + 0.88);
      }
    } catch {
      // Ignore
    }
  }

  /** Gatehouse OCR scan tick + truck air-brake puff */
  private playGateTick(): void {
    if (!this.isRunning || !this.canPlay('gate', 2400)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.03, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // Ignore
    }
  }

  /** Port bridge incident / crane fault / storm warning tone */
  private playPortAlert(): void {
    if (!this.isRunning || !this.canPlay('alert', 3000)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      for (const [offset, freq] of [
        [0, 780],
        [0.14, 520],
      ] as const) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(0.055, now + offset + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.14);
      }
    } catch {
      // Ignore
    }
  }

  /** Poll live PortSimulationState on each UI sync (~2.5Hz) to fire maritime audio & VTS radio */
  public syncSimulation(state: PortSimulationState): void {
    if (!this.isRunning) return;

    // Auto-reset tracked vessel/event IDs if user reset the simulation or switched layout/scenario
    if (state.simSeconds < this.lastSimSec) {
      this.seenApproaching.clear();
      this.seenDocking.clear();
      this.seenBerthed.clear();
      this.seenUndocking.clear();
      this.seenUndockHorns.clear();
      this.seenDeparting.clear();
      this.lastEventId = '';
      this.lastRailPhase = null;
      this.stopRadio();
    }
    this.lastSimSec = state.simSeconds;

    // 1. Vessel phase sound effects & VTS Harbor Control <-> Ship Captain VHF radio
    const activeIds = new Set<string>();
    for (const v of state.vessels) {
      activeIds.add(v.id);
      const berthNum = v.berthId.replace(/[^0-9]/g, '') || v.berthId;

      if (v.phase === 'APPROACHING' && !this.seenApproaching.has(v.id)) {
        this.seenApproaching.add(v.id);
        this.playShipHorn(false);
        // Short arrival check-in on the outer fairway (non-blocking)
        this.queueRadioExchange([
          {
            speaker: 'CAPTAIN',
            text: `Harbor Control, ${v.name} entering the fairway for Berth ${berthNum}.`,
          },
        ]);
      }

      // Hold off the berth until Captain requests docking AND Port Control Tower gives approval!
      if (v.phase === 'DOCKING' && !this.seenDocking.has(v.id)) {
        this.seenDocking.add(v.id);
        v.dockHoldSec = 7.5; // Safety ceiling; released immediately on Port Control Tower approval!
        this.queueRadioExchange(
          [
            {
              speaker: 'CAPTAIN',
              text: `Port Control, ${v.name} off Berth ${berthNum}, requesting clearance to dock.`,
            },
            {
              speaker: 'VTS',
              text: `Copy ${v.name}, Berth ${berthNum} is clear. Approved to dock.`,
              onDone: () => {
                v.dockHoldSec = 0;
              },
            },
          ],
          true
        );
      }

      if (v.phase === 'BERTHED' && !this.seenBerthed.has(v.id)) {
        this.seenBerthed.add(v.id);
        if (state.simSeconds > 2) {
          this.queueRadioExchange([
            {
              speaker: 'CAPTAIN',
              text: `${v.name} all fast at Berth ${berthNum}, ready for cranes.`,
            },
          ]);
        }
      }

      // Hold moored at berth until Captain requests undock AND Port Control Tower gives approval!
      if (v.phase === 'UNDOCKING' && !this.seenUndocking.has(v.id)) {
        this.seenUndocking.add(v.id);
        v.undockHoldSec = 7.5; // Safety ceiling; released immediately on Port Control Tower approval!
        this.queueRadioExchange(
          [
            {
              speaker: 'CAPTAIN',
              text: `Port Control, ${v.name} at Berth ${berthNum}, cargo complete, requesting undock.`,
            },
            {
              speaker: 'VTS',
              text: `Copy ${v.name}, fairway's clear. Approved to cast off and undock.`,
              onDone: () => {
                if (!this.seenUndockHorns.has(v.id)) {
                  this.seenUndockHorns.add(v.id);
                  this.playShipHorn(true);
                }
                v.undockHoldSec = 0;
              },
            },
          ],
          true
        );
      }

      if (v.phase === 'DEPARTING' && !this.seenDeparting.has(v.id)) {
        this.seenDeparting.add(v.id);
        // Ensure every outgoing vessel sounds its departure horn even if undock approval was bypassed
        if (!this.seenUndockHorns.has(v.id)) {
          this.seenUndockHorns.add(v.id);
          this.playShipHorn(true);
        }
        this.queueRadioExchange([
          {
            speaker: 'VTS',
            text: `${v.name}, outbound channel's clear. Safe voyage.`,
          },
        ]);
      }
    }

    // Prune departed vessel IDs
    for (const id of this.seenApproaching) if (!activeIds.has(id)) this.seenApproaching.delete(id);
    for (const id of this.seenDocking) if (!activeIds.has(id)) this.seenDocking.delete(id);
    for (const id of this.seenBerthed) if (!activeIds.has(id)) this.seenBerthed.delete(id);
    for (const id of this.seenUndocking) if (!activeIds.has(id)) this.seenUndocking.delete(id);
    for (const id of this.seenUndockHorns) if (!activeIds.has(id)) this.seenUndockHorns.delete(id);
    for (const id of this.seenDeparting) if (!activeIds.has(id)) this.seenDeparting.delete(id);

    // 2. Intermodal freight train arrival / departure horn
    const curRailPhase = state.railTrain?.phase ?? null;
    if (curRailPhase && curRailPhase !== this.lastRailPhase) {
      if (curRailPhase === 'ARRIVING' || curRailPhase === 'DEPARTING') {
        this.playRailHorn();
      }
    }
    this.lastRailPhase = curRailPhase;

    // 3. Operational crane, yard, gate & incident audio cues
    if (state.events.length === 0) return;
    const newestId = state.events[0].id;
    if (!this.lastEventId) {
      this.lastEventId = newestId;
      return;
    }
    if (newestId === this.lastEventId) return;

    const recentTypes = new Set<PortEventType>();
    for (const evt of state.events) {
      if (evt.id === this.lastEventId) break;
      recentTypes.add(evt.type);
    }
    this.lastEventId = newestId;

    if (recentTypes.has('INCIDENT_TRIGGERED') || recentTypes.has('CHAOS_INJECTED')) {
      this.playPortAlert();
    }
    if (
      recentTypes.has('CONTAINER_DISCHARGED') ||
      recentTypes.has('CONTAINER_LOADED') ||
      recentTypes.has('DUAL_CYCLE')
    ) {
      this.playStsCraneMove();
    }
    if (recentTypes.has('CONTAINER_REHANDLED') || recentTypes.has('YARD_GROOMED')) {
      this.playYardGantryChime();
    }
    if (recentTypes.has('RAIL_LOADED')) {
      this.playRailHorn();
    }
    if (recentTypes.has('TRUCK_GATE_IN') || recentTypes.has('TRUCK_GATE_OUT')) {
      this.playGateTick();
    }
  }
}

export const portTerminalAudio = new PortTerminalAudioEngine();
