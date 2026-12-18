// Master Bao's brain: a readable opponent. He wins tricks as cheaply as he
// can, shields with Tea when a trick is lost, saves his Panda for late
// tricks, and talks enough that you can read and counter him.
import { effectivePower, resolveTrick } from "./cards.js";

/**
 * Pick Bao's card. `yourCard` is the card you just played (Bao answers it),
 * `trick` is 1–5, `stakes` is the current pot multiplier.
 */
export function chooseBaoCard(hand, yourCard, trick, stakes = 1) {
  const scored = hand.map((card) => {
    const result = resolveTrick(yourCard, card, stakes);
    const baoWins = result.winner === "bao";
    let score = 0;
    if (baoWins) {
      score += 100 + result.points * 22;          // winning is good, points are better
      score -= card.value * 3;                    // …but win cheaply
      if (card.suit === "panda") score -= trick < 4 ? 55 : 8; // hoard the wild early
      if (card.suit === "chili" && yourCard.suit === "tea") score -= 70; // tea shield wastes it
    } else if (result.winner === "tie") {
      score += 34 - card.value * 2;               // a tie heats the pot; cheap ties are fine
    } else {
      score -= result.points * 20;                // losing points hurts
      if (card.suit === "tea") score += 46;      // shield: you bank nothing
      score -= card.value * 2.4;                  // dump low cards, keep the big guns
      if (card.suit === "panda") score -= 60;     // never waste the Panda on a loss
    }
    score += effectivePower(card, yourCard) * 0.4;
    return { card, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].card;
}

/**
 * Pick Bao's lead card on tricks he opens (even tricks): a mid-strength
 * probe early, his real weapons late, the Panda only on the last trick.
 */
export function chooseBaoLead(hand, trick) {
  const sorted = [...hand].sort((a, b) => a.value - b.value);
  const nonPanda = sorted.filter((c) => c.suit !== "panda");
  if (trick >= 5) return sorted[sorted.length - 1];
  if (trick >= 4) return nonPanda[nonPanda.length - 1] || sorted[0];
  // Early: lead a middling card, preferring Chili to bait a Tea shield out.
  const probe = nonPanda.find((c) => c.suit === "chili" && c.value >= 4 && c.value <= 7);
  return probe || nonPanda[Math.floor(nonPanda.length / 2)] || sorted[0];
}

/** Table talk: Bao's intent line telegraphs his hand, so he can be read. */
export function baoIntent(hand, trick) {
  const has = (suit, min = 1) => hand.some((c) => c.suit === suit && c.value >= min);
  if (trick >= 5) return "“Last cup. No mercy.”";
  if (has("chili", 8)) return "His ears twitch — something spicy is coming… 🌶️";
  if (has("panda") && trick >= 3) return "He pats his sleeve. The Panda is near. 🐼";
  if (has("tea", 7)) return "He pours slowly. A strong Tea shield, perhaps. 🍵";
  if (has("tile", 8)) return "Tiles clack under the table. Steady power. 🀄";
  if (hand.length <= 2) return "“Down to the dregs, guest.”";
  return "“Sit. Drink. Lose politely.”";
}

/** Bao reacts to how the trick went. */
export function baoReaction(winner) {
  if (winner === "you") return "“Hmph. Beginner's steam.”";
  if (winner === "bao") return "“The house always sips first.”";
  return "“A tie? Pour again!”";
}
