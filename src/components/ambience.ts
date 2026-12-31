// The stereo ambience and local interaction sounds share a single depth filter.
// AudioContext is constructed only from the user's speaker button gesture.
export function current(
  volume: number,
  getDepth: () => number,
  getWhaleX: () => number,
  reef?: { podX: number; podRange: number; shadow: number },
) {
  const ctx = new AudioContext();
  void ctx.resume().catch(() => {});
  const master = ctx.createGain(),
    water = ctx.createBiquadFilter(),
    bed = ctx.createGain();
  const sea = ctx.createGain(),
    creatures = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -12;
  compressor.ratio.value = 4;
  master.gain.value = volume;
  creatures.connect(compressor);
  sea.connect(water);
  let busy = 0,
    animalOn = true,
    activeVoice: AudioBufferSourceNode | undefined;
  function priority(now: number, force: boolean) {
    if (!animalOn || (!force && busy > now)) return false;
    if (force && busy > now) activeVoice?.stop?.(now + 0.036);
    return true;
  }
  water.type = "lowpass";
  water.Q.value = 0.2;
  bed.gain.value = 0;
  bed.connect(sea);
  water.connect(compressor).connect(master).connect(ctx.destination);
  const rate = ctx.sampleRate;
  const noise = ctx.createBuffer(2, rate * 4, rate);
  for (let c = 0; c < 2; c++) {
    const d = noise.getChannelData(c);
    let v = 0;
    for (let i = 0; i < d.length; i++)
      d[i] = v = 0.971 * v + 0.081 * (Math.random() - 0.5);
  }
  const undertow = ctx.createBufferSource(),
    lo = ctx.createBiquadFilter(),
    wash = ctx.createGain();
  undertow.buffer = noise;
  undertow.loop = true;
  lo.type = "bandpass";
  lo.frequency.value = 196;
  lo.Q.value = 0.52;
  wash.gain.value = 0.15;
  undertow.connect(lo).connect(wash).connect(sea);
  undertow.start();
  const source = ctx.createBufferSource();
  let closed = false;
  const abort = new AbortController();
  const track = window.reefAssets?.["audio/reef.mp3"] ?? "./audio/reef.mp3";
  void fetch(track, { signal: abort.signal })
    .then((r) => r.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      if (closed) return;
      source.buffer = buffer;
      source.loop = true;
      source.connect(bed);
      source.start();
      bed.gain.setTargetAtTime(1.12, ctx.currentTime, 0.46);
    })
    .catch(() => {
      if (!closed) wash.gain.setTargetAtTime(0.54, ctx.currentTime, 0.45);
    });
  // The pod shares the volume control with the reef. A separate filter keeps
  // the high whistles audible when the currents are low-passed at depth.
  let calls: AudioBuffer | undefined,
    nextCall = 2.36,
    cycle = 0;
  const pod = ctx.createStereoPanner(),
    callLevel = ctx.createGain(),
    callFilter = ctx.createBiquadFilter();
  callFilter.type = "lowpass";
  callFilter.frequency.value = 10800;
  callLevel.gain.value = 0.36;
  pod.connect(callFilter).connect(callLevel).connect(creatures);
  void fetch(window.reefAssets?.["audio/pod.mp3"] ?? "./audio/pod.mp3", {
    signal: abort.signal,
  })
    .then((r) => r.arrayBuffer())
    .then((b) => ctx.decodeAudioData(b))
    .then((b) => {
      if (!closed) calls = b;
    })
    .catch(() => {});
  function passingPod(now: number, d: number, force = false) {
    if (!calls) return;
    const pos = Math.max(
      -0.94,
      Math.min(0.94, ((reef?.podX ?? 0.5) - 0.5) * 1.75),
    );
    const distance = Math.max(0.68, reef?.podRange ?? 1);
    pod.pan.setTargetAtTime(pos, now, 0.18);
    callLevel.gain.setTargetAtTime(
      ((0.94 - 0.41 * Math.abs(pos)) * (1 - 0.5 * d)) / distance,
      now,
      0.36,
    );
    callFilter.frequency.setTargetAtTime(12100 - 5800 * d, now, 0.63);
    if (
      !force &&
      (now < nextCall || d > 0.91 || distance > 2 || (reef?.shadow ?? 0) > 0.18)
    )
      return;
    if (!priority(now, force)) return;
    const call = ctx.createBufferSource();
    call.buffer = calls;
    call.playbackRate.value = [0.96, 1.028, 0.99, 1.043][cycle % 4];
    call.connect(pod);
    activeVoice = call;
    const duration = force ? 3.5 : 4.9;
    busy = now + duration + 0.53;
    call.start(now, cycle % 2 === 1 ? 3.25 : 0, duration);
    nextCall = now + 17 + Math.random() * 9;
    cycle++;
  }
  // The position comes from the active renderer. Allow for a distant call if
  // motion is paused, and let the full answer trail behind the passing whale.
  const whale = ctx.createStereoPanner();
  const songLevel = ctx.createGain();
  const songFilter = ctx.createBiquadFilter();
  songFilter.type = "lowpass";
  songFilter.Q.value = 0.38;
  whale.connect(songFilter).connect(songLevel).connect(creatures);
  let song: AudioBuffer | undefined,
    earliest = 0.85,
    latest = 5.2,
    songCount = 0;
  void fetch(window.reefAssets?.["audio/whale.mp3"] ?? "./audio/whale.mp3", {
    signal: abort.signal,
  })
    .then((r) => r.arrayBuffer())
    .then((b) => ctx.decodeAudioData(b))
    .then((b) => {
      if (!closed) song = b;
    })
    .catch(() => {});
  function passingWhale(now: number, d: number, force = false) {
    if (!song) return;
    const x = getWhaleX(),
      distance = Math.min(1, Math.abs(x - 0.5) * 1.55);
    whale.pan.setTargetAtTime(
      Math.max(-0.46, Math.min(0.46, (x - 0.5) * 0.85)),
      now,
      0.36,
    );
    songLevel.gain.setTargetAtTime(
      (0.56 - 0.29 * distance) * (1 + 0.13 * d),
      now,
      0.55,
    );
    songFilter.frequency.setTargetAtTime(
      4550 - distance * 1920 - d * 680,
      now,
      0.36,
    );
    if (!force && (now < earliest || (now < latest && (x < -0.04 || x > 1.04))))
      return;
    if (!priority(now, force)) return;
    const voice = ctx.createBufferSource();
    voice.buffer = song;
    voice.playbackRate.value = [0.95, 1.019, 0.91, 0.995][songCount % 4];
    voice.connect(whale);
    // A single reply and a full phrase alternate with quiet passes.
    const offset = songCount % 3 === 1 ? 3.02 : 0;
    const duration = force ? 3.45 : Math.min(9.5, 10 - offset);
    activeVoice = voice;
    busy = now + duration + 1;
    voice.start(now, offset, duration);
    earliest = now + (songCount % 2 ? 25 : 16);
    latest = earliest + 11;
    songCount++;
  }
  function plip(at: number, hz: number, amount: number, pan: number) {
    const osc = ctx.createOscillator(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner();
    p.pan.value = pan;
    const decay = 0.067 + Math.random() * 0.074;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(hz * 1.34, at + decay * 0.7);
    g.gain.setValueAtTime(0.00001, at);
    g.gain.exponentialRampToValueAtTime(amount, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.00001, at + decay);
    osc.connect(g).connect(p).connect(water);
    osc.start(at);
    osc.stop(at + decay + 0.01);
  }
  function splash(
    x: number,
    kind: "crab" | "pearl" | "water" | "ink" | "chest" | "wake" | "bubble",
  ) {
    if (closed || document.hidden) return;
    const pan = Math.max(-1, Math.min(1, 2 * x - 1)) * 0.78;
    const t = ctx.currentTime;
    if (kind === "bubble") {
      plip(t, 590 + Math.random() * 450, 0.156, pan);
      return;
    }
    if (kind === "crab" || kind === "ink" || kind === "wake") {
      if (!animalOn) return;
    }
    const live = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner();
    live.buffer = noise;
    filter.type = "bandpass";
    p.pan.value = pan;
    filter.frequency.setValueAtTime(
      kind === "ink" ? 365 : kind === "crab" ? 1290 : 570,
      t,
    );
    filter.frequency.exponentialRampToValueAtTime(135, t + 0.46);
    filter.Q.value = 0.57;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(
      kind === "ink" ? 1.16 : kind === "crab" ? 0.98 : 0.5,
      t + 0.075,
    );
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    live.connect(filter).connect(g).connect(p).connect(water);
    live.start(t, Math.random() * 2, 0.82);
    if (kind === "wake" || kind === "chest" || kind === "pearl") {
      const wood = kind === "chest",
        swim = kind === "wake",
        n = wood ? 14 : swim ? 1 : 3;
      const len = wood ? 0.095 : swim ? 1.48 : 0.033;
      for (let i = 0; i < n; i++) {
        const a = t + i * (wood ? 0.068 : 0.039);
        const s = ctx.createBufferSource(),
          f = ctx.createBiquadFilter(),
          amp = ctx.createGain();
        s.buffer = noise;
        f.type = "bandpass";
        f.frequency.value = swim ? 114 : wood ? 314 - 10 * i : 1830 - i * 460;
        f.Q.value = swim ? 0.52 : wood ? 14 : 7;
        amp.gain.setValueAtTime(0.001, a);
        amp.gain.linearRampToValueAtTime(
          swim ? 1.3 : wood ? 0.69 : 0.91,
          a + len * 0.23,
        );
        amp.gain.exponentialRampToValueAtTime(0.0001, a + len);
        s.connect(f).connect(amp).connect(p);
        s.start(a, 0.29 + Math.random(), len);
      }
      if (swim) return;
    }
    const count = kind === "crab" ? 2 : kind === "pearl" ? 4 : 3;
    for (let j = 0; j < count; j++)
      plip(
        t + j * 0.073 + 0.028 * Math.random(),
        (kind === "crab" ? 246 : 370) + Math.random() * 660,
        0.045 + Math.random() * 0.045,
        pan,
      );
    if (kind === "pearl") plip(t + 0.29, 1540, 0.052, pan);
  }
  let lastDepth = getDepth();
  const tune = () => {
    if (closed || document.hidden) return;
    const now = ctx.currentTime,
      dive = getDepth(),
      d = dive / 7;
    passingWhale(now, d);
    passingPod(now, d);
    water.frequency.setTargetAtTime(6500 * Math.pow(0.115, d), now, 0.33);
    source.playbackRate.setTargetAtTime(1.015 - 0.235 * d, now, 0.62);
    lo.frequency.setTargetAtTime(
      197 - 89 * d + 42 * Math.sin(now * 0.38),
      now,
      0.44,
    );
    if (source.buffer)
      wash.gain.setTargetAtTime(
        0.125 +
          0.18 * (reef?.shadow ?? 0) +
          0.08 * d +
          0.035 * Math.sin(now * 0.43) +
          Math.min(0.64, Math.abs(dive - lastDepth) * 0.87),
        now,
        0.16,
      );
    if (Math.abs(dive - lastDepth) > 0.16)
      plip(now, 234 + Math.random() * 560, 0.044, Math.sin(now) * 0.62);
    lastDepth = dive;
  };
  tune();
  const timer = window.setInterval(tune, 180);
  const visibility = () => {
    if (!closed)
      void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  };
  document.addEventListener("visibilitychange", visibility);
  return {
    splash,
    mix: (ambient: boolean, animals: boolean) => {
      animalOn = animals;
      sea.gain.setTargetAtTime(ambient ? 1 : 0, ctx.currentTime, 0.08);
      creatures.gain.setTargetAtTime(animals ? 1 : 0, ctx.currentTime, 0.08);
    },
    call: (kind: string) => {
      if (document.hidden || closed) return;
      const now = ctx.currentTime,
        d = getDepth() / 7;
      if (kind === "bottlenose-dolphin") passingPod(now, d, true);
      else if (kind === "humpback-whale") passingWhale(now, d, true);
    },
    level: (v: number) => master.gain.setTargetAtTime(v, ctx.currentTime, 0.05),
    close: () => {
      closed = true;
      abort.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
      window.setTimeout(() => void ctx.close(), 145);
    },
  };
}
