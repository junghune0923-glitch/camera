/**
 * 4번 탭: 움직이는 과녁, 밤하늘, 셔터 시간 바, 촬영 결과와 앨범을 담당합니다.
 * 실시간 화면은 Canvas 2D, 아래 카메라 모델은 script.js의 Three.js가 따로 그립니다.
 */
window.createShutterLab = ({ stage }) => {
  const speeds = [
      1 / 60,
      1 / 30,
      1 / 15,
      1 / 10,
      0.2,
      0.25,
      0.5,
      1,
      2,
      4,
      8,
      15,
      30,
      60,
      125,
      250,
      500,
      1000,
      2000,
      4000,
      8000,
    ],
    state = {
      active: false,
      dark: false,
      lamp: 1,
      skyTime: 0,
      starRevealStart: -1000,
      shutter: 15,
      speed: 2,
      x: 0.5,
      direction: 1,
      velocity: 0,
      busy: false,
      entryElapsed: 0,
      photos: [],
    };
  const panel = document.createElement("div");
  panel.className = "shutter-training";
  panel.innerHTML = `<div class="shutter-lamp-pool" aria-hidden="true"></div><canvas class="shutter-world" aria-label="좌우로 움직이는 촬영 과녁"></canvas><div class="shutter-duration-display" role="timer" aria-label="셔터 열림 시간"><div class="shutter-duration-heading"><span>셔터가 열리는 시간</span><output class="shutter-duration-value">1/250초</output></div><div class="shutter-exposure-track"><i class="shutter-exposure-fill"></i></div><span class="shutter-timer-note" hidden>노출 시간 압축 표시</span></div><div class="shutter-training-controls"><label>셔터 속도 <output class="shutter-time">1/250 s</output><input class="shutter-time-input" aria-label="셔터 속도" type="range" min="0" max="20" value="15"></label><label>과녁 이동 속도 <output class="target-speed">2.0 m/s</output><input class="target-speed-input" aria-label="과녁 이동 속도" type="range" min="0" max="20" value="2" step=".5"></label><button class="training-shoot">촬영</button></div><button class="shutter-theme" aria-label="불끄기" aria-pressed="false"><img src="images/moon.svg" alt="" aria-hidden="true"><span>불끄기</span></button><button class="shutter-album" aria-label="촬영한 사진 앨범 열기"><img src="images/album.svg" alt="" aria-hidden="true" style="width:52px;height:52px;object-fit:contain"><span>앨범 <b>0</b></span></button>`;
  stage.prepend(panel);
  // 고정된 조작 패널은 처음 찾은 요소를 계속 재사용합니다.
  const ui = {
    albumButton: panel.querySelector(".shutter-album"),
    albumCount: panel.querySelector(".shutter-album b"),
    durationDisplay: panel.querySelector(".shutter-duration-display"),
    durationValue: panel.querySelector(".shutter-duration-value"),
    exposureFill: panel.querySelector(".shutter-exposure-fill"),
    lampPool: panel.querySelector(".shutter-lamp-pool"),
    themeButton: panel.querySelector(".shutter-theme"),
    timeValue: panel.querySelector(".shutter-time"),
    timeInput: panel.querySelector(".shutter-time-input"),
    timerNote: panel.querySelector(".shutter-timer-note"),
    speedValue: panel.querySelector(".target-speed"),
    speedInput: panel.querySelector(".target-speed-input"),
    shootButton: panel.querySelector(".training-shoot"),
    canvas: panel.querySelector("canvas"),
  };
  const canvas = ui.canvas,
    ctx = canvas.getContext("2d"),
    image = new Image();
  image.src =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARQAAAIMCAYAAAA0HVMSAAAACXBIWXMAAAsSAAALEgHS3X78AAAY5klEQVR4nO3dz1XjyNqA8dffGdbSjUDuCKSOwCICmwhkIrAnAqsjwESAOgJMBJQjQERgEYHF+i70LWj6Mj39B+y3qqTy8zvHq5nGRWOelkql0qjrurmIjAUAjtOMuq4zIjLxPRIAg7f9P98jABAOggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAmr98DwD4iKZppGkaERExxoiIyHg8lvF4LCIiWZZJHMd+BgeCgn6r61o2m40YY2S73b7rz0RRJHmeS57nMpvNvscG9o26rjMiMvE9EOBV27ZSVZWs12t5eno6+uulaSrL5VLm8/nxg8PvbAkKeqNtW1mv17Jer+X5+Vn96ydJImVZEhZ7CAr6YbPZyHw+txKSHyVJIlVVSZ7n1t/rxGy5ygOv2raV2WwmFxcXTmIiIvL09CTn5+eyXC6dvN8pISjwpq5rybJM7u7uvLz/9fW1ZFkmbdt6ef8QERR4Ude15HmuMul6jMfHR8nzXOq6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Z0tQAGjhKg8APQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYAaggJADUEBoIagAFBDUACoISgA1BAUAGoICgA1BAWAGoICQA1BAaCGoABQQ1AAqCEoANQQFABqCAoANQQFgBqCAkANQQGghqAAUENQAKghKADUEBQAaggKADUEBYCaUdd1vscQjLPRKBaRUkQWB/zx8/92nVEd0Ik4G41yEbk/4I9ei0j5365rdUd0ujhCUXI2GpUi0shhMYEfCxFpvv3soICgHOlsNJqdjUaNiKxEJPI8HHxcJCKrs9GoORuNZr4HM3QE5UBno1F2NhoZEbkVkcTzcHC8RERuz0YjczYaZb4HM1QE5YPORqPx2WhUiciDiEw8Dwf6JiLycDYaVWej0djzWAaHoLzT2WgUfzvXrkWk8Dwc2FeISH02GpXfJtvxDgTlHc5Go7m8hIR5ktMSycvPvP72GcAfEJTfOBuN8m/zJDfCPMkpS0Tk5tv8Su57MH1GUH7izTzJvTBPgv+ZiMg98yu/RlDeeDNPshPmSfBrhYjsmF/5N4Lyzbdz5EZezpmB91jJy8K4ue+B9MXJB+XbPEktL/MkTLjioyJ5mV+pmV854aB8mycx8jJPknoeDoYvlZf5FXPK8ysnd3PgkTfwAe91kjcentQRytlotBRu4IMbrzceLn0PxKWTOEL5dm5bCWtJ4MeTiMxPYXuKoI9Q3tzAdy/EBP4k8r/5laBvPAzyCOXbPMlaWEuCfvoqIssQ51eCC8q3fwGMcAkY/fYsIvl/u672PRBNIZ7yxEJM0H+RvHxWgxJiUAB4QlAAqCEoANQQFABqCAoANQQFgBqCAkDNX74HYEErIlvfgwDeIbiVsv8POEaakcSD1zAAAAAASUVORK5CYII=";
  const dialog = document.createElement("dialog");
  dialog.className = "shutter-photo-dialog";
  dialog.setAttribute("aria-labelledby", "album-title");
  dialog.innerHTML = `<div class="album-heading"><div><span class="album-kicker">FIRST FRAME / ARCHIVE</span><h2 id="album-title">촬영 앨범</h2></div><div class="album-actions"><button class="album-delete" aria-label="선택한 사진 삭제" title="선택한 사진 삭제" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg></button><button class="album-close" aria-label="앨범 닫기">×</button></div></div><div class="album-summary"><span>SHUTTER STUDIES</span><span class="album-total">00 PHOTOS</span></div><div class="album-body"><p class="album-empty">아직 촬영한 사진이 없습니다.<br><span>셔터를 눌러 첫 프레임을 기록해 보세요.</span></p><div class="album-thumbnails"></div><section class="album-viewer" aria-label="사진 확대 보기" hidden><button class="album-back" type="button">← 목록으로</button><div class="album-image-frame"><img class="album-selected" alt="선택한 촬영 사진" hidden></div><p class="album-caption"></p></section></div><p class="album-footnote">사진은 현재 체험 중에만 보관됩니다.</p>`;
  document.body.append(dialog);
  const albumUI = {
    body: dialog.querySelector(".album-body"),
    thumbs: dialog.querySelector(".album-thumbnails"),
    viewer: dialog.querySelector(".album-viewer"),
    selected: dialog.querySelector(".album-selected"),
    caption: dialog.querySelector(".album-caption"),
    empty: dialog.querySelector(".album-empty"),
    total: dialog.querySelector(".album-total"),
    back: dialog.querySelector(".album-back"),
    remove: dialog.querySelector(".album-delete"),
  };
  // 확대 사진은 앨범 내부가 아닌 별도 최상위 모달에서 화면 크기를 기준으로 표시합니다.
  const lightbox = document.createElement("dialog");
  lightbox.className = "album-photo-lightbox";
  lightbox.setAttribute("aria-label", "촬영 사진 확대");
  const zoomClose = document.createElement("button");
  zoomClose.className = "album-zoom-close";
  zoomClose.type = "button";
  zoomClose.textContent = "×";
  zoomClose.setAttribute("aria-label", "확대 사진 닫기");
  lightbox.append(zoomClose, albumUI.viewer);
  document.body.append(lightbox);
  zoomClose.onclick = () => closePhoto();
  albumUI.selected.parentElement.setAttribute("role", "button");
  albumUI.selected.parentElement.tabIndex = 0;
  albumUI.selected.parentElement.setAttribute("aria-label", "사진을 다시 눌러 목록으로 돌아가기");
  albumUI.selected.parentElement.onclick = () => closePhoto();
  albumUI.selected.parentElement.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      closePhoto();
    }
  };
  lightbox.addEventListener("cancel", (event) => {
    event.preventDefault();
    closePhoto();
  });
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closePhoto();
  });
  const motionReduced = matchMedia("(prefers-reduced-motion: reduce)");
  const easeOut = (t) => 1 - Math.pow(1 - t, 4),
    easeInOut = (t) => (t < 0.5 ? 8 * Math.pow(t, 4) : 1 - Math.pow(-2 * t + 2, 4) / 2);
  let albumAnimation = null,
    albumGhost = null,
    albumSource = null,
    tiltResets = [],
    albumScrollTop = 0;
  function cancelAlbumMotion() {
    albumAnimation?.cancel();
    albumAnimation = null;
    albumGhost?.remove();
    albumGhost = null;
    albumUI.selected.style.visibility = "";
    albumUI.thumbs.querySelectorAll("img").forEach((img) => (img.style.visibility = ""));
  }
  function closeAlbum() {
    cancelAlbumMotion();
    tiltResets.forEach((reset) => reset());
    if (lightbox.open) lightbox.close();
    albumUI.viewer.hidden = true;
    dialog.close();
  }
  dialog.querySelector(".album-close").onclick = closeAlbum;
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      closeAlbum();
  });
  dialog.addEventListener("cancel", (event) => {
    if (!albumUI.viewer.hidden) {
      event.preventDefault();
      closePhoto();
    }
  });
  dialog.addEventListener("close", () => {
    cancelAlbumMotion();
    albumUI.viewer.hidden = true;
    tiltResets.forEach((reset) => reset());
  });

  // 클릭은 눌림·탄성 복원만 적용하고, 색 반전은 마우스가 들어온 위치에서 퍼집니다.
  function attachPress(button) {
    const image = button.querySelector("img");
    let held = false,
      animation = null;
    function scaleTo(to, duration, elastic = false) {
      const from = parseFloat(getComputedStyle(image).scale) || 1;
      animation?.cancel();
      const frames = Array.from({ length: 61 }, (_, i) => {
        const t = i / 60,
          e = elastic
            ? t === 0
              ? 0
              : t === 1
                ? 1
                : Math.pow(2, -10 * t) * Math.sin(((t - 0.1125) * 2 * Math.PI) / 0.45) + 1
            : 1 - Math.pow(1 - t, 3);
        return { offset: t, scale: from + (to - from) * e };
      });
      animation = image.animate(frames, { duration, easing: "linear", fill: "forwards" });
    }
    function press(x, y) {
      if (button.disabled || held || motionReduced.matches) return;
      held = true;
      scaleTo(0.94, 120);
    }
    function release() {
      if (!held) return;
      held = false;
      scaleTo(1, 500, true);
    }
    function reset() {
      held = false;
      animation?.cancel();
      animation = null;
      if (button === ui.themeButton) image.src = "images/" + (state.dark ? "sun" : "moon") + ".svg";
    }
    button.addEventListener("pointerdown", (e) => {
      if (e.button === 0) {
        const r = button.getBoundingClientRect();
        press(e.clientX - r.left, e.clientY - r.top);
      }
    });
    for (const type of ["pointerup", "pointerleave", "pointercancel", "lostpointercapture", "blur"])
      button.addEventListener(type, release);
    button.addEventListener("keydown", (e) => {
      if (!e.repeat && (e.key === "Enter" || e.key === " "))
        press(button.clientWidth / 2, button.clientHeight / 2);
    });
    button.addEventListener("keyup", release);
    return reset;
  }
  const pressResets = [attachPress(ui.themeButton), attachPress(ui.albumButton)];
  // 38 Attract / Tilt: 최대 10도, perspective 800, 450ms power3.out.
  function attachTilt(card, visual) {
    let rect = null,
      rx = 0,
      ry = 0,
      start = 0,
      frame = 0,
      fromX = 0,
      fromY = 0,
      toX = 0,
      toY = 0;
    function aim(x, y) {
      if (motionReduced.matches) return;
      fromX = rx;
      fromY = ry;
      toX = x;
      toY = y;
      start = performance.now();
      cancelAnimationFrame(frame);
      function paint(time) {
        const t = Math.min(1, (time - start) / 450),
          e = easeOut(t);
        rx = fromX + (toX - fromX) * e;
        ry = fromY + (toY - fromY) * e;
        visual.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        frame = t < 1 ? requestAnimationFrame(paint) : 0;
      }
      frame = requestAnimationFrame(paint);
    }
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      rx = ry = 0;
      visual.style.transform = "";
    }
    card.addEventListener("pointerenter", () => (rect = card.getBoundingClientRect()));
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !rect) return;
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
        y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      aim((0.5 - y) * 20, (x - 0.5) * 20);
    });
    card.addEventListener("pointerleave", () => aim(0, 0));
    card.addEventListener("blur", () => aim(0, 0));
    return reset;
  }
  // 41 Shared: 같은 사진이 썸네일에서 확대 화면으로 이어지고 닫을 때 제자리로 돌아갑니다.
  function sharedPhoto(from, to, url, duration, finish) {
    cancelAlbumMotion();
    if (motionReduced.matches || !from.width || !to.width) {
      finish();
      return;
    }
    const ghost = (albumGhost = document.createElement("img"));
    ghost.className = "album-shared-photo";
    ghost.alt = "";
    ghost.src = url;
    Object.assign(ghost.style, {
      left: to.left + "px",
      top: to.top + "px",
      width: to.width + "px",
      height: to.height + "px",
    });
    (lightbox.open ? lightbox : dialog).append(ghost);
    albumUI.selected.style.visibility = "hidden";
    albumSource?.querySelector("img")?.style.setProperty("visibility", "hidden");
    const dx = from.left - to.left,
      dy = from.top - to.top,
      sx = from.width / to.width,
      sy = from.height / to.height;
    const frames = Array.from({ length: 61 }, (_, i) => {
      const t = i / 60,
        e = easeInOut(t);
      return {
        offset: t,
        transform: `translate(${dx * (1 - e)}px,${dy * (1 - e)}px) scale(${sx + (1 - sx) * e},${sy + (1 - sy) * e})`,
      };
    });
    const animation = (albumAnimation = ghost.animate(frames, { duration, easing: "linear" }));
    animation.onfinish = () => {
      if (albumAnimation !== animation) return;
      cancelAlbumMotion();
      finish();
    };
  }
  let raf = 0,
    last = 0,
    transfer = null,
    holdTimer = 0,
    flightTimer = 0,
    captureFrame = 0,
    exposureTimer = 0,
    timerAnimation = null;
  const portrait = () => document.documentElement.classList.contains("camera-mobile-portrait");
  const floorCache = new Map();
  function floorPosition(h) {
    return (h * 190) / 600 + ((h * 0.68 - (h * 190) / 600) * 5) / 7 - (portrait() ? h * 0.055 : 0);
  }
  // 변하지 않는 바닥·그리드·레일은 크기와 조명별로 캐시해 매 프레임 다시 만들지 않습니다.
  function drawFloor(context, w, h) {
    const key = w + "x" + h + "-" + state.dark + "-" + portrait();
    if (!floorCache.has(key)) {
      const background = document.createElement("canvas");
      background.width = w;
      background.height = h;
      const bg = background.getContext("2d");
      bg.fillStyle = state.dark ? "#101316" : "#f5f5f4";
      bg.fillRect(0, 0, w, h);
      const grid = document.createElement("canvas");
      grid.width = w;
      grid.height = h;
      const g = grid.getContext("2d"),
        vx = w / 2,
        vy = (h * 190) / 600,
        ratio = w / Math.max(1, stage.clientWidth);
      g.strokeStyle = state.dark ? "#a1a8b0" : "#8a8a8a";
      g.lineWidth = ratio;
      g.beginPath();
      for (let i = -24; i <= 24; i++) {
        g.moveTo(vx, vy);
        g.lineTo(vx + i * w * 0.12, h);
      }
      for (let i = 0; i < 25; i++) {
        const y = vy + (h - vy) / (1 + i * 0.32);
        g.moveTo(0, y);
        g.lineTo(w, y);
      }
      g.stroke();
      g.globalCompositeOperation = "destination-in";
      g.save();
      g.translate(w * 0.5, h * 0.78);
      g.scale(w * 0.65, h * 0.55);
      const fade = g.createRadialGradient(0, 0, 0.08, 0, 0, 1);
      fade.addColorStop(0, "#0008");
      fade.addColorStop(0.48, "#0005");
      fade.addColorStop(1, "#0000");
      g.fillStyle = fade;
      g.fillRect(-2, -2, 4, 4);
      g.restore();
      const depthFade = g.createLinearGradient(0, vy, 0, h * 0.66);
      depthFade.addColorStop(0, "#0000");
      depthFade.addColorStop(1, "#000");
      g.fillStyle = depthFade;
      g.fillRect(0, 0, w, h);
      bg.drawImage(grid, 0, 0);
      bg.save();
      if (state.dark) bg.filter = "brightness(.28)";
      const floor = floorPosition(h),
        left = w * 0.1,
        right = w * 0.9,
        back = floor - 9 * ratio,
        front = floor + 6 * ratio,
        backLeft = vx + (left - vx) * 0.985,
        backRight = vx + (right - vx) * 0.985;
      bg.save();
      bg.shadowColor = "#0003";
      bg.shadowBlur = 6 * ratio;
      bg.shadowOffsetY = 4 * ratio;
      bg.fillStyle = "#343638";
      bg.beginPath();
      bg.moveTo(backLeft, back);
      bg.lineTo(backRight, back);
      bg.lineTo(right, front);
      bg.lineTo(right, front + 4 * ratio);
      bg.lineTo(left, front + 4 * ratio);
      bg.lineTo(left, front);
      bg.closePath();
      bg.fill();
      bg.restore();
      const metal = bg.createLinearGradient(0, back, 0, front);
      metal.addColorStop(0, "#838789");
      metal.addColorStop(0.18, "#434649");
      metal.addColorStop(0.4, "#626669");
      metal.addColorStop(0.68, "#393c3f");
      metal.addColorStop(1, "#969b9d");
      bg.fillStyle = metal;
      bg.beginPath();
      bg.moveTo(backLeft, back);
      bg.lineTo(backRight, back);
      bg.lineTo(right, front);
      bg.lineTo(left, front);
      bg.closePath();
      bg.fill();
      for (const [offset, color, lineWidth] of [
        [-6, "#b8bdc0", 0.7],
        [-3, "#151719", 2],
        [0, "#252729", 3],
        [3, "#a1a7aa", 0.8],
        [6, "#ced1d2", 0.6],
      ]) {
        const y = floor + offset * ratio,
          shrink = 1 - (6 - offset) * 0.001;
        bg.strokeStyle = color;
        bg.lineWidth = lineWidth * ratio;
        bg.beginPath();
        bg.moveTo(vx + (left - vx) * shrink, y);
        bg.lineTo(vx + (right - vx) * shrink, y);
        bg.stroke();
      }
      for (let i = 1; i < 14; i++) {
        const px = left + ((right - left) * i) / 14;
        bg.fillStyle = "#242628";
        bg.beginPath();
        bg.ellipse(px, floor - 6 * ratio, 1.7 * ratio, 0.9 * ratio, 0, 0, Math.PI * 2);
        bg.fill();
        bg.strokeStyle = "#8b9195";
        bg.lineWidth = 0.5 * ratio;
        bg.beginPath();
        bg.moveTo(px - ratio, floor - 6 * ratio);
        bg.lineTo(px + ratio, floor - 6 * ratio);
        bg.stroke();
      }
      bg.restore();
      floorCache.set(key, background);
      if (floorCache.size > 3) floorCache.delete(floorCache.keys().next().value);
    }
    context.drawImage(floorCache.get(key), 0, 0);
  }
  function drawTarget(context, x, w, h) {
    context.save();
    if (state.dark) context.filter = "brightness(.22)";
    drawTargetSurface(context, x, w, h);
    context.restore();
  }
  // 받침대, 과녁의 등장 모션, 종이 두께와 바닥 그림자를 그립니다.
  function drawTargetSurface(context, x, w, h) {
    const floor = floorPosition(h),
      ratio = w / Math.max(1, stage.clientWidth),
      targetH =
        ((Math.min(h * 0.6, (w * 0.28 * image.height) / image.width) * 5) / 7) *
        (portrait() ? 1.6 : 1),
      targetW = (targetH * image.width) / image.height,
      center = x * w,
      blockW = targetW * 0.54,
      blockTop = floor - 15 * ratio,
      blockBottom = floor + 2 * ratio,
      pop = Math.max(0, Math.min(1, (state.entryElapsed - 0.85) / 0.95)),
      c1 = 1.4,
      c3 = c1 + 1,
      rise =
        pop === 0 ? 0 : pop === 1 ? 1 : 1 + c3 * Math.pow(pop - 1, 3) + c1 * Math.pow(pop - 1, 2),
      paperH = targetH * 0.94,
      boardBottom = blockTop + 2 * ratio + paperH * (1 - rise);
    if (rise > 0) {
      const vx = w / 2,
        vy = (h * 190) / 600,
        nearY = floor - 5 * ratio,
        depth = 7,
        farDepth = depth + Math.min(1.08, rise) * 5,
        farScale = depth / farDepth,
        farY = vy + (nearY - vy) * farScale,
        farCenter = vx + (center - vx) * farScale,
        half = targetW * 0.49;
      context.save();
      context.filter = "blur(" + 3 * ratio + "px)";
      const shade = context.createLinearGradient(0, nearY, 0, farY);
      shade.addColorStop(0, "rgba(0,0,0,.18)");
      shade.addColorStop(0.45, "rgba(0,0,0,.10)");
      shade.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = shade;
      context.beginPath();
      context.moveTo(center - half, nearY);
      context.lineTo(center + half, nearY);
      context.lineTo(farCenter + half * farScale, farY);
      context.lineTo(farCenter - half * farScale, farY);
      context.closePath();
      context.fill();
      context.restore();
    }
    context.save();
    context.shadowColor = "#0004";
    context.shadowBlur = 5 * ratio;
    context.shadowOffsetY = 3 * ratio;
    context.fillStyle = "#202224";
    context.fillRect(center - blockW / 2, blockTop, blockW, blockBottom - blockTop);
    context.restore();
    const face = context.createLinearGradient(0, blockTop, 0, blockBottom);
    face.addColorStop(0, "#4b4e51");
    face.addColorStop(0.35, "#323538");
    face.addColorStop(1, "#222426");
    context.fillStyle = face;
    context.fillRect(center - blockW / 2, blockTop, blockW, blockBottom - blockTop);
    context.fillStyle = "#666b6e";
    context.beginPath();
    context.moveTo(center - blockW / 2, blockTop);
    context.lineTo(center - blockW / 2 + 5 * ratio, blockTop - 4 * ratio);
    context.lineTo(center + blockW / 2 - 4 * ratio, blockTop - 4 * ratio);
    context.lineTo(center + blockW / 2, blockTop);
    context.closePath();
    context.fill();
    context.fillStyle = "#181a1c";
    context.fillRect(center + blockW / 2 - 4 * ratio, blockTop, 4 * ratio, blockBottom - blockTop);
    for (const side of [-1, 1]) {
      context.fillStyle = "#131516";
      context.beginPath();
      context.arc(center + side * blockW * 0.37, floor - 6 * ratio, 1.7 * ratio, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#8a8e91";
      context.fillRect(
        center + side * blockW * 0.37 - 0.7 * ratio,
        floor - 6.3 * ratio,
        1.4 * ratio,
        0.6 * ratio,
      );
    }
    if (rise > 0) {
      context.save();
      context.beginPath();
      context.rect(
        center - targetW / 2 - 20 * ratio,
        0,
        targetW + 40 * ratio,
        blockTop + 2 * ratio,
      );
      context.clip();
      context.fillStyle = "#333";
      context.fillRect(
        center - 7 * ratio,
        boardBottom - 3 * ratio,
        14 * ratio,
        Math.max(0, blockTop - boardBottom + 5 * ratio),
      );
      const left = center - targetW / 2,
        right = center + targetW / 2,
        top = boardBottom - paperH,
        vx = w / 2,
        vy = (h * 190) / 600,
        depthRatio = 0.992,
        front = [
          { x: left, y: top },
          { x: right, y: top },
          { x: right, y: boardBottom },
          { x: left, y: boardBottom },
        ],
        back = front.map((q) => ({
          x: vx + (q.x - vx) * depthRatio,
          y: vy + (q.y - vy) * depthRatio,
        }));
      for (const [a, b, visible, color] of [
        [0, 3, vx < left, "#b8b9b5"],
        [1, 2, vx > right, "#b8b9b5"],
        [0, 1, vy < top, "#dededb"],
        [3, 2, vy > boardBottom, "#b0b2ad"],
      ]) {
        if (!visible) continue;
        context.fillStyle = color;
        context.beginPath();
        context.moveTo(front[a].x, front[a].y);
        for (const q of [front[b], back[b], back[a]]) context.lineTo(q.x, q.y);
        context.closePath();
        context.fill();
      }
      context.drawImage(
        image,
        0,
        0,
        image.width,
        image.height * 0.94,
        center - targetW / 2,
        boardBottom - paperH,
        targetW,
        paperH,
      );
      context.restore();
    }
  }

  const stars = Array.from({ length: 720 }, (_, i) => ({
    x: (((Math.sin(i * 127.1 + 41) * 43758.5453) % 1) + 1) % 1,
    y: (((Math.sin(i * 311.7 + 9) * 17831.13) % 1) + 1) % 1,
    size: 0.23 + (i % 5) * 0.035,
    sparkleEnabled: Math.random() < 0.08,
    sparkleAt: 4 + Math.random() * 25,
    sparkleDuration: 0.65 + Math.random() * 0.35,
    phase: i * 1.71,
    revealDelay: 0.04 + Math.random() * 0.18,
    revealRandom: Math.random(),
  }));
  const starGlow = document.createElement("canvas");
  starGlow.width = starGlow.height = 32;
  {
    const glow = starGlow.getContext("2d"),
      gradient = glow.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "rgba(248,250,255,1)");
    gradient.addColorStop(0.12, "rgba(240,246,255,.85)");
    gradient.addColorStop(0.3, "rgba(215,231,255,.2)");
    gradient.addColorStop(1, "rgba(215,231,255,0)");
    glow.fillStyle = gradient;
    glow.fillRect(0, 0, 32, 32);
  }
  // 그리드 위 영역에만 별을 표시합니다. 촬영 시 노출 시간에 맞춰 원형 궤적을 그립니다.
  function drawStars(context, w, h, exposure = 0) {
    if (!state.dark) return;
    const horizon = (h * 190) / 600,
      cx = w * 0.5,
      cy = h * 0.42,
      rate = 0.006,
      angle = state.skyTime * rate,
      revealAge = (performance.now() - state.starRevealStart) / 1000;
    context.save();
    context.beginPath();
    context.rect(0, 0, w, horizon);
    context.clip();
    for (const star of stars) {
      const radius = Math.sqrt(star.x) * Math.hypot(w * 0.53, h * 0.48),
        base = star.y * Math.PI * 2 + angle,
        duration = 0.15 + star.revealRandom * (1 - star.revealDelay - 0.15),
        reveal = Math.max(0, Math.min(1, (revealAge - star.revealDelay) / duration)),
        brightness =
          (0.4 + 0.45 * (0.5 + 0.5 * Math.sin(state.skyTime * 0.7 + star.phase))) *
          reveal *
          reveal *
          (3 - 2 * reveal);
      if (brightness <= 0) continue;
      const scale = w / 1440,
        x = cx + Math.cos(base) * radius,
        y = cy + Math.sin(base) * radius;
      if (star.sparkleEnabled && state.skyTime > star.sparkleAt + star.sparkleDuration)
        star.sparkleAt = state.skyTime + 8 + Math.random() * 30;
      if (exposure * rate * radius > 1.5) {
        context.strokeStyle = "rgba(225,235,255," + brightness + ")";
        context.lineWidth = Math.max(0.35, star.size * 1.4) * scale;
        context.beginPath();
        context.arc(cx, cy, radius, base - exposure * rate, base);
        context.stroke();
      } else {
        if (x < -12 * scale || x > w + 12 * scale || y < -12 * scale || y > horizon + 12 * scale)
          continue;
        const size = star.size * 13 * scale;
        context.globalAlpha = brightness;
        context.drawImage(starGlow, x - size / 2, y - size / 2, size, size);
        context.globalAlpha = 1;
      }
      if (
        star.sparkleEnabled &&
        state.skyTime >= star.sparkleAt &&
        state.skyTime <= star.sparkleAt + star.sparkleDuration
      ) {
        const phase = (state.skyTime - star.sparkleAt) / star.sparkleDuration,
          pulse = Math.pow(Math.sin(Math.PI * phase), 2) * brightness,
          length = (3 + 5 * pulse) * scale;
        context.save();
        context.globalAlpha = pulse;
        context.lineWidth = 0.65 * scale;
        context.strokeStyle = "#eaf3ff";
        context.shadowColor = "#d5e8ff";
        context.shadowBlur = 3 * scale;
        context.beginPath();
        context.moveTo(x - length * 0.65, y);
        context.lineTo(x + length * 0.65, y);
        context.moveTo(x, y - length);
        context.lineTo(x, y + length);
        context.stroke();
        context.restore();
      }
    }

    const cycle = Math.floor(state.skyTime / 13),
      phase = state.skyTime % 13;
    if (phase > 8 && phase < 9.1) {
      const t = (phase - 8) / 1.1,
        x = w * (0.18 + (cycle % 4) * 0.16 + t * 0.24),
        y = horizon * (0.12 + t * 0.72),
        trail = context.createLinearGradient(x - w * 0.075, y - horizon * 0.18, x, y);
      trail.addColorStop(0, "rgba(225,235,255,0)");
      trail.addColorStop(1, "rgba(240,246,255,.9)");
      context.strokeStyle = trail;
      context.lineWidth = (w / 1440) * 1.5;
      context.beginPath();
      context.moveTo(x - w * 0.075, y - horizon * 0.18);
      context.lineTo(x, y);
      context.stroke();
    }
    context.restore();
  }

  function renderScene(context, x, w, h) {
    drawFloor(context, w, h);
    drawStars(context, w, h);
    drawTarget(context, x, w, h);
  }

  function draw() {
    if (image.complete && image.naturalWidth)
      renderScene(ctx, state.x, canvas.width, canvas.height);
  }
  // 화면 크기에 맞춰 캔버스를 갱신하되 실시간 해상도 배율은 1.5로 제한합니다.
  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(stage.clientWidth * ratio);
    canvas.height = Math.round(stage.clientHeight * ratio);
    draw();
  }
  new ResizeObserver(resize).observe(stage);
  window.addEventListener("resize", resize, { passive: true });
  image.onload = resize;
  // 활성 탭에서만 과녁 이동과 별 애니메이션을 반복합니다. 촬영 중에는 장면을 멈춥니다.
  function tick(time) {
    window.webSound?.rail(
      state.active && !state.busy && !document.hidden
        ? (Math.abs(state.velocity) * stage.clientWidth) / 50
        : 0,
    );
    raf = 0;
    if (!state.active || document.hidden) return;
    const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
    last = time;
    if (!state.busy) {
      state.entryElapsed += dt;
      state.skyTime += dt;
      const v = (state.direction * state.speed * 50) / Math.max(stage.clientWidth, 1);
      state.velocity += (v - state.velocity) * (1 - Math.exp(-dt * 12));
      state.x += state.velocity * dt;
      if (state.x > 0.83) {
        state.x = 0.83;
        state.direction = -1;
      }
      if (state.x < 0.17) {
        state.x = 0.17;
        state.direction = 1;
      }
      draw();
    }
    raf = requestAnimationFrame(tick);
  }
  function shutterLabel(speed) {
    return speed < 1 ? Math.round(1 / speed) + " s" : "1/" + speed + " s";
  }
  // 셔터 다이얼·슬라이더·시간 바를 같은 값으로 표시합니다.
  function sync() {
    ui.timeValue.textContent = shutterLabel(speeds[state.shutter]);
    ui.timeInput.value = state.shutter;
    ui.speedValue.textContent = state.speed.toFixed(1) + " m/s";
    ui.durationValue.textContent = shutterLabel(speeds[state.shutter]).replace(" s", "초");
    ui.durationDisplay.setAttribute("aria-label", "셔터 열림 시간 " + ui.durationValue.textContent);
    const seconds = 1 / speeds[state.shutter],
      fraction = Math.max(0, Math.min(1, Math.log(seconds * 8000) / Math.log(60 * 8000)));
    ui.exposureFill.style.width = 4 + fraction * 96 + "%";
  }
  function lockCaptureControls(locked) {
    panel
      .querySelectorAll(".shutter-training-controls input,.training-shoot,.shutter-theme")
      .forEach((node) => (node.disabled = locked));
  }

  function adjust(delta) {
    state.shutter = Math.max(0, Math.min(speeds.length - 1, state.shutter + delta));
    sync();
  }
  ui.timeInput.oninput = (e) => {
    state.shutter = +e.target.value;
    sync();
    document.dispatchEvent(
      new CustomEvent("shutter-training-dial", { detail: { value: state.shutter } }),
    );
    window.webSound?.play("dial");
  };
  ui.speedInput.oninput = (e) => {
    state.speed = +e.target.value;
    sync();
  };
  sync();
  let selectedPhotoIndex = -1;
  function choosePhoto(i, source = null) {
    const photo = state.photos[i];
    if (!photo) return;
    cancelAlbumMotion();
    selectedPhotoIndex = i;
    albumUI.remove.disabled = false;
    albumUI.selected.src = photo.url;
    albumUI.selected.hidden = false;
    albumUI.caption.textContent =
      shutterLabel(photo.shutter) + " · " + photo.speed.toFixed(1) + " m/s";
    albumUI.empty.hidden = true;
    albumUI.thumbs
      .querySelectorAll("button")
      .forEach((button, n) => button.setAttribute("aria-pressed", String(i === n)));
    if (!source) return;
    const from = source.querySelector("img").getBoundingClientRect();
    albumSource = source;
    albumScrollTop = albumUI.body.scrollTop;
    albumUI.body.scrollTop = 0;
    albumUI.viewer.hidden = false;
    if (!lightbox.open) lightbox.showModal();
    sharedPhoto(from, albumUI.selected.getBoundingClientRect(), photo.url, 700, () =>
      zoomClose.focus({ preventScroll: true }),
    );
  }
  function closePhoto() {
    if (albumUI.viewer.hidden) return;
    const from = (albumGhost || albumUI.selected).getBoundingClientRect(),
      photo = state.photos[selectedPhotoIndex],
      source = albumSource;
    cancelAlbumMotion();
    albumUI.viewer.hidden = true;
    albumUI.body.scrollTop = albumScrollTop;
    if (!source?.isConnected || !photo) {
      if (lightbox.open) lightbox.close();
      return;
    }
    const destination = source.querySelector("img").getBoundingClientRect();
    // 축소가 끝날 때까지 최상위 확대 레이어를 유지합니다.
    // 글라스 앨범 안에 fixed 이미지를 넣으면 backdrop-filter가 좌표 기준을 바꿔
    // 썸네일을 빗나가므로, 확대 때와 같은 화면 좌표에서 정확히 되돌립니다.
    sharedPhoto(from, destination, photo.url, 600, () => {
      if (lightbox.open) lightbox.close();
      source.focus({ preventScroll: true });
    });
  }
  albumUI.back.onclick = closePhoto;
  function renderAlbum(index = state.photos.length - 1) {
    cancelAlbumMotion();
    tiltResets.forEach((reset) => reset());
    tiltResets = [];
    albumUI.viewer.hidden = true;
    albumSource = null;
    albumUI.thumbs.replaceChildren();
    state.photos.forEach((photo, i) => {
      const button = document.createElement("button");
      button.className = "album-photo-card";
      button.setAttribute(
        "aria-label",
        "사진 " + (i + 1) + " 확대 · " + shutterLabel(photo.shutter),
      );
      const visual = document.createElement("div"),
        img = document.createElement("img"),
        info = document.createElement("div");
      visual.className = "album-card-visual";
      img.src = photo.url;
      img.alt = "촬영 사진 " + (i + 1);
      visual.append(img);
      info.className = "album-card-info";
      const number = document.createElement("span"),
        setting = document.createElement("span");
      number.textContent = String(i + 1).padStart(2, "0");
      setting.textContent = shutterLabel(photo.shutter) + " / " + photo.speed.toFixed(1) + " m/s";
      info.append(number, setting);
      button.append(visual, info);
      button.onclick = () => choosePhoto(i, button);
      albumUI.thumbs.append(button);
      tiltResets.push(attachTilt(button, visual));
    });
    ui.albumCount.textContent = state.photos.length;
    albumUI.total.textContent = String(state.photos.length).padStart(2, "0") + " PHOTOS";
    if (state.photos.length) choosePhoto(Math.max(0, Math.min(index, state.photos.length - 1)));
    else {
      selectedPhotoIndex = -1;
      albumUI.selected.hidden = true;
      albumUI.selected.removeAttribute("src");
      albumUI.caption.textContent = "";
      albumUI.empty.hidden = false;
      albumUI.remove.disabled = true;
    }
  }
  function openAlbum() {
    renderAlbum();
    if (!dialog.open) dialog.showModal();
  }
  albumUI.remove.onclick = () => {
    if (selectedPhotoIndex < 0) return;
    state.photos.splice(selectedPhotoIndex, 1);
    renderAlbum(selectedPhotoIndex);
  };
  ui.albumButton.onclick = openAlbum;
  let lampTimers = [];
  // 불을 끌 때 카메라 위 조명이 짧게 깜박인 뒤 켜지는 연출입니다.
  function startLamp() {
    lampTimers.forEach(clearTimeout);
    lampTimers = [];
    state.lamp = state.dark ? 0 : 1;
    ui.lampPool.style.opacity = state.dark ? state.lamp : 0;
    window.CameraExplorer?.refreshLighting();
    if (state.dark) {
      const frames = [
        [120, 0.9],
        [280, 0],
        [620, 1],
      ];
      for (const [delay, value] of frames)
        lampTimers.push(
          setTimeout(() => {
            state.lamp = value;
            ui.lampPool.style.opacity = state.active && state.dark ? value : 0;
            window.CameraExplorer?.refreshLighting();
          }, delay),
        );
    }
  }
  const theme = ui.themeButton;
  theme.onclick = () => {
    state.dark = !state.dark;
    if (state.dark) {
      state.starRevealStart = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? -1000
        : performance.now();
      for (const star of stars) {
        star.revealDelay = 0.04 + Math.random() * 0.18;
        star.revealRandom = Math.random();
      }
    }
    document.body.classList.toggle("shutter-dark", state.active && state.dark);
    theme.querySelector("img").src = "images/" + (state.dark ? "sun" : "moon") + ".svg";
    theme.setAttribute("aria-pressed", String(state.dark));
    theme.setAttribute("aria-label", state.dark ? "불켜기" : "불끄기");
    theme.querySelector("span").textContent = state.dark ? "불켜기" : "불끄기";
    window.webSound?.play(state.dark ? "light-off" : "light-on");
    startLamp();
    draw();
  };
  // 흰색 플래시부터 즉시 보여준 뒤 노출 시간 바를 진행합니다. 60초 노출은 최대 3초로 압축합니다.
  function capture() {
    if (!state.active || state.busy || !image.naturalWidth) return;
    state.busy = true;
    const seconds = 1 / speeds[state.shutter],
      previewSeconds =
        seconds > 1
          ? Math.min(3, 1 + (2 * Math.log(seconds)) / Math.log(60))
          : Math.max(0.2, seconds);
    timerAnimation?.cancel();
    timerAnimation = ui.exposureFill.animate(
      [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 0 100%)" }],
      {
        duration: previewSeconds * 1000,
        easing: "linear",
        fill: "forwards",
      },
    );
    ui.timerNote.hidden = seconds <= previewSeconds;
    lockCaptureControls(true);
    document.dispatchEvent(new Event("shutter-training-hint-dismiss"));
    window.webSound?.rail(0);
    ui.shootButton.disabled = true;
    const flash = document.querySelector(".lens-shutter-flash");
    flash.getAnimations().forEach((a) => a.cancel());
    flash.style.opacity = "0";
    flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out" });
    const exposureEnds = performance.now() + previewSeconds * 1000;
    captureFrame = requestAnimationFrame(() => {
      captureFrame = requestAnimationFrame(() => {
        captureFrame = 0;
        if (!state.active || !state.busy) return;
        exposureTimer = setTimeout(
          () => {
            exposureTimer = 0;
            if (state.active && state.busy) processCapture();
          },
          Math.max(0, exposureEnds - performance.now()),
        );
      });
    });
  }
  // 가로 잔상 계산: 원본 RGBA 바이트를 읽으며 색상×투명도 합계를 이동시킵니다.
  // 별도의 Float32 원본 사본이 없어 800만 화소 촬영 시 약 128MB의 임시 메모리를 절약합니다.
  // 투명도까지 함께 평균 내므로 과녁 가장자리에 검은 테두리가 생기지 않습니다.
  function blurHorizontal(source, result, width, height, radius) {
    const count = radius * 2 + 1;
    for (let y = 0; y < height; y++) {
      const row = y * width * 4,
        sums = [0, 0, 0, 0];
      for (let k = -radius; k <= radius; k++) {
        const at = row + Math.max(0, Math.min(width - 1, k)) * 4,
          alpha = source[at + 3];
        for (let c = 0; c < 3; c++) sums[c] += source[at + c] * alpha;
        sums[3] += alpha;
      }
      for (let x = 0; x < width; x++) {
        const at = row + x * 4;
        for (let c = 0; c < 3; c++) result[at + c] = sums[3] ? sums[c] / sums[3] : 0;
        result[at + 3] = sums[3] / count;
        const remove = row + Math.max(0, x - radius) * 4,
          add = row + Math.min(width - 1, x + radius + 1) * 4,
          removeAlpha = source[remove + 3],
          addAlpha = source[add + 3];
        for (let c = 0; c < 3; c++)
          sums[c] += source[add + c] * addAlpha - source[remove + c] * removeAlpha;
        sums[3] += addAlpha - removeAlpha;
      }
    }
  }
  // 고해상도 PNG를 만듭니다. 실제 설정 시간으로 잔상을 계산하며, 압축된 대기 시간과는 별개입니다.
  function processCapture() {
    const aspect = stage.clientHeight / Math.max(1, stage.clientWidth),
      captureRatio = Math.min(2, Math.max(1.5, devicePixelRatio || 1)),
      w = Math.max(
        1,
        Math.round(Math.min(stage.clientWidth * captureRatio, 3840, Math.sqrt(8000000 / aspect))),
      ),
      h = Math.max(1, Math.round(w * aspect)),
      shot = document.createElement("canvas");
    shot.width = w;
    shot.height = h;
    const sc = shot.getContext("2d", { willReadFrequently: true }),
      travel = state.velocity / speeds[state.shutter];
    sc.imageSmoothingEnabled = true;
    sc.imageSmoothingQuality = "high";
    drawTarget(sc, state.x, w, h);
    const kernel = Math.max(1, Math.min(w * 2, Math.round(Math.abs(travel * w)))),
      radius = Math.floor(kernel / 2);
    if (kernel > 1) {
      const pixels = sc.getImageData(0, 0, w, h),
        result = sc.createImageData(w, h);
      blurHorizontal(pixels.data, result.data, w, h, radius);
      sc.putImageData(result, 0, 0);
    }
    const background = document.createElement("canvas");
    background.width = w;
    background.height = h;
    const backgroundContext = background.getContext("2d");
    drawFloor(backgroundContext, w, h);
    drawStars(backgroundContext, w, h, 1 / speeds[state.shutter]);
    backgroundContext.drawImage(shot, 0, 0);
    sc.clearRect(0, 0, w, h);
    sc.drawImage(background, 0, 0);
    const url = shot.toDataURL("image/png");
    state.photos.push({ url, shutter: speeds[state.shutter], speed: state.speed, travel });
    if (state.photos.length > 30) state.photos.shift();
    transfer = document.createElement("img");
    transfer.className = "shutter-photo-transfer";
    transfer.src = url;
    transfer.alt = "";
    stage.append(transfer);
    holdTimer = setTimeout(() => {
      if (!state.active) return;
      const album = ui.albumButton.getBoundingClientRect(),
        r = stage.getBoundingClientRect(),
        tx = album.left + album.width / 2 - r.left - r.width / 2,
        ty = album.top + album.height / 2 - r.top - r.height / 2;
      transfer.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          { transform: "translate(" + tx + "px," + ty + "px) scale(.06)", opacity: 0.4 },
        ],
        { duration: 700, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" },
      );
      flightTimer = setTimeout(() => {
        transfer?.remove();
        transfer = null;
        state.busy = false;
        timerAnimation?.cancel();
        timerAnimation = null;
        lockCaptureControls(false);
        ui.timerNote.hidden = true;
        ui.albumCount.textContent = state.photos.length;
        ui.albumButton.animate(
          [{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }],
          { duration: 300 },
        );
        last = 0;
      }, 700);
    }, 500);
  }
  ui.shootButton.onclick = () => {
    if (!state.busy) {
      window.webSound?.play("shutter");
      capture();
    }
  };
  document.addEventListener("shutter-training-shoot", capture);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pressResets.forEach((reset) => reset());
      tiltResets.forEach((reset) => reset());
      window.webSound?.rail(0);
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    } else if (state.active && !raf) raf = requestAnimationFrame(tick);
  });
  return {
    state,
    adjust,
    capture,
    openAlbum,
    update(active) {
      if (state.active === active) return;
      state.active = active;
      if (!active) window.webSound?.rail(0);
      document.body.classList.toggle("shutter-dark", active && state.dark);
      window.CameraExplorer?.refreshLighting();
      if (active) {
        state.entryElapsed = matchMedia("(prefers-reduced-motion: reduce)").matches ? 2 : 0;
        resize();
        last = 0;
        if (!raf) raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
        cancelAnimationFrame(captureFrame);
        captureFrame = 0;
        clearTimeout(exposureTimer);
        exposureTimer = 0;
        timerAnimation?.cancel();
        timerAnimation = null;
        const flash = document.querySelector(".lens-shutter-flash");
        flash.getAnimations().forEach((a) => a.cancel());
        flash.style.opacity = "0";
        clearTimeout(holdTimer);
        clearTimeout(flightTimer);
        transfer?.remove();
        transfer = null;
        state.busy = false;
        lockCaptureControls(false);
        ui.timerNote.hidden = true;
        ui.albumCount.textContent = state.photos.length;
        pressResets.forEach((reset) => reset());
        if (dialog.open) closeAlbum();
      }
    },
  };
};
