// Sound, haptics and screen wake lock. Every call is wrapped so it can never throw.
let audioCtx = null;

function audio() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) {
    return null;
  }
}

export function playTone(freq = 440, ms = 80, type = 'sine', vol = 0.06, delay = 0) {
  const ctx = audio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + ms / 1000 + 0.02);
  } catch (e) { /* ignore */ }
}

export function playSound(kind) {
  if (kind === 'tick') playTone(900, 35, 'triangle', 0.04);
  else if (kind === 'click') playTone(620, 50, 'sine', 0.04);
  else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => playTone(f, 200, 'sine', 0.07, i * 0.1));
}

export function haptic(pattern = 10) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) { /* ignore */ }
}

let lock = null;
export function wakeLockSupported() {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}
export async function requestWakeLock() {
  try {
    if (!wakeLockSupported()) return false;
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
    return true;
  } catch (e) {
    return false;
  }
}
export async function releaseWakeLock() {
  try {
    if (lock) await lock.release();
  } catch (e) { /* ignore */ }
  lock = null;
}
