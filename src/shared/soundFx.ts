const STORAGE_KEY_SOUND = 'cropcycle_ai_sound_enabled';
const SOUND_EVENT = 'cropcycle-sound-change';

let sharedCtx: AudioContext | null = null;
let sharedNoiseBuf: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {
      // Ignore autoplay resume errors gracefully
    });
  }
  return sharedCtx;
}

function getGlitterNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuf && sharedNoiseBuf.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuf;
  }
  const length = Math.floor(ctx.sampleRate * 0.28);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  sharedNoiseBuf = buffer;
  return buffer;
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_SOUND);
    if (saved === null) return true;
    return saved !== 'false';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_SOUND, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: enabled }));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function subscribeSoundChange(cb: (enabled: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<boolean>).detail;
    cb(typeof detail === 'boolean' ? detail : isSoundEnabled());
  };
  window.addEventListener(SOUND_EVENT, handler);
  return () => window.removeEventListener(SOUND_EVENT, handler);
}

/** Crystalline shimmer tone with harmonic sparkle pair */
function playCrystalTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number
) {
  const start = ctx.currentTime + startOffset;

  // Main pure bell tone
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, start);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.03, start + duration);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);

  // Subtle high harmonic twinkle overtone (2x frequency)
  const overtone = ctx.createOscillator();
  const oGain = ctx.createGain();
  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(freq * 2, start);
  oGain.gain.setValueAtTime(0.0001, start);
  oGain.gain.linearRampToValueAtTime(peakGain * 0.34, start + 0.006);
  oGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.72);

  overtone.connect(oGain);
  oGain.connect(ctx.destination);
  overtone.start(start);
  overtone.stop(start + duration * 0.75 + 0.02);
}

/** Whisper-soft high-frequency fairy glitter dust air shimmer */
function playGlitterDust(ctx: AudioContext, startOffset: number, peakGain: number) {
  const start = ctx.currentTime + startOffset;
  const source = ctx.createBufferSource();
  source.buffer = getGlitterNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(5200, start);
  filter.frequency.exponentialRampToValueAtTime(8600, start + 0.22);
  filter.Q.setValueAtTime(4.2, start);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(start);
  source.stop(start + 0.27);
}

/** Rich sparkly glitter chime cascade for button clicks */
export function playSparkleSound(force = false): void {
  if (!force && !isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const cascade = [1396.9, 1760.0, 2093.0, 2637.0, 3136.0]; // F6 A6 C7 E7 G7
  cascade.forEach((freq, i) => {
    playCrystalTone(ctx, freq, i * 0.028, 0.28 + i * 0.03, 0.075 - i * 0.009);
  });
  playGlitterDust(ctx, 0.015, 0.026);
}

/** Cute sparkling fairy chime when tapping Jennie */
export function playJennieChime(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [1174.7, 1568.0, 1975.5, 2349.3, 3136.0, 3520.0]; // D6 G6 B6 D7 G7 A7
  notes.forEach((freq, i) => {
    playCrystalTone(ctx, freq, i * 0.036, 0.34 + i * 0.025, 0.08 - i * 0.009);
  });
  playGlitterDust(ctx, 0.02, 0.032);
}

/** Lush ascending magical anime glitter glissando for Open CropCycle AI */
export function playLaunchChime(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const gliss = [1046.5, 1318.5, 1568.0, 1975.5, 2093.0, 2637.0, 3136.0, 4186.0];
  gliss.forEach((freq, idx) => {
    playCrystalTone(
      ctx,
      freq,
      idx * 0.042,
      0.42 + idx * 0.035,
      0.082 - idx * 0.007
    );
  });
  playGlitterDust(ctx, 0.02, 0.04);
  playGlitterDust(ctx, 0.16, 0.028);
}
