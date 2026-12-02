// mahjong-svg/의 마작패 그림(FluffyStuff/riichi-mahjong-tiles, CC0 퍼블릭 도메인)을 줄여서 mahjong-art.js 하나로 묶는다.
// 패 앞면 바탕(front)·뒷면(back)은 한 번만 두고, 34종 무늬를 그 위에 겹쳐 그린다.
// 실행: node build-mahjong-art.cjs   (그림을 바꾸면 다시 실행한 뒤 node install.cjs --approve)
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "mahjong-svg");
const faces = [
  ...["Man", "Pin", "Sou"].flatMap((s) => Array.from({ length: 9 }, (_, i) => `${s}${i + 1}`)),
  "Ton", "Nan", "Shaa", "Pei", "Haku", "Hatsu", "Chun",
];

/** 보이는 모양은 그대로 두고 크기만 줄인다: 메타데이터·편집기 흔적·주석·공백, 좌표 소수점 2자리. */
function minify(svg) {
  return svg
    .replace(/<\?xml[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata[\s\S]*?<\/metadata>/g, "")
    .replace(/<sodipodi:namedview[\s\S]*?<\/sodipodi:namedview>|<sodipodi:namedview[^>]*\/>/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<inkscape:[\w-]+[^>]*?\/>/g, "") // defs 안의 편집기 전용 요소(path-effect 등)
    .replace(/\s(?:inkscape|sodipodi):[\w-]+="[^"]*"/g, "")
    .replace(/(\d+\.\d{2})\d+/g, "$1")
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .trim();
}
/** base64보다 작은 일반 문자열 data URI(작은따옴표로 바꿔 JS 이스케이프도 줄인다). */
function dataUri(svg) {
  const quoted = svg.includes("'") ? svg.replace(/"/g, "%22") : svg.replace(/"/g, "'");
  return `data:image/svg+xml,${quoted.replace(/%(?!22)/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/[\r\n\t]+/g, " ")}`;
}

let raw = 0, small = 0;
const read = (name) => {
  const svg = fs.readFileSync(path.join(dir, `${name}.svg`), "utf8");
  const min = minify(svg);
  raw += svg.length;
  small += min.length;
  return dataUri(min);
};
const art = { front: read("Front"), back: read("Back"), faces: faces.map(read) };
// 그림 JSON은 함수 안 주석에 넣는다(build-hwatu-art.cjs와 같은 방식, extension.js의 readArt()가 처음 쓸 때 꺼낸다).
const js = `// 마작패 그림: FluffyStuff/riichi-mahjong-tiles (Regular), CC0 1.0 퍼블릭 도메인.
// https://github.com/FluffyStuff/riichi-mahjong-tiles · build-mahjong-art.cjs가 만든 파일이니 직접 고치지 말 것.
function mjArtSource() {/*${JSON.stringify(art).replace(/\*\//g, "*\\/")}*/}
`;
fs.writeFileSync(path.join(__dirname, "mahjong-art.js"), js);
console.log(`mahjong-art.js: 무늬 ${art.faces.length}종 + 앞·뒷면, 원본 ${(raw / 1024).toFixed(0)}KB → ${(small / 1024).toFixed(0)}KB (파일 ${(js.length / 1024).toFixed(0)}KB)`);
