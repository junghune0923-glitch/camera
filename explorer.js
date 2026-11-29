/**
 * 2번 탭 도구와 실제 모델 조작을 담당합니다. 3·4번 탭도 이 파일의 다이얼/버튼 판정을 재사용합니다.
 * mesh는 모델 부품, rig는 카메라 전체, state는 현재 선택 상태입니다.
 */
window.createCameraExplorer = ({ THREE, host, stage, parts, get, invalidate }) => {
  const section = document.querySelector("#explore");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let previousChapter = -1;
  const dock = document.createElement("div");
  dock.className = "explore-tools";
  dock.innerHTML =
    '<div class="tool-objects"><button data-tool="pointer" aria-label="기본 마우스 포인터로 돌아가기" aria-pressed="false"><img src="./images/tools/pointer.svg" alt=""><span>기본 포인터</span></button><button data-tool="magnifier" aria-label="돋보기 선택" aria-pressed="false"><img src="./images/tools/magnifier.svg" alt=""><span>돋보기</span></button><button data-tool="flashlight" aria-label="손전등 선택" aria-pressed="false"><img src="./images/tools/flashlight.svg" alt=""><span>손전등</span></button><button data-tool="switch" aria-label="조명 스위치" aria-pressed="false"><img src="./images/tools/switch.svg" alt=""><span>조명</span></button><button data-tool="wireframe" aria-label="와이어프레임 보기 전환" aria-pressed="false"><img src="./images/tools/wireframe.svg" alt=""><span>와이어프레임</span></button></div><span class="tool-instruction">기본 포인터 · 02 셔터 클릭 · 다이얼과 렌즈 링 드래그 · 본체를 드래그해 회전</span>';
  section.append(dock);
  const cursor = document.createElement("img");
  cursor.className = "camera-tool-cursor";
  cursor.alt = "";
  cursor.hidden = true;
  document.body.append(cursor);
  const lens = document.createElement("div");
  lens.className = "camera-loupe";
  lens.hidden = true;
  document.body.append(lens);
  const state = {
    active: false,
    lab: false,
    shutterLab: false,
    tool: null,
    pointerActive: false,
    zoom: 1,
    dark: false,
    flashlightOn: true,
    wireframe: false,
    rx: 0,
    ry: 0,
    entered: false,
  };
  let pointer = null,
    moved = false,
    spot = null,
    lights = [],
    environment = null,
    loupeCanvas = null,
    loupeContext = null,
    loupeFrame = 0,
    snapshot = null,
    snapshotContext = null,
    detailTimer = 0,
    px = innerWidth / 2,
    py = innerHeight / 2;
  const cast = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  // Museum of Motion 37 / Cursor Follower: 0.225초 power3.out 추종. 설명 문구는 마우스 위에 고정해 표시합니다.
  const toolDescriptions = {
    pointer: "부품 조작",
    magnifier: "확대 보기",
    flashlight: "부분 조명",
    switch: "조명 전환",
    wireframe: "구조 보기",
  };
  const toolFollower = document.createElement("div");
  toolFollower.className = "tool-role-follower";
  toolFollower.hidden = true;
  toolFollower.setAttribute("aria-hidden", "true");
  const toolPill = document.createElement("div"),
    toolTrack = document.createElement("span");
  toolPill.className = "tool-role-pill";
  toolTrack.className = "tool-role-track";
  toolPill.append(toolTrack);
  toolFollower.append(toolPill);
  document.body.append(toolFollower);
  let followerText = "",
    followerVisible = false,
    followerFrame = 0,
    followerFade = null,
    followerX = 0,
    followerY = 0,
    followerAim = null;
  function hideToolFollower(immediate = false) {
    followerVisible = false;
    followerText = "";
    cancelAnimationFrame(followerFrame);
    followerFrame = 0;
    followerFade?.cancel();
    if (immediate || reducedMotion.matches) {
      toolFollower.hidden = true;
      return;
    }
    const fade = (followerFade = toolPill.animate(
      [
        { opacity: 1, scale: 1 },
        { opacity: 0, scale: 0.6 },
      ],
      { duration: 200, easing: "cubic-bezier(.55,.055,.675,.19)", fill: "forwards" },
    ));
    fade.onfinish = () => {
      if (!followerVisible) toolFollower.hidden = true;
    };
  }
  function followToolPointer(time) {
    followerFrame = 0;
    if (!followerVisible || !followerAim) return;
    const progress = reducedMotion.matches ? 1 : Math.min(1, (time - followerAim.started) / 225),
      ease = 1 - Math.pow(1 - progress, 4);
    followerX = followerAim.fromX + (followerAim.x - followerAim.fromX) * ease;
    followerY = followerAim.fromY + (followerAim.y - followerAim.fromY) * ease;
    toolFollower.style.transform = `translate(${followerX}px,${followerY}px)`;
    if (progress < 1) followerFrame = requestAnimationFrame(followToolPointer);
  }
  function showToolFollower(button, x, y) {
    // 커서와 겹치지 않게 위쪽으로 32px 띄우고 화면 가장자리에서 잘리지 않게 합니다.
    x = Math.max(44, Math.min(innerWidth - 44, x));
    y = Math.max(20, y - 32);
    const text = toolDescriptions[button.dataset.tool];
    if (!state.active || !text) {
      if (followerVisible) hideToolFollower();
      return;
    }
    if (!followerVisible) {
      followerX = x;
      followerY = y;
    }
    followerAim = { x, y, fromX: followerX, fromY: followerY, started: performance.now() };
    if (text !== followerText || !followerVisible) {
      followerText = text;
      followerVisible = true;
      toolFollower.hidden = false;
      toolFollower.style.transform = `translate(${followerX}px,${followerY}px)`;
      followerFade?.cancel();
      toolTrack.textContent = text;
      followerFade = toolPill.animate(
        [
          { opacity: 0, scale: 0.6 },
          { opacity: 1, scale: 1 },
        ],
        {
          duration: reducedMotion.matches ? 0 : 300,
          easing: "cubic-bezier(.215,.61,.355,1)",
          fill: "forwards",
        },
      );
    }
    if (!followerFrame) followerFrame = requestAnimationFrame(followToolPointer);
  }
  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const button = event.target.closest?.(".tool-objects [data-tool]");
      if (button && !event.buttons) showToolFollower(button, event.clientX, event.clientY);
      else if (followerVisible) hideToolFollower();
    },
    { passive: true },
  );
  dock.addEventListener("focusin", (event) => {
    const button = event.target.closest?.("[data-tool]");
    if (button?.matches(":focus-visible")) {
      const rect = button.getBoundingClientRect();
      showToolFollower(button, rect.left + rect.width / 2, rect.top - 18);
    }
  });
  dock.addEventListener("focusout", () => hideToolFollower());
  dock.addEventListener("pointerdown", () => hideToolFollower(true), { passive: true });
  document.documentElement.addEventListener("pointerleave", () => hideToolFollower(true));
  window.addEventListener("blur", () => hideToolFollower(true));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hideToolFollower(true);
  });

  // Museum of Motion 36 / Press: 0.94배로 누름(120ms), 탄성 복원(500ms), 잉크 파동(600ms).
  // 바깥 버튼은 물리 엔진이 이동·회전하므로 안쪽 SVG에만 크기 변화를 적용합니다.
  const toolPressEffects = [];
  dock.querySelectorAll("[data-tool]").forEach((button) => {
    const image = button.querySelector("img"),
      surface = document.createElement("div");
    surface.className = "tool-press-surface";
    surface.setAttribute("aria-hidden", "true");
    button.append(surface);
    let pressed = false,
      scale = 1,
      frame = 0;
    function tweenScale(target, duration, elastic = false) {
      cancelAnimationFrame(frame);
      const from = scale,
        start = performance.now();
      function paint(time) {
        const progress = Math.min(1, (time - start) / duration),
          ease = elastic
            ? progress === 0
              ? 0
              : progress === 1
                ? 1
                : Math.pow(2, -10 * progress) *
                    Math.sin(((progress - 0.1125) * 2 * Math.PI) / 0.45) +
                  1
            : 1 - Math.pow(1 - progress, 3);
        scale = from + (target - from) * ease;
        image.style.scale = String(scale);
        frame = progress < 1 ? requestAnimationFrame(paint) : 0;
      }
      frame = requestAnimationFrame(paint);
    }
    function press(x, y) {
      if (!state.active || pressed || reducedMotion.matches) return;
      pressed = true;
      tweenScale(0.94, 120);
      const reach = Math.hypot(
          Math.max(x, button.clientWidth - x),
          Math.max(y, button.clientHeight - y),
        ),
        drop = document.createElement("div");
      drop.className = "tool-press-ripple";
      Object.assign(drop.style, {
        left: x - reach + "px",
        top: y - reach + "px",
        width: reach * 2 + "px",
        height: reach * 2 + "px",
      });
      surface.append(drop);
      // 3차 ease-out의 표본으로 원본 power2.out 잉크 확산을 재현합니다.
      const keyframes = Array.from({ length: 31 }, (_, i) => {
        const t = i / 30,
          ease = 1 - Math.pow(1 - t, 3);
        return { offset: t, transform: `scale(${ease})`, opacity: 0.45 * (1 - ease) };
      });
      const ripple = drop.animate(keyframes, { duration: 600, easing: "linear" });
      ripple.onfinish = () => drop.remove();
    }
    function release() {
      if (!pressed) return;
      pressed = false;
      tweenScale(1, 500, true);
    }
    function reset() {
      pressed = false;
      cancelAnimationFrame(frame);
      frame = 0;
      scale = 1;
      image.style.removeProperty("scale");
      surface.replaceChildren();
    }
    button.addEventListener("pointerdown", (event) => {
      if (event.button === 0) press(event.offsetX, event.offsetY);
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture", "blur"])
      button.addEventListener(type, release);
    button.addEventListener("keydown", (event) => {
      if (!event.repeat && (event.key === "Enter" || event.key === " "))
        press(button.clientWidth / 2, button.clientHeight / 2);
    });
    button.addEventListener("keyup", (event) => {
      if (event.key === "Enter" || event.key === " ") release();
    });
    toolPressEffects.push(reset);
  });
  function resetToolPress() {
    toolPressEffects.forEach((reset) => reset());
  }
  window.addEventListener("blur", resetToolPress);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) resetToolPress();
  });
  reducedMotion.addEventListener("change", resetToolPress);

  // Only independently exported, rotationally symmetric parts receive controls.
  const physicalParts = [],
    partReadout = document.createElement("div");
  partReadout.className = "physical-part-readout";
  partReadout.hidden = true;
  partReadout.setAttribute("role", "status");
  section.append(partReadout);
  let physicalReady = false,
    physicalDrag = null,
    readoutTimer = 0;
  const shutterHints = new Map();
  for (const name of ["02", "03"]) {
    const element = document.createElement("div");
    element.className = "shutter-control-hint";
    element.hidden = true;
    element.innerHTML =
      name === "02"
        ? '<svg viewBox="0 0 40 40"><path d="M20 5V31M12 23L20 31L28 23"/></svg>'
        : '<svg viewBox="0 0 80 32"><path d="M7 23C22 5 58 5 73 23M7 13V23H18M62 23H73V13"/></svg>';
    stage.append(element);
    shutterHints.set(name, { element, dismissed: false, shown: false });
  }
  function dismissShutterHint(name) {
    const hint = shutterHints.get(name);
    if (!hint || hint.dismissed) return;
    hint.dismissed = true;
    hint.element.animate(
      [
        { opacity: 1, filter: "blur(0)" },
        { opacity: 0, filter: "blur(6px)" },
      ],
      { duration: 550, fill: "forwards" },
    ).onfinish = () => (hint.element.hidden = true);
  }
  // 4번 탭 안내를 모델 좌표에서 화면 좌표로 투영합니다. 화살표가 다이얼 투시를 따르는 부분입니다.
  function updateShutterHints() {
    const { cam } = get(),
      rect = host.getBoundingClientRect(),
      sr = stage.getBoundingClientRect();
    for (const [name, hint] of shutterHints) {
      const part = physicalParts.find((p) => p.mesh.name === name);
      hint.element.hidden = !state.shutterLab || hint.dismissed || !part;
      if (hint.element.hidden) continue;
      if (!hint.flat) {
        hint.flat = true;
        hint.element.innerHTML =
          name === "02"
            ? '<svg viewBox="0 0 64 64" aria-hidden="true" style="fill:#000;stroke:none"><path d="M18 22H46L32 44Z"/></svg>'
            : '<svg viewBox="0 0 64 64" aria-hidden="true" style="fill:none;stroke:#000;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round"><path d="M48 23A19 19 0 1 0 50 39M48 13V23H38"/></svg>';
        hint.element.style.width = name === "02" ? "40px" : "62px";
        hint.element.style.height = name === "02" ? "40px" : "62px";
        if (name === "02" && !reducedMotion.matches)
          hint.element.firstElementChild.animate(
            [
              { transform: "translateY(-3px)" },
              { transform: "translateY(3px)" },
              { transform: "translateY(-3px)" },
            ],
            { duration: 1500, iterations: Infinity, easing: "ease-in-out" },
          );
      }
      if (name === "03") {
        const box = part.localBox,
          size = box.getSize(new THREE.Vector3()),
          radius = Math.max(size.x, size.z) * 0.515,
          svg = hint.element.firstElementChild,
          reduced = reducedMotion.matches,
          angle = reduced ? 0 : (performance.now() / 30000) * Math.PI * 2;
        hint.element.style.cssText = "left:0;top:0;width:100%;height:100%;transform:none;";
        svg.setAttribute("viewBox", "0 0 " + stage.clientWidth + " " + stage.clientHeight);
        const project = (x, z) => {
            const v = part.mesh
              .localToWorld(new THREE.Vector3(x, box.min.y + size.y * 0.65, z))
              .project(cam);
            return [
              rect.left - sr.left + (v.x * 0.5 + 0.5) * rect.width,
              rect.top - sr.top + (-v.y * 0.5 + 0.5) * rect.height,
            ];
          },
          points = [];
        for (let i = 0; i <= 72; i++) {
          const a = angle + (i / 72) * Math.PI * 0.426;
          points.push(project(Math.cos(a) * radius, Math.sin(a) * radius));
        }
        const end = angle + Math.PI * 0.426,
          x = Math.cos(end) * radius,
          z = Math.sin(end) * radius,
          tip = project(x, z);
        svg.firstElementChild.setAttribute("d", "M" + points.map((v) => v.join(",")).join("L"));
        let arrowhead = svg.querySelector(".dial-arrowhead");
        if (!arrowhead) {
          arrowhead = document.createElementNS("http://www.w3.org/2000/svg", "path");
          arrowhead.classList.add("dial-arrowhead");
          arrowhead.setAttribute("fill", "#000");
          arrowhead.setAttribute("stroke", "none");
          svg.append(arrowhead);
        }
        const previous = points[points.length - 2],
          headingX = tip[0] - previous[0],
          headingY = tip[1] - previous[1],
          headingLength = Math.hypot(headingX, headingY) || 1,
          ux = headingX / headingLength,
          uy = headingY / headingLength,
          triangleWidth = (40 * 28) / 64,
          triangleHeight = (40 * 22) / 64,
          baseX = tip[0] - ux * triangleHeight,
          baseY = tip[1] - uy * triangleHeight,
          cornerA = [baseX - (uy * triangleWidth) / 2, baseY + (ux * triangleWidth) / 2],
          cornerB = [baseX + (uy * triangleWidth) / 2, baseY - (ux * triangleWidth) / 2];
        arrowhead.setAttribute(
          "d",
          "M" + cornerA.join(",") + "L" + tip.join(",") + "L" + cornerB.join(",") + "Z",
        );
        if (!reduced) invalidate();
      } else {
        const box = part.localBox,
          point = part.mesh.localToWorld(new THREE.Vector3(0, box.max.y, 0)).project(cam);
        hint.element.style.left = rect.left - sr.left + (point.x * 0.5 + 0.5) * rect.width + "px";
        hint.element.style.top =
          rect.top -
          sr.top +
          (-point.y * 0.5 + 0.5) * rect.height -
          (name === "02" ? 48 : 70) +
          "px";
      }
      if (!hint.shown) {
        hint.shown = true;
        hint.element.animate(
          [
            { opacity: 0, filter: "blur(8px)" },
            { opacity: 1, filter: "blur(0px)" },
          ],
          { duration: 850, delay: 350, easing: "ease-out", fill: "both" },
        );
      }
    }
  }
  document.addEventListener("shutter-training-shoot", () => dismissShutterHint("02"));
  document.addEventListener("shutter-training-hint-dismiss", () => dismissShutterHint("02"));
  const labRingHints = new Map();
  for (const [name, label] of [
    ["fujiXT3_013", "조리개 링"],
    ["fujiXT3_014", "초점 링"],
  ]) {
    const hint = document.createElement("div");
    hint.className = "lab-ring-hint";
    hint.hidden = true;
    hint.setAttribute("aria-label", label + "을 좌우로 드래그하세요");
    hint.innerHTML =
      '<svg viewBox="0 0 100 24" aria-hidden="true"><path d="M4 12H96M13 3L4 12L13 21M87 3L96 12L87 21"/></svg>';
    stage.append(hint);
    labRingHints.set(name, { element: hint, dismissed: false, shown: false });
  }
  function dismissLabRingHint(name) {
    const hint = labRingHints.get(name);
    if (!hint || hint.dismissed) return;
    hint.dismissed = true;
    hint.element.animate(
      [
        { opacity: 1, filter: "blur(0px)" },
        { opacity: 0, filter: "blur(8px)" },
      ],
      { duration: 650, easing: "ease-out", fill: "forwards" },
    ).onfinish = () => {
      hint.element.hidden = true;
    };
  }

  // 3번 탭 과녁의 등장과 그림자는 focus-rails.js에서 한 번에 관리합니다.
  function animateLabTargets(entering) {
    window.FocusRails.activate(entering);
  }
  // 3번 탭 안내 화살표를 링 중심축이 아닌 화면 쪽 표면에 붙입니다.
  function updateLabRingHints() {
    const { cam } = get(),
      rect = host.getBoundingClientRect(),
      stageRect = stage.getBoundingClientRect();
    for (const [name, hint] of labRingHints) {
      hint.element.hidden = !state.lab || hint.dismissed;
      if (hint.element.hidden) continue;
      const part = physicalParts.find((p) => p.mesh.name === name);
      if (!part) {
        hint.element.hidden = true;
        continue;
      }
      const box = part.localBox,
        center = box.getCenter(new THREE.Vector3());
      const cameraLocal = part.mesh.worldToLocal(cam.position.clone());
      const facing = Math.atan2(cameraLocal.y - center.y, cameraLocal.x - center.x);
      const rx = (box.max.x - box.min.x) * 0.503,
        ry = (box.max.y - box.min.y) * 0.503;
      // 링의 원통 표면을 따라 짧은 호를 만든 뒤 화면에 투영합니다.
      const points = Array.from({ length: 25 }, (_, i) => {
        const angle = facing - 0.18 + (0.36 * i) / 24;
        const p = part.mesh
          .localToWorld(
            new THREE.Vector3(
              center.x + rx * Math.cos(angle),
              center.y + ry * Math.sin(angle),
              center.z,
            ),
          )
          .project(cam);
        return {
          x: rect.left - stageRect.left + (p.x * 0.5 + 0.5) * rect.width,
          y: rect.top - stageRect.top + (-p.y * 0.5 + 0.5) * rect.height,
        };
      });
      const left = Math.min(...points.map((p) => p.x)) - 12,
        top = Math.min(...points.map((p) => p.y)) - 12;
      const width = Math.max(...points.map((p) => p.x)) - left + 12,
        height = Math.max(...points.map((p) => p.y)) - top + 12;
      Object.assign(hint.element.style, {
        left: left + "px",
        top: top + "px",
        width: width + "px",
        height: height + "px",
        transform: "none",
      });
      const local = points.map((p) => ({ x: p.x - left, y: p.y - top }));
      let d = local.map((p, i) => (i ? "L" : "M") + p.x.toFixed(2) + " " + p.y.toFixed(2)).join("");
      for (const [tip, inner] of [
        [local[0], local[1]],
        [local.at(-1), local.at(-2)],
      ]) {
        const length = Math.hypot(inner.x - tip.x, inner.y - tip.y) || 1,
          tx = (inner.x - tip.x) / length,
          ty = (inner.y - tip.y) / length;
        d +=
          "M" +
          (tip.x + tx * 9 - ty * 6).toFixed(2) +
          " " +
          (tip.y + ty * 9 + tx * 6).toFixed(2) +
          "L" +
          tip.x.toFixed(2) +
          " " +
          tip.y.toFixed(2) +
          "L" +
          (tip.x + tx * 9 + ty * 6).toFixed(2) +
          " " +
          (tip.y + ty * 9 - tx * 6).toFixed(2);
      }
      hint.element.firstElementChild.setAttribute("viewBox", "0 0 " + width + " " + height);
      hint.element.querySelector("path").setAttribute("d", d);
      if (!hint.shown) {
        hint.shown = true;
        hint.element.animate(
          [
            { opacity: 0, filter: "blur(8px)" },
            { opacity: 1, filter: "blur(0px)" },
          ],
          { duration: 850, delay: 350, easing: "ease-out", fill: "both" },
        );
      }
    }
  }

  const physicalSpecs = [
    ["01", "01 다이얼", "y", Math.PI / 12],
    ["02", "02 셔터 버튼", "y", 0],
    ["03", "03 다이얼", "y", Math.PI / 12],
    ["04", "04 다이얼", "y", Math.PI / 12],
    ["05", "05 다이얼", "y", Math.PI / 12],
    ["06", "06 다이얼", "y", Math.PI / 12],
    ["fujiXT3_013", "렌즈 조절 링", "z", Math.PI / 180],
    ["fujiXT3_014", "렌즈 앞쪽 링", "z", Math.PI / 180],
  ];
  // 다이얼·링의 로컬 회전축을 따르는 3D 안내선을 만듭니다.
  function createRotationMarker(mesh, axis, box) {
    const size = box.getSize(new THREE.Vector3()),
      radius = (axis === "y" ? Math.max(size.x, size.z) : Math.max(size.x, size.y)) * 0.52,
      thickness = (radius * 0.017) / 3,
      arc = Math.PI * 0.4;
    const marker = new THREE.Group();
    marker.name = "rotation-hint";
    const material = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
    const curve = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 6, 56, arc), material);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(thickness * 2.9, thickness * 7, 8), material);
    tip.position.set(Math.cos(arc) * radius, Math.sin(arc) * radius, 0);
    tip.rotation.z = arc;
    marker.add(curve, tip);
    marker.rotation.z = axis === "z" ? Math.PI / 2 - arc / 2 : -Math.PI * 0.2;
    marker.userData.baseRotation = marker.rotation.z;
    if (axis === "y") {
      marker.rotation.x = -Math.PI / 2;
      marker.position.y = box.max.y + thickness * 2;
    }
    marker.traverse((o) => {
      o.userData.isPhysicalMarker = true;
    });
    mesh.add(marker);
    return marker;
  }
  function createShutterMarker(mesh, box) {
    const size = box.getSize(new THREE.Vector3()),
      r = Math.max(size.x, size.z) * 0.35;
    const marker = new THREE.Group(),
      material = new THREE.MeshBasicMaterial({
        color: 0x000000,
        toneMapped: false,
        transparent: true,
      });
    const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.045, r * 0.045, r * 0.85, 8),
        material,
      ),
      tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.22, r * 0.38, 12), material);
    tip.rotation.z = Math.PI;
    tip.position.y = -r * 0.55;
    marker.add(stem, tip);
    marker.position.set(0, box.max.y + r * 1.8, 0);
    marker.userData.baseY = marker.position.y;
    marker.userData.radius = r;
    marker.visible = false;
    marker.traverse((o) => (o.userData.isPhysicalMarker = true));
    mesh.add(marker);
    return marker;
  }
  // 포인터 모드에서 미조작 부품의 안내만 표시하고 천천히 회전시킵니다.
  function updateRotationMarkers() {
    let animate = false;
    physicalParts.forEach((p) => {
      if (!p.marker) return;
      p.marker.visible =
        state.active && state.tool === null && state.pointerActive && !p.guideDismissed;
      if (!p.button && p.marker.visible) {
        const reduceAnimation = reducedMotion.matches;
        p.marker.rotation.z =
          p.marker.userData.baseRotation +
          (reduceAnimation ? 0 : (performance.now() / 30000) * Math.PI * 2);
        if (!reduceAnimation) animate = true;
      }
      if (p.button && p.marker.visible) {
        const phase = (performance.now() % 1600) / 1600,
          ease = (1 - Math.cos(phase * Math.PI)) / 2;
        p.marker.position.y = p.marker.userData.baseY - ease * p.marker.userData.radius * 0.8;
        p.marker.children.forEach((o) => (o.material.opacity = Math.sin(phase * Math.PI) * 0.85));
        animate = true;
      }
    });
    if (animate) invalidate();
  }
  // 모델 부품의 회전 중심을 맞춥니다. 모델 로딩 후 한 번만 실행합니다.
  function preparePhysical() {
    const { rig, loaded } = get();
    if (physicalReady || !rig || !loaded) return;
    physicalReady = true;
    for (const [name, label, axis, notch] of physicalSpecs) {
      const mesh = rig.getObjectByName(name);
      if (!mesh) continue;
      const box = new THREE.Box3();
      if (mesh.isMesh) {
        mesh.geometry.computeBoundingBox();
        box.copy(mesh.geometry.boundingBox);
      } else
        mesh.children.forEach((child) => {
          if (child.isMesh) {
            child.updateMatrix();
            child.geometry.computeBoundingBox();
            box.union(child.geometry.boundingBox.clone().applyMatrix4(child.matrix));
          }
        });
      const center = box.getCenter(new THREE.Vector3());
      // 와이어도 실제로 이동한 회전 중심을 사용합니다. 외부 데이터의 중심값과 분리합니다.
      mesh.userData.wirePivotOffset = center.clone();
      if (mesh.isMesh) {
        const geometry = mesh.geometry.clone();
        geometry.translate(-center.x, -center.y, -center.z);
        mesh.geometry = geometry;
      } else mesh.children.forEach((child) => child.position.sub(center));
      mesh.position.add(center.clone().multiply(mesh.scale).applyQuaternion(mesh.quaternion));
      const localBox = box.clone().translate(center.clone().negate());
      physicalParts.push({
        mesh,
        localBox: localBox.clone(),
        label,
        axis,
        notch,
        angle: 0,
        base: mesh.rotation[axis],
        button: name === "02",
        basePosition: mesh.position.clone(),
        travel: localBox.getSize(new THREE.Vector3()).y * mesh.scale.y * 0.35,
        pressed: false,
        marker:
          name === "02"
            ? createShutterMarker(mesh, localBox)
            : createRotationMarker(mesh, axis, localBox),
      });
    }
    rig.updateMatrixWorld(true);
  }
  function hidePhysical() {
    clearTimeout(readoutTimer);
    partReadout.hidden = true;
    if (physicalDrag?.part.button) {
      const p = physicalDrag.part;
      p.mesh.position.copy(p.basePosition);
      p.pressed = false;
      invalidate();
    }
    physicalDrag = null;
  }
  function showPhysical(part) {
    if (state.lab || state.shutterLab) {
      partReadout.hidden = true;
      return;
    }
    clearTimeout(readoutTimer);
    partReadout.textContent = part.button
      ? part.label + (part.pressed ? " · 누름" : " · 촬영")
      : part.label + " · " + Math.round((part.angle * 180) / Math.PI) + "°";
    partReadout.hidden = false;
  }
  function dismissExploreGuide(part) {
    if (state.active) {
      part.guideDismissed = true;
      if (part.marker) part.marker.visible = false;
      invalidate();
    }
  }
  // 광선 판정(Raycaster)으로 마우스가 누른 모델 부품을 찾습니다.
  function beginPhysical(e) {
    if (!state.lab && !state.shutterLab && (state.tool !== null || !state.pointerActive))
      return false;
    preparePhysical();
    const { rig, cam } = get();
    if (!rig || !cam) return false;
    const rect = host.getBoundingClientRect();
    ndc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      (-(e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    cast.setFromCamera(ndc, cam);
    const hits = state.shutterLab
      ? cast.intersectObjects(
          physicalParts.filter((p) => p.button || p.mesh.name === "03").map((p) => p.mesh),
          true,
        )
      : cast.intersectObject(rig, true);
    const hit = hits.find((h) => {
      let o = h.object;
      while (o) {
        if (!o.visible) return false;
        o = o.parent;
      }
      return !h.object.userData.isPhysicalMarker && !/^Plane/.test(h.object.name);
    });
    let part = physicalParts.find((p) => {
      let object = hit?.object;
      while (object) {
        if (object === p.mesh) return true;
        object = object.parent;
      }
      return false;
    });
    if (state.shutterLab && !part) {
      const button = physicalParts.find((p) => p.button);
      if (button?.mesh.isMesh) {
        const box = button.mesh.geometry.boundingBox,
          points = [];
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z]) {
              const v = button.mesh.localToWorld(new THREE.Vector3(x, y, z)).project(cam);
              points.push({
                x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
                y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
              });
            }
        if (
          e.clientX >= Math.min(...points.map((p) => p.x)) - 3 &&
          e.clientX <= Math.max(...points.map((p) => p.x)) + 3 &&
          e.clientY >= Math.min(...points.map((p) => p.y)) - 3 &&
          e.clientY <= Math.max(...points.map((p) => p.y)) + 3
        )
          part = button;
      }
    }
    if (
      state.shutterLab &&
      (!part || (!part.button && part.mesh.name !== "03") || window.ShutterLab?.state.busy)
    )
      return false;
    if (!part || (state.lab && !part.button && !/^fujiXT3_01[34]$/.test(part.mesh.name)))
      return false;
    if (state.shutterLab) dismissShutterHint(part.mesh.name);
    if (state.lab) dismissLabRingHint(part.mesh.name);
    physicalDrag = {
      part,
      x: e.clientX,
      y: e.clientY,
      angle: part.angle,
      shutterStart: window.ShutterLab?.state.shutter,
      labStart: window.LensLab?.state[part.mesh.name === "fujiXT3_013" ? "aperture" : "focus"],
    };
    if (state.shutterLab && !part.button) {
      part.mesh.updateWorldMatrix(true, false);
      const axis = new THREE.Vector3(
          part.axis === "x" ? 1 : 0,
          part.axis === "y" ? 1 : 0,
          part.axis === "z" ? 1 : 0,
        ).transformDirection(part.mesh.matrixWorld),
        center = part.mesh.getWorldPosition(new THREE.Vector3());
      physicalDrag.dialPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(axis, center);
      physicalDrag.dialInverse = part.mesh.matrixWorld.clone().invert();
      const box = new THREE.Box3().setFromObject(part.mesh);
      physicalDrag.dialRadius =
        box.getSize(new THREE.Vector3()).length() /
        Math.max(0.001, part.mesh.getWorldScale(new THREE.Vector3()).length());
      physicalDrag.totalAngle = 0;
      physicalDrag.lastPointerAngle = dialPointerAngle(e, physicalDrag);
    }
    if (part.button) {
      dismissExploreGuide(part);
      part.pressed = true;
      part.mesh.position.y = part.basePosition.y - part.travel;
      invalidate();
    }
    showPhysical(part);
    return true;
  }
  // 마우스 광선과 다이얼 평면이 만나는 점으로 원형 드래그 각도를 구합니다.
  function dialPointerAngle(e, drag) {
    const { cam } = get(),
      rect = host.getBoundingClientRect();
    ndc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      (-(e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    cast.setFromCamera(ndc, cam);
    const point = cast.ray.intersectPlane(drag.dialPlane, new THREE.Vector3());
    if (!point) return null;
    point.applyMatrix4(drag.dialInverse);
    const axis = drag.part.axis,
      u = axis === "y" ? point.x : axis === "z" ? point.x : point.y,
      v = axis === "y" ? -point.z : axis === "z" ? point.y : point.z;
    if (Math.hypot(u, v) < drag.dialRadius * 0.12) return null;
    return Math.atan2(v, u);
  }
  // 드래그 방향에 맞춰 부품을 돌리고 조리개·초점·셔터 값을 연결합니다.
  function turnPhysical(e) {
    const { part, x, y, angle } = physicalDrag;
    if (part.button) return;
    if (state.shutterLab && window.ShutterLab) {
      const current = dialPointerAngle(e, physicalDrag);
      if (current === null) return;
      if (physicalDrag.lastPointerAngle !== null) {
        const delta = Math.atan2(
          Math.sin(current - physicalDrag.lastPointerAngle),
          Math.cos(current - physicalDrag.lastPointerAngle),
        );
        physicalDrag.totalAngle += delta;
      }
      physicalDrag.lastPointerAngle = current;
      const value = physicalDrag.shutterStart + Math.round(physicalDrag.totalAngle / part.notch),
        before = window.ShutterLab.state.shutter;
      window.ShutterLab.adjust(value - before);
      const next =
        angle + (window.ShutterLab.state.shutter - physicalDrag.shutterStart) * part.notch;
      if (next !== part.angle) {
        dismissExploreGuide(part);
        part.angle = next;
        part.mesh.rotation[part.axis] = part.base + next;
        window.webSound?.play("dial");
        showPhysical(part);
        invalidate();
      }
      return;
    }
    if (state.lab && window.LensLab) {
      const kind = part.mesh.name === "fujiXT3_013" ? "aperture" : "focus",
        value =
          physicalDrag.labStart +
          (e.clientX - x - (e.clientY - y)) / (kind === "aperture" ? 35 : 2);
      window.LensLab.adjust(
        kind,
        (kind === "aperture" ? Math.round(value) : value) - window.LensLab.state[kind],
      );
    }
    const next =
      Math.round((angle + (e.clientX - x - (e.clientY - y)) * 0.012) / part.notch) * part.notch;
    if (next !== part.angle) {
      dismissExploreGuide(part);
      part.angle = next;
      part.mesh.rotation[part.axis] = part.base + next;
      window.webSound?.play(
        part.mesh.name === "fujiXT3_013" || part.mesh.name === "fujiXT3_014" ? "lens-ring" : "dial",
      );
      showPhysical(part);
      invalidate();
    }
  }
  // 버튼을 놓으면 촬영하고, 클릭한 다이얼은 한 단계 이동시킵니다.
  function finishPhysical(click, cancelled) {
    if (!physicalDrag) return;
    const part = physicalDrag.part;
    if (part.button) {
      part.mesh.position.copy(part.basePosition);
      part.pressed = false;
      if (click && !cancelled) {
        window.webSound?.play("shutter");
        part.shots = (part.shots || 0) + 1;
        if (state.lab) document.dispatchEvent(new Event("lens-lab-shutter"));
        if (state.shutterLab) document.dispatchEvent(new Event("shutter-training-shoot"));
        showPhysical(part);
      }
    } else if (click && !cancelled) {
      dismissExploreGuide(part);
      if (state.shutterLab) window.ShutterLab?.adjust(1);
      if (state.lab)
        window.LensLab?.adjust(part.mesh.name === "fujiXT3_013" ? "aperture" : "focus", 1);
      part.angle += part.notch;
      part.mesh.rotation[part.axis] = part.base + part.angle;
      window.webSound?.play(
        part.mesh.name === "fujiXT3_013" || part.mesh.name === "fujiXT3_014" ? "lens-ring" : "dial",
      );
      showPhysical(part);
    }
    physicalDrag = null;
    readoutTimer = setTimeout(() => (partReadout.hidden = true), 1500);
    invalidate();
  }
  const solidMaterials = new WeakMap(),
    quadLines = [],
    wireMaterial = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      depthTest: false,
    });
  let quadReady = false;
  let wireLoading = false,
    wireLoadFailed = false,
    wireApplied = false;
  // 와이어프레임을 처음 켤 때만 큰 선 데이터를 다운로드합니다.
  function ensureWireData() {
    if (window.QuadWireData || quadReady) return true;
    if (!wireLoading && !wireLoadFailed) {
      wireLoading = true;
      const script = document.createElement("script");
      script.src = "./models/quad-wire-data.js?v=local-lines-2";
      script.onload = () => {
        wireLoading = false;
        updateWireframe();
        invalidate();
      };
      script.onerror = () => {
        wireLoading = false;
        wireLoadFailed = true;
        state.wireframe = false;
        console.warn("와이어프레임 데이터를 불러오지 못했습니다.");
        invalidate();
      };
      document.head.append(script);
    }
    return false;
  }
  function prepareQuadWire() {
    const { rig, loaded } = get();
    if (quadReady || !rig || !loaded || !physicalReady || !window.QuadWireData) return;
    quadReady = true;
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x333333,
      linewidth: 1,
      precision: "highp",
      toneMapped: false,
    });
    for (const [name, data] of Object.entries(window.QuadWireData || {})) {
      const object = rig.getObjectByName(name);
      if (!object) continue;
      const bytes = Uint8Array.from(atob(data.edges), (c) => c.charCodeAt(0));
      // GL_LINES는 두 점이 한 쌍입니다. 깨진 데이터로 긴 선이 뻗는 것을 방지합니다.
      if (bytes.byteLength % 24 !== 0) {
        console.warn("와이어 선 데이터 길이가 올바르지 않습니다:", name);
        continue;
      }
      const positions = new Float32Array(bytes.buffer);
      if (!positions.every(Number.isFinite)) {
        console.warn("와이어 좌표가 올바르지 않습니다:", name);
        continue;
      }
      const pivot = object.userData.wirePivotOffset || new THREE.Vector3();
      // 큰 단일 버퍼 대신 최대 8,192개 선씩 그립니다. 항상 선의 두 정점을 함께 분할합니다.
      const floatsPerChunk = 8192 * 6;
      for (let start = 0; start < positions.length; start += floatsPerChunk) {
        const local = positions.slice(start, start + floatsPerChunk);
        for (let i = 0; i < local.length; i += 3) {
          local[i] -= pivot.x;
          local[i + 1] -= pivot.y;
          local[i + 2] -= pivot.z;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(local, 3));
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        const lines = new THREE.LineSegments(geometry, lineMaterial);
        lines.userData.isPhysicalMarker = true;
        lines.name = "quad-wire-lines";
        lines.visible = false;
        object.add(lines);
        lines.updateMatrix();
        quadLines.push(lines);
      }
    }
    delete window.QuadWireData;
  }
  // 선 전용 재질과 원래 재질을 전환합니다. 원본 모델의 면 구성은 유지합니다.
  function updateWireframe() {
    const { rig, loaded } = get();
    if (!rig || !loaded) return;
    const requested = state.active && state.wireframe;
    if (requested && ensureWireData()) prepareQuadWire();
    const enabled = requested && quadReady;
    dock
      .querySelector('[data-tool="wireframe"]')
      .setAttribute("aria-pressed", String(state.active && state.tool === "wireframe"));
    if (enabled === wireApplied) return;
    wireApplied = enabled;
    rig.traverse((o) => {
      if (!o.isMesh || o.userData.isPhysicalMarker) return;
      if (enabled) {
        if (!solidMaterials.has(o)) solidMaterials.set(o, o.material);
        o.material = wireMaterial;
      } else if (solidMaterials.has(o)) {
        o.material = solidMaterials.get(o);
        solidMaterials.delete(o);
      }
    });
    quadLines.forEach((l) => (l.visible = enabled));
    dock
      .querySelector('[data-tool="wireframe"]')
      .setAttribute("aria-pressed", String(state.active && state.tool === "wireframe"));
  }
  function select(tool) {
    hidePhysical();
    state.pointerActive = tool === "pointer" ? !state.pointerActive : false;
    if (state.active && tool && tool !== "switch")
      window.webSound?.play(
        tool === "flashlight"
          ? state.tool === "flashlight" && state.flashlightOn
            ? "flashlight-off"
            : "flashlight-on"
          : tool,
      );
    if (tool === "pointer") tool = null;
    if (tool === "flashlight") {
      if (state.tool === "flashlight") state.flashlightOn = !state.flashlightOn;
      else {
        state.tool = tool;
        state.flashlightOn = true;
      }
    } else state.tool = state.tool === tool ? null : tool;
    dock
      .querySelectorAll("[data-tool]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(
            b.dataset.tool === "pointer" ? state.pointerActive : b.dataset.tool === state.tool,
          ),
        ),
      );
    cursor.src = state.tool ? "./images/tools/" + state.tool + ".svg" : "";
    document.body.classList.toggle("custom-camera-cursor", !!state.tool && state.active);
    cursor.hidden = !state.tool || !state.active;
    lens.hidden = true;
    clearTimeout(detailTimer);
    dock.querySelector(".tool-instruction").textContent =
      state.tool || !state.pointerActive
        ? "도구를 밀거나 끌어 이동 · 클릭해 사용 · Esc로 내려놓기"
        : "기본 포인터 · 02 셔터 클릭 · 다이얼과 렌즈 링 드래그 · 본체를 드래그해 회전";
    updateRotationMarkers();
    if (tool === "switch") toggleLight();
    invalidate();
  }
  function toggleLight() {
    window.webSound?.play(state.dark ? "light-on" : "light-off");
    state.dark = !state.dark;
    document.body.classList.toggle("explore-dark", state.active && state.dark);
    updateLighting();
    invalidate();
  }
  const physics = window.createToolPhysics(dock, {
    isActive: () => state.active,
    onSelect: select,
  });
  document.addEventListener("keydown", (e) => {
    if (state.active && e.key === "Escape") {
      state.tool = null;
      select(null);
    }
  });
  // 방 조명·손전등·4번 탭 카메라 위 조명을 현재 상태에 맞춥니다.
  function updateLighting() {
    const { scene } = get();
    if (!scene) return;
    if (!spot) {
      environment = scene.environment;
      scene.traverse((o) => {
        if (o.isLight) lights.push([o, o.intensity]);
      });
      spot = new THREE.SpotLight(0xfff2dc, 0, 12, Math.PI / 10, 0.65, 1);
      spot.position.set(0, 0.2, 4);
      scene.add(spot, spot.target);
    }
    const dark =
      (state.active && state.dark) || (state.shutterLab && window.ShutterLab?.state.dark);
    lights.forEach(([l, p]) => (l.intensity = p * (dark ? 0.025 : 1)));
    scene.environment = dark ? null : environment;
    spot.intensity = state.active && state.tool === "flashlight" && state.flashlightOn ? 42 : 0;
    if (state.shutterLab && window.ShutterLab?.state.dark) {
      const { rig } = get();
      if (rig) {
        const { cam } = get();
        const center = rig.getWorldPosition(new THREE.Vector3()),
          backOffset =
            (((20 * 96) / 25.4) * 2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360)) /
            Math.max(1, host.clientHeight),
          topNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(rig.quaternion).normalize();
        center.y += backOffset * 0.15;
        spot.position.copy(center).addScaledVector(topNormal, Math.sqrt(18));
        spot.target.position.copy(center);
        spot.angle = 0.46;
        spot.penumbra = 0.3;
        spot.distance = 0;
        spot.intensity = 45 * (window.ShutterLab.state.lamp ?? 1);
        spot.target.updateMatrixWorld();
      }
    } else {
      spot.angle = Math.PI / 10;
      spot.penumbra = 0.65;
      spot.distance = 12;
    }
  }
  function moveLight() {
    const { cam, rig } = get();
    if (!spot || !cam || !rig) return;
    const rect = host.getBoundingClientRect();
    ndc.set(((px - rect.left) / rect.width) * 2 - 1, (-(py - rect.top) / rect.height) * 2 + 1);
    cast.setFromCamera(ndc, cam);
    cast.ray.intersectPlane(
      new THREE.Plane(new THREE.Vector3(0, 0, 1), -rig.position.z),
      spot.target.position,
    );
    spot.position.copy(cam.position);
  }
  document.addEventListener("shutter-training-dial", (e) => {
    dismissShutterHint("03");
    preparePhysical();
    const part = physicalParts.find((p) => p.mesh.name === "03");
    if (part) {
      part.angle = e.detail.value * part.notch;
      part.mesh.rotation[part.axis] = part.base + part.angle;
      invalidate();
    }
  });
  document.addEventListener("lens-lab-ring", (e) => {
    preparePhysical();
    const part = physicalParts.find(
      (p) => p.mesh.name === (e.detail.kind === "aperture" ? "fujiXT3_013" : "fujiXT3_014"),
    );
    if (part) dismissLabRingHint(part.mesh.name);
    if (part) {
      part.angle = e.detail.value * (e.detail.kind === "aperture" ? 0.15 : 0.012);
      part.mesh.rotation[part.axis] = part.base + part.angle;
      invalidate();
    }
  });
  const diameter = 308,
    radius = diameter / 2,
    zoom = 2.2;
  function updateLoupe() {
    loupeFrame = 0;
    if (!state.active || state.tool !== "magnifier" || pointer || !snapshot) return;
    lens.hidden = false;
    const ratio = Math.min(devicePixelRatio || 1, 2),
      pixels = Math.round(diameter * ratio);
    if (!loupeCanvas) {
      loupeCanvas = document.createElement("canvas");
      loupeContext = loupeCanvas.getContext("2d");
      lens.append(loupeCanvas);
    }
    if (loupeCanvas.width !== pixels) {
      loupeCanvas.width = loupeCanvas.height = pixels;
      loupeContext.imageSmoothingEnabled = true;
      loupeContext.imageSmoothingQuality = "high";
    }
    const rect = host.getBoundingClientRect(),
      sx = snapshot.width / rect.width,
      sy = snapshot.height / rect.height,
      area = diameter / zoom;
    loupeContext.clearRect(0, 0, pixels, pixels);
    loupeContext.drawImage(
      snapshot,
      (px - rect.left - area / 2) * sx,
      (py - rect.top - area / 2) * sy,
      area * sx,
      area * sy,
      0,
      0,
      pixels,
      pixels,
    );
    lens.style.left = px - radius + "px";
    lens.style.top = py - radius + "px";
  }
  function scheduleLoupe() {
    if (!loupeFrame) loupeFrame = requestAnimationFrame(updateLoupe);
  }
  function copySnapshot(renderer) {
    const canvas = renderer.domElement;
    if (!snapshot) {
      snapshot = document.createElement("canvas");
      snapshotContext = snapshot.getContext("2d");
    }
    if (snapshot.width !== canvas.width || snapshot.height !== canvas.height) {
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
    }
    snapshotContext.clearRect(0, 0, snapshot.width, snapshot.height);
    snapshotContext.drawImage(canvas, 0, 0);
  }
  // 돋보기 전용 고해상도 스냅샷을 만들고 원래 렌더 해상도로 복원합니다.
  function captureLoupe() {
    const { renderer } = get();
    if (!renderer) return;
    copySnapshot(renderer);
    updateLoupe();
    clearTimeout(detailTimer);
    if (pointer) return;
    detailTimer = setTimeout(() => {
      if (!state.active || state.tool !== "magnifier" || pointer || document.hidden) return;
      const { renderer, scene, cam } = get(),
        ratio = renderer.getPixelRatio(),
        rect = host.getBoundingClientRect(),
        highRatio = Math.min(
          2.5,
          renderer.capabilities.maxTextureSize / Math.max(rect.width, rect.height),
        );
      try {
        renderer.setPixelRatio(Math.max(ratio, highRatio));
        renderer.render(scene, cam);
        copySnapshot(renderer);
      } finally {
        renderer.setPixelRatio(ratio);
        renderer.render(scene, cam);
      }
      updateLoupe();
    }, 160);
  }
  host.addEventListener("pointerdown", (e) => {
    if ((!state.active && !state.lab && !state.shutterLab) || e.button !== 0) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, rx: state.rx, ry: state.ry };
    moved = false;
    beginPhysical(e);
    host.setPointerCapture(e.pointerId);
    lens.hidden = true;
  });
  host.addEventListener(
    "wheel",
    (e) => {
      if (!state.active || e.ctrlKey) return;
      e.preventDefault();
      const pixels =
        e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? host.clientHeight : 1);
      state.zoom = THREE.MathUtils.clamp(
        state.zoom * Math.exp(-THREE.MathUtils.clamp(pixels, -200, 200) * 0.0015),
        0.55,
        1.8,
      );
      invalidate();
    },
    { passive: false },
  );
  host.addEventListener("pointermove", (e) => {
    if (!state.active && !state.lab && !state.shutterLab) return;
    px = e.clientX;
    py = e.clientY;
    cursor.style.left = px - 16 + "px";
    cursor.style.top = py - 16 + "px";
    if (pointer && pointer.id === e.pointerId) {
      const x = e.clientX - pointer.x,
        y = e.clientY - pointer.y;
      if (Math.hypot(x, y) > 5) moved = true;
      if (moved) {
        if (physicalDrag) turnPhysical(e);
        else if (!state.lab && !state.shutterLab) {
          state.rx = pointer.rx + y * 0.008;
          state.ry = pointer.ry + x * 0.008;
        }
      }
    }
    if (pointer || state.tool === "flashlight") invalidate();
    else if (state.tool === "magnifier") scheduleLoupe();
  });
  function release(e) {
    if (!pointer || pointer.id !== e.pointerId) return;
    const click = !moved;
    pointer = null;
    if (physicalDrag) {
      finishPhysical(click, e.type !== "pointerup");
      return;
    }
    if (click && e.type === "pointerup") {
      if (state.tool === "wireframe") {
        state.wireframe = !state.wireframe;
        updateWireframe();
        window.webSound?.play("tool");
      }
      if (state.tool === "switch") toggleLight();
      if (state.tool === "flashlight") {
        state.flashlightOn = !state.flashlightOn;
        window.webSound?.play(state.flashlightOn ? "flashlight-on" : "flashlight-off");
        updateLighting();
      }
    }
    invalidate();
  }
  host.addEventListener("pointerup", release);
  host.addEventListener("pointercancel", release);
  host.addEventListener("lostpointercapture", (e) => {
    if (pointer?.id === e.pointerId) {
      pointer = null;
      finishPhysical(false, true);
    }
  });
  host.addEventListener("pointerleave", () => {
    if (!pointer) {
      cursor.hidden = true;
      lens.hidden = true;
    }
  });
  host.addEventListener("pointerenter", () => {
    cursor.hidden = !state.tool || !state.active;
  });

  return {
    state,
    select,
    physics,
    refreshLighting() {
      updateLighting();
      invalidate();
    },
    get physicalParts() {
      return physicalParts.map((p) => ({
        name: p.mesh.name,
        label: p.label,
        angle: p.angle,
        button: p.button,
        pressed: p.pressed,
        shots: p.shots || 0,
        markerVisible: p.marker?.visible || false,
        position: p.mesh.getWorldPosition(new THREE.Vector3()).project(get().cam).toArray(),
      }));
    },
    update(c) {
      // 탭이 같으면 진입/퇴장 처리를 반복하지 않습니다. 움직임은 afterRender에서 갱신합니다.
      if (previousChapter === c) return;
      previousChapter = c;
      if (c !== 1) {
        hideToolFollower(true);
        resetToolPress();
      }
      const enteringLab = c === 2 && !state.lab,
        leavingLab = c !== 2 && state.lab;
      state.lab = c === 2;
      state.shutterLab = c === 3;
      if (!state.shutterLab)
        shutterHints.forEach((h) => {
          h.element.hidden = true;
          h.shown = false;
          h.element.getAnimations().forEach((a) => a.cancel());
        });
      if (enteringLab || leavingLab) animateLabTargets(enteringLab);
      if (!state.lab)
        labRingHints.forEach((h) => {
          h.element.hidden = true;
          h.shown = false;
          h.element.getAnimations().forEach((a) => a.cancel());
        });
      document.body.classList.toggle("lens-lab-active", state.lab);
      const active = c === 1;
      if (active !== state.active) {
        state.active = active;
        state.zoom = 1;
        document.body.classList.toggle("camera-exploring", active);
        document.body.classList.toggle("custom-camera-cursor", active && !!state.tool);
        document.body.classList.toggle("explore-dark", active && state.dark);
        cursor.hidden = true;
        lens.hidden = true;
        updateLighting();
        if (active) {
          state.entered = true;
          physics.activate();
        } else {
          state.wireframe = false;
          updateWireframe();
          select(null);
          pointer = null;
          state.dark = false;
          document.body.classList.remove("explore-dark", "custom-camera-cursor");
          physics.pause();
        }
      }
      updateLighting();
    },
    afterRender() {
      if (!state.active && !state.lab && !state.shutterLab) return;
      const { rig, cam, loaded } = get();
      if (!rig || !cam || !loaded) return;
      preparePhysical();
      if (state.shutterLab && window.ShutterLab?.state.dark) updateLighting();
      updateWireframe();
      updateRotationMarkers();
      updateLabRingHints();
      updateShutterHints();
      if (state.lab || state.shutterLab) return;
      if (state.tool !== "magnifier") {
        if (state.tool === "flashlight") moveLight();
        return;
      }
      if (state.tool === "magnifier") captureLoupe();
      if (state.tool === "flashlight") moveLight();
    },
  };
};
