/** 49 Turn의 드래그에 유연한 종이 곡면과 감속을 더한 설명서입니다. */
(() => {
  const stage = document.querySelector(".stage");
  if (!stage) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const trigger = document.createElement("button");
  trigger.className = "manual-trigger";
  trigger.type = "button";
  trigger.hidden = true;
  trigger.setAttribute("aria-label", "카메라 설명서 열기");
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.innerHTML = '<span class="manual-mark" aria-hidden="true"><i></i></span>';
  const dialog = document.createElement("dialog");
  dialog.className = "manual-dialog";
  dialog.setAttribute("aria-labelledby", "manual-title");
  dialog.innerHTML =
    '<header class="manual-heading"><h2 id="manual-title">X-T3 / FIELD GUIDE</h2><button class="manual-close" type="button" aria-label="설명서 닫기">×</button></header><div class="manual-book" tabindex="0" role="group" aria-label="4페이지 설명서. 좌우로 드래그하거나 방향키로 넘기세요."><div class="manual-base manual-left"><img src="./images/1.png" alt="1페이지: 조리개와 심도 설명" draggable="false"></div><div class="manual-base manual-right"><img src="./images/4.png" alt="4페이지: 장노출 설명" draggable="false"></div><div class="manual-leaf"><div class="manual-face manual-front"><img src="./images/2.png" alt="2페이지: 아웃포커싱 설명" draggable="false"><i aria-hidden="true"></i></div><div class="manual-face manual-back"><img src="./images/3.png" alt="3페이지: 셔터 스피드 설명" draggable="false"><i aria-hidden="true"></i></div></div></div><footer class="manual-footer"><button class="manual-prev" type="button" aria-label="이전 펼침면">←</button><span class="manual-page-count" aria-live="polite">01 — 02 / 04</span><button class="manual-next" type="button" aria-label="다음 펼침면">→</button></footer>';
  document.body.append(trigger, dialog);
  const book = dialog.querySelector(".manual-book"),
    leaf = dialog.querySelector(".manual-leaf");
  const shades = [...leaf.querySelectorAll("i")],
    previous = dialog.querySelector(".manual-prev"),
    next = dialog.querySelector(".manual-next");
  const count = dialog.querySelector(".manual-page-count"),
    close = dialog.querySelector(".manual-close");
  const viewport = document.createElement("div");
  viewport.className = "manual-book-viewport";
  book.before(viewport);
  viewport.append(book);
  // 세로 방향으로는 굽히지 않고, 가로 방향만 일정한 곡률로 연결합니다.
  const columns = 48,
    rows = 1,
    paper = document.createElement("div");
  paper.className = "manual-paper";
  paper.setAttribute("aria-hidden", "true");
  const tiles = Array.from({ length: columns * rows }, () => {
    const tile = document.createElement("div");
    tile.className = "manual-paper-tile";
    paper.append(tile);
    return tile;
  });
  leaf.append(paper);
  let pageWidth = 0,
    pageHeight = 0,
    zoomed = false,
    turnFrom = 0,
    gesture = null,
    suppressClick = false;
  function measurePaper() {
    pageWidth = book.clientWidth / 2;
    pageHeight = book.clientHeight;
    tiles.forEach((tile) => {
      tile.style.width = pageWidth / columns + 0.6 + "px";
      tile.style.height = pageHeight / rows + 0.6 + "px";
      tile.style.backgroundSize = pageWidth + "px " + pageHeight + "px";
    });
  }
  // 사각형 투영: 한 조각의 네 모서리를 곡면 위의 투시 좌표에 정확히 연결합니다.
  function surfaceMatrix(points, width, height) {
    // 옆면을 향해 접힌 작은 조각은 화면에서 뒤집힐 수 있습니다. 투영 특이점은 그리지 않습니다.
    const cross = points.map((p, i) => {
      const q = points[(i + 1) % 4],
        r = points[(i + 2) % 4];
      return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
    });
    if (cross.some((v) => v <= 0.001)) return null;
    const [a, b, c, d] = points;
    const dx1 = b.x - c.x,
      dx2 = d.x - c.x,
      dx3 = a.x - b.x + c.x - d.x;
    const dy1 = b.y - c.y,
      dy2 = d.y - c.y,
      dy3 = a.y - b.y + c.y - d.y;
    const determinant = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(determinant) < 1e-8) return null;
    const g = (dx3 * dy2 - dx2 * dy3) / determinant,
      h = (dx1 * dy3 - dx3 * dy1) / determinant;
    if (Math.min(1 + g * 1.04, 1 + (g + h) * 1.04, 1 + h * 1.04) < 0.08) return null;
    return (
      "matrix3d(" +
      [
        (b.x - a.x + g * b.x) / width,
        (b.y - a.y + g * b.y) / width,
        0,
        g / width,
        (d.x - a.x + h * d.x) / height,
        (d.y - a.y + h * d.y) / height,
        0,
        h / height,
        0,
        0,
        1,
        0,
        a.x,
        a.y,
        0,
        1,
      ].join(",") +
      ")"
    );
  }
  function drawPaper(progress) {
    const envelope = Math.sin(progress * Math.PI),
      width = pageWidth / columns,
      height = pageHeight / rows;
    const depth = Math.max(1800, pageWidth * 4),
      grid = [];
    // 일정한 곡률의 원통 곡면: 위아래를 따로 비틀지 않아 종이의 길이와 직선이 유지됩니다.
    // 책등 쪽 접선이 먼저 회전하고 바깥 끝이 따라오는 완만한 C자입니다.
    const curvature = (turnFrom === 0 ? 1 : -1) * 1.05 * envelope;
    const tangentAtSpine = -progress * Math.PI - curvature / 2;
    const edge = Array.from({ length: columns + 1 }, (_, i) => {
      const u = i / columns,
        tangent = tangentAtSpine + curvature * u;
      const x =
        Math.abs(curvature) < 1e-6
          ? u * pageWidth * Math.cos(tangentAtSpine)
          : (pageWidth * (Math.sin(tangent) - Math.sin(tangentAtSpine))) / curvature;
      const z =
        Math.abs(curvature) < 1e-6
          ? -u * pageWidth * Math.sin(tangentAtSpine)
          : (pageWidth * (Math.cos(tangent) - Math.cos(tangentAtSpine))) / curvature;
      return { x, z };
    });
    for (let j = 0; j <= rows; j++) {
      const y = (j / rows) * pageHeight;
      grid.push(
        edge.map(({ x, z }) => {
          const perspective = depth / (depth - z);
          return { x: x * perspective, y: pageHeight / 2 + (y - pageHeight / 2) * perspective, z };
        }),
      );
    }
    tiles.forEach((tile, k) => {
      const j = Math.floor(k / columns),
        i = k % columns;
      let corners = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
      const a = corners[0],
        b = corners[1],
        d = corners[3];
      const back = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0;
      if (back) corners = [corners[1], corners[0], corners[3], corners[2]];
      const transform = surfaceMatrix(corners, width, height);
      tile.style.display = transform ? "block" : "none";
      if (!transform) return;
      tile.style.transform = transform;
      tile.style.zIndex = String(Math.round(corners.reduce((sum, p) => sum + p.z, 0) / 4));
      tile.style.backgroundImage = 'url("./images/' + (back ? "3" : "2") + '.png")';
      tile.style.backgroundPosition =
        -(back ? columns - 1 - i : i) * width + "px " + -j * height + "px";
      tile.style.filter =
        "brightness(" + (1 - 0.13 * envelope + 0.035 * Math.cos((i / columns) * Math.PI)) + ")";
    });
  }
  let angle = 0,
    turned = false,
    held = null,
    frame = 0;
  function controls() {
    previous.disabled = !turned || !!held || !!frame;
    next.disabled = turned || !!held || !!frame;
    count.textContent = turned ? "03 — 04 / 04" : "01 — 02 / 04";
    dialog.dataset.spread = turned ? "2" : "1";
  }
  function draw(value) {
    angle = value;
    const bending = angle < -0.01 && angle > -179.99 && !reduced.matches;
    leaf.classList.toggle("is-bending", bending);
    leaf.style.transform = bending ? "none" : "rotateY(" + angle + "deg)";
    if (bending) drawPaper(-angle / 180);
    leaf.style.zIndex = angle !== 0 && angle !== -180 ? "100" : turned ? "10" : "50";
    const shade = Math.max(0, Math.sin((-angle * Math.PI) / 180) * 0.9);
    shades.forEach((el) => (el.style.opacity = String(shade)));
  }
  // 자동 넘김과 놓은 후의 정착은 원본 Turn과 같은 감속 곡선입니다.
  function settle(target, duration) {
    cancelAnimationFrame(frame);
    frame = 0;
    if (reduced.matches || Math.abs(target - angle) < 0.001) {
      turned = target === -180;
      draw(target);
      controls();
      return;
    }
    const from = angle,
      start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      draw(from + (target - from) * ease);
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        turned = target === -180;
        draw(target);
        controls();
      }
    }
    frame = requestAnimationFrame(tick);
    controls();
  }
  function turn(forward) {
    if (held || frame || (forward ? turned : !turned)) return;
    turnFrom = forward ? 0 : 1;
    settle(forward ? -180 : 0, 1100);
  }
  previous.onclick = () => turn(false);
  next.onclick = () => turn(true);
  book.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    turn(event.key === "ArrowRight");
  });
  book.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || held) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    const box = book.getBoundingClientRect(),
      spine = box.left + box.width / 2;
    if (event.clientX >= spine === turned) return;
    cancelAnimationFrame(frame);
    frame = 0;
    turnFrom = turned ? 1 : 0;
    held = { id: event.pointerId, spine, width: box.width / 2, original: turned };
    book.setPointerCapture(event.pointerId);
    book.focus({ preventScroll: true });
    controls();
  });
  book.addEventListener("pointermove", (event) => {
    if (
      gesture &&
      gesture.id === event.pointerId &&
      Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 6
    )
      gesture.moved = true;
    if (!held || held.id !== event.pointerId || !gesture?.moved) return;
    // 페이지 끝이 포인터를 따릅니다: 오른쪽 0°, 책등 -90°, 왼쪽 -180°.
    const x = Math.max(-1, Math.min(1, (event.clientX - held.spine) / held.width));
    draw((-Math.acos(x) * 180) / Math.PI);
  });
  function release(event) {
    if (!held && (!gesture || gesture.id !== event.pointerId)) return;
    const tap =
      gesture && gesture.id === event.pointerId && !gesture.moved && event.type === "pointerup";
    suppressClick = !tap;
    gesture = null;
    if (tap && held) {
      held = null;
      if (book.hasPointerCapture(event.pointerId)) book.releasePointerCapture(event.pointerId);
      controls();
      return;
    }
    if (!held || held.id !== event.pointerId) return;
    const target =
      event.type === "pointercancel" || event.type === "lostpointercapture"
        ? held.original
          ? -180
          : 0
        : angle < -90
          ? -180
          : 0;
    held = null;
    if (book.hasPointerCapture(event.pointerId)) book.releasePointerCapture(event.pointerId);
    settle(target, 550);
  }
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) =>
    book.addEventListener(type, release),
  );
  function setZoom(value, event) {
    // 책 자체를 확대하고 클릭한 종이의 지점이 화면에서 움직이지 않게 고정합니다.
    const rect = book.getBoundingClientRect();
    const matrix = new DOMMatrixReadOnly(getComputedStyle(book).transform);
    if (value && matrix.a < 1.001) {
      const x = event ? ((event.clientX - rect.left) / rect.width) * 100 : 50;
      const y = event ? ((event.clientY - rect.top) / rect.height) * 100 : 50;
      book.style.transformOrigin = x + "% " + y + "%";
    }
    zoomed = value;
    dialog.classList.toggle("is-zoomed", zoomed);
    book.setAttribute(
      "aria-label",
      "4페이지 설명서. 클릭으로 " +
        (zoomed ? "원래 크기로 축소" : "1.5배 확대") +
        ", 좌우로 드래그하면 페이지 넘김",
    );
  }
  book.addEventListener("click", (event) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (frame || held) return;
    setZoom(!zoomed, event);
  });
  book.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (!frame && !held) setZoom(!zoomed);
  });
  function reset() {
    gesture = null;
    suppressClick = false;
    zoomed = false;
    book.style.transition = "none";
    dialog.classList.remove("is-zoomed");
    book.getBoundingClientRect();
    book.style.transition = "";
    viewport.scrollLeft = viewport.scrollTop = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    const pointer = held;
    held = null;
    if (pointer && book.hasPointerCapture(pointer.id)) book.releasePointerCapture(pointer.id);
    turned = false;
    draw(0);
    controls();
  }
  trigger.onclick = () => {
    reset();
    dialog.showModal();
    measurePaper();
    book.focus({ preventScroll: true });
    if (!reduced.matches)
      dialog.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 240, easing: "ease-out" },
      );
  };
  close.onclick = () => dialog.close();
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    reset();
    if (!trigger.hidden) trigger.focus({ preventScroll: true });
  });
  // 탭 밖으로 나가면 닫고 첫 펼침면으로 복원합니다.
  function updateVisibility() {
    trigger.hidden = !stage.classList.contains("stage-2") && !stage.classList.contains("stage-3");
    if (trigger.hidden && dialog.open) dialog.close();
  }
  new MutationObserver(updateVisibility).observe(stage, {
    attributes: true,
    attributeFilter: ["class"],
  });
  // 마크의 실제 오른쪽 면을 상단 진행바 전체 선의 오른쪽 끝에 맞춥니다.
  const progressLine = document.querySelector(".progress");
  function alignMark() {
    if (!progressLine) return;
    const right = progressLine.getBoundingClientRect().right;
    const padding = parseFloat(getComputedStyle(trigger).paddingRight) || 0;
    trigger.style.right = window.innerWidth - right - padding + "px";
  }
  if (progressLine) new ResizeObserver(alignMark).observe(progressLine);
  window.addEventListener("resize", alignMark, { passive: true });
  new ResizeObserver(() => {
    if (dialog.open) {
      measurePaper();
      draw(angle);
    }
  }).observe(book);
  updateVisibility();
  alignMark();
  reset();
  // SVG 하나의 마스크 내부에서 색을 바꾸어 검정 가장자리 중첩을 방지합니다.
  const mark = trigger.querySelector(".manual-mark");
  trigger.addEventListener("pointerenter", (event) => {
    const box = mark.getBoundingClientRect();
    mark.style.setProperty("--mark-x", event.clientX - box.left + "px");
    mark.style.setProperty("--mark-y", event.clientY - box.top + "px");
  });
})();
