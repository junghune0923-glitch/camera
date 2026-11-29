const ICON_ASSETS = {
  "images/ring.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_2%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%202%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2090.77%2090.79%22%3E%0A%20%20%3Cg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1-2%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%3E%0A%20%20%20%20%3Cg%3E%0A%20%20%20%20%20%20%3Cpath%20d%3D%22M75.21%2C79.58c-11.29%2C9.98-26.36%2C13.37-40.91%2C9.89l23.26-40.27L75.21%2C79.58Z%22%2F%3E%0A%20%20%20%20%20%20%3Cpath%20d%3D%22M33.23%2C41.54L15.54%2C11.23C26.49%2C1.56%2C41.68-2.31%2C56.43%2C1.37L33.23%2C41.54Z%22%2F%3E%0A%20%20%20%20%20%20%3Cpath%20d%3D%22M48.09%2C57.87l-17.45%2C30.45c-14.09-4.9-24.87-16.2-28.91-30.51L48.09%2C57.87Z%22%2F%3E%0A%20%20%20%20%20%20%3Cpath%20d%3D%22M88.98%2C32.74l-46.43.21L60.16%2C2.49C73.73%2C7.27%2C84.57%2C17.85%2C88.98%2C32.74Z%22%2F%3E%0A%20%20%20%20%20%20%3Cpath%20d%3D%22M35.83%2C53.88l-35.01.16c-2.74-14.43%2C1.43-29.43%2C11.97-40.14L35.83%2C53.88Z%22%2F%3E%0A%20%20%20%20%20%20%3Cpath%20d%3D%22M89.88%2C36.75c2.91%2C14.28-1.35%2C29.22-11.81%2C40.17l-23.1-40.01L89.88%2C36.75Z%22%2F%3E%0A%20%20%20%20%3C%2Fg%3E%0A%20%20%3C%2Fg%3E%0A%3C%2Fsvg%3E",
  "images/sun.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%3Cdefs%3E%0A%20%20%20%20%3Cstyle%3E%0A%20%20%20%20%20%20.cls-1%20%7B%0A%20%20%20%20%20%20%20%20fill%3A%20none%3B%0A%20%20%20%20%20%20%20%20stroke%3A%20%23000%3B%0A%20%20%20%20%20%20%20%20stroke-linecap%3A%20round%3B%0A%20%20%20%20%20%20%20%20stroke-miterlimit%3A%2010%3B%0A%20%20%20%20%20%20%20%20stroke-width%3A%209px%3B%0A%20%20%20%20%20%20%7D%0A%20%20%20%20%3C%2Fstyle%3E%0A%20%20%3C%2Fdefs%3E%0A%20%20%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2234.65%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%2264%22%20y1%3D%226.55%22%20x2%3D%2264%22%20y2%3D%2217.73%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%22104.62%22%20y1%3D%2223.38%22%20x2%3D%2296.72%22%20y2%3D%2231.28%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%22121.45%22%20y1%3D%2264%22%20x2%3D%22110.27%22%20y2%3D%2264%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%22104.62%22%20y1%3D%22104.62%22%20x2%3D%2296.72%22%20y2%3D%2296.72%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%2264%22%20y1%3D%22121.45%22%20x2%3D%2264%22%20y2%3D%22110.27%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%2223.38%22%20y1%3D%22104.62%22%20x2%3D%2231.28%22%20y2%3D%2296.72%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%226.55%22%20y1%3D%2264%22%20x2%3D%2217.73%22%20y2%3D%2264%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%2223.38%22%20y1%3D%2223.38%22%20x2%3D%2231.28%22%20y2%3D%2231.28%22%2F%3E%0A%3C%2Fsvg%3E",
  "images/moon.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%3Cpath%20d%3D%22M92.24%2C85.8c-26.45-2.31-47.73-23.58-50.04-50.04-.71-8.16.38-15.97%2C2.89-23.12.26-.73-.49-1.41-1.21-1.1C23.87%2C20.27%2C10.03%2C40.51%2C10.78%2C63.91c.92%2C28.85%2C24.46%2C52.38%2C53.31%2C53.31%2C23.4.75%2C43.65-13.09%2C52.37-33.1.31-.71-.36-1.46-1.1-1.21-7.15%2C2.51-14.97%2C3.6-23.13%2C2.89Z%22%2F%3E%0A%3C%2Fsvg%3E",
  "images/album.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%3Crect%20x%3D%2218.01%22%20y%3D%2212.14%22%20width%3D%2285.56%22%20height%3D%2285.56%22%20rx%3D%221.55%22%20ry%3D%221.55%22%2F%3E%0A%20%20%3Cpath%20d%3D%22M108.37%2C28.5v72.26c0%2C.96-.78%2C1.74-1.74%2C1.74H34.37c-.96%2C0-1.74.78-1.74%2C1.74v6.35c0%2C.96.78%2C1.74%2C1.74%2C1.74h82.08c.96%2C0%2C1.74-.78%2C1.74-1.74V28.5c0-.96-.78-1.74-1.74-1.74h-6.35c-.96%2C0-1.74.78-1.74%2C1.74Z%22%2F%3E%0A%3C%2Fsvg%3E",
  "images/tools/flashlight.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%3Cdefs%3E%0A%20%20%20%20%3Cstyle%3E%0A%20%20%20%20%20%20.cls-1%20%7B%0A%20%20%20%20%20%20%20%20fill%3A%20none%3B%0A%20%20%20%20%20%20%20%20stroke%3A%20%23000%3B%0A%20%20%20%20%20%20%20%20stroke-linecap%3A%20round%3B%0A%20%20%20%20%20%20%20%20stroke-miterlimit%3A%2010%3B%0A%20%20%20%20%20%20%20%20stroke-width%3A%205px%3B%0A%20%20%20%20%20%20%7D%0A%20%20%20%20%3C%2Fstyle%3E%0A%20%20%3C%2Fdefs%3E%0A%20%20%3Cpath%20d%3D%22M71.31%2C48.92l-.12-1.04c-.79-6.95-.61-13.95-.61-20.95%2C0-1.21-.46-2.42-1.39-3.35l-8.49-8.49c-.59-.59-1.54-.59-2.12%2C0L15.1%2C58.58c-.59.59-.59%2C1.54%2C0%2C2.12l8.49%2C8.49c.92.92%2C2.14%2C1.39%2C3.35%2C1.39%2C7%2C0%2C14-.18%2C20.95.61l1.04.12%2C53.02%2C53.02c1.89%2C1.89%2C4.95%2C1.89%2C6.84%2C0l15.54-15.54c1.89-1.89%2C1.89-4.95%2C0-6.84l-53.02-53.02Z%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%2215.98%22%20y1%3D%2217.83%22%20x2%3D%2227.48%22%20y2%3D%2229.33%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%2241.61%22%20y1%3D%224.61%22%20x2%3D%2241.61%22%20y2%3D%2217.83%22%2F%3E%0A%20%20%3Cline%20class%3D%22cls-1%22%20x1%3D%223.66%22%20y1%3D%2243.46%22%20x2%3D%2215.98%22%20y2%3D%2243.46%22%2F%3E%0A%3C%2Fsvg%3E",
  "images/tools/magnifier.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%3Cpath%20d%3D%22M122.88%2C112.22l-41.18-41.18c.94-1.34%2C1.81-2.73%2C2.59-4.18%2C3.33-6.14%2C5.23-13.17%2C5.23-20.64s-1.89-14.5-5.23-20.64c-3-5.52-7.17-10.32-12.17-14.06-1.11-.83-2.26-1.61-3.45-2.33-2.38-1.45-4.91-2.67-7.56-3.64-1.33-.49-2.68-.91-4.07-1.26-2.08-.53-4.21-.92-6.39-1.14-2.52-.26-5.11-.3-7.74-.1C21.69%2C4.61%2C4.54%2C21.82%2C3.03%2C43.04c-1.81%2C25.35%2C18.22%2C46.47%2C43.18%2C46.47%2C1.49%2C0%2C2.97-.08%2C4.43-.22%2C2.18-.22%2C4.32-.61%2C6.39-1.14%2C1.38-.36%2C2.74-.78%2C4.07-1.26%2C2.65-.97%2C5.18-2.19%2C7.56-3.64.81-.49%2C1.59-1.02%2C2.36-1.56l41.19%2C41.19c2.94%2C2.94%2C7.72%2C2.94%2C10.66%2C0h0c2.94-2.94%2C2.94-7.72%2C0-10.66ZM46.21%2C77.77c-17.4%2C0-31.55-14.15-31.55-31.55s14.15-31.55%2C31.55-31.55%2C31.55%2C14.15%2C31.55%2C31.55-14.15%2C31.55-31.55%2C31.55Z%22%2F%3E%0A%3C%2Fsvg%3E",
  "images/tools/pointer.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%3Cpath%20d%3D%22M115.18%2C37.61L13.98%2C10.49c-1.67-.45-3.19%2C1.08-2.75%2C2.75l27.1%2C101.13c.58%2C2.16%2C3.61%2C2.24%2C4.3.11l12.24-37.64c.52-1.59%2C2.53-2.08%2C3.72-.89l36.35%2C36.35c.88.88%2C2.3.88%2C3.17%2C0l14.93-14.93c.88-.88.88-2.3%2C0-3.17l-36.15-36.15c-1.18-1.18-.7-3.19.88-3.72l37.54-12.42c2.11-.7%2C2.03-3.72-.12-4.3Z%22%2F%3E%0A%3C%2Fsvg%3E",
  "images/tools/switch.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%3Cpath%20d%3D%22M115.96%2C115.96c-13.73%2C13.73-36.08%2C13.73-49.81%2C0L12.04%2C61.84c-13.73-13.73-13.73-36.08%2C0-49.81%2C13.73-13.73%2C36.08-13.73%2C49.81%2C0l54.12%2C54.12c13.73%2C13.73%2C13.73%2C36.08%2C0%2C49.81ZM19.11%2C19.11c-9.83%2C9.83-9.83%2C25.83%2C0%2C35.67l54.12%2C54.12c9.83%2C9.83%2C25.83%2C9.83%2C35.67%2C0%2C9.83-9.83%2C9.83-25.83%2C0-35.67L54.77%2C19.11c-9.83-9.83-25.83-9.83-35.67%2C0Z%22%2F%3E%0A%20%20%3Ccircle%20cx%3D%2238.84%22%20cy%3D%2238.84%22%20r%3D%2220.8%22%2F%3E%0A%3C%2Fsvg%3E",
  "images/tools/wireframe.svg": "data:image/svg+xml,%3Csvg%20id%3D%22_%EB%A0%88%EC%9D%B4%EC%96%B4_1%22%20data-name%3D%22%EB%A0%88%EC%9D%B4%EC%96%B4%201%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%3Cpath%20d%3D%22M64%2C2.52C30.1%2C2.52%2C2.52%2C30.1%2C2.52%2C64s27.58%2C61.48%2C61.48%2C61.48%2C61.48-27.58%2C61.48-61.48S97.9%2C2.52%2C64%2C2.52ZM97.14%2C48.06c-4.8-.84-9.97-1.48-15.28-1.91-.43-5.32-1.07-10.48-1.91-15.28%2C4.74.92%2C9.19%2C2.25%2C13.28%2C3.91%2C1.66%2C4.09%2C2.99%2C8.55%2C3.91%2C13.28ZM102.13%2C39.28c6.23%2C3.89%2C11%2C8.72%2C13.74%2C14.12-3.19-1.48-7.05-2.75-11.37-3.81-.58-3.57-1.38-7.02-2.36-10.31ZM98.66%2C64c0%2C2.92-.15%2C5.79-.43%2C8.59-4.55.91-9.85%2C1.69-15.91%2C2.22.17-3.6.26-7.22.26-10.81s-.09-7.21-.26-10.81c6.06.53%2C11.35%2C1.31%2C15.91%2C2.22.28%2C2.8.43%2C5.67.43%2C8.59ZM64%2C75.57c-3.98%2C0-7.74-.1-11.29-.29-.18-3.55-.29-7.31-.29-11.29s.1-7.74.29-11.29c3.55-.18%2C7.31-.29%2C11.29-.29s7.74.1%2C11.29.29c.18%2C3.55.29%2C7.31.29%2C11.29s-.1%2C7.74-.29%2C11.29c-3.55.18-7.31.29-11.29.29ZM74.81%2C82.31c-.53%2C6.06-1.31%2C11.35-2.22%2C15.91-2.8.28-5.67.43-8.59.43s-5.79-.15-8.59-.43c-.91-4.55-1.69-9.85-2.22-15.91%2C3.6.17%2C7.22.26%2C10.81.26s7.21-.09%2C10.81-.26ZM29.34%2C64c0-2.92.15-5.79.43-8.59%2C4.55-.91%2C9.85-1.69%2C15.91-2.22-.17%2C3.6-.26%2C7.22-.26%2C10.81s.09%2C7.21.26%2C10.81c-6.06-.53-11.35-1.31-15.91-2.22-.28-2.8-.43-5.67-.43-8.59ZM53.19%2C45.69c.53-6.06%2C1.31-11.35%2C2.22-15.91%2C2.8-.28%2C5.67-.43%2C8.59-.43s5.79.15%2C8.59.43c.91%2C4.55%2C1.69%2C9.85%2C2.22%2C15.91-3.6-.17-7.22-.26-10.81-.26s-7.21.09-10.81.26ZM78.41%2C23.51c-1.06-4.32-2.33-8.18-3.81-11.37%2C5.41%2C2.74%2C10.23%2C7.51%2C14.12%2C13.74-3.3-.99-6.75-1.78-10.31-2.36ZM70.9%2C22.61c-2.27-.17-4.56-.27-6.9-.27s-4.63.1-6.9.27c2.42-8.68%2C5.21-13.09%2C6.9-13.09s4.48%2C4.42%2C6.9%2C13.09ZM53.4%2C12.14c-1.48%2C3.19-2.75%2C7.05-3.81%2C11.37-3.57.58-7.02%2C1.38-10.31%2C2.36%2C3.89-6.23%2C8.72-11%2C14.12-13.74ZM48.06%2C30.86c-.84%2C4.8-1.48%2C9.96-1.91%2C15.28-5.32.43-10.48%2C1.07-15.28%2C1.91.92-4.73%2C2.25-9.19%2C3.91-13.28%2C4.09-1.66%2C8.55-2.99%2C13.28-3.91ZM23.51%2C49.59c-4.32%2C1.06-8.18%2C2.33-11.37%2C3.81%2C2.74-5.41%2C7.51-10.23%2C13.74-14.12-.99%2C3.3-1.78%2C6.74-2.36%2C10.31ZM22.61%2C57.1c-.17%2C2.27-.27%2C4.57-.27%2C6.9s.1%2C4.63.27%2C6.9c-8.68-2.42-13.09-5.21-13.09-6.9s4.42-4.48%2C13.09-6.9ZM23.51%2C78.41c.58%2C3.57%2C1.38%2C7.02%2C2.36%2C10.31-6.23-3.89-11-8.72-13.74-14.12%2C3.19%2C1.48%2C7.05%2C2.75%2C11.37%2C3.81ZM30.86%2C79.94c4.8.84%2C9.97%2C1.48%2C15.28%2C1.91.43%2C5.32%2C1.07%2C10.48%2C1.91%2C15.28-4.74-.92-9.19-2.25-13.28-3.91-1.66-4.09-2.99-8.55-3.91-13.28ZM49.59%2C104.49c1.06%2C4.32%2C2.33%2C8.18%2C3.81%2C11.37-5.41-2.74-10.23-7.51-14.12-13.74%2C3.3.99%2C6.75%2C1.78%2C10.31%2C2.36ZM57.1%2C105.39c2.27.17%2C4.56.27%2C6.9.27s4.63-.1%2C6.9-.27c-2.42%2C8.68-5.21%2C13.09-6.9%2C13.09s-4.48-4.42-6.9-13.09ZM74.6%2C115.86c1.48-3.19%2C2.75-7.05%2C3.81-11.37%2C3.57-.58%2C7.02-1.38%2C10.31-2.36-3.89%2C6.23-8.72%2C11-14.12%2C13.74ZM79.94%2C97.14c.84-4.8%2C1.48-9.97%2C1.91-15.28%2C5.32-.43%2C10.48-1.07%2C15.28-1.91-.92%2C4.74-2.25%2C9.19-3.91%2C13.28-4.09%2C1.66-8.55%2C2.99-13.28%2C3.91ZM104.49%2C78.41c4.32-1.06%2C8.18-2.33%2C11.37-3.81-2.74%2C5.41-7.51%2C10.23-13.74%2C14.12.99-3.3%2C1.78-6.75%2C2.36-10.31ZM105.39%2C70.9c.17-2.27.27-4.56.27-6.9s-.1-4.63-.27-6.9c8.68%2C2.42%2C13.09%2C5.21%2C13.09%2C6.9s-4.42%2C4.48-13.09%2C6.9ZM111.75%2C37.8c-3.8-3.17-8.27-5.97-13.28-8.27-2.3-5-5.1-9.47-8.27-13.28%2C9.06%2C4.99%2C16.55%2C12.49%2C21.55%2C21.55ZM37.8%2C16.25c-3.17%2C3.8-5.97%2C8.27-8.27%2C13.28-5%2C2.3-9.47%2C5.1-13.28%2C8.27%2C4.99-9.06%2C12.49-16.55%2C21.55-21.55ZM16.25%2C90.2c3.8%2C3.17%2C8.27%2C5.97%2C13.28%2C8.27%2C2.3%2C5%2C5.1%2C9.47%2C8.27%2C13.28-9.06-4.99-16.55-12.49-21.55-21.55ZM90.2%2C111.75c3.17-3.8%2C5.97-8.27%2C8.27-13.28%2C5-2.3%2C9.47-5.1%2C13.28-8.27-4.99%2C9.06-12.49%2C16.55-21.55%2C21.55Z%22%2F%3E%0A%3C%2Fsvg%3E"
};
/** SVG 아이콘 공통 호버: 물음표와 같은 350ms 원형 색상 확산. */
(() => {
  const ready = new WeakSet();
  function attach(button) {
    if (ready.has(button) || button.classList.contains("manual-trigger")) return;
    const source = button.querySelector(":scope > img, :scope > svg");
    if (!source) return;
    const image = source.tagName.toLowerCase() === "img";
    function mask() {
      if (image) {
        const path = new URL(source.src, location.href).pathname;
        return Object.entries(ICON_ASSETS).find(([name]) => path.endsWith("/" + name))?.[1];
      }
      const clone = source.cloneNode(true);
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      const originals = [source, ...source.querySelectorAll("*")],
        copies = [clone, ...clone.querySelectorAll("*")];
      copies.forEach((element, i) => {
        const css = getComputedStyle(originals[i]);
        for (const attr of ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin"])
          element.setAttribute(attr, css.getPropertyValue(attr));
      });
      return (
        "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(clone))
      );
    }
    let url = mask();
    if (!url) return;
    ready.add(button);
    button.classList.add("svg-hover-ready");
    if (getComputedStyle(button).position === "static") button.style.position = "relative";
    const glyph = document.createElement("i");
    glyph.className = "svg-icon-glyph";
    glyph.setAttribute("aria-hidden", "true");
    glyph.style.maskImage = glyph.style.webkitMaskImage =
      'url("' + url.replaceAll('"', "%22") + '")';
    button.append(glyph);
    source.classList.add("svg-icon-source");
    function sync() {
      const a = source.getBoundingClientRect(),
        b = button.getBoundingClientRect();
      Object.assign(glyph.style, {
        left: (source.offsetLeft ?? a.left - b.left) + "px",
        top: (source.offsetTop ?? a.top - b.top) + "px",
        width: (source.offsetWidth || source.clientWidth || a.width) + "px",
        height: (source.offsetHeight || source.clientHeight || a.height) + "px",
        scale: source.style.scale || "1",
      });
    }
    function origin(event) {
      const box = button.getBoundingClientRect(),
        transform = new DOMMatrixReadOnly(getComputedStyle(button).transform);
      const inverse = new DOMMatrix([
        transform.a,
        transform.b,
        transform.c,
        transform.d,
        0,
        0,
      ]).inverse();
      const vector = new DOMPoint(
        event.clientX - box.x - box.width / 2,
        event.clientY - box.y - box.height / 2,
      ).matrixTransform(inverse);
      glyph.style.setProperty(
        "--icon-x",
        vector.x + button.clientWidth / 2 - parseFloat(glyph.style.left) + "px",
      );
      glyph.style.setProperty(
        "--icon-y",
        vector.y + button.clientHeight / 2 - parseFloat(glyph.style.top) + "px",
      );
    }
    button.addEventListener("pointerenter", origin);
    button.addEventListener("focusin", () => {
      glyph.style.setProperty("--icon-x", "50%");
      glyph.style.setProperty("--icon-y", "50%");
    });
    new ResizeObserver(sync).observe(button);
    new ResizeObserver(sync).observe(source);
    new MutationObserver(() => {
      const next = mask();
      if (next && next !== url) {
        url = next;
        glyph.style.maskImage = glyph.style.webkitMaskImage =
          'url("' + url.replaceAll('"', "%22") + '")';
      }
      sync();
    }).observe(source, { attributes: true, attributeFilter: ["src", "style"] });
    // 기존 눌림 애니메이션을 표시용 마스크에도 똑같이 연결합니다.
    const animate = source.animate.bind(source);
    source.animate = (frames, options) => {
      const animation = animate(frames, options);
      if (
        Array.isArray(frames) &&
        frames.some((frame) => "scale" in frame || "transform" in frame)
      ) {
        const mirror = glyph.animate(frames, options);
        animation.addEventListener("cancel", () => mirror.cancel(), { once: true });
      }
      return animation;
    };
    sync();
  }
  function scan(root) {
    if (root.matches?.("button")) attach(root);
    root.querySelectorAll?.("button").forEach(attach);
  }
  scan(document);
  new MutationObserver((records) => {
    for (const record of records)
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 && (node.matches("button") || node.querySelector("button")))
          scan(node);
      }
  }).observe(document.body, { childList: true, subtree: true });
})();
