/**
 * 효과음 관리자: AudioContext 하나를 공유하고 다이얼·렌즈·레일 소리를 합성합니다.
 * 셔터 소리는 사용자가 제공한 MP3를 데이터 문자열로 보관합니다. 이 문자열은 편집하지 마세요.
 */
// Quiet interaction cues; the existing adhesive audio remains independent.
(() => {
  let ctx,
    bus,
    shutterBuffer,
    shutterLoad,
    ready = false;
  const shutterMP3 =
    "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";
  const played = new Map();
  // 브라우저의 소리 재생 제한에 맞춰 첫 입력 시 오디오를 시작합니다.
  function unlock() {
    try {
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) {
          document.dispatchEvent(new Event("web-audio-ready"));
          return;
        }
        ctx = new A();
        bus = ctx.createGain();
        bus.gain.value = 0.65;
        bus.connect(ctx.destination);
        const bytes = Uint8Array.from(atob(shutterMP3), (c) => c.charCodeAt(0));
        shutterLoad = ctx
          .decodeAudioData(bytes.buffer)
          .then((b) => (shutterBuffer = b))
          .catch(() => null);
      }
      const notify = () => {
        if (ctx.state === "running" && !ready) {
          ready = true;
          document.dispatchEvent(new Event("web-audio-ready"));
        }
      };
      if (ctx.state === "suspended")
        ctx
          .resume()
          .then(notify)
          .catch(() => {});
      else notify();
    } catch {}
  }
  document.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  document.addEventListener("keydown", unlock, { capture: true });
  function tone(hz, end, duration, volume, type = "sine", delay = 0) {
    const t = ctx.currentTime + delay,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + duration + 0.015);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }
  function rustle(duration, volume, cutoff) {
    const t = ctx.currentTime,
      b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++)
      d[i] = (Math.random() * 2 - 1) * Math.exp((-i / d.length) * 7);
    const n = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    n.buffer = b;
    f.type = "lowpass";
    f.frequency.value = cutoff;
    g.gain.value = volume;
    n.connect(f);
    f.connect(g);
    g.connect(bus);
    n.start(t);
    n.onended = () => {
      n.disconnect();
      f.disconnect();
      g.disconnect();
    };
  }
  // 렌즈 링의 작은 마찰음을 합성합니다.
  function lensFriction() {
    const duration = 0.105,
      buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate),
      data = buffer.getChannelData(0);
    let grain = 0,
      click = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate,
        noise = Math.random() * 2 - 1;
      grain = grain * 0.78 + noise * 0.22;
      if (Math.random() < 35 / ctx.sampleRate) click = 0.12 + Math.random() * 0.12;
      click *= 0.965;
      const edge = Math.min(1, t / 0.012, (duration - t) / 0.022),
        texture = 0.8 + Math.random() * 0.2;
      data[i] = (grain * 0.6 + noise * 0.03 + noise * click * 0.5) * edge * texture;
    }
    const source = ctx.createBufferSource(),
      high = ctx.createBiquadFilter(),
      low = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = buffer;
    high.type = "highpass";
    high.frequency.value = 220;
    low.type = "lowpass";
    low.frequency.value = 1800;
    gain.gain.value = 0.085;
    source.connect(high);
    high.connect(low);
    low.connect(gain);
    gain.connect(bus);
    source.start();
    source.onended = () => {
      source.disconnect();
      high.disconnect();
      low.disconnect();
      gain.disconnect();
    };
  }
  // 실제 다이얼처럼 짧은 충격음과 걸림음을 합성합니다.
  function dialDetent() {
    const duration = 0.045,
      buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate),
      data = buffer.getChannelData(0),
      pitch = 0.96 + Math.random() * 0.08;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate,
        noise = Math.random() * 2 - 1;
      const strike = Math.exp(-t / 0.0016),
        body = Math.exp(-t / 0.0055),
        latch = t > 0.0045 ? Math.exp(-(t - 0.0045) / 0.0012) : 0;
      data[i] =
        noise * (strike * 0.8 + latch * 0.3) +
        Math.sin(2 * Math.PI * 1850 * pitch * t) * body * 0.16 +
        Math.sin(2 * Math.PI * 480 * pitch * t) * Math.exp(-t / 0.004) * 0.12;
    }
    const source = ctx.createBufferSource(),
      high = ctx.createBiquadFilter(),
      low = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = buffer;
    high.type = "highpass";
    high.frequency.value = 320;
    low.type = "lowpass";
    low.frequency.value = 6500;
    gain.gain.value = 0.85;
    source.connect(high);
    high.connect(low);
    low.connect(gain);
    gain.connect(bus);
    source.start();
    source.onended = () => {
      source.disconnect();
      high.disconnect();
      low.disconnect();
      gain.disconnect();
    };
  }
  function playShutter() {
    const start = () => {
      if (!shutterBuffer || document.hidden || ctx.state !== "running") return;
      const source = ctx.createBufferSource();
      source.buffer = shutterBuffer;
      source.connect(bus);
      source.start();
      source.onended = () => source.disconnect();
    };
    if (shutterBuffer) start();
    else shutterLoad?.then(start);
  }
  // 너무 잦은 같은 소리는 제한한 뒤 해당 효과음을 재생합니다.
  function play(name, strength = 1) {
    if (document.hidden) return;
    if (!ctx || ctx.state !== "running") {
      unlock();
      return;
    }
    const now = performance.now(),
      gap = name === "dial" || name === "lens-ring" ? 90 : name === "impact" ? 180 : 120;
    if (now - (played.get(name) || -1000) < gap) return;
    played.set(name, now);
    strength = Math.min(1, Math.max(0.15, strength));
    switch (name) {
      case "shutter":
        playShutter();
        break;
      case "fall":
        rustle(0.75, 0.3, 1100);
        tone(230, 65, 0.65, 0.16);
        break;
      case "magnifier":
        tone(760, 1060, 0.12, 0.19, "sine");
        break;
      case "pointer":
        tone(500, 340, 0.075, 0.2, "triangle");
        break;
      case "flashlight-on":
        rustle(0.09, 0.45, 3800);
        tone(380, 650, 0.13, 0.17);
        break;
      case "flashlight-off":
        rustle(0.07, 0.35, 2600);
        tone(460, 210, 0.09, 0.16);
        break;
      case "light-on":
        rustle(0.09, 0.45, 3200);
        tone(420, 720, 0.13, 0.17);
        break;
      case "light-off":
        rustle(0.09, 0.4, 2100);
        tone(370, 150, 0.12, 0.19);
        break;
      case "grab":
        rustle(0.06, 0.22, 1600);
        break;
      case "landing":
        tone(100, 38, 0.2, 0.55, "sine");
        rustle(0.17, 0.3, 650);
        break;
      case "impact":
        tone(160, 70, 0.1, 0.38 * strength, "triangle");
        break;
      case "tool":
        tone(610, 330, 0.065, 0.12, "triangle");
        break;
      case "switch":
        rustle(0.065, 0.2, 2300);
        tone(270, 150, 0.05, 0.1, "triangle");
        break;
      case "tab":
        tone(420, 560, 0.11, 0.09);
        break;
      case "detail":
        tone(620, 740, 0.1, 0.075);
        tone(900, 900, 0.09, 0.04, "sine", 0.05);
        break;
      case "lens-ring":
        lensFriction();
        break;
      case "dial":
        dialDetent();
        break;
      case "close":
        tone(380, 260, 0.06, 0.07);
        break;
    }
  }
  let railVoice = null,
    railStopTimer = 0;
  // 이동 속도에 따라 연속 레일 마찰음을 조절하고 정지 시 음원을 해제합니다.
  function rail(speed = 0) {
    if (!ctx || ctx.state !== "running") return;
    speed = Math.min(20, Math.max(0, Math.abs(speed)));
    if (speed > 0.01 && railStopTimer) {
      clearTimeout(railStopTimer);
      railStopTimer = 0;
    }
    if (speed <= 0.01 && railVoice && !railStopTimer) {
      const voice = railVoice;
      railStopTimer = setTimeout(() => {
        voice.motor.stop();
        voice.noise.stop();
        voice.motor.disconnect();
        voice.noise.disconnect();
        voice.filter.disconnect();
        voice.motorGain.disconnect();
        voice.noiseGain.disconnect();
        voice.output.disconnect();
        if (railVoice === voice) railVoice = null;
        railStopTimer = 0;
      }, 500);
    }
    if (!railVoice && speed > 0.01) {
      const motor = ctx.createOscillator(),
        noise = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        motorGain = ctx.createGain(),
        noiseGain = ctx.createGain(),
        output = ctx.createGain(),
        buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
        data = buffer.getChannelData(0);
      let smooth = 0,
        grain = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / ctx.sampleRate,
          n = Math.random() * 2 - 1;
        smooth = smooth * 0.94 + n * 0.06;
        grain = grain * 0.68 + n * 0.32;
        const rolling =
            0.76 + 0.13 * Math.sin(2 * Math.PI * 11 * t) + 0.07 * Math.sin(2 * Math.PI * 27 * t),
          seam = 0.035 * Math.exp(-Math.pow(Math.sin(Math.PI * 7 * t) / 0.12, 2));
        data[i] = (smooth * 0.8 + grain * 0.16) * rolling + n * seam;
      }
      motor.type = "triangle";
      motorGain.gain.value = 0.12;
      noise.buffer = buffer;
      noise.loop = true;
      filter.type = "bandpass";
      filter.Q.value = 0.35;
      noiseGain.gain.value = 1.05;
      output.gain.value = 0;
      motor.connect(motorGain);
      motorGain.connect(output);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(output);
      output.connect(bus);
      motor.start();
      noise.start();
      railVoice = { motor, noise, filter, motorGain, noiseGain, output };
    }
    if (!railVoice) return;
    const t = ctx.currentTime;
    railVoice.motor.frequency.setTargetAtTime(65 + speed * 7, t, 0.12);
    railVoice.filter.frequency.setTargetAtTime(650 + speed * 48, t, 0.12);
    railVoice.noise.playbackRate.setTargetAtTime(0.7 + speed * 0.045, t, 0.12);
    railVoice.output.gain.setTargetAtTime(
      speed > 0.01 ? 0.065 + Math.min(speed, 10) * 0.006 : 0,
      t,
      0.08,
    );
  }
  window.webSound = {
    play,
    unlock,
    rail,
    get ready() {
      return ready;
    },
    get state() {
      return ctx?.state || "uninitialized";
    },
  };
  document.addEventListener("click", (e) => {
    if (e.target.closest(".setup-tabs button,.step-navigation button,.reset")) play("tool");
    else if (e.target.closest(".part-close")) play("close");
  });
  document.addEventListener("input", (e) => {
    if (e.target.matches(".dial-control input")) play("dial");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && ctx) ctx.suspend().catch(() => {});
    else if (!document.hidden) unlock();
  });
  // Try autoplay immediately so allowed browsers have audio ready before the fall.
  unlock();
})();
