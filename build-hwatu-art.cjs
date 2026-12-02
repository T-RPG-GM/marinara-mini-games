// hwatu-svg/의 그림(위키미디어 공용 "SVG Hwatu", CC BY-SA 4.0)을 줄여서 hwatu-art.js 하나로 묶는다.
// 실행: node build-hwatu-art.cjs   (그림을 바꾸면 다시 실행한 뒤 node install.cjs --approve)
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "hwatu-svg");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// 게임 카드 id → 파일. 11월 쌍피는 그림을 보고 정했다(SSANGPI_11).
const SSANGPI_11 = process.env.SSANGPI_11 || "Kasu_2"; // 아래가 빨간 그림이 오동 쌍피
const map = {};
MONTHS.forEach((name, i) => {
  const mm = String(i + 1).padStart(2, "0");
  const f = (suffix) => `Hwatu_${name}_${suffix}.svg`;
  const has = (suffix) => fs.existsSync(path.join(dir, f(suffix)));
  if (has("Hikari")) map[`${mm}G`] = f("Hikari");
  if (has("Tane")) map[`${mm}Y`] = f("Tane");
  if (has("Tanzaku")) map[`${mm}T`] = f("Tanzaku");
  if (i + 1 === 11) {
    const others = ["Kasu_1", "Kasu_2", "Kasu_3"].filter((k) => k !== SSANGPI_11);
    map["11PP"] = f(SSANGPI_11);
    map["11P1"] = f(others[0]);
    map["11P2"] = f(others[1]);
  } else if (i + 1 === 12) {
    map["12PP"] = f("Kasu");
  } else {
    map[`${mm}P1`] = f("Kasu_1");
    map[`${mm}P2`] = f("Kasu_2");
  }
});

/** 보이는 모양은 그대로 두고 크기만 줄인다: 메타데이터·편집기 흔적·주석·공백, 좌표 소수점 2자리. */
function minify(svg) {
  return svg
    .replace(/<\?xml[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata[\s\S]*?<\/metadata>/g, "")
    .replace(/<sodipodi:namedview[\s\S]*?(\/>|<\/sodipodi:namedview>)/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\s(?:inkscape|sodipodi):[\w-]+="[^"]*"/g, "")
    .replace(/(\d+\.\d{2})\d+/g, "$1")
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const out = {};
let raw = 0, small = 0;
for (const [id, file] of Object.entries(map)) {
  const p = path.join(dir, file);
  if (!fs.existsSync(p)) throw new Error(`그림 없음: ${file}`);
  const svg = fs.readFileSync(p, "utf8");
  const min = minify(svg);
  raw += svg.length;
  small += min.length;
  // base64보다 25%쯤 작은 일반 문자열 data URI. 따옴표는 작은따옴표로 바꿔(가능할 때) JS 문자열 이스케이프도 줄인다.
  const quoted = min.includes("'") ? min.replace(/"/g, "%22") : min.replace(/"/g, "'");
  out[id] = `data:image/svg+xml,${quoted.replace(/%(?!22)/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/[\r\n\t]+/g, " ")}`;
}
if (Object.keys(out).length !== 48) throw new Error(`카드 수가 48이 아님: ${Object.keys(out).length}`);
// 그림 JSON은 함수 안 주석에 넣는다. 페이지를 열 때 브라우저는 주석을 건너뛰고, 게임이 처음 그림을 쓸 때 extension.js의 readArt()가 꺼낸다.
// 주석이 끝나지 않게 */ 는 JSON 이스케이프(*\/)로 바꾼다.
const js = `// 화투 그림: 위키미디어 공용 "SVG Hwatu" — Spenĉjo(Louie Mantia의 하나후다 그림 바탕), CC BY-SA 4.0.
// https://commons.wikimedia.org/wiki/Category:SVG_Hwatu · build-hwatu-art.cjs가 만든 파일이니 직접 고치지 말 것.
function hwArtSource() {/*${JSON.stringify(out).replace(/\*\//g, "*\\/")}*/}
`;
fs.writeFileSync(path.join(__dirname, "hwatu-art.js"), js);
console.log(`hwatu-art.js: ${Object.keys(out).length}장, 원본 ${(raw / 1024).toFixed(0)}KB → ${(small / 1024).toFixed(0)}KB (파일 ${(js.length / 1024).toFixed(0)}KB)`);
