// Tiny WebAudio synth: card slaps, teapot chimes and a gong. No audio files.
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, length, type = "sine", gain = 0.16) {
  if (muted) return;
  const ac = audio();
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + length);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + length + 0.05);
}

export function toggleSound() {
  muted = !muted;
  return muted;
}

/** A soft paper slap when a card hits the table. */
export function playSlap() { tone(180, 0, 0.09, "triangle", 0.22); tone(90, 0, 0.12, "sine", 0.18); }

/** Rising pentatonic chime when you bank teapot points. */
export function playWin() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.34, "sine", 0.15)); }

/** A low two-note grumble when Bao banks. */
export function playLose() { tone(262, 0, 0.28, "triangle", 0.16); tone(196, 0.16, 0.4, "triangle", 0.16); }

/** Temple gong for a round or match result. */
export function playGong() { tone(147, 0, 1.4, "sine", 0.26); tone(294, 0, 1.0, "sine", 0.12); tone(441, 0.02, 0.7, "sine", 0.07); }
