let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  freq: number,
  duration: number,
  startOffset = 0,
  gainPeak = 0.08,
  type: OscillatorType = 'sine'
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playGestureChime(): void {
  playTone(698.46, 0.11, 0, 0.07, 'sine');
  playTone(880, 0.16, 0.07, 0.07, 'sine');
}

export function playPeekAlertChime(): void {
  playTone(587.33, 0.14, 0, 0.08, 'triangle');
  playTone(440, 0.22, 0.11, 0.08, 'triangle');
}

export function playFocusDone(): void {
  playTone(523.25, 0.18, 0, 0.07, 'sine');
  playTone(659.25, 0.18, 0.11, 0.07, 'sine');
  playTone(783.99, 0.3, 0.22, 0.08, 'sine');
}
