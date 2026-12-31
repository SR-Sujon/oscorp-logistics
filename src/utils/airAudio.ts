/**
 * Procedural Web Audio API soundscape for the Oscorp Air Cargo Terminal.
 * Synthesizes realistic tarmac ambience, widebody jet landings & takeoffs,
 * pushback tugs, MDL/LDL hydraulic cargo loading, ETV rail servos, and ATC alerts
 * with zero external audio assets and strict per-event rate limiting.
 */

import type { AirEventType, AirSimulationState } from '../engine/air/types';

class AirCargoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private isRunning = false;

  // Rate-limiting timestamps (ms) so 2x/5x speeds stay pleasant and crisp
  private lastPlayed: Record<string, number> = {};
  private lastEventId = 0;
  private seenApproaches = new Set<string>();
  private seenTouchdowns = new Set<string>();
  private seenReturnBravo = new Set<string>();
  private seenTakeoffs = new Set<string>();
  private seenPushbacks = new Set<string>();
  private lastSimSec = -1;

  // VHF ATC / Pilot radio speech queue (non-overlapping, natural voices, synced to flight phases)
  private radioQueue: Array<{ speaker: 'PILOT' | 'ATC'; text: string }> = [];
  private radioSpeaking = false;
  private lastRadioEndMs = 0;
  private atcVoice: SpeechSynthesisVoice | null = null;
  private pilotVoice: SpeechSynthesisVoice | null = null;
  private voicesBound = false;
  private seenTakeoffRoars = new Set<string>();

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
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink/brown-tinted noise for realistic turbine & tarmac wind texture
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.015) * 1.8));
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
    this.seenApproaches.clear();
    this.seenTouchdowns.clear();
    this.seenReturnBravo.clear();
    this.seenTakeoffs.clear();
    this.seenTakeoffRoars.clear();
    this.seenPushbacks.clear();
  }

  /** Rank system/browser voices to prefer Natural / Neural / Google / Online English voices over robotic SAPI voices */
  private refreshVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      const all = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
      if (all.length === 0) return;

      const scoreVoice = (v: SpeechSynthesisVoice): number => {
        const n = v.name.toLowerCase();
        let score = 0;
        if (/natural|neural|online/.test(n)) score += 100;
        if (/google us english|google uk english/.test(n)) score += 90;
        if (/aria|jenny|guy|ryan|sonia|libby|eric|steffan|ava|andrew|emma|brian|samantha|daniel|karen|alex/.test(n)) score += 50;
        if (v.lang.toLowerCase().startsWith('en-us')) score += 15;
        else if (v.lang.toLowerCase().startsWith('en-gb')) score += 12;
        if (/desktop|david|zira|mark/.test(n) && !/online|natural/.test(n)) score -= 40;
        return score;
      };

      const ranked = all.slice().sort((a, b) => scoreVoice(b) - scoreVoice(a));
      this.atcVoice = ranked[0] ?? null;
      // Pick a distinct second natural voice for pilots when available
      this.pilotVoice =
        ranked.find((v) => v.name !== this.atcVoice?.name) ?? this.atcVoice;
    };

    pick();
    if (!this.voicesBound) {
      this.voicesBound = true;
      window.speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }

  private stopRadio(): void {
    this.radioQueue = [];
    this.radioSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation errors
      }
    }
  }

  /** Format callsign like "FX815" + "Oscorp Express" into spoken aviation phraseology ("Oscorp 8 1 5") */
  private spokenCallsign(callsign: string, airline: string): string {
    const radioName = airline.split(' ')[0] || 'Cargo';
    const digits = callsign.replace(/[^0-9]/g, '').split('').join(' ');
    return `${radioName} ${digits}`.trim();
  }

  /** Brief VHF radio mic-key squelch burst */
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
      bp.frequency.setValueAtTime(opening ? 1950 : 1550, now);
      bp.Q.setValueAtTime(2.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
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
    lines: Array<{ speaker: 'PILOT' | 'ATC'; text: string }>,
    priority = false
  ): void {
    if (!this.isRunning || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (priority) {
      // High-priority landing/takeoff clearances queue smoothly behind at most 1 current utterance
      if (this.radioQueue.length > 1) return;
    } else {
      if (this.radioSpeaking || this.radioQueue.length > 0) return;
      if (performance.now() - this.lastRadioEndMs < 2400) return;
    }
    this.radioQueue.push(...lines);
    this.pumpRadioQueue();
  }

  private pumpRadioQueue(): void {
    if (!this.isRunning || this.radioSpeaking || this.radioQueue.length === 0) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (!this.atcVoice) this.refreshVoices();

    const next = this.radioQueue.shift()!;
    this.radioSpeaking = true;

    try {
      const utter = new SpeechSynthesisUtterance(next.text);
      utter.lang = 'en-US';
      // Keep pitch near 1.0 so natural/neural voices stay human instead of robotic; crisp real ATC cadence
      utter.rate = next.speaker === 'ATC' ? 1.18 : 1.14;
      utter.pitch = next.speaker === 'ATC' ? 1.02 : 0.97;
      utter.volume = 0.62;

      const chosen = next.speaker === 'ATC' ? this.atcVoice : this.pilotVoice;
      if (chosen) utter.voice = chosen;

      utter.onstart = () => {
        this.playRadioSquelch(true);
      };
      utter.onend = () => {
        this.playRadioSquelch(false);
        this.radioSpeaking = false;
        if (this.radioQueue.length > 0 && this.isRunning) {
          window.setTimeout(() => this.pumpRadioQueue(), 120);
        } else {
          this.lastRadioEndMs = performance.now();
        }
      };
      utter.onerror = () => {
        this.radioSpeaking = false;
        this.radioQueue = [];
        this.lastRadioEndMs = performance.now();
      };

      window.speechSynthesis.speak(utter);
    } catch {
      this.radioSpeaking = false;
      this.radioQueue = [];
    }
  }

  private startAmbience(ctx: AudioContext): void {
    if (!this.masterGain || this.ambientNodes.length > 0) return;
    try {
      const now = ctx.currentTime;
      const ambGain = ctx.createGain();
      ambGain.gain.setValueAtTime(0.0001, now);
      ambGain.gain.linearRampToValueAtTime(0.18, now + 0.6);
      ambGain.connect(this.masterGain);
      this.ambientGain = ambGain;

      // 1. Soft tarmac wind / distant airfield roar
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      noise.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(240, now);

      noise.connect(lowpass);
      lowpass.connect(ambGain);
      noise.start(now);

      // 2. Subtle distant APU / Ground Power Unit hum (~112 Hz)
      const apuOsc = ctx.createOscillator();
      apuOsc.type = 'sine';
      apuOsc.frequency.setValueAtTime(112, now);
      const apuGain = ctx.createGain();
      apuGain.gain.setValueAtTime(0.035, now);
      apuOsc.connect(apuGain);
      apuGain.connect(ambGain);
      apuOsc.start(now);

      this.ambientNodes = [noise, lowpass, apuOsc, apuGain, ambGain];
    } catch {
      // Ignore Web Audio errors on restricted environments
    }
  }

  private stopAmbience(): void {
    if (!this.ctx || !this.ambientGain) {
      this.ambientNodes = [];
      return;
    }
    try {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(Math.max(0.0001, this.ambientGain.gain.value), now);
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

  /** Widebody jet touchdown + reverse-thrust deceleration whoosh on 09L */
  private playLandingTouchdown(): void {
    if (!this.isRunning || !this.canPlay('landing', 3000)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      // Quick double rubber tire chirp
      for (const offset of [0, 0.085]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1450, now + offset);
        osc.frequency.exponentialRampToValueAtTime(720, now + offset + 0.06);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(0.08, now + offset + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.065);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.075);
      }

      // Reverse-thrust jet wash (bandpass noise sweeping down)
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(0.9, now);
      filter.frequency.setValueAtTime(860, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 2.2);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 2.35);
    } catch {
      // Ignore transient playback error
    }
  }

  /** Widebody turbofan spool-up & takeoff climb-out roar on 09R */
  private playTakeoffRoar(): void {
    if (!this.isRunning || !this.canPlay('takeoff', 3500)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      // Deep jet-blast rumble swelling then fading into horizon
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(0.75, now);
      filter.frequency.setValueAtTime(170, now);
      filter.frequency.exponentialRampToValueAtTime(560, now + 1.6);
      filter.frequency.exponentialRampToValueAtTime(260, now + 3.2);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.42, now + 1.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.3);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 3.35);

      // Turbofan N1 turbine whine harmonic
      const whine = ctx.createOscillator();
      const wGain = ctx.createGain();
      whine.type = 'sine';
      whine.frequency.setValueAtTime(230, now);
      whine.frequency.exponentialRampToValueAtTime(610, now + 1.8);
      whine.frequency.exponentialRampToValueAtTime(480, now + 3.0);
      wGain.gain.setValueAtTime(0.0001, now);
      wGain.gain.linearRampToValueAtTime(0.045, now + 0.9);
      wGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);

      whine.connect(wGain);
      wGain.connect(this.masterGain);
      whine.start(now);
      whine.stop(now + 3.15);
    } catch {
      // Ignore
    }
  }

  /** Pushback tug warning beeps */
  private playPushbackBeep(): void {
    if (!this.isRunning || !this.canPlay('pushback', 2800)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      for (const offset of [0, 0.22]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1080, now + offset);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(0.045, now + offset + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.12);
      }
    } catch {
      // Ignore
    }
  }

  /** MDL/LDL hydraulic cargo loader whir + metallic ULD roller lock */
  private playCargoLoader(): void {
    if (!this.isRunning || !this.canPlay('loader', 1250)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      // Hydraulic lift whir
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now);

      osc.frequency.setValueAtTime(155, now);
      osc.frequency.linearRampToValueAtTime(220, now + 0.22);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);

      // Metallic ULD roller lock clunk
      const clunk = ctx.createOscillator();
      const cg = ctx.createGain();
      clunk.type = 'triangle';
      clunk.frequency.setValueAtTime(310, now + 0.24);
      clunk.frequency.exponentialRampToValueAtTime(95, now + 0.31);
      cg.gain.setValueAtTime(0.0001, now + 0.24);
      cg.gain.linearRampToValueAtTime(0.08, now + 0.25);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      clunk.connect(cg);
      cg.connect(this.masterGain);
      clunk.start(now + 0.24);
      clunk.stop(now + 0.33);
    } catch {
      // Ignore
    }
  }

  /** ETV automated rail shuttle electric servo glide */
  private playEtvServo(): void {
    if (!this.isRunning || !this.canPlay('etv', 1700)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(270, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.22);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.04, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // Ignore
    }
  }

  /** BUP workstation / X-Ray clearance crisp management tick */
  private playCargoManagementTick(): void {
    if (!this.isRunning || !this.canPlay('bup', 1900)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.setValueAtTime(840, now + 0.045);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.035, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {
      // Ignore
    }
  }

  /** ATC tower chime for stand arrival / blocks on */
  private playAtcChime(): void {
    if (!this.isRunning || !this.canPlay('atc', 2500)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.045, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // Ignore
    }
  }

  /** Security ETD / Chiller / Fault alert tone */
  private playAlertTone(): void {
    if (!this.isRunning || !this.canPlay('alert', 2800)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    try {
      for (const [offset, freq] of [
        [0, 880],
        [0.12, 660],
      ] as const) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(0.055, now + offset + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.12);
      }
    } catch {
      // Ignore
    }
  }

  /** Poll live AirSimulationState on each UI sync (~2.5Hz) to fire realistic contextual sounds */
  public syncSimulation(state: AirSimulationState): void {
    if (!this.isRunning) return;

    // Auto-reset tracked flight/event IDs if user reset the simulation or switched layout/scenario
    if (state.simSeconds < this.lastSimSec) {
      this.seenApproaches.clear();
      this.seenTouchdowns.clear();
      this.seenReturnBravo.clear();
      this.seenTakeoffs.clear();
      this.seenTakeoffRoars.clear();
      this.seenPushbacks.clear();
      this.lastEventId = 0;
      this.stopRadio();
    }
    this.lastSimSec = state.simSeconds;

    // 1. Aircraft flight-phase audio & ATC/Pilot VHF radio triggers
    const activeIds = new Set<string>();
    for (const f of state.freighters) {
      activeIds.add(f.id);
      const cs = this.spokenCallsign(f.callsign, f.airline);
      const standNum = f.standId.replace(/[^0-9]/g, '') || f.standId;

      // Request for landing + Cleared for landing right on initial 09L approach (finishes BEFORE touchdown at x=20!)
      if (
        f.phase === 'TAXIING_IN' &&
        (f.arrivalStage ?? 'LANDING') === 'LANDING' &&
        f.x >= -9 &&
        f.x < 10 &&
        !this.seenApproaches.has(f.id)
      ) {
        this.seenApproaches.add(f.id);
        this.queueRadioExchange(
          [
            {
              speaker: 'PILOT',
              text: `Tower, ${cs} heavy, final zero nine left.`,
            },
            {
              speaker: 'ATC',
              text: `${cs}, cleared to land zero nine left.`,
            },
          ],
          true
        );
      }

      if (
        f.phase === 'TAXIING_IN' &&
        (f.touchdownSmokeSec ?? 0) > 0.2 &&
        !this.seenTouchdowns.has(f.id)
      ) {
        this.seenTouchdowns.add(f.id);
        this.playLandingTouchdown();
      }

      // Runway clear & taxi via Bravo to Stand
      if (
        f.phase === 'TAXIING_IN' &&
        f.arrivalStage === 'RETURN_WEST' &&
        !this.seenReturnBravo.has(f.id)
      ) {
        this.seenReturnBravo.add(f.id);
        this.queueRadioExchange([
          {
            speaker: 'ATC',
            text: `${cs}, runway clear. Taxi Bravo, stand ${standNum}.`,
          },
        ]);
      }

      if (f.phase === 'PUSHBACK' && !this.seenPushbacks.has(f.id)) {
        this.seenPushbacks.add(f.id);
        this.playPushbackBeep();
        this.queueRadioExchange([
          {
            speaker: 'PILOT',
            text: `Ground, ${cs}, ready for pushback.`,
          },
          {
            speaker: 'ATC',
            text: `${cs}, pushback approved.`,
          },
        ]);
      }

      // Cleared for takeoff plays during the 2.6s Line-Up-and-Wait hold on 09R
      if (f.phase === 'TAXIING_OUT' && !this.seenTakeoffs.has(f.id)) {
        this.seenTakeoffs.add(f.id);
        this.queueRadioExchange(
          [
            {
              speaker: 'ATC',
              text: `${cs}, runway zero nine right, cleared for takeoff.`,
            },
            {
              speaker: 'PILOT',
              text: `Cleared for takeoff, ${cs}.`,
            },
          ],
          true
        );
      }

      // Fire jet-blast takeoff roar right as brakes release after the 2.6s spool-up hold!
      if (
        f.phase === 'TAXIING_OUT' &&
        (f.takeoffHoldSec ?? 0) <= 0.4 &&
        !this.seenTakeoffRoars.has(f.id)
      ) {
        this.seenTakeoffRoars.add(f.id);
        this.playTakeoffRoar();
      }
    }
    // Prune departed flight IDs
    for (const id of this.seenApproaches) if (!activeIds.has(id)) this.seenApproaches.delete(id);
    for (const id of this.seenTouchdowns) if (!activeIds.has(id)) this.seenTouchdowns.delete(id);
    for (const id of this.seenReturnBravo) if (!activeIds.has(id)) this.seenReturnBravo.delete(id);
    for (const id of this.seenPushbacks) if (!activeIds.has(id)) this.seenPushbacks.delete(id);
    for (const id of this.seenTakeoffs) if (!activeIds.has(id)) this.seenTakeoffs.delete(id);
    for (const id of this.seenTakeoffRoars) if (!activeIds.has(id)) this.seenTakeoffRoars.delete(id);

    // 2. Operational cargo & management event triggers
    if (state.events.length === 0) return;
    const newestId = state.events[0].id;
    if (this.lastEventId === 0) {
      this.lastEventId = newestId;
      return;
    }
    if (newestId <= this.lastEventId) return;

    const recentTypes = new Set<AirEventType>();
    for (const evt of state.events) {
      if (evt.id <= this.lastEventId) break;
      recentTypes.add(evt.type);
    }
    this.lastEventId = newestId;

    if (recentTypes.has('ETD_ALARM') || recentTypes.has('CHILLER_ALERT') || recentTypes.has('FAULT_TRIGGERED')) {
      this.playAlertTone();
    }
    if (recentTypes.has('ULD_UNLOADED') || recentTypes.has('ULD_LOADED')) {
      this.playCargoLoader();
    }
    if (recentTypes.has('ULD_STORED')) {
      this.playEtvServo();
    }
    if (recentTypes.has('BUP_COMPLETED')) {
      this.playCargoManagementTick();
    }
    if (recentTypes.has('FLIGHT_PARKED')) {
      this.playAtcChime();
    }
  }
}

export const airCargoAudio = new AirCargoAudioEngine();
