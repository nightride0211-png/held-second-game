// audio.js — tiny WebAudio voices: bell, arrow, shove, tide. No assets.

let ctx = null;
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + dur);
}
export const sfx = {
  order() { tone(520, 0.09, "triangle", 0.08, 380); },
  bell() { tone(880, 0.9, "sine", 0.16); tone(1318, 0.7, "sine", 0.08); tone(1760, 0.5, "sine", 0.05); },
  arrow() { tone(1400, 0.16, "sawtooth", 0.035, 500); },
  shove() { tone(160, 0.18, "square", 0.09, 70); },
  hurt() { tone(220, 0.2, "sawtooth", 0.07, 110); },
  tide() { tone(110, 0.8, "sine", 0.12, 65); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, "triangle", 0.12), i * 130)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.6, "triangle", 0.11), i * 160)); },
};
