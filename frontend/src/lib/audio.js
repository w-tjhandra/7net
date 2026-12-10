let ctx = null;
let master = null;
let started = false;

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
}

function startPad() {
  if (started || !ctx) return;
  started = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  filter.connect(master);
  const chords = [[110, 164.8, 220], [98, 146.8, 196], [87.3, 130.8, 174.6], [98, 146.8, 233.1]];
  const voices = chords[0].map((f, i) => {
    const o = ctx.createOscillator();
    o.type = i === 0 ? "sawtooth" : "triangle";
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = 0.08;
    o.connect(g).connect(filter);
    o.start();
    return o;
  });
  let step = 0;
  setInterval(() => {
    step = (step + 1) % chords.length;
    voices.forEach((o, i) => o.frequency.setTargetAtTime(chords[step][i], ctx.currentTime, 0.6));
  }, 4000);
}

export function setAudio(on) {
  unlockAudio();
  if (!ctx) return;
  if (on) startPad();
  master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.4);
}
