/**
 * 수정 후 실행: node scripts/sync-assets.mjs
 * 파일 내용으로 버전을 만들어 배포 후 브라우저가 새 파일을 불러오게 합니다.
 */
import { readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";

const indexUrl = new URL("../index.html", import.meta.url);
// 공통 호버 마스크도 SVG 원본을 바꿀 때 함께 갱신합니다. 로컬 file://에서도 표시됩니다.
const iconUrl = new URL("../icon-hover.js", import.meta.url);
const toolFiles = await readdir(new URL("../images/tools/", import.meta.url));
const iconFiles = [
  "images/ring.svg",
  "images/sun.svg",
  "images/moon.svg",
  "images/album.svg",
  ...toolFiles.filter((name) => name.endsWith(".svg")).map((name) => "images/tools/" + name),
];
const iconAssets = {};
for (const file of iconFiles) {
  const svg = (await readFile(new URL(file, indexUrl), "utf8")).replace(/<\?xml[^>]*>/, "").trim();
  iconAssets[file] = "data:image/svg+xml," + encodeURIComponent(svg).replaceAll("'", "%27");
}
let iconSource = await readFile(iconUrl, "utf8");
iconSource = iconSource.replace(
  /^const ICON_ASSETS = [\s\S]*?;\r?\n/,
  "const ICON_ASSETS = " + JSON.stringify(iconAssets, null, 2) + ";\n",
);
await writeFile(iconUrl, iconSource, "utf8");
let html = await readFile(indexUrl, "utf8");
const pattern = /((?:src|href)=")((?:\.\/)[^"?]+\.(?:js|css))(?:\?v=[^"\s]+)?(")/g;
const matches = [...html.matchAll(pattern)];
for (const match of matches) {
  const [, prefix, assetPath, suffix] = match;
  const content = await readFile(new URL(assetPath, indexUrl));
  const version = createHash("sha256").update(content).digest("hex").slice(0, 12);
  html = html.replace(match[0], `${prefix}${assetPath}?v=${version}${suffix}`);
}
await writeFile(indexUrl, html, "utf8");
console.log(`파일 버전 ${matches.length}개를 갱신했습니다.`);
