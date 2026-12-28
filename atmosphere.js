// The three islands share a quiet key centre and one audio graph.
(() => {
  let scene, selected = 0;
  const worlds = [
    { // Night Owls. Leaves, a minor third and little pairs of stars.
      wind: 1050, breeze: .026, chord: [.012, .008, .002, 0, .009],
      welcome: [4.8, 8], phrases: [[4, 6], [6, 4.8, 8], [8, 6], [4.8, 4]],
      attack: .036, tail: 3.8, overtone: 3, glint: .0016, step: .28, pause: 7,
    },
    { // Rowing club. Long waves and open fifths.
      wind: 620, breeze: .063, chord: [.015, .011, .006, .005, 0],
      welcome: [3, 4.5], phrases: [[3, 4, 4.5], [5, 4.5, 3], [4, 3.333, 3], [4.5, 5, 6]],
      attack: .055, tail: 4.6, overtone: 2.003, glint: .003, step: .6, pause: 5,
    },
    { // Family. A small music box over a warmer major chord.
      wind: 420, breeze: .012, chord: [.014, .006, 0, .009, 0],
      welcome: [2.5, 3, 4], phrases: [[2.5, 3, 4, 5], [5, 4, 3], [3, 2.5, 3, 4], [4, 5, 3]],
      attack: .013, tail: 2.8, overtone: 2.77, glint: .004, step: .42, pause: 4,
    },
  ];

  function landscape(audio, out) {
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
    function voice(source, pan, gain, destination = out) {
      const position = audio.createStereoPanner(), volume = audio.createGain();
      position.pan.value = pan;
      volume.gain.value = gain;
      source.connect(position).connect(volume).connect(destination);
      return volume.gain;
    }

    // The wind brightens as it rises. Change its colour and level in place.
    const breeze = audio.createGain(), filters = [];
    breeze.gain.value = 0;
    breeze.connect(out);
    for (const [pan, rate, speed] of [[-.68, .91, .081], [.68, 1.03, .117]]) {
      const source = audio.createBufferSource(), wind = audio.createBiquadFilter();
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = rate;
      wind.type = 'bandpass';
      wind.frequency.value = worlds[selected].wind;
      wind.Q.value = .84;
      source.connect(wind);
      drift(wind.frequency, speed, 260);
      drift(voice(wind, pan, 1, breeze), speed, .5);
      filters.push(wind.frequency);
      source.start(0, pan + 1);
    }

    // Crossfade sustained notes without bending their pitches.
    const root = 146.83;
    const chord = [[1, 0, .033], [1.5, -.32, .049], [2.25, .4, .021], [2.5, -.2, .018],
      [2.4, .28, .026]].map(([ratio, pan, speed]) => {
      const note = audio.createOscillator(), level = audio.createGain();
      level.gain.value = 0;
      level.connect(out);
      note.frequency.value = root * ratio;
      drift(voice(note, pan, 1, level), speed, .92);
      note.start();
      return level.gain;
    });

    // The audio clock freezes with the tab. Schedule just one phrase at a time.
    let world, release;
    function chimes(index, at, greeting = false) {
      const { welcome, phrases, attack, tail, overtone, glint, step, pause } = world;
      const pan = Math.random() - .5;
      const bus = audio.createGain(), tones = [];
      bus.connect(out);
      const decay = greeting ? 1.35 : tail;
      for (const ratio of greeting ? welcome : phrases[index]) {
        for (const [partial, level, length] of [[overtone, glint, decay * .27], [1, .018, decay]]) {
          const tone = audio.createOscillator();
          tone.frequency.value = root * ratio * partial;
          const volume = voice(tone, pan, 0, bus);
          volume.setValueAtTime(0, at);
          volume.linearRampToValueAtTime(level, at + attack);
          volume.exponentialRampToValueAtTime(.00001, at + length);
          tone.start(at);
          tone.stop(at + length);
          tones.push(tone);
        }
        at += greeting ? .125 : step * (.92 + Math.random() * .36);
      }
      const last = tones[tones.length - 1];
      last.onended = () => {
        if (scene?.audio !== audio) return;
        const next = (index + 1 + Math.floor(Math.random() * (phrases.length - 1))) % phrases.length;
        chimes(next, audio.currentTime + pause * (1 + Math.random() * 1.6));
      };
      release = () => {
        last.onended = null;
        const now = audio.currentTime;
        bus.gain.setTargetAtTime(0, now, .01);
        for (const tone of tones) tone.stop(now + .07);
      };
    }
    return greeting => {
      if (world === worlds[selected]) return;
      release?.();
      world = worlds[selected];
      const now = audio.currentTime;
      for (const filter of filters) filter.setTargetAtTime(world.wind, now, .4);
      breeze.gain.setTargetAtTime(world.breeze, now, .32);
      chord.forEach((level, i) => level.setTargetAtTime(world.chord[i], now, .24));
      chimes(0, now + (greeting ? .075 : .43), greeting);
    };
  }

  function select(index) {
    if (!Number.isInteger(index) || !worlds[index] || index === selected) return;
    selected = index;
    if (scene?.playing) scene.tune(!document.hidden);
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
        s.tune = landscape(s.audio, s.out);
        document.addEventListener('visibilitychange', visibility);
      }
      clearTimeout(s.cleanup);
      s.playing = true;
      s.tune(false);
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
  window.veyraAmbience = { start, stop, select };
})();
