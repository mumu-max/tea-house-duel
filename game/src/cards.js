// Card definitions, the suit wheel, dealing and trick resolution for Tea House Duel.

export const SUITS = {
  tea:    { id: "tea",    name: "TEA",    icon: "🍵", beats: "chili",  blurb: "Tea cools Chili" },
  chili:  { id: "chili",  name: "CHILI",  icon: "🌶️", beats: "bamboo", blurb: "Chili burns Bamboo" },
  bamboo: { id: "bamboo", name: "BAMBOO", icon: "🎋", beats: "tea",    blurb: "Bamboo shades Tea" },
  tile:   { id: "tile",   name: "TILE",   icon: "🀄", beats: null,     blurb: "Tile is steady: +2 power" },
  panda:  { id: "panda",  name: "PANDA",  icon: "🐼", beats: null,     blurb: "Panda is wild" },
};

export const ADVANTAGE_BONUS = 3; // effective power when your suit beats theirs
export const TILE_BONUS = 2;      // tiles are always steady
export const PANDA_VALUE = 8;     // the wild card's printed value

/** Deterministic RNG so screenshot poses and tests repeat exactly. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCard(suit, value) {
  return { suit, value, id: `${suit}-${value}-${Math.random().toString(36).slice(2, 7)}` };
}

/** One round's deck: every suit 1–9, shuffled with the given rng. */
export function buildDeck(rng) {
  const deck = [];
  for (const suit of ["tea", "chili", "bamboo", "tile"]) {
    for (let value = 1; value <= 9; value++) deck.push({ suit, value, id: `${suit}${value}` });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Deal a 5-card hand: 4 from the deck plus the once-a-round Panda wild. */
export function dealHand(deck) {
  const hand = deck.splice(0, 4);
  hand.push({ suit: "panda", value: PANDA_VALUE, id: "panda" });
  return hand.sort((a, b) => a.value - b.value);
}

/** Effective power of `card` played against `opponent` (suit wheel applied). */
export function effectivePower(card, opponent) {
  let power = card.value;
  if (card.suit === "tile") power += TILE_BONUS;
  if (SUITS[card.suit].beats === opponent.suit) power += ADVANTAGE_BONUS;
  return power;
}

/**
 * Resolve one trick. Returns who won ("you" | "bao" | "tie"), the teapot
 * points the winner banks, and a plain-English reason for the banner.
 * Chili wins pay double; losing with Tea shields you (winner banks 0).
 */
export function resolveTrick(yourCard, baoCard, stakes = 1) {
  const yourPower = effectivePower(yourCard, baoCard);
  const baoPower = effectivePower(baoCard, yourCard);
  if (yourPower === baoPower) {
    return { winner: "tie", points: 0, yourPower, baoPower,
      reason: `Dead heat at ${yourPower} — the pot steams hotter!` };
  }
  const youWin = yourPower > baoPower;
  const winCard = youWin ? yourCard : baoCard;
  const loseCard = youWin ? baoCard : yourCard;
  let points = stakes;
  let note = "";
  if (winCard.suit === "chili") { points *= 2; note = "Chili win pays double! 🌶️×2"; }
  if (loseCard.suit === "tea") { points = 0; note = "Tea shield! 🍵 The loser sips, the winner banks nothing."; }
  const wheel = SUITS[winCard.suit].beats === loseCard.suit
    ? ` ${SUITS[winCard.suit].blurb} (+${ADVANTAGE_BONUS}).` : "";
  return {
    winner: youWin ? "you" : "bao",
    points, yourPower, baoPower,
    reason: `${youWin ? "You take" : "Bao takes"} the trick ${Math.max(yourPower, baoPower)}–${Math.min(yourPower, baoPower)}.${wheel} ${note}`.trim(),
  };
}

/** A short label like "🌶️ CHILI 7" for banners and the AI's table talk. */
export function cardLabel(card) {
  return `${SUITS[card.suit].icon} ${SUITS[card.suit].name} ${card.value}`;
}
