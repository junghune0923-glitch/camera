/**
 * 3번 탭의 레일, 과녁 위치, 투시, 등장 모션을 담당합니다.
 * 거리 값(m)을 화면 좌표(px)로 바꾸는 project()가 바닥 그리드와 레일을 일치시킵니다.
 */
window.createFocusRails = ({ stage, lab, onDistanceChange }) => {
  const ns = "http://www.w3.org/2000/svg",
    rails = document.createElementNS(ns, "svg");
  rails.classList.add("focus-floor-rails");
  rails.setAttribute("aria-hidden", "true");
  stage.prepend(rails);
  // 화면 투시는 유지하고, 기존 깊이 3칸 위치를 실제 거리 1m로 정의합니다.
  const distanceOffset = 2,
    minDepth = 1 + distanceOffset,
    maxDepth = 20;
  const measuredDistance = (depth) => depth - distanceOffset;
  const lanes = [0, -4, 4],
    targets = [...lab.querySelectorAll(".hanging-target")].map((element, i) => {
      element.classList.add("rail-mounted-target");
      element.querySelector(":scope>img")?.remove();
      const controls = document.createElement("div");
      controls.className = "focus-rail-controls";
      controls.innerHTML =
        '<button type="button" data-step="1" aria-label="과녁을 뒤로 한 칸 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4L22 20H2Z"/></svg></button><output></output><button type="button" data-step="-1" aria-label="과녁을 앞으로 한 칸 이동"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4H22L12 20Z"/></svg></button>';
      element.prepend(controls);
      const post = document.createElement("div");
      post.className = "focus-target-post";
      element.append(post);
      const boardEdge = document.createElementNS(ns, "svg");
      boardEdge.classList.add("focus-board-edges");
      boardEdge.setAttribute("aria-hidden", "true");
      element.querySelector(".target-detail").prepend(boardEdge);
      const upright = document.createElement("div");
      upright.className = "focus-target-upright";
      upright.append(element.querySelector(".target-detail"), post);
      const reveal = document.createElement("div");
      reveal.className = "focus-target-reveal";
      reveal.append(upright);
      element.append(reveal);
      const carriage = document.createElement("div");
      carriage.className = "focus-target-carriage";
      carriage.innerHTML = "<i></i><i></i>";
      element.append(carriage);
      const shadow = document.createElement("div");
      shadow.className = "focus-rail-shadow";
      shadow.hidden = true;
      const target = {
        element,
        controls,
        paper: element.querySelector(".target-detail"),
        upright,
        status: element.querySelector(".target-focus-status"),
        edges: boardEdge,
        distanceLabel: controls.querySelector("output"),
        nearButton: controls.querySelector('[data-step="-1"]'),
        farButton: controls.querySelector('[data-step="1"]'),
        shadow,
        lane: lanes[i],
        distance: +element.dataset.distance,
        current: +element.dataset.distance,
        from: 0,
        start: 0,
        moving: false,
      };
      element.dataset.distance = String(measuredDistance(target.current));
      controls.querySelectorAll("button").forEach(
        (button) =>
          (button.onclick = (e) => {
            e.stopPropagation();
            move(target, +button.dataset.step);
          }),
      );
      return target;
    });
  let active = false,
    raf = 0,
    entranceAnimations = [],
    railAnimations = [],
    railEntryStart = 0,
    railFrame = 0,
    occlusionFrame = 0;
  for (let i = 0; i < 3; i++) {
    try {
      CSS.registerProperty({
        name: "--focus-shadow-" + i,
        syntax: "<number>",
        inherits: true,
        initialValue: "1",
      });
    } catch {}
  }
  const portrait = () => document.documentElement.classList.contains("camera-mobile-portrait");
  const boardScale = () => (portrait() ? 1.6 : 1);
  const factor = (d) => 1 / (1 + d * 0.32);
  // 1점 투시 계산: 멀수록 f가 작아져 중심 소실점으로 모이고 작게 보입니다.
  function project(lane, d, w, h) {
    const f = factor(d);
    return {
      x: w / 2 + lane * w * 0.12 * f,
      y: (h * 190) / 600 + ((h * 410) / 600) * f - (portrait() ? h * 0.065 : 0),
      f,
    };
  }
  const cameraShadow = document.createElement("div");
  cameraShadow.className = "focus-camera-floor-shadow";
  stage.prepend(cameraShadow);
  // 바닥과 같은 투시로 금속 측면·홈·접점을 그립니다. 화면 크기가 바뀔 때 재생성합니다.
  function drawRails() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    rails.setAttribute("viewBox", "0 0 " + w + " " + h);
    let markup = "<defs>";
    for (let d = 0; d < 28; d++)
      markup +=
        '<filter id="focus-depth-' +
        d +
        '" x="-100%" y="-100%" width="300%" height="300%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="' +
        Math.round((0.15 + Math.pow(d / 27, 1.5) * 3.2) * 10) / 10 +
        '"/></filter>';
    markup += "</defs>";
    // Each extrusion face shares the floor projection, including its height above the floor.
    const railPoint = (lane, d, offset, lift) => {
      const q = project(lane + offset, d, w, h);
      return { x: q.x, y: q.y - lift * q.f };
    };
    const polygon = (points, color) =>
      '<polygon points="' +
      points.map((q) => q.x + "," + q.y).join(" ") +
      '" fill="' +
      color +
      '"/>';
    for (const lane of lanes) {
      for (let d = 27; d >= 0; d--) {
        const end = d + 1.015,
          opacity = (lane === 0 ? Math.min(0.9, 0.28 + d * 0.12) : 0.9) * Math.pow(1 - d / 29, 1.5);
        markup +=
          '<g class="focus-rail-section" data-depth="' +
          d +
          '" data-lane="' +
          lane +
          '" filter="url(#focus-depth-' +
          d +
          ')" opacity="' +
          opacity +
          '">';
        const strip = (left, right, lift, color) =>
          polygon(
            [
              railPoint(lane, d, left, lift),
              railPoint(lane, end, left, lift),
              railPoint(lane, end, right, lift),
              railPoint(lane, d, right, lift),
            ],
            color,
          );
        // Narrow contact shadow, aluminum outer walls, recessed channel, and copper contacts.
        markup += strip(-0.067, 0.071, -1, "#00000025");
        markup += polygon(
          [
            railPoint(lane, d, -0.058, 0),
            railPoint(lane, end, -0.058, 0),
            railPoint(lane, end, -0.058, 4),
            railPoint(lane, d, -0.058, 4),
          ],
          "#42474b",
        );
        markup += polygon(
          [
            railPoint(lane, d, 0.058, 0),
            railPoint(lane, end, 0.058, 0),
            railPoint(lane, end, 0.058, 4),
            railPoint(lane, d, 0.058, 4),
          ],
          "#23282b",
        );
        for (const [left, right, lift, color] of [
          [-0.058, -0.046, 4, "#adb1b2"],
          [-0.046, -0.028, 3.8, "#3b4145"],
          [-0.028, 0.028, 1, "#171b1e"],
          [-0.028, -0.021, 2, "#666a6b"],
          [-0.02, -0.015, 1.4, "#9c7861"],
          [-0.015, -0.011, 1.4, "#b2977d"],
          [0.011, 0.015, 1.4, "#b2977d"],
          [0.015, 0.02, 1.4, "#9c7861"],
          [0.021, 0.028, 2, "#61676a"],
          [0.028, 0.046, 3.8, "#343a3e"],
          [0.046, 0.058, 4, "#8d9497"],
        ])
          markup += strip(left, right, lift, color);
        // Raised retaining lips produce the crisp parallel highlights of an extruded track.
        markup += strip(-0.046, -0.041, 4.4, "#c0c4c5") + strip(0.041, 0.046, 4.4, "#72797d");
        markup += "</g>";
      }
    }
    markup +=
      '<defs><filter id="focus-ground-shadow-blur" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="3"/></filter><linearGradient id="focus-ground-shadow-fade" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs><g class="focus-ground-shadows"></g><g class="focus-ground-carriages"></g>';
    rails.innerHTML = markup;
  }

  // 과녁의 현재 거리에 따라 종이·받침대·그림자·버튼을 함께 배치합니다.

  function layout() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    let shadows = "",
      mounts = "";
    const pointList = (points) => points.map((p) => p.x + "," + p.y).join(" ");
    for (const t of targets) {
      const p = project(t.lane, t.current, w, h),
        width = w * 0.405 * p.f * boardScale(),
        paperHeight = width * 1.45,
        postHeight = 20 * p.f,
        elevation = 5 * p.f;
      t.element.style.left = p.x - width / 2 + "px";
      t.element.style.top = p.y - paperHeight - postHeight - elevation + "px";
      t.element.style.width = width + "px";
      t.element.style.height = paperHeight + postHeight + elevation + "px";
      t.element.style.zIndex = "auto";
      t.upright.style.zIndex = String(100 - Math.round(t.current));
      t.element.style.setProperty("--board-thickness", Math.max(1, width * 0.018) + "px");
      t.element.style.setProperty("--paper-height", paperHeight + "px");
      const frontLeft = p.x - width / 2,
        frontTop = p.y - paperHeight - postHeight - elevation,
        vx = w / 2,
        vy = (h * 190) / 600,
        depthRatio = factor(t.current + 0.09) / p.f,
        front = [
          { x: 0, y: 0 },
          { x: width, y: 0 },
          { x: width, y: paperHeight },
          { x: 0, y: paperHeight },
        ],
        back = front.map((q) => ({
          x: vx + (frontLeft + q.x - vx) * depthRatio - frontLeft,
          y: vy + (frontTop + q.y - vy) * depthRatio - frontTop,
        })),
        edgeSVG = t.edges;
      edgeSVG.setAttribute("viewBox", "0 0 " + width + " " + paperHeight);
      let edgeMarkup = "";
      for (const [a, b, visible, color] of [
        [0, 3, vx < frontLeft, "#b8b9b5"],
        [1, 2, vx > frontLeft + width, "#b8b9b5"],
        [0, 1, vy < frontTop, "#dededb"],
        [3, 2, vy > frontTop + paperHeight, "#b0b2ad"],
      ])
        if (visible)
          edgeMarkup +=
            '<polygon points="' +
            [front[a], front[b], back[b], back[a]].map((q) => q.x + "," + q.y).join(" ") +
            '" fill="' +
            color +
            '"/>';
      edgeSVG.innerHTML = edgeMarkup;
      t.element.style.setProperty("--post-height", postHeight + "px");
      t.element.style.setProperty("--carriage-height", elevation + "px");
      t.distanceLabel.textContent = measuredDistance(t.distance) + "m";
      t.nearButton.disabled = t.distance <= minDepth;
      t.farButton.disabled = t.distance >= maxDepth;
      const footprint = [
        project(t.lane - 1.6875, t.current + 0.04, w, h),
        project(t.lane + 1.6875, t.current + 0.04, w, h),
        project(t.lane + 1.9375, t.current + 4.8, w, h),
        project(t.lane - 1.4375, t.current + 4.8, w, h),
      ];
      shadows +=
        '<g class="focus-target-ground-shadow" style="opacity:var(--focus-shadow-' +
        targets.indexOf(t) +
        ',1)"><polygon points="' +
        pointList(footprint) +
        '" fill="url(#focus-ground-shadow-fade)" filter="url(#focus-ground-shadow-blur)"/>';
      shadows += "</g>";
      const ground = [
          project(t.lane - 0.15, t.current - 0.48, w, h),
          project(t.lane + 0.15, t.current - 0.48, w, h),
          project(t.lane + 0.15, t.current + 0.48, w, h),
          project(t.lane - 0.15, t.current + 0.48, w, h),
        ],
        top = ground.map((q) => ({ x: q.x, y: q.y - 5 * q.f }));
      mounts +=
        '<g style="filter:blur(' +
        (0.15 + Math.pow(t.current / 28, 1.5) * 3.2) +
        'px)"><polygon points="' +
        pointList([top[0], top[1], ground[1], ground[0]]) +
        '" fill="#292e31"/><polygon points="' +
        pointList([top[1], top[2], ground[2], ground[1]]) +
        '" fill="#363c40"/><polygon points="' +
        pointList(top) +
        '" fill="#646b70" stroke="#30373b" stroke-width=".6"/>';
      for (const side of [-1, 1]) {
        const q = project(t.lane, t.current + side * 0.29, w, h);
        mounts +=
          '<ellipse cx="' +
          q.x +
          '" cy="' +
          (q.y - 5 * q.f) +
          '" rx="' +
          Math.max(0.5, 2 * q.f) +
          '" ry="' +
          Math.max(0.3, 1.1 * q.f) +
          '" fill="#202629"/>';
      }
      mounts += "</g>";
    }
    rails.querySelector(".focus-ground-shadows").innerHTML = shadows;
    rails.querySelector(".focus-ground-carriages").innerHTML = mounts;
    updateOcclusion();
  }

  // 네 모서리가 원하는 투시 위치에 오도록 CSS matrix3d 변환을 계산합니다.

  function quadMatrix(
    width,
    height,
    destination,
    source = [
      [0, 0],
      [width, 0],
      [width, height],
      [0, height],
    ],
  ) {
    const rows = [];
    source.forEach(([x, y], i) => {
      const { x: u, y: v } = destination[i];
      rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    });
    for (let col = 0; col < 8; col++) {
      let pivot = col;
      for (let row = col + 1; row < 8; row++)
        if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
      [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
      const divisor = rows[col][col];
      if (Math.abs(divisor) < 1e-10) return "none";
      for (let k = col; k <= 8; k++) rows[col][k] /= divisor;
      for (let row = 0; row < 8; row++) {
        if (row === col) continue;
        const factor = rows[row][col];
        for (let k = col; k <= 8; k++) rows[row][k] -= factor * rows[col][k];
      }
    }
    const [a, b, c, d, e, f, g, h] = rows.map((row) => row[8]);
    return "matrix3d(" + [a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, c, f, 0, 1].join(",") + ")";
  }
  // Fold around the outer longitudinal edge, which stays on the floor throughout.
  // 바닥에 닿은 옆모서리를 고정한 채 레일 한 칸을 덮습니다. 뒤쪽부터 순서대로 시작합니다.
  function animateRailFold(segment, reduced) {
    const depth = +segment.dataset.depth,
      lane = +segment.dataset.lane,
      w = stage.clientWidth,
      h = stage.clientHeight,
      unit = w * 0.12,
      side = lane < 0 ? -1 : 1,
      hinge = side * 0.058,
      corners = [
        [-0.058, depth],
        [-0.058, depth + 1.015],
        [0.058, depth + 1.015],
        [0.058, depth],
      ],
      source = corners.map(([offset, d]) => {
        const q = project(lane + offset, d, w, h);
        return [q.x, q.y];
      }),
      start = railEntryStart + (reduced ? 0 : (27 - depth) * 45);
    let cancelled = false,
      finished = false;
    segment.style.transformBox = "view-box";
    segment.style.transformOrigin = "0 0";
    segment.style.willChange = "transform";
    function pose(progress) {
      const angle = ((1 - progress) * Math.PI) / 2,
        destination = corners.map(([offset, d]) => {
          const across = offset - hinge,
            q = project(lane + hinge + across * Math.cos(angle), d, w, h);
          return { x: q.x, y: q.y - Math.abs(across) * unit * Math.sin(angle) * q.f };
        });
      segment.style.transform = progress === 1 ? "none" : quadMatrix(w, h, destination, source);
    }
    segment.style.visibility = reduced ? "visible" : "hidden";
    pose(reduced ? 1 : 0);
    function update(time) {
      if (cancelled || finished) return false;
      if (!reduced && time < start) return true;
      segment.style.visibility = reduced || time >= start ? "visible" : "hidden";
      const progress = reduced ? 1 : Math.max(0, Math.min(1, (time - start) / 420));
      pose(Math.pow(progress, 2.5));
      finished = progress === 1;
      if (finished) segment.style.willChange = "auto";
      return !finished;
    }
    return {
      update,
      cancel() {
        cancelled = true;

        segment.style.transform = "none";
        segment.style.visibility = "visible";
        segment.style.willChange = "auto";
      },
    };
  }
  // 레일 조각별로 RAF를 만들지 않고, 한 프레임에서 모든 조각을 처리합니다.
  // 레일 전체를 하나의 RAF로 갱신합니다. 시작 전 조각과 완료된 조각은 계산을 건너뜁니다.
  function tickRailEntrance(time) {
    railFrame = 0;
    if (!active || document.hidden) return;
    let moving = false;
    for (const animation of railAnimations) moving = animation.update(time) || moving;
    if (moving) railFrame = requestAnimationFrame(tickRailEntrance);
  }
  function stopRailEntrance() {
    cancelAnimationFrame(railFrame);
    railFrame = 0;
    railAnimations.forEach((animation) => animation.cancel());
    railAnimations = [];
  }
  // 과녁의 네 모서리를 투영해 바닥에 누운 상태에서 세워지는 모양을 계산합니다.
  function standTransform(t, progress) {
    const w = stage.clientWidth,
      h = stage.clientHeight,
      p = project(t.lane, t.current, w, h),
      width = w * 0.405 * p.f * boardScale(),
      height = width * 1.45,
      unit = w * 0.12,
      worldHeight = (0.405 * 1.45 * boardScale()) / 0.12,
      baseElevation = 25 / unit,
      left = p.x - width / 2,
      top = p.y - height - 25 * p.f,
      angle = (progress * Math.PI) / 2;
    const corner = (side, isTop) => {
      const distance = t.current + (isTop ? worldHeight * Math.cos(angle) : 0),
        q = project(t.lane + side * 1.6875 * boardScale(), distance, w, h),
        elevation =
          baseElevation +
          ((1 - progress) * 20) / unit +
          (isTop ? worldHeight * Math.sin(angle) : 0);
      return { x: q.x - left, y: q.y - elevation * unit * q.f - top };
    };
    return quadMatrix(width, height, [
      corner(-1, true),
      corner(1, true),
      corner(1, false),
      corner(-1, false),
    ]);
  }
  // 과녁이 일어서는 각도와 바닥 그림자의 진하기를 같은 시간축으로 맞춥니다.
  function animateStand(t, delay, reduced) {
    const node = t.paper,
      start = performance.now() + delay,
      shadowProperty = "--focus-shadow-" + targets.indexOf(t);
    rails.style.setProperty(shadowProperty, reduced ? "1" : "0");
    let frame = 0,
      cancelled = false;
    node.style.willChange = "transform";
    node.style.transform = reduced ? "none" : standTransform(t, 0);
    function update(time) {
      if (cancelled) return;
      const progress = reduced ? 1 : Math.max(0, Math.min(1, (time - start) / 1400)),
        ease = 1 - Math.pow(1 - progress, 3),
        shadowRise = Math.max(0, Math.min(1, (Math.sin((ease * Math.PI) / 2) - 0.08) / 0.92));
      rails.style.setProperty(
        shadowProperty,
        String(shadowRise * shadowRise * (3 - 2 * shadowRise)),
      );
      node.style.transform = progress === 1 ? "none" : standTransform(t, ease);
      if (progress < 1) frame = requestAnimationFrame(update);
      else {
        node.style.willChange = "auto";
        updateOcclusion();
      }
    }
    frame = requestAnimationFrame(update);
    return {
      cancel() {
        cancelled = true;
        cancelAnimationFrame(frame);
        rails.style.setProperty(shadowProperty, "1");
        node.style.transform = "none";
        node.style.willChange = "auto";
      },
    };
  }

  let pointerPosition = null;
  const navigation = document.querySelector(".header");
  function revealNavigation(reveal) {
    document.body.classList.toggle("focus-nav-reveal", active && reveal);
  }
  function resetReveal() {
    targets.forEach((t) => {
      t.upright.classList.remove("target-see-through");
      t.controls.classList.remove("controls-revealed");
      const depth = String(100 - Math.round(t.current));
      t.controls.style.zIndex = depth;
      t.status.style.zIndex = depth;
    });
  }
  // 뒤쪽 버튼이 가려져 있을 때, 마우스가 근처에 오면 앞 과녁만 투명하게 만듭니다.
  function updateOcclusion() {
    if (!active) {
      revealNavigation(false);
      resetReveal();
      return;
    }
    resetReveal();
    const navigationRect = navigation.getBoundingClientRect();
    let navigationBlocked = false;
    const rectangles = targets.map((t) => t.paper.getBoundingClientRect());
    targets.forEach((target, i) => {
      const controlRect = target.controls.getBoundingClientRect(),
        statusRect = target.status.getBoundingClientRect(),
        buttonRect = {
          left: Math.min(controlRect.left, statusRect.left),
          right: Math.max(controlRect.right, statusRect.right),
          top: Math.min(controlRect.top, statusRect.top),
          bottom: Math.max(controlRect.bottom, statusRect.bottom),
        },
        blockers = targets.filter(
          (front, j) =>
            front.current < target.current &&
            rectangles[j].left < buttonRect.right &&
            rectangles[j].right > buttonRect.left &&
            rectangles[j].top < buttonRect.bottom &&
            rectangles[j].bottom > buttonRect.top,
        );
      target.controls.classList.toggle("occluded-controls", blockers.length > 0);
      const near =
        pointerPosition &&
        pointerPosition.x >= buttonRect.left - 22 &&
        pointerPosition.x <= buttonRect.right + 22 &&
        pointerPosition.y >= buttonRect.top - 20 &&
        pointerPosition.y <= buttonRect.bottom + 20;
      // 3번 탭 버튼이 상단 바와 겹친 경우에만 바를 숨기고 클릭을 통과시킵니다.
      const underNavigation =
        controlRect.left < navigationRect.right &&
        controlRect.right > navigationRect.left &&
        controlRect.top < navigationRect.bottom &&
        controlRect.bottom > navigationRect.top;
      if (near && underNavigation) navigationBlocked = true;
      if (near && blockers.length) {
        target.controls.classList.add("controls-revealed");
        target.controls.style.zIndex = "220";
        target.status.style.zIndex = "210";
        blockers.forEach((front) => front.upright.classList.add("target-see-through"));
      }
    });
    revealNavigation(navigationBlocked);
  }
  // 네비게이션 위에서는 stage가 마우스 이벤트를 받지 못하므로 문서에서 감지합니다.
  document.addEventListener(
    "pointermove",
    (event) => {
      if (!active) return;
      pointerPosition = { x: event.clientX, y: event.clientY };
      if (!occlusionFrame)
        occlusionFrame = requestAnimationFrame(() => {
          occlusionFrame = 0;
          updateOcclusion();
        });
    },
    { passive: true },
  );
  function clearPointerReveal() {
    pointerPosition = null;
    revealNavigation(false);
    resetReveal();
  }
  document.addEventListener("pointerleave", clearPointerReveal);
  window.addEventListener("blur", clearPointerReveal);
  // 버튼 한 번에 거리 1m(그리드 한 칸)씩 이동합니다. 허용 범위는 새 기준 1~18m입니다.
  function move(t, step) {
    if (!active || t.moving) return;
    const next = Math.max(minDepth, Math.min(maxDepth, t.distance + step));
    if (next === t.distance) return;
    t.from = t.current;
    t.distance = next;
    t.start = performance.now();
    t.moving = true;
    t.element.dataset.distance = String(measuredDistance(next));
    onDistanceChange();
    if (!raf) {
      raf = requestAnimationFrame(tick);
    }
  }
  // 과녁 이동은 650ms 동안 부드럽게 가속·감속합니다.
  function tick(time) {
    raf = 0;
    let moving = false;
    for (const t of targets) {
      if (!t.moving) continue;
      const progress = Math.min(1, (time - t.start) / 650),
        ease = progress * progress * (3 - 2 * progress);
      t.current = t.from + (t.distance - t.from) * ease;
      t.element.dataset.distance = String(measuredDistance(t.current));
      if (progress === 1) t.moving = false;
      else moving = true;
    }
    onDistanceChange();
    layout();
    window.webSound?.rail(moving ? 1.5 : 0);
    if (moving && active) raf = requestAnimationFrame(tick);
  }
  // 크기가 바뀌어도 최초 진입 시간을 유지해 레일 모션이 끊기지 않게 합니다.
  function resize() {
    stopRailEntrance();
    drawRails();
    layout();
    if (active && performance.now() - railEntryStart < 1700) {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      rails
        .querySelectorAll(".focus-rail-section")
        .forEach((segment) => railAnimations.push(animateRailFold(segment, reduced)));
      railFrame = requestAnimationFrame(tickRailEntrance);
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(railFrame);
      railFrame = 0;
    } else if (active && railAnimations.length && !railFrame) {
      railFrame = requestAnimationFrame(tickRailEntrance);
    }
  });
  new ResizeObserver(resize).observe(stage);
  resize();
  onDistanceChange();
  return {
    targets,
    activate(value) {
      entranceAnimations.forEach((a) => a.cancel());
      entranceAnimations = [];
      stopRailEntrance();
      active = value;
      if (value) railEntryStart = performance.now();
      if (!value) {
        revealNavigation(false);
        pointerPosition = null;
        cancelAnimationFrame(occlusionFrame);
        occlusionFrame = 0;
        resetReveal();
      }
      if (!value) {
        cancelAnimationFrame(raf);
        raf = 0;
        targets.forEach((t) => {
          t.current = t.distance;
          t.moving = false;
        });
        window.webSound?.rail(0);
      } else {
        resize();
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        targets.forEach((t, i) => {
          const entryDelay = reduced ? 0 : 250 + i * 300;
          entranceAnimations.push(animateStand(t, entryDelay, reduced));
          for (const node of [t.controls, t.status])
            entranceAnimations.push(
              node.animate([{ opacity: 0 }, { opacity: 1 }], {
                duration: reduced ? 1 : 450,
                delay: reduced ? 0 : entryDelay + 1400,
                fill: "backwards",
                easing: "ease-out",
              }),
            );
        });
      }
    },
  };
};
