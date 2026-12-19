export type UiToneKind = 'action' | 'alert' | 'success' | 'step';

const SOUND_STORAGE_KEY = 'oscorp_sound_enabled_v1';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioCtx) {
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedAudioCtx = new Ctor();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function loadSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage restrictions
  }
}

interface ToneNote {
  freq: number;
  startSec: number;
  durSec: number;
  type?: OscillatorType;
}

const TONE_PATTERNS: Record<UiToneKind, ToneNote[]> = {
  action: [
    { freq: 587, startSec: 0, durSec: 0.045, type: 'sine' },
    { freq: 784, startSec: 0.032, durSec: 0.055, type: 'sine' },
  ],
  step: [
    { freq: 523, startSec: 0, durSec: 0.065, type: 'triangle' },
    { freq: 659, startSec: 0.06, durSec: 0.085, type: 'triangle' },
  ],
  success: [
    { freq: 523, startSec: 0, durSec: 0.08, type: 'triangle' },
    { freq: 659, startSec: 0.07, durSec: 0.085, type: 'triangle' },
    { freq: 784, startSec: 0.14, durSec: 0.14, type: 'triangle' },
  ],
  alert: [
    { freq: 330, startSec: 0, durSec: 0.07, type: 'sine' },
    { freq: 277, startSec: 0.075, durSec: 0.085, type: 'sine' },
  ],
};

export function playUiTone(kind: UiToneKind, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const base = ctx.currentTime;
  const pattern = TONE_PATTERNS[kind];
  for (const note of pattern) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type ?? 'sine';
      osc.frequency.setValueAtTime(note.freq, base + note.startSec);

      gain.gain.setValueAtTime(0.0001, base + note.startSec);
      gain.gain.linearRampToValueAtTime(0.045, base + note.startSec + 0.01);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        base + note.startSec + note.durSec
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(base + note.startSec);
      osc.stop(base + note.startSec + note.durSec + 0.01);
    } catch {
      // Ignore transient audio playback errors
    }
  }
}
