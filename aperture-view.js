/**
 * 3번 탭의 렌즈 시점 조리개. 원본 SVG는 토글 아이콘으로 사용합니다.
 * 화면의 날은 Canvas로 직접 그려 조리개 반지름을 연속적으로 바꿉니다.
 */
window.createApertureView = ({ stage, lab, getAperture }) => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const button = document.createElement("button");
  button.className = "aperture-view-trigger";
  button.type = "button";
  button.hidden = true;
  button.setAttribute("aria-label", "조리개 화면 모드 켜기");
  button.setAttribute("aria-pressed", "false");
  button.innerHTML = '<img src="./images/ring.svg" alt="" aria-hidden="true">';
  document.body.append(button);
  const canvas = document.createElement("canvas");
  canvas.className = "aperture-view-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = true;
  stage.append(canvas);
  const controls = lab.querySelector(".lens-lab-controls");
  if (controls) stage.append(controls);
  const context = canvas.getContext("2d", { alpha: true });
  const state = {
    enabled: false,
    active: false,
    f: getAperture(),
    displayedF: getAperture(),
    radius: 0,
  };
  let width = 0,
    height = 0,
    offsetTop = 0,
    ratio = 1,
    frame = 0,
    last = 0,
    current = Math.log(state.f),
    target = current,
    velocity = 0;
  // 매 프레임 난수를 만들지 않고, 고정된 미세한 금속 결을 재사용합니다.
  const grain = document.createElement("canvas");
  grain.width = grain.height = 192;
  const g = grain.getContext("2d"),
    pixels = g.createImageData(192, 192);
  let seed = 437;
  for (let y = 0; y < 192; y++)
    for (let x = 0; x < 192; x++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const i = (y * 192 + x) * 4;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = seed >>> 24 > 128 ? 255 : 0;
      pixels.data[i + 3] = y % 3 === 0 ? 7 : 3;
    }
  g.putImageData(pixels, 0, 0);
  const texture = context.createPattern(grain, "repeat");
  function point(radius, angle, cx, cy) {
    return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
  }
  function draw() {
    if (!width || !height) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const cx = width / 2,
      cy = offsetTop + (height - offsetTop) * 0.36,
      maximumRadius = Math.min(width * 0.43, (height - offsetTop) * 0.58),
      outer = Math.max(
        Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) * 1.12,
        maximumRadius * (2.8 / 1.2) * 1.15,
      );
    const f = Math.exp(current),
      radius = maximumRadius * (2.8 / f),
      count = 9,
      step = (Math.PI * 2) / count;
    const rotation = -Math.PI / 2 + 0.12 * Math.log(f / 2.8);
    // f/2부터 조일수록 날 전체가 반투명해져 가려진 과녁도 비칩니다.
    // 완성된 Canvas 레이어의 불투명도를 조절해 겹친 날·바탕의 농도가 달라지지 않습니다.
    const fade = Math.max(0, Math.min(1, Math.log(f / 2) / Math.log(5.6 / 2)));
    const smoothFade = fade * fade * (3 - 2 * fade);
    state.bladeOpacity = 1 - 0.58 * smoothFade;
    canvas.style.opacity = state.bladeOpacity;
    state.displayedF = f;
    state.radius = radius;
    const seam = Array.from({ length: count }, (_, i) => {
      const angle = rotation + i * step;
      return {
        angle,
        inner: point(radius, angle, cx, cy),
        c1: point(radius + (outer - radius) * 0.38, angle + 0.2, cx, cy),
        c2: point(outer * 0.9, angle + 0.83, cx, cy),
        outer: point(outer, angle + 1.02, cx, cy),
      };
    });
    const hole = new Path2D();
    hole.moveTo(seam[0].inner.x, seam[0].inner.y);
    for (let i = 0; i < count; i++) {
      const next = seam[(i + 1) % count],
        middle = point(radius * 1.02, seam[i].angle + step / 2, cx, cy);
      hole.quadraticCurveTo(middle.x, middle.y, next.inner.x, next.inner.y);
    }
    hole.closePath();
    // 구멍은 투명합니다: 과녁·그리드는 구멍을 통해 보이고 금속 날 아래에서는 가려집니다.
    const backing = new Path2D();
    backing.rect(0, 0, width, height);
    backing.addPath(hole);
    context.fillStyle = "#101214";
    context.fill(backing, "evenodd");
    for (let i = 0; i < count; i++) {
      const a = seam[i],
        b = seam[(i + 1) % count],
        endAngle = a.angle + 1.02 + step;
      const blade = new Path2D();
      blade.moveTo(a.inner.x, a.inner.y);
      blade.bezierCurveTo(a.c1.x, a.c1.y, a.c2.x, a.c2.y, a.outer.x, a.outer.y);
      blade.arc(cx, cy, outer, a.angle + 1.02, endAngle);
      blade.bezierCurveTo(b.c2.x, b.c2.y, b.c1.x, b.c1.y, b.inner.x, b.inner.y);
      const mid = point(radius * 1.02, a.angle + step / 2, cx, cy);
      blade.quadraticCurveTo(mid.x, mid.y, a.inner.x, a.inner.y);
      blade.closePath();
      const light = point(outer * 0.55, a.angle + 0.6, cx, cy),
        dark = point(outer * 0.55, a.angle + step + 1.5, cx, cy);
      const metal = context.createLinearGradient(light.x, light.y, dark.x, dark.y);
      metal.addColorStop(0, "#343638");
      metal.addColorStop(0.28, "#252729");
      metal.addColorStop(0.7, "#181a1c");
      metal.addColorStop(1, "#0d1012");
      context.fillStyle = metal;
      context.fill(blade);
      context.save();
      context.clip(blade);
      context.fillStyle = texture;
      context.fillRect(0, 0, width, height);
      context.restore();
    }
    // 날 사이의 틈은 얇은 하이라이트와 접촉 그림자로 표현합니다.
    for (const a of seam) {
      context.beginPath();
      context.moveTo(a.inner.x, a.inner.y);
      context.bezierCurveTo(a.c1.x, a.c1.y, a.c2.x, a.c2.y, a.outer.x, a.outer.y);
      context.strokeStyle = "rgba(0,0,0,.65)";
      context.lineWidth = 2;
      context.stroke();
      context.strokeStyle = "rgba(190,190,187,.26)";
      context.lineWidth = 0.7;
      context.stroke();
    }
    context.strokeStyle = "rgba(180,183,180,.28)";
    context.lineWidth = 0.8;
    context.stroke(hole);
  }
  // 임계 감쇠를 사용해 빠르게 값을 바꿔도 속도가 끊기지 않게 합니다.
  function tick(time) {
    frame = 0;
    if (!state.active) return;
    const dt = Math.min(0.04, Math.max(0.001, (time - last) / 1000));
    last = time;
    const omega = 17,
      change = current - target,
      temp = (velocity + omega * change) * dt,
      decay = Math.exp(-omega * dt);
    current = target + (change + temp) * decay;
    velocity = (velocity - omega * temp) * decay;
    if (Math.abs(current - target) < 0.00005 && Math.abs(velocity) < 0.0005) {
      current = target;
      velocity = 0;
    }
    draw();
    if (current !== target || velocity !== 0) frame = requestAnimationFrame(tick);
  }
  function animate() {
    if (!state.active) return;
    if (reduced.matches) {
      current = target;
      velocity = 0;
      draw();
      return;
    }
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function resize() {
    width = stage.clientWidth;
    // 날이 네비게이션 뒤까지 이어져 글라스 배경으로 실제 합성되게 합니다.
    offsetTop = Math.max(0, stage.getBoundingClientRect().top);
    height = stage.clientHeight + offsetTop;
    canvas.style.top = -offsetTop + "px";
    canvas.style.height = height + "px";
    ratio = Math.max(0.1, Math.min(window.devicePixelRatio || 1, 1.5));
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    if (state.active) draw();
  }
  function align() {
    const manual = document.querySelector(".manual-trigger");
    if (!manual || manual.hidden) return;
    const rect = manual.getBoundingClientRect();
    button.style.left = rect.left - 64 + "px";
    button.style.top = rect.top + "px";
  }
  function visibility() {
    const inFocus = stage.classList.contains("stage-2");
    button.hidden = !inFocus;
    const active = inFocus && state.enabled;
    if (active !== state.active) {
      state.active = active;
      canvas.hidden = !active;
      document.body.classList.toggle("aperture-view-active", active);
      if (active) {
        target = current = Math.log(getAperture());
        velocity = 0;
        resize();
        draw();
        if (!reduced.matches)
          canvas.animate([{ opacity: 0 }, { opacity: state.bladeOpacity }], {
            duration: 300,
            easing: "ease-out",
          });
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        velocity = 0;
        canvas.getAnimations().forEach((a) => a.cancel());
      }
    }
    if (inFocus) requestAnimationFrame(align);
  }
  button.onclick = () => {
    state.enabled = !state.enabled;
    button.setAttribute("aria-pressed", String(state.enabled));
    button.setAttribute("aria-label", "조리개 화면 모드 " + (state.enabled ? "끄기" : "켜기"));
    visibility();
  };
  document.addEventListener("lens-lab-aperture-change", (event) => {
    const f = event.detail?.f;
    if (!(f > 0) || state.f === f) return;
    state.f = f;
    target = Math.log(f);
    animate();
  });
  new MutationObserver(visibility).observe(stage, { attributes: true, attributeFilter: ["class"] });
  const manual = document.querySelector(".manual-trigger");
  if (manual)
    new MutationObserver(align).observe(manual, {
      attributes: true,
      attributeFilter: ["style", "hidden"],
    });
  new ResizeObserver(() => {
    resize();
    align();
  }).observe(stage);
  window.addEventListener(
    "resize",
    () => {
      resize();
      align();
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else animate();
  });
  resize();
  visibility();
  return { state, toggle: () => button.click() };
};
