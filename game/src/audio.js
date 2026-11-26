// Every sound the game makes, synthesised with one WebAudio oscillator
// each, so the game ships no audio files and makes no network request.
// The helper owns one AudioContext, created lazily on the first user gesture
// (browsers refuse to start audio before one), and a single mute flag.

export function makeAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  // One short tone: `freq` in Hz, `seconds` long, `type` the oscillator
  // shape, `gain` how loud. A second tone an octave up may follow it.
  function tone(freq, seconds, type, gain, when = 0, slideTo = null) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() {
      ensure();
    },
    click() {
      tone(660, 0.07, 'square', 0.05);
    },
    ring() {
      // A bright two-note chime for flying through a ring.
      tone(880, 0.12, 'sine', 0.12);
      tone(1318, 0.22, 'sine', 0.1, 0.09);
    },
    crash() {
      // A low thud that falls away, for hitting the sea.
      tone(160, 0.5, 'sawtooth', 0.16, 0, 42);
    },
    warn() {
      // Two short beeps when the altimeter nears the sea.
      tone(520, 0.09, 'square', 0.06);
      tone(520, 0.09, 'square', 0.06, 0.14);
    },
    win() {
      // A rising arpeggio for finishing the mission.
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.1, i * 0.11));
    },
    lose() {
      // A falling line for running out of time or lives.
      [392, 330, 262].forEach((freq, i) => tone(freq, 0.28, 'triangle', 0.09, i * 0.16));
    },
  };
}
