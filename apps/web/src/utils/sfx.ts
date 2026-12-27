export type CozySound = 'pop' | 'connect' | 'undo' | 'error' | 'success';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  return audioCtx;
}

const SOUND_PROFILES: Record<CozySound, { freq: number; endFreq: number; duration: number }> = {
  pop: { freq: 520, endFreq: 740, duration: 0.08 },
  connect: { freq: 440, endFreq: 660, duration: 0.12 },
  undo: { freq: 480, endFreq: 340, duration: 0.09 },
  error: { freq: 260, endFreq: 190, duration: 0.16 },
  success: { freq: 523.25, endFreq: 783.99, duration: 0.18 },
};

export function playCozySfx(sound: CozySound, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const profile = SOUND_PROFILES[sound];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(profile.freq, now);
    osc.frequency.exponentialRampToValueAtTime(profile.endFreq, now + profile.duration);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + profile.duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + profile.duration + 0.01);
  } catch {
    // Gracefully ignore audio errors on restricted devices
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
