// WORD TWIST — tiny sounds, made with the Web Audio API.
// No audio files: every blip is an oscillator, so the game stays one
// self-contained folder with nothing to download.
let ctx = null;
let enabled = true;

/** Turn sounds on or off (the speaker button in the header). */
export function setSoundOn(on) {
  enabled = on;
}

function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

// One short note: frequency, when it starts, how long it lasts.
function note(freq, at, dur, type = "sine", vol = 0.12) {
  const ac = audioContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ac.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(vol, ac.currentTime + at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

function play(notes) {
  if (!enabled) return;
  try {
    for (const [freq, at, dur, type, vol] of notes) note(freq, at, dur, type, vol);
  } catch {
    // No audio device, or the browser blocked it: the game plays silent.
  }
}

/** A soft click for keys and buttons. */
export function sfxClick() {
  play([[660, 0, 0.06, "triangle", 0.06]]);
}

/** A happy two-note rise for an accepted word. */
export function sfxGood() {
  play([
    [523, 0, 0.09, "sine", 0.12],
    [784, 0.08, 0.14, "sine", 0.12],
  ]);
}

/** A low buzz for a rejected word. */
export function sfxBad() {
  play([[160, 0, 0.16, "sawtooth", 0.05]]);
}

/** A little fanfare for a solved puzzle. */
export function sfxWin() {
  play([
    [523, 0, 0.12, "triangle", 0.12],
    [659, 0.1, 0.12, "triangle", 0.12],
    [784, 0.2, 0.12, "triangle", 0.12],
    [1047, 0.3, 0.25, "triangle", 0.14],
  ]);
}

/** A quick whoosh for a FLIP or a SWAP landing. */
export function sfxTwist() {
  play([
    [392, 0, 0.07, "triangle", 0.1],
    [587, 0.06, 0.1, "triangle", 0.1],
  ]);
}
