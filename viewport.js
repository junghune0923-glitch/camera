/**
 * 2560px 기준 가로폭을 화면에 맞추고, 세로 영역은 실제 창 높이를 사용합니다.
 * iframe은 별도 앱 복사본이 아니라 이 index.html 자체를 재사용합니다.
 * 실제 조작은 프레임 안의 원래 좌표계에서 처리하므로 회전·드래그 비율도 유지됩니다.
 */
(() => {
  const design = { width: 2560, height: 1440 };
  const embedded = new URL(location.href).searchParams.get("_canvas") === "1";
  // 휴대폰은 데스크톱 전체를 축소하지 않고 방향별 작업 폭을 사용합니다.
  function layoutWidth(width, height) {
    return Math.min(width, height) <= 600 ? (width > height ? 1280 : 900) : design.width;
  }
  function mobileLayout(width, height, value) {
    const mobile = Math.min(width, height) <= 600;
    document.documentElement.classList.toggle("camera-mobile", mobile);
    document.documentElement.classList.toggle("camera-mobile-portrait", mobile && height >= width);
    document.documentElement.style.setProperty("--mobile-unit", 1 / value + "px");
  }
  const nativeRatio = window.devicePixelRatio || 1;
  let scale = 1;
  const ready =
    document.readyState === "loading"
      ? new Promise((resolve) =>
          document.addEventListener("DOMContentLoaded", resolve, { once: true }),
        )
      : Promise.resolve();
  if (!embedded) {
    document.documentElement.classList.add("camera-layout-host");
    ready.then(() => {
      document.body.className = "camera-layout-host";
      const shell = document.createElement("div");
      shell.className = "camera-frame-shell";
      const iframe = document.createElement("iframe");
      iframe.className = "camera-design-frame";
      iframe.title = "FUJIFILM X-T3 카메라 체험";
      iframe.width = design.width;
      iframe.height = design.height;
      const source = new URL(location.href);
      source.searchParams.set("_canvas", "1");
      iframe.src = source.href;
      shell.append(iframe);
      // 바깥 문서의 중복 UI는 제거하고 실제 체험 화면만 유지합니다.
      document.body.replaceChildren(shell);
      function fit() {
        const width = window.innerWidth,
          height = window.innerHeight;
        const logicalWidth = layoutWidth(width, height);
        scale = width / logicalWidth;
        iframe.style.width = logicalWidth + "px";
        const logicalHeight = height / scale;
        iframe.style.height = logicalHeight + "px";
        shell.style.width = width + "px";
        shell.style.height = height + "px";
        iframe.style.transform = "scale(" + scale + ")";
        iframe.contentWindow?.postMessage(
          { type: "camera-layout-scale", scale, width, height },
          "*",
        );
      }
      iframe.addEventListener("load", fit);
      window.addEventListener("resize", fit, { passive: true });
      window.visualViewport?.addEventListener("resize", fit, { passive: true });
      fit();
      window.addEventListener("message", (event) => {
        if (
          event.source !== iframe.contentWindow ||
          event.data?.type !== "camera-layout-background"
        )
          return;
        const color = event.data.color;
        if (typeof color === "string" && /^rgba?\([\d\s.,%]+\)$/.test(color))
          document.body.style.backgroundColor = color;
      });
    });
    return;
  }
  // 작은 화면에서 2560px짜리 버퍼를 그대로 그리지 않고 실제 표시 해상도에 맞춥니다.
  try {
    scale = parent.innerWidth / layoutWidth(parent.innerWidth, parent.innerHeight);
    mobileLayout(parent.innerWidth, parent.innerHeight, scale);
  } catch {}
  try {
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      get: () => Math.max(0.1, nativeRatio * scale),
    });
  } catch {}
  window.addEventListener("message", (event) => {
    if (event.source !== parent || event.data?.type !== "camera-layout-scale") return;
    const value = event.data.scale;
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      scale = value;
      mobileLayout(event.data.width, event.data.height, scale);
      window.dispatchEvent(new Event("resize"));
    }
  });
  ready.then(async () => {
    function background() {
      parent.postMessage(
        {
          type: "camera-layout-background",
          color: getComputedStyle(document.body).backgroundColor,
        },
        "*",
      );
    }
    new MutationObserver(background).observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });
    background();
    // 원래의 모듈 순서를 유지합니다. 프레임을 감싼 바깥 문서에서는 중복 실행하지 않습니다.
    const sources = [
      ...document.querySelectorAll('script[type="application/x-camera-module"][src]'),
    ];
    // 다운로드는 병렬로 준비하고 실행 순서만 유지합니다.
    sources.forEach((source) => {
      const preload = document.createElement("link");
      preload.rel = "preload";
      preload.as = "script";
      preload.href = source.src;
      document.head.append(preload);
    });
    for (const source of sources) {
      try {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = source.src;
          script.onload = resolve;
          script.onerror = reject;
          document.body.append(script);
        });
      } catch {
        const status = document.querySelector(".model-status");
        if (status) {
          status.hidden = false;
          status.textContent = "체험 파일을 불러오지 못했습니다. 페이지를 새로고침해 주세요.";
        }
        break;
      }
    }
    // 조절 막대의 선택 구간도 값과 함께 갱신합니다. 모델에서 조작한 값도 반영합니다.
    const sliders = [
      ...document.querySelectorAll(".lens-lab-controls input,.shutter-training-controls input"),
    ];
    function paint() {
      sliders.forEach((input) =>
        input.style.setProperty(
          "--control-fill",
          ((+input.value - +input.min) / (+input.max - +input.min)) * 100 + "%",
        ),
      );
    }
    sliders.forEach((input) => input.addEventListener("input", paint));
    // 모델 링·다이얼은 output을 갱신하므로 그 변경만 관찰합니다.
    document
      .querySelectorAll(".lens-lab-controls output,.shutter-training-controls output")
      .forEach((output) =>
        new MutationObserver(paint).observe(output, {
          childList: true,
          characterData: true,
          subtree: true,
        }),
      );
    paint();
  });
})();
