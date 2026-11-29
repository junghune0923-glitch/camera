/** 1번 탭: 개봉 후 구성품 선택. 이 페이지를 떠나도 열린 상태를 유지합니다. */
window.createUnboxKit = ({ navigate }) => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const state = { opened: false, ready: false };
  const kit = document.createElement("section");
  kit.className = "unbox-kit";
  kit.hidden = true;
  kit.setAttribute("aria-label", "구성품 선택: 카메라, 렌즈, 셔터 스피드");
  // 원본 사진의 윗면만 떼어 움직입니다. 몸체와 바닥 그림자는 원래 자리에 남습니다.
  kit.innerHTML = `<svg class="kit-defs" aria-hidden="true"><defs><clipPath id="kit-body-cut" clipPathUnits="objectBoundingBox"><path clip-rule="evenodd" d="M0 0H1V1H0Z M.16813 .10142H.83877L.87202 .80325H.13425Z"/></clipPath></defs></svg>
    <div class="kit-tray"><div class="kit-items"></div></div>
    <div class="kit-lid"><svg class="kit-lid-face kit-lid-front" viewBox="0 0 1594 986" aria-hidden="true"><defs><clipPath id="kit-lid-cut"><path d="M268 100H1337L1390 792H214Z"/></clipPath></defs><image href="./images/xt3-box.png" width="1594" height="986" clip-path="url(#kit-lid-cut)"/></svg>
    <svg class="kit-lid-face kit-lid-back" viewBox="0 0 1594 986" aria-hidden="true"><defs><linearGradient id="kit-paper" x2=".8" y2="1"><stop stop-color="#111213"/><stop offset=".5" stop-color="#242526"/><stop offset="1" stop-color="#151617"/></linearGradient><pattern id="kit-paper-fiber" width="600" height="840" patternUnits="userSpaceOnUse"><image href="./images/kit-paper-texture.jpg" width="600" height="840" style="filter:grayscale(1) contrast(3.5) brightness(.56)"/></pattern></defs><path d="M257 100H1326L1380 792H204Z" fill="url(#kit-paper)" stroke="#373839" stroke-width="6"/><path d="M257 100H1326L1380 792H204Z" fill="url(#kit-paper-fiber)" opacity=".5" style="mix-blend-mode:soft-light"/><path d="M275 119H1309L1360 773H224Z" fill="none" stroke="#080909" stroke-width="3"/></svg></div>`;
  const photo = document.querySelector(".box-photo");
  photo.append(kit);
  // 앞·뒷면 사이를 실제 3D 옆면으로 연결해 회전 중에도 틈이 생기지 않게 합니다.
  const lid = kit.querySelector(".kit-lid");
  const lidEdges = Array.from({ length: 4 }, (_, index) => {
    const edge = document.createElement("i");
    edge.className = "kit-lid-edge kit-lid-edge-" + index;
    edge.setAttribute("aria-hidden", "true");
    lid.append(edge);
    return edge;
  });
  // 첨부 SVG를 알파 마스크로 사용해 원본 비율과 호버 색상 효과를 유지합니다.
  const icons = {
    body: "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyBpZD0iX+ugiOydtOyWtF8yIiBkYXRhLW5hbWU9IuugiOydtOyWtCAyIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNDUuMzMgMTA4LjEzIj4KICA8ZGVmcz4KICAgIDxzdHlsZT4KICAgICAgLmNscy0xIHsKICAgICAgICBmaWxsOiAjZmZmOwogICAgICB9CiAgICA8L3N0eWxlPgogIDwvZGVmcz4KICA8ZyBpZD0iX+ugiOydtOyWtF8xLTIiIGRhdGEtbmFtZT0i66CI7J207Ja0IDEiPgogICAgPHBhdGggY2xhc3M9ImNscy0xIiBkPSJNMTQwLjI4LDIzLjE3aC0yMy4zYy0yLjA2LDAtMy45MS0xLjI1LTQuNjgtMy4xNmwtNi43NS0xNi44NGMtLjc3LTEuOTItMi42Mi0zLjE3LTQuNjgtMy4xN2gtNTYuNDFjLTIuMDYsMC0zLjkxLDEuMjUtNC42OCwzLjE3bC02Ljc1LDE2Ljg0Yy0uNzcsMS45MS0yLjYyLDMuMTYtNC42OSwzLjE2SDUuMDRjLTIuNzgsMC01LjA0LDIuMjYtNS4wNCw1LjA0djc0Ljg4YzAsMi43OCwyLjI2LDUuMDQsNS4wNCw1LjA0aDEzNS4yNGMyLjc5LDAsNS4wNS0yLjI2LDUuMDUtNS4wNFYyOC4yMUMxNDUuMzMsMjUuNDMsMTQzLjA3LDIzLjE3LDE0MC4yOCwyMy4xN1pNNzIuNjYsOTMuODZjLTE1LjU4LDAtMjguMjEtMTIuNjMtMjguMjEtMjguMjFzMTIuNjMtMjguMjEsMjguMjEtMjguMjEsMjguMjIsMTIuNjMsMjguMjIsMjguMjFTODguMjUsOTMuODYsNzIuNjYsOTMuODZaIi8+CiAgPC9nPgo8L3N2Zz4=",
    lens: "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyBpZD0iX+ugiOydtOyWtF8yIiBkYXRhLW5hbWU9IuugiOydtOyWtCAyIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjUgMTI1LjAzIj4KICA8ZGVmcz4KICAgIDxzdHlsZT4KICAgICAgLmNscy0xIHsKICAgICAgICBmaWxsOiAjZmZmOwogICAgICB9CiAgICA8L3N0eWxlPgogIDwvZGVmcz4KICA8ZyBpZD0iX+ugiOydtOyWtF8xLTIiIGRhdGEtbmFtZT0i66CI7J207Ja0IDEiPgogICAgPGc+CiAgICAgIDxwYXRoIGNsYXNzPSJjbHMtMSIgZD0iTTIyLjQyLDE0LjU4QzM3LjMxLDEuOTcsNTYuNzEtMi41NCw3NS42OCwxLjM2YzEuMDQuMjIsMS41NSwxLjQsMS4wMiwyLjMybC0yOS42MSw1MS4yNWMtLjYsMS4wNS0yLjExLDEuMDUtMi43MiwwTDIyLjA4LDE2LjU3QzIxLjcsMTUuOTEsMjEuODQsMTUuMDcsMjIuNDIsMTQuNThaIi8+CiAgICAgIDxwYXRoIGNsYXNzPSJjbHMtMSIgZD0iTTgwLjYsNzAuMTZsMjIuMzQsMzguMjdjLjM4LjY1LjI1LDEuNS0uMzMsMS45OS0xNC40NywxMi4yNC0zNC4wMywxNy4zMi01My4yNSwxMy4yLTEuMDMtLjIyLTEuNTMtMS40LTEtMi4zMmwyOS41My01MS4xM0M3OC40OSw2OS4xMiw4MCw2OS4xMiw4MC42LDcwLjE2WiIvPgogICAgICA8cGF0aCBjbGFzcz0iY2xzLTEiIGQ9Ik02MC4xMiw0Mi45OUw4Mi4xNCw0LjU1Yy4zOC0uNjYsMS4xOS0uOTcsMS45MS0uNywxOC4xMiw2LjcyLDMyLjA4LDIxLjE5LDM3Ljk0LDM5LjUuMzMsMS4wMi0uNDIsMi4wNy0xLjUsMi4wN2wtNTkuMDEtLjA4QzYwLjI4LDQ1LjM0LDU5LjUyLDQ0LjA0LDYwLjEyLDQyLjk5WiIvPgogICAgICA8cGF0aCBjbGFzcz0iY2xzLTEiIGQ9Ik00LjU5LDc5LjkzbDU5LjA4LS4yNmMxLjIxLDAsMS45NywxLjMsMS4zNywyLjM1bC0yMi4yMiwzOC40NGMtLjM4LjY2LTEuMTkuOTYtMS45MS42OS0xNy40OC02LjU1LTMxLjUtMjAuMTYtMzcuOC0zOS4xM0MyLjc4LDgxLDMuNTIsNzkuOTQsNC41OSw3OS45M1oiLz4KICAgICAgPHBhdGggY2xhc3M9ImNscy0xIiBkPSJNNzguMzYsNTAuODJsNDQuMTgtLjJjLjc3LDAsMS40NC41NSwxLjU3LDEuMywzLjE2LDE4Ljc3LTIuMTIsMzguMTEtMTUuMjQsNTIuNDEtLjcyLjc5LTIsLjY2LTIuNTQtLjI2bC0yOS4zMi01MC44OUM3Ni40MSw1Mi4xMyw3Ny4xNiw1MC44Myw3OC4zNiw1MC44MloiLz4KICAgICAgPHBhdGggY2xhc3M9ImNscy0xIiBkPSJNLjk4LDczLjEzYy0zLjM3LTE4LjU5LDIuMDItMzcuODgsMTUuMDctNTIuNDYuNy0uNzksMS45OC0uNjMsMi41MS4yOGwyOS4zOSw1MC45Yy42MSwxLjA1LS4xNCwyLjM1LTEuMzUsMi4zNmwtNDQuMDYuMjFDMS43OCw3NC40MiwxLjEyLDczLjg4Ljk4LDczLjEzWiIvPgogICAgPC9nPgogIDwvZz4KPC9zdmc+",
    photos:
      "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyBpZD0iX+ugiOydtOyWtF8yIiBkYXRhLW5hbWU9IuugiOydtOyWtCAyIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNTkuMiAxNTkuODIiPgogIDxkZWZzPgogICAgPHN0eWxlPgogICAgICAuY2xzLTEgewogICAgICAgIGZpbGw6ICNmZmY7CiAgICAgIH0KICAgIDwvc3R5bGU+CiAgPC9kZWZzPgogIDxnIGlkPSJf66CI7J207Ja0XzEtMiIgZGF0YS1uYW1lPSLroIjsnbTslrQgMSI+CiAgICA8Zz4KICAgICAgPHBhdGggY2xhc3M9ImNscy0xIiBkPSJNOTcuNTEsMTU2LjE0Yy0xLjctMi4zNS0xLjkyLTQuNjgtMi4wNy03LjM2bC4xNC0yNy4zMS0yNi43Ny0xNi40MS0xNi4zMSwyOS4wNmMtMS40NiwyLjM2LTMuMjUsMy45My02LjA2LDQuMjRsLTguMjcuMTEtMjguMDEuMTJjLTUuNS4wMi05Ljc3LTQuMDMtMTAuMTQtOS4yM3MzLjE3LTEwLjY0LDguODEtMTAuNjdsMjkuMTctLjE1LDMwLjIxLTU0LjA0LDYuNjItMTIuMDQtMTYuNzMuMTItMTQuMTQsMTcuOWMtMi41MSwzLjE3LTYuNSw1LjA3LTEwLjIsMi42NHMtMy42Ni03LjA3LTEuMjgtMTAuNTlsMTUuNTgtMjMuMDhjMi41LTMuNyw2LjEzLTUuMzUsMTAuNjYtNS4yOGwzMC41Ny40NmMzLjE1LjA1LDUuOTQsMS40Niw4LjU0LDIuOSw0LjIzLDIuNSw3LjM5LDUuOCwxMC41OCw5LjQ5LDUuNTQsNi40MSwxMC4xNSwxMy4xNSwxNSwyMC4zMWwyNy44My4wM2M0LjkxLDAsOC4yNCw0LjE5LDcuOTQsOC42NS0uMzQsNS4xMi00LjcyLDcuMzEtOS43NSw3LjI4bC0zMi43Ny0uMTRjLTIuMjYuMS00LjA2LS44My01LjQxLTIuNTNsLTEwLjQ1LTEzLjA5LTEwLjY3LDE4LjgyLTMuNTgsNS43MSwxNC40OSw5LjAzLDExLjU4LDcuNTZjMS44LDEuMTgsMi42LDMuMjMsMi42MSw1LjQ3bC4yLDMyLjljLjAyLDMuMTQtLjQxLDYuNTgtMi4zLDkuMUMxMDkuMzMsMTYxLjE4LDEwMS41NywxNjAuOTIsOTcuNTEsMTU2LjE0WiIvPgogICAgICA8Y2lyY2xlIGNsYXNzPSJjbHMtMSIgY3g9IjEwNS45NSIgY3k9IjE3LjU0IiByPSIxNy41NCIvPgogICAgPC9nPgogIDwvZz4KPC9zdmc+",
  };
  const items = [
    ["body", "카메라", 1],
    ["lens", "조리개", 2],
    ["photos", "셔터 스피드", 3],
  ];
  const buttons = items.map(([key, label, index]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "kit-item kit-item-" + key;
    button.disabled = true;
    button.setAttribute("aria-label", label + " · " + (index + 1) + "번 탭으로 이동");
    // 넓고 부드러운 안쪽 그림자와 반대편 빛으로 종이가 눌린 둥근 음각을 표현합니다.
    const bevel = (suffix, color) => {
      const id = "kit-deboss-" + key + suffix;
      return `<svg viewBox="0 0 115 115" aria-hidden="true"><defs><filter id="${id}" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB"><feFlood flood-color="${color}" result="ink"/><feComposite in="ink" in2="SourceAlpha" operator="in" result="face"/><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="rounded"/><feOffset in="rounded" dx="2.1" dy="2.8" result="offsetDark"/><feComposite in="SourceAlpha" in2="offsetDark" operator="out" result="innerTop"/><feFlood flood-color="#636460" flood-opacity=".62" result="dark"/><feComposite in="dark" in2="innerTop" operator="in" result="shadow"/><feOffset in="rounded" dx="-1.4" dy="-2" result="offsetLight"/><feComposite in="SourceAlpha" in2="offsetLight" operator="out" result="innerBottom"/><feFlood flood-color="#fffefa" flood-opacity=".9" result="light"/><feComposite in="light" in2="innerBottom" operator="in" result="highlight"/><feMerge><feMergeNode in="face"/><feMergeNode in="shadow"/><feMergeNode in="highlight"/></feMerge></filter></defs><image href="${icons[key]}" width="115" height="115" preserveAspectRatio="xMidYMid meet" filter="url(#${id})"/></svg>`;
    };
    button.innerHTML =
      '<span class="kit-icon">' +
      bevel("", "#e7e6e0") +
      '<span class="kit-icon-hover">' +
      bevel("-hover", "#bfc1bd") +
      '</span></span><span class="kit-finger" aria-hidden="true"></span>';
    button.addEventListener("pointerenter", (event) => {
      const bounds = button.querySelector(".kit-icon").getBoundingClientRect();
      // 버튼의 빈 곳에서 진입해도 시작점이 아이콘 밖으로 튀지 않게 제한합니다.
      const percent = (value, start, size) =>
        Math.max(0, Math.min(100, ((value - start) / size) * 100));
      button.style.setProperty(
        "--kit-hover-x",
        percent(event.clientX, bounds.left, bounds.width) + "%",
      );
      button.style.setProperty(
        "--kit-hover-y",
        percent(event.clientY, bounds.top, bounds.height) + "%",
      );
    });
    button.onclick = () => {
      if (state.ready) navigate(index);
    };
    kit.querySelector(".kit-items").append(button);
    return button;
  });
  // 직사각형 트레이를 원본 상자 윗면의 네 꼭짓점에 투영합니다.
  function fitTray() {
    const w = photo.clientWidth,
      h = photo.clientHeight;
    const thickness = (w * 14) / 1594;
    kit.style.setProperty("--kit-lid-depth", thickness + "px");
    const corners = [
      [268, 100],
      [1337, 100],
      [1390, 792],
      [214, 792],
    ].map(([x, y]) => [(x / 1594) * w, (y / 986) * h]);
    lidEdges.forEach((edge, index) => {
      const [x, y] = corners[index],
        [x2, y2] = corners[(index + 1) % 4];
      const length = Math.hypot(x2 - x, y2 - y),
        tx = (x2 - x) / length,
        ty = (y2 - y) / length;
      edge.style.width = length + "px";
      edge.style.height = thickness + "px";
      edge.style.transform =
        "matrix3d(" + [tx, ty, 0, 0, 0, 0, -1, 0, -ty, tx, 0, 0, x, y, 0, 1].join(",") + ")";
    });
    const source = [
      [0, 0],
      [1200, 0],
      [1200, 700],
      [0, 700],
    ];
    const dest = [
      [(268 / 1594) * w, (100 / 986) * h],
      [(1337 / 1594) * w, (100 / 986) * h],
      [(1390 / 1594) * w, (792 / 986) * h],
      [(214 / 1594) * w, (792 / 986) * h],
    ];
    const rows = [];
    source.forEach(([x, y], i) => {
      const [u, v] = dest[i];
      rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    });
    for (let c = 0; c < 8; c++) {
      let pivot = c;
      for (let r = c + 1; r < 8; r++)
        if (Math.abs(rows[r][c]) > Math.abs(rows[pivot][c])) pivot = r;
      [rows[c], rows[pivot]] = [rows[pivot], rows[c]];
      const d = rows[c][c];
      if (Math.abs(d) < 1e-10) return;
      for (let k = c; k <= 8; k++) rows[c][k] /= d;
      for (let r = 0; r < 8; r++)
        if (r !== c) {
          const f = rows[r][c];
          for (let k = c; k <= 8; k++) rows[r][k] -= f * rows[c][k];
        }
    }
    const [a, b, c, d, e, f, g, h2] = rows.map((r) => r[8]);
    kit.querySelector(".kit-tray").style.transform =
      "matrix3d(" + [a, d, 0, g, b, e, 0, h2, 0, 0, 1, 0, c, f, 0, 1].join(",") + ")";
  }
  new ResizeObserver(fitTray).observe(photo);
  fitTray();
  let readyTimer = 0;
  function finishOpening() {
    if (state.ready) return;
    clearTimeout(readyTimer);
    state.ready = true;
    buttons.forEach((button) => (button.disabled = false));
    document.dispatchEvent(new Event("unbox-opened"));
  }
  function visibility() {
    kit.hidden = !state.opened || !document.body.classList.contains("is-unboxing");
    // 개봉 중 다른 탭을 골라도 돌아오면 완전히 열린 상태로 남깁니다.
    if (kit.hidden && state.opened && !state.ready) {
      kit.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
      finishOpening();
    }
  }
  new MutationObserver(visibility).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  function open() {
    if (state.opened) return;
    state.opened = true;
    document.body.classList.remove(
      "intro-locked",
      "seal-focus",
      "unbox-blurring",
      "camera-emerging",
    );
    document.documentElement.classList.remove("intro-locked");
    document.body.classList.add("unbox-kit-open");
    kit.classList.add("is-open");
    visibility();
    const lid = kit.querySelector(".kit-lid");
    if (!reduced.matches) {
      // 개봉 순간에만 한 번 페이드인합니다. 탭 복귀 때는 재생하지 않습니다.
      document.querySelectorAll(".header, .progress").forEach((element) => {
        element.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 1000,
          delay: 120,
          easing: "cubic-bezier(.22,1,.36,1)",
          fill: "backwards",
        });
      });
      lid.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(108deg)" }], {
        duration: 1250,
        easing: "cubic-bezier(.22,1,.36,1)",
      });
      kit
        .querySelector(".kit-tray")
        .animate([{ filter: "brightness(.26)" }, { filter: "brightness(1)" }], {
          duration: 1300,
          easing: "ease-out",
        });
      kit.querySelector(".kit-items").animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 650,
        delay: 300,
        fill: "backwards",
        easing: "ease-out",
      });
    }
    readyTimer = setTimeout(finishOpening, reduced.matches ? 0 : 1300);
  }
  visibility();
  return { state, open };
};
