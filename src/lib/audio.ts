// Audio 8-bit generado con WebAudio (sin assets externos).

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let loopTimer: ReturnType<typeof setTimeout> | null = null;
let started = false;
let isMuted = false;
let musicOn = true;
let sfxOn = true;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = isMuted ? 0 : 0.9;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = musicOn ? 0.16 : 0;
    musicGain.connect(master);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxOn ? 0.35 : 0;
    sfxGain.connect(master);
  }
  return ctx;
}

function note(
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  gain: number,
  dest: GainNode,
) {
  const c = ctx!;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g);
  g.connect(dest);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

// Melodía chiptune alegre en La menor / Do mayor
const MELODY = [
  523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46, 523.25, 659.25, 783.99, 1046.5,
  987.77, 783.99, 659.25, 587.33,
];
const BASS = [130.81, 130.81, 174.61, 174.61, 196.0, 196.0, 174.61, 146.83];
const STEP = 0.24;

function scheduleBar(at: number) {
  if (!ctx || !musicGain) return;
  for (let i = 0; i < MELODY.length; i++) {
    note(MELODY[i]!, at + i * STEP, STEP * 0.8, "square", 0.25, musicGain);
  }
  for (let i = 0; i < BASS.length; i++) {
    note(BASS[i]!, at + i * STEP * 2, STEP * 1.6, "triangle", 0.4, musicGain);
  }
}

export function startMusic() {
  const c = getCtx();
  if (!c) return;

  // iOS Safari (and some Android WebViews) create the AudioContext in a
  // "suspended" state and only let it start once `resume()` — called from
  // inside a user-gesture handler, as this always is — actually resolves.
  // Scheduling notes before that resolves can get silently dropped, so wait
  // for it. Leave `started` false until playback truly begins, so a resume()
  // that fails (or never resolves) doesn't block the next tap from retrying.
  if (started) {
    if (c.state === "suspended") void c.resume();
    return;
  }

  const begin = () => {
    if (started) return;
    started = true;
    const barLen = MELODY.length * STEP;
    const run = () => {
      scheduleBar(c.currentTime + 0.05);
      loopTimer = setTimeout(run, barLen * 1000);
    };
    run();
  };

  if (c.state === "running") {
    begin();
  } else {
    c.resume().then(begin).catch(() => {});
  }
}

/** Silence everything while the page is hidden (phones keep playing otherwise). */
export function setPageHidden(hidden: boolean) {
  if (!ctx || !started) return;
  if (hidden) void ctx.suspend();
  else ctx.resume().catch(() => {});
}

export function stopMusic() {
  if (loopTimer) clearTimeout(loopTimer);
  loopTimer = null;
  started = false;
}

export function setMusicEnabled(on: boolean) {
  musicOn = on;
  if (ctx && musicGain) musicGain.gain.setTargetAtTime(on ? 0.16 : 0, ctx.currentTime, 0.02);
}

export function setSfxEnabled(on: boolean) {
  sfxOn = on;
  if (ctx && sfxGain) sfxGain.gain.setTargetAtTime(on ? 0.35 : 0, ctx.currentTime, 0.02);
}

export function setMuted(muted: boolean) {
  isMuted = muted;
  const c = getCtx();
  if (!c || !master) return;
  master.gain.setTargetAtTime(muted ? 0 : 0.9, c.currentTime, 0.02);
}

/** Wings clapping: a handful of soft air puffs that speed away, plus a light chirp to keep the 8-bit flavour. */
export function playFlap() {
  const c = getCtx();
  if (!c || !sfxGain) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(380 + Math.random() * 200, t);
  osc.frequency.exponentialRampToValueAtTime(1000, t + 0.1);
  g.gain.setValueAtTime(0.16, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  osc.connect(g);
  g.connect(sfxGain);
  osc.start(t);
  osc.stop(t + 0.16);

  const beat = 0.062 + Math.random() * 0.02;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 900 + Math.random() * 700;
  band.Q.value = 0.8;
  const wings = c.createGain();
  wings.gain.setValueAtTime(0, t);
  for (let i = 0; i < 6; i++) {
    wings.gain.setValueAtTime(0.75 * (1 - i / 6.5), t + i * beat);
    wings.gain.exponentialRampToValueAtTime(0.01, t + (i + 0.85) * beat);
  }
  src.connect(band);
  band.connect(wings);
  wings.connect(sfxGain);
  src.start(t, Math.random() * 0.4);
  src.stop(t + 6 * beat);
}

let noiseBuf: AudioBuffer | null = null;
function noise(c: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

/** "Coo, coo-roo": low, throaty and quiet, from the birds still perched. */
export function playCoo() {
  if (!started) return; // no sound before the first touch
  const c = getCtx();
  if (!c || !sfxGain || c.state !== "running") return;
  const base = 300 + Math.random() * 70;
  let t = c.currentTime + 0.02;
  for (const [dur, bend] of [[0.16, 1.08], [0.3, 1.18], [0.22, 0.94]] as const) {
    const osc = c.createOscillator();
    const g = c.createGain();
    const throat = c.createOscillator();
    const depth = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.linearRampToValueAtTime(base * bend, t + dur * 0.5);
    osc.frequency.linearRampToValueAtTime(base * 0.92, t + dur);
    throat.frequency.value = 27; // the rolling "rrr"
    depth.gain.value = 0.07;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.2, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    throat.connect(depth);
    const trem = c.createGain();
    trem.gain.value = 0.9;
    depth.connect(trem.gain);
    osc.connect(g);
    g.connect(trem);
    trem.connect(sfxGain);
    osc.start(t);
    throat.start(t);
    osc.stop(t + dur + 0.02);
    throat.stop(t + dur + 0.02);
    t += dur + 0.05;
  }
}

export function playFanfare() {
  const c = getCtx();
  if (!c || !sfxGain) return;
  const t = c.currentTime + 0.05;
  const seq = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  seq.forEach((f, i) => note(f, t + i * 0.12, 0.3, "square", 0.3, sfxGain!));
}

/** Fat pigeon took a hit but is still there. */
export function playThud() {
  const c = getCtx();
  if (!c || !sfxGain) return;
  const t = c.currentTime;
  note(160, t, 0.12, "triangle", 0.5, sfxGain);
  note(110, t + 0.05, 0.14, "triangle", 0.45, sfxGain);
}

/** Touched a white dove. */
export function playBuzz() {
  const c = getCtx();
  if (!c || !sfxGain) return;
  const t = c.currentTime;
  note(190, t, 0.14, "sawtooth", 0.25, sfxGain);
  note(140, t + 0.12, 0.2, "sawtooth", 0.25, sfxGain);
}

/** Golden pigeon bonus. */
export function playCoin() {
  const c = getCtx();
  if (!c || !sfxGain) return;
  const t = c.currentTime;
  note(988, t, 0.08, "square", 0.25, sfxGain);
  note(1319, t + 0.08, 0.25, "square", 0.25, sfxGain);
}
