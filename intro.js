/**
 * 1번 탭: 상자 등장, 봉인 스티커 드래그, 뜯는 방법 안내를 담당합니다.
 * seal-peeled 이벤트를 보내면 script.js가 상자를 열고 구성품 선택 화면을 보여 줍니다.
 */
(() => {
  history.scrollRestoration = "manual";
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  document.documentElement.classList.add("intro-locked");
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  window.addEventListener("pageshow", () => {
    if (document.body.classList.contains("intro-locked"))
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  });
  document.querySelectorAll(".header a").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (document.body.classList.contains("intro-locked")) e.preventDefault();
    }),
  );
  const image = document.querySelector(".box-art");
  let started = false,
    readyTimer = 0,
    landingTimer = 0,
    fallTimer = 0;
  function start() {
    if (started) return;
    started = true;
    document.querySelector(".audio-start")?.remove();
    document.body.classList.add("intro-running");
    fallTimer = setTimeout(() => window.webSound?.play("fall"), 850);
    landingTimer = setTimeout(() => window.webSound?.play("landing"), 2400);
    readyTimer = setTimeout(() => {
      document.body.classList.remove("intro-pending", "intro-running");
      document.body.classList.add("intro-ready");
      document.dispatchEvent(new Event("unbox-ready"));
    }, 2550);
  }
  document.addEventListener("unbox-reset", () => {
    if (window.UnboxKit?.state.opened) return;
    clearTimeout(readyTimer);
    clearTimeout(landingTimer);
    clearTimeout(fallTimer);
    started = false;
    document.body.classList.remove("intro-ready", "intro-running");
    document.body.classList.add("intro-pending");
    void document.querySelector(".box-photo").offsetWidth;
    start();
  });
  function requestStart() {
    start();
  }
  if (image.complete) requestStart();
  else {
    image.addEventListener("load", requestStart, { once: true });
    image.addEventListener("error", requestStart, { once: true });
  }
  setTimeout(requestStart, 3000);
})();
(() => {
  const seal = document.querySelector(".peel-seal"),
    hint = document.createElement("span");
  hint.className = "peel-hint";
  hint.textContent = "아래로 뜯으세요 ↓";
  document.querySelector(".box-photo").append(hint);
  let drag = null,
    done = false,
    raf = 0,
    current = 0,
    target = 0,
    dx = 0,
    dy = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function paint() {
    raf = 0;
    current += (target - current) * (reduced.matches ? 1 : 0.28);
    if (Math.abs(target - current) < 0.001) current = target;
    seal.style.setProperty("--cut", current * 100 + "%");
    seal.style.setProperty("--fold", Math.sin(current * Math.PI * 0.8) * 65 + "deg");
    seal.style.setProperty("--pull-x", dx * current * 0.18 + "px");
    seal.style.setProperty("--pull-y", dy * current * 0.18 + "px");
    seal.style.setProperty("--curl", (Math.sin(current * Math.PI) * 0.5).toString());
    seal.style.setProperty("--back-opacity", Math.min(1, current * 4).toString());
    seal.style.setProperty("--crease-opacity", Math.min(0.8, current * 3).toString());
    if (current !== target) raf = requestAnimationFrame(paint);
  }
  function update(p, x = 0, y = 0) {
    target = p;
    dx = x;
    dy = y;
    if (!raf) raf = requestAnimationFrame(paint);
  }
  function finish() {
    if (done) return;
    done = true;
    window.tapeSound?.finish();
    drag = null;
    update(1, dx, dy);
    document.body.classList.remove("seal-focus");
    seal.classList.add("peeled");
    setTimeout(() => document.dispatchEvent(new Event("seal-peeled")), reduced.matches ? 0 : 250);
  }

  document.addEventListener("unbox-reset", () => {
    if (window.UnboxKit?.state.opened) return;
    window.tapeSound?.stop();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    drag = null;
    done = false;
    current = target = dx = dy = 0;
    seal.classList.remove("peeled", "dragging");
    document.body.classList.remove("seal-focus", "unbox-blurring", "camera-emerging");
    update(0);
  });
  seal.onpointerdown = (e) => {
    if (done || !document.body.classList.contains("intro-ready") || e.button !== 0) return;
    e.preventDefault();
    window.tapeSound?.init();
    const bounds = seal.getBoundingClientRect();
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lastP: 0,
      lastTime: performance.now(),
      distance: Math.max(100, bounds.height * 1.2),
    };
    seal.setPointerCapture(e.pointerId);
    seal.classList.add("dragging");
    document.body.classList.add("seal-focus");
    update(0.045);
  };
  seal.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const x = e.clientX - drag.x,
      y = e.clientY - drag.y;
    const p = Math.max(0, Math.min(1, y / drag.distance));
    const now = performance.now(),
      delta = p - drag.lastP;
    if (delta > 0.001) window.tapeSound?.pull((delta * 1000) / Math.max(8, now - drag.lastTime));
    else window.tapeSound?.stop();
    drag.lastP = p;
    drag.lastTime = now;
    update(p, x * 0.15, Math.max(0, y));
    if (p >= 1) finish();
  };
  function cancel() {
    window.tapeSound?.stop();
    if (!drag) return;
    drag = null;
    seal.classList.remove("dragging");
    document.body.classList.remove("seal-focus");
    update(0);
  }
  seal.onpointerup = seal.onpointercancel = seal.onlostpointercapture = cancel;
  seal.onkeydown = (e) => {
    if ((e.key === "Enter" || e.key === " ") && document.body.classList.contains("intro-ready")) {
      e.preventDefault();
      finish();
    }
  };
  seal.onclick = (e) => e.stopPropagation();
})();

// Repeat the peel gesture until the user grabs the sticker.
(() => {
  const seal = document.querySelector(".peel-seal"),
    guide = document.createElement("img");
  guide.className = "peel-pointer-guide";
  guide.src = "./images/tools/pointer.svg";
  guide.alt = "";
  guide.setAttribute("aria-hidden", "true");
  guide.hidden = true;
  document.body.append(guide);
  let animation = null;
  function stop() {
    animation?.cancel();
    animation = null;
    guide.hidden = true;
  }
  function show() {
    stop();
    if (
      !document.body.classList.contains("is-unboxing") ||
      seal.classList.contains("peeled") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const box = document.querySelector(".box-art").getBoundingClientRect(),
      startX = Math.min(innerWidth - 45, box.left + box.width * 0.89),
      startY = Math.min(innerHeight - 45, box.top + box.height * 0.94),
      r = seal.getBoundingClientRect(),
      x = r.left + r.width * 0.5 - 4,
      y = r.top + r.height * 0.12 - 4,
      endY = Math.min(innerHeight - 45, y + Math.max(105, r.height * 1.25));
    guide.hidden = false;
    animation = guide.animate(
      [
        { transform: `translate(${startX}px,${startY}px)`, opacity: 0, offset: 0 },
        { transform: `translate(${startX - 8}px,${startY - 8}px)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${x}px,${y}px)`, opacity: 1, offset: 0.42 },
        { transform: `translate(${x}px,${y}px) scale(.9)`, opacity: 1, offset: 0.52 },
        { transform: `translate(${x}px,${endY}px)`, opacity: 1, offset: 0.88 },
        { transform: `translate(${x}px,${endY + 10}px)`, opacity: 0, offset: 1 },
      ],
      { duration: 4000, iterations: Infinity, easing: "ease-in-out", fill: "forwards" },
    );
    animation.onfinish = () => {
      guide.hidden = true;
      animation = null;
    };
  }
  document.addEventListener("unbox-ready", show);
  document.addEventListener("unbox-reset", stop);
  document.addEventListener("seal-peeled", stop);
  seal.addEventListener("pointerdown", stop);
  seal.addEventListener("keydown", stop);
  window.addEventListener("resize", stop);
})();
