// A quiet shoreline, generated locally after the listener opts in.
(() => {
  let scene;

  function shore(audio, out) {
    const noise = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    function drift(param, speed, depth) {
      const wave = audio.createOscillator(), amount = audio.createGain();
      wave.frequency.value = speed;
      amount.gain.value = depth;
      wave.connect(amount).connect(param);
      wave.start();
    }
    function voice(source, pan, gain) {
      const position = audio.createStereoPanner(), volume = audio.createGain();
      position.pan.value = pan;
      volume.gain.value = gain;
      source.connect(position).connect(volume).connect(out);
      return volume.gain;
    }

    // Two independent swells. The wind brightens as it rises.
    for (const [pan, rate, speed] of [[-.68, .91, .081], [.68, 1.03, .117]]) {
      const source = audio.createBufferSource(), wind = audio.createBiquadFilter();
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = rate;
      wind.type = 'bandpass';
      wind.frequency.value = 620;
      wind.Q.value = .84;
      source.connect(wind);
      drift(wind.frequency, speed, 260);
      drift(voice(wind, pan, .063), speed, .032);
      source.start(0, pan + 1);
    }

    // Slow, independently swelling overtones of D. No beat or fixed loop.
    const root = 146.83;
    for (const [ratio, pan, speed, level] of [[1, 0, .033, .015], [1.5, -.32, .049, .011],
      [2.25, .4, .021, .006], [2.5, -.2, .018, .005]]) {
      const note = audio.createOscillator();
      note.frequency.value = root * ratio;
      drift(voice(note, pan, level), speed, level * .92);
      note.start();
    }

    // The audio clock freezes with the tab. Only one phrase is scheduled at a time.
    const phrases = [[3, 4, 4.5], [5, 4.5, 3], [4, 3.333, 3], [4.5, 5, 6]];
    function chimes(index, at) {
      const pan = Math.random() - .5;
      let last;
      for (const ratio of phrases[index]) {
        for (const [partial, level, tail] of [[2.003, .003, 1.3], [1, .018, 4.6]]) {
          const tone = audio.createOscillator();
          tone.frequency.value = root * ratio * partial;
          const volume = voice(tone, pan, 0);
          volume.setValueAtTime(0, at);
          volume.linearRampToValueAtTime(level, at + .055);
          volume.exponentialRampToValueAtTime(.00001, at + tail);
          tone.start(at);
          tone.stop(at + tail);
          last = tone;
        }
        at += .48 + Math.random() * .7;
      }
      last.onended = () => {
        if (scene?.audio !== audio) return;
        const next = (index + 1 + Math.floor(Math.random() * (phrases.length - 1))) % phrases.length;
        chimes(next, audio.currentTime + 5 + Math.random() * 11);
      };
    }
    chimes(0, audio.currentTime + .43);
  }

  function close(s) {
    if (s !== scene) return;
    scene = undefined;
    clearTimeout(s.cleanup);
    document.removeEventListener('visibilitychange', visibility);
    s.audio.close().catch(() => {});
  }
  async function sync(s) {
    if (document.hidden) return s.audio.suspend();
    await s.audio.resume();
    if (scene === s && s.playing && !document.hidden) {
      s.out.gain.setTargetAtTime(.8, s.audio.currentTime, .19);
    }
  }
  function visibility() {
    const s = scene;
    if (!s.playing) return close(s);
    sync(s).catch(() => close(s));
  }
  async function start() {
    let s = scene;
    try {
      if (!s) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        s = scene = { audio: new Audio(), playing: true };
        s.out = s.audio.createGain();
        s.out.gain.value = 0;
        s.out.connect(s.audio.destination);
        shore(s.audio, s.out);
        document.addEventListener('visibilitychange', visibility);
      }
      clearTimeout(s.cleanup);
      s.playing = true;
      await sync(s);
    } catch (error) {
      if (!s) throw error;
      if (scene !== s || !s.playing) return;
      close(s);
      throw error;
    }
  }
  function stop() {
    const s = scene;
    if (!s?.playing) return;
    s.playing = false;
    if (s.audio.state !== 'running' || document.hidden) return close(s);
    s.out.gain.setTargetAtTime(0, s.audio.currentTime, .022);
    s.cleanup = setTimeout(() => close(s), 200);
  }
  window.veyraAmbience = { start, stop };
})();
