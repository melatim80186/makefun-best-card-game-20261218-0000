// Tiny WebAudio sound kit: every blip is generated in code, no audio files.
let audioContext = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  return muted;
}
export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

export const soundKit = {
  select() { tone(660, 880, 0.09, "sine", 0.08); },
  launchKite() { tone(300, 900, 0.28, "triangle", 0.12); tone(900, 1400, 0.2, "sine", 0.05, 0.08); },
  maneuver() { tone(520, 1040, 0.22, "sine", 0.1); tone(780, 1560, 0.18, "sine", 0.05, 0.07); },
  attack() { tone(900, 220, 0.2, "sawtooth", 0.07); },
  hit() { tone(180, 60, 0.22, "square", 0.12); },
  cutString() { tone(1600, 2400, 0.12, "sawtooth", 0.09); tone(2400, 300, 0.4, "sawtooth", 0.1, 0.1); },
  gust() { tone(240, 620, 0.5, "sine", 0.05); },
  heal() { tone(523, 784, 0.25, "sine", 0.09); tone(784, 1046, 0.25, "sine", 0.07, 0.12); },
  error() { tone(220, 160, 0.16, "square", 0.06); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.34, "triangle", 0.12, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.4, "triangle", 0.11, i * 0.17)); },
  turnStart() { tone(440, 660, 0.14, "sine", 0.07); },
};
