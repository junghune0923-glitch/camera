/**
 * 전체 앱 시작점: 탭 이동, 3D 렌더러, 카메라 자세, 3번 탭 조리개·초점 값을 연결합니다.
 * 라이브러리 준비 → 화면 생성 → 모델 로드 → 필요한 순간에만 render() 실행 순서입니다.
 */
window.ZfcVendorReady.then(() => {
  const { THREE, GLTFLoader } = window.ZfcVendor;
  const { assets, modelUrl, parts, steps, draw } = window.ZfcData;
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    ids = ["unbox", "explore", "setup", "shoot"],
    manual = "https://fujifilm-dsc.com/en/manual/x-t3/";
  let selectedChapter = 0,
    chapter = 0,
    view = 0,
    part = null,
    step = 0,
    a = 2,
    s = 3,
    iso = 2;
  const apertures = [2.8, 4, 5.6, 8, 11, 16],
    shutters = [15, 30, 60, 125, 250, 500, 1000],
    isos = [160, 200, 400, 800, 1600, 3200, 6400],
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const navHeight = () =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-height")) || 100;
  const pressed = (selector, n) =>
    $$(selector).forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
  // Museum of Motion 35 / Underline: 왼쪽에서 그리고, 오른쪽으로 지웁니다.
  // 원본과 같은 0.3초 power2.out(3차 ease-out)을 사용하며 라이브러리는 추가하지 않습니다.
  function initializeNavigationUnderline() {
    $$(".header nav a").forEach((link) => {
      const line = document.createElement("span");
      line.className = "nav-hover-underline";
      line.setAttribute("aria-hidden", "true");
      link.append(line);
      const rtl = getComputedStyle(link).direction === "rtl";
      const activity = { mouse: false, keyboard: false, touch: false };
      let current = 0,
        hot = false,
        frame = 0;
      function sweep() {
        const next = activity.mouse || activity.keyboard || activity.touch;
        if (next === hot) return;
        hot = next;
        cancelAnimationFrame(frame);
        // 중간에 반대로 움직일 때에는 기준점을 유지해 선이 튀지 않게 합니다.
        if (current === (hot ? 0 : 1)) {
          line.style.transformOrigin = (hot !== rtl ? "0%" : "100%") + " 50%";
        }
        const from = current,
          to = hot ? 1 : 0,
          started = performance.now();
        function paint(time) {
          const progress = reduced.matches ? 1 : Math.min(1, (time - started) / 300);
          current = from + (to - from) * (1 - Math.pow(1 - progress, 3));
          line.style.transform = "scaleX(" + current + ")";
          frame = progress < 1 ? requestAnimationFrame(paint) : 0;
        }
        if (reduced.matches) paint(started);
        else frame = requestAnimationFrame(paint);
      }
      link.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse") {
          activity.mouse = true;
          sweep();
        }
      });
      link.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "mouse") {
          activity.mouse = false;
          sweep();
        }
      });
      link.addEventListener("focusin", () => {
        activity.keyboard = link.matches(":focus-visible");
        sweep();
      });
      link.addEventListener("focusout", () => {
        activity.keyboard = false;
        sweep();
      });
      link.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "mouse") {
          activity.touch = true;
          sweep();
        }
      });
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        link.addEventListener(type, () => {
          activity.touch = false;
          sweep();
        });
      }
    });
  }
  initializeNavigationUnderline();

  // 40 / Pill의 이동 구조를 사용하되, 튀는 탄성 없이 300ms ease-out으로 차분하게 이동합니다.
  function initializeNavigationPill() {
    const nav = $(".header nav"),
      links = [...nav.querySelectorAll(":scope > a")],
      block = document.createElement("span"),
      ink = document.createElement("div");
    block.className = "nav-active-block";
    ink.className = "nav-pill-ink";
    block.setAttribute("aria-hidden", "true");
    ink.setAttribute("aria-hidden", "true");
    const labels = links.map((link) => {
      const label = document.createElement("span");
      label.className = "nav-pill-label";
      label.innerHTML = link.innerHTML;
      label.querySelector(".nav-hover-underline")?.remove();
      ink.append(label);
      return label;
    });
    nav.append(block, ink);
    let index = 0,
      frame = 0,
      current = null;
    function measure() {
      const origin = nav.getBoundingClientRect();
      links.forEach((link, i) => {
        const box = link.getBoundingClientRect(),
          style = getComputedStyle(link);
        Object.assign(labels[i].style, {
          left: box.left - origin.left + "px",
          top: box.top - origin.top + "px",
          width: box.width + "px",
          height: box.height + "px",
          padding: style.padding,
          font: style.font,
          letterSpacing: style.letterSpacing,
          lineHeight: style.lineHeight,
        });
      });
      const box = links[index].getBoundingClientRect();
      const pillHeight = document.documentElement.classList.contains("camera-mobile")
        ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--mobile-unit")) *
          28
        : 32;
      block.style.height = pillHeight + "px";
      return {
        x: box.left - origin.left - 10,
        width: box.width + 20,
        top: (origin.height - pillHeight) / 2,
        height: pillHeight,
      };
    }
    function paint(box) {
      block.style.transform = `translate(${box.x}px,${box.top}px) scaleX(${box.width / 100})`;
      // 원본처럼 검은 배경이 지나가는 글자 부분만 흰색으로 보이게 합니다.
      ink.style.clipPath = `inset(${box.top}px ${nav.clientWidth - box.x - box.width}px ${nav.clientHeight - box.top - box.height}px ${box.x}px)`;
    }
    function moveTo(next, animate = true) {
      index = next;
      cancelAnimationFrame(frame);
      frame = 0;
      const target = measure();
      if (!current || !animate || reduced.matches) {
        current = target;
        paint(current);
        return;
      }
      const from = { ...current },
        start = performance.now();
      function update(time) {
        const progress = Math.min(1, (time - start) / 300),
          ease = 1 - Math.pow(1 - progress, 3);
        current = Object.fromEntries(
          Object.keys(target).map((key) => [key, from[key] + (target[key] - from[key]) * ease]),
        );
        paint(current);
        frame = progress < 1 ? requestAnimationFrame(update) : 0;
      }
      frame = requestAnimationFrame(update);
    }
    new ResizeObserver(() => moveTo(index, !!frame)).observe(nav);
    document.fonts?.ready.then(() => moveTo(index, false));
    reduced.addEventListener("change", () => moveTo(index, false));
    moveTo(0, false);
    return { moveTo };
  }
  const navigationPill = initializeNavigationPill();

  const unboxKit = window.createUnboxKit({ navigate: (index) => navigateChapter(index) });
  window.UnboxKit = unboxKit;
  const openBox = () => {
    if (!document.body.classList.contains("intro-ready")) return;
    unboxKit.open();
  };
  $(".intro .text-button").onclick = openBox;
  document.addEventListener("seal-peeled", openBox);

  // 선택한 카메라 부품의 설명과 공식 도식을 표시합니다.

  function choosePart(i) {
    part = i;
    view = [0, 0, 1, 1, 1, 2, 2, 0, 1, 0, 2][i] || 0;
    pressed(".view-controls button", view);
    pressed(".part-list button", part);
    $(".part-description>.eyebrow").textContent = `DETAIL / 0${i + 1}`;
    $(".part-description>h3").textContent = parts[i][0];
    $(".part-description>p").textContent = parts[i][1];
    let fig = $(".part-description figure");
    if (!fig) {
      fig = document.createElement("figure");
      fig.className = "official-figure";
      $(".part-list").before(fig);
    }
    fig.hidden = i < 2;
    if (i >= 2)
      fig.innerHTML = `<img src="${assets[i === 5 || i === 6 || i === 10 ? "rear" : "controls"]}" alt="FUJIFILM X-T3 공식 부위 도식"><figcaption>FUJIFILM X-T3 공식 부위 도식</figcaption>`;
    invalidate();
  }
  $$(".view-controls button").forEach(
    (b, i) =>
      (b.onclick = () => {
        view = i;
        part = null;
        pressed(".view-controls button", i);
        pressed(".part-list button", -1);
        invalidate();
      }),
  );
  $$(".part-list button").forEach((b, i) => (b.onclick = () => choosePart(i)));
  $$(".hotspot").forEach((b, i) => (b.onclick = () => choosePart(i)));
  // 기존 배터리·렌즈 준비 안내의 선택 항목을 갱신합니다.
  function setup(i) {
    step = i;
    pressed(".setup-tabs button", i);
    const d = steps[i];
    $(".setup-detail>.eyebrow").textContent = `STEP 0${i + 1} / 05`;
    $(".setup-detail h3").textContent = d.title;
    $(".diagram").textContent = d.diagram;
    $(".setup-detail>p").textContent = d.text;
    $(".check-note").textContent = "✓ " + d.check;
    $(".setup-detail .source").href = manual + d.source;
    $(".setup-figure").innerHTML =
      `<img src="${assets[["battery", "card", "lens", "detach", "strap"][i]]}" alt="${d.name} FUJIFILM X-T3 공식 순서 도식"><figcaption>도식: FUJIFILM X-T3 공식 설명서</figcaption>`;
    $(".step-navigation span").textContent = `${i + 1} / 5`;
    $$(".step-navigation button")[0].disabled = i === 0;
    $$(".step-navigation button")[1].disabled = i === 4;
    invalidate();
  }
  $$(".setup-tabs button").forEach((b, i) => (b.onclick = () => setup(i)));
  $$(".step-navigation button")[0].onclick = () => setup(Math.max(0, step - 1));
  $$(".step-navigation button")[1].onclick = () => setup(Math.min(4, step + 1));
  const controls = $$(".dial-control"),
    inputs = controls.map((c) => c.querySelector("input"));
  let drawFrame = 0;
  // 기존 노출 미리보기의 조리개·셔터·ISO 표시를 함께 갱신합니다.
  function updateShot() {
    const ev = Math.log2((isos[iso] / 400) * (125 / shutters[s]) * (5.6 / apertures[a]) ** 2);
    const values = ["f/" + apertures[a], "1/" + shutters[s] + " s", isos[iso]];
    controls.forEach((c, i) => {
      c.querySelector("output").textContent = values[i];
      inputs[i].setAttribute("aria-valuetext", values[i]);
      c.style.setProperty("--angle", -135 + (270 * inputs[i].value) / inputs[i].max + "deg");
    });
    $(".exposure-value").textContent = (ev > 0 ? "+" : "") + ev.toFixed(1) + " EV";
    cancelAnimationFrame(drawFrame);
    drawFrame = requestAnimationFrame(() => draw($, a, s, iso, 0, 0, ev, apertures, shutters));
  }
  inputs.forEach((input, i) => {
    input.oninput = () => {
      if (i === 0) a = +input.value;
      else if (i === 1) s = +input.value;
      else iso = +input.value;
      updateShot();
    };
    const knob = controls[i].querySelector(".dial-knob");
    let drag = null;
    knob.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      input.focus({ preventScroll: true });
      drag = { x: e.clientX, y: e.clientY, value: +input.value };
      knob.setPointerCapture(e.pointerId);
    };
    knob.onpointermove = (e) => {
      if (!drag) return;
      input.value = Math.max(
        0,
        Math.min(
          +input.max,
          drag.value + Math.round((e.clientX - drag.x + drag.y - e.clientY) / 18),
        ),
      );
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    knob.onpointerup =
      knob.onpointercancel =
      knob.onlostpointercapture =
        () => {
          drag = null;
        };
  });
  $(".reset").onclick = () => {
    a = 2;
    s = 3;
    iso = 2;
    inputs.forEach((input, i) => (input.value = [a, s, iso][i]));
    updateShot();
  };
  updateShot();
  const lensLab = document.createElement("div");
  lensLab.className = "lens-lab";
  lensLab.innerHTML = `<div class="lab-room" aria-hidden="true"><svg viewBox="0 0 1000 600" preserveAspectRatio="none"><path d="M0 0 500 190 1000 0M0 600 500 190 1000 600M160 600 500 190M330 600 500 190M670 600 500 190M840 600 500 190"/><path d="M0 555H1000M0 480H1000M0 410H1000M0 350H1000M0 300H1000M0 260H1000M0 230H1000M0 211H1000M0 200H1000"/></svg></div><div class="hanging-target" data-distance="5"><img src="./images/lens-lab-target.png" alt="두 줄에 매달린 초점 확인 과녁"><div class="target-detail"><img class="target-apple" src="./images/lens-lab-apple.svg" alt="초점을 확인하는 사과 과녁"></div></div><div class="hanging-target target-depth target-banana" data-distance="10" style="--depth-scale:0.5;--paper-top:105px;--target-left:30%"><div class="target-detail"><img class="target-apple" src="./images/lens-lab-banana.svg" alt="사과보다 5m 뒤의 바나나 과녁"></div></div><div class="hanging-target target-depth target-pomegranate" data-distance="15" style="--depth-scale:0.3333333333333333;--paper-top:92px;--target-left:66%"><div class="target-detail"><img class="target-apple" src="./images/lens-lab-pomegranate.svg" alt="바나나보다 5m 뒤의 석류 과녁"></div></div><div class="lens-lab-controls"><label>조리개 링 <output id="lab-aperture-value">f/5.6</output><input id="lab-aperture" type="range" min="0" max="10" step="1" value="5" aria-label="조리개 링"></label><label>초점 링 <output id="lab-focus-value">초점 맞음</output><input id="lab-focus" type="range" min="0" max="100" value="50" aria-label="초점 링"></label></div>`;
  $("#setup").append(lensLab);
  lensLab.querySelectorAll(".hanging-target").forEach((target) => {
    const status = document.createElement("span");
    status.className = "target-focus-status";
    status.textContent = "초점 안맞음";
    target.append(status);
  });
  const labApertures = [1.2, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32];
  const labTargets = [...lensLab.querySelectorAll(".hanging-target")].map((element) => ({
    element,
    status: element.querySelector(".target-focus-status"),
  }));
  const labState = { aperture: 5, focus: 50 };
  window.LensLab = {
    state: labState,
    adjust(kind, delta) {
      labState[kind] = Math.max(
        0,
        Math.min(kind === "aperture" ? labApertures.length - 1 : 100, labState[kind] + delta),
      );
      updateLensLab();
    },
  };
  // 초점 거리 차이와 조리개 값으로 과녁의 흐림을 계산합니다. 밝기는 바꾸지 않습니다.
  function updateLensLab() {
    const f = labApertures[labState.aperture],
      focusMeters =
        labState.focus <= 50 ? 0.5 + labState.focus * 0.05 : 3 + (labState.focus - 50) * 0.3;
    $("#lab-aperture").value = labState.aperture;
    $("#lab-focus").value = labState.focus;
    $("#lab-aperture-value").textContent = "f/" + f;
    document.dispatchEvent(new CustomEvent("lens-lab-aperture-change", { detail: { f } }));
    $("#lab-focus-value").textContent = focusMeters.toFixed(1) + "m";
    labTargets.forEach(({ element: target, status }) => {
      const meters = +target.dataset.distance;
      const blur = Math.min(
        16,
        (Math.abs(1 / focusMeters - 1 / meters) * 95) / Math.max(0.3, 1 + Math.log2(f / 2.8) * 1.5),
      );
      target.style.setProperty("--target-blur", blur + "px");
      status.textContent = blur < 1 ? "초점맞음" : "초점 안맞음";
    });
    document
      .querySelector(".lab-room")
      ?.style.setProperty("--room-blur", Math.max(0, 5 - Math.log2(f / 2.8) * 1.8) + "px");
  }
  $("#lab-aperture").oninput = (e) => {
    labState.aperture = +e.target.value;
    updateLensLab();
    window.webSound?.play("lens-ring");
    document.dispatchEvent(
      new CustomEvent("lens-lab-ring", { detail: { kind: "aperture", value: labState.aperture } }),
    );
  };
  $("#lab-focus").oninput = (e) => {
    labState.focus = +e.target.value;
    updateLensLab();
    window.webSound?.play("lens-ring");
    document.dispatchEvent(
      new CustomEvent("lens-lab-ring", { detail: { kind: "focus", value: labState.focus } }),
    );
  };
  updateLensLab();
  const host = $(".model-viewport"),
    stage = $(".stage"),
    status = $(".model-status");
  let renderer,
    scene,
    cam,
    rig,
    loaded = false,
    frame = 0,
    last = 0;
  stage.append(lensLab);
  stage.prepend(lensLab.querySelector(".lab-room"));
  window.ApertureView = window.createApertureView({
    stage,
    lab: lensLab,
    getAperture: () => labApertures[labState.aperture],
  });
  window.FocusRails = window.createFocusRails({
    stage,
    lab: lensLab,
    onDistanceChange: updateLensLab,
  });
  const shutterLab = window.createShutterLab({ stage });
  window.ShutterLab = shutterLab;

  const floorSVG = stage.querySelector(".lab-room svg");
  let gridPath = "";
  for (let i = -24; i <= 24; i++) gridPath += "M500 190L" + (500 + i * 120) + " 600";
  for (let i = 0; i < 25; i++) {
    const y = 190 + 410 / (1 + i * 0.32);
    gridPath += "M0 " + y.toFixed(3) + "H1000";
  }
  floorSVG.innerHTML =
    '<defs><clipPath id="lab-floor-clip"><rect x="0" y="190" width="1000" height="410"/></clipPath></defs><path clip-path="url(#lab-floor-clip)" d="' +
    gridPath +
    '"/>';
  const shutterFlash = document.createElement("div");
  shutterFlash.className = "lens-shutter-flash";
  shutterFlash.setAttribute("aria-hidden", "true");
  document.body.append(shutterFlash);
  document.addEventListener("lens-lab-shutter", () => {
    shutterFlash.getAnimations().forEach((a) => a.cancel());
    shutterFlash.animate([{ opacity: 0 }, { opacity: 0.88, offset: 0.18 }, { opacity: 0 }], {
      duration: 240,
      easing: "ease-out",
    });
  });

  // 아직 예약한 프레임이 없을 때만 다시 그리기를 요청해 중복 렌더링을 막습니다.

  function invalidate() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  // 압축 모델 데이터를 불러와 해제한 뒤 GLTFLoader에 전달합니다.
  function loadCamera(onLoad, onError) {
    const loader = new GLTFLoader();
    const script = document.createElement("script");
    script.src = modelUrl;
    script.onload = async () => {
      try {
        const buffer = await window.ZfcInflate(window.ZfcModelBase64);
        delete window.ZfcModelBase64;
        loader.parse(buffer, "", onLoad, onError);
      } catch (error) {
        onError(error);
      }
    };
    script.onerror = onError;
    document.head.append(script);
  }

  // 금속 표면에 텍스처와 반사 설정을 적용합니다.

  function applySeamlessMetal(model) {
    const loader = new THREE.TextureLoader(),
      maps = window.WornMetalMaps;
    const base = loader.load(maps.base, invalidate),
      surface = loader.load(maps.surface, invalidate);
    for (const t of [base, surface]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    }
    base.colorSpace = THREE.SRGBColorSpace;
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model),
      factor = 3 / bounds.getSize(new THREE.Vector3()).x;
    model.traverse((o) => {
      if (!o.isMesh) return;
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      if (
        !materials.some((m) =>
          /metalBright|metalGlossy|metalDark|selectors|dialBlackMetal/.test(m.name),
        )
      )
        return;
      const g = (o.geometry = gClone(o.geometry)),
        p = g.attributes.position,
        n = g.attributes.normal,
        coords = new Float32Array(p.count * 3),
        normals = new Float32Array(p.count * 3),
        nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld),
        v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).multiplyScalar(factor);
        v.toArray(coords, i * 3);
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
        v.toArray(normals, i * 3);
      }
      g.setAttribute("metalCoord", new THREE.BufferAttribute(coords, 3));
      g.setAttribute("metalAxis", new THREE.BufferAttribute(normals, 3));
      for (const m of materials) {
        if (
          !/metalBright|metalGlossy|metalDark|selectors|dialBlackMetal/.test(m.name) ||
          m.userData.seamlessMetal
        )
          return;
        m.userData.seamlessMetal = true;
        const print = /selectors|dialBlackMetal/.test(m.name);
        if (!print) {
          m.roughnessMap = null;
          m.normalMap = null;
          m.roughness = 1;
          if (/metalBright|metalGlossy/.test(m.name)) m.color.setRGB(0.82, 0.82, 0.82);
        }
        m.onBeforeCompile = (shader) => {
          shader.uniforms.wornBase = { value: base };
          shader.uniforms.wornSurface = { value: surface };
          shader.vertexShader =
            "attribute vec3 metalCoord; attribute vec3 metalAxis; varying vec3 vMetalCoord; varying vec3 vMetalAxis;\n" +
            shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvMetalCoord=metalCoord;vMetalAxis=metalAxis;",
          );
          shader.fragmentShader =
            "uniform sampler2D wornBase; uniform sampler2D wornSurface; varying vec3 vMetalCoord; varying vec3 vMetalAxis;\nvec4 metalSample(sampler2D t){vec3 w=pow(abs(normalize(vMetalAxis)),vec3(4.));w/=max(w.x+w.y+w.z,.0001);return texture2D(t,vMetalCoord.yz)*w.x+texture2D(t,vMetalCoord.xz)*w.y+texture2D(t,vMetalCoord.xy)*w.z;}\n" +
            shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <map_fragment>",
            "#include <map_fragment>\nvec4 wornColor=metalSample(wornBase);vec4 wornData=metalSample(wornSurface);diffuseColor.rgb*=mix(vec3(1.),wornColor.rgb*2.3,.4);" +
              (print ? "" : "diffuseColor.rgb*=.245;"),
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <roughnessmap_fragment>",
            "#include <roughnessmap_fragment>\nroughnessFactor=" +
              (print
                ? "mix(roughnessFactor,clamp(wornData.r,.12,.6),.45)"
                : "clamp(wornData.r,.12,.6)") +
              ";",
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <metalnessmap_fragment>",
            "#include <metalnessmap_fragment>\nmetalnessFactor*=wornData.g;" +
              (print ? "" : "metalnessFactor*=.72;"),
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <normal_fragment_maps>",
            "#include <normal_fragment_maps>\nvec3 wornDx=dFdx(-vViewPosition),wornDy=dFdy(-vViewPosition);vec3 wornR1=cross(wornDy,normal),wornR2=cross(normal,wornDx);float wornDet=dot(wornDx,wornR1);vec3 wornGrad=sign(wornDet)*(dFdx(wornData.b)*wornR1+dFdy(wornData.b)*wornR2);normal=normalize(abs(wornDet)*normal-.0015*wornGrad);",
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <lights_fragment_end>",
            "#include <lights_fragment_end>\nreflectedLight.directSpecular*=3.0375;reflectedLight.indirectSpecular*=3.0375;",
          );
        };
        m.customProgramCacheKey = () => "seamless-metal-balanced-v9-" + print;
        m.needsUpdate = true;
      }
    });
    delete window.WornMetalMaps;
    function gClone(g) {
      return g.clone();
    }
  }

  // 캔버스와 투영 카메라는 같은 표시 크기를 사용해야 모델이 늘어나지 않습니다.
  function syncModelViewport() {
    if (!renderer || !cam) return;
    const { width, height } = host.getBoundingClientRect();
    // 숨김·최소화 중의 0 크기로 투영 행렬이 손상되는 것을 방지합니다.
    if (!(width > 0 && height > 0)) return;
    const ratio = Math.min(window.devicePixelRatio || 1, innerWidth < 801 ? 1 : 1.25);
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== width || size.y !== height) {
      // CSS의 100% 크기를 유지하며 이전 화면의 px 크기를 인라인으로 고정하지 않습니다.
      renderer.setSize(width, height, false);
    }
    const aspect = width / height;
    // 가로 기준 배율을 유지합니다. 세로로 긴 창에서도 모델이 좌우로 잘리지 않습니다.
    const training = !stage.classList.contains("stage-0");
    const baseFov = 33;
    const fov = training
      ? THREE.MathUtils.radToDeg(
          2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(baseFov / 2)) * (2560 / 1340)) / aspect),
        )
      : 33;
    if (cam.aspect !== aspect || Math.abs(cam.fov - fov) > 0.00001) {
      cam.fov = fov;
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
  }

  // 렌더러·카메라·조명을 한 번 생성하고 모델 로딩을 시작합니다.

  function initialize() {
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 801 ? 1 : 1.25));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.95;
      host.append(renderer.domElement);
      scene = new THREE.Scene();
      const hdr = window.ZfcHDRI,
        bytes = atob(hdr.rgbe),
        pixels = new Float32Array(hdr.width * hdr.height * 4);
      let sum = 0;
      for (let i = 0; i < bytes.length; i += 4) {
        const factor = Math.pow(2, bytes.charCodeAt(i + 3) - 128) / 256;
        for (let j = 0; j < 3; j++) pixels[i + j] = bytes.charCodeAt(i + j) * factor;
        pixels[i + 3] = 1;
        sum += pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722;
      }
      const normalization = 0.8 / (sum / (hdr.width * hdr.height));
      for (let i = 0; i < pixels.length; i += 4)
        for (let j = 0; j < 3; j++) pixels[i + j] *= normalization;
      const sky = new THREE.DataTexture(
        pixels,
        hdr.width,
        hdr.height,
        THREE.RGBAFormat,
        THREE.FloatType,
      );
      sky.mapping = THREE.EquirectangularReflectionMapping;
      sky.colorSpace = THREE.LinearSRGBColorSpace;
      sky.needsUpdate = true;
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(sky).texture;
      scene.background = null;
      sky.dispose();
      pmrem.dispose();
      delete window.ZfcHDRI;
      cam = new THREE.PerspectiveCamera(33, 1, 0.01, 100);
      cam.position.set(0, 0.15, 4.8);
      rig = new THREE.Group();
      scene.add(rig);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x777880, 1.6));
      for (const [x, y, z, p] of [
        [3, 5, 4, 3],
        [-4, 2, 1, 1.5],
        [1, 2, -4, 2.5],
      ]) {
        const l = new THREE.DirectionalLight(0xffffff, p);
        l.position.set(x, y, z);
        scene.add(l);
      }
      new ResizeObserver(() => {
        syncModelViewport();
        invalidate();
      }).observe(host);
      loadCamera(
        (g) => {
          const box = new THREE.Box3().setFromObject(g.scene),
            center = box.getCenter(new THREE.Vector3()),
            size = box.getSize(new THREE.Vector3());
          g.scene.position.sub(center);
          const wrapper = new THREE.Group();
          wrapper.add(g.scene);
          wrapper.scale.setScalar(2.22 / Math.max(size.x, size.y, size.z));
          rig.add(wrapper);
          g.scene.traverse((o) => {
            if (o.isMesh)
              for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
                if (
                  /camara_fujiXT3metalBright|camara_fujiXT3metalGlossy|camara_fujiXT3selectors|camara_dialBlackMetal/.test(
                    m.name,
                  )
                ) {
                  m.metalness = 1;
                  m.roughness = m.name === "camara_fujiXT3metalGlossy" ? 0.55 : 0.72;
                  m.envMapIntensity = ((1.25 * 2) / 3) * 0.08575;
                }
                if (m.name === "camara_fujiXT3metalDark") m.envMapIntensity = 0.08575;
                if (m.name === "camara_fujiXT3glass") {
                  m.color.setRGB(0.012, 0.018, 0.022);
                  m.envMapIntensity = 0.7;
                }
              }
          });
          applySeamlessMetal(g.scene);
          rig.updateMatrixWorld(true);
          const actualBounds = new THREE.Box3();
          g.scene.traverse((o) => {
            if (o.isMesh && o.visible) actualBounds.union(new THREE.Box3().setFromObject(o));
          });
          const actualCenter = wrapper.worldToLocal(actualBounds.getCenter(new THREE.Vector3()));
          g.scene.position.sub(actualCenter);
          loaded = true;
          status.hidden = true;
          invalidate();
        },
        () => failure("모델을 불러오지 못했습니다."),
      );
      renderer.domElement.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        failure("3D 연결이 중단되었습니다.");
      });
    } catch {
      failure("이 브라우저에서 3D를 표시할 수 없습니다.");
    }
  }
  function failure(message) {
    status.hidden = false;
    status.textContent = message + " ";
    const b = document.createElement("button");
    b.textContent = "다시 시도";
    b.onclick = () => location.reload();
    status.append(b);
  }
  const ray = new THREE.Raycaster(),
    pos = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    anchors = [
      [-1.008, -0.14, 0.336],
      [0, -0.14, 0.896],
    ],
    hotspots = $$(".hotspot");
  const shutterBodyGeometry = new Map(),
    shutterLensVisibility = new Map();
  // 4번 탭에서는 렌즈를 숨기고 바디만 표시합니다. 다른 탭에서는 원래 모델을 복원합니다.
  function showShutterBody(onlyBody) {
    if (!rig || !loaded) return;
    const main = rig.getObjectByName("fujiXT3");
    if (main && shutterBodyGeometry.size === 0)
      main.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const original = mesh.geometry,
          body = original.clone(),
          position = body.attributes.position,
          source = body.index,
          index = [],
          groups = original.groups.length
            ? original.groups
            : [{ start: 0, count: source ? source.count : position.count, materialIndex: 0 }];
        body.clearGroups();
        for (const group of groups) {
          const start = index.length;
          for (let i = group.start; i < group.start + group.count; i += 3) {
            const vertices = [0, 1, 2].map((n) => (source ? source.getX(i + n) : i + n));
            if (vertices.some((v) => position.getZ(v) < 0.18)) index.push(...vertices);
          }
          body.addGroup(start, index.length - start, group.materialIndex);
        }
        body.setIndex(index);
        shutterBodyGeometry.set(mesh, { original, body });
      });
    shutterBodyGeometry.forEach(
      ({ original, body }, mesh) => (mesh.geometry = onlyBody ? body : original),
    );
    for (const name of [
      "lens",
      "fujiXT3_013",
      "fujiXT3_014",
      "fujiXT3_015",
      "fujiXT3_016",
      "fujiXT3_017",
      "fujiXT3_018",
    ]) {
      const object = rig.getObjectByName(name);
      if (!object) continue;
      if (!shutterLensVisibility.has(object)) shutterLensVisibility.set(object, object.visible);
      object.visible = onlyBody ? false : shutterLensVisibility.get(object);
    }
  }
  // 현재 탭에 맞는 모델 각도·크기·위치를 적용하고 화면을 그립니다.
  function render(time) {
    frame = 0;
    let c = selectedChapter;
    const chapterChanged = chapter !== c;
    if (chapterChanged) {
      // 언박싱에서 나올 때는 보이지 않던 표시가 날아오지 않도록 즉시 배치합니다.
      const animateTabIndicator = chapter !== 0 && c !== 0;
      window.webSound?.play("tab");
      if (c === 0) {
        if (!unboxKit.state.opened) {
          document.dispatchEvent(new Event("unbox-reset"));
          document.body.classList.add("intro-locked");
          document.documentElement.classList.add("intro-locked");
        }
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }
      chapter = c;
      stage.className = "stage stage-" + c;
      $$(".header nav a").forEach((n, i) =>
        i === c ? n.setAttribute("aria-current", "step") : n.removeAttribute("aria-current"),
      );
      navigationPill.moveTo(c, animateTabIndicator);
      $(".progress i").style.width = ((c + 1) / ids.length) * 100 + "%";
    }
    stage.style.clipPath =
      c >= 2
        ? "inset(" +
          Math.max(0, $("#" + ids[c]).getBoundingClientRect().top - navHeight()) +
          "px 0 0 0)"
        : "";
    explorer.update(c);
    shutterLab.update(c === 3);
    document.body.classList.toggle("is-unboxing", c === 0);
    $(".package-line").hidden = c !== 0;
    const unbox = $("#unbox"),
      progress = THREE.MathUtils.clamp(
        -unbox.getBoundingClientRect().top / (unbox.offsetHeight - innerHeight),
        0,
        1,
      );
    stage.style.setProperty("--reveal", progress);
    stage.style.top = "";
    if (!renderer || !rig) return;
    // 화면 변경 직후 관찰자 콜백보다 먼저 그리는 프레임도 비율을 맞춥니다.
    syncModelViewport();
    showShutterBody(c === 3);
    let rx = -0.13 - progress * 0.22,
      ry = -0.35 + progress * 0.55,
      scale = 1,
      py = -0.12 + progress * 0.1;
    if (c === 1) {
      rx = explorer.state.rx;
      ry = explorer.state.ry;
      scale = (innerWidth <= 800 ? 0.62 : 1.28) * explorer.state.zoom;
      py =
        (((35 * 96) / 25.4) *
          2 *
          cam.position.z *
          Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) /
        Math.max(1, host.clientHeight);
    }
    if (c === 2) {
      // 렌즈 링과 윗면이 보이는 이전 내려다보기 구도를 복원합니다.
      rx = Math.PI / 2 + 0.3 + THREE.MathUtils.degToRad(15);
      ry = 0;
      scale = 0.92;
      py =
        -1.05 -
        (((20 * 96) / 25.4) *
          2 *
          cam.position.z *
          Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) /
          Math.max(1, host.clientHeight);
    }
    if (c === 3) {
      rx = Math.PI / 2 + 0.3 + THREE.MathUtils.degToRad(15);
      ry = 0;
      scale = 0.924; // 현재 크기 0.84에서 10% 확대
      py =
        -0.42 +
        (((-28 * 96) / 25.4) *
          2 *
          cam.position.z *
          Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) /
          Math.max(1, host.clientHeight);
    }
    // 하단 카메라는 창 높이가 달라져도 기준 화면과 같은 아래쪽 위치를 유지합니다.
    if (c >= 2) {
      const visibleHeight = 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const referenceHeight = 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(33 / 2));
      py -= (visibleHeight - referenceHeight) / 2;
    }
    if (document.documentElement.classList.contains("camera-mobile-portrait")) {
      if (c === 1) scale *= 1.45;
      if (c >= 2) {
        // 세로 화면에서는 조작 가능한 렌즈·다이얼을 하단 카드 위로 들어 올립니다.
        const visibleHeight = 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
        py += visibleHeight * 0.27;
        scale *= 1.35;
      }
    } else if (innerWidth <= 800) scale *= c === 3 ? 0.52 : 0.72;
    if (chapterChanged && c !== 0 && renderer) {
      renderer.domElement.getAnimations().forEach((a) => a.cancel());
      if (!reduced.matches && c < 2)
        renderer.domElement.animate([{ opacity: 0.25 }, { opacity: 1 }], {
          duration: 300,
          easing: "ease-out",
        });
    }
    const speed =
      reduced.matches || chapterChanged ? 1 : 1 - Math.exp(-Math.min(time - last, 50) / 170);
    last = time;
    rig.rotation.order = c >= 2 ? "ZYX" : "XYZ";
    rig.rotation.z = c >= 2 ? Math.PI : 0;
    rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, rx, speed);
    rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, ry, speed);
    rig.scale.setScalar(THREE.MathUtils.lerp(rig.scale.x, scale, speed));
    rig.position.y = THREE.MathUtils.lerp(rig.position.y, py, speed);
    rig.position.x = 0;
    rig.updateMatrixWorld(true);
    if (c === 2 && loaded) {
      const frontRing = rig.getObjectByName("fujiXT3_014");
      if (frontRing) {
        const axis = frontRing.getWorldPosition(new THREE.Vector3());
        rig.position.x = -axis.x;
        rig.updateMatrixWorld(true);
      }
    }
    hotspots.forEach((b) => {
      b.hidden = true;
      b.tabIndex = -1;
    });
    renderer.render(scene, cam);
    explorer.afterRender();
    if (
      Math.abs(rig.rotation.x - rx) +
        Math.abs(rig.rotation.y - ry) +
        Math.abs(rig.scale.x - scale) +
        Math.abs(rig.position.y - py) >
      0.002
    )
      invalidate();
  }
  // 네비게이션에서 선택한 탭으로만 이동합니다. 휠로는 탭을 바꾸지 않습니다.
  function navigateChapter(index) {
    selectedChapter = index;
    if (index !== 0) {
      document.body.classList.remove("intro-locked");
      document.documentElement.classList.remove("intro-locked");
    }
    window.scrollTo({
      top: index === 0 ? 0 : $("#" + ids[index]).offsetTop - navHeight(),
      left: 0,
      behavior: "instant",
    });
    invalidate();
  }
  $$('a[href^="#"]').forEach((link) => {
    const index = ids.indexOf(link.getAttribute("href").slice(1));
    if (index < 0) return;
    link.addEventListener("click", (e) => {
      e.preventDefault();
      navigateChapter(index);
    });
  });
  window.addEventListener(
    "scroll",
    () => {
      const top = selectedChapter === 0 ? 0 : $("#" + ids[selectedChapter]).offsetTop - navHeight();
      if (Math.abs(scrollY - top) > 1) window.scrollTo({ top, left: 0, behavior: "instant" });
      invalidate();
    },
    { passive: true },
  );
  window.addEventListener("resize", () => navigateChapter(selectedChapter), { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else invalidate();
  });
  reduced.addEventListener("change", invalidate);
  const explorer = window.createCameraExplorer({
    THREE,
    host,
    stage,
    parts,
    get: () => ({ renderer, scene, cam, rig, loaded }),
    invalidate,
  });
  window.CameraExplorer = explorer;
  initialize();
  invalidate();
  if (document.modelContext?.registerTool) {
    document.modelContext.registerTool({
      name: "navigate_camera_chapter",
      description: "Open a camera learning chapter",
      inputSchema: {
        type: "object",
        properties: { chapter: { type: "string", enum: ids } },
        required: ["chapter"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false },
      execute: async ({ chapter: c }) => {
        if (!ids.includes(c)) throw Error("Unknown chapter");
        navigateChapter(ids.indexOf(c));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return { chapter: c };
      },
    });
  }

  setup(0);
}).catch((error) => {
  console.error(error);
  const status = document.querySelector(".model-status");
  status.hidden = false;
  status.textContent = "3D 로딩에 실패했습니다. 최신 브라우저에서 새로고침해 주세요.";
});
