/**
 * 스티커를 당기는 속도에 맞춰 접착 테이프 소리를 만드는 모듈입니다.
 */
// Layered adhesive crackle and a separate final-release transient.
(() => {
  let ctx, bus, source, gain, filter, timer;
  function texture(seconds, release = false) {
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate),
      a = b.getChannelData(0);
    let smooth = 0,
      body = 0,
      grain = 0,
      rustle = 0.6;
    for (let i = 0; i < a.length; i++) {
      const t = i / ctx.sampleRate,
        n = Math.random() * 2 - 1;
      smooth = 0.65 * smooth + 0.35 * n;
      body = 0.97 * body + 0.03 * n;
      if (Math.random() < 0.0007) grain = 0.12 + Math.random() * 0.22;
      grain *= 0.996;
      rustle += (Math.random() - 0.5) * 0.009;
      rustle = Math.max(0.3, Math.min(0.85, rustle));
      const friction = (smooth - body) * rustle * 0.5;
      const adhesive = (n - smooth) * grain;
      const envelope = release ? Math.exp(-t * 24) * (1 - Math.exp(-t * 350)) : 1;
      a[i] = (friction + adhesive) * envelope;
    }
    return b;
  }
  // 테이프 소리용 오디오와 필터를 준비합니다.
  function init() {
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        bus = ctx.createDynamicsCompressor();
        bus.threshold.value = -15;
        bus.ratio.value = 3;
        const volume = ctx.createGain();
        volume.gain.value = 0.5;
        bus.connect(volume);
        volume.connect(ctx.destination);
        source = ctx.createBufferSource();
        source.buffer = texture(7);
        source.loop = true;
        filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.value = 550;
        gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(filter);
        const soften = ctx.createBiquadFilter();
        soften.type = "lowpass";
        soften.frequency.value = 6500;
        filter.connect(soften);
        soften.connect(gain);
        gain.connect(bus);
        source.start();
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    } catch {}
  }
  function stop() {
    clearTimeout(timer);
    if (gain) {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
    }
  }
  function finish() {
    init();
    if (!ctx) return;
    stop();
    const time = ctx.currentTime;
    const snap = ctx.createBufferSource(),
      snapGain = ctx.createGain(),
      tone = ctx.createBiquadFilter();
    snap.buffer = texture(0.32, true);
    tone.type = "lowpass";
    tone.frequency.value = 5800;
    snapGain.gain.value = 0.48;
    snap.connect(tone);
    tone.connect(snapGain);
    snapGain.connect(bus);
    snap.start(time);
    snap.onended = () => {
      snap.disconnect();
      tone.disconnect();
      snapGain.disconnect();
    };
    const pop = ctx.createOscillator(),
      pg = ctx.createGain();
    pop.type = "triangle";
    pop.frequency.setValueAtTime(210, time);
    pop.frequency.exponentialRampToValueAtTime(65, time + 0.08);
    pg.gain.setValueAtTime(0.025, time);
    pg.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    pop.connect(pg);
    pg.connect(bus);
    pop.start(time);
    pop.stop(time + 0.11);
    pop.onended = () => {
      pop.disconnect();
      pg.disconnect();
    };
  }
  window.tapeSound = {
    init,
    stop,
    finish,
    pull(speed) {
      if (!ctx || !gain) return;
      clearTimeout(timer);
      const strength = Math.min(1, Math.max(0, speed));
      gain.gain.setTargetAtTime(0.12 + strength * 0.14, ctx.currentTime, 0.012);
      filter.frequency.setTargetAtTime(1100 + strength * 1400, ctx.currentTime, 0.03);
      source.playbackRate.setTargetAtTime(1 + strength * 0.5, ctx.currentTime, 0.025);
      timer = setTimeout(stop, 100);
    },
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
})();
