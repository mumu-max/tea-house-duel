// All DOM rendering: cards, hands, scoreboard, overlays and the panda himself.
import { SUITS, effectivePower } from "./cards.js";

const $ = (id) => document.getElementById(id);

/** Master Bao's face, drawn as inline SVG — no image files anywhere. */
export function pandaSvg(mood = "calm") {
  const mouth = mood === "smug" ? "M62 96 Q80 108 98 94" : mood === "sore" ? "M64 102 Q80 92 96 102" : "M66 97 Q80 104 94 97";
  return `<svg viewBox="0 0 160 160" width="100%" height="100%" role="img" aria-label="Master Bao">
    <circle cx="34" cy="36" r="27" fill="#1f2937"/><circle cx="126" cy="36" r="27" fill="#1f2937"/>
    <circle cx="34" cy="36" r="13" fill="#4b5563"/><circle cx="126" cy="36" r="13" fill="#4b5563"/>
    <ellipse cx="80" cy="86" rx="63" ry="58" fill="#fff7dd" stroke="#d9a441" stroke-width="3"/>
    <ellipse cx="52" cy="74" rx="17" ry="22" fill="#1f2937" transform="rotate(-18 52 74)"/>
    <ellipse cx="108" cy="74" rx="17" ry="22" fill="#1f2937" transform="rotate(18 108 74)"/>
    <circle cx="55" cy="72" r="6.5" fill="#fff"/><circle cx="105" cy="72" r="6.5" fill="#fff"/>
    <circle cx="56" cy="73" r="3" fill="#111"/><circle cx="104" cy="73" r="3" fill="#111"/>
    <ellipse cx="80" cy="92" rx="9" ry="6.5" fill="#1f2937"/>
    <path d="${mouth}" fill="none" stroke="#1f2937" stroke-width="4" stroke-linecap="round"/>
    <circle cx="34" cy="98" r="9" fill="#fda4af" opacity=".75"/><circle cx="126" cy="98" r="9" fill="#fda4af" opacity=".75"/>
    <path d="M38 34 Q80 6 122 34 L116 22 Q80 2 44 22 Z" fill="#b91c1c"/>
    <circle cx="80" cy="14" r="8" fill="#ffd97a"/>
  </svg>`;
}

/** One face-up card element. `against` shows effective power vs that card. */
export function cardElement(card, { keyHint = null, against = null, extraClass = "" } = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement(keyHint ? "button" : "div");
  el.className = `card suit-${card.suit} ${extraClass}`;
  const power = against
    ? `power ${effectivePower(card, against)} vs ${against.value}`
    : ({ tea: "cools Chili", chili: "burns Bamboo", bamboo: "shades Tea", tile: "steady +2", panda: "wild card" })[card.suit];
  el.innerHTML = `
    <div class="band">${suit.icon} ${suit.name}</div>
    <div class="corner">${card.value}</div>
    <div class="big">${suit.icon}</div>
    <div class="value">${card.value}</div>
    <div class="power">${power}</div>
    ${keyHint ? `<div class="key">${keyHint}</div>` : ""}`;
  el.setAttribute("aria-label", `${suit.name} ${card.value}`);
  return el;
}

export function renderScore(state) {
  $("you-points").textContent = state.youPoints;
  $("bao-points").textContent = state.baoPoints;
  const pip = (won) => (won ? "🫖" : "○");
  $("round-pips").textContent =
    `${pip(state.youRounds > 0)}${pip(state.youRounds > 1)}  ROUND ${state.round}  ${pip(state.baoRounds > 0)}${pip(state.baoRounds > 1)}`;
  $("trick-label").textContent = `TRICK ${Math.min(state.trick, 5)} / 5`;
  $("stakes").textContent = state.stakes > 1 ? `🔥 Hot pot: next trick pays ×${state.stakes}` : "";
}

export function renderBaoHand(count) {
  $("bao-hand").innerHTML = "";
  for (let i = 0; i < count; i++) {
    const back = document.createElement("div");
    back.className = "card-back";
    back.textContent = "茶";
    $("bao-hand").appendChild(back);
  }
}

export function renderYourHand(hand, onPlay, enabled) {
  const row = $("your-hand");
  row.innerHTML = "";
  hand.forEach((card, i) => {
    const el = cardElement(card, { keyHint: i + 1 });
    el.disabled = !enabled;
    el.addEventListener("click", () => onPlay(i));
    row.appendChild(el);
  });
}

export function renderPlayed(state) {
  const youSlot = $("you-played");
  const baoSlot = $("bao-played");
  youSlot.querySelectorAll(".card").forEach((n) => n.remove());
  baoSlot.querySelectorAll(".card").forEach((n) => n.remove());
  if (state.yourCard) {
    const cls = state.lastWinner === "you" ? "winner" : state.lastWinner === "bao" ? "loser" : "";
    youSlot.appendChild(cardElement(state.yourCard, { against: state.baoCard, extraClass: cls }));
  }
  if (state.baoCard) {
    const cls = state.lastWinner === "bao" ? "winner" : state.lastWinner === "you" ? "loser" : "";
    baoSlot.appendChild(cardElement(state.baoCard, { against: state.yourCard, extraClass: cls }));
  }
}

export function setBanner(text) { $("banner").textContent = text; }
export function setIntent(text) { $("bao-intent").textContent = text; }
export function setBaoMood(mood, thinking = false) {
  $("bao-face").innerHTML = pandaSvg(mood);
  $("bao-face").classList.toggle("thinking", thinking);
}

export function showOverlay(html) {
  const overlay = $("overlay");
  overlay.innerHTML = `<div class="overlay-inner">${html}</div>`;
  overlay.classList.add("show");
  return overlay;
}
export function hideOverlay() { $("overlay").classList.remove("show"); }

export function titleHtml() {
  return `
    <div class="overlay-panda">${pandaSvg("smug")}</div>
    <h1 class="game-title">TEA HOUSE DUEL</h1>
    <div class="subtitle">CHENGDU CARD BATTLE</div>
    <div class="suit-wheel">🌶️ Chili burns 🎋 Bamboo &nbsp;·&nbsp; 🎋 Bamboo shades 🍵 Tea &nbsp;·&nbsp; 🍵 Tea cools 🌶️ Chili &nbsp;·&nbsp; 🀄 Tile +2 &nbsp;·&nbsp; 🐼 Panda wild</div>
    <div class="how">
      <div class="tip"><b>🃏 5 tricks a round</b>Bao leads odd tricks face-up, you answer; you lead evens. Higher power banks points.</div>
      <div class="tip"><b>🌶️ Spice &amp; shield 🍵</b>A Chili win pays double. Lose with Tea and the winner banks nothing. Ties heat the pot.</div>
      <div class="tip"><b>🫖 Best of 3 rounds</b>Win two rounds to take the house. Read Bao's ears — he telegraphs his hand.</div>
    </div>
    <button class="big-btn" id="start-btn">▶ START THE DUEL</button>
    <div class="suit-wheel" style="font-size:17px">Mouse: click a card · Keyboard: 1–5 to play, Enter to start</div>`;
}

export function endHtml(state, wonMatch) {
  return `
    <div class="steam">${wonMatch ? "🫖 ✨ 🍵 ✨ 🫖" : "🐼 🍵 🐼"}</div>
    <div class="overlay-panda">${pandaSvg(wonMatch ? "sore" : "smug")}</div>
    <h1 class="game-title">${wonMatch ? "YOU TAKE THE HOUSE!" : "BAO KEEPS THE HOUSE"}</h1>
    <div class="subtitle">${wonMatch ? "CHAMPION OF THE TEA HOUSE" : "THE PANDA SIPS VICTORIOUS"}</div>
    <div class="end-score">Rounds ${state.youRounds} – ${state.baoRounds} · Teapot points ${state.totalYou} – ${state.totalBao}</div>
    <div class="suit-wheel">${wonMatch ? "“Impossible… another pot, on the house.” — Master Bao" : "“Come back when your tea is stronger, guest.” — Master Bao"}</div>
    <button class="big-btn" id="again-btn">↻ REMATCH</button>`;
}
