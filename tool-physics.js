/**
 * 2번 탭 도구 아이콘의 중력, 충돌, 드래그를 계산합니다.
 * x/y는 위치, vx/vy는 속도, a는 회전 각도, w는 회전 속도입니다.
 */
window.createToolPhysics = (dock, { isActive, onSelect }) => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const elements = [...dock.querySelectorAll("[data-tool]")];
  const bodies = elements.map((el, i) => ({
    el,
    x: innerWidth / 2 + (i - (elements.length - 1) / 2) * 120,
    y: -100 - i * 100,
    vx: (i - (elements.length - 1) / 2) * 160,
    vy: 0,
    a: (i - (elements.length - 1) / 2) * 0.6,
    w: (i - (elements.length - 1) / 2) * 3,
    r: 33,
    held: false,
    suppress: false,
    landed: false,
  }));
  let frame = 0,
    last = 0,
    grab = null,
    previous = null,
    started = false;
  const floor = () => innerHeight - 66;
  function draw(b) {
    b.el.style.transform = `translate(${b.x - b.r}px,${b.y - b.r}px) rotate(${b.a}rad)`;
    b.el.style.setProperty(
      "--height-shadow",
      Math.min(14, Math.max(2, (floor() - b.y) * 0.025)) + "px",
    );
  }
  // 물리 계산을 시작합니다. 이미 실행 중이면 중복 예약하지 않습니다.
  function wake() {
    if (!frame && isActive() && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  // 중력·바닥 마찰·아이콘끼리의 충돌을 계산하고, 에너지가 작으면 반복을 멈춥니다.
  function tick(time) {
    frame = 0;
    if (!isActive() || document.hidden) return;
    const dt = Math.min(0.025, (time - last) / 1000 || 0.016);
    last = time;
    let energy = 0;
    for (const b of bodies) {
      if (!b.held) {
        b.vy += 2100 * dt;
        b.vx *= Math.exp(-0.35 * dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.w * dt;
        const f = floor() - b.r;
        if (b.y >= f) {
          b.y = f;
          const impact = b.vy;
          if (impact > 100) window.webSound?.play("impact", impact / 700);
          if (impact > 70) {
            b.vy = -impact * 0.43;
            b.w += b.vx * 0.008;
          } else b.vy = 0;
          b.landed = true;
          const friction = Math.exp(-5 * dt);
          b.vx *= friction;
          b.w *= Math.exp(-6 * dt);
          if (Math.abs(b.vx) < 3) b.vx = 0;
          if (Math.abs(b.w) < 0.02) b.w = 0;
        }
        if (b.x < b.r + 8) {
          b.x = b.r + 8;
          b.vx = Math.abs(b.vx) * 0.6;
          b.w += 1;
        }
        if (b.x > innerWidth - b.r - 8) {
          b.x = innerWidth - b.r - 8;
          b.vx = -Math.abs(b.vx) * 0.6;
          b.w -= 1;
        }
        if (b.landed && b.y < 115 + b.r) {
          b.y = 115 + b.r;
          b.vy = Math.abs(b.vy) * 0.5;
        }
      }
      energy += Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.w) * 20;
    }
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i < bodies.length; i++)
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i],
            b = bodies[j],
            dx = b.x - a.x,
            dy = b.y - a.y,
            d = Math.hypot(dx, dy),
            min = a.r + b.r;
          if (d >= min) continue;
          const nx = d > 0 ? dx / d : 1,
            ny = d > 0 ? dy / d : 0,
            overlap = min - d;
          const wa = a.held ? 0 : 1,
            wb = b.held ? 0 : 1,
            total = wa + wb;
          if (!total) continue;
          a.x -= (nx * overlap * wa) / total;
          a.y -= (ny * overlap * wa) / total;
          b.x += (nx * overlap * wb) / total;
          b.y += (ny * overlap * wb) / total;
          const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (speed < 0) {
            const impulse = (-(1 + 0.6) * speed) / total;
            a.vx -= impulse * nx * wa;
            a.vy -= impulse * ny * wa;
            b.vx += impulse * nx * wb;
            b.vy += impulse * ny * wb;
            const tangent = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
            a.w += tangent * 0.012 * wa;
            b.w -= tangent * 0.012 * wb;
            energy += Math.abs(impulse);
          }
        }
    bodies.forEach(draw);
    if (energy > 1 || grab) frame = requestAnimationFrame(tick);
  }
  bodies.forEach((b) => {
    // 기본 브라우저 툴팁 대신 explorer.js의 포인터 설명을 사용합니다.
    b.el.removeAttribute("title");
    b.el.onclick = (e) => {
      e.stopPropagation();
      if (b.suppress) {
        b.suppress = false;
        return;
      }
      onSelect(b.el.dataset.tool);
    };
    b.el.onpointerdown = (e) => {
      if (e.button !== 0 || !isActive()) return;
      e.preventDefault();
      e.stopPropagation();
      window.webSound?.play("grab");
      b.held = true;
      b.suppress = false;
      grab = {
        b,
        id: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        ox: e.clientX - b.x,
        oy: e.clientY - b.y,
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
        moved: false,
      };
      b.vx = b.vy = 0;
      b.el.setPointerCapture(e.pointerId);
      wake();
    };
    b.el.onpointermove = (e) => {
      if (!grab || grab.b !== b || grab.id !== e.pointerId) return;
      e.stopPropagation();
      const now = performance.now(),
        dt = Math.max(0.008, (now - grab.time) / 1000);
      if (Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) > 6) grab.moved = true;
      if (grab.moved) {
        b.x = Math.max(b.r + 8, Math.min(innerWidth - b.r - 8, e.clientX - grab.ox));
        b.y = Math.max(115 + b.r, Math.min(floor() - b.r, e.clientY - grab.oy));
        b.vx = Math.max(-1000, Math.min(1000, (e.clientX - grab.x) / dt));
        b.vy = Math.max(-1000, Math.min(1000, (e.clientY - grab.y) / dt));
        b.w = b.vx * 0.006;
        draw(b);
      }
      grab.x = e.clientX;
      grab.y = e.clientY;
      grab.time = now;
    };
    function release(e) {
      if (!grab || grab.b !== b || grab.id !== e.pointerId) return;
      const click = !grab.moved && e.type === "pointerup";
      if (performance.now() - grab.time > 100) b.vx = b.vy = 0;
      b.held = false;
      b.suppress = true;
      grab = null;
      if (click) onSelect(b.el.dataset.tool);
      wake();
    }
    b.el.onpointerup = release;
    b.el.onpointercancel = release;
    b.el.onlostpointercapture = release;
  });
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!isActive() || grab || e.pointerType === "touch") return;
      const now = performance.now();
      if (previous) {
        const dt = Math.max(0.008, (now - previous.t) / 1000),
          mx = e.clientX - previous.x,
          my = e.clientY - previous.y,
          speed = Math.hypot(mx, my) / dt;
        if (speed > 120) {
          for (const b of bodies) {
            const sx = b.x - previous.x,
              sy = b.y - previous.y,
              len = mx * mx + my * my,
              u = len ? Math.max(0, Math.min(1, (sx * mx + sy * my) / len)) : 0,
              dx = b.x - (previous.x + u * mx),
              dy = b.y - (previous.y + u * my);
            if (
              Math.hypot(dx, dy) < b.r + 9 &&
              Math.hypot(b.x - e.clientX, b.y - e.clientY) > b.r + 9
            ) {
              b.vx += Math.max(-65, Math.min(65, (mx / dt) * 0.025));
              b.vy += Math.max(-25, Math.min(25, (my / dt) * 0.012)) - 5;
              b.w += Math.max(-0.15, Math.min(0.15, (mx / dt) * 0.00012));
              wake();
            }
          }
        }
      }
      previous = { x: e.clientX, y: e.clientY, t: now };
    },
    { passive: true },
  );
  window.addEventListener("resize", () => {
    bodies.forEach((b) => {
      b.x = Math.max(b.r + 8, Math.min(innerWidth - b.r - 8, b.x));
      b.y = Math.min(floor() - b.r, b.y);
      draw(b);
    });
    wake();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    } else wake();
  });
  return {
    bodies,
    activate() {
      if (!started) {
        started = true;
        bodies.forEach((b, i) => {
          b.x =
            innerWidth / 2 +
            (i - (bodies.length - 1) / 2) * Math.min(110, (innerWidth - 100) / bodies.length);
          if (reduced.matches) {
            b.y = floor() - b.r;
            b.vx = b.vy = b.w = 0;
            b.landed = true;
          }
          draw(b);
        });
      }
      previous = null;
      wake();
    },
    pause() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (grab) {
        grab.b.held = false;
        grab = null;
      }
    },
  };
};
