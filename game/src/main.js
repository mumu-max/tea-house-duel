// Tea House Duel — match flow: best of 3 rounds, 5 tricks a round,
// you lead a card and Master Bao answers it. Keyboard 1–5 or click.
import { buildDeck, dealHand, resolveTrick, mulberry32, cardLabel } from "./cards.js";
import { chooseBaoCard, chooseBaoLead, baoIntent, baoReaction } from "./ai.js";
import * as view from "./render.js";
import { playSlap, playWin, playLose, playGong, toggleSound } from "./sound.js";

const params = new URLSearchParams(location.search);
const rng = mulberry32(Number(params.get("seed") || Date.now() % 100000));

const state = {
  round: 1, trick: 1, stakes: 1,
  youPoints: 0, baoPoints: 0, totalYou: 0, totalBao: 0,
  youRounds: 0, baoRounds: 0,
  yourHand: [], baoHand: [], yourCard: null, baoCard: null,
  lastWinner: null, busy: false, streak: 0, streakOwner: null,
};

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  document.getElementById("stage").style.transform = `scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();

function draw() {
  view.renderScore(state);
  view.renderBaoHand(state.baoHand.length);
  view.renderYourHand(state.yourHand, playCard, !state.busy);
  view.renderPlayed(state);
}

function startRound() {
  const deck = buildDeck(rng);
  state.yourHand = dealHand(deck);
  state.baoHand = dealHand(deck);
  state.trick = 1;
  state.stakes = 1;
  state.youPoints = 0;
  state.baoPoints = 0;
  state.yourCard = null;
  state.baoCard = null;
  state.lastWinner = null;
  state.streak = 0;
  state.streakOwner = null;
  view.setBaoMood("calm");
  startTrick();
}

function startMatch() {
  state.round = 1;
  state.youRounds = 0;
  state.baoRounds = 0;
  state.totalYou = 0;
  state.totalBao = 0;
  view.hideOverlay();
  startRound();
}

/** Guest's honour: Bao leads odd tricks face-up, you answer; you lead evens. */
function baoLeads() { return state.trick % 2 === 1; }

function startTrick() {
  state.yourCard = null;
  state.baoCard = null;
  state.lastWinner = null;
  view.setIntent(baoIntent(state.baoHand, state.trick));
  if (baoLeads()) {
    const lead = chooseBaoLead(state.baoHand, state.trick);
    state.baoHand = state.baoHand.filter((c) => c !== lead);
    state.baoCard = lead;
    playSlap();
    view.setBanner(`Bao leads ${cardLabel(lead)} — answer it!`);
  } else {
    view.setBanner("Your move — pick a card");
  }
  draw();
}

function playCard(index) {
  if (state.busy || index < 0 || index >= state.yourHand.length) return;
  state.busy = true;
  state.yourCard = state.yourHand.splice(index, 1)[0];
  state.lastWinner = null;
  playSlap();
  draw();

  if (baoLeads()) { settleTrick(); return; } // Bao already showed his card
  view.setBanner(`You play ${cardLabel(state.yourCard)}…`);
  view.setBaoMood("calm", true);
  view.setIntent("Master Bao is thinking… 🍵");
  setTimeout(() => {
    const reply = chooseBaoCard(state.baoHand, state.yourCard, state.trick, state.stakes);
    state.baoHand = state.baoHand.filter((c) => c !== reply);
    state.baoCard = reply;
    playSlap();
    settleTrick();
  }, 650);
}

function settleTrick() {
  const result = resolveTrick(state.yourCard, state.baoCard, state.stakes);
  state.lastWinner = result.winner;
  view.setBaoMood(result.winner === "you" ? "sore" : result.winner === "bao" ? "smug" : "calm");
  view.setIntent(baoReaction(result.winner));

  if (result.winner === "tie") {
    state.stakes += 1;
    state.streak = 0;
    view.setBanner(result.reason);
  } else {
    let bonus = 0;
    if (state.streakOwner === result.winner) state.streak += 1;
    else { state.streakOwner = result.winner; state.streak = 1; }
    if (state.streak >= 2 && result.points > 0) bonus = 1; // steam streak
    const banked = result.points + bonus;
    if (result.winner === "you") { state.youPoints += banked; playWin(); }
    else { state.baoPoints += banked; playLose(); }
    view.setBanner(result.reason + (bonus ? ` Steam streak +1! ♨️` : banked ? ` +${banked} 🫖` : ""));
    state.stakes = 1;
  }
  draw();

  setTimeout(() => {
    state.busy = false;
    if (state.trick >= 5) endRound();
    else {
      state.trick += 1;
      startTrick();
    }
  }, 1750);
}

function endRound() {
  state.totalYou += state.youPoints;
  state.totalBao += state.baoPoints;
  let roundWinner = null;
  if (state.youPoints > state.baoPoints) roundWinner = "you";
  else if (state.baoPoints > state.youPoints) roundWinner = "bao";
  if (roundWinner === "you") state.youRounds += 1;
  else if (roundWinner === "bao") state.baoRounds += 1;
  playGong();
  draw();

  const matchOver = state.youRounds >= 2 || state.baoRounds >= 2 || state.round >= 3;
  if (matchOver) {
    const won = state.youRounds > state.baoRounds ||
      (state.youRounds === state.baoRounds && state.totalYou >= state.totalBao);
    view.showOverlay(view.endHtml(state, won));
    document.getElementById("again-btn").addEventListener("click", startMatch);
    return;
  }
  view.setBanner(roundWinner
    ? `${roundWinner === "you" ? "You win" : "Bao wins"} round ${state.round} ${state.youPoints}–${state.baoPoints}!`
    : `Round ${state.round} is a draw — pour another!`);
  setTimeout(() => { state.round += 1; startRound(); }, 2100);
}

function showTitle() {
  startRound(); // a live table behind the title, never a blank first screen
  view.showOverlay(view.titleHtml());
  document.getElementById("start-btn").addEventListener("click", startMatch);
}

document.addEventListener("keydown", (event) => {
  if (document.getElementById("overlay").classList.contains("show")) {
    if (event.key === "Enter" || event.key === " ") {
      const btn = document.querySelector("#overlay .big-btn");
      if (btn) btn.click();
    }
    return;
  }
  const n = Number(event.key);
  if (n >= 1 && n <= 5) playCard(n - 1);
});
document.getElementById("restart-btn").addEventListener("click", startMatch);
document.getElementById("sound-btn").addEventListener("click", (e) => {
  e.currentTarget.textContent = toggleSound() ? "🔇" : "🔊";
});

/** Deterministic poses for the entry screenshots (?shot=duel|title|win|lose). */
function pose(name) {
  const card = (suit, value) => ({ suit, value, id: `${suit}${value}` });
  if (name === "title") { showTitle(); return; }
  Object.assign(state, {
    round: 2, trick: 3, stakes: 2, youPoints: 7, baoPoints: 5,
    youRounds: 1, baoRounds: 0, totalYou: 13, totalBao: 9, busy: true,
    yourHand: [card("tea", 4), card("bamboo", 9), card("tile", 6), card("panda", 8)],
    baoHand: [card("tea", 2), card("chili", 5), card("tile", 9), card("panda", 8)],
    yourCard: card("chili", 8), baoCard: card("bamboo", 6), lastWinner: "you",
  });
  view.hideOverlay();
  view.setBaoMood("sore");
  view.setIntent("“Hmph. Beginner's steam.”");
  view.setBanner("You take the trick 11–6. Chili burns Bamboo (+3). Chili win pays double! 🌶️×2");
  draw();
  if (name === "win" || name === "lose") {
    const won = name === "win";
    Object.assign(state, { youRounds: won ? 2 : 1, baoRounds: won ? 1 : 2, totalYou: won ? 21 : 14, totalBao: won ? 15 : 22 });
    draw();
    view.showOverlay(view.endHtml(state, won));
  }
}

const shot = params.get("shot");
if (shot) pose(shot);
else showTitle();
