// Mini Games — full-page Personal Extension.
// 게임 규칙·판정은 코드가, 수 선택(후보 중)과 수다는 캐릭터(AI)가 맡는다. 자리 0은 사용자, 1~3은 캐릭터.

// == ENGINE START ==
const N = 15;
const LETTERS = "ABCDEFGHIJKLMNO";
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
// 5칸 창(window) 안에 내 돌이 k개이고 상대 돌이 없으면 W[k]점.
const W = [0, 1, 12, 160, 7000, 1e6];
const at = (x, y) => y * N + x;
const coord = (i) => LETTERS[i % N] + (Math.floor(i / N) + 1);
const parseCoord = (text) => {
  const m = /^\s*([A-Oa-o])\s*(\d{1,2})\s*$/.exec(String(text ?? ""));
  if (!m) return -1;
  const y = Number(m[2]) - 1;
  return y >= 0 && y < N ? at(LETTERS.indexOf(m[1].toUpperCase()), y) : -1;
};

function newGomoku(userColor) {
  return { kind: "gomoku", board: Array(N * N).fill(0), moves: [], turn: 1, user: userColor, winner: 0, winLine: null };
}

function fiveLine(board, i, c) {
  const x0 = i % N, y0 = Math.floor(i / N);
  for (const [dx, dy] of DIRS) {
    const line = [i];
    for (const s of [1, -1]) {
      let x = x0 + dx * s, y = y0 + dy * s;
      while (x >= 0 && x < N && y >= 0 && y < N && board[at(x, y)] === c) {
        line.push(at(x, y));
        x += dx * s;
        y += dy * s;
      }
    }
    if (line.length >= 5) return line;
  }
  return null;
}

/** 돌을 놓는다. 승패가 나면 winner(1 흑, 2 백, 3 무승부)를 채운다. */
function playGomoku(g, i) {
  if (g.winner || i < 0 || i >= N * N || g.board[i]) return false;
  const c = g.turn;
  g.board[i] = c;
  g.moves.push(i);
  const line = fiveLine(g.board, i, c);
  if (line) {
    g.winner = c;
    g.winLine = line;
  } else if (g.moves.length === N * N) {
    g.winner = 3;
  }
  g.turn = 3 - c;
  return true;
}

function cellScore(board, i, c) {
  const x0 = i % N, y0 = Math.floor(i / N);
  let score = 0;
  for (const [dx, dy] of DIRS) {
    for (let s = -4; s <= 0; s++) {
      let own = 0;
      let open = true;
      for (let k = 0; k < 5; k++) {
        const x = x0 + dx * (s + k), y = y0 + dy * (s + k);
        if (x < 0 || x >= N || y < 0 || y >= N) { open = false; break; }
        const v = x === x0 && y === y0 ? c : board[at(x, y)];
        if (v === c) own++;
        else if (v !== 0) { open = false; break; }
      }
      if (open) score += W[own];
    }
  }
  return score;
}

function nearStone(board, i) {
  const x0 = i % N, y0 = Math.floor(i / N);
  for (let y = Math.max(0, y0 - 2); y <= Math.min(N - 1, y0 + 2); y++)
    for (let x = Math.max(0, x0 - 2); x <= Math.min(N - 1, x0 + 2); x++)
      if (board[at(x, y)]) return true;
  return false;
}

function candidateLabel(c) {
  if (c.a >= W[5]) return "이기는 수 (5목 완성)";
  if (c.d >= W[5]) return "필수 방어: 안 막으면 상대가 5목";
  if (c.a >= W[4]) return "공격: 4목 만들기";
  if (c.d >= 2 * W[4]) return "방어: 상대의 열린 3목 차단";
  if (c.a >= 2 * W[3]) return "공격: 3목 만들기";
  if (c.d >= 2 * W[3]) return "견제: 상대 연결 끊기";
  return "포석";
}

/** AI가 고를 후보 수. 난이도에 따라 개수·정확도가 달라진다. 첫 원소가 코드의 최선 수. */
function gomokuCandidates(g, color, difficulty) {
  if (!g.moves.length) return [{ i: at(7, 7), label: "첫 수 (중앙)" }];
  const opp = 3 - color;
  const list = [];
  for (let i = 0; i < N * N; i++) {
    if (g.board[i] || !nearStone(g.board, i)) continue;
    const a = cellScore(g.board, i, color);
    const d = cellScore(g.board, i, opp);
    list.push({ i, a, d, total: a + d * 0.9 });
  }
  if (difficulty === "easy") for (const c of list) c.total *= 0.3 + Math.random();
  list.sort((p, q) => q.total - p.total);
  if (difficulty === "hard") {
    const forced = list.filter((c) => c.a >= W[5]);
    if (forced.length) return forced.slice(0, 1).map((c) => ({ i: c.i, label: candidateLabel(c) }));
    const block = list.filter((c) => c.d >= W[5]);
    if (block.length) return block.slice(0, 1).map((c) => ({ i: c.i, label: candidateLabel(c) }));
  }
  const k = difficulty === "easy" ? 5 : difficulty === "hard" ? 2 : 4;
  return list.slice(0, k).map((c) => ({ i: c.i, label: difficulty === "easy" ? "후보" : candidateLabel(c) }));
}

function gomokuBoardText(g) {
  const rows = ["    " + LETTERS.split("").join(" ")];
  for (let y = 0; y < N; y++) {
    let row = String(y + 1).padStart(2, " ") + "  ";
    for (let x = 0; x < N; x++) row += (["." , "X", "O"][g.board[at(x, y)]]) + (x < N - 1 ? " " : "");
    rows.push(row);
  }
  return rows.join("\n");
}
// ---------- 카드 공통 ----------
const SUITS = ["S", "H", "D", "C"];
const SUIT_SYM = { S: "♠", H: "♥", D: "♦", C: "♣" };
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const isJoker = (c) => c === "XB" || c === "XR";
const suitOf = (c) => (isJoker(c) ? null : c[0]);
const rankOf = (c) => (isJoker(c) ? c : c.slice(1));
const cardLabel = (c) => (c === "XB" ? "흑백 조커" : c === "XR" ? "컬러 조커" : SUIT_SYM[c[0]] + c.slice(1));
const newDeck = (jokers) => [...SUITS.flatMap((s) => RANKS.map((r) => s + r)), ...jokers];
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const cardOrder = (c) => (isJoker(c) ? 100 + (c === "XR" ? 1 : 0) : SUITS.indexOf(c[0]) * 13 + RANKS.indexOf(rankOf(c)));
const sortCards = (cards) => [...cards].sort((a, b) => cardOrder(a) - cardOrder(b));
const sortByRank = (cards) => [...cards].sort((a, b) =>
  (isJoker(a) ? 99 : RANKS.indexOf(rankOf(a))) - (isJoker(b) ? 99 : RANKS.indexOf(rankOf(b))) || cardOrder(a) - cardOrder(b));
const pick1 = (a) => a[Math.floor(Math.random() * a.length)];

// ---------- 조커뽑기 ----------
/** 같은 숫자 두 장씩 버린다(조커는 짝이 없다). */
function removePairs(hand) {
  const open = new Map();
  const gone = new Set();
  for (const c of hand) {
    if (isJoker(c)) continue;
    const r = rankOf(c);
    if (open.has(r)) { gone.add(open.get(r)); gone.add(c); open.delete(r); } else open.set(r, c);
  }
  return hand.filter((c) => !gone.has(c));
}
const omNextActive = (g, p) => {
  for (let k = 1; k <= g.n; k++) { const q = (p + k) % g.n; if (g.hands[q].length) return q; }
  return -1;
};
/** p가 카드를 뽑아 올 사람: 시계 방향으로 다음, 카드가 남은 사람. */
const omTarget = (g, p) => {
  for (let k = 1; k < g.n; k++) { const q = (p + k) % g.n; if (g.hands[q].length) return q; }
  return -1;
};
/** 끝: 한 명만 남았거나, 팀전에서 남은 사람이 모두 한 팀이면(조커가 그 팀에 있으니) 그 자리에서 끝난다. */
function omSettle(g) {
  const live = g.hands.map((hand, i) => (hand.length ? i : -1)).filter((i) => i >= 0);
  const liveTeams = new Set(live.map((i) => (g.teams ? g.teams[i] : i)));
  if (live.length <= 1 || liveTeams.size === 1) {
    const holder = g.hands.findIndex((hand) => hand.includes("XB"));
    // 팀전이면 조커를 든 사람의 팀 전체가 진다. losers[0]은 언제나 조커를 든 사람.
    const side = (i) => (g.teams ? g.teams[i] : i);
    const all = g.hands.map((_, i) => i);
    g.over = {
      losers: [holder, ...all.filter((i) => i !== holder && side(i) === side(holder))],
      winners: all.filter((i) => side(i) !== side(holder)),
      early: live.length > 1,
    };
    return;
  }
  if (!g.hands[g.turn].length) g.turn = omNextActive(g, g.turn);
}
function omCreate(n, opts = {}) {
  const deck = shuffle(newDeck(["XB"]));
  const hands = Array.from({ length: n }, () => []);
  deck.forEach((c, i) => hands[i % n].push(c));
  const g = { kind: "oldmaid", n, hands: hands.map((hand) => shuffle(removePairs(hand))), turn: 0, pairs: 0, over: null, feed: [], moves: 0, teams: opts.teams ?? null };
  g.pairs = (53 - g.hands.flat().length) / 2;
  omSettle(g);
  return g;
}
function omLegal(g, p) {
  const q = omTarget(g, p);
  return q < 0 ? [] : g.hands[q].map((_, i) => ({ id: `draw:${i}`, label: `${i + 1}번째 카드` }));
}
function omApply(g, p, id, names) {
  const q = omTarget(g, p);
  const pos = Math.min(Math.max(0, Number(String(id).split(":")[1]) || 0), g.hands[q].length - 1);
  const card = g.hands[q].splice(pos, 1)[0];
  const hand = g.hands[p];
  const mate = isJoker(card) ? -1 : hand.findIndex((c) => !isJoker(c) && rankOf(c) === rankOf(card));
  const ev = { text: `${names[p]} ← ${names[q]} 1장` };
  if (mate >= 0) {
    const m = hand.splice(mate, 1)[0];
    g.pairs++;
    ev.text += ` · ${cardLabel(m)}·${cardLabel(card)} 짝 맞춰 버림`;
  } else hand.push(card);
  if (q > 0) shuffle(g.hands[q]);
  if (p > 0) shuffle(hand);
  if (card === "XB") {
    ev.joker = { from: q, to: p };
    if (p > 0) ev.react = { seat: p, task: `방금 ${names[q]}에게서 조커를 뽑았다! (다른 사람은 모른다) 티를 낼지 숨길지는 네 성격대로.` };
    else if (q > 0) ev.react = { seat: q, task: `방금 ${names[p]}이(가) 네 조커를 뽑아 갔다! (다른 사람은 모른다) 반응해라.` };
  }
  const events = [ev];
  if (!g.hands[q].length) events.push({ text: `${names[q]} 탈출!` });
  if (!hand.length) events.push({ text: `${names[p]} 탈출!` });
  g.moves++;
  g.turn = omNextActive(g, p);
  omSettle(g);
  if (g.over?.early) events.push({ text: `남은 사람이 모두 한 팀 — 조커를 든 쪽이 정해졌다` });
  return events;
}

// ---------- 원카드 ----------
// 한국식 기본 규칙: A·2·조커 공격(누적), 7 무늬 바꾸기, J 건너뛰기, Q 방향 바꾸기, K 한 번 더, 한 장 남으면 "원카드!".
const OC_HAND = 7;
const ocAttack = (c) => (c === "XR" ? 7 : c === "XB" ? 5 : c === "SA" ? 5 : rankOf(c) === "A" ? 3 : rankOf(c) === "2" ? 2 : 0);
const ocSpecial = (c) => isJoker(c) || ["A", "2", "7", "J", "Q", "K"].includes(rankOf(c));
const OC_BUST = 20; // 손패가 20장이 되면 파산(탈락)
/** p에서 진행 방향으로 steps칸: 파산한 사람은 건너뛴다. */
function ocNext(g, p, steps = 1) {
  let q = p;
  for (let s = 0; s < steps; s++) {
    let guard = g.n;
    do { q = (((q + g.dir) % g.n) + g.n) % g.n; } while (g.out?.[q] && q !== p && --guard > 0);
  }
  return q;
}
/** 남은 사람이 한 명(또는 한 팀)이면 끝. 더미가 말라 아무도 못 내면 손패가 가장 적은 쪽이 이긴다. */
function ocSettle(g, events, names) {
  const live = g.hands.map((_, i) => i).filter((i) => !g.out[i]);
  const liveTeams = new Set(live.map((i) => (g.teams ? g.teams[i] : i)));
  if (liveTeams.size === 1) {
    g.over = { winners: live, losers: g.hands.map((_, i) => i).filter((i) => !live.includes(i)) };
    return;
  }
  if (g.stall >= g.n * 2) {
    const fewest = Math.min(...live.map((i) => g.hands[i].length));
    const winners = live.filter((i) => g.hands[i].length === fewest);
    g.over = { winners, losers: g.hands.map((_, i) => i).filter((i) => !winners.includes(i)) };
    events.push({ text: `더미가 바닥났다 — 손패가 가장 적은 ${winners.map((i) => names[i]).join(", ")} 승리` });
  }
}
const OC_CALL = { easy: 0.6, normal: 0.85, hard: 1 };

function ocCreate(n, opts = {}) {
  const deck = shuffle(newDeck(["XB", "XR"]));
  const hands = Array.from({ length: n }, () => deck.splice(0, OC_HAND));
  const top = deck.splice(deck.findIndex((c) => !ocSpecial(c)), 1)[0];
  return {
    kind: "onecard", n, hands, deck, pile: [top], suit: suitOf(top), attack: 0, dir: 1, turn: 0,
    over: null, feed: [], moves: 0, called: Array(n).fill(false), forgot: -1, pendingCall: -1, teams: opts.teams ?? null,
    out: Array(n).fill(false), stall: 0,
  };
}
function ocCanPlay(g, c) {
  const top = g.pile.at(-1);
  if (g.attack > 0) return ocAttack(c) > 0 && (isJoker(c) || isJoker(top) || suitOf(c) === g.suit || rankOf(c) === rankOf(top));
  if (isJoker(c) || g.suit === null) return true;
  return suitOf(c) === g.suit || rankOf(c) === rankOf(top);
}
function ocEffect(c) {
  const atk = ocAttack(c);
  if (atk) return ` (공격 +${atk})`;
  return { J: " (다음 사람 건너뛰기)", Q: " (방향 반대로)", K: " (한 번 더)" }[rankOf(c)] ?? "";
}
function ocLegal(g, p) {
  const acts = [];
  for (const c of g.hands[p]) {
    if (!ocCanPlay(g, c)) continue;
    if (rankOf(c) === "7") for (const s of SUITS) acts.push({ id: `play:${c}:${s}`, card: c, suit: s, label: `${cardLabel(c)} 내고 무늬를 ${SUIT_SYM[s]}로` });
    else acts.push({ id: `play:${c}`, card: c, label: `${cardLabel(c)} 내기${ocEffect(c)}` });
  }
  acts.push({ id: "draw", label: g.attack ? `공격 받기: ${g.attack}장 먹기` : "카드 1장 뽑기" });
  return acts;
}
function ocDraw(g, p, k) {
  let got = 0;
  for (let i = 0; i < k; i++) {
    if (!g.deck.length && g.pile.length > 1) { const top = g.pile.pop(); g.deck = shuffle(g.pile); g.pile = [top]; }
    if (!g.deck.length) break;
    g.hands[p].push(g.deck.pop());
    got++;
  }
  return got;
}
function ocApply(g, p, id, names, difficulty = "normal") {
  g.moves++;
  if (g.forgot === p) g.forgot = -1;
  if (g.pendingCall >= 0 && g.pendingCall !== p) g.pendingCall = -1; // 못 잡고 지나갔다.
  if (id === "draw") {
    const hit = g.attack;
    const got = ocDraw(g, p, hit || 1);
    const ev = { text: hit ? `${names[p]} 공격 맞고 ${got}장 먹음` : `${names[p]} 1장 뽑음` };
    if (hit >= 4 && p > 0) ev.react = { seat: p, task: `방금 공격을 맞아 ${got}장이나 먹었다. 반응해라.` };
    g.attack = 0;
    g.called[p] = false;
    g.stall = got ? 0 : g.stall + 1;
    const events = [ev];
    if (g.hands[p].length >= OC_BUST) {
      g.out[p] = true;
      g.deck.unshift(...g.hands[p].splice(0));
      events.push({ text: `${names[p]} 파산! (${OC_BUST}장)`, react: p > 0 ? { seat: p, task: `손패가 ${OC_BUST}장이 넘어 파산(탈락)했다. 반응해라.` } : null });
    }
    ocSettle(g, events, names);
    if (!g.over) g.turn = ocNext(g, p);
    return events;
  }
  g.stall = 0;
  const [, c, chosen] = String(id).split(":");
  const hand = g.hands[p];
  hand.splice(hand.indexOf(c), 1);
  g.pile.push(c);
  const r = rankOf(c);
  g.suit = r === "7" ? (SUITS.includes(chosen) ? chosen : suitOf(c)) : suitOf(c);
  const atk = ocAttack(c);
  if (atk) g.attack += atk;
  let text = `${names[p]} ${cardLabel(c)}`;
  if (atk) text += ` 공격! (누적 ${g.attack})`;
  if (r === "7") text += ` → 무늬 ${SUIT_SYM[g.suit]}`;
  if (r === "J") text += " → 건너뛰기";
  if (r === "Q") { g.dir *= -1; text += " → 방향 반대"; }
  if (r === "K") text += " → 한 번 더";
  const events = [{ text }];
  if (!hand.length) {
    g.over = { winners: [p], losers: g.hands.map((_, i) => i).filter((i) => i !== p) };
    events.push({ text: `${names[p]} 카드를 다 냈다!` });
    return events;
  }
  if (hand.length === 1) {
    if (p === 0) { if (!g.called[0]) g.pendingCall = 0; }
    else if (Math.random() < (OC_CALL[difficulty] ?? 0.85)) {
      g.called[p] = true;
      events.push({ text: `${names[p]}: 원카드!`, react: { seat: p, task: "방금 '원카드!'를 외쳤다(한 장 남음). 한마디 해라." } });
    } else g.forgot = p;
  } else if (hand.length > 2) g.called[p] = false;
  g.turn = r === "K" ? p : ocNext(g, p, r === "J" ? 2 : 1);
  return events;
}
/** 사용자가 "원카드!"를 외친다(두 장일 때 미리 외쳐도 된다). */
function ocCall(g, p, names) {
  if (g.over || g.called[p] || g.hands[p].length > 2) return [];
  g.called[p] = true;
  if (g.pendingCall === p) g.pendingCall = -1;
  return [{ text: `${names[p]}: 원카드!` }];
}
/** catcher가 원카드를 안 외친 사람을 잡는다: 벌칙 1장. */
function ocCatch(g, catcher, target, names) {
  if (g.hands[target].length !== 1 || g.called[target]) return [];
  ocDraw(g, target, 1);
  if (g.forgot === target) g.forgot = -1;
  if (g.pendingCall === target) g.pendingCall = -1;
  const ev = { text: `${names[catcher]}: ${names[target]} 원카드 안 외쳤지! → 벌칙 1장` };
  if (catcher > 0) ev.react = { seat: catcher, task: `방금 ${names[target]}이(가) 원카드를 안 외친 걸 잡아서 벌칙 1장을 먹였다. 놀려라.` };
  else if (target > 0) ev.react = { seat: target, task: `원카드를 안 외쳤다가 ${names[catcher]}에게 걸려 벌칙 1장을 먹었다. 반응해라.` };
  return [ev];
}
function ocScore(g, p, a) {
  const c = a.card;
  const hand = g.hands[p];
  const count = (s) => hand.filter((x) => suitOf(x) === s && x !== c).length;
  const atk = ocAttack(c);
  if (g.attack) return 10 - atk; // 받아칠 땐 약한 것부터
  const next = ocNext(g, p);
  const foeNext = !g.teams || g.teams[next] !== g.teams[p];
  const nextFew = g.hands[next].length <= 2;
  let s = count(suitOf(c)) + 1;
  if (isJoker(c)) s = -20;
  if (rankOf(c) === "7") {
    const best = SUITS.reduce((x, y) => (count(x) >= count(y) ? x : y));
    s = a.suit === best ? -4 : -30;
  }
  if (atk) s += foeNext ? (nextFew ? 14 : 3) : -10;
  if (rankOf(c) === "J") s += foeNext ? (nextFew ? 9 : 2) : -6;
  if (rankOf(c) === "K") s += 4;
  return s;
}
function ocRanked(g, p) {
  const plays = ocLegal(g, p).filter((a) => a.card);
  return plays.map((a) => ({ ...a, score: ocScore(g, p, a) })).sort((x, y) => y.score - x.score);
}
function ocBest(g, p, difficulty) {
  const ranked = ocRanked(g, p);
  if (!ranked.length) return "draw";
  if (difficulty === "easy" && Math.random() < 0.45) return pick1(ranked).id;
  if (difficulty === "normal" && ranked.length > 1 && Math.random() < 0.15) return ranked[1].id;
  return ranked[0].id;
}
/** 캐릭터에게 보일 후보: 점수순, 7은 가장 나은 무늬 하나만, 그리고 뽑기. */
function ocCandidates(g, p) {
  const seen = new Set();
  const out = [];
  for (const a of ocRanked(g, p)) {
    if (seen.has(a.card)) continue;
    seen.add(a.card);
    out.push({ id: a.id, label: a.label });
    if (out.length >= 7) break;
  }
  out.push({ id: "draw", label: g.attack ? `공격 받기: ${g.attack}장 먹기` : "내지 않고 1장 뽑기" });
  return out;
}
// ---------- 숫자 야구 ----------
// 심판(코드)이 1~9 중 서로 다른 숫자 4개를 몰래 정하고, 모두 차례로 맞힌다. 기록은 공개. 먼저 전부 S면 승리.
const bbAllCache = new Map();
function bbAll(len) {
  if (!bbAllCache.has(len)) {
    const out = [];
    const walk = (prefix) => {
      if (prefix.length === len) { out.push(prefix); return; }
      for (let d = 1; d <= 9; d++) if (!prefix.includes(String(d))) walk(prefix + d);
    };
    walk("");
    bbAllCache.set(len, out);
  }
  return bbAllCache.get(len);
}
const bbLen = (g) => g.len ?? 3;
const bbValid = (x, len = 3) => new RegExp(`^[1-9]{${len}}$`).test(x) && new Set(x).size === len;
function bbJudge(secret, guess) {
  let st = 0, ball = 0;
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === secret[i]) st++;
    else if (secret.includes(guess[i])) ball++;
  }
  return { s: st, b: ball };
}
const bbText = ({ s: st, b: ball }, len = 3) => (st === len ? `${len}S 정답!` : st || ball ? `${st}S ${ball}B` : "OUT");
function bbCreate(n, opts = {}) {
  const len = opts.len === 4 ? 4 : 3;
  return { kind: "baseball", n, len, secret: pick1(bbAll(len)), turn: 0, history: [], over: null, feed: [], moves: 0, teams: opts.teams ?? null };
}
const bbUnused = (g) => { const used = new Set(g.history.map((x) => x.guess)); return bbAll(bbLen(g)).filter((c) => !used.has(c)); };
/** 지금까지의 판정과 모순 없는 숫자들(아직 안 나온 것). */
function bbConsistent(g) {
  return bbUnused(g).filter((c) => g.history.every((x) => { const r = bbJudge(c, x.guess); return r.s === x.s && r.b === x.b; }));
}
/** 어려움: 어떤 판정이 나와도 남는 후보가 가장 적은 수. 후보가 많으면 표본만 따져 화면이 멈추지 않게 한다. */
function bbMinimax(pool) {
  const guesses = pool.length > 250 ? shuffle([...pool]).slice(0, 120) : pool;
  let best = guesses[0], bestWorst = Infinity;
  for (const guess of guesses) {
    const buckets = new Map();
    let worst = 0;
    for (const c of pool) {
      const r = bbJudge(c, guess);
      const k = r.s * 8 + r.b;
      const v = (buckets.get(k) ?? 0) + 1;
      buckets.set(k, v);
      if (v > worst) worst = v;
    }
    if (worst < bestWorst) { bestWorst = worst; best = guess; }
  }
  return best;
}
function bbBest(g, p, difficulty) {
  const pool = bbConsistent(g);
  if (!pool.length) return pick1(bbUnused(g));
  if (difficulty === "easy" && Math.random() < 0.4) return pick1(bbUnused(g));
  if (difficulty === "hard") return bbMinimax(pool);
  return pick1(pool);
}
function bbApply(g, p, guess, names) {
  const len = bbLen(g);
  const r = bbJudge(g.secret, guess);
  g.history.push({ p, guess, ...r });
  g.moves++;
  const ev = { text: `${names[p]}: ${guess} → ${bbText(r, len)}` };
  if (r.s === len) {
    const side = (i) => (g.teams ? g.teams[i] : i);
    const all = Array.from({ length: g.n }, (_, i) => i);
    g.over = { winners: [p, ...all.filter((i) => i !== p && side(i) === side(p))], losers: all.filter((i) => side(i) !== side(p)), secret: g.secret };
    return [ev];
  }
  if (p > 0 && r.s === len - 1) ev.react = { seat: p, task: `방금 ${guess}를 던져서 ${r.s}S가 나왔다. 거의 다 왔다. 한마디 해라.` };
  if (p > 0 && r.s === 0 && r.b === 0) ev.react = { seat: p, task: `방금 ${guess}를 던져서 OUT이 나왔다. 한마디 해라.` };
  g.turn = (p + 1) % g.n;
  return [ev];
}
// ---------- 화투 공통 ----------
const HW_MONTH = ["", "송학", "매조", "벚꽃", "흑싸리", "난초", "모란", "홍싸리", "공산", "국화", "단풍", "오동", "비"];
// [id, 월, 종류(G 광·Y 열끗·T 띠·P 피·PP 쌍피), 표시]
const HW_DECK = [
  ["01G", 1, "G"], ["01T", 1, "T", "hong"], ["01P1", 1, "P"], ["01P2", 1, "P"],
  ["02Y", 2, "Y", "bird"], ["02T", 2, "T", "hong"], ["02P1", 2, "P"], ["02P2", 2, "P"],
  ["03G", 3, "G"], ["03T", 3, "T", "hong"], ["03P1", 3, "P"], ["03P2", 3, "P"],
  ["04Y", 4, "Y", "bird"], ["04T", 4, "T", "cho"], ["04P1", 4, "P"], ["04P2", 4, "P"],
  ["05Y", 5, "Y"], ["05T", 5, "T", "cho"], ["05P1", 5, "P"], ["05P2", 5, "P"],
  ["06Y", 6, "Y"], ["06T", 6, "T", "cheong"], ["06P1", 6, "P"], ["06P2", 6, "P"],
  ["07Y", 7, "Y"], ["07T", 7, "T", "cho"], ["07P1", 7, "P"], ["07P2", 7, "P"],
  ["08G", 8, "G"], ["08Y", 8, "Y", "bird"], ["08P1", 8, "P"], ["08P2", 8, "P"],
  ["09Y", 9, "Y", "cup"], ["09T", 9, "T", "cheong"], ["09P1", 9, "P"], ["09P2", 9, "P"],
  ["10Y", 10, "Y"], ["10T", 10, "T", "cheong"], ["10P1", 10, "P"], ["10P2", 10, "P"],
  ["11G", 11, "G"], ["11PP", 11, "PP"], ["11P1", 11, "P"], ["11P2", 11, "P"],
  ["12G", 12, "G", "rain"], ["12Y", 12, "Y"], ["12T", 12, "T"], ["12PP", 12, "PP"],
];
const HW = new Map(HW_DECK.map(([id, m, k, tag]) => [id, { id, m, k, tag: tag ?? null }]));
const hwM = (id) => HW.get(id).m;
const hwKind = (id) => HW.get(id).k;
function hwKindLabel(id) {
  const c = HW.get(id);
  if (c.k === "G") return c.tag === "rain" ? "비광" : "광";
  if (c.k === "Y") return id === "09Y" ? "국진" : c.tag === "bird" ? "열끗(새)" : "열끗";
  if (c.k === "T") return { hong: "홍단", cheong: "청단", cho: "초단" }[c.tag] ?? "띠";
  return c.k === "PP" ? "쌍피" : "피";
}
const hwLabel = (id) => `${hwM(id)}월 ${HW_MONTH[hwM(id)]} ${hwKindLabel(id)}`;

// ---------- 고스톱 점수 ----------
function hwScoreOf(caps, kukjinAsPi) {
  const ids = caps;
  const gw = ids.filter((x) => hwKind(x) === "G");
  const hasRain = gw.includes("12G");
  const gwPts = gw.length >= 5 ? 15 : gw.length === 4 ? 4 : gw.length === 3 ? (hasRain ? 2 : 3) : 0;
  const yeol = ids.filter((x) => hwKind(x) === "Y" && !(x === "09Y" && kukjinAsPi));
  const birds = ["02Y", "04Y", "08Y"].every((x) => ids.includes(x));
  const yeolPts = (yeol.length >= 5 ? yeol.length - 4 : 0) + (birds ? 5 : 0);
  const tti = ids.filter((x) => hwKind(x) === "T");
  const set = (tag) => tti.filter((x) => HW.get(x).tag === tag).length === 3;
  const danPts = (set("hong") ? 3 : 0) + (set("cheong") ? 3 : 0) + (set("cho") ? 3 : 0);
  const ttiPts = (tti.length >= 5 ? tti.length - 4 : 0) + danPts;
  const pi = ids.filter((x) => hwKind(x) === "P").length + ids.filter((x) => hwKind(x) === "PP").length * 2 + (kukjinAsPi && ids.includes("09Y") ? 2 : 0);
  const piPts = pi >= 10 ? pi - 9 : 0;
  return { total: gwPts + yeolPts + ttiPts + piPts, gw: gw.length, gwPts, yeol: yeol.length, yeolPts, tti: tti.length, ttiPts, pi, piPts, birds };
}
/** 국진은 열끗·쌍피 중 점수가 높은 쪽으로. */
function hwScore(caps) {
  const a = hwScoreOf(caps, false);
  if (!caps.includes("09Y")) return a;
  const b = hwScoreOf(caps, true);
  return b.total > a.total ? b : a;
}

// ---------- 맞고 / 고스톱 ----------
function gsDeal(n) {
  for (;;) {
    const deck = shuffle(HW_DECK.map(([id]) => id));
    const per = n === 2 ? 10 : 7;
    const hands = Array.from({ length: n }, () => deck.splice(0, per));
    const table = deck.splice(0, n === 2 ? 8 : 6);
    // 바닥에 같은 달 4장이면 다시 돌린다
    const counts = new Map();
    for (const c of table) counts.set(hwM(c), (counts.get(hwM(c)) ?? 0) + 1);
    if ([...counts.values()].some((v) => v === 4)) continue;
    return { hands, table, deck };
  }
}
function gsCreate(n) {
  const { hands, table, deck } = gsDeal(n);
  const g = {
    kind: n === 2 ? "matgo" : "gostop", n, hands, table, deck,
    caps: Array.from({ length: n }, () => []), go: Array(n).fill(0), lastScore: Array(n).fill(0),
    shake: Array(n).fill(0), ppuk: {}, turn: 0, pendingGo: -1, over: null, feed: [], moves: 0,
    stopAt: n === 2 ? 7 : 3,
  };
  // 흔들기: 같은 달 3장을 들고 시작하면 자동으로 흔든다(이기면 ×2)
  g.shaken = hands.map((hand) => {
    const by = new Map();
    for (const c of hand) by.set(hwM(c), (by.get(hwM(c)) ?? 0) + 1);
    return [...by].filter(([, v]) => v >= 3).map(([m]) => m);
  });
  g.shaken.forEach((ms, i) => { g.shake[i] += ms.length; });
  return g;
}
const gsCardValue = (id) => {
  const c = HW.get(id);
  if (c.k === "G") return c.tag === "rain" ? 12 : 20;
  if (c.k === "Y") return c.tag === "bird" ? 12 : id === "09Y" ? 9 : 7;
  if (c.k === "T") return c.tag ? 9 : 5;
  return c.k === "PP" ? 6 : 3;
};
const gsSame = (cards, m) => cards.filter((c) => hwM(c) === m);
/** 다음 차례: 낼 패도 뒤집을 더미도 없는 사람은 건너뛴다. */
function gsNextTurn(g, p) {
  for (let k = 1; k <= g.n; k++) { const q = (p + k) % g.n; if (g.hands[q].length || g.deck.length) return q; }
  return (p + 1) % g.n;
}
function gsLegal(g, p) {
  if (g.over) return [];
  if (g.pendingGo === p) return [{ id: "go", label: "고" }, { id: "stop", label: "스톱" }];
  const hand = g.hands[p];
  if (!hand.length) return g.deck.length ? [{ id: "flip", label: "더미에서 뒤집기" }] : [];
  const acts = [];
  const bombs = new Set();
  for (const c of hand) {
    const m = hwM(c);
    const inHand = gsSame(hand, m);
    const onTable = gsSame(g.table, m);
    if (inHand.length === 3 && onTable.length === 1 && !bombs.has(m)) {
      bombs.add(m);
      acts.push({ id: `bomb:${m}`, card: c, label: `${m}월 폭탄 (3장 다 내고 4장 먹기)` });
    }
    if (onTable.length === 2 && hwKindLabel(onTable[0]) !== hwKindLabel(onTable[1])) {
      for (const t of onTable) acts.push({ id: `play:${c}:${t}`, card: c, target: t, label: `${hwLabel(c)} 내서 ${hwLabel(t)} 먹기` });
    } else {
      acts.push({ id: `play:${c}`, card: c, label: onTable.length ? `${hwLabel(c)} 내서 ${onTable.map(hwLabel).join("·")} 먹기` : `${hwLabel(c)} 내기(바닥에 짝 없음)` });
    }
  }
  return acts;
}
/** 피 한 장 뺏기(그냥 피 먼저, 없으면 쌍피). */
function gsStealPi(g, from, to) {
  const caps = g.caps[from];
  let i = caps.findIndex((x) => hwKind(x) === "P");
  if (i < 0) i = caps.findIndex((x) => hwKind(x) === "PP");
  if (i < 0) return false;
  g.caps[to].push(caps.splice(i, 1)[0]);
  return true;
}
function gsApply(g, p, id, names, difficulty) {
  const ev = [];
  g.moves++;
  if (id === "go" || id === "stop") {
    const sc = hwScore(g.caps[p]).total;
    g.pendingGo = -1;
    if (id === "stop") { gsFinish(g, p); ev.push({ text: `${names[p]} 스톱! (${sc}점)` }); return ev; }
    g.go[p]++;
    g.lastScore[p] = sc;
    const e = { text: `${names[p]} ${g.go[p]}고! (${sc}점)` };
    if (p > 0) e.react = { seat: p, task: `방금 ${g.go[p]}고를 외쳤다(지금 ${sc}점). 한마디 해라.` };
    ev.push(e);
    g.turn = gsNextTurn(g, p);
    gsCheckEnd(g, ev);
    return ev;
  }
  const taken = [];
  let steal = 0;
  const notes = [];
  const takeFrom = (card, target) => {
    const m = hwM(card);
    const M = gsSame(g.table, m);
    if (!M.length) { g.table.push(card); return; }
    if (M.length === 1) { taken.push(card, M[0]); g.table.splice(g.table.indexOf(M[0]), 1); return; }
    if (M.length === 2) {
      const t = target && M.includes(target) ? target : M.reduce((a, b) => (gsCardValue(a) >= gsCardValue(b) ? a : b));
      taken.push(card, t);
      g.table.splice(g.table.indexOf(t), 1);
      return;
    }
    // 3장(뻑 더미) → 4장 다
    taken.push(card, ...M);
    g.table = g.table.filter((x) => hwM(x) !== m);
    const own = g.ppuk[m] === p;
    steal += own ? 2 : 1;
    notes.push(own ? "자뻑 먹기!" : "뻑 먹기!");
    delete g.ppuk[m];
  };
  const flip = () => (g.deck.length ? g.deck.pop() : null);
  let played = null;
  if (id === "flip") {
    const f = flip();
    if (f) { takeFrom(f, null); notes.unshift(`뒤집기 ${hwLabel(f)}`); }
  } else if (id.startsWith("bomb:")) {
    const m = Number(id.slice(5));
    const mine = gsSame(g.hands[p], m);
    g.hands[p] = g.hands[p].filter((x) => hwM(x) !== m);
    const t = gsSame(g.table, m);
    taken.push(...mine, ...t);
    g.table = g.table.filter((x) => hwM(x) !== m);
    steal++;
    g.shake[p]++;
    notes.push(`${m}월 폭탄!`);
    const f = flip();
    if (f) takeFrom(f, null);
  } else {
    const [, card, target] = id.split(":");
    played = card;
    g.hands[p].splice(g.hands[p].indexOf(card), 1);
    const m = hwM(card);
    const A = gsSame(g.table, m);
    const f = flip();
    if (f && hwM(f) === m && A.length < 3) {
      if (A.length === 0) { taken.push(card, f); steal++; notes.push("쪽!"); }
      else if (A.length === 1) { g.table.push(card, f); g.ppuk[m] = p; notes.push(`뻑! (${m}월)`); }
      else { taken.push(...A, card, f); g.table = g.table.filter((x) => hwM(x) !== m); steal++; notes.push("따닥!"); }
    } else {
      takeFrom(card, target);
      if (f) takeFrom(f, null);
    }
    if (f) notes.unshift(`뒤집기 ${hwLabel(f)}`);
  }
  const stillPlaying = g.deck.length || g.hands.some((h2) => h2.length);
  if (taken.length && !g.table.length && stillPlaying) { steal++; notes.push("쓸!"); }
  g.caps[p].push(...taken);
  let stolen = 0;
  for (let k = 0; k < steal; k++) for (let q = 0; q < g.n; q++) if (q !== p && gsStealPi(g, q, p)) stolen++;
  const sc = hwScore(g.caps[p]).total;
  const e = { text: `${names[p]} ${played ? hwLabel(played) : ""}${taken.length ? ` → ${taken.length}장 먹음` : ""}${notes.length ? ` · ${notes.join(" · ")}` : ""}${stolen ? ` · 피 ${stolen}장 뺏음` : ""} (${sc}점)` };
  if (p > 0 && notes.some((x) => /쪽|뻑|따닥|쓸|폭탄/.test(x))) e.react = { seat: p, task: `방금 ${notes.join(", ")}이(가) 나왔다. 한마디 해라.` };
  ev.push(e);
  // 고/스톱 판단: 점수가 났고 지난번 고 때보다 올랐으면
  if (sc >= g.stopAt && sc > g.lastScore[p]) {
    if (!g.hands[p].length) { gsFinish(g, p); ev.push({ text: `${names[p]} 낼 패가 없어 스톱! (${sc}점)` }); return ev; }
    g.pendingGo = p;
    return ev;
  }
  g.turn = gsNextTurn(g, p);
  gsCheckEnd(g, ev);
  return ev;
}
function gsCheckEnd(g, ev) {
  if (g.over || g.deck.length || g.hands.some((h2) => h2.length)) return;
  g.over = { draw: true, winners: [], losers: [] };
  ev.push({ text: "나가리! 아무도 스톱하지 못했다" });
}
/** 승자 p의 점수와 패자별 배수(고·흔들기/폭탄·피박·광박·멍박). */
function gsFinish(g, p) {
  const w = hwScore(g.caps[p]);
  let base = w.total;
  const go = g.go[p];
  if (go === 1) base += 1;
  else if (go === 2) base += 2;
  else if (go >= 3) base = (base + 2) * 2 ** (go - 2);
  base *= 2 ** g.shake[p];
  const losers = Array.from({ length: g.n }, (_, i) => i).filter((i) => i !== p);
  const pays = losers.map((q) => {
    const l = hwScore(g.caps[q]);
    const why = [];
    let mul = 1;
    if (w.piPts > 0 && l.pi > 0 && l.pi <= 7) { mul *= 2; why.push("피박"); }
    if (w.gwPts > 0 && l.gw === 0) { mul *= 2; why.push("광박"); }
    if (w.yeol >= 7 && l.yeol === 0) { mul *= 2; why.push("멍박"); }
    return { seat: q, points: base * mul, why };
  });
  g.over = { winners: [p], losers, points: base, pays };
}
function gsRanked(g, p) {
  const acts = gsLegal(g, p).filter((a) => a.card);
  const opp = Array.from({ length: g.n }, (_, i) => i).filter((i) => i !== p);
  const need = (q, x) => { // 상대가 노리는 카드인가(세트 2장 보유)
    const c = HW.get(x);
    const caps = g.caps[q];
    if (c.k === "G") return caps.filter((y) => hwKind(y) === "G").length >= 2;
    if (c.tag === "bird") return caps.filter((y) => HW.get(y).tag === "bird").length >= 2;
    if (c.k === "T" && c.tag) return caps.filter((y) => HW.get(y).tag === c.tag).length >= 2;
    return false;
  };
  return acts.map((a) => {
    let score;
    if (a.id.startsWith("bomb:")) score = 60;
    else {
      const m = hwM(a.card);
      const M = gsSame(g.table, m);
      if (M.length) {
        const got = a.target ? [a.target] : M.length === 3 ? M : [M.reduce((x, y) => (gsCardValue(x) >= gsCardValue(y) ? x : y))];
        score = gsCardValue(a.card) + got.reduce((s2, x) => s2 + gsCardValue(x) + (opp.some((q) => need(q, x)) ? 8 : 0), 0) + (M.length === 3 ? 15 : 0);
      } else {
        // 짝 없는 패를 버린다: 가치 낮고 상대가 노리지 않는 것
        score = -gsCardValue(a.card) - (opp.some((q) => need(q, a.card)) ? 12 : 0) + (gsSame(g.hands[p], m).length >= 2 ? -6 : 0);
      }
    }
    return { ...a, score };
  }).sort((x, y) => y.score - x.score);
}
function gsWantsGo(g, p, difficulty) {
  if (difficulty === "easy") return Math.random() < 0.5;
  const left = g.hands[p].length;
  const oppMax = Math.max(...Array.from({ length: g.n }, (_, i) => i).filter((i) => i !== p).map((i) => hwScore(g.caps[i]).total));
  const safe = left >= 3 && oppMax <= g.stopAt - 3;
  return difficulty === "hard" ? safe && g.go[p] < 2 : safe || Math.random() < 0.2;
}
function gsBest(g, p, difficulty) {
  if (g.pendingGo === p) return gsWantsGo(g, p, difficulty) ? "go" : "stop";
  if (!g.hands[p].length) return "flip";
  const ranked = gsRanked(g, p);
  if (difficulty === "easy" && Math.random() < 0.4) return pick1(ranked).id;
  return ranked[0].id;
}

// ---------- 섯다 ----------
// 1~10월 두 장씩 20장. A: 1·3·8월은 광, 4·7·9월은 열끗(특수패용). B: 피.
const SD_DECK = Array.from({ length: 10 }, (_, i) => [`S${i + 1}A`, `S${i + 1}B`]).flat();
const sdM = (id) => Number(id.slice(1, -1));
const sdKwang = (id) => id.endsWith("A") && [1, 3, 8].includes(sdM(id));
const sdYeol = (id) => id.endsWith("A") && [4, 7, 9].includes(sdM(id));
const sdLabel = (id) => `${sdM(id)}월${sdKwang(id) ? " 광" : sdYeol(id) ? " 열끗" : ""}`;
const KKUT = ["망통", "1끗", "2끗", "3끗", "4끗", "5끗", "6끗", "7끗", "8끗", "갑오"];
/** 기본 족보 점수(높을수록 셈)와 이름, 특수패 표시. */
function sdRank(a, b) {
  const [x, y] = [sdM(a), sdM(b)].sort((u, v) => u - v);
  const kw = sdKwang(a) && sdKwang(b);
  if (kw && x === 3 && y === 8) return { score: 1000, name: "38광땡" };
  if (kw && x === 1 && y === 8) return { score: 990, name: "18광땡" };
  if (kw && x === 1 && y === 3) return { score: 980, name: "13광땡" };
  if (x === y) return { score: 900 + x, name: x === 10 ? "장땡" : `${x}땡` };
  const special = sdYeol(a) && sdYeol(b) && x === 4 && y === 7 ? "amhaeng"
    : ((sdKwang(a) && sdM(a) === 3 && sdYeol(b) && sdM(b) === 7) || (sdKwang(b) && sdM(b) === 3 && sdYeol(a) && sdM(a) === 7)) ? "ttaeng"
    : x === 4 && y === 9 ? (sdYeol(a) && sdYeol(b) ? "mgusa" : "gusa") : null;
  const mid = { "1,2": [800, "알리"], "1,4": [790, "독사"], "1,9": [780, "구삥"], "1,10": [770, "장삥"], "4,10": [760, "장사"], "4,6": [750, "세륙"] }[`${x},${y}`];
  if (mid) return { score: mid[0], name: mid[1], special };
  const k = (x + y) % 10;
  const nameBy = { amhaeng: "암행어사", ttaeng: "땡잡이", gusa: "구사", mgusa: "멍텅구리구사" };
  return { score: 700 + k, name: special ? `${nameBy[special]}(${KKUT[k]})` : KKUT[k], special };
}
function sdCreate(n, opts = {}) {
  const chips = (opts.chips ?? Array(n).fill(100)).map((c) => (c > 0 ? c : 100));
  const ante = 2;
  const g = {
    kind: "seotda", n, hands: [], deck: [], chips, pot: 0, bet: 0, paid: Array(n).fill(0), folded: Array(n).fill(false),
    acted: Array(n).fill(false), raises: 0, turn: (opts.round ?? 0) % n, last: Array(n).fill(""), over: null, feed: [], moves: 0, ante, deals: 0,
    dealer: (opts.round ?? 0) % n, phase: 1,
  };
  for (let i = 0; i < n; i++) { const a = Math.min(ante, g.chips[i]); g.chips[i] -= a; g.pot += a; }
  sdDeal(g);
  return g;
}
/** 새로 돌린다: 남은 사람에게 한 장씩, 첫 베팅부터. */
function sdDeal(g) {
  g.deck = shuffle([...SD_DECK]);
  g.hands = Array.from({ length: g.n }, (_, i) => (g.folded[i] ? [] : g.deck.splice(0, 1)));
  g.phase = 1;
  g.deals++;
  sdNewRound(g);
}
/** 베팅 한 바퀴를 새로 연다(판돈은 그대로, 이번 바퀴에 낸 칩만 0부터). */
function sdNewRound(g) {
  g.bet = 0;
  g.paid = Array(g.n).fill(0);
  g.acted = Array(g.n).fill(false);
  g.raises = 0;
  g.last = g.last.map((x, i) => (g.folded[i] ? "다이" : ""));
  g.turn = g.folded[g.dealer ?? 0] || g.chips[g.dealer ?? 0] === 0 ? sdNext(g, g.dealer ?? 0) : g.dealer ?? 0;
}
/** 첫 베팅이 끝나면 남은 사람에게 한 장 더. */
function sdSecondCard(g, events) {
  for (const i of sdLive(g)) g.hands[i].push(g.deck.pop());
  g.phase = 2;
  sdNewRound(g);
  events.push({ text: `두 번째 장을 받았다 — 다시 베팅 (판돈 ${g.pot}칩)` });
}
const sdLive = (g) => g.hands.map((_, i) => i).filter((i) => !g.folded[i]);
/** 다음 베팅할 사람: 다이한 사람과 칩을 다 건(올인) 사람은 건너뛴다. */
function sdNext(g, p) {
  for (let k = 1; k <= g.n; k++) { const q = (p + k) % g.n; if (!g.folded[q] && g.chips[q] > 0) return q; }
  return p;
}
const sdToCall = (g, p) => Math.max(0, g.bet - g.paid[p]);
function sdLegal(g, p) {
  if (g.over || g.folded[p]) return [];
  const toCall = sdToCall(g, p);
  const acts = [{ id: "die", label: "다이 (포기)" }];
  acts.push(toCall ? { id: "call", label: `콜 (${Math.min(toCall, g.chips[p])}칩 내고 따라가기)` } : { id: "check", label: "체크 (그냥 넘기기)" });
  if (g.raises < 3 && g.chips[p] > toCall) {
    const half = toCall + Math.max(1, Math.ceil(g.pot / 2));
    const dd = toCall + Math.max(g.bet, g.ante);
    acts.push({ id: "half", label: `하프 (${Math.min(half, g.chips[p])}칩, 판돈 절반만큼 올리기)` });
    if (dd !== half) acts.push({ id: "double", label: `따당 (${Math.min(dd, g.chips[p])}칩, 앞 베팅 두 배)` });
  }
  return acts;
}
function sdPay(g, p, amount) {
  const a = Math.min(amount, g.chips[p]);
  g.chips[p] -= a;
  g.paid[p] += a;
  g.pot += a;
  return a;
}
function sdApply(g, p, id, names) {
  g.moves++;
  const toCall = sdToCall(g, p);
  let text;
  let react = null;
  if (id === "die") {
    g.folded[p] = true;
    g.last[p] = "다이";
    text = `${names[p]} 다이`;
    if (p > 0) react = { seat: p, task: "방금 패가 안 좋아서 다이(포기)했다. 한마디 해라." };
  } else if (id === "check") {
    g.last[p] = "체크";
    text = `${names[p]} 체크`;
  } else if (id === "call") {
    const a = sdPay(g, p, toCall);
    g.last[p] = "콜";
    text = `${names[p]} 콜 (${a}칩)`;
  } else {
    const amount = id === "half" ? toCall + Math.max(1, Math.ceil(g.pot / 2)) : toCall + Math.max(g.bet, g.ante);
    const a = sdPay(g, p, amount);
    g.bet = Math.max(g.bet, g.paid[p]);
    g.raises++;
    g.acted = g.acted.map(() => false);
    g.last[p] = id === "half" ? "하프" : "따당";
    text = `${names[p]} ${g.last[p]}! (${a}칩, 판돈 ${g.pot})`;
    if (p > 0) react = { seat: p, task: `방금 ${g.last[p]}로 판돈을 올렸다(판돈 ${g.pot}칩). 블러핑이든 진심이든 네 성격대로 한마디 해라.` };
  }
  g.acted[p] = true;
  const events = [{ text, react }];
  const live = sdLive(g);
  if (live.length === 1) {
    sdWin(g, live, events, names, false);
    return events;
  }
  const done = live.every((i) => (g.acted[i] && g.paid[i] >= g.bet) || g.chips[i] === 0);
  if (done && (g.phase ?? 2) === 1) sdSecondCard(g, events);
  else if (done) sdShowdown(g, events, names);
  else g.turn = sdNext(g, p);
  return events;
}
function sdShowdown(g, events, names) {
  const live = sdLive(g);
  const r = new Map(live.map((i) => [i, sdRank(...g.hands[i])]));
  const top = Math.max(...live.map((i) => r.get(i).score));
  // 재경기: 구사(알리 이하일 때), 멍텅구리구사(9땡 이하일 때)
  for (const i of live) {
    const sp = r.get(i).special;
    const others = Math.max(...live.filter((j) => j !== i).map((j) => r.get(j).score));
    if ((sp === "gusa" && others <= 800) || (sp === "mgusa" && others <= 909)) {
      events.push({ text: `${names[i]} ${sp === "mgusa" ? "멍텅구리구사" : "구사"}! 재경기 (판돈 ${g.pot}칩 그대로)` });
      sdDeal(g);
      return;
    }
  }
  let winners = live.filter((i) => r.get(i).score === top);
  const amh = live.find((i) => r.get(i).special === "amhaeng");
  const ttaeng = live.find((i) => r.get(i).special === "ttaeng");
  if (amh !== undefined && (top === 990 || top === 980)) winners = [amh];
  else if (ttaeng !== undefined && top >= 901 && top <= 909) winners = [ttaeng];
  g.reveal = Object.fromEntries(live.map((i) => [i, r.get(i).name]));
  events.push({ text: `패 공개: ${live.map((i) => `${names[i]} ${r.get(i).name}`).join(", ")}` });
  sdWin(g, winners, events, names, true);
}
function sdWin(g, winners, events, names, shown) {
  const share = Math.floor(g.pot / winners.length);
  for (const w of winners) g.chips[w] += share;
  g.chips[winners[0]] += g.pot - share * winners.length;
  const all = g.hands.map((_, i) => i);
  g.over = { winners, losers: all.filter((i) => !winners.includes(i)), pot: g.pot, shown, reveal: shown ? g.reveal : null };
  events.push({ text: `${winners.map((i) => names[i]).join(", ")} 승리 — 판돈 ${g.pot}칩${shown ? "" : " (모두 다이)"}` });
}
/** 패 세기를 0~1로(대략적인 순위). */
function sdStrength(hand) {
  if (hand.length === 1) { // 첫 장만 보고: 광은 광땡, 높은 숫자는 땡·끗 기대
    const m = sdM(hand[0]);
    return sdKwang(hand[0]) ? 0.62 : m === 1 || m === 4 ? 0.5 : 0.3 + m * 0.02;
  }
  const r = sdRank(...hand);
  if (r.score >= 980) return 1;
  if (r.score >= 901) return 0.85 + (r.score - 901) * 0.012;
  if (r.score >= 750) return 0.7 + (r.score - 750) / 500;
  if (r.special === "amhaeng" || r.special === "ttaeng") return 0.55;
  return 0.1 + (r.score - 700) * 0.06;
}
function sdBest(g, p, difficulty) {
  const acts = sdLegal(g, p).map((a) => a.id);
  const st = sdStrength(g.hands[p]);
  const toCall = sdToCall(g, p);
  const bluff = Math.random() < (difficulty === "easy" ? 0.05 : difficulty === "hard" ? 0.12 : 0.08);
  const can = (x) => acts.includes(x);
  const raise = can("double") && Math.random() < 0.5 ? "double" : can("half") ? "half" : null;
  if ((st >= 0.82 || bluff) && raise && Math.random() < 0.75) return raise;
  if (st >= 0.45 || toCall === 0) return can("check") ? "check" : "call";
  if (toCall <= Math.max(2, g.pot / 5) && st >= (difficulty === "hard" ? 0.3 : 0.2)) return "call";
  return difficulty === "easy" && Math.random() < 0.3 ? (can("check") ? "check" : "call") : "die";
}
// ---------- 숫자 타일 (러미 방식) ----------
// 1~13 × 4색 × 2벌 + 조커 2 = 106개. 같은 숫자 다른 색 3~4개(그룹), 같은 색 연속 3개 이상(런).
// 처음에는 내 타일만으로 30점 이상 내려야 하고, 그 뒤로는 바닥 조합을 쪼개고 다시 붙일 수 있다.
const TL_COLORS = ["r", "b", "y", "k"];
const TL_COLOR_NAME = { r: "빨강", b: "파랑", y: "노랑", k: "검정" };
const TL_ALL = [...TL_COLORS.flatMap((c) => Array.from({ length: 13 }, (_, i) => [`${c}${i + 1}a`, `${c}${i + 1}b`]).flat()), "J1", "J2"];
const tlJoker = (id) => id[0] === "J";
const tlKind = (id) => (tlJoker(id) ? "J" : id.slice(0, -1));
const tlC = (id) => id[0];
const tlN = (id) => Number(id.slice(1, -1));
const tlPoint = (id) => (tlJoker(id) ? 30 : tlN(id));

function tlIsSet(ts) {
  if (ts.length < 3 || ts.length > 4) return false;
  const real = ts.filter((x) => !tlJoker(x));
  if (!real.length) return true;
  if (real.some((x) => tlN(x) !== tlN(real[0]))) return false;
  return new Set(real.map(tlC)).size === real.length;
}
/** 런이면 시작 숫자(조커는 위쪽으로 붙인다), 아니면 -1. */
function tlRunStart(ts) {
  if (ts.length < 3 || ts.length > 13) return -1;
  const real = ts.filter((x) => !tlJoker(x));
  if (!real.length) return 1;
  if (new Set(real.map(tlC)).size !== 1) return -1;
  const ns = real.map(tlN).sort((a, b) => a - b);
  for (let i = 1; i < ns.length; i++) if (ns[i] === ns[i - 1]) return -1;
  if (ns.at(-1) - ns[0] + 1 > ts.length) return -1;
  const start = Math.min(ns[0], 14 - ts.length);
  return start >= 1 ? start : -1;
}
const tlValid = (ts) => tlIsSet(ts) || tlRunStart(ts) >= 1;
function tlValue(ts) {
  if (tlIsSet(ts)) { const r = ts.find((x) => !tlJoker(x)); return (r ? tlN(r) : 10) * ts.length; }
  const s = tlRunStart(ts);
  return s < 1 ? 0 : (ts.length * (2 * s + ts.length - 1)) / 2;
}
/** 런 모양인가: 런 규칙에 맞고 진짜 타일의 숫자가 두 가지 이상. */
const tlRunShape = (ts) => tlRunStart(ts) >= 1 && new Set(ts.filter((x) => !tlJoker(x)).map(tlN)).size >= 2;
/** 보기 좋게: 런은 숫자 순서(조커는 빈자리), 그룹은 색 순서. */
function tlArrange(ts) {
  if (tlRunShape(ts)) {
    const s0 = tlRunStart(ts);
    const byN = new Map(ts.filter((x) => !tlJoker(x)).map((x) => [tlN(x), x]));
    const jokers = ts.filter(tlJoker);
    return Array.from({ length: ts.length }, (_, i) => byN.get(s0 + i) ?? jokers.shift());
  }
  if (tlIsSet(ts)) return [...ts.filter((x) => !tlJoker(x)).sort((x, y) => TL_COLORS.indexOf(tlC(x)) - TL_COLORS.indexOf(tlC(y))), ...ts.filter(tlJoker)];
  return [...ts];
}
function tlGroupText(ts) {
  const g2 = tlArrange(ts);
  const real = g2.filter((x) => !tlJoker(x));
  if (!tlRunShape(g2) && tlIsSet(g2)) return `${real.length ? tlN(real[0]) : "?"} 그룹(${g2.map((x) => (tlJoker(x) ? "조커" : TL_COLOR_NAME[tlC(x)])).join("·")})`;
  return `${real.length ? TL_COLOR_NAME[tlC(real[0])] : ""} ${g2.map((x) => (tlJoker(x) ? "조커" : tlN(x))).join("-")}`.trim();
}

function tlCreate(n, opts = {}) {
  const pool = shuffle([...TL_ALL]);
  return {
    kind: "tiles", n, racks: Array.from({ length: n }, () => pool.splice(0, 14)), pool, table: [],
    opened: Array(n).fill(false), turn: (opts.round ?? 0) % n, passes: 0, over: null, feed: [], moves: 0, teams: opts.teams ?? null,
  };
}

// ---- 풀이: 타일 종류(색+숫자, 조커 J)별 개수로 생각한다 ----
function tlCounts(ids) {
  const m = {};
  for (const x of ids) m[tlKind(x)] = (m[tlKind(x)] ?? 0) + 1;
  return m;
}
/** 개수 c로 만들 수 있는 모든 조합(종류 배열). */
function tlMelds(c) {
  const J = c.J ?? 0;
  const out = [];
  for (let n = 1; n <= 13; n++) {
    for (const size of [3, 4]) {
      const combos = size === 4 ? [TL_COLORS] : TL_COLORS.map((skip) => TL_COLORS.filter((x) => x !== skip));
      for (const cols of combos) {
        const missing = cols.filter((col) => !c[`${col}${n}`]).length;
        if (missing <= J && missing < size) out.push(cols.map((col) => (c[`${col}${n}`] ? `${col}${n}` : "J")));
      }
    }
  }
  for (const col of TL_COLORS) {
    for (let s = 1; s <= 11; s++) {
      for (let L = 3; s + L - 1 <= 13; L++) {
        const ks = Array.from({ length: L }, (_, i) => `${col}${s + i}`);
        const missing = ks.filter((k) => !c[k]).length;
        if (missing > J) break;
        if (missing < L) out.push(ks.map((k) => (c[k] ? k : "J")));
      }
    }
  }
  return out;
}
const tlFits = (meld, c) => { const need = {}; for (const k of meld) need[k] = (need[k] ?? 0) + 1; return Object.entries(need).every(([k, v]) => (c[k] ?? 0) >= v); };
const tlTake = (meld, c) => { for (const k of meld) c[k]--; };
const tlGive = (meld, c) => { for (const k of meld) c[k]++; };
const tlKindValue = (meld) => tlValue(meld.map((k) => (k === "J" ? "J1" : `${k}a`)));

/** 개수 c에서 겹치지 않게 조합을 골라 타일을 가장 많이 쓰는 방법(minValue 이상). */
function tlBestMelds(c, minValue = 0, deadline = Date.now() + 120) {
  const melds = tlMelds(c).sort((a, b) => b.length - a.length);
  let best = { melds: [], tiles: 0, value: 0 };
  const cur = [];
  const dfs = (i, tiles, value) => {
    if (value >= minValue && (tiles > best.tiles || (tiles === best.tiles && value > best.value))) best = { melds: [...cur], tiles, value };
    if (Date.now() > deadline) return;
    for (let j = i; j < melds.length; j++) {
      if (!tlFits(melds[j], c)) continue;
      tlTake(melds[j], c);
      cur.push(melds[j]);
      dfs(j, tiles + melds[j].length, value + tlKindValue(melds[j]));
      cur.pop();
      tlGive(melds[j], c);
      if (Date.now() > deadline) return;
    }
  };
  dfs(0, 0, 0);
  return best;
}
/** 종류 조합들을 실제 타일 id로(바닥 타일을 먼저 배정해 바닥 타일이 빠지지 않게). */
function tlAssign(melds, tableIds, rackIds) {
  const avail = {};
  for (const x of [...tableIds, ...rackIds]) (avail[tlKind(x)] ??= []).push(x);
  return melds.map((m) => m.map((k) => avail[k].shift()));
}
/** 바닥 조합 끝에 손 타일을 하나씩 붙여 본다(되는 동안 반복). */
function tlExtend(groups, rack) {
  let changed = true;
  const left = [...rack];
  while (changed) {
    changed = false;
    for (const x of [...left]) {
      for (const grp of groups) {
        if (tlValid([...grp, x])) { grp.push(x); left.splice(left.indexOf(x), 1); changed = true; break; }
      }
    }
  }
  return left;
}
/** 어려움: 바닥 타일을 전부 다시 짜면서 손 타일을 최대한 끼워 넣는다(시간 제한). */
function tlRearrange(tableIds, rackIds, deadline) {
  const pool = tlCounts([...tableIds, ...rackIds]);
  const need = tlCounts(tableIds);
  const melds = tlMelds(pool);
  const used = {};
  const cur = [];
  let best = null;
  const tableTotal = tableIds.length;
  const covered = () => Object.entries(need).every(([k, v]) => (used[k] ?? 0) >= v);
  const dfs = () => {
    if (Date.now() > deadline) return;
    if (covered()) {
      const leftover = {};
      for (const [k, v] of Object.entries(pool)) leftover[k] = v - (used[k] ?? 0);
      const extra = tlBestMelds(leftover, 0, Math.min(deadline, Date.now() + 30));
      const tiles = cur.reduce((s2, m) => s2 + m.length, 0) + extra.tiles - tableTotal;
      if (!best || tiles > best.tiles) best = { melds: [...cur, ...extra.melds], tiles };
      return;
    }
    const k = Object.keys(need).find((x) => (used[x] ?? 0) < need[x]);
    for (const m of melds) {
      if (!m.includes(k)) continue;
      const take = {};
      for (const x of m) take[x] = (take[x] ?? 0) + 1;
      if (!Object.entries(take).every(([x, v]) => (used[x] ?? 0) + v <= pool[x])) continue;
      for (const [x, v] of Object.entries(take)) used[x] = (used[x] ?? 0) + v;
      cur.push(m);
      dfs();
      cur.pop();
      for (const [x, v] of Object.entries(take)) used[x] -= v;
      if (Date.now() > deadline) return;
    }
  };
  dfs();
  return best && best.tiles > 0 ? tlAssign(best.melds, tableIds, rackIds) : null;
}
/** p가 낼 수 있는 새 바닥(없으면 null). 난이도: 쉬움 새 조합만, 보통 +붙이기, 어려움 +재배열. */
function tlPlan(g, p, difficulty) {
  const rack = g.racks[p];
  const tableIds = g.table.flat();
  if (!g.opened[p]) {
    const best = tlBestMelds(tlCounts(rack), 30);
    if (!best.tiles) return null;
    return [...g.table.map((x) => [...x]), ...tlAssign(best.melds, [], rack)];
  }
  const fresh = tlBestMelds(tlCounts(rack));
  let groups = [...g.table.map((x) => [...x]), ...tlAssign(fresh.melds, [], rack)];
  if (difficulty !== "easy") {
    const usedIds = new Set(groups.flat());
    tlExtend(groups, rack.filter((x) => !usedIds.has(x)));
  }
  let usedCount = groups.flat().length - tableIds.length;
  if (difficulty === "hard") {
    const re = tlRearrange(tableIds, rack, Date.now() + 250);
    if (re) {
      const reUsed = new Set(re.flat());
      tlExtend(re, rack.filter((x) => !reUsed.has(x)));
      const n2 = re.flat().length - tableIds.length;
      if (n2 > usedCount) { groups = re; usedCount = n2; }
    }
  }
  return usedCount > 0 ? groups.map(tlArrange) : null;
}
/** 내려놓기 검사. 통과하면 { ok: true, used }, 아니면 { ok: false, why }. */
function tlCheck(g, p, table) {
  const prev = g.table.flat();
  const flat = table.flat();
  if (new Set(flat).size !== flat.length) return { ok: false, why: "같은 타일이 두 번 들어갔어요" };
  if (!prev.every((x) => flat.includes(x))) return { ok: false, why: "바닥에 있던 타일은 전부 바닥에 남아야 해요" };
  const used = flat.filter((x) => !prev.includes(x));
  if (!used.every((x) => g.racks[p].includes(x))) return { ok: false, why: "내 손에 없는 타일이 있어요" };
  if (!used.length) return { ok: false, why: "한 장 이상 내려야 해요" };
  const bad = table.filter((grp) => !tlValid(grp)).length;
  if (bad) return { ok: false, why: `아직 맞지 않는 조합이 ${bad}개 있어요` };
  if (!g.opened[p]) {
    const key = (grp) => [...grp].sort().join(",");
    const prevKeys = g.table.map(key);
    const newKeys = table.map(key);
    if (!prevKeys.every((k) => newKeys.includes(k))) return { ok: false, why: "처음 내릴 때는 바닥 조합을 건드릴 수 없어요" };
    const mine = table.filter((grp) => grp.every((x) => used.includes(x)));
    if (mine.flat().length !== used.length) return { ok: false, why: "처음 내릴 때는 내 타일만으로 새 조합을 만들어야 해요" };
    const value = mine.reduce((s2, grp) => s2 + tlValue(grp), 0);
    if (value < 30) return { ok: false, why: `처음 내리기는 30점 이상이어야 해요 (지금 ${value}점)` };
  }
  return { ok: true, used };
}
function tlApply(g, p, id, names) {
  g.moves++;
  const events = [];
  if (id === "draw") {
    if (g.pool.length) { g.racks[p].push(g.pool.pop()); g.passes = 0; events.push({ text: `${names[p]} 한 장 가져감` }); }
    else { g.passes++; events.push({ text: `${names[p]} 패스 (더미 없음)` }); }
    if (!g.pool.length && g.passes >= g.n) {
      const score = g.racks.map((r) => r.reduce((s2, x) => s2 + tlPoint(x), 0));
      const low = Math.min(...score);
      const w = score.indexOf(low);
      tlWin(g, w);
      events.push({ text: `더미가 바닥나고 아무도 못 냄 — 남은 타일 점수가 가장 적은 ${names[w]} 승리` });
      return events;
    }
    g.turn = (p + 1) % g.n;
    return events;
  }
  const table = JSON.parse(id.slice(5));
  const chk = tlCheck(g, p, table);
  if (!chk.ok) throw new Error(chk.why);
  const first = !g.opened[p];
  const firstValue = first ? table.filter((grp) => grp.every((x) => chk.used.includes(x))).reduce((s2, grp) => s2 + tlValue(grp), 0) : 0;
  g.table = table.map(tlArrange);
  g.racks[p] = g.racks[p].filter((x) => !chk.used.includes(x));
  g.opened[p] = true;
  g.passes = 0;
  const ev = { text: `${names[p]} ${chk.used.length}장 내림${first ? ` (첫 내리기 ${firstValue}점)` : ""} · 남은 타일 ${g.racks[p].length}개` };
  if (p > 0 && (first || chk.used.length >= 5 || g.racks[p].length <= 2)) {
    ev.react = { seat: p, task: `방금 ${chk.used.length}장을 내렸다${first ? "(첫 내리기)" : ""}. 남은 타일 ${g.racks[p].length}개. 한마디 해라.` };
  }
  events.push(ev);
  if (!g.racks[p].length) {
    tlWin(g, p);
    events.push({ text: `${names[p]} 타일을 다 털었다!` });
    return events;
  }
  g.turn = (p + 1) % g.n;
  return events;
}
function tlWin(g, w) {
  const side = (i) => (g.teams ? g.teams[i] : i);
  const all = Array.from({ length: g.n }, (_, i) => i);
  g.over = { winners: all.filter((i) => side(i) === side(w)), losers: all.filter((i) => side(i) !== side(w)), first: w };
}
function tlBest(g, p, difficulty) {
  const plan = tlPlan(g, p, difficulty);
  return plan ? `play:${JSON.stringify(plan)}` : "draw";
}
/** 고를 거리: A 최선, B 다른 수(새 조합만), 모아두기. 짧은 id로 넘기고 실제 수는 action에. */
function tlOptions(g, p, difficulty) {
  const out = [];
  const best = tlPlan(g, p, difficulty === "easy" ? "normal" : "hard");
  const describe = (plan) => {
    const prev = new Set(g.table.flat());
    const touched = plan.filter((grp) => grp.some((x) => !prev.has(x)));
    const used = plan.flat().filter((x) => !prev.has(x)).length;
    return `${used}장 내기 — ${touched.map(tlGroupText).join(", ")}`;
  };
  if (best) out.push({ id: "A", action: `play:${JSON.stringify(best)}`, label: describe(best) });
  const alt = tlPlan(g, p, "easy");
  if (alt && (!best || JSON.stringify(alt) !== JSON.stringify(best))) out.push({ id: "B", action: `play:${JSON.stringify(alt)}`, label: `${describe(alt)} (바닥은 안 건드림)` });
  out.push({ id: "C", action: "draw", label: best ? "안 내고 모아두기 (한 장 가져옴)" : "낼 게 없어서 한 장 가져오기" });
  return out;
}
// ---------- 리치 마작 ----------
// 패 id 0~135, 종류 = id >> 2 (0~8 만, 9~17 통, 18~26 삭, 27 동 28 남 29 서 30 북, 31 백 32 발 33 중).
const MJ_HONOR_NAME = ["동", "남", "서", "북", "백", "발", "중"];
const mjK = (t) => t >> 2;
const mjHonor = (k) => k >= 27;
const mjTerminal = (k) => k < 27 && (k % 9 === 0 || k % 9 === 8);
const mjYaochu = (k) => mjHonor(k) || mjTerminal(k);
const mjDragon = (k) => k >= 31;
const mjName = (k) => (k < 27 ? `${(k % 9) + 1}${"만통삭"[Math.floor(k / 9)]}` : MJ_HONOR_NAME[k - 27]);
const mjCounts = (tiles) => { const c = new Array(34).fill(0); for (const t of tiles) c[mjK(t)]++; return c; };
const mjSortTiles = (tiles) => [...tiles].sort((a, b) => a - b);
/** 도라 표시패 → 도라 종류. */
function mjDoraOf(ind) {
  const k = mjK(ind);
  if (k < 27) return k - (k % 9) + ((k % 9) + 1) % 9;
  if (k <= 30) return 27 + ((k - 27 + 1) % 4);
  return 31 + ((k - 31 + 1) % 3);
}

// ---- 샹텐(완성까지 남은 수) ----
const mjShanCache = new Map();
function mjShantenStd(c, called) {
  const key = c.join("") + called;
  const hit = mjShanCache.get(key);
  if (hit !== undefined) return hit;
  let best = 8;
  const dfs = (i, m, t, p) => {
    while (i < 34 && !c[i]) i++;
    if (i >= 34) {
      const tt = Math.min(t, 4 - m);
      const s = 8 - 2 * m - tt - p;
      if (s < best) best = s;
      return;
    }
    if (c[i] >= 3) { c[i] -= 3; dfs(i, m + 1, t, p); c[i] += 3; }
    if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; dfs(i, m + 1, t, p); c[i]++; c[i + 1]++; c[i + 2]++; }
    if (!p && c[i] >= 2) { c[i] -= 2; dfs(i, m, t, 1); c[i] += 2; }
    if (m + t < 4) {
      if (c[i] >= 2) { c[i] -= 2; dfs(i, m, t + 1, p); c[i] += 2; }
      if (i < 27 && i % 9 <= 7 && c[i + 1]) { c[i]--; c[i + 1]--; dfs(i, m, t + 1, p); c[i]++; c[i + 1]++; }
      if (i < 27 && i % 9 <= 6 && c[i + 2]) { c[i]--; c[i + 2]--; dfs(i, m, t + 1, p); c[i]++; c[i + 2]++; }
    }
    c[i]--; dfs(i, m, t, p); c[i]++;
  };
  dfs(0, called, 0, 0);
  if (mjShanCache.size > 200000) mjShanCache.clear();
  mjShanCache.set(key, best);
  return best;
}
function mjShantenChiitoi(c) {
  let pairs = 0, kinds = 0;
  for (const v of c) { if (v) kinds++; if (v >= 2) pairs++; }
  return 6 - pairs + Math.max(0, 7 - kinds);
}
function mjShantenKokushi(c) {
  let kinds = 0, pair = 0;
  for (let k = 0; k < 34; k++) if (mjYaochu(k) && c[k]) { kinds++; if (c[k] >= 2) pair = 1; }
  return 13 - kinds - pair;
}
function mjShanten(c, called) {
  let s = mjShantenStd(c, called);
  if (!called) s = Math.min(s, mjShantenChiitoi(c), mjShantenKokushi(c));
  return s;
}
/** 13장(+울음) 손패의 대기 종류들. */
function mjWaits(c, called) {
  const out = [];
  for (let k = 0; k < 34; k++) {
    if (c[k] >= 4) continue;
    c[k]++;
    if (mjShanten(c, called) === -1) out.push(k);
    c[k]--;
  }
  return out;
}

// ---- 화료형 분해(머리 + 몸통) ----
function mjDecompose(c) {
  const res = [];
  const sets = [];
  const rec = (i, pair) => {
    while (i < 34 && !c[i]) i++;
    if (i >= 34) { res.push({ pair, sets: sets.map((x) => ({ ...x })) }); return; }
    if (c[i] >= 3) { c[i] -= 3; sets.push({ type: "trip", k: i }); rec(i, pair); sets.pop(); c[i] += 3; }
    if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) {
      c[i]--; c[i + 1]--; c[i + 2]--; sets.push({ type: "seq", k: i }); rec(i, pair); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
    }
  };
  for (let k = 0; k < 34; k++) {
    if (c[k] < 2) continue;
    c[k] -= 2;
    rec(0, k);
    c[k] += 2;
  }
  return res;
}

// ---- 역·부·점수 ----
// ctx: { hand (패 id, 화료패 포함), melds [{type: pon|chi|kan|ankan, k, tiles}], win (종류), tsumo, riichi, ippatsu,
//        last (해저·하저), rinshan, seatWind, roundWind, doraKinds[], uraKinds[], dealer }
function mjEvaluate(ctx) {
  const c = mjCounts(ctx.hand);
  const menzen = ctx.melds.every((m) => m.type === "ankan");
  const meldSets = ctx.melds.map((m) => ({ type: m.type === "chi" ? "seq" : m.type === "pon" ? "trip" : "kan", k: m.k, open: m.type !== "ankan", called: true }));
  const allTiles = [...ctx.hand, ...ctx.melds.flatMap((m) => m.tiles)];
  const allK = allTiles.map(mjK);
  const doraHan = allK.reduce((s2, k) => s2 + ctx.doraKinds.filter((d) => d === k).length, 0);
  const uraHan = ctx.riichi ? allK.reduce((s2, k) => s2 + ctx.uraKinds.filter((d) => d === k).length, 0) : 0;
  const candidates = [];
  const situ = []; // 상황 역(모양과 무관)
  if (ctx.riichi) situ.push(["리치", 1]);
  if (ctx.riichi && ctx.ippatsu) situ.push(["일발", 1]);
  if (menzen && ctx.tsumo) situ.push(["멘젠쯔모", 1]);
  if (ctx.last) situ.push([ctx.tsumo ? "해저로월" : "하저로어", 1]);
  if (ctx.rinshan && ctx.tsumo) situ.push(["영상개화", 1]);
  const colorYaku = (kinds) => {
    const suits = new Set(kinds.filter((k) => k < 27).map((k) => Math.floor(k / 9)));
    const honors = kinds.some(mjHonor);
    if (suits.size === 1 && !honors) return ["청일색", menzen ? 6 : 5];
    if (suits.size === 1 && honors) return ["혼일색", menzen ? 3 : 2];
    return null;
  };
  // 국사무쌍
  if (!ctx.melds.length && mjShantenKokushi(c) === -1) {
    candidates.push({ yaku: [["국사무쌍", 13]], yakuman: 1, fu: 0 });
  }
  // 치또이츠
  if (!ctx.melds.length && c.filter((v) => v === 2).length === 7) {
    const kinds = allK;
    const y = [...situ, ["치또이츠", 2]];
    if (kinds.every((k) => !mjYaochu(k))) y.push(["탕야오", 1]);
    if (kinds.every(mjYaochu)) y.push(["혼노두", 2]);
    const col = colorYaku(kinds);
    if (col) y.push(col);
    if (kinds.every(mjHonor)) candidates.push({ yaku: [["자일색", 13]], yakuman: 1, fu: 25 });
    else candidates.push({ yaku: y, fu: 25 });
  }
  // 일반형
  for (const d of mjDecompose(c)) {
    const baseSets = d.sets.map((x) => ({ ...x, open: false }));
    // 화료패가 들어간 자리마다 대기 모양을 따로 본다
    const waits = [];
    if (d.pair === ctx.win) waits.push({ idx: -1, wait: "tanki" });
    baseSets.forEach((st, idx) => {
      if (st.type === "trip" && st.k === ctx.win) waits.push({ idx, wait: "shanpon" });
      if (st.type === "seq" && ctx.win >= st.k && ctx.win <= st.k + 2) {
        const pos = ctx.win - st.k;
        const w = pos === 1 ? "kanchan" : pos === 0 ? (st.k % 9 === 6 ? "penchan" : "ryanmen") : (st.k % 9 === 0 ? "penchan" : "ryanmen");
        waits.push({ idx, wait: w });
      }
    });
    for (const wt of waits) {
      const sets = [...baseSets.map((x, i) => ({ ...x, open: x.type === "trip" && i === wt.idx && !ctx.tsumo })), ...meldSets];
      const yaku = [...situ];
      let yakuman = 0;
      const ym = [];
      const trips = sets.filter((x) => x.type !== "seq");
      const seqs = sets.filter((x) => x.type === "seq");
      const concealedTrips = trips.filter((x) => !x.open).length;
      const isYakuhai = (k) => mjDragon(k) || k === ctx.seatWind || k === ctx.roundWind;
      const dragonTrips = trips.filter((x) => mjDragon(x.k)).length;
      if (concealedTrips === 4) ym.push(["스안커", 13]);
      if (dragonTrips === 3) ym.push(["대삼원", 13]);
      if (allK.every(mjHonor)) ym.push(["자일색", 13]);
      if (allK.every(mjTerminal)) ym.push(["청노두", 13]);
      if (ym.length) { candidates.push({ yaku: ym, yakuman: ym.length, fu: 0 }); continue; }
      if (allK.every((k) => !mjYaochu(k))) yaku.push(["탕야오", 1]);
      const pinfu = menzen && !trips.length && !isYakuhai(d.pair) && wt.wait === "ryanmen";
      if (pinfu) yaku.push(["핑후", 1]);
      if (menzen) {
        const seqKeys = seqs.map((x) => x.k).sort((a, b) => a - b);
        let dup = 0;
        for (let i = 0; i + 1 < seqKeys.length; i++) if (seqKeys[i] === seqKeys[i + 1]) { dup++; i++; }
        if (dup === 2) yaku.push(["량페코", 3]);
        else if (dup === 1) yaku.push(["이페코", 1]);
      }
      for (const t of trips) {
        if (mjDragon(t.k)) yaku.push([`역패 ${MJ_HONOR_NAME[t.k - 27]}`, 1]);
        if (t.k === ctx.seatWind) yaku.push([`자풍 ${MJ_HONOR_NAME[t.k - 27]}`, 1]);
        if (t.k === ctx.roundWind) yaku.push([`장풍 ${MJ_HONOR_NAME[t.k - 27]}`, 1]);
      }
      for (let n = 0; n < 7; n++) if ([0, 9, 18].every((s0) => seqs.some((x) => x.k === s0 + n))) { yaku.push(["삼색동순", menzen ? 2 : 1]); break; }
      for (const s0 of [0, 9, 18]) if ([0, 3, 6].every((o) => seqs.some((x) => x.k === s0 + o))) { yaku.push(["일기통관", menzen ? 2 : 1]); break; }
      const setYaochu = (x) => (x.type === "seq" ? mjTerminal(x.k) || mjTerminal(x.k + 2) : mjYaochu(x.k));
      if (seqs.length && sets.every(setYaochu) && mjYaochu(d.pair)) {
        const honors = sets.some((x) => x.type !== "seq" && mjHonor(x.k)) || mjHonor(d.pair);
        yaku.push(honors ? ["찬타", menzen ? 2 : 1] : ["준찬타", menzen ? 3 : 2]);
      }
      if (trips.length === 4) yaku.push(["또이또이", 2]);
      if (concealedTrips === 3) yaku.push(["산안커", 2]);
      if (dragonTrips === 2 && mjDragon(d.pair)) yaku.push(["소삼원", 2]);
      if (allK.every(mjYaochu)) yaku.push(["혼노두", 2]);
      const col = colorYaku(allK);
      if (col) yaku.push(col);
      // 부
      let fu;
      if (pinfu && ctx.tsumo) fu = 20;
      else if (pinfu) fu = 30;
      else {
        fu = 20 + (menzen && !ctx.tsumo ? 10 : 0) + (ctx.tsumo ? 2 : 0);
        for (const t of trips) {
          let v = mjYaochu(t.k) ? 4 : 2;
          if (!t.open) v *= 2;
          if (t.type === "kan") v *= 4;
          fu += v;
        }
        if (mjDragon(d.pair)) fu += 2;
        if (d.pair === ctx.seatWind) fu += 2;
        if (d.pair === ctx.roundWind) fu += 2;
        if (["kanchan", "penchan", "tanki"].includes(wt.wait)) fu += 2;
        fu = Math.ceil(fu / 10) * 10;
        if (!menzen && fu === 20) fu = 30;
      }
      candidates.push({ yaku, fu });
    }
  }
  // 역이 하나라도 있는 것 중 점수가 가장 큰 것
  let best = null;
  for (const cand of candidates) {
    const han = cand.yakuman ? 0 : cand.yaku.reduce((s2, [, h]) => s2 + h, 0);
    if (!cand.yakuman && han === 0) continue;
    const total = cand.yakuman ? 0 : han + doraHan + uraHan;
    const base = cand.yakuman ? 8000 * cand.yakuman : mjBasePoints(total, cand.fu);
    if (!best || base > best.base || (base === best.base && total > best.han)) {
      const yaku = [...cand.yaku];
      if (!cand.yakuman && doraHan) yaku.push(["도라", doraHan]);
      if (!cand.yakuman && uraHan) yaku.push(["우라도라", uraHan]);
      best = { yaku, han: total, fu: cand.fu, yakuman: cand.yakuman ?? 0, base };
    }
  }
  return best;
}
function mjBasePoints(han, fu) {
  if (han >= 13) return 8000;
  if (han >= 11) return 6000;
  if (han >= 8) return 4000;
  if (han >= 6) return 3000;
  if (han >= 5) return 2000;
  return Math.min(2000, fu * 2 ** (han + 2));
}
const mjUp100 = (x) => Math.ceil(x / 100) * 100;
function mjLimitName(r) {
  if (r.yakuman) return r.yakuman > 1 ? `${r.yakuman}배 역만` : "역만";
  if (r.base >= 8000) return "헤아림 역만";
  if (r.base >= 6000) return "삼배만";
  if (r.base >= 4000) return "배만";
  if (r.base >= 3000) return "하네만";
  if (r.base >= 2000) return "만관";
  return "";
}

// ---- 진행 ----
function mjCreate(n, opts = {}) {
  const g = {
    kind: "mahjong", n: 4, length: opts.length === "single" ? "single" : "east", scores: [25000, 25000, 25000, 25000],
    roundWind: 27, handNo: 0, dealer: Math.floor(Math.random() * 4), honba: 0, kyotaku: 0,
    over: null, feed: [], moves: 0, teams: opts.teams ?? null, hands: 0,
  };
  mjDeal(g);
  return g;
}
function mjDeal(g) {
  const wall = shuffle(Array.from({ length: 136 }, (_, i) => i));
  g.dead = wall.splice(0, 14);
  g.hand = [0, 1, 2, 3].map(() => mjSortTiles(wall.splice(0, 13)));
  g.wall = wall;
  g.melds = [[], [], [], []];
  g.discards = [[], [], [], []];
  g.riichi = [-1, -1, -1, -1];
  g.ippatsu = [false, false, false, false];
  g.furiten = [false, false, false, false]; // 놓친 론(다음 내 버림까지), 리치 중이면 끝까지
  g.kans = 0;
  g.doraInd = [g.dead[4]];
  g.turn = g.dealer;
  g.phase = "act";
  g.afterCall = false;
  g.rinshan = false;
  g.claim = null;
  g.result = null;
  g.hands++;
  mjDraw(g, g.dealer);
}
const mjSeatWind = (g, s) => 27 + ((s - g.dealer + 4) % 4);
function mjDraw(g, s, fromDead = false) {
  const t = fromDead ? g.dead[g.kans - 1 < 4 ? g.kans - 1 : 0] : g.wall.pop();
  if (fromDead) g.wall.shift(); // 죽은 패산을 14장으로 유지(해저가 한 장 당겨진다)
  g.hand[s].push(t);
  g.drawn = t;
  g.turn = s;
  g.phase = "act";
  g.rinshan = fromDead;
}
const mjCalled = (g, s) => g.melds[s].length;
function mjCtx(g, s, winTile, tsumo) {
  const hand = tsumo ? [...g.hand[s]] : [...g.hand[s], winTile];
  const indK = g.doraInd.map(mjDoraOf);
  const ura = g.doraInd.map((_, i) => mjDoraOf(g.dead[5 + i * 2]));
  return {
    hand, melds: g.melds[s], win: mjK(winTile), tsumo, riichi: g.riichi[s] >= 0, ippatsu: g.ippatsu[s],
    last: !g.wall.length, rinshan: tsumo && g.rinshan, seatWind: mjSeatWind(g, s), roundWind: g.roundWind,
    doraKinds: indK, uraKinds: ura, dealer: s === g.dealer,
  };
}
function mjCanTsumo(g, s) {
  if (g.afterCall || g.phase !== "act" || g.turn !== s) return null;
  if (mjShanten(mjCounts(g.hand[s]), mjCalled(g, s)) !== -1) return null;
  return mjEvaluate(mjCtx(g, s, g.drawn, true));
}
function mjFuriten(g, s) {
  if (g.furiten[s]) return true;
  const waits = mjWaits(mjCounts(g.hand[s]), mjCalled(g, s));
  return g.discards[s].some((d) => waits.includes(mjK(d.t)));
}
function mjCanRon(g, s, t) {
  const c = mjCounts(g.hand[s]);
  c[mjK(t)]++;
  if (mjShanten(c, mjCalled(g, s)) !== -1) return null;
  if (mjFuriten(g, s)) return null;
  return mjEvaluate(mjCtx(g, s, t, false));
}
/** 리치 가능한 버림패(버린 뒤 텐파이). */
function mjRiichiTiles(g, s) {
  if (g.afterCall || g.riichi[s] >= 0 || mjCalled(g, s) && g.melds[s].some((m) => m.type !== "ankan")) return [];
  if (g.scores[s] < 1000 || g.wall.length < 4) return [];
  const out = [];
  const seen = new Set();
  for (const t of g.hand[s]) {
    if (seen.has(mjK(t))) continue;
    seen.add(mjK(t));
    const c = mjCounts(g.hand[s].filter((x) => x !== t));
    if (mjShanten(c, mjCalled(g, s)) === 0) out.push(t);
  }
  return out;
}
function mjLegal(g, p) {
  if (g.over) return [];
  if (g.phase === "result") return p === 0 ? [{ id: "next", label: "다음 국" }] : [];
  if (g.phase === "claim") return g.claim?.seat === p ? g.claim.options : [];
  if (g.phase !== "act" || g.turn !== p) return [];
  const acts = [];
  if (mjCanTsumo(g, p)) acts.push({ id: "tsumo", label: "쯔모" });
  const hand = g.hand[p];
  if (g.riichi[p] >= 0) {
    acts.push({ id: `discard:${g.drawn}`, label: `${mjName(mjK(g.drawn))} 버리기` });
    return acts;
  }
  for (const t of mjRiichiTiles(g, p)) acts.push({ id: `riichi:${t}`, label: `${mjName(mjK(t))} 버리고 리치` });
  if (!g.afterCall && g.wall.length && g.kans < 4) {
    const c = mjCounts(hand);
    for (let k = 0; k < 34; k++) if (c[k] === 4) acts.push({ id: `ankan:${k}`, label: `${mjName(k)} 안깡` });
    for (const m of g.melds[p]) if (m.type === "pon" && c[m.k]) acts.push({ id: `kakan:${m.k}`, label: `${mjName(m.k)} 가깡` });
  }
  for (const t of hand) acts.push({ id: `discard:${t}`, label: `${mjName(mjK(t))} 버리기` });
  return acts;
}
/** 남이 버린 패에 대해 p가 할 수 있는 것. */
function mjClaimOptions(g, p, from, t) {
  if (p === from) return [];
  const opts = [];
  const k = mjK(t);
  if (mjCanRon(g, p, t)) opts.push({ id: "ron", label: "론" });
  if (g.riichi[p] < 0 && g.wall.length) {
    const have = g.hand[p].filter((x) => mjK(x) === k);
    if (have.length >= 2) opts.push({ id: "pon", label: `${mjName(k)} 퐁` });
    if (have.length >= 3 && g.kans < 4) opts.push({ id: "kan", label: `${mjName(k)} 깡` });
    if (p === (from + 1) % 4 && k < 27) {
      const has = (x) => x >= 0 && x < 27 && Math.floor(x / 9) === Math.floor(k / 9) && g.hand[p].some((y) => mjK(y) === x);
      for (const [a, b] of [[k - 2, k - 1], [k - 1, k + 1], [k + 1, k + 2]]) {
        if (has(a) && has(b)) opts.push({ id: `chi:${a}:${b}`, label: `치 (${mjName(a)}·${mjName(b)})` });
      }
    }
  }
  if (opts.length) opts.push({ id: "pass", label: "패스" });
  return opts;
}
function mjBreakIppatsu(g) { g.ippatsu = [false, false, false, false]; }
function mjApply(g, p, id, names, difficulty = "normal") {
  g.moves++;
  const ev = [];
  if (id === "next") { mjNext(g, ev, names); return ev; }
  if (g.phase === "claim") { mjResolveClaims(g, id, ev, names, difficulty); return ev; }
  if (id === "tsumo") { mjWin(g, p, null, g.drawn, ev, names); return ev; }
  const [verb, arg] = String(id).split(":");
  if (verb === "ankan" || verb === "kakan") {
    const k = Number(arg);
    if (verb === "ankan") {
      const tiles = g.hand[p].filter((x) => mjK(x) === k);
      g.hand[p] = g.hand[p].filter((x) => mjK(x) !== k);
      g.melds[p].push({ type: "ankan", k, tiles });
    } else {
      const t = g.hand[p].find((x) => mjK(x) === k);
      g.hand[p].splice(g.hand[p].indexOf(t), 1);
      const m = g.melds[p].find((x) => x.type === "pon" && x.k === k);
      m.type = "kan";
      m.tiles.push(t);
    }
    g.kans++;
    g.doraInd.push(g.dead[4 + g.kans * 2]);
    mjBreakIppatsu(g);
    ev.push({ text: `${names[p]} ${mjName(k)} ${verb === "ankan" ? "안깡" : "가깡"}` });
    mjDraw(g, p, true);
    return ev;
  }
  // 버리기(리치 포함)
  const t = Number(arg);
  const riichi = verb === "riichi";
  g.hand[p].splice(g.hand[p].indexOf(t), 1);
  g.hand[p] = mjSortTiles(g.hand[p]);
  if (g.ippatsu[p] && g.riichi[p] >= 0) g.ippatsu[p] = false; // 리치 후 자기 다음 버림이면 일발 끝
  if (g.riichi[p] < 0) g.furiten[p] = false; // 놓친 론의 후리텐은 내 버림에서 풀린다(리치 중이면 계속)
  if (riichi) {
    g.riichi[p] = g.discards[p].length;
    g.scores[p] -= 1000;
    g.kyotaku++;
    g.ippatsu[p] = true;
    const e = { text: `${names[p]} 리치! (${mjName(mjK(t))})` };
    if (p > 0) e.react = { seat: p, task: "방금 리치를 걸었다(이제 패를 바꿀 수 없고, 완성만 기다린다). 한마디 해라." };
    ev.push(e);
  }
  g.discards[p].push({ t, riichi, called: false });
  g.afterCall = false;
  g.rinshan = false;
  // 다른 사람의 론·퐁·깡·치
  const options = [0, 1, 2, 3].map((q) => mjClaimOptions(g, q, p, t));
  g.claim = { from: p, t, options: options[0], seat: 0, ai: {} };
  for (let q = 1; q < 4; q++) if (options[q].length) g.claim.ai[q] = mjAiClaim(g, q, options[q], t, difficulty);
  if (options[0].length) { g.phase = "claim"; return ev; }
  mjResolveClaims(g, null, ev, names, difficulty);
  return ev;
}
function mjResolveClaims(g, userChoice, ev, names) {
  const { from, t } = g.claim;
  const choice = { ...g.claim.ai };
  if (userChoice) choice[0] = userChoice;
  // 론을 놓친 사람은 후리텐
  for (let q = 0; q < 4; q++) {
    if (q === from) continue;
    const could = (q === 0 ? g.claim.options : mjClaimOptions(g, q, from, t)).some((o) => o.id === "ron");
    if (could && choice[q] !== "ron") g.furiten[q] = true;
  }
  g.claim = null;
  g.phase = "act";
  const order = [1, 2, 3].map((i) => (from + i) % 4);
  const ron = order.find((q) => choice[q] === "ron");
  if (ron !== undefined) { mjWin(g, ron, from, t, ev, names); return; }
  const pk = order.find((q) => choice[q] === "pon" || choice[q] === "kan");
  const ch = order.find((q) => String(choice[q] ?? "").startsWith("chi:"));
  const caller = pk ?? ch;
  if (caller !== undefined) {
    const k = mjK(t);
    const verb = String(choice[caller]);
    let tiles;
    let type;
    if (verb === "pon" || verb === "kan") {
      const need = verb === "pon" ? 2 : 3;
      tiles = g.hand[caller].filter((x) => mjK(x) === k).slice(0, need);
      type = verb;
    } else {
      const [, a, b] = verb.split(":").map(Number);
      tiles = [g.hand[caller].find((x) => mjK(x) === a), g.hand[caller].find((x) => mjK(x) === b)];
      type = "chi";
    }
    g.hand[caller] = g.hand[caller].filter((x) => !tiles.includes(x));
    const all = [...tiles, t];
    g.melds[caller].push({ type, k: type === "chi" ? Math.min(...all.map(mjK)) : k, tiles: all, from });
    g.discards[from].at(-1).called = true;
    mjBreakIppatsu(g);
    ev.push({ text: `${names[caller]} ${type === "chi" ? "치" : type === "pon" ? "퐁" : "깡"} (${mjName(k)})` });
    if (type === "kan") {
      g.kans++;
      g.doraInd.push(g.dead[4 + g.kans * 2]);
      mjDraw(g, caller, true);
    } else {
      g.turn = caller;
      g.phase = "act";
      g.afterCall = true;
      g.drawn = null;
    }
    return;
  }
  if (!g.wall.length) { mjRyuukyoku(g, ev, names); return; }
  mjDraw(g, (from + 1) % 4);
}
function mjPay(g, winner, from, r, ev, names) {
  const dealerWin = winner === g.dealer;
  const delta = [0, 0, 0, 0];
  if (from !== null) {
    const pts = mjUp100(r.base * (dealerWin ? 6 : 4)) + g.honba * 300;
    delta[from] -= pts;
    delta[winner] += pts;
  } else {
    for (let q = 0; q < 4; q++) {
      if (q === winner) continue;
      const pts = mjUp100(r.base * (dealerWin || q === g.dealer ? 2 : 1)) + g.honba * 100;
      delta[q] -= pts;
      delta[winner] += pts;
    }
  }
  delta[winner] += g.kyotaku * 1000;
  g.kyotaku = 0;
  for (let q = 0; q < 4; q++) g.scores[q] += delta[q];
  return delta;
}
function mjWin(g, winner, from, t, ev, names) {
  const r = mjEvaluate(mjCtx(g, winner, t, from === null));
  const delta = mjPay(g, winner, from, r, ev, names);
  const handTiles = from === null ? [...g.hand[winner]] : [...g.hand[winner], t];
  g.result = {
    type: from === null ? "tsumo" : "ron", winner, from, tile: t, yaku: r.yaku, han: r.han, fu: r.fu, yakuman: r.yakuman,
    limit: mjLimitName(r), points: delta[winner], delta, hand: mjSortTiles(handTiles.filter((x) => x !== t)), melds: g.melds[winner],
    doraInd: [...g.doraInd], uraInd: g.riichi[winner] >= 0 ? g.doraInd.map((_, i) => g.dead[5 + i * 2]) : [],
  };
  g.phase = "result";
  g.lastWinnerDealer = winner === g.dealer;
  const what = `${r.yakuman ? mjLimitName(r) : `${r.han}판 ${r.fu}부${mjLimitName(r) ? ` ${mjLimitName(r)}` : ""}`} ${delta[winner]}점`;
  const e = { text: from === null ? `${names[winner]} 쯔모! ${what}` : `${names[winner]} 론! ${names[from]}에게서 ${what}` };
  if (winner > 0) e.react = { seat: winner, task: `방금 ${from === null ? "쯔모" : `${names[from]}에게 론`}으로 화료했다(${r.yaku.map(([y]) => y).join(", ")} · ${what}). 한마디 해라.` };
  else if (from !== null && from > 0) e.react = { seat: from, task: `방금 ${names[winner]}에게 론을 당해 ${-delta[from]}점을 잃었다. 반응해라.` };
  ev.push(e);
}
function mjRyuukyoku(g, ev, names) {
  const tenpai = [0, 1, 2, 3].filter((q) => mjShanten(mjCounts(g.hand[q]), mjCalled(g, q)) === 0);
  const delta = [0, 0, 0, 0];
  if (tenpai.length && tenpai.length < 4) {
    for (let q = 0; q < 4; q++) delta[q] = tenpai.includes(q) ? 3000 / tenpai.length : -3000 / (4 - tenpai.length);
  }
  for (let q = 0; q < 4; q++) g.scores[q] += delta[q];
  g.result = { type: "draw", tenpai, delta, doraInd: [...g.doraInd], uraInd: [] };
  g.phase = "result";
  g.lastWinnerDealer = tenpai.includes(g.dealer);
  ev.push({ text: `유국 — 텐파이: ${tenpai.length ? tenpai.map((q) => names[q]).join(", ") : "없음"}` });
}
function mjNext(g, ev) {
  const res = g.result;
  const renchan = g.lastWinnerDealer;
  if (renchan || res.type === "draw") g.honba++;
  else g.honba = 0;
  if (!renchan) { g.dealer = (g.dealer + 1) % 4; g.handNo++; }
  const busted = g.scores.some((x) => x < 0);
  if (g.length === "single" || busted || g.handNo >= 4) {
    const side = (i) => (g.teams ? g.teams[i] : i);
    const sideScore = (i) => g.scores.reduce((s2, x, j) => s2 + (side(j) === side(i) ? x : 0), 0);
    const top = Math.max(...[0, 1, 2, 3].map(sideScore));
    const winners = [0, 1, 2, 3].filter((i) => sideScore(i) === top);
    g.over = { winners, losers: [0, 1, 2, 3].filter((i) => !winners.includes(i)), scores: [...g.scores] };
    g.phase = "over";
    ev.push({ text: `대국 종료 — ${g.scores.join(" / ")}` });
    return;
  }
  ev.push({ text: `동 ${g.handNo + 1}국 ${g.honba}본장` });
  mjDeal(g);
}

// ---- AI ----
function mjVisible(g, s) {
  const seen = new Array(34).fill(0);
  for (const t of g.hand[s]) seen[mjK(t)]++;
  for (let q = 0; q < 4; q++) {
    for (const d of g.discards[q]) seen[mjK(d.t)]++;
    for (const m of g.melds[q]) for (const t of m.tiles) seen[mjK(t)]++;
  }
  for (const t of g.doraInd) seen[mjK(t)]++;
  return seen;
}
/** 버렸을 때 샹텐과 유효패 수(높을수록 좋음). */
function mjDiscardScores(g, s) {
  const called = mjCalled(g, s);
  const seen = mjVisible(g, s);
  const out = [];
  const done = new Set();
  for (const t of g.hand[s]) {
    const k = mjK(t);
    if (done.has(k)) continue;
    done.add(k);
    const c = mjCounts(g.hand[s].filter((x) => x !== t));
    const sh = mjShanten(c, called);
    let ukeire = 0;
    if (sh <= 3) {
      for (let j = 0; j < 34; j++) {
        if (c[j] >= 4 || seen[j] >= 4) continue;
        c[j]++;
        if (mjShanten(c, called) < sh) ukeire += 4 - seen[j];
        c[j]--;
      }
    }
    // 같은 조건이면 고립된 자패·끝패를 먼저 버린다
    const isolated = mjHonor(k) ? (c[k] === 0 ? 3 : 0) : mjTerminal(k) ? 1 : 0;
    out.push({ t, k, sh, ukeire, tie: isolated + (mjDragon(k) || k === mjSeatWind(g, s) || k === g.roundWind ? -1 : 0) });
  }
  return out.sort((a, b) => a.sh - b.sh || b.ukeire - a.ukeire || b.tie - a.tie);
}
/** 리치한 상대에 대한 위험도(낮을수록 안전). */
function mjDanger(g, s, k) {
  let worst = 0;
  for (let q = 0; q < 4; q++) {
    if (q === s || g.riichi[q] < 0) continue;
    const gen = g.discards[q].some((d) => mjK(d.t) === k);
    if (gen) continue;
    let d = mjHonor(k) ? 2 : mjTerminal(k) ? 3 : 6;
    if (!mjHonor(k)) {
      const n = k % 9;
      const suji = [n - 3, n + 3].filter((x) => x >= 0 && x <= 8).map((x) => k - n + x);
      if (suji.some((x) => g.discards[q].some((dd) => mjK(dd.t) === x))) d -= 3;
    }
    worst = Math.max(worst, d);
  }
  return worst;
}
function mjBestDiscard(g, s, difficulty) {
  if (g.riichi[s] >= 0) return `discard:${g.drawn}`;
  const ranked = mjDiscardScores(g, s);
  const threat = g.riichi.some((r, q) => r >= 0 && q !== s);
  if (threat && difficulty !== "easy" && ranked[0].sh >= (difficulty === "hard" ? 1 : 2)) {
    const safest = [...ranked].sort((a, b) => mjDanger(g, s, a.k) - mjDanger(g, s, b.k) || a.sh - b.sh)[0];
    return `discard:${safest.t}`;
  }
  if (difficulty === "easy" && Math.random() < 0.35) return `discard:${pick1(ranked.slice(0, 4)).t}`;
  return `discard:${ranked[0].t}`;
}
function mjBest(g, p, difficulty) {
  if (g.phase !== "act" || g.turn !== p) return "pass";
  if (mjCanTsumo(g, p)) return "tsumo";
  const riichiTiles = mjRiichiTiles(g, p);
  if (riichiTiles.length && (difficulty !== "easy" || Math.random() < 0.7)) {
    const best = mjDiscardScores(g, p).filter((x) => riichiTiles.includes(x.t)).sort((a, b) => b.ukeire - a.ukeire)[0];
    if (best) return `riichi:${best.t}`;
  }
  return mjBestDiscard(g, p, difficulty);
}
/** 울었을 때 역이 생길 수 있나(역패 또는 탕야오). */
function mjOpenYakuOk(g, q, k, extraKinds) {
  const isYakuhai = (x) => mjDragon(x) || x === mjSeatWind(g, q) || x === g.roundWind;
  if (isYakuhai(k)) return true;
  if (g.melds[q].some((m) => m.type !== "chi" && isYakuhai(m.k))) return true;
  const kinds = [...g.hand[q].map(mjK), ...g.melds[q].flatMap((m) => m.tiles.map(mjK)), ...extraKinds];
  return kinds.every((x) => !mjYaochu(x));
}
function mjAiClaim(g, q, options, t, difficulty) {
  if (options.some((o) => o.id === "ron")) return "ron";
  if (difficulty === "easy" && Math.random() < 0.5) return "pass";
  const k = mjK(t);
  const called = mjCalled(g, q);
  const before = mjShanten(mjCounts(g.hand[q]), called);
  for (const o of options) {
    if (o.id === "pon") {
      const c = mjCounts(g.hand[q]);
      c[k] -= 2;
      const after = mjShanten(c, called + 1) ; // 퐁 뒤에 한 장 버리므로 대략 비교
      if (mjOpenYakuOk(g, q, k, [k]) && after < before) return "pon";
    }
    if (o.id.startsWith("chi:")) {
      const [, a, b] = o.id.split(":").map(Number);
      const c = mjCounts(g.hand[q]);
      c[a]--; c[b]--;
      const after = mjShanten(c, called + 1);
      if (mjOpenYakuOk(g, q, k, [a, b, k]) && after < before && before >= 1) return o.id;
    }
  }
  return "pass";
}
/** 캐릭터가 직접 고를 때: 리치를 걸지(A) 조용히 기다릴지(B). */
function mjOptions(g, p, difficulty) {
  const riichiTiles = mjRiichiTiles(g, p);
  if (!riichiTiles.length || mjCanTsumo(g, p)) return [{ id: "A", action: mjBest(g, p, difficulty), label: "최선의 수" }];
  const best = mjDiscardScores(g, p).filter((x) => riichiTiles.includes(x.t)).sort((a, b) => b.ukeire - a.ukeire)[0];
  const waits = mjWaits(mjCounts(g.hand[p].filter((x) => x !== best.t)), mjCalled(g, p)).map(mjName).join("·");
  return [
    { id: "A", action: `riichi:${best.t}`, label: `${mjName(best.k)} 버리고 리치 (대기 ${waits}) — 1000점 걸고 점수·우라도라 노림, 패는 못 바꿈` },
    { id: "B", action: `discard:${best.t}`, label: `${mjName(best.k)} 버리고 조용히 기다리기(다마) — 들키지 않고 기다림` },
  ];
}
// == ENGINE END ==

// ---------- 게임 모듈 ----------
// current(g): 둘 차례인 자리(0 = 사용자), 끝났으면 -1. 자리 0은 언제나 사용자다.
const GOMOKU = {
  id: "gomoku", name: "오목", maxOpp: 1, teams: false, delay: 250,
  rules: "오목 — 15×15 판, 가로·세로·대각선으로 5개 이상 먼저 잇는 쪽이 승리",
  create: (n, o) => newGomoku(o.userColor ?? 1),
  current: (g) => (g.winner ? -1 : g.turn === g.user ? 0 : 1),
  moveCount: (g) => g.moves.length,
  result: (g) => (g.winner === 3 ? { draw: true, winners: [], losers: [] }
    : g.winner === g.user ? { winners: [0], losers: [1] } : { winners: [1], losers: [0] }),
  isLegal: (g, p, id) => { const i = parseCoord(id); return i >= 0 && !g.board[i]; },
  thinkable: () => true,
  candidates: (g, p, d) => gomokuCandidates(g, 3 - g.user, d).map((c) => ({ id: coord(c.i), label: c.label })),
  best: (g, p, d) => coord(gomokuCandidates(g, 3 - g.user, d)[0].i),
  apply(g, p, id, names, d) {
    const label = p > 0 ? gomokuCandidates(g, 3 - g.user, "normal").find((c) => coord(c.i) === id)?.label : null;
    playGomoku(g, parseCoord(id));
    const ev = { text: `${names[p]} ${id}` };
    if (p > 0 && label && /이기는|공격: 4목|필수 방어/.test(label) && Math.random() < 0.6) ev.react = { seat: p, task: `방금 ${id}에 뒀다(${label}). 한마디 해라.` };
    return [ev];
  },
  publicText(g, names) {
    const last = g.moves.length ? `${g.board[g.moves.at(-1)] === g.user ? names[0] : names[1]} ${coord(g.moves.at(-1))}` : "없음";
    return [`${names[1]}: ${COLOR_NAME[3 - g.user]} / ${names[0]}: ${COLOR_NAME[g.user]}`, gomokuBoardText(g), `둔 수: ${g.moves.length}개 · 마지막 수: ${last}`].join("\n");
  },
  privateText: () => "",
  endText: (r, names) => (r.draw ? "무승부!" : `${names[r.winners[0]]} 승리!`),
};

const OLDMAID = {
  id: "oldmaid", name: "조커뽑기", maxOpp: 3, teams: true, delay: 900,
  rules: "조커뽑기 — 카드 53장(조커 1장). 같은 숫자 두 장은 버린다. 차례가 되면 다음 사람의 카드 한 장을 몰래 뽑는다. 마지막에 조커를 든 사람이 진다",
  teamRule: "조커를 든 사람의 팀이 진다",
  create: (n, o) => omCreate(n, { teams: o.teams }),
  current: (g) => (g.over ? -1 : g.turn),
  moveCount: (g) => g.moves,
  result: (g) => g.over,
  isLegal: (g, p, id) => omLegal(g, p).some((a) => a.id === id),
  thinkable: () => false,
  candidates: () => [],
  best: (g, p) => `draw:${Math.floor(Math.random() * omLegal(g, p).length)}`,
  apply: (g, p, id, names) => omApply(g, p, id, names),
  userOut: (g) => !g.hands[0].length,
  publicText(g, names) {
    const lines = [`손패 수: ${names.map((n, i) => `${n} ${g.hands[i].length ? `${g.hands[i].length}장` : "탈출"}`).join(", ")}`, `버린 짝: ${g.pairs}쌍`];
    if (!g.over) lines.push(`차례: ${names[g.turn]} → ${names[omTarget(g, g.turn)]}의 카드를 뽑는다`);
    return lines.join("\n");
  },
  privateText: (g, p) => (g.hands[p].length
    ? `네 패: ${sortByRank(g.hands[p]).map((c) => (c === "XB" ? "조커" : cardLabel(c))).join(", ")}\n${g.hands[p].includes("XB") ? "너는 지금 조커를 들고 있다. 들키지 마라." : "너는 조커가 없다."}`
    : "너는 이미 탈출했다(카드 없음)."),
  endText: (r, names, teams) => {
    const x = r.losers[0];
    return teams ? `${names[x]} 조커 당첨! ${teamNames(teams[x], names, teams)} 팀 패배` : `${names[x]} 조커 당첨! 패배`;
  },
};

const ONECARD = {
  id: "onecard", name: "원카드", maxOpp: 3, teams: true, delay: 850,
  rules: "원카드 — 같은 무늬나 같은 숫자를 낸다. A·2·조커는 공격(A 3장, ♠A 5장, 2 2장, 흑백 조커 5장, 컬러 조커 7장, 누적), 공격은 공격 카드로 받아치거나 먹는다. 7 무늬 바꾸기, J 건너뛰기, Q 방향 바꾸기, K 한 번 더. 못 내면 1장 뽑기. 한 장 남으면 '원카드!'를 외쳐야 하고 안 외치면 걸려서 1장 벌칙. 20장이면 파산. 먼저 다 내면 승리",
  teamRule: "팀원 중 한 명이라도 먼저 다 내면 그 팀 승리",
  create: (n, o) => ocCreate(n, { teams: o.teams }),
  current: (g) => (g.over ? -1 : g.turn),
  moveCount: (g) => g.moves,
  result: (g) => g.over,
  isLegal: (g, p, id) => ocLegal(g, p).some((a) => a.id === id),
  thinkable: (g, p) => { const plays = ocLegal(g, p).filter((a) => a.card).length; return plays >= 2 || (plays >= 1 && g.attack > 0); },
  candidates: (g, p) => ocCandidates(g, p),
  best: (g, p, d) => ocBest(g, p, d),
  apply: (g, p, id, names, d) => ocApply(g, p, id, names, d),
  userOut: (g) => !!g.out[0],
  publicText(g, names) {
    const top = g.pile.at(-1);
    return [
      `맨 위 카드: ${cardLabel(top)}${rankOf(top) === "7" ? ` (무늬 ${SUIT_SYM[g.suit]}로 바뀜)` : ""}${g.suit === null && !g.attack ? " (아무 카드나 낼 수 있음)" : ""}`,
      g.attack ? `공격 누적 ${g.attack}장 — 차례인 사람은 공격 카드로 받아치거나 먹어야 한다` : "",
      `진행 방향: ${g.dir === 1 ? "시계" : "반시계"} · 남은 더미 ${g.deck.length}장`,
      `손패 수: ${names.map((n, i) => `${n} ${g.out[i] ? "파산" : `${g.hands[i].length}장${g.called[i] ? "(원카드)" : ""}`}`).join(", ")}`,
      g.over ? "" : `차례: ${names[g.turn]}`,
    ].filter(Boolean).join("\n");
  },
  privateText: (g, p) => (g.out[p] ? "너는 파산했다." : `네 패: ${sortCards(g.hands[p]).map(cardLabel).join(", ")}`),
  endText: (r, names, teams) => {
    const w = r.winners[0];
    return teams ? `${teamNames(teams[w], names, teams)} 팀 승리! (${names[w]})` : `${r.winners.map((i) => names[i]).join(", ")} 승리!`;
  },
};

const BASEBALL = {
  id: "baseball", name: "숫자 야구", maxOpp: 3, teams: true, delay: 1100,
  rules: "숫자 야구 — 심판이 1~9 중 서로 다른 숫자 4개를 몰래 정했다. 차례대로 같은 개수의 숫자를 던지면 S(숫자와 자리 모두 맞음), B(숫자만 맞음), OUT(하나도 없음)으로 판정한다. 모든 판정은 공개. 먼저 전부 S를 맞히면 승리",
  teamRule: "팀원 중 한 명이라도 먼저 맞히면 그 팀 승리",
  create: (n, o) => bbCreate(n, { teams: o.teams, len: 4 }),
  current: (g) => (g.over ? -1 : g.turn),
  moveCount: (g) => g.moves,
  result: (g) => g.over,
  isLegal: (g, p, id) => bbValid(id, bbLen(g)) && !g.history.some((x) => x.guess === id),
  thinkable: (g) => bbConsistent(g).length > 1,
  candidates(g, p, d) {
    const pool = bbConsistent(g);
    const first = bbBest(g, p, d);
    const rest = shuffle(pool.filter((c) => c !== first)).slice(0, 5);
    return [first, ...rest].map((c) => ({ id: c, label: `지금까지 판정과 맞는 후보 (남은 후보 ${pool.length}개)` }));
  },
  best: (g, p, d) => bbBest(g, p, d),
  apply: (g, p, id, names) => bbApply(g, p, id, names),
  publicText(g, names) {
    const len = bbLen(g);
    return [
      `숫자 개수: ${len}개 (1~9, 서로 다름)`,
      g.history.length ? `던진 기록:\n${g.history.map((x) => `- ${names[x.p]}: ${x.guess} → ${bbText(x, len)}`).join("\n")}` : "아직 아무도 던지지 않았다.",
      g.over ? `정답: ${g.secret}` : `차례: ${names[g.turn]}`,
    ].join("\n");
  },
  privateText: () => "",
  endText: (r, names, teams) => (teams
    ? `${teamNames(teams[r.winners[0]], names, teams)} 팀 승리! (${names[r.winners[0]]}가 ${r.secret} 정답)`
    : `${names[r.winners[0]]} 정답! 숫자는 ${r.secret}`),
};

function goStopModule(id, name, maxOpp, minOpp, stopAt) {
  return {
    id, name, maxOpp, minOpp, teams: false, delay: 900,
    rules: `${name} — 화투 48장. 손패를 내서 바닥의 같은 달 카드를 먹고, 더미를 한 장 뒤집어 또 맞춘다. 점수: 광(3광 3점, 비광이 끼면 2점, 4광 4점, 5광 15점), 열끗 5장부터 1점씩(고도리 5점), 띠 5장부터 1점씩(홍단·청단·초단 각 3점), 피 10장부터 1점씩(쌍피는 2장). 쪽·따닥·쓸·뻑 먹기·폭탄이면 상대 피를 뺏는다. ${stopAt}점 이상 나면 고(계속해서 점수를 더 냄, 1고 +1·2고 +2·3고부터 ×2) 또는 스톱(끝내고 이김). 흔들기·폭탄 ×2, 피박·광박·멍박 ×2. 아무도 스톱 못 하면 나가리.`,
    create: (n) => gsCreate(n),
    current: (g) => (g.over ? -1 : g.pendingGo >= 0 ? g.pendingGo : g.turn),
    moveCount: (g) => g.moves,
    result: (g) => g.over,
    isLegal: (g, p, a) => gsLegal(g, p).some((x) => x.id === a),
    thinkable: (g, p) => g.pendingGo === p,
    candidates(g, p, d) {
      const sc = hwScore(g.caps[p]).total;
      const list = [
        { id: "go", label: `고 — 계속해서 점수를 더 낸다(지금 ${sc}점, 상대가 먼저 나면 크게 잃는다)` },
        { id: "stop", label: `스톱 — 지금 ${sc}점으로 끝내고 이긴다` },
      ];
      return gsBest(g, p, d) === "stop" ? list.reverse() : list;
    },
    best: (g, p, d) => gsBest(g, p, d),
    apply: (g, p, a, names, d) => gsApply(g, p, a, names, d),
    publicText(g, names) {
      const byMonth = new Map();
      for (const c of g.table) byMonth.set(hwM(c), [...(byMonth.get(hwM(c)) ?? []), c]);
      const table = [...byMonth].sort((a, b) => a[0] - b[0]).map(([m, cs]) => `${m}월(${cs.map(hwKindLabel).join("·")})${g.ppuk[m] !== undefined ? " 뻑" : ""}`).join(", ");
      return [
        `바닥: ${table || "없음"} · 더미 ${g.deck.length}장`,
        ...names.map((nm, i) => {
          const sc = hwScore(g.caps[i]);
          return `${nm}: 손패 ${g.hands[i].length}장 · 먹은 패 광 ${sc.gw}, 열끗 ${sc.yeol}, 띠 ${sc.tti}, 피 ${sc.pi} → ${sc.total}점${g.go[i] ? ` · ${g.go[i]}고` : ""}${g.shake[i] ? ` · 흔들기/폭탄 ×${2 ** g.shake[i]}` : ""}`;
        }),
        g.over ? "" : g.pendingGo >= 0 ? `${names[g.pendingGo]}이(가) 고/스톱을 고르는 중` : `차례: ${names[g.turn]}`,
      ].filter(Boolean).join("\n");
    },
    privateText: (g, p) => `네 손패: ${g.hands[p].map(hwLabel).join(", ") || "없음"}`,
    endText: (r, names) => (r.draw ? "나가리! 아무도 스톱하지 못했다"
      : `${names[r.winners[0]]} 스톱 승리 — ${r.pays.map((x) => `${names[x.seat]} ${x.points}점${x.why.length ? `(${x.why.join("·")})` : ""}`).join(", ")}`),
  };
}
const MATGO = goStopModule("matgo", "맞고", 1, 1, 7);
const GOSTOP = goStopModule("gostop", "고스톱", 2, 2, 3);
const SEOTDA = {
  id: "seotda", name: "섯다", maxOpp: 3, teams: false, delay: 1200,
  rules: "섯다 — 1~10월 화투 20장. 기본금 2칩을 내고 한 장 받아 베팅, 한 장 더 받아 다시 베팅한다(다이·체크·콜·하프·따당). 다이한 사람은 빠지고 남은 사람끼리 끝까지 해서 패를 비교해 판돈을 가져간다. 족보: 38광땡 > 18광땡 > 13광땡 > 장땡~1땡 > 알리(1·2) > 독사(1·4) > 구삥(1·9) > 장삥(1·10) > 장사(4·10) > 세륙(4·6) > 갑오(9끗) … 망통(0끗). 암행어사(4·7 열끗)는 13·18광땡을, 땡잡이(3광·7열끗)는 1~9땡을 잡는다. 구사(4·9)는 알리 이하끼리면, 멍텅구리구사(4·9 열끗)는 9땡 이하끼리면 재경기.",
  create: (n, o) => sdCreate(n, { chips: o.chips, round: o.round }),
  current: (g) => (g.over ? -1 : g.turn),
  moveCount: (g) => g.moves,
  result: (g) => g.over,
  isLegal: (g, p, a) => sdLegal(g, p).some((x) => x.id === a),
  thinkable: (g, p) => sdLegal(g, p).length > 1,
  candidates(g, p, d) {
    const best = sdBest(g, p, d);
    const acts = sdLegal(g, p);
    return [...acts.filter((x) => x.id === best), ...acts.filter((x) => x.id !== best)].map((x) => ({ id: x.id, label: x.label }));
  },
  best: (g, p, d) => sdBest(g, p, d),
  apply: (g, p, a, names) => sdApply(g, p, a, names),
  publicText(g, names) {
    return [
      `${(g.phase ?? 2) === 1 ? "첫 장 베팅" : "두 번째 장 베팅"} · 판돈 ${g.pot}칩 · 이번 바퀴 베팅 ${g.bet}칩`,
      ...names.map((nm, i) => `${nm}: 칩 ${g.chips[i]} · ${g.folded[i] ? "다이" : g.last[i] || "아직"} · 이번 판에 낸 칩 ${g.paid[i]}${g.over?.reveal?.[i] ? ` · 패 ${g.over.reveal[i]}` : ""}`),
      g.over ? "" : `차례: ${names[g.turn]}`,
    ].filter(Boolean).join("\n");
  },
  privateText: (g, p) => (g.folded[p] ? "너는 이번 판에 다이했다."
    : g.hands[p]?.length === 2 ? `네 패: ${g.hands[p].map(sdLabel).join(" + ")} = ${sdRank(...g.hands[p]).name} (세기 ${Math.round(sdStrength(g.hands[p]) * 100)}/100)`
    : g.hands[p]?.length ? `네 첫 장: ${sdLabel(g.hands[p][0])} (한 장 더 받는다)` : ""),
  userOut: (g) => !!g.folded[0],
  endText: (r, names) => `${r.winners.map((i) => `${names[i]}${r.reveal?.[i] ? ` ${r.reveal[i]}` : ""}`).join(", ")} 승리 — 판돈 ${r.pot}칩${r.shown ? "" : " (다들 다이)"}`,
  saveChips(g, session) {
    session.data.chips ??= {};
    session.players.forEach((pl, i) => { session.data.chips[pl.key] = g.chips[i]; });
  },
};

/** 손 타일을 색별로 적는다: "빨강 3,5,7 · 파랑 … · 조커 1개". */
function tlRackText(rack) {
  const parts = TL_COLORS.map((c) => {
    const ns = rack.filter((x) => !tlJoker(x) && tlC(x) === c).map(tlN).sort((a, b) => a - b);
    return ns.length ? `${TL_COLOR_NAME[c]} ${ns.join(",")}` : null;
  }).filter(Boolean);
  const j = rack.filter(tlJoker).length;
  if (j) parts.push(`조커 ${j}개`);
  return parts.join(" · ") || "없음";
}
const TILES = {
  id: "tiles", name: "숫자 타일", maxOpp: 3, teams: true, delay: 1100, consult: true,
  rules: "숫자 타일 — 1~13 숫자 타일 4색 2벌과 조커 2개(106개), 14개씩 받는다. 같은 숫자 다른 색 3~4개(그룹)나 같은 색 연속 숫자 3개 이상(런)을 바닥에 내린다. 처음에는 내 타일만으로 30점 이상 내려야 하고, 그 뒤로는 바닥 조합을 쪼개고 다시 붙여서 내 타일을 끼워 넣을 수 있다. 못 내면 한 장 가져온다. 먼저 다 털면 승리",
  teamRule: "팀원끼리는 서로 타일을 볼 수 있고 같이 머리를 맞대 의논한다. 팀원 중 한 명이라도 먼저 다 털면 그 팀 승리",
  create: (n, o) => tlCreate(n, { teams: o.teams, round: o.round }),
  current: (g) => (g.over ? -1 : g.turn),
  moveCount: (g) => g.moves,
  result: (g) => g.over,
  isLegal(g, p, id) {
    if (id === "draw") return true;
    if (!String(id).startsWith("play:")) return false;
    try { return tlCheck(g, p, JSON.parse(id.slice(5))).ok; } catch { return false; }
  },
  thinkable: (g, p) => tlOptions(g, p, "normal").length > 1,
  candidates: (g, p, d) => tlOptions(g, p, d),
  best: (g, p, d) => tlBest(g, p, d),
  apply: (g, p, id, names) => tlApply(g, p, id, names),
  publicText(g, names) {
    return [
      `바닥 조합: ${g.table.map(tlGroupText).join(" / ") || "없음"}`,
      `남은 더미 ${g.pool.length}개`,
      ...names.map((nm, i) => `${nm}: 타일 ${g.racks[i].length}개${g.opened[i] ? "" : " (아직 첫 내리기 전)"}`),
      g.over ? "" : `차례: ${names[g.turn]}`,
    ].filter(Boolean).join("\n");
  },
  privateText(g, p, names) {
    const lines = [`네 타일: ${tlRackText(g.racks[p])}${g.opened[p] ? "" : " (첫 내리기 전: 내 타일만으로 30점 이상)"}`];
    if (g.teams) g.racks.forEach((r, i) => { if (i !== p && g.teams[i] === g.teams[p]) lines.push(`팀원 ${names?.[i] ?? i}의 타일(팀이라 보인다): ${tlRackText(r)}${g.opened[i] ? "" : " (첫 내리기 전)"}`); });
    return lines.join("\n");
  },
  endText: (r, names, teams) => (teams ? `${teamNames(teams[r.first], names, teams)} 팀 승리! (${names[r.first]}가 다 털었다)` : `${names[r.first]} 승리! 타일을 다 털었다`),
};

const MJ_WIND = ["동", "남", "서", "북"];
const mjSeatWindName = (g, s) => MJ_WIND[(s - g.dealer + 4) % 4];
const MAHJONG = {
  id: "mahjong", name: "리치 마작", maxOpp: 3, minOpp: 3, teams: true, delay: 700,
  rules: "리치 마작 — 136장, 4명. 손패 13장에 한 장씩 가져와 버리며 몸통 4개+머리 1개(또는 치또이츠·국사무쌍)를 완성하면 화료(쯔모/론). 역이 하나 이상 있어야 한다. 퐁·치·깡으로 울 수 있고, 멘젠 텐파이면 1000점을 걸고 리치. 내가 버린 패로는 론 불가(후리텐). 도라는 판 수를 올린다. 판·부로 점수를 계산한다",
  teamRule: "마주 보는 두 사람이 한 팀, 마지막 점수 합으로 승부",
  create: (n, o) => mjCreate(4, { length: o.mjLength, teams: o.teams }),
  current: (g) => (g.over ? -1 : g.phase === "result" || g.phase === "claim" ? 0 : g.turn),
  moveCount: (g) => g.moves,
  result: (g) => g.over,
  isLegal: (g, p, id) => mjLegal(g, p).some((a) => a.id === id),
  thinkable: (g, p) => g.phase === "act" && g.turn === p && mjRiichiTiles(g, p).length > 0 && !mjCanTsumo(g, p),
  candidates: (g, p, d) => mjOptions(g, p, d),
  best: (g, p, d) => mjBest(g, p, d),
  apply: (g, p, id, names, d) => mjApply(g, p, id, names, d),
  publicText(g, names) {
    return [
      `동 ${g.handNo + 1}국 ${g.honba}본장 · 공탁 ${g.kyotaku} · 남은 패 ${g.wall.length}장 · 도라 표시패 ${g.doraInd.map((t) => mjName(mjK(t))).join("·")}`,
      ...names.map((nm, i) => `${nm}(${mjSeatWindName(g, i)}${i === g.dealer ? "·친" : ""}): ${g.scores[i]}점${g.riichi[i] >= 0 ? " · 리치" : ""} · 버림 ${g.discards[i].slice(-12).map((d) => mjName(mjK(d.t))).join(",") || "없음"}${g.melds[i].length ? ` · 울음 ${g.melds[i].map((m) => m.tiles.map((t) => mjName(mjK(t))).join("")).join(" ")}` : ""}`),
      g.over ? "" : g.phase === "result" ? "이번 국이 끝났다" : `차례: ${names[g.turn]}`,
    ].filter(Boolean).join("\n");
  },
  privateText(g, p) {
    const hand = mjSortTiles(g.hand[p]);
    const lines = [`네 손패: ${hand.map((t) => mjName(mjK(t))).join(" ")}`];
    if (hand.length % 3 === 1) {
      const waits = mjWaits(mjCounts(hand), mjCalled(g, p));
      lines.push(waits.length ? `텐파이 — 대기: ${waits.map(mjName).join("·")}` : `완성까지 ${mjShanten(mjCounts(hand), mjCalled(g, p)) + 1}장 더 필요`);
    }
    return lines.join("\n");
  },
  endText: (r, names, teams) => {
    const order = [0, 1, 2, 3].sort((a, b) => r.scores[b] - r.scores[a]);
    return `${teams ? `${teamNames(teams[r.winners[0]], names, teams)} 팀 승리` : `${names[order[0]]} 1위`} — ${order.map((i) => `${names[i]} ${r.scores[i]}`).join(", ")}`;
  },
};

const MODULES = { gomoku: GOMOKU, oldmaid: OLDMAID, onecard: ONECARD, baseball: BASEBALL, seotda: SEOTDA, matgo: MATGO, gostop: GOSTOP, tiles: TILES, mahjong: MAHJONG };
const GAME_LIST = [
  ["gomoku", "오목", "1:1 · 15×15"],
  ["oldmaid", "조커뽑기", "2~4명 · 팀전"],
  ["onecard", "원카드", "2~4명 · 팀전"],
  ["baseball", "숫자 야구", "2~4명 · 팀전"],
  ["seotda", "섯다", "2~4명 · 칩"],
  ["matgo", "맞고", "1:1 · 7점"],
  ["gostop", "고스톱", "3인 · 3점"],
  ["tiles", "숫자 타일", "2~4명 · 팀전"],
  ["mahjong", "리치 마작", "4인 · 팀전"],
];
function teamNames(team, names, teams) {
  return names.filter((_, i) => teams[i] === team).join("·");
}

const COLOR_NAME = { 1: "흑(X)", 2: "백(O)" };
const DIFFICULTY_NAME = { easy: "쉬움", normal: "보통", hard: "어려움" };
const MODE_NAME = { fast: "빠르게", think: "캐릭터가 직접" };
const LOG_LIMIT = 100;
const ASK_TIMEOUT = 90_000;

const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
};

async function api(path, init = {}) {
  const headers = { ...(init.headers ?? {}) };
  if (init.body) {
    headers["Content-Type"] = "application/json";
    headers["x-marinara-csrf"] = "1";
  }
  const res = await marinara.fetch(`/api${path}`, { ...init, headers, cache: "no-store" });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try { message = (await res.json()).error || message; } catch {}
    throw new Error(message);
  }
  return res.json();
}
/** 목록 API를 배열로: 예전 마리나라는 배열을 통째로, 2.5.3부터는 한 쪽씩({ items, hasMore }) 준다. */
async function apiList(path) {
  const all = [];
  for (let offset = 0; ;) {
    const page = await api(`${path}${path.includes("?") ? "&" : "?"}limit=100&offset=${offset}`);
    if (Array.isArray(page)) return page;
    const items = Array.isArray(page?.items) ? page.items : [];
    all.push(...items);
    if (!page?.hasMore || !items.length) return all;
    offset += items.length;
  }
}
const wait = (ms) => new Promise((resolve) => marinara.setTimeout(resolve, ms));

const saved = await marinara.storage.get().catch(() => ({}));
saved.chars ??= {}; // 방(상대 조합)마다: { log, rec, game }
saved.last ??= {};
saved.layout ??= {};
let saveTimer = 0;
const save = () => {
  marinara.clearTimeout(saveTimer);
  saveTimer = marinara.setTimeout(() => {
    marinara.storage.patch({ last: saved.last, chars: saved.chars, layout: saved.layout }).catch((e) => marinara.log.warn("저장 실패", e));
  }, 400);
};

// ---------- 상태 ----------
let S = null; // { kind, M, players, teams, connectionId, difficulty, mode, colorPref, data, queue, rel, turnKey, pendingReact, speaking, lastFailed }
let busy = false;
let view = null;
let resizeObserver = null;
let hover = -1;

// ---------- 창 ----------
const launcher = h("button", { class: "mmg-launcher", type: "button", title: "미니게임" }, "Mini Games");
const backdrop = h("div", { class: "mmg-backdrop", hidden: true });
const win = h("div", { class: "mmg-win", role: "dialog", "aria-label": "미니게임" });
backdrop.append(win);
document.body.append(launcher, backdrop);

const open = () => { backdrop.hidden = false; if (!S) void showSetup(); else renderPlay(); };
const close = () => { backdrop.hidden = true; };
launcher.addEventListener("click", open);
backdrop.addEventListener("mousedown", (e) => { if (e.target === backdrop) close(); });
const onKey = (e) => {
  if (backdrop.hidden) return;
  if (e.key === "Escape") { close(); return; }
  if (S?.kind !== "baseball" || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "")) return;
  if (S.M.current(S.data.game) !== 0) return;
  if (/^[1-9]$/.test(e.key) && bbEntry.length < bbLen(S.data.game) && !bbEntry.includes(e.key)) bbEntry += e.key;
  else if (e.key === "Backspace") bbEntry = bbEntry.slice(0, -1);
  else if (e.key === "Enter") { bbSubmit(); return; }
  else return;
  e.preventDefault();
  renderTable();
};
window.addEventListener("keydown", onKey);

// ponytail: 화투·마작 그림(약 2.3MB)은 hwatu-art.js·mahjong-art.js의 함수 안 주석에 JSON으로 들어 있다. 브라우저는 페이지를 열 때
// 주석을 건너뛰므로 로딩이 가볍고(문자열로 둘 때보다 약 10ms 덜 든다), 처음 그림을 쓸 때 함수 소스(toString)에서 한 번만 꺼낸다.
// 한계: 주석을 지우는 압축(minify) 도구를 거치면 그림이 사라지고 글자 패로 보인다. Marinara가 확장용 그림 파일을 지원하면 파일로 옮긴다.
function readArt(source) {
  if (typeof source !== "function") return null;
  const text = source.toString();
  try {
    return JSON.parse(text.slice(text.indexOf("/*") + 2, text.lastIndexOf("*/")));
  } catch {
    return null;
  }
}
const lazyArt = (source) => {
  let art;
  return () => (art === undefined ? (art = readArt(source())) : art);
};
const hwArt = lazyArt(() => (typeof hwArtSource === "function" ? hwArtSource : null));
const mjArt = lazyArt(() => (typeof mjArtSource === "function" ? mjArtSource : null));

const mjArtStyle = document.createElement("style");
document.head.append(mjArtStyle);
marinara.onCleanup(() => mjArtStyle.remove());

marinara.onCleanup(() => {
  window.removeEventListener("keydown", onKey);
  resizeObserver?.disconnect();
  launcher.remove();
  backdrop.remove();
});

function header(kicker, title, ...buttons) {
  return h("div", { class: "mmg-head" },
    h("div", { class: "mmg-head-brand" }, h("span", { class: "mmg-kicker" }, kicker), h("span", { class: "mmg-title" }, title)),
    h("div", { class: "mmg-head-actions" }, ...buttons,
      h("button", { class: "mmg-chip mmg-close", type: "button", title: "닫기", "aria-label": "닫기", onclick: close }, "✕")));
}

const avatar = (src, name, cls) => src
  ? h("img", { class: cls, src, alt: "", loading: "lazy" })
  : h("span", { class: `${cls} mmg-initial` }, String(name || "?").slice(0, 1));

/** 버튼 묶음 중 하나만 고르는 단일 선택 그룹. items: [value, ...내용] */
function choiceGroup(cls, items, value, onPick) {
  const group = h("div", { class: cls, role: "radiogroup" });
  for (const [v, ...content] of items) {
    const b = h("button", {
      type: "button", class: "mmg-opt", role: "radio", "aria-checked": String(v === value), "data-v": v,
      onclick: () => { for (const o of group.children) o.setAttribute("aria-checked", String(o === b)); onPick(v); },
    }, ...content);
    group.append(b);
  }
  return group;
}

const sectionLabel = (no, text, hint) => h("div", { class: "mmg-label" }, h("b", {}, no), h("span", {}, text), hint ? h("em", {}, hint) : null);

const fill = (text, charName, userName) =>
  String(text ?? "").replace(/\{\{\s*char\s*\}\}|<BOT>/gi, charName).replace(/\{\{\s*user\s*\}\}|<USER>/gi, userName);

const idList = (v) => {
  if (Array.isArray(v)) return v;
  try { const j = JSON.parse(v); return Array.isArray(j) ? j : []; } catch { return []; }
};

const roomKeyOf = (kind, ids) => (kind === "gomoku" ? ids[0] : `${kind}:${[...ids].sort().join(",")}`);

// ---------- 기억 서재: 관계만 ----------
const REL_WORDS = /사이|관계|연인|애인|친구|가족|부부|약혼|형제|자매|남매|형이|오빠|누나|언니|동생|사귀|사랑|좋아하|짝사랑|고백|원수|적대|라이벌|스승|제자|동료|상사|부하|소꿉|어릴 적|어린 시절|처음 만|믿|의지|질투|집착|보호|챙기|약속/;
/** 기억 서재의 '알게 된 사실' 중 두 사람 사이에 관한 것만(관계를 말하는 것을 먼저). */
function relationFacts(store, a, b) {
  const facts = Array.isArray(store?.facts) ? store.facts : [];
  const ids = new Set(facts.map((f) => f.id));
  const live = facts.filter((f) => !(f.replacedBy && ids.has(f.replacedBy)) && typeof f.text === "string");
  const pair = live.filter((f) => (f.about === a && f.text.includes(b)) || (f.about === b && f.text.includes(a)));
  const rel = pair.filter((f) => REL_WORDS.test(f.text));
  return (rel.length ? rel : pair).slice(-5).map((f) => `${f.about}: ${f.text}`);
}

// ---------- 롤플레이 방의 모브 ----------
const MOB_PREFIX = "mob:";
const isMobId = (id) => String(id).startsWith(MOB_PREFIX);
const mobRoomOf = (id) => String(id).slice(MOB_PREFIX.length).split(":")[0];
const storeCache = new Map();
/** 기억 서재가 정리한 방의 장면·사실(한 번 읽으면 이 창을 닫을 때까지 재사용). */
function roomStore(roomId) {
  if (!storeCache.has(roomId)) storeCache.set(roomId, api(`/memory-module/chats/${encodeURIComponent(roomId)}/scenes`).catch(() => null));
  return storeCache.get(roomId);
}
const roomQuotes = (store) => (store?.scenes ?? []).flatMap((sc) => (sc.events ?? []).flatMap((e) => e.quotes ?? []));
/** 방에 나온 인물: 대사를 한 사람 우선, 장면에 자주 나온 사람 순. 봇 카드·페르소나는 뺀다. */
function roomPeople(store, exclude) {
  const score = new Map();
  const bump = (n, k) => { if (n) score.set(n, (score.get(n) ?? 0) + k); };
  for (const sc of store?.scenes ?? []) {
    for (const n of new Set([...(sc.present ?? []), ...(sc.extras ?? [])])) bump(n, 1);
    for (const e of sc.events ?? []) for (const q of e.quotes ?? []) bump(q.by, 3);
  }
  return [...score]
    .filter(([n]) => !exclude.has(n) && /^[\p{L}\p{N}][\p{L}\p{N} ·.'_-]{0,30}$/u.test(n))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([n]) => n);
}
/** 모브의 임시 카드: 기억 서재의 대사·사실·최근 장면 + 방의 세계관(봇 카드). */
function mobCard(store, name, roomName, world) {
  const cut = (t, n) => (t.length > n ? t.slice(0, n) + "…" : t);
  const facts = Array.isArray(store?.facts) ? store.facts : [];
  const ids = new Set(facts.map((f) => f.id));
  const mine = facts.filter((f) => f.about === name && !(f.replacedBy && ids.has(f.replacedBy))).slice(-10).map((f) => `- ${f.text}`);
  const lines = roomQuotes(store).filter((q) => q.by === name && q.text).slice(-8).map((q) => `${name}: ${q.text}${q.to ? ` (→ ${q.to})` : ""}`);
  const scenes = (store?.scenes ?? []).filter((sc) => (sc.present ?? []).includes(name) || (sc.summary ?? "").includes(name))
    .slice(-4).map((sc) => `- ${sc.title ? `${sc.title}: ` : ""}${sc.summary ?? ""}`);
  return {
    name,
    description: [
      `「${roomName}」 롤플레이 방에 나오는 인물(카드 없는 조연)이다. 아래 기록과 대사 말투를 그대로 따른다.`,
      mine.length ? `알려진 사실:\n${mine.join("\n")}` : "",
      scenes.length ? `최근 등장한 장면:\n${scenes.join("\n")}` : "",
    ].filter(Boolean).join("\n\n"),
    personality: "",
    scenario: world ? `세계관(${world.d.name} 카드): ${cut(fill(world.d.description, world.d.name, "{{user}}"), 1500)}` : "",
    mes_example: lines.join("\n"),
    quoteCount: lines.length,
  };
}

/** 상대마다 기억 서재에서 관계만 모은다: 나(페르소나)와 함께한 방의 사실 + 세계관 설정집 관계(켜져 있으면). */
async function loadRelations(session, chats) {
  const me = session.players[0];
  const names = new Set(session.players.map((p) => p.name));
  const memIds = new Set(((await api("/memory-module/chats").catch(() => [])) || []).map((c) => c.id));
  const rel = new Map();
  for (let seat = 1; seat < session.players.length; seat++) {
    const pl = session.players[seat];
    if (isMobId(pl.key)) {
      rel.set(seat, relationFacts(await roomStore(mobRoomOf(pl.key)), pl.name, me.name));
      continue;
    }
    const rooms = chats
      .filter((c) => idList(c.characterIds).includes(pl.key) && (!me.d || c.personaId === me.d.id))
      .sort((x, y) => String(y.updatedAt).localeCompare(String(x.updatedAt)))
      .slice(0, 3);
    const lines = [];
    for (const room of rooms) {
      const id = encodeURIComponent(room.id);
      if (me.d && memIds.has(room.id)) {
        const store = await api(`/memory-module/chats/${id}/scenes`).catch(() => null);
        lines.push(...relationFacts(store, pl.name, me.name));
      }
      const ents = await api(`/world-archive/rooms/${id}/entities`).catch(() => null);
      if (ents?.worldId) {
        const rels = await api(`/world-archive/rooms/${id}/relations`).catch(() => null);
        const nameOf = new Map((ents.entities || []).map((e) => [e.entityId, e.name]));
        for (const r of rels?.relations || []) {
          const x = nameOf.get(r.from), y = nameOf.get(r.to);
          if (names.has(x) && names.has(y) && (x === pl.name || y === pl.name)) lines.push(`${x} — ${y}: ${r.type}${r.note ? ` (${r.note})` : ""}`);
        }
      }
    }
    rel.set(seat, [...new Set(lines)].slice(-8));
  }
  if (S === session) session.rel = rel;
}

// ---------- 설정 화면 ----------
async function showSetup() {
  resizeObserver?.disconnect();
  view = null;
  const head = () => header("Vol. 01", "Mini Games");
  const notice = (text) => win.replaceChildren(head(), h("div", { class: "mmg-loading" }, text));
  notice("불러오는 중");
  let characters, personas, connections, recentChats, memRooms;
  try {
    [characters, personas, connections, recentChats, memRooms] = await Promise.all([
      apiList("/characters"), api("/characters/personas/list"), api("/connections"), api("/chats").catch(() => []),
      api("/memory-module/chats").catch(() => []),
    ]);
  } catch (e) {
    notice(`목록을 불러오지 못했습니다: ${e.message}`);
    return;
  }
  const conns = connections.filter((c) => c.provider !== "image_generation" && c.model);
  const chats = (Array.isArray(recentChats) ? recentChats : recentChats?.items ?? [])
    .slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const recency = new Map();
  chats.forEach((c, idx) => { for (const id of idList(c.characterIds)) if (!recency.has(id)) recency.set(id, idx); });
  const chars = characters
    .map((c) => { let d = {}; try { d = typeof c.data === "string" ? JSON.parse(c.data) : c.data ?? {}; } catch {} return { id: c.id, avatar: c.avatarPath, d }; })
    .filter((c) => c.d.name && !/^\s*\{\{.*\}\}\s*$/.test(c.d.name))
    .sort((a, b) => (recency.get(a.id) ?? 1e9) - (recency.get(b.id) ?? 1e9) || a.d.name.localeCompare(b.d.name, "ko"));
  if (!chars.length || !conns.length) {
    notice("캐릭터 카드와 텍스트 모델 연결이 하나 이상 필요합니다.");
    return;
  }
  const charById = new Map(chars.map((c) => [c.id, c]));
  const charByName = new Map(chars.map((c) => [c.d.name, c]));
  const rooms = (Array.isArray(memRooms) ? memRooms : []).filter((r) => r.enabled);
  const mobById = new Map();
  const who = (id) => charById.get(id) ?? mobById.get(id);
  /** 방의 모브 타일 재료. 같은 이름의 봇 카드가 있으면 그 카드를 쓴다. */
  const roomMobs = async (roomId) => {
    const store = await roomStore(roomId);
    const chat = chats.find((c) => c.id === roomId);
    const roomName = rooms.find((r) => r.id === roomId)?.name ?? chat?.name ?? "";
    const cards = idList(chat?.characterIds).map((id) => charById.get(id)).filter(Boolean);
    const exclude = new Set([...(store?.cast ?? []), ...(store?.personas ?? []), ...cards.map((c) => c.d.name), ...personas.map((p) => p.name)]);
    return roomPeople(store, exclude).map((name) => {
      const card = charByName.get(name);
      if (card) return { entry: card, sub: "봇 카드" };
      const id = `${MOB_PREFIX}${roomId}:${name}`;
      const d = mobCard(store, name, roomName, cards[0]);
      const entry = { id, avatar: null, mob: true, d };
      mobById.set(id, entry);
      return { entry, sub: d.quoteCount ? `대사 ${d.quoteCount}줄` : "정보 적음" };
    });
  };
  const last = saved.last;
  // 지난번에 고른 모브가 있으면 그 방을 먼저 읽어 둔다.
  for (const roomId of new Set((last.opponents ?? []).filter(isMobId).map(mobRoomOf))) await roomMobs(roomId);
  const recentChat = chats.find((c) => idList(c.characterIds).some((id) => charById.has(id)));
  const pick = {
    kind: MODULES[last.kind] ? last.kind : "gomoku",
    opponents: (last.opponents ?? (last.characterId ? [last.characterId] : [])).filter((id) => who(id)),
    source: last.source === "room" || rooms.some((r) => r.id === last.source) ? "room" : "",
    roomId: last.roomId ?? (rooms.some((r) => r.id === last.source) ? last.source : null),
    baseCard: last.baseCard ?? null,
    personaId: last.personaId ?? recentChat?.personaId ?? "",
    connectionId: conns.some((c) => c.id === last.connectionId) ? last.connectionId
      : chats.find((c) => conns.some((x) => x.id === c.connectionId))?.connectionId ?? (conns.find((c) => c.isDefault) ?? conns[0]).id,
    color: last.color ?? "1",
    difficulty: last.difficulty ?? "normal",
    mode: last.mode ?? null,
    teams: !!last.teams,
    mjLength: last.mjLength === "single" ? "single" : "east",
    partner: last.partner ?? null,
  };
  if (!pick.opponents.length) pick.opponents = [idList(recentChat?.characterIds).find((id) => charById.has(id)) ?? chars[0].id];
  if (!personas.some((p) => p.id === pick.personaId)) pick.personaId = "";

  // 왼쪽: 상대(여럿)
  const search = h("input", { class: "mmg-search", type: "search", placeholder: "이름 검색" });
  const grid = h("div", { class: "mmg-grid", role: "group" });
  const tiles = new Map();
  const tileFor = (c, sub) => {
    const tile = h("button", { type: "button", class: `mmg-opt${c.mob ? " is-mob" : ""}`, "aria-pressed": "false", onclick: () => toggle(c.id) },
      avatar(c.avatar, c.d.name, "mmg-tile-img"),
      h("span", { class: "mmg-tile-no" }),
      h("span", { class: "mmg-tile-name" }, c.d.name),
      sub ? h("span", { class: "mmg-tile-rec" }, sub) : null);
    tiles.set(c.id, tile);
    return tile;
  };
  // [봇 카드] [방에서 데려오기]: 방은 마지막으로 고른 봇 카드의 방(여럿이면 방 이름 버튼).
  const roomsOf = (cardId) => rooms.filter((r) => idList(chats.find((c) => c.id === r.id)?.characterIds).includes(cardId));
  const baseCard = () => charById.get(pick.baseCard) ?? pick.opponents.map((id) => charById.get(id)).find(Boolean) ?? null;
  const sourceBar = h("div", { class: "mmg-source" });
  const roomBar = h("div", { class: "mmg-room-bar" });
  let gridToken = 0;
  const fillGrid = async () => {
    const token = ++gridToken;
    search.value = "";
    tiles.clear();
    roomBar.replaceChildren();
    sourceBar.replaceChildren(choiceGroup("mmg-seg", [["", "봇 카드"], ["room", "방에서 데려오기"]], pick.source, (v) => { pick.source = v; void fillGrid(); }));
    if (pick.source !== "room") {
      grid.replaceChildren(...chars.map((c) => {
        const rec = saved.chars[c.id]?.rec;
        return tileFor(c, rec && rec.w + rec.l + rec.d ? `오목 ${rec.w}승 ${rec.l}패` : "");
      }));
      render();
      return;
    }
    const base = baseCard();
    const own = base ? roomsOf(base.id) : [];
    if (!own.length) {
      grid.replaceChildren(h("p", { class: "mmg-hint" }, base
        ? `${base.d.name}의 방 중에 기억 서재가 정리한 방이 없어요. 기억 서재에서 그 방을 켜고 정리하면 모브가 나타나요.`
        : "먼저 「봇 카드」에서 캐릭터를 고른 다음 「방에서 데려오기」를 누르세요."));
      render();
      return;
    }
    if (!own.some((r) => r.id === pick.roomId)) pick.roomId = own[0].id;
    roomBar.replaceChildren(
      h("span", { class: "mmg-room-of" }, `${base.d.name}의 방`),
      own.length > 1 ? choiceGroup("mmg-chips", own.map((r) => [r.id, h("span", {}, r.name)]), pick.roomId, (v) => { pick.roomId = v; void fillGrid(); })
        : h("span", { class: "mmg-room-name" }, own[0].name));
    grid.replaceChildren(h("p", { class: "mmg-hint" }, "기억 서재에서 인물을 불러오는 중…"));
    const mobs = await roomMobs(pick.roomId);
    if (token !== gridToken) return;
    grid.replaceChildren(...(mobs.length ? mobs.map((m) => tileFor(m.entry, m.sub))
      : [h("p", { class: "mmg-hint" }, "이 방의 기억에 아직 정리된 인물이 없어요. 기억 서재에서 이 방을 정리하면 나타나요.")]));
    // 그 방에서 쓰던 페르소나로 맞춘다(모브의 기억이 그 페르소나 기준이라서).
    const roomPersona = chats.find((c) => c.id === pick.roomId)?.personaId;
    if (roomPersona && personas.some((p) => p.id === roomPersona)) pick.personaId = roomPersona;
    render();
  };
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    for (const tile of grid.children) tile.hidden = !!q && !tile.textContent.toLowerCase().includes(q);
  });
  const toggle = (id) => {
    const max = MODULES[pick.kind].maxOpp;
    if (max === 1) pick.opponents = [id];
    else if (pick.opponents.includes(id)) { if (pick.opponents.length > 1) pick.opponents = pick.opponents.filter((x) => x !== id); }
    else pick.opponents = [...pick.opponents, id].slice(-max);
    if (pick.opponents.includes(id) && charById.has(id) && pick.source !== "room") pick.baseCard = id;
    render();
  };
  const oppLabel = h("div");
  const ticket = h("section", { class: "mmg-ticket" });

  const start = (fresh) => {
    const M = MODULES[pick.kind];
    const opps = pick.opponents.map(who);
    const p = personas.find((x) => x.id === pick.personaId);
    const mode = pick.mode ?? (pick.kind === "gomoku" ? "think" : "fast");
    saved.last = { ...pick, mode };
    let seats = opps;
    let teams = null;
    const partner = opps.find((o) => o.id === pick.partner);
    if (M.teams && pick.teams && opps.length === 3 && partner) {
      const foes = opps.filter((o) => o !== partner);
      seats = [foes[0], partner, foes[1]]; // 나·상대·팀원·상대 — 번갈아 앉는다
      teams = [0, 1, 0, 1];
    }
    const players = [
      { key: "me", name: p?.name || "나", avatar: p?.avatarPath ?? null, d: p ?? null },
      ...seats.map((c) => ({ key: c.id, name: c.d.name, avatar: c.avatar, d: c.d, mob: !!c.mob })),
    ];
    const key = roomKeyOf(pick.kind, opps.map((o) => o.id));
    const data = (saved.chars[key] ??= { log: [], rec: { w: 0, l: 0, d: 0 }, game: null });
    data.rec ??= { w: 0, l: 0, d: 0 };
    data.log = data.log.filter((e) => !(e.t === "system" && e.text.startsWith("AI 응답 실패")));
    S = {
      kind: pick.kind, M, players, teams, connectionId: pick.connectionId, difficulty: pick.difficulty, mode,
      colorPref: pick.color, mjLength: pick.mjLength, data, chats, queue: [], rel: null, turnKey: null, pendingReact: null, speaking: null, lastFailed: null,
    };
    const seatKey = players.map((x) => x.key).join(",") + (teams ? ":t" : "");
    const g = data.game;
    let settled = false;
    if (g && pick.kind === "oldmaid" && g.kind === "oldmaid" && !g.over && data.seatKey === players.map((x) => x.key).join(",") + (teams ? ":t" : "")) {
      g.teams = teams;
      omSettle(g);
      settled = !!g.over;
    }
    if (g && M.current(g) < 0 && !settled) g.recorded = true; // 예전에 끝난 판은 다시 세지 않는다
    if (settled && !fresh) finishIfOver();
    else if (fresh || !g || M.current(g) < 0 || (g.kind ?? "gomoku") !== pick.kind || data.seatKey !== seatKey) newGame();
    data.seatKey = seatKey;
    save();
    void loadRelations(S, chats);
    renderPlay();
    schedule();
  };

  const render = () => {
    const M = MODULES[pick.kind];
    if (pick.opponents.length > M.maxOpp) pick.opponents = pick.opponents.slice(-M.maxOpp);
    for (const [id, tile] of tiles) {
      const i = pick.opponents.indexOf(id);
      tile.setAttribute("aria-pressed", String(i >= 0));
      tile.querySelector(".mmg-tile-no").textContent = i >= 0 && M.maxOpp > 1 ? String(i + 1) : "";
    }
    oppLabel.replaceChildren(sectionLabel("01", "상대", M.maxOpp > 1 ? `최대 ${M.maxOpp}명 · 누르면 추가/빼기` : "1명"));

    const opps = pick.opponents.map(who);
    const key = roomKeyOf(pick.kind, pick.opponents);
    const data = saved.chars[key];
    const rec = data?.rec ?? { w: 0, l: 0, d: 0 };
    const resume = data?.game && (data.game.kind ?? "gomoku") === pick.kind && M.current(data.game) >= 0 && M.moveCount(data.game) > 0;
    const teamsOk = M.teams && opps.length === 3;
    if (!opps.some((o) => o.id === pick.partner)) pick.partner = opps[0]?.id ?? null;
    const mode = pick.mode ?? (pick.kind === "gomoku" ? "think" : "fast");

    const vs = h("div", { class: "mmg-vs" },
      h("div", { class: "mmg-vs-stack" }, opps.map((o) => (opps.length > 1
        ? h("button", { type: "button", class: "mmg-vs-pick", title: `${o.d.name} 빼기`, "aria-label": `${o.d.name} 빼기`, onclick: () => toggle(o.id) },
          avatar(o.avatar, o.d.name, "mmg-vs-img"), h("span", { class: "mmg-vs-x" }, "✕"))
        : avatar(o.avatar, o.d.name, "mmg-vs-img")))),
      h("div", { class: "mmg-vs-text" },
        h("span", { class: "mmg-kicker" }, opps.length > 1 ? `오늘의 상대 ${opps.length}명` : "오늘의 상대"),
        h("span", { class: "mmg-vs-name" }, opps.map((o) => o.d.name).join(" · ")),
        h("span", { class: "mmg-vs-rec" }, `${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ""}`)));
    const games = h("div", { class: "mmg-games" }, GAME_LIST.map(([id, name, sub]) => MODULES[id]
      ? h("button", { type: "button", class: `mmg-game${id === pick.kind ? " is-on" : ""}`, onclick: () => { pick.kind = id; pick.mode = null; render(); } },
        h("span", { class: "mmg-game-name" }, name), h("span", { class: "mmg-game-sub" }, sub))
      : h("div", { class: "mmg-game", "aria-disabled": "true" }, h("span", { class: "mmg-game-name" }, name), h("span", { class: "mmg-game-sub" }, sub))));
    const personaGroup = choiceGroup("mmg-chips",
      [["", h("span", { class: "mmg-chip-img mmg-initial" }, "나"), h("span", {}, "나")],
        ...personas.map((p) => [p.id, avatar(p.avatarPath, p.name, "mmg-chip-img"), h("span", { title: p.comment || "" }, p.name)])],
      pick.personaId, (v) => { pick.personaId = v; });
    const rules = [];
    if (pick.kind === "gomoku") {
      rules.push(choiceGroup("mmg-seg",
        [["1", h("span", { class: "mmg-dot is-black" }), "흑 · 선공"], ["2", h("span", { class: "mmg-dot is-white" }), "백 · 후공"], ["random", h("span", { class: "mmg-dot is-half" }), "랜덤"]],
        pick.color, (v) => { pick.color = v; }));
    } else if (teamsOk) {
      rules.push(choiceGroup("mmg-seg", [["solo", "개인전"], ["teams", "팀전 2:2"]], pick.teams ? "teams" : "solo", (v) => { pick.teams = v === "teams"; render(); }));
      if (pick.teams) {
        rules.push(h("div", { class: "mmg-sub-label" }, "내 팀원"),
          choiceGroup("mmg-chips", opps.map((o) => [o.id, avatar(o.avatar, o.d.name, "mmg-chip-img"), h("span", {}, o.d.name)]), pick.partner, (v) => { pick.partner = v; }));
      }
    } else if (M.teams) {
      rules.push(h("p", { class: "mmg-hint" }, "상대를 3명 고르면 2:2 팀전을 할 수 있어요."));
    }
    if (pick.kind === "mahjong") {
      rules.push(h("div", { class: "mmg-sub-label" }, "길이"),
        choiceGroup("mmg-seg", [["east", "동풍전 (4국)"], ["single", "한 국"]], pick.mjLength, (v) => { pick.mjLength = v; }));
    }
    rules.push(h("div", { class: "mmg-sub-label" }, "진행"),
      choiceGroup("mmg-seg", Object.entries(MODE_NAME), mode, (v) => { pick.mode = v; }),
      h("div", { class: "mmg-sub-label" }, "난이도"),
      choiceGroup("mmg-seg", Object.entries(DIFFICULTY_NAME), pick.difficulty, (v) => { pick.difficulty = v; }));
    const connSel = h("select", { class: "mmg-select" }, conns.map((c) => h("option", { value: c.id }, `${c.name} · ${c.model}`)));
    connSel.value = pick.connectionId;
    connSel.addEventListener("change", () => { pick.connectionId = connSel.value; });

    ticket.replaceChildren(
      h("div", { class: "mmg-ticket-body" },
        vs,
        sectionLabel("02", "게임"), games,
        sectionLabel("03", "나"), personaGroup,
        sectionLabel("04", "규칙"), ...rules,
        sectionLabel("05", "모델"), connSel),
      h("div", { class: "mmg-ticket-foot" },
        (M.minOpp ?? 1) > opps.length ? h("p", { class: "mmg-hint" }, `${M.name}은(는) 상대 ${M.minOpp}명을 골라야 해요.`) : null,
        h("div", { class: "mmg-start-row" },
          ...(resume ? [h("button", { class: "mmg-ghost", type: "button", onclick: () => start(false) }, "이어하기")] : []),
          h("button", { class: "mmg-start", type: "button", disabled: (M.minOpp ?? 1) > opps.length, onclick: () => start(true) },
            h("span", {}, resume ? "새 게임" : "시작"), h("span", { class: "mmg-start-arrow" }, "→")))));
  };

  await fillGrid();
  win.replaceChildren(
    head(),
    h("div", { class: "mmg-setup" },
      h("section", { class: "mmg-pick" }, h("div", { class: "mmg-pick-head" }, oppLabel, search), rooms.length ? sourceBar : null, roomBar, grid),
      ticket),
  );
  grid.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
}

// ---------- 진행 ----------
const names = () => S.players.map((p) => p.name);
const teamOf = (seat) => (S.teams ? S.teams[seat] : seat);
const aiSeats = () => S.players.map((_, i) => i).filter((i) => i > 0);

function addLog(t, text, extra = {}) {
  const log = S.data.log;
  if (t === "error" && log.at(-1)?.t === "error") log.pop(); // 연속된 오류는 하나로
  log.push({ t, text, ts: Date.now(), ...extra });
  if (log.length > LOG_LIMIT) log.splice(0, log.length - LOG_LIMIT);
  save();
  renderLog();
  if (t === "char" && (extra.team === undefined || extra.team === S.teams?.[0])) {
    showSeatBubble(S.players.findIndex((p) => p.key === extra.who), text, extra.team);
  }
}

const gamesPlayed = () => { const r = S.data.rec; return r.w + r.l + r.d; };

/** rematch면 오목은 돌 색을 바꾼다. 아니면 설정에서 고른 색. */
function newGame(rematch = false) {
  const n = S.players.length;
  let userColor = 1;
  if (S.kind === "gomoku") {
    const prev = rematch && (S.data.game?.kind ?? "gomoku") === "gomoku" ? S.data.game?.user : null;
    userColor = prev ? 3 - prev : S.colorPref === "random" ? (Math.random() < 0.5 ? 1 : 2) : Number(S.colorPref) || 1;
  }
  S.data.game = S.M.create(n, {
    userColor, teams: S.teams, difficulty: S.difficulty, round: gamesPlayed(), mjLength: S.mjLength,
    chips: S.players.map((pl) => S.data.chips?.[pl.key] ?? 100),
  });
  bbEntry = "";
  S.data.game.kind = S.kind;
  S.turnKey = null;
  S.pendingReact = null;
  // 한 수도 안 두고 다시 시작했으면 직전 라운드 알림을 지운다.
  if (S.data.log.at(-1)?.t === "system" && /^round /i.test(S.data.log.at(-1).text)) S.data.log.pop();
  const who = S.teams
    ? `${teamNames(0, names(), S.teams)} vs ${teamNames(1, names(), S.teams)}`
    : S.kind === "gomoku" ? `${names()[0]} ${COLOR_NAME[userColor]}, ${names()[1]} ${COLOR_NAME[3 - userColor]}` : names().join(", ");
  addLog("system", `Round ${String(gamesPlayed() + 1).padStart(2, "0")} — ${S.M.name} · ${who}`);
}

/** 끝났으면 전적을 한 번만 남기고 결과 반응을 예약한다. */
function finishIfOver() {
  const g = S.data.game;
  if (S.M.current(g) !== -1 || g.recorded) return;
  g.recorded = true;
  const r = S.M.result(g);
  const rec = S.data.rec;
  const mine = teamOf(0);
  let outcome;
  if (r.draw) { rec.d++; outcome = "draw"; }
  else if (r.losers.some((s) => teamOf(s) === mine) && !r.winners.some((s) => teamOf(s) === mine)) { rec.l++; outcome = "lose"; }
  else { rec.w++; outcome = "win"; }
  g.outcome = outcome;
  S.M.saveChips?.(g, S);
  const text = S.M.endText(r, names(), S.teams);
  addLog("end", text);
  const winners = aiSeats().filter((s) => r.winners.includes(s));
  const losers = aiSeats().filter((s) => r.losers.includes(s));
  const speakers = [...new Set([winners.length ? pick1(winners) : null, losers.length ? pick1(losers) : null].filter((s) => s != null))];
  for (const seat of speakers) S.queue.push({ seat, light: true, task: `게임이 끝났다: ${text}. 결과에 반응해라.` });
}

function handleEvents(events) {
  const g = S.data.game;
  g.feed ??= [];
  for (const ev of events) {
    g.feed.push(ev.text);
    if (ev.react && ev.react.seat > 0 && (S.mode === "fast" || S.kind === "oldmaid")) S.pendingReact = ev.react;
  }
  if (g.feed.length > 30) g.feed.splice(0, g.feed.length - 30);
}

function userAct(id) {
  const g = S?.data.game;
  if (!g || S.M.current(g) !== 0 || !S.M.isLegal(g, 0, id)) return;
  closeSuitPicker();
  handleEvents(S.M.apply(g, 0, id, names(), S.difficulty));
  finishIfOver();
  save();
  refresh();
  schedule();
}

function userPlay(i) {
  if (S?.kind === "gomoku") userAct(coord(i));
}

/** 원카드: 사용자가 외치기 / 안 외친 사람 지적. 차례와 상관없이 된다. */
function userCallOne() {
  const g = S?.data.game;
  if (S?.kind !== "onecard" || !g || g.over) return;
  handleEvents(ocCall(g, 0, names()));
  save();
  refresh();
}
function userCatch() {
  const g = S?.data.game;
  if (S?.kind !== "onecard" || !g || g.over || g.forgot < 0) return;
  handleEvents(ocCatch(g, 0, g.forgot, names()));
  save();
  refresh();
  schedule();
}

function schedule() {
  if (!busy) void pump();
}

async function pump() {
  busy = true;
  refresh();
  try {
    while (S) {
      const session = S;
      const g = session.data.game;
      const p = session.M.current(g);
      // 내가 빠진 판(다이·탈출·파산): 내 차례가 오지 않으니 캐릭터끼리 "한마디 → 한 수"를 번갈아 한다.
      const watching = p > 0 && !!session.M.userOut?.(g);
      if (session.queue.length && !(watching && session.talked)) {
        await speak(session.queue.shift());
        session.talked = watching;
        refresh();
        continue;
      }
      if (watching && session.pendingReact && !session.talked) {
        session.queue.push({ ...session.pendingReact, light: true });
        session.pendingReact = null;
        continue;
      }
      if (p > 0) { session.talked = false; await aiTurn(p); refresh(); continue; }
      if (p === 0 && session.turnKey !== session.M.moveCount(g)) {
        session.turnKey = session.M.moveCount(g);
        queueTurnReaction();
        if (session.queue.length) continue;
      }
      break;
    }
  } finally {
    busy = false;
    if (S) S.speaking = null;
    refresh();
    renderLog(); // 다 끝난 뒤에야 "다시 시도" 버튼을 붙일 수 있다
  }
}

/** 사용자 차례가 올 때 한 명만 한마디: 조커뽑기는 뽑힐 사람의 블러핑, 그 밖엔 방금 크게 당한/한 사람. */
function queueTurnReaction() {
  const g = S.data.game;
  let req = S.pendingReact;
  S.pendingReact = null;
  if (S.kind === "oldmaid") {
    const target = omTarget(g, 0);
    if (target > 0) {
      const joker = g.hands[target].includes("XB");
      if (!req && Math.random() < (joker ? 0.8 : 0.35)) {
        req = { seat: target, task: `지금 ${names()[0]}이(가) 네 카드 중 하나를 뽑으려 한다. ${joker ? "너는 조커를 들고 있다 — 조커를 뽑게 유도하든 포커페이스를 하든 네 성격대로." : "너는 조커가 없다."}` };
      }
    }
  }
  if (req) S.queue.push({ ...req, light: true });
  if (S.kind === "tiles" && S.teams) askTeammateIdea(true);
}

const CONSULT_MS = 20000;
const TEAM_TALK_EVERY = 3; // 팀 작전 얘기(의견 묻기·먼저 제안하기)는 같은 자리 차례로 최소 이만큼 띄운다
/** 숫자 타일 팀전: 이 얘기를 최근 몇 바퀴 안에 꺼냈으면 false, 아니면 지금 꺼낸 걸로 적고 true. */
function claimTeamTalk(g, key) {
  const last = (g.teamTalk ??= {})[key];
  if (last !== undefined && g.moves - last < TEAM_TALK_EVERY * g.n) return false;
  g.teamTalk[key] = g.moves;
  return true;
}
/** 팀원(캐릭터) 차례에 의견을 물을 만한가: 다 터는 수가 아니고, 갈래가 진짜 있고(다른 내기가 둘이거나 첫 내리기), 최근에 안 물었을 때만. */
function worthConsulting(g, p, cands) {
  const best = cands.find((c) => c.id === "A");
  if (!best) return false; // 낼 게 없으면 가져올 수밖에
  const prev = new Set(g.table.flat());
  if (JSON.parse(best.action.slice(5)).flat().filter((x) => !prev.has(x)).length >= g.racks[p].length) return false;
  if (g.opened[p] && !cands.some((c) => c.id === "B")) return false;
  return claimTeamTalk(g, `consult:${p}`);
}
/** 팀원(캐릭터) 차례: 후보를 설명하고 내 의견을 팀 귓속말로 기다렸다가, 반영해서 둔다. */
async function consultTurn(p, cands) {
  const session = S;
  const g = session.data.game;
  const M = session.M;
  const nm = names();
  const team = session.teams[0];
  try {
    const first = await ask(p, `네 차례다. 팀원 ${nm[0]}와(과) 같이 머리를 쥐어짜서 정하자. 아래 후보를 네 말로 짧게 설명하고(어떤 조합인지 구체적으로), 네 생각을 말한 뒤 ${nm[0]}의 의견을 물어라. 모든 말은 team으로. 아직 고르지 마라(move는 null).`, cands);
    if (S !== session) return;
    postLines(p, { say: [], team: first.team.length ? first.team : first.say });
  } catch (e) {
    if (S === session) addLog("error", shortError(e.message));
  }
  if (S !== session) return;
  const mark = session.data.log.length;
  session.consulting = { seat: p, until: Date.now() + CONSULT_MS, skip: false };
  while (S === session && !session.consulting.skip && Date.now() < session.consulting.until) {
    if (session.data.log.slice(mark).some((e) => e.t === "user" && e.team === team)) {
      session.consulting.until = Math.min(session.consulting.until, Date.now() + 2500); // 이어서 더 쓸 틈
    }
    refresh();
    await wait(500);
  }
  if (S !== session) return;
  session.consulting = null;
  const advice = session.data.log.slice(mark).filter((e) => e.t === "user" && e.team === team).map((e) => e.text).join(" / ");
  let said = null;
  let id;
  try {
    said = await ask(p, advice
      ? `팀원 ${nm[0]}의 의견: "${advice}". 이 의견을 진지하게 반영해서 후보 중 하나를 골라 move에 id를 적고, team으로 짧게 결정과 이유를 말해라.`
      : `팀원 ${nm[0]}이(가) 답이 없었다. 네 판단으로 후보 중 하나를 골라 move에 id를 적고, team으로 짧게 알려라.`, cands);
    const chosen = cands.find((c) => c.id === said.move) ?? cands[0];
    id = chosen.action ?? chosen.id;
  } catch (e) {
    if (S === session) addLog("error", `${shortError(e.message)} 이번 차례는 자동으로 진행합니다.`);
    id = M.best(g, p, session.difficulty);
  }
  if (S !== session || M.current(g) !== p) return;
  if (said) postLines(p, { say: said.say, team: said.team });
  handleEvents(M.apply(g, p, id, nm, session.difficulty));
  finishIfOver();
  save();
}

/** 내 차례: 팀원 캐릭터가 내 타일을 같이 보고 구체적인 수를 제안한다. auto(차례가 올 때 저절로)면 낼 게 있을 때 몇 바퀴에 한 번만. */
function askTeammateIdea(auto = false) {
  if (!S || S.kind !== "tiles" || !S.teams) return;
  const mates = aiSeats().filter((s2) => S.teams[s2] === S.teams[0]);
  if (!mates.length || S.queue.some((q) => q.idea)) return;
  const g = S.data.game;
  const nm = names();
  const opts = tlOptions(g, 0, "hard").filter((o) => o.action !== "draw");
  if (auto && (!opts.length || !claimTeamTalk(g, "idea"))) return;
  S.queue.push({
    seat: mates[0], idea: true,
    task: `지금 ${nm[0]} 차례다. ${nm[0]}의 타일: ${tlRackText(g.racks[0])}${g.opened[0] ? "" : " (첫 내리기 전이라 내 타일만으로 30점 이상 필요)"}. 같이 머리를 쥐어짜서 어떻게 낼지 team으로 구체적으로 제안해라(어떤 조합을 내고 어디에 붙일지, 아니면 모아둘지). ${opts.length ? `참고로 계산해 본 수: ${opts.map((o) => o.label).join(" / ")}` : "계산해 보니 지금은 낼 수 있는 조합이 없다."}`,
  });
}

async function aiTurn(p) {
  const session = S;
  const g = session.data.game;
  const M = session.M;
  const nm = names();
  // 원카드: 안 외친 사용자를 잡을 기회(잠깐 기다려 준다), 안 외친 다른 사람 잡기
  if (session.kind === "onecard") {
    if (g.pendingCall === 0 && !g.called[0] && g.hands[0].length === 1) {
      await wait(2500);
      if (S !== session) return;
      if (g.pendingCall === 0 && !g.called[0] && g.hands[0].length === 1) {
        if (Math.random() < (OC_CALL[session.difficulty] ?? 0.85)) handleEvents(ocCatch(g, p, 0, nm));
        else g.pendingCall = -1;
      }
    }
    if (g.forgot >= 0 && g.forgot !== p && Math.random() < 0.5) handleEvents(ocCatch(g, p, g.forgot, nm));
  }
  let id;
  let said = null;
  const mate = M.consult && session.teams && session.teams[p] === session.teams[0];
  if (mate) {
    const cands = M.candidates(g, p, session.difficulty);
    if (worthConsulting(g, p, cands)) { await consultTurn(p, cands); return; }
  }
  if (session.mode === "think" && M.thinkable(g, p)) {
    const cands = M.candidates(g, p, session.difficulty);
    try {
      said = await ask(p, `네 차례다. 아래 후보 중 하나를 골라 move에 id를 그대로 적어라.${mate ? ` 이번엔 ${nm[0]}에게 묻지 말고 네가 정해서 둬라.` : ""}`, cands);
      const chosen = cands.find((c) => c.id === said.move) ?? cands[0];
      id = chosen.action ?? chosen.id;
    } catch (e) {
      if (S === session) addLog("error", `${shortError(e.message)} 이번 차례는 자동으로 진행합니다.`);
      id = M.best(g, p, session.difficulty);
    }
  } else {
    await wait(M.delay);
    id = M.best(g, p, session.difficulty);
  }
  if (S !== session || M.current(g) !== p) return;
  if (said) postLines(p, said);
  handleEvents(M.apply(g, p, id, nm, session.difficulty));
  finishIfOver();
  save();
}

async function speak(req) {
  const session = S;
  let out;
  try {
    out = await ask(req.seat, req.task, null, !!req.light);
  } catch (e) {
    if (S === session) { session.lastFailed = req; addLog("error", shortError(e.message)); }
    return;
  }
  if (S !== session) return;
  postLines(req.seat, out);
  chainBanter(req, out.say);
}

/**
 * 단톡방이 서로 떠드는 느낌: 누가 말하면 다른 캐릭터가 확률적으로 끼어든다(이름이 불리면 거의 항상).
 * 한 번에 이어지는 수다는 최대 CHAIN_MAX명. 캐릭터 차례가 남아 있으면 게임을 막지 않도록 사용자가 건 대화만 잇는다.
 */
const CHAIN_MAX = 2;
function chainBanter(req, lines) {
  const depth = req.depth ?? 0;
  if (!lines.length || depth >= CHAIN_MAX || S.players.length < 3) return;
  if (S.M.current(S.data.game) > 0 && !req.reply && !S.M.userOut?.(S.data.game)) return;
  const nm = names();
  const said = lines.join(" ");
  const others = aiSeats().filter((s) => s !== req.seat && !S.queue.some((q) => q.seat === s));
  if (!others.length) return;
  const called = others.filter((s) => said.includes(nm[s]));
  let next = null;
  if (called.length && Math.random() < 0.85) next = pick1(called);
  else if (Math.random() < (depth === 0 ? 0.6 : 0.35)) next = pick1(others);
  if (next == null) return;
  S.queue.push({
    seat: next, depth: depth + 1, reply: req.reply, light: true,
    task: `방금 단톡방에서 ${nm[req.seat]}이(가) 말했다: "${said.slice(0, 200)}". 끼어들고 싶으면 자연스럽게 받아쳐라(편들기, 놀리기, 딴지, 맞장구, 화제 돌리기 등). 굳이 할 말이 없으면 빈 목록.`,
  });
}

function postLines(seat, out) {
  const who = S.players[seat].key;
  for (const t of out.say) addLog("char", t, { who });
  if (S.teams) for (const t of out.team) addLog("char", t, { who, team: S.teams[seat] });
}

/** 사용자가 보낸 말에 누가 답할지: 이름이 불린 사람, 아니면 한두 명. 팀 귓속말이면 AI 팀원. */
function queueReplies(text, team) {
  const nm = names();
  const task = team !== undefined
    ? `${nm[0]}이(가) 팀 귓속말을 했다. 같은 팀끼리만 보인다. "team"으로 답해라(say는 빈 목록).`
    : S.players.length === 2 ? `${nm[0]}이(가) 말을 걸었다. 답해라.` : `${nm[0]}이(가) 단톡방에 말했다. 답해라.`;
  let seats;
  if (team !== undefined) seats = aiSeats().filter((s) => S.teams[s] === team);
  else {
    seats = aiSeats().filter((s) => text.includes(nm[s]));
    if (!seats.length) {
      seats = [pick1(aiSeats())];
      const rest = aiSeats().filter((s) => s !== seats[0]);
      if (rest.length && Math.random() < 0.35) seats.push(pick1(rest));
    }
  }
  for (const seat of seats.slice(0, 2)) if (!S.queue.some((q) => q.seat === seat)) S.queue.push({ seat, task, reply: team === undefined });
}

function retry() {
  if (!S?.lastFailed) return;
  if (S.data.log.at(-1)?.t === "error") S.data.log.pop();
  S.queue.push(S.lastFailed);
  S.lastFailed = null;
  save();
  renderLog();
  schedule();
}

function shortError(message) {
  const code = /\b([45]\d\d)\b/.exec(message)?.[1];
  if (code === "429") return "요청 한도 초과(429) — 잠시 후 다시 시도하거나 설정에서 다른 연결을 고르세요.";
  if (code === "404") return "연결 주소를 찾을 수 없음(404) — 설정에서 다른 연결을 고르세요.";
  if (code?.startsWith("5")) return `모델 서버 오류(${code}) — 잠시 후 다시 시도하세요.`;
  return String(message).split("\n")[0].slice(0, 120);
}

// ---------- 프롬프트 ----------
/** light: 짧은 수다(받아치기·게임 반응·결과 반응)용으로 카드와 대화를 줄인다 — 토큰 절약. */
function systemPromptFor(seat, light = false) {
  const P = S.players;
  const ch = P[seat];
  const me = P[0];
  const others = P.filter((_, i) => i !== 0 && i !== seat);
  const solo = P.length === 2;
  const f = (t) => fill(t, ch.name, me.name).trim();
  const cut = (t, n) => (t.length > n ? t.slice(0, n) + "…" : t);
  const card = [
    ["설명", ch.d.description, light ? 1200 : solo ? 6000 : 3500], ["성격", ch.d.personality, light ? 600 : 2000],
    ["상황", ch.d.scenario, light ? 300 : solo ? 2500 : 1000], ["대화 예시", ch.d.mes_example, light ? 800 : solo ? 2500 : 1000],
  ].map(([k, v, n]) => [k, cut(f(v), n)]).filter(([, v]) => v);
  const rel = S.rel?.get(seat) ?? [];
  const mates = S.teams ? P.filter((_, i) => i !== seat && S.teams[i] === S.teams[seat]).map((x) => x.name) : [];
  const foes = S.teams ? P.filter((_, i) => S.teams[i] !== S.teams[seat]).map((x) => x.name) : [];
  const fmt = `{"move": "<후보 id 또는 null>", "say": ["말풍선", ...]${S.teams ? ', "team": ["팀 귓속말", ...]' : ""}}`;
  return [
    solo
      ? `너는 ${ch.name}(이)다. ${me.name}와(과) 메신저로 수다를 떨면서, 같은 화면에서 ${S.M.name}을(를) 함께 하고 있다.`
      : `너는 ${ch.name}(이)다. ${me.name}, ${others.map((o) => o.name).join(", ")}와(과) 단톡방에서 수다를 떨면서 ${S.M.name}을(를) 함께 하고 있다.`,
    "",
    `# ${ch.name}`,
    ...card.map(([k, v]) => `## ${k}\n${v}`),
    ...(me.d?.description ? ["", `# ${me.name} (사용자)`, cut(f(me.d.description), light ? 400 : 1200)] : []),
    ...(rel.length ? ["", "# 관계 (기억 서재)", ...rel.map((l) => `- ${l}`)] : []),
    ...(others.length ? ["", "# 같이 하는 사람", ...others.map((o) => `- ${o.name}`)] : []),
    ...(S.teams ? ["", "# 팀전",
      `- 네 팀: ${[ch.name, ...mates].join(", ")} / 상대 팀: ${foes.join(", ")}`,
      "- 팀원을 돕고 상대 팀을 견제한다. 팀원의 패는 너도 모른다.",
      '- "team"에 쓴 말은 같은 팀만 보는 귓속말이다. 작전은 team으로, 모두에게 하는 말은 say로.'] : []),
    "",
    "# 규칙",
    `- ${ch.name}의 성격, 말투, 관계를 그대로 유지한다.`,
    "- 실제 메신저처럼 짧게 친다. 말풍선 0~3개, 각각 한두 문장. 서술·행동 묘사·따옴표·별표 금지.",
    "- 게임 상황에 자연스럽게 반응한다(도발, 당황, 칭찬, 삐짐 등). 할 말이 없으면 빈 목록.",
    ...(solo ? [] : ["- 다른 사람의 이름을 불러 말을 걸어도 된다. 다른 사람의 대사는 쓰지 않는다."]),
    "- [너만 아는 정보]는 네 성격대로 숨기거나 흘린다. 블러핑도 괜찮다.",
    "- 한국어로 말한다(캐릭터 설정상 다른 언어가 자연스러우면 예외).",
    `- 출력은 마크다운 없이 JSON 객체 하나만: ${fmt}`,
  ].join("\n");
}

function contextFor(seat, task, cands, light = false) {
  const g = S.data.game;
  const nm = names();
  const rec = S.data.rec;
  const mine = S.teams ? S.teams[seat] : null;
  const lines = [
    `[게임] ${S.M.rules}${S.teams ? ` · 팀전: ${S.M.teamRule}` : ""}`,
    `난이도 ${DIFFICULTY_NAME[S.difficulty]} · 지금까지 전적(${nm[0]} 기준) ${rec.w}승 ${rec.l}패`,
    "", "[지금 상황]", S.M.publicText(g, nm, seat),
  ];
  const secret = S.M.privateText(g, seat, nm);
  if (secret) lines.push("", "[너만 아는 정보]", secret);
  if (g.feed?.length) lines.push("", "[최근 진행]", ...g.feed.slice(light ? -4 : -8));
  const recent = S.data.log.filter((e) => e.t !== "error" && (e.team === undefined || e.team === mine)).slice(light ? -12 : -30);
  if (recent.length) {
    lines.push("", "[대화]");
    for (const e of recent) {
      const who = e.t === "user" ? nm[0] : e.t === "char" ? (S.players.find((x) => x.key === e.who)?.name ?? nm[1]) : "(알림)";
      lines.push(`${e.team !== undefined ? "(팀 귓속말) " : ""}${who}: ${e.text}`);
    }
  }
  lines.push("", "[지금 할 일]", task);
  if (cands?.length) for (const c of cands) lines.push(`- ${c.id}: ${c.label}`);
  else lines.push("move는 null.");
  return lines.join("\n");
}

function parseReply(text) {
  const raw = String(text ?? "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((s) => String(s).trim()).filter(Boolean).slice(0, 4);
  const m = raw.match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const j = JSON.parse(m[0]);
      return { move: typeof j.move === "string" ? j.move : null, say: list(j.say), team: list(j.team) };
    } catch {}
  }
  return { move: null, say: raw ? [raw.slice(0, 500)] : [], team: [] };
}

/** /generate/raw 한 번. ASK_TIMEOUT이 지나면 서버 생성도 함께 끊는다(느린 모델 하나가 게임 전체를 멈추지 않게). */
/** 진행 중인 모델 요청들. 설정으로 나가면 모두 끊어서 다음 게임이 기다리지 않게 한다. */
const inflight = new Set();
const cancelInflight = () => { for (const stop of [...inflight]) stop(); };
async function rawCall(connectionId, messages) {
  const runId = `mmg-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const controller = new AbortController();
  let timedOut = false;
  const stop = () => {
    controller.abort();
    void api("/generate/raw/abort", { method: "POST", body: JSON.stringify({ runId }) }).catch(() => {});
  };
  inflight.add(stop);
  const timer = marinara.setTimeout(() => { timedOut = true; stop(); }, ASK_TIMEOUT);
  try {
    const r = await api("/generate/raw", { method: "POST", signal: controller.signal, body: JSON.stringify({ connectionId, runId, messages }) });
    if (r.aborted) throw new Error("생성이 중단됨");
    return r.content ?? "";
  } catch (e) {
    throw timedOut ? new Error(`응답이 ${ASK_TIMEOUT / 1000}초 넘게 걸려서 멈췄어요 — 더 빠른 모델 연결을 고르거나 다시 시도하세요.`) : e;
  } finally {
    inflight.delete(stop);
    marinara.clearTimeout(timer);
  }
}

async function ask(seat, task, cands, light = false) {
  const session = S;
  session.speaking = seat;
  refresh();
  try {
    return parseReply(await rawCall(session.connectionId, [
      { role: "system", content: systemPromptFor(seat, light) },
      { role: "user", content: contextFor(seat, task, cands, light) },
    ]));
  } finally {
    session.speaking = null;
  }
}

// ---------- 서사에 편입 ----------
/** 이 판을 넣을 만한 롤플레이 방: 모브를 데려온 방 먼저, 그다음 같이 한 캐릭터와 지금 페르소나의 최근 방. */
function weaveRooms() {
  const me = S.players[0];
  const mobRooms = new Set(S.players.filter((p) => isMobId(p.key)).map((p) => mobRoomOf(p.key)));
  const cardIds = S.players.slice(1).filter((p) => !isMobId(p.key)).map((p) => p.key);
  return (S.chats ?? [])
    .filter((c) => mobRooms.has(c.id) || (idList(c.characterIds).some((id) => cardIds.includes(id)) && (!me.d || c.personaId === me.d.id)))
    .sort((a, b) => Number(mobRooms.has(b.id)) - Number(mobRooms.has(a.id)) || String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, 8);
}

/** 그 방의 최근 글 몇 개(문체를 맞추려고). */
async function roomStyle(roomId) {
  const r = await api(`/chats/${encodeURIComponent(roomId)}/messages?limit=6`).catch(() => null);
  const list = Array.isArray(r) ? r : r?.messages ?? r?.items ?? [];
  return list.filter((m) => m.role === "assistant" || m.role === "narrator").slice(-2)
    .map((m) => String(m.content ?? "").slice(0, 700)).join("\n---\n");
}

/** 미니게임 한 판을 롤플레이 서사 한 장면 + 기억 서재용 사실로 정리한다. */
async function weaveDraft(session, room) {
  const nm = session.players.map((p) => p.name);
  const g = session.data.game;
  const over = session.M.current(g) < 0;
  const log = session.data.log
    .filter((e) => e.team === undefined && (e.t === "user" || e.t === "char" || e.t === "end"))
    .slice(-40)
    .map((e) => `${e.t === "user" ? nm[0] : e.t === "char" ? (session.players.find((x) => x.key === e.who)?.name ?? nm[1]) : "(결과)"}: ${e.text}`);
  const style = await roomStyle(room.id);
  const content = [
    `[방] ${room.name}`,
    `[게임] ${session.M.name} · 참가: ${nm.join(", ")}${session.teams ? ` · 팀: ${teamNames(0, nm, session.teams)} vs ${teamNames(1, nm, session.teams)}` : ""}`,
    `[결과] ${over ? session.data.log.filter((e) => e.t === "end").at(-1)?.text ?? "끝남" : "아직 진행 중"} · 지금까지 전적(${nm[0]} 기준) ${session.data.rec.w}승 ${session.data.rec.l}패`,
    g.feed?.length ? `[진행 기록]\n${g.feed.slice(-10).join("\n")}` : "",
    log.length ? `[게임하며 나눈 대화]\n${log.join("\n")}` : "",
    style ? `[이 방의 최근 문체 — 참고만]\n${style}` : "",
  ].filter(Boolean).join("\n\n");
  const system = [
    "너는 롤플레이 방의 서사를 이어 쓰는 작가다. 방금 등장인물들이 함께 한 미니게임을 그 방의 이야기 속 한 장면으로 정리한다.",
    "- narration: 3~6문장의 짧은 장면. 3인칭 과거형, 방의 문체를 따른다. 누가 이겼고 어떤 말이 오갔는지, 분위기와 관계가 드러나게. 대사는 꼭 필요한 한두 줄만 인용한다. 없던 사건을 지어내지 않는다.",
    "- facts: 기억해 둘 만한 사실 1~4개. 각각 한 문장, about은 그 사실의 주인공 이름(참가자 중 하나). 예: 승패, 내기, 약속, 드러난 성격이나 관계.",
    "- 한국어로 쓴다.",
    '- 출력은 마크다운 없이 JSON 하나만: {"narration": "...", "facts": [{"about": "이름", "text": "..."}]}',
  ].join("\n");
  const raw = await rawCall(session.connectionId, [{ role: "system", content: system }, { role: "user", content }]);
  const m = String(raw).replace(/<think>[\s\S]*?<\/think>/gi, "").match(/\{[\s\S]*\}/);
  try {
    const j = JSON.parse(m?.[0] ?? "");
    const facts = (Array.isArray(j.facts) ? j.facts : []).filter((f) => f?.text).slice(0, 4)
      .map((f) => ({ about: String(f.about ?? "").trim(), text: String(f.text).trim() }));
    return { narration: String(j.narration ?? "").trim(), facts };
  } catch {
    return { narration: String(raw).trim().slice(0, 2000), facts: [] };
  }
}

async function openWeave() {
  if (!S || win.querySelector(".mmg-modal")) return;
  const session = S;
  const rooms = weaveRooms();
  const box = h("div", { class: "mmg-modal-box", role: "dialog", "aria-label": "서사에 편입하기" });
  const modal = h("div", { class: "mmg-modal" }, box);
  const closeModal = () => modal.remove();
  modal.addEventListener("mousedown", (e) => { if (e.target === modal) closeModal(); });
  win.append(modal);
  const title = h("div", { class: "mmg-modal-head" }, h("b", {}, "서사에 편입하기"), h("button", { class: "mmg-chip", type: "button", onclick: closeModal }, "✕"));
  if (!rooms.length) {
    box.replaceChildren(title, h("p", { class: "mmg-hint" }, "같이 한 캐릭터와 지금 페르소나로 한 롤플레이 방이 없어요."));
    return;
  }
  const memIds = new Set(((await api("/memory-module/chats").catch(() => [])) || []).filter((r) => r.enabled).map((r) => r.id));
  const roomSel = h("select", { class: "mmg-select" }, rooms.map((r) => h("option", { value: r.id }, r.name)));
  const body = h("div", { class: "mmg-modal-body" });
  const draw = async () => {
    const room = rooms.find((r) => r.id === roomSel.value);
    body.replaceChildren(h("p", { class: "mmg-hint" }, "AI가 이 판을 장면으로 정리하는 중…"));
    let draft;
    try {
      draft = await weaveDraft(session, room);
    } catch (e) {
      body.replaceChildren(h("p", { class: "mmg-err" }, shortError(e.message)), h("button", { class: "mmg-ghost", type: "button", onclick: () => void draw() }, "다시 쓰기"));
      return;
    }
    if (roomSel.value !== room.id || !modal.isConnected) return;
    const narration = h("textarea", { class: "mmg-modal-text", rows: 7 });
    narration.value = draft.narration;
    const facts = h("textarea", { class: "mmg-modal-text", rows: 4, placeholder: "이름: 사실 (한 줄에 하나)" });
    facts.value = draft.facts.map((f) => `${f.about}: ${f.text}`).join("\n");
    const hasMemory = memIds.has(room.id);
    const toChat = h("input", { type: "checkbox", checked: true });
    const toMemory = h("input", { type: "checkbox", checked: hasMemory, disabled: !hasMemory });
    const status = h("p", { class: "mmg-hint" });
    const go = h("button", { class: "mmg-start", type: "button" }, h("span", {}, "편입하기"), h("span", { class: "mmg-start-arrow" }, "→"));
    go.addEventListener("click", async () => {
      if (!toChat.checked && !toMemory.checked) { status.textContent = "넣을 곳을 하나 이상 고르세요."; return; }
      go.disabled = true;
      status.textContent = "넣는 중…";
      const done = [];
      try {
        if (toChat.checked && narration.value.trim()) {
          await api(`/chats/${encodeURIComponent(room.id)}/messages`, {
            method: "POST", body: JSON.stringify({ role: "narrator", characterId: null, content: narration.value.trim() }),
          });
          done.push("롤플방 서사");
        }
        const lines = facts.value.split("\n").map((l) => l.trim()).filter(Boolean);
        if (toMemory.checked && lines.length) {
          storeCache.delete(room.id);
          const sceneId = (await roomStore(room.id))?.scenes?.at(-1)?.id;
          if (!sceneId) throw new Error("기억 서재가 이 방을 아직 한 장면도 정리하지 않아서 사실을 붙일 곳이 없어요.");
          const knownBy = session.players.map((p) => p.name);
          for (const line of lines) {
            const i = line.indexOf(":");
            const about = i > 0 ? line.slice(0, i).trim() : "";
            const text = (i > 0 ? line.slice(i + 1) : line).trim();
            if (text) await api(`/memory-module/chats/${encodeURIComponent(room.id)}/facts`, { method: "POST", body: JSON.stringify({ sceneId, about, text, knownBy }) });
          }
          storeCache.delete(room.id);
          done.push(`기억 서재 사실 ${lines.length}개`);
        }
        if (S === session) addLog("system", `「${room.name}」에 편입했어요 — ${done.join(", ") || "넣은 것 없음"}`);
        closeModal();
      } catch (e) {
        status.textContent = `넣지 못했어요: ${shortError(e.message)}${done.length ? ` (이미 넣은 것: ${done.join(", ")})` : ""}`;
        go.disabled = false;
      }
    });
    body.replaceChildren(
      h("div", { class: "mmg-sub-label" }, "롤플방에 넣을 장면 (내레이터 메시지)"), narration,
      h("div", { class: "mmg-sub-label" }, "기억 서재에 넣을 사실"), facts,
      h("label", { class: "mmg-check" }, toChat, " 롤플방에 서사로 넣기 — 다음 답변부터 캐릭터가 알고, 기억 서재가 정리할 때 함께 기억해요"),
      h("label", { class: "mmg-check" }, toMemory, hasMemory ? " 기억 서재에 사실로 바로 넣기" : " 기억 서재에 사실로 바로 넣기 (이 방은 기억 서재가 꺼져 있어요)"),
      h("div", { class: "mmg-modal-foot" }, h("button", { class: "mmg-ghost", type: "button", onclick: () => void draw() }, "다시 쓰기"), go),
      status);
  };
  roomSel.addEventListener("change", () => void draw());
  box.replaceChildren(title, h("div", { class: "mmg-sub-label" }, "넣을 방"), roomSel, body);
  void draw();
}

// ---------- 플레이 화면 ----------
function rematch() {
  if (busy || !S) return;
  newGame(true);
  save();
  renderPlay();
  schedule();
}

function refresh() {
  renderStatus();
  if (S?.kind === "gomoku") drawBoard();
  else renderTable();
}

function renderPlay() {
  const { players } = S;
  const me = players[0];
  const opps = players.slice(1);
  const side = (pl, cls) => h("div", { class: `mmg-side ${cls}` },
    avatar(pl.avatar, pl.name, "mmg-side-img"),
    h("div", { class: "mmg-side-text" }, h("span", { class: "mmg-side-name" }, pl.name), h("span", { class: "mmg-side-sub" })));
  const group = (pls, cls) => (pls.length === 1 ? side(pls[0], cls)
    : h("div", { class: `mmg-side ${cls} mmg-side-group` },
      h("div", { class: "mmg-stack" }, pls.map((o) => avatar(o.avatar, o.name, "mmg-side-img"))),
      h("div", { class: "mmg-side-text" }, h("span", { class: "mmg-side-name" }, pls.map((o) => o.name).join(" · ")), h("span", { class: "mmg-side-sub" }))));
  const ours = S.teams ? players.filter((_, i) => S.teams[i] === S.teams[0]) : [me];
  const theirs = S.teams ? players.filter((_, i) => S.teams[i] !== S.teams[0]) : opps;
  const meSide = group(ours, "mmg-side-me");
  const themSide = group(theirs, "mmg-side-them");
  const score = h("span", { class: "mmg-score-num" });
  const turn = h("div", { class: "mmg-turn" });
  const stamp = h("div", { class: "mmg-stamp", hidden: true });
  const scoreboard = h("div", { class: "mmg-scoreboard" }, meSide, h("div", { class: "mmg-score" }, score, turn), themSide);

  let boardPane, canvas = null, boardWrap = null, table = null;
  if (S.kind === "gomoku") {
    canvas = h("canvas", { class: "mmg-board" });
    boardWrap = h("div", { class: "mmg-board-wrap" }, h("div", { class: "mmg-board-frame" }, canvas, stamp));
    boardPane = h("div", { class: "mmg-board-pane" }, scoreboard, boardWrap);
  } else {
    table = h("div", { class: "mmg-table" });
    boardPane = h("div", { class: "mmg-board-pane" }, scoreboard, table);
  }
  const bubbles = h("div", { class: "mmg-bubbles" });
  boardPane.append(bubbles);
  boardPane.addEventListener("pointerdown", () => { if (view?.play?.classList.contains("is-sheet-open")) setSheet(false); }); // 판을 누르면 채팅 시트를 접는다

  const list = h("div", { class: "mmg-log" });
  const typing = h("div", { class: "mmg-msg mmg-them mmg-typing", hidden: true });
  const presence = h("span", { class: "mmg-presence" });
  const input = h("textarea", { class: "mmg-input", rows: 1, placeholder: "메시지 보내기" });
  const hasMates = S.teams && aiSeats().some((s) => S.teams[s] === S.teams[0]);
  let teamOn = false;
  const scope = hasMates ? h("button", { class: "mmg-scope", type: "button", title: "팀 귓속말 켜기/끄기", onclick: () => {
    teamOn = !teamOn;
    scope.classList.toggle("is-on", teamOn);
    scope.textContent = teamOn ? "팀" : "전체";
    input.placeholder = teamOn ? "팀에 메시지 보내기" : "메시지 보내기";
  } }, "전체") : null;
  const send = () => {
    const text = input.value.trim();
    if (!text || !S) return;
    input.value = "";
    const team = teamOn ? S.teams[0] : undefined;
    addLog("user", text, team !== undefined ? { team } : {});
    if (!(S.consulting && team !== undefined)) queueReplies(text, team);
    schedule();
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
  });
  input.addEventListener("focus", () => { if (isPhone()) setSheet(true); }); // 키보드가 올라오면 대화도 같이 보이게
  const peek = h("span", { class: "mmg-sheet-peek" });
  const unread = h("span", { class: "mmg-sheet-badge", hidden: true });
  const sheetBar = h("button", {
    class: "mmg-sheet-bar", type: "button", "aria-label": "채팅 펼치기/접기",
    onclick: () => setSheet(!view.play.classList.contains("is-sheet-open")),
  }, h("span", { class: "mmg-sheet-grip" }), h("span", { class: "mmg-sheet-row" }, peek, unread));
  const chatHead = h("div", { class: "mmg-chat-head" },
    opps.length > 1 ? h("div", { class: "mmg-stack" }, opps.map((o) => avatar(o.avatar, o.name, "mmg-chat-img"))) : avatar(opps[0].avatar, opps[0].name, "mmg-chat-img"),
    h("div", { class: "mmg-chat-who" }, h("span", { class: "mmg-chat-name" }, opps.length > 1 ? `단톡방 · ${players.length}명` : opps[0].name), presence));
  const chat = h("div", { class: "mmg-chat" }, sheetBar, chatHead, list,
    h("div", { class: "mmg-compose" }, scope, input,
      h("button", { class: "mmg-send", type: "button", title: "전송", "aria-label": "전송", onclick: send }, "↑")));

  const splitter = h("div", {
    class: "mmg-split", role: "separator", tabindex: "0", "aria-orientation": "vertical",
    "aria-label": "게임판과 채팅 크기 조절", title: "드래그해서 크기 조절 · 더블클릭하면 원래대로",
  });
  const play = h("div", { class: "mmg-play" }, boardPane, splitter, chat);
  setupSplitter(play, splitter);
  const title = opps.length > 1 ? `${S.M.name} — ${opps.map((o) => o.name).join(" · ")}` : `${S.M.name} — ${opps[0].name}`;
  win.replaceChildren(
    header(`Round ${String(gamesPlayed() + (S.M.current(S.data.game) < 0 ? 0 : 1)).padStart(2, "0")}`, title,
      h("button", { class: "mmg-chip", type: "button", onclick: () => void openWeave() }, "서사에 편입"),
      h("button", { class: "mmg-chip", type: "button", onclick: rematch }, "다시 하기"),
      h("button", { class: "mmg-chip", type: "button", onclick: () => { S = null; cancelInflight(); void showSetup(); } }, "설정")),
    play,
  );
  view = { canvas, boardWrap, table, list, typing, input, me: meSide, them: themSide, score, turn, stamp, presence, chat, play, peek, unread, bubbles, sheetSeen: null };

  if (canvas) {
    canvas.addEventListener("mousemove", (e) => { const i = cellAt(e); if (i !== hover) { hover = i; drawBoard(); } });
    canvas.addEventListener("mouseleave", () => { hover = -1; drawBoard(); });
    canvas.addEventListener("click", (e) => { const i = cellAt(e); if (i >= 0) userPlay(i); });
    resizeObserver?.disconnect();
    resizeObserver = new ResizeObserver(() => drawBoard());
    resizeObserver.observe(boardWrap);
  } else resizeObserver?.disconnect();
  renderLog();
  refresh();
  if (!isPhone()) input.focus(); // 휴대폰에서는 키보드를 바로 띄우지 않는다
}

// ---------- 휴대폰: 아래 채팅 시트 + 자리 위 말풍선 ----------
const isPhone = () => !!globalThis.matchMedia?.("(max-width: 820px)").matches;
function setSheet(open) {
  if (!view?.play) return;
  view.play.classList.toggle("is-sheet-open", open);
  if (open) { view.sheetSeen = null; renderLog(); }
}
/** 말풍선을 붙일 자리: 판 위 그 캐릭터 칸, 없으면(오목 등) 위 점수판의 상대 쪽. */
function seatAnchor(seat) {
  const name = S.players[seat]?.name;
  const inTable = view.table && [...view.table.querySelectorAll(".mmg-seat")]
    .find((el) => el.querySelector(".mmg-seat-name")?.textContent.trim() === name);
  return inTable ?? view.them;
}
const bubbleTimers = new Map();
/** text가 null이면 "입력 중" 점 세 개. 같은 사람의 이전 말풍선은 바꿔 끼운다. */
function showSeatBubble(seat, text, team) {
  if (seat < 1 || !view?.bubbles?.isConnected || !isPhone()) return;
  const anchor = seatAnchor(seat);
  if (!anchor) return;
  view.bubbles.querySelector(`[data-seat="${seat}"]`)?.remove();
  marinara.clearTimeout(bubbleTimers.get(seat));
  const pl = S.players[seat];
  const b = h("button", {
    class: `mmg-seat-bubble${text == null ? " is-typing" : ""}${team !== undefined ? " is-team" : ""}`,
    type: "button", "data-seat": String(seat), title: "채팅 열기", onclick: () => setSheet(true),
  }, text == null ? [h("i"), h("i"), h("i")] : h("span", { class: "mmg-seat-bubble-text" }, h("b", {}, pl.name), " ", text));
  view.bubbles.append(b);
  const p = view.bubbles.getBoundingClientRect();
  const a = anchor.getBoundingClientRect();
  const cx = a.left + a.width / 2 - p.left;
  const left = Math.max(6, Math.min(p.width - b.offsetWidth - 6, cx - b.offsetWidth / 2));
  b.style.left = `${left}px`;
  let top = a.bottom - p.top + 8;
  // 먼저 떠 있는 말풍선과 겹치면 그 아래로 내린다
  for (let moved = true, n = 0; moved && n < 4; n++) {
    moved = false;
    for (const o of view.bubbles.children) {
      if (o === b) continue;
      const overlapX = left < o.offsetLeft + o.offsetWidth && o.offsetLeft < left + b.offsetWidth;
      const overlapY = top < o.offsetTop + o.offsetHeight && o.offsetTop < top + b.offsetHeight;
      if (overlapX && overlapY) { top = o.offsetTop + o.offsetHeight + 6; moved = true; }
    }
  }
  b.style.top = `${Math.min(top, p.height - b.offsetHeight - 6)}px`;
  b.style.setProperty("--tail", `${Math.max(14, Math.min(b.offsetWidth - 14, cx - left))}px`);
  if (text != null) bubbleTimers.set(seat, marinara.setTimeout(() => b.remove(), Math.min(9000, 2800 + text.length * 70)));
}

/** 게임판|채팅 경계선을 드래그(또는 ←→ 키)해서 채팅 폭을 바꾼다. 폭은 저장된다. */
function setupSplitter(play, splitter) {
  const MIN_CHAT = 260, MIN_BOARD = 320;
  const apply = (w) => {
    if (w) play.style.setProperty("--mmg-chat-w", `${w}px`);
    else play.style.removeProperty("--mmg-chat-w");
  };
  const clamp = (w) => Math.round(Math.min(play.clientWidth - MIN_BOARD, Math.max(MIN_CHAT, w)));
  const set = (w) => { saved.layout.chatWidth = clamp(w); apply(saved.layout.chatWidth); };
  apply(saved.layout.chatWidth);
  splitter.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    splitter.setPointerCapture(e.pointerId);
    splitter.classList.add("is-drag");
    const right = play.getBoundingClientRect().right;
    const move = (ev) => set(right - ev.clientX);
    const up = () => {
      splitter.classList.remove("is-drag");
      splitter.removeEventListener("pointermove", move);
      splitter.removeEventListener("pointerup", up);
      splitter.removeEventListener("pointercancel", up);
      save();
    };
    splitter.addEventListener("pointermove", move);
    splitter.addEventListener("pointerup", up);
    splitter.addEventListener("pointercancel", up);
  });
  splitter.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    set(view.chat.offsetWidth + (e.key === "ArrowLeft" ? 24 : -24));
    save();
  });
  splitter.addEventListener("dblclick", () => { delete saved.layout.chatWidth; apply(null); save(); });
}

function renderStatus() {
  if (!view || !S || !view.score.isConnected) return;
  const g = S.data.game;
  const nm = names();
  const rec = S.data.rec;
  const cur = S.M.current(g);
  view.score.textContent = `${rec.w} : ${rec.l}`;
  const sub = (el, text) => { el.querySelector(".mmg-side-sub").textContent = text; };
  if (S.kind === "gomoku") {
    sub(view.me, g.user === 1 ? "● BLACK" : "○ WHITE");
    sub(view.them, g.user === 1 ? "○ WHITE" : "● BLACK");
  } else {
    sub(view.me, S.teams ? "TEAM A" : S.kind === "baseball" ? `${g.history.filter((x) => x.p === 0).length} GUESSES`
      : S.kind === "mahjong" ? `${g.scores[0]} 점` : S.kind === "tiles" ? `${g.racks[0].length} TILES` : S.kind === "seotda" ? `${g.chips[0]} CHIPS` : S.kind === "matgo" || S.kind === "gostop" ? `${hwScore(g.caps[0]).total} POINTS` : `${g.hands[0].length} CARDS`);
    sub(view.them, S.teams ? "TEAM B" : `${S.players.length - 1} PLAYERS`);
  }
  const oursTurn = cur >= 0 && teamOf(cur) === teamOf(0);
  view.me.classList.toggle("is-turn", oursTurn);
  view.them.classList.toggle("is-turn", cur >= 0 && !oursTurn);
  view.turn.textContent = cur < 0 ? "GAME SET" : cur === 0 ? "YOUR TURN" : S.players.length > 2 ? `${nm[cur]} TURN` : "THINKING…";
  const speaking = S.speaking;
  view.presence.textContent = speaking != null ? `${nm[speaking]} 입력 중…` : busy && cur > 0 ? `${nm[cur]} 고르는 중…` : "온라인";
  view.presence.classList.toggle("is-busy", busy);
  view.typing.hidden = speaking == null;
  if (view.bubbles) {
    for (const el of view.bubbles.querySelectorAll(".is-typing")) if (el.dataset.seat !== String(speaking)) el.remove();
    if (speaking != null && !view.bubbles.querySelector(`[data-seat="${speaking}"]`)) showSeatBubble(speaking, null);
  }
  if (speaking != null) {
    const pl = S.players[speaking];
    view.typing.replaceChildren(avatar(pl.avatar, pl.name, "mmg-avatar"), h("div", { class: "mmg-bubble" }, h("i"), h("i"), h("i")));
    if (view.typing.parentElement === view.list && view.list.lastChild !== view.typing) view.list.append(view.typing);
    view.list.scrollTop = view.list.scrollHeight;
  }

  view.stamp.hidden = cur >= 0;
  if (cur < 0) {
    const outcome = g.outcome ?? "draw";
    const big = { win: "승리.", lose: "패배.", draw: "무승부." }[outcome];
    view.stamp.className = `mmg-stamp is-${outcome}`;
    view.stamp.replaceChildren(
      h("span", { class: "mmg-stamp-kicker" }, `Round ${String(gamesPlayed()).padStart(2, "0")} — ${S.M.name}`),
      h("span", { class: "mmg-stamp-big" }, big),
      h("span", { class: "mmg-stamp-sub" }, `${S.data.log.filter((e) => e.t === "end").at(-1)?.text ?? ""} · 전적 ${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ""}`),
      h("button", { class: "mmg-start mmg-stamp-btn", type: "button", disabled: busy, onclick: rematch },
        h("span", {}, "다시 하기"), h("span", { class: "mmg-start-arrow" }, "→")),
      h("button", { class: "mmg-ghost mmg-stamp-weave", type: "button", onclick: () => void openWeave() }, "이 판을 서사에 편입하기"));
  }
}

function renderLog() {
  if (!view || !S || !view.list.isConnected) return;
  const log = S.data.log;
  const mine = S.teams ? S.teams[0] : undefined;
  const visible = log.filter((e) => e.team === undefined || e.team === mine);
  const playerOf = (e) => S.players.find((x) => x.key === e.who) ?? S.players[1];
  view.list.replaceChildren(...visible.map((e, idx) => {
    if (e.t === "system") return h("div", { class: "mmg-sys" }, h("span", {}, e.text));
    if (e.t === "end") return h("div", { class: "mmg-sys mmg-end" }, h("span", {}, e.text));
    if (e.t === "error") return h("div", { class: "mmg-err" }, h("span", {}, e.text),
      idx === visible.length - 1 && !busy && S.lastFailed ? h("button", { class: "mmg-chip mmg-retry", type: "button", onclick: retry }, "다시 시도") : null);
    const teamTag = e.team !== undefined ? h("span", { class: "mmg-team-tag" }, "팀") : null;
    if (e.t === "user") return h("div", { class: `mmg-msg mmg-me${e.team !== undefined ? " is-team" : ""}` }, teamTag, h("div", { class: "mmg-bubble" }, e.text));
    const pl = playerOf(e);
    const prev = visible[idx - 1];
    const cont = prev?.t === "char" && playerOf(prev) === pl && prev.team === e.team;
    return h("div", { class: `mmg-msg mmg-them${cont ? " is-cont" : ""}${e.team !== undefined ? " is-team" : ""}` },
      cont ? h("span", { class: "mmg-avatar" }) : avatar(pl.avatar, pl.name, "mmg-avatar"),
      h("div", { class: "mmg-msg-body" }, cont ? null : h("div", { class: "mmg-name" }, pl.name, teamTag), h("div", { class: "mmg-bubble" }, e.text)));
  }), view.typing);
  view.list.scrollTop = view.list.scrollHeight;
  if (view.peek) {
    const talk = visible.filter((e) => e.t === "char" || e.t === "user");
    const last = talk.at(-1);
    view.peek.textContent = last ? `${last.t === "user" ? "나" : playerOf(last).name}: ${last.text}` : "눌러서 채팅 보기";
    const heard = talk.filter((e) => e.t === "char").length; // 내가 보낸 말은 안 읽은 수에 넣지 않는다
    if (view.sheetSeen == null || view.play.classList.contains("is-sheet-open")) view.sheetSeen = heard;
    const n = heard - view.sheetSeen;
    view.unread.hidden = n <= 0;
    view.unread.textContent = n > 9 ? "9+" : String(n);
  }
}

// ---------- 카드 테이블 ----------
function cardEl(c, o = {}) {
  const red = !isJoker(c) && (c[0] === "H" || c[0] === "D");
  const cls = `mmg-card${isJoker(c) ? ` is-joker${c === "XR" ? " is-color" : ""}` : red ? " is-red" : ""}${o.cls ? ` ${o.cls}` : ""}`;
  const kids = isJoker(c)
    ? [h("span", { class: "mmg-card-j" }, "JOKER")]
    : [h("span", { class: "mmg-card-corner" }, h("span", { class: "mmg-card-rank" }, rankOf(c)), h("span", { class: "mmg-card-mini" }, SUIT_SYM[c[0]])),
      h("span", { class: "mmg-card-suit" }, SUIT_SYM[c[0]])];
  return o.onclick
    ? h("button", { class: cls, type: "button", title: cardLabel(c), onclick: o.onclick }, ...kids)
    : h("div", { class: cls, title: cardLabel(c) }, ...kids);
}

function closeSuitPicker() {
  view?.table?.querySelector(".mmg-suits")?.remove();
}
function showSuitPicker(c) {
  closeSuitPicker();
  view.table.append(h("div", { class: "mmg-suits" },
    h("div", { class: "mmg-suits-box" },
      h("div", { class: "mmg-hint" }, `${cardLabel(c)} — 바꿀 무늬를 고르세요`),
      h("div", { class: "mmg-suits-row" }, SUITS.map((s) => h("button", {
        type: "button", class: `mmg-suit-btn${s === "H" || s === "D" ? " is-red" : ""}`, onclick: () => userAct(`play:${c}:${s}`),
      }, SUIT_SYM[s]))),
      h("button", { class: "mmg-chip", type: "button", onclick: closeSuitPicker }, "취소"))));
}

// ---------- 화투 화면 ----------
const HW_EMOJI = { 1: "🌲", 2: "🌺", 3: "🌸", 4: "🌿", 5: "🌾", 6: "🌹", 7: "🍂", 8: "🌕", 9: "🌼", 10: "🍁", 11: "🌳", 12: "☔" };
const HW_Y_EMOJI = { "02Y": "🐦", "04Y": "🐦", "05Y": "🌉", "06Y": "🦋", "07Y": "🐗", "08Y": "🦆", "09Y": "🍶", "10Y": "🦌", "12Y": "🐦" };
function hwFace(m, k, tag, emoji, label, o = {}) {
  const cls = `mmg-hw is-${k}${tag ? ` tag-${tag}` : ""}${o.cls ? ` ${o.cls}` : ""}`;
  const kids = [h("span", { class: "mmg-hw-m" }, String(m)), h("span", { class: "mmg-hw-e" }, emoji), h("span", { class: "mmg-hw-k" }, label)];
  return o.onclick
    ? h("button", { class: cls, type: "button", title: o.title, onclick: o.onclick }, ...kids)
    : h("div", { class: cls, title: o.title }, ...kids);
}
const HW_CREDIT = "화투 그림: Spenĉjo · Louie Mantia, CC BY-SA 4.0 (Wikimedia Commons)";
/** 실제 화투 그림 카드. 점수에 중요한 카드(광·쌍피·홍단·청단·초단·국진)만 작게 표시한다. */
function hwArtEl(artId, tag, kindClass, o = {}) {
  const cls = `mmg-hw has-art is-${kindClass}${o.cls ? ` ${o.cls}` : ""}`;
  const kids = [h("img", { class: "mmg-hw-img", src: hwArt()[artId], alt: o.title ?? "", draggable: "false" }), tag ? h("span", { class: "mmg-hw-tag" }, tag) : null];
  return o.onclick
    ? h("button", { class: cls, type: "button", title: o.title, onclick: o.onclick }, ...kids)
    : h("div", { class: cls, title: o.title }, ...kids);
}
const hasArt = (id) => !!hwArt()?.[id];
function hwCardEl(id, o = {}) {
  const c = HW.get(id);
  if (hasArt(id)) {
    const tag = c.k === "G" ? (c.tag === "rain" ? "비광" : "광") : c.k === "PP" ? "쌍피" : id === "09Y" ? "국진"
      : c.k === "T" && c.tag ? { hong: "홍단", cheong: "청단", cho: "초단" }[c.tag] : null;
    return hwArtEl(id, tag, c.k.toLowerCase(), { ...o, title: hwLabel(id) });
  }
  const label = hwKindLabel(id).replace("열끗(새)", "열끗");
  return hwFace(c.m, c.k.toLowerCase(), c.tag, c.k === "Y" ? HW_Y_EMOJI[id] ?? HW_EMOJI[c.m] : HW_EMOJI[c.m], label, { ...o, title: hwLabel(id) });
}
function sdCardEl(id, o = {}) {
  const m = sdM(id);
  const mm = String(m).padStart(2, "0");
  const artId = sdKwang(id) ? `${mm}G` : id.endsWith("A") ? `${mm}Y` : `${mm}P1`;
  if (hasArt(artId)) return hwArtEl(artId, sdKwang(id) ? "광" : sdYeol(id) ? "열끗" : null, sdKwang(id) ? "g" : "p", { ...o, title: sdLabel(id) });
  const k = sdKwang(id) ? "g" : sdYeol(id) ? "y" : "p";
  const emoji = k === "y" ? { 4: "🐦", 7: "🐗", 9: "🍶" }[m] : HW_EMOJI[m];
  return hwFace(m, k, null, emoji, k === "g" ? "광" : k === "y" ? "열끗" : "", { ...o, title: sdLabel(id) });
}
const hwBack = (cls = "") => h("div", { class: `mmg-hw is-back${cls ? ` ${cls}` : ""}` });
/** 먹은 패: 광·열끗·띠·피 묶음으로 작게. */
function hwCapsEl(caps) {
  const groups = [["G", "광"], ["Y", "열끗"], ["T", "띠"], ["P", "피"]];
  return h("div", { class: "mmg-hw-caps" }, groups.map(([k, label]) => {
    const cs = caps.filter((x) => (k === "P" ? hwKind(x) === "P" || hwKind(x) === "PP" : hwKind(x) === k));
    return cs.length ? h("div", { class: "mmg-hw-group" }, h("span", { class: "mmg-hw-glabel" }, `${label} ${cs.length}`),
      h("div", { class: "mmg-hw-stack" }, cs.map((x) => hwCardEl(x, { cls: "is-mini" })))) : null;
  }));
}
function hwPicker(title, options) {
  view.table.querySelector(".mmg-suits")?.remove();
  view.table.append(h("div", { class: "mmg-suits" },
    h("div", { class: "mmg-suits-box" },
      h("div", { class: "mmg-hint" }, title),
      h("div", { class: "mmg-hw-options" }, options.map((o) => h("button", { type: "button", class: "mmg-pill is-ink", onclick: () => { view.table.querySelector(".mmg-suits")?.remove(); o.run(); } }, o.label))),
      h("button", { class: "mmg-chip", type: "button", onclick: () => view.table.querySelector(".mmg-suits")?.remove() }, "취소"))));
}
function hwChoose(card) {
  const g = S.data.game;
  const m = hwM(card);
  const opts = gsLegal(g, 0).filter((a) => (a.id.startsWith("bomb:") ? hwM(a.card) === m : a.card === card));
  if (opts.length === 1) { userAct(opts[0].id); return; }
  hwPicker(`${hwLabel(card)} — 어떻게 낼까요?`, opts.map((a) => ({ label: a.label, run: () => userAct(a.id) })));
}
function renderHwatu() {
  const g = S.data.game;
  const nm = names();
  const cur = S.M.current(g);
  const myTurn = cur === 0 && g.pendingGo !== 0;
  const seats = h("div", { class: "mmg-seats" }, S.players.slice(1).map((pl, k) => {
    const seat = k + 1;
    const sc = hwScore(g.caps[seat]);
    return h("div", { class: `mmg-seat mmg-hw-seat${cur === seat ? " is-turn" : ""}` },
      h("div", { class: "mmg-hw-seat-head" }, avatar(pl.avatar, pl.name, "mmg-seat-img"),
        h("div", {}, h("div", { class: "mmg-seat-name" }, pl.name),
          h("div", { class: "mmg-seat-sub" }, `${g.hands[seat].length} CARDS · ${sc.total}점${g.go[seat] ? ` · ${g.go[seat]}고` : ""}${g.shake[seat] ? " · 흔들" : ""}`))),
      hwCapsEl(g.caps[seat]));
  }));
  const byMonth = new Map();
  for (const c of g.table) byMonth.set(hwM(c), [...(byMonth.get(hwM(c)) ?? []), c]);
  const handMonths = new Set(g.hands[0].map(hwM));
  const table = h("div", { class: "mmg-hw-table" },
    h("div", { class: "mmg-hw-deck" }, hwBack(), h("span", { class: "mmg-deck-n" }, String(g.deck.length))),
    [...byMonth].sort((a, b) => a[0] - b[0]).map(([m, cs]) => h("div", { class: `mmg-hw-pile${handMonths.has(m) && myTurn ? " is-match" : ""}${g.ppuk[m] !== undefined ? " is-ppuk" : ""}` },
      cs.map((c) => hwCardEl(c)), g.ppuk[m] !== undefined ? h("span", { class: "mmg-hw-ppuk" }, "뻑") : null)));
  const feed = h("div", { class: "mmg-feed" }, (g.feed ?? []).slice(-2).map((t) => h("div", {}, t)));
  const mine = hwScore(g.caps[0]);
  const hand = [...g.hands[0]].sort((a, b) => hwM(a) - hwM(b));
  const actions = h("div", { class: "mmg-hand-actions" },
    h("span", { class: "mmg-hand-label" }, `내 점수 ${mine.total}점 · 광 ${mine.gw} 열끗 ${mine.yeol} 띠 ${mine.tti} 피 ${mine.pi}${g.go[0] ? ` · ${g.go[0]}고` : ""}${g.shake[0] ? " · 흔들" : ""}`),
    myTurn && !hand.length && g.deck.length ? h("button", { class: "mmg-pill", type: "button", onclick: () => userAct("flip") }, "뒤집기") : null);
  view.table.replaceChildren(
    seats,
    h("div", { class: "mmg-center mmg-hw-center" }, table, feed),
    h("div", { class: "mmg-hand-wrap" }, actions,
      h("div", { class: "mmg-hw-mycaps" }, hwCapsEl(g.caps[0])),
      h("div", { class: "mmg-hand mmg-hw-hand" }, hand.map((c) => (myTurn
        ? hwCardEl(c, { cls: byMonth.has(hwM(c)) ? "is-playable" : "", onclick: () => hwChoose(c) })
        : hwCardEl(c))))),
    h("div", { class: "mmg-hw-credit" }, HW_CREDIT),
    view.stamp);
  if (g.pendingGo === 0 && !g.over) {
    view.table.append(h("div", { class: "mmg-suits" }, h("div", { class: "mmg-suits-box" },
      h("div", { class: "mmg-hw-go-score" }, `${mine.total}점!`),
      h("div", { class: "mmg-hint" }, `${g.go[0] ? `지금 ${g.go[0]}고 · ` : ""}계속하면 점수가 더 붙지만, 상대가 먼저 나면 내가 물어요.`),
      h("div", { class: "mmg-hw-options" },
        h("button", { class: "mmg-pill is-red mmg-hw-big", type: "button", onclick: () => userAct("go") }, "고!"),
        h("button", { class: "mmg-pill is-ink mmg-hw-big", type: "button", onclick: () => userAct("stop") }, "스톱")))));
  }
}
function renderSeotda() {
  const g = S.data.game;
  const nm = names();
  const cur = S.M.current(g);
  const myTurn = cur === 0;
  const showAll = !!g.over?.shown;
  const seats = h("div", { class: "mmg-seats" }, S.players.slice(1).map((pl, k) => {
    const seat = k + 1;
    const cards = g.hands[seat] ?? [];
    return h("div", { class: `mmg-seat${cur === seat ? " is-turn" : ""}${g.folded[seat] ? " is-out" : ""}${g.over?.winners.includes(seat) ? " is-target" : ""}` },
      avatar(pl.avatar, pl.name, "mmg-seat-img"),
      h("div", { class: "mmg-seat-name" }, pl.name),
      h("div", { class: "mmg-seat-sub" }, `${g.chips[seat]} CHIPS${g.folded[seat] ? " · 다이" : g.last[seat] ? ` · ${g.last[seat]}` : ""}`),
      h("div", { class: "mmg-sd-cards" }, cards.map((c) => (showAll && !g.folded[seat] ? sdCardEl(c, { cls: "is-small" }) : hwBack("is-small")))),
      showAll && g.over.reveal?.[seat] ? h("div", { class: "mmg-bb-last" }, g.over.reveal[seat]) : null);
  }));
  const center = h("div", { class: "mmg-center" },
    h("div", { class: "mmg-sd-pot" }, h("span", {}, "판돈"), h("b", {}, `${g.pot}`), h("span", {}, "칩")),
    h("div", { class: "mmg-hint" }, g.over ? "" : `${(g.phase ?? 2) === 1 ? "첫 장 베팅" : "두 번째 장 베팅"} · ${g.bet ? `이번 바퀴 ${g.bet}칩${g.folded[0] ? "" : ` · 내가 낸 칩 ${g.paid[0]}`}` : "아직 아무도 안 올렸어요"}`),
    h("div", { class: "mmg-feed" }, (g.feed ?? []).slice(-3).map((t) => h("div", {}, t))));
  const myCards = g.hands[0] ?? [];
  const short = { die: "다이", check: "체크", call: `콜 ${Math.min(sdToCall(g, 0), g.chips[0])}`, half: "하프", double: "따당" };
  const acts = myTurn ? sdLegal(g, 0) : [];
  view.table.replaceChildren(
    seats,
    center,
    h("div", { class: "mmg-hand-wrap" },
      h("div", { class: "mmg-hand-actions" },
        h("span", { class: "mmg-hand-label" }, `내 칩 ${g.chips[0]}${g.folded[0] ? " · 다이 — 남은 사람들끼리 계속해요" : myCards.length === 2 ? ` · ${sdRank(...myCards).name}` : " · 첫 장"}`)),
      h("div", { class: "mmg-sd-mine" },
        h("div", { class: "mmg-sd-cards is-mine" }, myCards.map((c) => sdCardEl(c))),
        h("div", { class: "mmg-sd-actions" }, acts.map((a) => h("button", {
          type: "button", class: `mmg-pill${a.id === "die" ? "" : a.id === "half" || a.id === "double" ? " is-red" : " is-ink"}`, title: a.label, onclick: () => userAct(a.id),
        }, short[a.id] ?? a.label))))),
    h("div", { class: "mmg-hw-credit" }, HW_CREDIT),
    view.stamp);
}

// ---------- 리치 마작 화면 ----------
let mjRiichiMode = false;
function mjTileEl(t, o = {}) {
  const k = typeof t === "number" && o.kind ? t : mjK(t);
  const cls = `mmg-mj${o.back ? " is-back" : ""}${o.cls ? ` ${o.cls}` : ""}`;
  const art = mjArt();
  if (art && !mjArtStyle.textContent) mjArtStyle.textContent = `.mmg-mj{background-image:url("${art.front}")}.mmg-mj.is-back{background-image:url("${art.back}")}`;
  const kids = o.back || !art ? [o.back ? null : h("span", { class: "mmg-mj-text" }, mjName(k))]
    : [h("img", { class: "mmg-mj-img", src: art.faces[k], alt: mjName(k), draggable: "false" })];
  return o.onclick
    ? h("button", { class: cls, type: "button", title: mjName(k), onclick: o.onclick, disabled: o.disabled }, ...kids)
    : h("div", { class: cls, title: o.back ? "" : mjName(k) }, ...kids);
}
const mjMeldsEl = (melds) => h("div", { class: "mmg-mj-melds" }, melds.map((m) => h("div", { class: "mmg-mj-meld" },
  m.tiles.map((t, i) => mjTileEl(t, { cls: `is-mini${m.type === "ankan" && (i === 0 || i === 3) ? " is-down" : ""}`, back: m.type === "ankan" && (i === 0 || i === 3) })))));
const mjDiscardsEl = (list) => h("div", { class: "mmg-mj-river" }, list.map((d) => mjTileEl(d.t, { cls: `is-mini${d.riichi ? " is-riichi" : ""}${d.called ? " is-called" : ""}` })));
function mjResultEl(g, nm) {
  const r = g.result;
  const deltas = h("div", { class: "mmg-mj-deltas" }, [0, 1, 2, 3].map((i) => h("span", { class: r.delta[i] > 0 ? "is-plus" : r.delta[i] < 0 ? "is-minus" : "" },
    `${nm[i]} ${r.delta[i] > 0 ? "+" : ""}${r.delta[i]}`)));
  const last = g.handNo >= 3 && !g.lastWinnerDealer || g.length === "single";
  const body = r.type === "draw"
    ? [h("div", { class: "mmg-mj-title" }, "유국"), h("div", { class: "mmg-hint" }, `텐파이: ${r.tenpai.length ? r.tenpai.map((i) => nm[i]).join(", ") : "없음"}`)]
    : [
      h("div", { class: "mmg-mj-title" }, `${nm[r.winner]} ${r.type === "tsumo" ? "쯔모!" : `론! ← ${nm[r.from]}`}`),
      h("div", { class: "mmg-mj-hand is-result" }, r.hand.map((t) => mjTileEl(t, { cls: "is-small" })), mjTileEl(r.tile, { cls: "is-small is-win" }), mjMeldsEl(r.melds)),
      h("div", { class: "mmg-mj-yaku" }, r.yaku.map(([y, han]) => h("span", {}, `${y} ${han >= 13 && r.yakuman ? "역만" : `${han}판`}`))),
      h("div", { class: "mmg-mj-points" }, r.yakuman ? `${r.limit} · ${r.points}점` : `${r.han}판 ${r.fu}부${r.limit ? ` · ${r.limit}` : ""} · ${r.points}점`),
      h("div", { class: "mmg-mj-dora" }, h("span", {}, "도라"), r.doraInd.map((t) => mjTileEl(t, { cls: "is-mini" })),
        r.uraInd.length ? h("span", {}, "우라") : null, r.uraInd.map((t) => mjTileEl(t, { cls: "is-mini" }))),
    ];
  return h("div", { class: "mmg-suits" }, h("div", { class: "mmg-suits-box mmg-mj-result" }, ...body, deltas,
    h("button", { class: "mmg-pill is-red mmg-hw-big", type: "button", onclick: () => userAct("next") }, last ? "결과 보기" : "다음 국")));
}
function renderMahjong() {
  const g = S.data.game;
  const nm = names();
  const cur = S.M.current(g);
  const legal = cur === 0 ? mjLegal(g, 0) : [];
  const myAct = cur === 0 && g.phase === "act";
  if (!myAct) mjRiichiMode = false;
  const seat = (i) => h("div", { class: `mmg-seat mmg-mj-seat${cur === i && g.phase === "act" ? " is-turn" : ""}${S.teams && S.teams[i] === S.teams[0] ? " is-mate" : ""}` },
    h("div", { class: "mmg-hw-seat-head" }, avatar(S.players[i].avatar, nm[i], "mmg-seat-img"),
      h("div", {}, h("div", { class: "mmg-seat-name" }, nm[i]),
        h("div", { class: "mmg-seat-sub" }, `${mjSeatWindName(g, i)}${i === g.dealer ? "·친" : ""} · ${g.scores[i]}${g.riichi[i] >= 0 ? " · 리치" : ""}`))),
    h("div", { class: "mmg-mj-backs" }, g.hand[i].map(() => mjTileEl(0, { back: true, cls: "is-mini" }))),
    g.melds[i].length ? mjMeldsEl(g.melds[i]) : null,
    mjDiscardsEl(g.discards[i]));
  const info = h("div", { class: "mmg-mj-info" },
    h("span", {}, `동 ${g.handNo + 1}국 · ${g.honba}본장 · 공탁 ${g.kyotaku} · 남은 패 ${g.wall.length}`),
    h("span", { class: "mmg-mj-dora" }, "도라", g.doraInd.map((t) => mjTileEl(t, { cls: "is-mini" }))));
  const claimTile = g.phase === "claim" ? g.claim?.t : null;
  const riichiKinds = new Set(legal.filter((a) => a.id.startsWith("riichi:")).map((a) => mjK(Number(a.id.slice(7)))));
  const hand = mjSortTiles(g.hand[0].filter((t) => !(myAct && t === g.drawn && !g.afterCall)));
  const drawn = myAct && g.drawn !== null && g.hand[0].includes(g.drawn) && !g.afterCall ? g.drawn : null;
  const discardOf = (t) => {
    if (!myAct) return null;
    if (mjRiichiMode) {
      if (!riichiKinds.has(mjK(t))) return null;
      const opt = legal.find((a) => a.id.startsWith("riichi:") && mjK(Number(a.id.slice(7))) === mjK(t));
      return () => { mjRiichiMode = false; userAct(opt.id); };
    }
    if (!legal.some((a) => a.id === `discard:${t}`)) return null;
    return () => userAct(`discard:${t}`);
  };
  const tileBtn = (t, extra = "") => {
    const run = discardOf(t);
    return mjTileEl(t, { cls: `${extra}${mjRiichiMode && run ? " is-riichi-ok" : ""}`, onclick: run ?? undefined, disabled: myAct && !run });
  };
  const buttons = [];
  if (myAct) {
    if (legal.some((a) => a.id === "tsumo")) buttons.push(h("button", { class: "mmg-pill is-red", type: "button", onclick: () => userAct("tsumo") }, "쯔모!"));
    if (riichiKinds.size) buttons.push(h("button", { class: `mmg-pill${mjRiichiMode ? " is-ink" : ""}`, type: "button", onclick: () => { mjRiichiMode = !mjRiichiMode; renderMahjong(); } }, mjRiichiMode ? "리치 취소" : "리치"));
    for (const a of legal.filter((x) => /^(ankan|kakan):/.test(x.id))) buttons.push(h("button", { class: "mmg-pill", type: "button", onclick: () => userAct(a.id) }, a.label));
  }
  if (g.phase === "claim" && cur === 0) {
    for (const a of g.claim.options) buttons.push(h("button", { class: `mmg-pill${a.id === "ron" ? " is-red" : a.id === "pass" ? "" : " is-ink"}`, type: "button", onclick: () => userAct(a.id) }, a.label));
  }
  const status = g.phase === "claim" && cur === 0 ? `${nm[g.claim.from]}이(가) ${mjName(mjK(claimTile))}을(를) 버렸어요`
    : myAct ? (mjRiichiMode ? "리치하며 버릴 패를 고르세요" : g.riichi[0] >= 0 ? "리치 중 — 가져온 패를 버려요" : "버릴 패를 고르세요")
    : cur > 0 ? `${nm[cur]} 차례` : "";
  const waits = g.hand[0].length % 3 === 1 ? mjWaits(mjCounts(g.hand[0]), mjCalled(g, 0)) : [];
  view.table.replaceChildren(...[
    h("div", { class: "mmg-seats mmg-mj-seats" }, [1, 2, 3].map(seat)),
    h("div", { class: "mmg-center mmg-mj-center" }, info,
      claimTile !== null && claimTile !== undefined ? h("div", { class: "mmg-mj-claim" }, mjTileEl(claimTile, { cls: "is-small is-win" })) : null,
      h("div", { class: "mmg-feed" }, (g.feed ?? []).slice(-2).map((t) => h("div", {}, t)))),
    h("div", { class: "mmg-hand-wrap" },
      h("div", { class: "mmg-mj-mine" }, h("span", { class: "mmg-seat-sub" }, `${mjSeatWindName(g, 0)}${g.dealer === 0 ? "·친" : ""}${g.riichi[0] >= 0 ? " · 리치" : ""}${waits.length ? ` · 대기 ${waits.map(mjName).join("·")}` : ""}`), mjDiscardsEl(g.discards[0])),
      h("div", { class: "mmg-hand-actions" }, h("span", { class: "mmg-hand-label" }, status), ...buttons),
      h("div", { class: "mmg-mj-hand" }, hand.map((t) => tileBtn(t)), drawn !== null ? tileBtn(drawn, "is-drawn") : null, g.melds[0].length ? mjMeldsEl(g.melds[0]) : null)),
    h("div", { class: "mmg-hw-credit" }, "마작패: FluffyStuff (CC0)"),
    g.phase === "result" ? mjResultEl(g, nm) : null,
    view.stamp,
  ].filter(Boolean));
}

// ---------- 숫자 타일 화면 ----------
let tlWork = null; // 내 차례에 고치고 있는 바닥/손: { key, table, rack, sel, msg }
let tlSort = "color";
function tlWorkFor(g) {
  const key = `${g.moves}`;
  if (!tlWork || tlWork.key !== key) tlWork = { key, table: g.table.map((x) => [...x]), rack: [...g.racks[0]], sel: new Set(), msg: "" };
  return tlWork;
}
function tlTileEl(id, o = {}) {
  const cls = `mmg-tl c-${tlJoker(id) ? "j" : tlC(id)}${o.sel ? " is-sel" : ""}${o.fresh ? " is-fresh" : ""}${o.cls ? ` ${o.cls}` : ""}`;
  const kids = [h("span", { class: "mmg-tl-n" }, tlJoker(id) ? "☺" : String(tlN(id)))];
  return o.onclick ? h("button", { class: cls, type: "button", onclick: o.onclick }, ...kids) : h("div", { class: cls }, ...kids);
}
const tlSorted = (rack) => [...rack].sort((a, b) => (tlJoker(a) - tlJoker(b)) || (tlSort === "color"
  ? TL_COLORS.indexOf(tlC(a)) - TL_COLORS.indexOf(tlC(b)) || tlN(a) - tlN(b)
  : tlN(a) - tlN(b) || TL_COLORS.indexOf(tlC(a)) - TL_COLORS.indexOf(tlC(b))));
function renderTiles() {
  const g = S.data.game;
  const nm = names();
  const cur = S.M.current(g);
  const myTurn = cur === 0;
  const w = myTurn ? tlWorkFor(g) : null;
  const before = new Set(g.table.flat());
  const mine = new Set(g.racks[0]);
  const table = w ? w.table : g.table;
  const rack = w ? w.rack : g.racks[0];
  const toggle = (id) => {
    if (!w) return;
    if (!g.opened[0] && before.has(id)) { w.msg = "처음 내리기 전에는 바닥 타일을 옮길 수 없어요"; renderTiles(); return; }
    if (w.sel.has(id)) w.sel.delete(id); else w.sel.add(id);
    w.msg = "";
    renderTiles();
  };
  const pull = () => { // 고른 타일을 지금 자리에서 빼낸다
    const ids = [...w.sel];
    w.rack = w.rack.filter((x) => !w.sel.has(x));
    w.table = w.table.map((grp) => grp.filter((x) => !w.sel.has(x))).filter((grp) => grp.length);
    w.sel.clear();
    return ids;
  };
  const dropInto = (i) => {
    if (!w?.sel.size) return;
    const target = w.table[i];
    const ids = pull();
    const idx = w.table.indexOf(target);
    if (idx >= 0) w.table[idx] = tlValid([...target, ...ids]) ? tlArrange([...target, ...ids]) : [...target, ...ids];
    else w.table.push(ids);
    renderTiles();
  };
  const newGroup = () => { if (!w?.sel.size) return; const ids = pull(); w.table.push(tlValid(ids) ? tlArrange(ids) : ids); renderTiles(); };
  const backToRack = () => {
    if (!w?.sel.size) return;
    const back = [...w.sel].filter((x) => mine.has(x));
    if (back.length !== w.sel.size) w.msg = "원래 바닥에 있던 타일은 손으로 가져올 수 없어요";
    w.sel = new Set(back);
    const ids = pull();
    w.rack.push(...ids);
    renderTiles();
  };
  const changed = w && JSON.stringify(w.table) !== JSON.stringify(g.table);
  const check = w && changed ? tlCheck(g, 0, w.table) : null;
  const seats = h("div", { class: "mmg-seats" }, S.players.slice(1).map((pl, k) => {
    const seat = k + 1;
    const mate = S.teams && S.teams[seat] === S.teams[0];
    return h("div", { class: `mmg-seat mmg-tl-seat${cur === seat ? " is-turn" : ""}${mate ? " is-mate" : ""}` },
      h("div", { class: "mmg-hw-seat-head" }, avatar(pl.avatar, pl.name, "mmg-seat-img"),
        h("div", {}, h("div", { class: "mmg-seat-name" }, pl.name),
          h("div", { class: "mmg-seat-sub" }, [S.teams ? (mate ? "TEAM A" : "TEAM B") : null, `${g.racks[seat].length} TILES`, g.opened[seat] ? null : "첫 내리기 전"].filter(Boolean).join(" · ")))),
      mate ? h("div", { class: "mmg-tl-mate" }, tlSorted(g.racks[seat]).map((x) => tlTileEl(x, { cls: "is-mini" }))) : null);
  }));
  const groups = h("div", { class: "mmg-tl-table" },
    table.length ? table.map((grp, i) => {
      const ok = tlValid(grp);
      const el = h("div", { class: `mmg-tl-group${ok ? "" : " is-bad"}${w?.sel.size ? " can-drop" : ""}` },
        grp.map((x) => tlTileEl(x, { sel: w?.sel.has(x), fresh: w && !before.has(x), onclick: w ? (e) => { e.stopPropagation(); toggle(x); } : null })));
      if (w) el.addEventListener("click", () => dropInto(i));
      return el;
    }) : h("div", { class: "mmg-hint" }, "아직 바닥에 아무것도 없어요"),
    w?.sel.size ? h("button", { class: "mmg-tl-newgroup", type: "button", onclick: newGroup }, "＋ 새 조합") : null);
  const consult = S.consulting ? h("div", { class: "mmg-tl-consult" },
    h("span", {}, `${nm[S.consulting.seat]}이(가) 팀 귓속말로 의견을 기다려요 · ${Math.max(0, Math.ceil((S.consulting.until - Date.now()) / 1000))}초`),
    h("button", { class: "mmg-pill", type: "button", onclick: () => { if (S.consulting) S.consulting.skip = true; } }, "알아서 해")) : null;
  const status = !w ? (cur > 0 ? `${nm[cur]} 차례` : "")
    : w.msg || (check ? (check.ok ? `좋아요! ${check.used.length}장 내릴 수 있어요` : check.why) : g.opened[0] ? "타일을 골라 조합에 붙이거나 새 조합을 만들어요" : "처음엔 내 타일만으로 30점 이상 새 조합을 만들어야 해요");
  const mates = S.teams ? aiSeats().filter((s2) => S.teams[s2] === S.teams[0]) : [];
  const actions = h("div", { class: "mmg-hand-actions" },
    h("span", { class: `mmg-hand-label${check && !check.ok ? " is-warn" : ""}` }, status),
    w ? h("button", { class: "mmg-pill", type: "button", onclick: () => { tlSort = tlSort === "color" ? "number" : "color"; renderTiles(); } }, tlSort === "color" ? "숫자순" : "색깔순") : null,
    w && mates.length ? h("button", { class: "mmg-pill", type: "button", onclick: () => { askTeammateIdea(); schedule(); } }, "팀원한테 물어보기") : null,
    w && w.sel.size ? h("button", { class: "mmg-pill", type: "button", onclick: backToRack }, "손으로") : null,
    w && changed ? h("button", { class: "mmg-pill", type: "button", onclick: () => { tlWork = null; renderTiles(); } }, "되돌리기") : null,
    w && changed ? h("button", { class: "mmg-pill is-red", type: "button", disabled: !check?.ok, onclick: () => { const id = `play:${JSON.stringify(w.table)}`; tlWork = null; userAct(id); } }, "내려놓기") : null,
    w && !changed ? h("button", { class: "mmg-pill is-ink", type: "button", onclick: () => { tlWork = null; userAct("draw"); } }, g.pool.length ? "한 장 가져오기" : "패스") : null);
  view.table.replaceChildren(...[
    seats,
    consult,
    h("div", { class: "mmg-center mmg-tl-center" }, groups, h("div", { class: "mmg-feed" }, (g.feed ?? []).slice(-2).map((t) => h("div", {}, t)))),
    h("div", { class: "mmg-hand-wrap" }, actions,
      h("div", { class: "mmg-tl-rack" }, tlSorted(rack).map((x) => tlTileEl(x, { sel: w?.sel.has(x), onclick: w ? () => toggle(x) : null })))),
    h("div", { class: "mmg-hw-credit" }, `더미 ${g.pool.length}개`),
    view.stamp].filter(Boolean));
}

let bbEntry = ""; // 사용자가 누르고 있는 숫자들

function bbSubmit() {
  if (!S || bbEntry.length !== bbLen(S.data.game)) return;
  const id = bbEntry;
  bbEntry = "";
  userAct(id);
  renderTable();
}

function renderBaseball() {
  const g = S.data.game;
  const len = bbLen(g);
  const nm = names();
  const cur = S.M.current(g);
  const myTurn = cur === 0;
  const seats = h("div", { class: "mmg-seats" }, S.players.slice(1).map((pl, k) => {
    const seat = k + 1;
    const mine = g.history.filter((x) => x.p === seat);
    const last = mine.at(-1);
    return h("div", { class: `mmg-seat${cur === seat ? " is-turn" : ""}${S.teams && S.teams[seat] === S.teams[0] ? " is-mate" : ""}` },
      avatar(pl.avatar, pl.name, "mmg-seat-img"),
      h("div", { class: "mmg-seat-name" }, pl.name),
      h("div", { class: "mmg-seat-sub" }, [S.teams ? (S.teams[seat] === S.teams[0] ? "TEAM A" : "TEAM B") : null, `${mine.length} GUESSES`].filter(Boolean).join(" · ")),
      h("div", { class: "mmg-bb-last" }, last ? `${last.guess} · ${bbText(last, len)}` : "—"));
  }));
  const board = h("div", { class: "mmg-bb-board" }, g.history.length
    ? g.history.map((x, i) => h("div", { class: `mmg-bb-row${x.p === 0 ? " is-me" : ""}` },
      h("span", { class: "mmg-bb-no" }, String(i + 1)),
      h("span", { class: "mmg-bb-who" }, nm[x.p]),
      h("span", { class: "mmg-bb-guess" }, x.guess.split("").map((d) => h("i", {}, d))),
      h("span", { class: `mmg-bb-res${x.s === len ? " is-win" : x.s || x.b ? "" : " is-out"}` }, bbText(x, len))))
    : h("div", { class: "mmg-hint" }, `심판이 1~9 중 서로 다른 숫자 ${len}개를 정했어요. 먼저 맞혀 보세요!`));
  const used = bbEntry.length === len && g.history.some((x) => x.guess === bbEntry);
  const press = (d) => { if (bbEntry.length < len && !bbEntry.includes(d)) { bbEntry += d; renderTable(); } };
  const pad = h("div", { class: "mmg-bb-pad" },
    ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => h("button", {
      type: "button", class: "mmg-bb-key", disabled: !myTurn || bbEntry.includes(d) || bbEntry.length >= len, onclick: () => press(d),
    }, d)),
    h("button", { type: "button", class: "mmg-bb-key is-back", disabled: !bbEntry, onclick: () => { bbEntry = bbEntry.slice(0, -1); renderTable(); } }, "⌫"),
    h("button", { type: "button", class: "mmg-bb-key is-go", disabled: !myTurn || bbEntry.length !== len || used, onclick: bbSubmit }, "던지기"));
  const hint = myTurn ? (used ? "이미 나온 숫자예요" : `숫자 ${len}개를 고르고 던지기 (키보드 1~9 · Enter도 돼요)`) : cur > 0 ? `${nm[cur]} 차례` : "";
  view.table.replaceChildren(
    seats,
    h("div", { class: "mmg-center mmg-bb-center" }, board),
    h("div", { class: "mmg-hand-wrap" },
      h("div", { class: "mmg-hand-actions" }, h("span", { class: "mmg-hand-label" }, hint)),
      h("div", { class: "mmg-bb-input" },
        h("div", { class: "mmg-bb-slots" }, Array.from({ length: len }, (_, i) => h("span", { class: `mmg-bb-slot${bbEntry[i] ? " is-filled" : ""}` }, bbEntry[i] ?? ""))),
        pad)),
    view.stamp);
  board.scrollTop = board.scrollHeight;
}

function renderTable() {
  if (!view?.table?.isConnected || !S) return;
  if (S.kind === "baseball") { renderBaseball(); return; }
  if (S.kind === "seotda") { renderSeotda(); return; }
  if (S.kind === "tiles") { renderTiles(); return; }
  if (S.kind === "mahjong") { renderMahjong(); return; }
  if (S.kind === "matgo" || S.kind === "gostop") { renderHwatu(); return; }
  const g = S.data.game;
  const nm = names();
  const cur = S.M.current(g);
  const myTurn = cur === 0;
  const target = S.kind === "oldmaid" && myTurn ? omTarget(g, 0) : -1;
  const picker = view.table.querySelector(".mmg-suits");
  const seats = h("div", { class: "mmg-seats" }, S.players.slice(1).map((pl, k) => {
    const s = k + 1;
    const n = g.hands[s].length;
    const out = S.kind === "onecard" ? g.out[s] : !n;
    const tags = [
      S.teams ? (S.teams[s] === S.teams[0] ? "TEAM A" : "TEAM B") : null,
      out ? (S.kind === "onecard" ? "BUST" : "OUT") : `${n} CARDS`,
      S.kind === "onecard" && g.called[s] ? "ONE!" : null,
    ].filter(Boolean).join(" · ");
    return h("div", { class: `mmg-seat${cur === s ? " is-turn" : ""}${out ? " is-out" : ""}${s === target ? " is-target" : ""}${S.teams && S.teams[s] === S.teams[0] ? " is-mate" : ""}` },
      avatar(pl.avatar, pl.name, "mmg-seat-img"),
      h("div", { class: "mmg-seat-name" }, pl.name),
      h("div", { class: "mmg-seat-sub" }, tags),
      h("div", { class: "mmg-fan" }, Array.from({ length: Math.min(n, 14) }, () => h("span", { class: "mmg-mini-back" }))));
  }));
  const feed = h("div", { class: "mmg-feed" }, (g.feed ?? []).slice(-3).map((t) => h("div", {}, t)));
  let center, hand;
  if (S.kind === "oldmaid") {
    if (myTurn && target > 0) {
      center = h("div", { class: "mmg-center" },
        h("div", { class: "mmg-hint" }, `${nm[target]}의 카드 한 장을 뽑으세요`),
        h("div", { class: "mmg-pick-row" }, g.hands[target].map((_, i) => h("button", {
          type: "button", class: "mmg-card is-back is-pickable", "aria-label": `${i + 1}번째 카드`, onclick: () => userAct(`draw:${i}`),
        }))),
        feed);
    } else {
      center = h("div", { class: "mmg-center" },
        h("div", { class: "mmg-hint" }, cur > 0 ? `${nm[cur]} → ${nm[omTarget(g, cur)]}의 카드를 뽑는 중…` : cur < 0 ? "게임 끝" : ""),
        h("div", { class: "mmg-table-row" }, h("div", { class: "mmg-card is-back is-pile" }, h("span", { class: "mmg-deck-n" }, `${g.pairs}쌍`))),
        feed);
    }
    hand = h("div", { class: "mmg-hand-wrap" },
      h("div", { class: "mmg-hand-actions" }, h("span", { class: "mmg-hand-label" }, g.hands[0].length ? `내 패 ${g.hands[0].length}장` : "탈출!")),
      h("div", { class: "mmg-hand" }, sortByRank(g.hands[0]).map((c) => cardEl(c))));
  } else {
    const top = g.pile.at(-1);
    center = h("div", { class: "mmg-center" },
      h("div", { class: "mmg-table-row" },
        h("button", { class: "mmg-card is-back mmg-deck", type: "button", disabled: !myTurn, title: g.attack ? `${g.attack}장 먹기` : "1장 뽑기", onclick: () => userAct("draw") },
          h("span", { class: "mmg-deck-n" }, String(g.deck.length))),
        cardEl(top, { cls: "is-top" }),
        h("div", { class: "mmg-info" },
          rankOf(top) === "7" ? h("span", { class: `mmg-badge${g.suit === "H" || g.suit === "D" ? " is-red-text" : ""}` }, `무늬 ${SUIT_SYM[g.suit]}`) : null,
          g.suit === null && !g.attack ? h("span", { class: "mmg-badge" }, "아무 카드나") : null,
          g.attack ? h("span", { class: "mmg-badge is-attack" }, `공격 +${g.attack}`) : null,
          h("span", { class: "mmg-badge" }, g.dir === 1 ? "↻ 시계" : "↺ 반시계"))),
      h("div", { class: "mmg-hint" }, myTurn ? (g.attack ? `공격 카드로 받아치거나 ${g.attack}장 먹기` : "낼 카드를 고르세요 (없으면 더미에서 뽑기)") : cur > 0 ? `${nm[cur]} 차례` : ""),
      feed);
    const mine = sortCards(g.hands[0]);
    const playable = new Set(myTurn ? mine.filter((c) => ocCanPlay(g, c)) : []);
    hand = h("div", { class: "mmg-hand-wrap" },
      h("div", { class: "mmg-hand-actions" },
        h("span", { class: "mmg-hand-label" }, g.out[0] ? "파산" : `내 패 ${mine.length}장`),
        h("button", { class: "mmg-pill", type: "button", disabled: !myTurn, onclick: () => userAct("draw") }, g.attack ? `${g.attack}장 먹기` : "1장 뽑기"),
        h("button", { class: "mmg-pill is-red", type: "button", disabled: !!g.over || g.called[0] || mine.length > 2 || !mine.length, onclick: userCallOne }, g.called[0] ? "원카드 외침 ✓" : "원카드!"),
        g.forgot > 0 && g.hands[g.forgot].length === 1 && !g.over
          ? h("button", { class: "mmg-pill is-ink", type: "button", onclick: userCatch }, `${nm[g.forgot]} 원카드 안 외침! 지적`) : null),
      h("div", { class: "mmg-hand" }, mine.map((c) => (playable.has(c)
        ? cardEl(c, { cls: "is-playable", onclick: () => (rankOf(c) === "7" ? showSuitPicker(c) : userAct(`play:${c}`)) })
        : cardEl(c, { cls: myTurn ? "is-dim" : "" })))));
  }
  view.table.replaceChildren(seats, center, hand, view.stamp, ...(picker && myTurn ? [picker] : []));
}

// ---------- 오목판 ----------
function boardGeometry() {
  const size = view.canvas.clientWidth;
  const pad = size * 0.065;
  return { size, pad, step: (size - pad * 2) / (N - 1) };
}

function cellAt(e) {
  if (!view) return -1;
  const rect = view.canvas.getBoundingClientRect();
  const { pad, step } = boardGeometry();
  const x = Math.round((e.clientX - rect.left - pad) / step);
  const y = Math.round((e.clientY - rect.top - pad) / step);
  return x >= 0 && x < N && y >= 0 && y < N ? at(x, y) : -1;
}

function drawBoard() {
  if (!view || !S || !view.canvas.isConnected) return;
  const { canvas, boardWrap } = view;
  const g = S.data.game;
  const avail = Math.floor(Math.max(180, Math.min(boardWrap.clientWidth, boardWrap.clientHeight) - 24));
  canvas.style.width = canvas.style.height = `${avail}px`;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.height = Math.round(avail * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { size, pad, step } = boardGeometry();
  const P = (i) => [pad + (i % N) * step, pad + Math.floor(i / N) * step];

  // 스위스 스타일: 비자나무색 단색 면, 검은 선, 납작한 돌, 빨강은 강조에만.
  const INK = "#111111", RED = "#e2231a", BOARD = "#e9c27c";
  ctx.fillStyle = BOARD;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  for (let k = 0; k < N; k++) {
    ctx.beginPath(); ctx.moveTo(pad, pad + k * step); ctx.lineTo(size - pad, pad + k * step); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad + k * step, pad); ctx.lineTo(pad + k * step, size - pad); ctx.stroke();
  }
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);
  ctx.fillStyle = INK;
  for (const [x, y] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]) {
    const r = Math.max(2, step * 0.08);
    ctx.fillRect(pad + x * step - r, pad + y * step - r, r * 2, r * 2);
  }
  ctx.font = `600 ${Math.max(8, step * 0.3)}px "Helvetica Neue", Helvetica, "Pretendard Variable", Pretendard, Arial, sans-serif`;
  ctx.fillStyle = "rgba(17, 17, 17, 0.6)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let k = 0; k < N; k++) {
    ctx.fillText(LETTERS[k], pad + k * step, pad * 0.42);
    ctx.fillText(String(k + 1), pad * 0.42, pad + k * step);
  }

  const stone = (i, c, alpha = 1) => {
    const [x, y] = P(i);
    const r = step * 0.44;
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c === 1 ? INK : "#ffffff";
    ctx.fill();
    if (c === 2) { ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke(); }
    ctx.globalAlpha = 1;
  };
  for (let i = 0; i < N * N; i++) if (g.board[i]) stone(i, g.board[i]);
  if (g.moves.length) {
    const [x, y] = P(g.moves.at(-1));
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.arc(x, y, step * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  if (g.winLine) {
    const pts = g.winLine.map(P).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    ctx.strokeStyle = RED;
    ctx.lineWidth = Math.max(3, step * 0.16);
    ctx.lineCap = "butt";
    ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts.at(-1)); ctx.stroke();
  }
  const myTurn = !g.winner && g.turn === g.user;
  canvas.style.cursor = myTurn ? "pointer" : "default";
  if (myTurn && hover >= 0 && !g.board[hover]) stone(hover, g.user, 0.3);
}
