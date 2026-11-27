// Mini Games 확장을 실행 중인 Marinara(127.0.0.1:7860)에 등록하거나 갱신한다.
// 실행 후 설정 > 애드온 > External Extensions에서 직접 검토·승인해야 켜진다.
const fs = require("fs");
const path = require("path");

const base = process.env.MARINARA_URL || "http://127.0.0.1:7860";
const dir = __dirname;
const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8")).config;
const payload = {
  name: manifest.name,
  version: manifest.version,
  description: manifest.description,
  runtime: "client",
  capabilities: manifest.capabilities,
  // jsPath는 여러 파일이면 순서대로 이어 붙인다(화투 그림 → 게임 코드).
  js: [].concat(manifest.jsPath).map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join(String.fromCharCode(10)),
  css: fs.readFileSync(path.join(dir, manifest.cssPath), "utf8"),
};
const headers = { "Content-Type": "application/json", "x-marinara-csrf": "1" };

(async () => {
  let res = await fetch(`${base}/api/personal-extensions`, { method: "POST", headers, body: JSON.stringify(payload) });
  let body = await res.json();
  if (res.status === 409 && body.id) {
    res = await fetch(`${base}/api/personal-extensions/${body.id}`, { method: "PATCH", headers, body: JSON.stringify(payload) });
    body = await res.json();
    console.log(res.ok ? `갱신됨 (${body.id}) — 다시 승인해야 합니다.` : `갱신 실패: ${JSON.stringify(body)}`);
  } else {
    console.log(res.ok ? `등록됨 (${body.id}) — 승인해야 켜집니다.` : `등록 실패: ${JSON.stringify(body)}`);
  }
  if (!res.ok) return void (process.exitCode = 1);
  // --approve: 방금 올린 정확한 해시를 전체 페이지 권한 포함으로 승인한다(직접 쓴 코드일 때만).
  if (process.argv.includes("--approve")) {
    res = await fetch(`${base}/api/personal-extensions/${body.id}/approve`, {
      method: "POST",
      headers,
      body: JSON.stringify({ contentHash: body.contentHash, acknowledgeSandboxedCode: true, acknowledgeFullPageAccess: true }),
    });
    const approved = await res.json();
    console.log(res.ok ? `승인됨 (${approved.contentHash}) — Marinara 페이지를 새로고침하세요.` : `승인 실패: ${JSON.stringify(approved)}`);
    if (!res.ok) process.exitCode = 1;
  }
})();
