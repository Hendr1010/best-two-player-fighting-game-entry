// Audio: every sound is synthesized with WebAudio, no audio files.
// A short blip, a filtered noise burst and a bell are all the game needs.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!audio.ctx) {
        try { audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio.ctx = null; }
      }
      if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
      return audio.ctx;
    },
    tone(freq, dur, type = 'square', vol = 0.12, slideTo = null) {
      if (audio.muted) return;
      const ctx = audio.ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    },
    noise(dur, vol = 0.18, lowpass = 1200) {
      if (audio.muted) return;
      const ctx = audio.ensure();
      if (!ctx) return;
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
    },
    play(name) {
      if (audio.muted) return;
      if (name === 'hit') { audio.noise(0.09, 0.22, 900); audio.tone(160, 0.12, 'square', 0.14, 60); }
      else if (name === 'block') { audio.tone(320, 0.06, 'square', 0.08, 240); audio.noise(0.05, 0.08, 2400); }
      else if (name === 'swing') { audio.noise(0.07, 0.07, 3200); }
      else if (name === 'jump') { audio.tone(280, 0.14, 'sine', 0.08, 620); }
      else if (name === 'special') { audio.tone(220, 0.3, 'sawtooth', 0.12, 880); audio.noise(0.2, 0.1, 1800); }
      else if (name === 'denied') { audio.tone(140, 0.1, 'square', 0.07, 110); }
      else if (name === 'bell') { audio.tone(880, 0.5, 'sine', 0.14); audio.tone(1320, 0.4, 'sine', 0.07); }
      else if (name === 'ko') { audio.tone(392, 0.25, 'square', 0.12); setTimeout(() => audio.tone(311, 0.25, 'square', 0.12), 220); setTimeout(() => audio.tone(233, 0.6, 'square', 0.12), 440); }
      else if (name === 'select') { audio.tone(660, 0.07, 'sine', 0.1, 990); }
    },
    toggleMute() { audio.muted = !audio.muted; return audio.muted; },
  };
  return audio;
}
